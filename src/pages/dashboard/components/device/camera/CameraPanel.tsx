import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Circle, Crosshair, Download, Image, Loader2, PanelLeftClose, PanelLeftOpen, RefreshCw, Square, Video, VideoOff, Volume2, VolumeX } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, type SelectOption } from '@/components/ui/select';
import { useGainedStream } from '@/hooks/useGainedStream';
import { usePersistentState } from '@/hooks/usePersistentState';
import { useRemoteStream } from '@/hooks/useRemoteStream';
import { base64ToUrl, formatBytes, streamQualityPresets, type StreamQuality } from '@/services/device/commands';
import { cn } from '@/lib/utils';
import { GainControl } from '@/pages/dashboard/components/shared/GainControl';
import { PanelIntro } from '@/pages/dashboard/components/shared/PanelIntro';
import { RecordingList } from '@/pages/dashboard/components/shared/RecordingList';
import { useCameraFrames } from '@/pages/dashboard/hooks/useCameraFrames';
import { downloadUrl, padTime } from '@/pages/dashboard/lib/device-utils';
import type { CameraFacing, LocalRecording, RemoteCommand } from '@/pages/dashboard/types';

const facingOptions: readonly SelectOption<CameraFacing>[] = [
  { value: 'front', label: 'Delantera' },
  { value: 'back', label: 'Trasera' },
];
const streamQualityOptions: readonly SelectOption<StreamQuality>[] = [
  { value: 'low', label: 'Baja (320×240 · 10 fps)' },
  { value: 'medium', label: 'Media (640×480 · 15 fps)' },
  { value: 'high', label: 'Alta (1280×720 · 24 fps)' },
  { value: 'ultra', label: 'Máxima (1920×1080 · 30 fps)' },
];

export function CameraPanel({ deviceId, runCommand, online }: { deviceId: string; runCommand: RemoteCommand; online: boolean }) {
  const [facing, setFacing] = usePersistentState<CameraFacing>('trustlink.ui.camera.facing', 'back');
  const [streamQuality, setStreamQuality] = usePersistentState<StreamQuality>('trustlink.ui.camera.quality', 'medium');
  const [cameraGain, setCameraGain] = usePersistentState<number>('trustlink.ui.camera.gain', 100);
  const [watching, setWatching] = useState(false);
  const [photo, setPhoto] = useState<{ url: string; size: number } | null>(null);
  const [capture, setCapture] = useState<{ url: string; size: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // El vídeo arranca con sonido: el clic en «Ver cámara» da la activación de
  // usuario necesaria para reproducir audio. Se recuerda la preferencia.
  const [muted, setMuted] = usePersistentState<boolean>('trustlink.ui.camera.muted', false);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordings, setRecordings] = useState<LocalRecording[]>([]);
  const [showOverlay, setShowOverlay] = useState(true);
  const [showMini, setShowMini] = useState(true);
  // Vía principal: track WebRTC real de la cámara. JPEG solo como respaldo.
  const live = useRemoteStream(deviceId, { source: 'camera', facing, quality: streamQuality });
  const { frame, error: frameError } = useCameraFrames(deviceId, facing, watching && online && live.state === 'error');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordingsRef = useRef<LocalRecording[]>([]);
  const recordStartRef = useRef(0);
  // El volumen se aplica solo en el navegador: no hace falta tocar la APK.
  const { stream: gainedStream, unlockAudio } = useGainedStream(live.stream, cameraGain);
  const audioTracks = live.stream?.getAudioTracks().length ?? 0;
  useEffect(() => {
    if (videoRef.current && gainedStream) videoRef.current.srcObject = gainedStream;
  }, [gainedStream]);

  const toggleMuted = useCallback(() => {
    setMuted((value) => {
      const next = !value;
      if (!next) unlockAudio();
      return next;
    });
  }, [setMuted, unlockAudio]);

  useEffect(() => {
    if (watching && online) void live.start();
    else live.stop();
    return () => live.stop(false);
  }, [watching, online, facing, streamQuality, live.start, live.stop]); // eslint-disable-line react-hooks/exhaustive-deps

  const attachVideo = useCallback((node: HTMLVideoElement | null) => {
    videoRef.current = node;
    (live.videoRef as { current: HTMLVideoElement | null }).current = node;
  }, [live.videoRef]);

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);
  useEffect(() => () => { if (capture) URL.revokeObjectURL(capture.url); }, [capture]);
  useEffect(() => { recordingsRef.current = recordings; }, [recordings]);
  useEffect(() => () => {
    for (const item of recordingsRef.current) URL.revokeObjectURL(item.url);
  }, []);

  const deleteRecording = useCallback((id: string) => {
    setRecordings((current) => {
      const item = current.find((entry) => entry.id === id);
      if (item) URL.revokeObjectURL(item.url);
      return current.filter((entry) => entry.id !== id);
    });
  }, []);

  useEffect(() => {
    if (!recording) return;
    const id = setInterval(() => setRecordSeconds((Date.now() - recordStartRef.current) / 1000), 250);
    return () => clearInterval(id);
  }, [recording]);

  useEffect(() => {
    if (!frame || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const image = document.createElement('img');
    image.onload = () => ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.src = frame.url;
  }, [frame]);

  const stopRecording = useCallback(() => {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
    recorderRef.current = null;
    setRecording(false);
  }, []);

  useEffect(() => () => stopRecording(), [stopRecording]);

  const takePhoto = async () => {
    setBusy(true);
    setError(null);
    const wasWatching = watching && online;
    // El APK cierra el track WebRTC para liberar el sensor antes de la foto.
    if (wasWatching) live.stop(false);
    try {
      const result = await runCommand('camera.photo', { facing }, 'Tomar foto');
      if (result?.data) setPhoto({ url: base64ToUrl(String(result.data), 'image/jpeg'), size: Number(result.size || 0) });
      else if (result?.error) setError(String(result.error));
    } finally {
      setBusy(false);
      // Si el usuario seguía viendo la cámara, se reanuda el stream.
      if (wasWatching && watching) void live.start();
    }
  };

  const captureImage = () => {
    const video = videoRef.current;
    if (!video || !live.stream) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const context = canvas.getContext('2d');
    if (!context) return;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (blob) setCapture({ url: URL.createObjectURL(blob), size: blob.size });
    }, 'image/jpeg', 0.92);
  };

  const startRecording = () => {
    if (typeof MediaRecorder === 'undefined') {
      setError('Este navegador no permite grabar vídeo');
      return;
    }
    const source = live.stream || (frame && canvasRef.current?.captureStream
      ? canvasRef.current.captureStream(15)
      : null);
    if (!source) {
      setError('Inicia «Ver cámara» antes de grabar');
      return;
    }
    try {
      const recorder = new MediaRecorder(source, { mimeType: 'video/webm;codecs=vp8' });
      const chunks: Blob[] = [];
      const startedAt = Date.now();
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        if (!blob.size) return;
        const stamp = new Date(startedAt);
        const name = `camara-${facing}-${stamp.toISOString().replace(/[:.]/g, '-')}.webm`;
        setRecordings((current) => [...current, {
          id: `${startedAt}-${Math.random().toString(36).slice(2, 8)}`,
          url: URL.createObjectURL(blob),
          name,
          size: blob.size,
          seconds: (Date.now() - startedAt) / 1000,
          at: startedAt,
        }]);
      };
      recorder.start();
      recorderRef.current = recorder;
      recordStartRef.current = startedAt;
      setRecordSeconds(0);
      setRecording(true);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <PanelIntro title="Cámara remota" description="Stream WebRTC en tiempo real de la cámara del dispositivo. Si WebRTC falla, se usa un respaldo de fotogramas JPEG." />
      <div className="flex flex-wrap items-center gap-2">
        <Select label="Cámara" value={facing} onValueChange={setFacing} options={facingOptions} />
        <Select label="Calidad de vídeo" value={streamQuality} onValueChange={setStreamQuality} options={streamQualityOptions} />
        <Button variant="outline" size="sm" onClick={() => void takePhoto()} disabled={!online || busy}>
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Camera size={15} />} Tomar foto
        </Button>
        {watching
          ? <Button variant="outline" size="sm" onClick={() => { setWatching(false); stopRecording(); }}><VideoOff size={15} /> Detener cámara</Button>
          : <Button variant="outline" size="sm" onClick={() => { unlockAudio(); setError(null); setWatching(true); }} disabled={!online}><Video size={15} /> Ver cámara</Button>}
        <Button variant="outline" size="sm" onClick={toggleMuted}>{muted ? <VolumeX size={15} /> : <Volume2 size={15} />}{muted ? 'Activar sonido' : 'Silenciar'}</Button>
        <GainControl label="Audio de cámara" value={cameraGain} onChange={setCameraGain} />
        <Button variant="outline" size="sm" onClick={() => setShowOverlay((value) => !value)} title="Mostrar u ocultar controles flotantes">{showOverlay ? <PanelLeftClose size={15} /> : <PanelLeftOpen size={15} />} Controles</Button>
        <Button variant="outline" size="sm" onClick={() => setShowMini((value) => !value)} title="Mostrar u ocultar miniatura"><Image size={15} /> Miniatura</Button>
        {recording
          ? <Button variant="outline" size="sm" onClick={stopRecording}><Square size={15} /> Detener grabación</Button>
          : <Button variant="outline" size="sm" onClick={startRecording} disabled={!watching || (!live.stream && !frame)}><Circle size={15} className="fill-destructive text-destructive" /> Grabar</Button>}
        {recording && <Badge variant="destructive"><span className="mr-1 inline-block h-2 w-2 animate-pulse rounded-full bg-white" />GRABANDO {padTime(recordSeconds)}</Badge>}
        <Badge variant={live.state === 'streaming' ? 'success' : 'outline'} className="border-border text-muted-foreground">WebRTC: {live.state}</Badge>
        {watching && live.state === 'error' && (
          <Button variant="outline" size="sm" onClick={() => void live.start()}><RefreshCw size={15} /> Reintentar WebRTC</Button>
        )}
        {photo && <button type="button" onClick={() => downloadUrl(photo.url, `camera-${facing}.jpg`, false)} className="inline-flex min-h-[33px] items-center gap-2 rounded-lg border border-border bg-card px-[13px] text-sm"><Download size={15} /> Descargar foto</button>}
        {capture && <button type="button" onClick={() => downloadUrl(capture.url, `captura-${facing}.jpg`, false)} className="inline-flex min-h-[33px] items-center gap-2 rounded-lg border border-border bg-card px-[13px] text-sm"><Download size={15} /> Descargar captura</button>}
      </div>
      {(error || live.error || frameError) && (
        <Alert variant="destructive" className="rounded-md px-3 py-2">
          <AlertDescription>{error || live.error || frameError}</AlertDescription>
        </Alert>
      )}
      <canvas ref={canvasRef} width={1280} height={720} className="hidden" />
      {watching ? (
        <div className="relative overflow-hidden rounded-xl border border-border bg-black">
          {live.stream ? (
            <video ref={attachVideo} autoPlay playsInline muted={muted} className="aspect-video w-full object-contain" />
          ) : frame ? (
            <img src={frame.url} alt="Vista previa de la cámara" className="aspect-video w-full object-contain" />
          ) : (
            <div className="flex aspect-video items-center justify-center gap-2 text-sm text-muted-foreground"><Loader2 size={16} className="animate-spin" /> Conectando con la cámara...</div>
          )}
          {(live.stream || frame) && (
            <>
              {showOverlay && (
                <div className="absolute right-2 top-2 z-10 flex flex-wrap justify-end gap-1.5" role="toolbar" aria-label="Controles flotantes de cámara">
                  <button type="button" aria-label="Tomar foto" title="Tomar foto" onClick={() => void takePhoto()} disabled={!online || busy}
                    className="grid h-9 w-9 place-items-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur hover:bg-black/75 disabled:opacity-50"><Camera size={17} /></button>
                  <button type="button" aria-label="Capturar imagen actual" title="Capturar imagen actual" onClick={captureImage}
                    className="grid h-9 w-9 place-items-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur hover:bg-black/75"><Crosshair size={17} /></button>
                  <button type="button" aria-label={recording ? 'Detener grabación' : 'Grabar vídeo'} title={recording ? 'Detener grabación' : 'Grabar vídeo'} onClick={recording ? stopRecording : startRecording}
                    className={cn('grid h-9 w-9 place-items-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur hover:bg-black/75', recording && 'border-destructive text-destructive')}>
                    {recording ? <Square size={16} fill="currentColor" /> : <Circle size={17} className="fill-destructive text-destructive" />}
                  </button>
                  <button type="button" aria-label={muted ? 'Activar sonido' : 'Silenciar'} title={muted ? 'Activar sonido' : 'Silenciar'} onClick={toggleMuted}
                    className="grid h-9 w-9 place-items-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur hover:bg-black/75">{muted ? <VolumeX size={17} /> : <Volume2 size={17} />}</button>
                  <button type="button" aria-label="Cambiar cámara" title="Cambiar cámara" onClick={() => setFacing((value) => value === 'back' ? 'front' : 'back')}
                    className="grid h-9 w-9 place-items-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur hover:bg-black/75"><RefreshCw size={17} /></button>
                </div>
              )}
              {showMini && (capture || photo || frame) && (
                <div className="absolute bottom-2 left-2 z-10 w-[104px] overflow-hidden rounded-lg border border-white/25 bg-black/55 shadow-lg backdrop-blur">
                  <img src={(capture || photo || frame)?.url} alt="Miniatura de la última imagen" className="aspect-video w-full object-cover" />
                  <span className="block truncate px-1.5 py-1 text-[10px] text-white/80">{capture ? 'Captura' : photo ? 'Foto' : 'Fotograma'}</span>
                </div>
              )}
            </>
          )}
          <div className="flex items-center gap-2 bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            <Badge variant={muted ? 'outline' : 'success'}>{muted ? 'Audio silenciado' : 'Audio activado'}</Badge>
            <Badge variant={audioTracks ? 'success' : 'outline'}>{audioTracks ? `Audio recibido (${audioTracks})` : 'Sin track de audio'}</Badge>
            <span className="ml-auto">{live.stream ? 'Track WebRTC en vivo' : `Fotograma ${frame ? formatBytes(frame.size) : '-'}`} · {facing === 'front' ? 'Delantera' : 'Trasera'} · {streamQualityPresets[streamQuality].width}×{streamQualityPresets[streamQuality].height}@{streamQualityPresets[streamQuality].fps}</span>
          </div>
        </div>
      ) : photo ? (
        <img src={photo.url} alt="Foto tomada por la APK" className="max-h-[420px] w-full rounded-xl border border-border object-contain" />
      ) : (
        <div className="flex aspect-video items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 text-sm text-muted-foreground">
          {online ? 'Pulsa «Tomar foto» o «Ver cámara»' : 'Sin conexión con el dispositivo'}
        </div>
      )}
      {watching && (live.stream || frame) && (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={live.stream ? captureImage : () => frame && setCapture({ url: frame.url, size: frame.size })}><Camera size={15} /> Capturar imagen</Button>
          <span className="text-sm text-muted-foreground">La captura usa la imagen actual de la cámara.</span>
        </div>
      )}
      {(photo || capture) && (
        <p className="text-sm text-muted-foreground">
          {photo && `Foto: ${formatBytes(photo.size)}. `}
          {capture && `Captura: ${formatBytes(capture.size)}.`}
        </p>
      )}
      <RecordingList items={recordings} onDelete={deleteRecording} icon={Video} label="Vídeos grabados" />
    </div>
  );
}
