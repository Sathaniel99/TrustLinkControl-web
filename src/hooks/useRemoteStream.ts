import { useCallback, useEffect, useRef, useState } from 'react';
import { deviceCommands, type StreamQuality } from '@/services/device/commands';
import { deviceSocket } from '@/services/realtime/deviceSocket';
import { fetchIceServers } from '@/services/webrtc/webrtcService';
import type { SignalMessage } from '@/types/websocket';
import type { IceIndicatorState, StreamState } from '@/types/device/streaming';

export type { IceIndicatorState, StreamState };

/** Estado ICE compartido con la barra de estado del escritorio. */
function publishIceState(state: IceIndicatorState) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<IceIndicatorState>('trustlink-ice-state', { detail: state }));
}

/** Número de fotogramas decodificados, con varios respaldos entre navegadores. */
function decodedVideoFrames(video: HTMLVideoElement | null) {
  if (!video) return 0;
  const quality = (video as HTMLVideoElement & {
    getVideoPlaybackQuality?: () => { totalVideoFrames: number };
  }).getVideoPlaybackQuality?.();
  if (quality && quality.totalVideoFrames > 0) return quality.totalVideoFrames;
  // Safari no expone getVideoPlaybackQuality pero sí este contador.
  const webkitFrames = (video as HTMLVideoElement & { webkitDecodedFrameCount?: number }).webkitDecodedFrameCount;
  if (typeof webkitFrames === 'number' && webkitFrames > 0) return webkitFrames;
  // videoWidth > 0 implica que el decodificador ya entregó un fotograma;
  // currentTime > 0 cubre navegadores sin getVideoPlaybackQuality.
  if (video.videoWidth > 0 && (video.currentTime > 0 || video.readyState >= 2)) return 1;
  return 0;
}

/**
 * Señalización WebRTC con la APK.
 *
 * El panel crea la oferta y la envía como comando `stream.start` (la APK solo
 * procesa mensajes tipo `command`). La APK responde con `type: "webrtc"` y
 * `payload.command = "answer" | "candidate"`.
 */
export function useRemoteStream(
  deviceId?: string | null,
  options: { source?: 'screen' | 'camera' | 'mic'; facing?: 'front' | 'back'; quality?: StreamQuality } = {}
) {
  const { source = 'screen', facing = 'back', quality = 'medium' } = options;
  const [state, setState] = useState<StreamState>('idle');
  const [error, setError] = useState<string | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [kind, setKind] = useState<'screen' | 'camera' | 'mic' | null>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const signalOffRef = useRef<(() => void) | null>(null);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const startRef = useRef(0);
  const framesSeenRef = useRef(false);
  const watchdogRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryRef = useRef(0);
  // `false` cuando el usuario detuvo la cámara o el hook se desmontó: evita que
  // un evento tardío o un reintento programado reabra el peer.
  const activeRef = useRef(false);
  const startInternalRef = useRef<(() => Promise<void>) | null>(null);

  const stop = useCallback((notifyDevice = true, finalState: StreamState = 'idle') => {
    activeRef.current = false;
    if (deviceId && notifyDevice && deviceSocket.isConnected()) deviceCommands.streamStop(deviceId);
    startRef.current = 0;
    if (watchdogRef.current) {
      clearInterval(watchdogRef.current);
      watchdogRef.current = null;
    }
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    signalOffRef.current?.();
    signalOffRef.current = null;
    pendingCandidatesRef.current = [];
    peerRef.current?.close();
    peerRef.current = null;
    framesSeenRef.current = false;
    setStream(null);
    setState(finalState);
    publishIceState(finalState === 'error' ? 'failed' : 'idle');
    if (videoRef.current) videoRef.current.srcObject = null;
  }, [deviceId]);

  /**
   * Cierra el intento actual y reintenta una vez (ICE a veces falla en el
   * primer intento tras cambiar de red). Si ya se reintentó, deja el error.
   */
  const failStream = useCallback((message: string, allowRetry: boolean) => {
    if (!activeRef.current) return;
    // Un `stream.failed` de la APK y el watchdog del panel pueden coincidir:
    // mientras haya un reintento programado se ignora el segundo aviso.
    if (retryTimerRef.current) return;
    if (allowRetry && retryRef.current < 1) {
      retryRef.current += 1;
      stop(false, 'starting');
      activeRef.current = true;
      retryTimerRef.current = setTimeout(() => {
        retryTimerRef.current = null;
        void startInternalRef.current?.();
      }, 900);
      return;
    }
    setError(message);
    stop(false, 'error');
  }, [stop]);

  const start = useCallback(async () => {
    retryRef.current = 0;
    await startInternalRef.current?.();
  }, []);

  const startInternal = useCallback(async () => {
    if (!deviceId) return;
    activeRef.current = true;
    const attempt = startRef.current = Date.now();
    const requestId = `stream.start-${attempt}`;
    setState('starting');
    setError(null);
    setKind(null);
    framesSeenRef.current = false;
    try {
      const iceServers = await fetchIceServers();
      // No forzamos `relay`: si el TURN falla o no está disponible, el panel se
      // quedaba sin ningún par ICE (y sin fotogramas). Con la política por
      // defecto se prueban host/srflx y el relay TURN queda como respaldo.
      const peer = new RTCPeerConnection({ iceServers });
      peerRef.current = peer;

      if (source === 'mic') {
        // Stream continuo de audio: no hay capturador de vídeo que reiniciar.
        peer.addTransceiver('audio', { direction: 'recvonly' });
      } else {
        peer.addTransceiver('video', { direction: 'recvonly' });
        peer.addTransceiver('audio', { direction: 'recvonly' });
      }

      // Vigilancia periódica: `ontrack` puede dispararse sin que lleguen
      // fotogramas (ICE conectado pero medio bloqueado). Se comprueba el
      // contador decodificado, no solo `requestVideoFrameCallback`, y se
      // reintenta una vez; si vuelve a fallar, el panel cae al respaldo JPEG.
      if (source !== 'mic') {
        let lastFrames = 0;
        let lastFrameAt = Date.now();
        const startedAt = Date.now();
        watchdogRef.current = setInterval(() => {
          if (startRef.current !== attempt || !activeRef.current) return;
          const frames = decodedVideoFrames(videoRef.current);
          if (frames > lastFrames) {
            lastFrames = frames;
            lastFrameAt = Date.now();
            framesSeenRef.current = true;
            return;
          }
          const now = Date.now();
          if (!framesSeenRef.current && now - startedAt > 12000) {
            failStream('El track WebRTC no envía fotogramas; comprobando la red…', true);
          } else if (frames > 1 && framesSeenRef.current && now - lastFrameAt > 10000) {
            failStream('La cámara dejó de enviar fotogramas; reintentando…', true);
          }
        }, 2000);
      }

      const localStream = new MediaStream();
      peer.ontrack = (event) => {
        if (startRef.current !== attempt || !activeRef.current) return;
        let added = false;
        for (const track of event.track ? [event.track] : event.streams[0]?.getTracks() || []) {
          if (!localStream.getTracks().includes(track)) {
            localStream.addTrack(track);
            added = true;
          }
        }
        // Nueva referencia por cada track: el audio suele llegar después del
        // vídeo, y reutilizar el mismo MediaStream hacía que los consumidores
        // (ganancia, <video>) no se enteraran del track de audio.
        if (added) setStream(new MediaStream(localStream.getTracks()));
        setState('streaming');
      };
      peer.onicecandidate = (event) => {
        console.debug('[webrtc] ice local', event.candidate?.toJSON() || null);
        if (event.candidate && deviceSocket.isConnected()) {
          deviceCommands.streamCandidate(deviceId, event.candidate.toJSON());
        }
      };
      peer.onicecandidateerror = (event) => console.debug('[webrtc] ice error', event.errorText, event.url);
      peer.oniceconnectionstatechange = () => {
        if (startRef.current !== attempt) return;
        const iceState = peer.iceConnectionState as IceIndicatorState;
        console.debug('[webrtc] ice connection', iceState);
        publishIceState(iceState);
        if (iceState === 'failed') {
          failStream('ICE no pudo conectar. La red puede necesitar un servidor TURN; reintentando…', true);
        }
      };
      peer.onconnectionstatechange = () => {
        if (startRef.current !== attempt) return;
        console.debug('[webrtc] connection', peer.connectionState);
        if (peer.connectionState !== 'new') publishIceState(peer.connectionState as IceIndicatorState);
        if (peer.connectionState === 'failed') {
          failStream('La conexión WebRTC falló. La red puede necesitar un servidor TURN; reintentando…', true);
        }
      };

      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);

      signalOffRef.current?.();
      const answerPromise = new Promise<string>((resolve, reject) => {
        const fail = (message: string) => {
          clearTimeout(timer);
          off();
          reject(new Error(message));
        };
        // La APK responde rápido con un `response` + `payload.error` cuando el
        // comando no se puede atender; sin esto el panel esperaba 30 s.
        const timer = setTimeout(() => {
          fail('Timeout esperando el answer SDP de la APK');
        }, 15000);
        const off = deviceSocket.on((msg: SignalMessage) => {
          if (!deviceId || msg.device_id !== deviceId) return;
          if (startRef.current !== attempt) return;
          const payload = msg.payload || {};
          if ((msg.type === 'response' || msg.type === 'error') && msg.request_id === requestId) {
            const reason = payload.error || payload.message;
            if (reason) fail(String(reason));
            return;
          }
          if (msg.type !== 'webrtc') return;
          if (payload.command === 'answer' && payload.sdp) {
            clearTimeout(timer);
            resolve(String(payload.sdp));
          } else if (payload.command === 'candidate' && payload.candidate) {
            console.debug('[webrtc] ice remote', payload.candidate);
            const candidate: RTCIceCandidateInit = {
              candidate: String(payload.candidate),
              sdpMid: payload.sdpMid ?? undefined,
              sdpMLineIndex: payload.sdpMLineIndex ?? undefined,
            };
            if (peer.remoteDescription) {
              void peer.addIceCandidate(candidate).catch(() => undefined);
            } else {
              pendingCandidatesRef.current.push(candidate);
            }
          }
        });
        signalOffRef.current = off;
      });

      deviceCommands.streamStartSend(deviceId, offer.sdp || '', source, facing, quality, requestId);
      const answer = await answerPromise;
      if (startRef.current !== attempt || !activeRef.current) return;
      await peer.setRemoteDescription({ type: 'answer', sdp: answer });
      for (const candidate of pendingCandidatesRef.current) {
        await peer.addIceCandidate(candidate).catch(() => undefined);
      }
      pendingCandidatesRef.current = [];
    } catch (err) {
      if (startRef.current !== attempt) return;
      const message = err instanceof Error ? err.message : String(err);
      failStream(message, true);
    }
  }, [deviceId, source, facing, quality, failStream]);

  startInternalRef.current = startInternal;

  useEffect(() => {
    if (!videoRef.current || !stream) return;
    const video = videoRef.current as HTMLVideoElement & {
      requestVideoFrameCallback?: (cb: () => void) => number;
      cancelVideoFrameCallback?: (handle: number) => void;
    };
    video.srcObject = stream;
    void video.play().catch(() => undefined);
    let handle: number | undefined;
    if (typeof video.requestVideoFrameCallback === 'function') {
      handle = video.requestVideoFrameCallback(() => { framesSeenRef.current = true; });
    }
    if (decodedVideoFrames(video) > 0) framesSeenRef.current = true;
    // Algunos navegadores no disparan requestVideoFrameCallback hasta el
    // segundo fotograma; se refresca el indicador periódicamente.
    const interval = setInterval(() => {
      if (decodedVideoFrames(videoRef.current) > 0) framesSeenRef.current = true;
    }, 500);
    return () => {
      clearInterval(interval);
      if (handle !== undefined) video.cancelVideoFrameCallback?.(handle);
    };
  }, [stream]);

  useEffect(() => {
    if (!deviceId) return;
    const off = deviceSocket.on((msg: SignalMessage) => {
      if (msg.device_id !== deviceId || msg.type !== 'event') return;
      if (msg.event === 'stream.stopped') stop(false);
      if (msg.event === 'stream.started') setKind((msg.payload?.kind as 'screen' | 'camera' | 'mic') || null);
      if (msg.event === 'stream.consent_required') setError('El dispositivo debe conceder captura de pantalla');
      if (msg.event === 'stream.failed') {
        const reason = String(msg.payload?.reason || 'El dispositivo no pudo mantener el stream');
        failStream(reason, true);
      }
    });
    return () => { off(); };
  }, [deviceId, stop, failStream]);

  useEffect(() => () => stop(false), [stop]);

  return { state, error, stream, kind, videoRef, start, stop };
}
