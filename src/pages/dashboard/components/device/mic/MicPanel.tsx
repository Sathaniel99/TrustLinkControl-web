import { useCallback, useEffect, useRef, useState } from 'react';
import { Circle, Mic, Play, Radio, Square } from 'lucide-react';
import { PanelTitle } from '@/components/dashboard/ui';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Empty, EmptyDescription } from '@/components/ui/empty';
import { useGainedStream } from '@/hooks/useGainedStream';
import { usePersistentState } from '@/hooks/usePersistentState';
import { useRemoteStream } from '@/hooks/useRemoteStream';
import { cn } from '@/lib/utils';
import { GainControl } from '@/pages/dashboard/components/shared/GainControl';
import { PanelIntro } from '@/pages/dashboard/components/shared/PanelIntro';
import { RecordingList } from '@/pages/dashboard/components/shared/RecordingList';
import { padTime } from '@/pages/dashboard/lib/device-utils';
import type { LocalRecording } from '@/pages/dashboard/types';

export function MicPanel({ deviceId, online }: { deviceId: string; online: boolean }) {
  const [liveOn, setLiveOn] = useState(false);
  const [micGain, setMicGain] = usePersistentState<number>('trustlink.ui.mic.gain', 100);
  const [level, setLevel] = useState(0);
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [liveSeconds, setLiveSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [recordings, setRecordings] = useState<LocalRecording[]>([]);
  // Audio continuo por WebRTC: un único track en lugar de un AAC nuevo cada segundo.
  const live = useRemoteStream(deviceId, { source: 'mic' });
  const { start: startLive, stop: stopLive } = live;
  const { stream: gainedStream, unlockAudio } = useGainedStream(live.stream, micGain);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordingsRef = useRef<LocalRecording[]>([]);
  const startRef = useRef(0);
  const liveStartRef = useRef(0);

  useEffect(() => {
    if (liveOn && online) void startLive();
    else stopLive();
    return () => stopLive(false);
  }, [liveOn, online, startLive, stopLive]);

  useEffect(() => {
    const audio = audioRef.current;
    const stream = gainedStream || live.stream;
    if (!audio || !stream) return;
    audio.srcObject = stream;
    void audio.play().catch(() => undefined);
    return () => { audio.srcObject = null; };
  }, [live.stream, gainedStream]);

  // Medidor en tiempo real derivado del mismo track WebRTC (no reinicia el audio).
  useEffect(() => {
    const meterStream = gainedStream || live.stream;
    if (!meterStream?.getAudioTracks().length) {
      setLevel(0);
      return;
    }
    const AudioContextClass = window.AudioContext
      || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    const source = context.createMediaStreamSource(meterStream);
    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.7;
    source.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    let frame = 0;
    void context.resume().catch(() => undefined);
    const tick = () => {
      analyser.getByteTimeDomainData(data);
      let peak = 0;
      for (const sample of data) peak = Math.max(peak, Math.abs(sample - 128) / 128);
      setLevel(Math.round(peak * 100));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      source.disconnect();
      analyser.disconnect();
      void context.close().catch(() => undefined);
      setLevel(0);
    };
  }, [live.stream, gainedStream]);

  useEffect(() => {
    if (!recording) return;
    const id = setInterval(() => setElapsed((Date.now() - startRef.current) / 1000), 250);
    return () => clearInterval(id);
  }, [recording]);

  useEffect(() => {
    if (!liveOn) return;
    const id = setInterval(() => setLiveSeconds((Date.now() - liveStartRef.current) / 1000), 500);
    return () => clearInterval(id);
  }, [liveOn]);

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

  const stopRecording = useCallback(() => {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
    recorderRef.current = null;
    setRecording(false);
  }, []);

  useEffect(() => () => stopRecording(), [stopRecording]);

  const startRecording = () => {
    if (!live.stream?.getAudioTracks().length || typeof MediaRecorder === 'undefined') {
      setError('El track de audio aún no está listo');
      return;
    }
    try {
      const recorder = new MediaRecorder(live.stream);
      const chunks: Blob[] = [];
      const mime = recorder.mimeType || 'audio/mp3';
      const startedAt = Date.now();
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mime });
        if (!blob.size) return;
        setRecordings((current) => [...current, {
          id: `${startedAt}-${Math.random().toString(36).slice(2, 8)}`,
          url: URL.createObjectURL(blob),
          name: `microfono-${new Date(startedAt).toISOString().replace(/[:.]/g, '-')}.mp3`,
          size: blob.size,
          seconds: (Date.now() - startedAt) / 1000,
          at: startedAt,
        }]);
      };
      recorder.start();
      recorderRef.current = recorder;
      startRef.current = startedAt;
      setElapsed(0);
      setRecording(true);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <PanelIntro title="Micrófono remoto" description="Audio continuo del teléfono por WebRTC. Cada grabación se guarda por separado en una lista local: puedes descargarla o borrarla; al recargar la página desaparece." />
      <div className="flex flex-wrap items-center gap-2">
        {liveOn
          ? <Button variant="outline" size="sm" onClick={() => { setLiveOn(false); setLiveSeconds(0); stopRecording(); }}><Square size={15} /> Detener micrófono</Button>
          : <Button variant="outline" size="sm" onClick={() => { unlockAudio(); setError(null); liveStartRef.current = Date.now(); setLiveSeconds(0); setLiveOn(true); }} disabled={!online}><Mic size={15} /> Iniciar micrófono</Button>}
        {recording
          ? <Button variant="outline" size="sm" onClick={stopRecording}><Square size={15} /> Detener grabación</Button>
          : <Button variant="outline" size="sm" onClick={startRecording} disabled={!live.stream}><Circle size={15} className="fill-destructive text-destructive" /> Grabar</Button>}
        {recording && <Badge variant="destructive"><span className="mr-1 inline-block h-2 w-2 animate-pulse rounded-full bg-white" />GRABANDO {padTime(elapsed)}</Badge>}
        {liveOn && <Badge variant={live.state === 'streaming' ? 'success' : 'outline'}><Radio size={12} /> {live.state === 'streaming' ? 'EN VIVO' : live.state.toUpperCase()} {padTime(liveSeconds)}</Badge>}
        <GainControl label="Micrófono" value={micGain} onChange={setMicGain} />
      </div>
      {(error || live.error) && (
        <Alert variant="destructive" className="rounded-md px-3 py-2">
          <AlertDescription>{error || live.error}</AlertDescription>
        </Alert>
      )}
      <audio ref={audioRef} className="hidden" />
      {liveOn ? (
        <div className="rounded-[10px] border border-border bg-muted/30 p-3">
          <div className="flex items-center gap-2"><Radio size={16} className="text-[color:var(--primary)]" /><PanelTitle>Audio en vivo</PanelTitle><span className="ml-auto text-sm text-muted-foreground">{live.state === 'streaming' ? 'Track WebRTC continuo' : 'Conectando...'}</span></div>
          <div className="mt-3 flex items-center gap-2" role="meter" aria-label="Nivel del micrófono" aria-valuemin={0} aria-valuemax={100} aria-valuenow={level}>
            <Mic size={14} className="shrink-0 text-muted-foreground" />
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
              <div className={cn('h-full rounded-full transition-[width] duration-100', level > 85 ? 'bg-destructive' : 'bg-[color:var(--primary)]')} style={{ width: `${level}%` }} />
            </div>
            <span className="w-9 text-right text-xs tabular-nums text-muted-foreground">{level}%</span>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">El micrófono ya no se reinicia cada segundo. Pulsa «Grabar» para guardar el audio que se está escuchando.</p>
          <Button variant="outline" size="sm" onClick={() => void audioRef.current?.play().catch(() => setError('El navegador bloqueó la reproducción; pulsa de nuevo para reproducir'))}><Play size={15} /> Reproducir audio</Button>
        </div>
      ) : (
        <Empty className="min-h-[150px] rounded-none border-0 p-6 text-base"><EmptyDescription>{online ? 'Pulsa «Iniciar micrófono» para escuchar el teléfono' : 'Sin conexión con el dispositivo'}</EmptyDescription></Empty>
      )}
      <RecordingList items={recordings} onDelete={deleteRecording} icon={Mic} label="Grabaciones locales" />
    </div>
  );
}
