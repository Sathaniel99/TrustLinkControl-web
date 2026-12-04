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

  const stop = useCallback((notifyDevice = true, finalState: StreamState = 'idle') => {
    if (deviceId && notifyDevice && deviceSocket.isConnected()) deviceCommands.streamStop(deviceId);
    startRef.current = 0;
    if (watchdogRef.current) {
      clearTimeout(watchdogRef.current);
      watchdogRef.current = null;
    }
    signalOffRef.current?.();
    signalOffRef.current = null;
    pendingCandidatesRef.current = [];
    peerRef.current?.close();
    peerRef.current = null;
    framesSeenRef.current = false;
    setStream(null);
    setState(finalState);
    publishIceState('idle');
    if (videoRef.current) videoRef.current.srcObject = null;
  }, [deviceId]);

  const start = useCallback(async () => {
    if (!deviceId) return;
    const attempt = startRef.current = Date.now();
    const requestId = `stream.start-${attempt}`;
    setState('starting');
    setError(null);
    setKind(null);
    framesSeenRef.current = false;
    try {
      const iceServers = await fetchIceServers();
      // Si hay TURN, forzamos relay: el dispositivo está detrás de un firewall
      // VPN y los pares directos (host/srflx) nunca llegan a conectarse.
      const hasTurn = iceServers.some((server) =>
        Array.isArray(server.urls)
          ? server.urls.some((url) => /^turns?:/i.test(url))
          : /^turns?:/i.test(String(server.urls || ''))
      );
      const peer = new RTCPeerConnection({
        iceServers,
        ...(hasTurn ? { iceTransportPolicy: 'relay' as RTCIceTransportPolicy } : {}),
      });
      peerRef.current = peer;

      if (source === 'mic') {
        // Stream continuo de audio: no hay capturador de vídeo que reiniciar.
        peer.addTransceiver('audio', { direction: 'recvonly' });
      } else {
        peer.addTransceiver('video', { direction: 'recvonly' });
        peer.addTransceiver('audio', { direction: 'recvonly' });
      }

      // Si la señalización llega pero ICE nunca conecta, `ontrack` dispara sin
      // fotogramas y el panel se queda en "streaming" con vídeo 0x0. Tras 20 s
      // sin frames, pasamos a `error` para que la cámara use el respaldo JPEG.
      if (source !== 'mic') {
        watchdogRef.current = setTimeout(() => {
          if (startRef.current !== attempt) return;
          const video = videoRef.current as (HTMLVideoElement & { getVideoPlaybackQuality?: () => { totalVideoFrames: number } }) | null;
          const frames = video?.getVideoPlaybackQuality?.()?.totalVideoFrames ?? 0;
          if (!framesSeenRef.current && frames === 0) {
            setError('El track WebRTC no envía fotogramas; usando el respaldo JPEG');
            stop(false, 'error');
          }
        }, 15000);
      }

      const localStream = new MediaStream();
      peer.ontrack = (event) => {
        if (startRef.current !== attempt) return;
        for (const track of event.track ? [event.track] : event.streams[0]?.getTracks() || []) {
          if (!localStream.getTracks().includes(track)) localStream.addTrack(track);
        }
        setStream(localStream);
        setState('streaming');
      };
      peer.onicecandidate = (event) => {
        console.debug('[webrtc] ice local', event.candidate?.toJSON() || null);
        if (event.candidate && deviceSocket.isConnected()) {
          deviceCommands.streamCandidate(deviceId, event.candidate.toJSON());
        }
      };
      peer.onicecandidateerror = (event) => console.debug('[webrtc] ice error', event.errorText);
      peer.oniceconnectionstatechange = () => {
        const state = peer.iceConnectionState as IceIndicatorState;
        console.debug('[webrtc] ice connection', state);
        publishIceState(state);
      };
      peer.onconnectionstatechange = () => {
        console.debug('[webrtc] connection', peer.connectionState);
        if (peer.connectionState !== 'new') publishIceState(peer.connectionState as IceIndicatorState);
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
      if (startRef.current !== attempt) return;
      await peer.setRemoteDescription({ type: 'answer', sdp: answer });
      for (const candidate of pendingCandidatesRef.current) {
        await peer.addIceCandidate(candidate).catch(() => undefined);
      }
      pendingCandidatesRef.current = [];
    } catch (err) {
      if (startRef.current !== attempt) return;
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
      stop(false, 'error');
    }
  }, [deviceId, source, facing, quality, stop]);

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
    const quality = video.getVideoPlaybackQuality?.();
    if (quality && quality.totalVideoFrames > 0) framesSeenRef.current = true;
    return () => {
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
    });
    return () => { off(); };
  }, [deviceId, stop]);

  useEffect(() => () => stop(false), [stop]);

  return { state, error, stream, kind, videoRef, start, stop };
}
