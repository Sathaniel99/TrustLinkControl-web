import { Label } from '@/components/ui/label';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CalendarClock, Circle, Download, Mic, Play, Radio, RefreshCw, Square, Trash2 } from 'lucide-react';
import { PanelTitle } from '@/components/dashboard/DashboardUi';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Empty, EmptyDescription } from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { useGainedStream } from '@/hooks/useGainedStream';
import { usePersistentState } from '@/hooks/usePersistentState';
import { useRemoteStream } from '@/hooks/useRemoteStream';
import { cn } from '@/lib/utils';
import { GainControl } from '@/pages/dashboard/components/shared/GainControl';
import { PanelIntro } from '@/pages/dashboard/components/shared/PanelIntro';
import { RecordingList } from '@/pages/dashboard/components/shared/RecordingList';
import { downloadUrl, formatRecordDuration, padTime, recordFileName } from '@/pages/dashboard/lib/device-utils';
import type { LocalRecording } from '@/pages/dashboard/types';
import {
  deviceCommands,
  formatBytes,
  formatTimestamp,
  rangeUrl,
  type DeviceAudioSchedule,
  type DeviceRecording,
} from '@/services/device/commands';
import { deviceSocket } from '@/services/realtime/deviceSocket';
import { useAuthStore } from '@/store/auth';

const RECORDS_ROOT = '/storage/emulated/0/Android/media/com.androidaccessgame/records';
const RECORD_NAME_RE = /^record-\d{2}_\d{2}_\d{4}_-_\d{2}_\d{2}_-_\d+h\d{2}m(_\d+)?\.m4a$/;
const SCHEDULE_EVENTS = new Set([
  'audio.schedule.started',
  'audio.schedule.completed',
  'audio.schedule.failed',
]);
const SCHEDULE_STATE_LABELS: Record<string, string> = {
  scheduled: 'Programada',
  recording: 'Grabando',
  completed: 'Completada',
  failed: 'Falló',
  cancelled: 'Cancelada',
};

function localDateInput(date: Date) {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function localTimeInput(date: Date) {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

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
  const onlineRef = useRef(online);
  onlineRef.current = online;
  const token = useAuthStore((state) => state.token);
  const [scheduleDate, setScheduleDate] = useState(() => localDateInput(new Date()));
  const [scheduleStart, setScheduleStart] = useState(() => {
    const d = new Date(Date.now() + 60_000);
    return localTimeInput(d);
  });
  const [scheduleEnd, setScheduleEnd] = useState(() => {
    const d = new Date(Date.now() + 2 * 3600_000);
    return localTimeInput(d);
  });
  const [schedule, setSchedule] = useState<DeviceAudioSchedule | null>(null);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [scheduleBusy, setScheduleBusy] = useState(false);
  const [remoteRecordings, setRemoteRecordings] = useState<DeviceRecording[]>([]);
  const [remoteError, setRemoteError] = useState<string | null>(null);
  const [remoteLoading, setRemoteLoading] = useState(false);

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

  const refreshSchedule = useCallback(async () => {
    if (!onlineRef.current) return;
    try {
      const res = await deviceCommands.audioScheduleStatus(deviceId);
      if (!onlineRef.current) return;
      setSchedule(res.schedule ?? null);
    } catch (err) {
      if (onlineRef.current) setScheduleError(err instanceof Error ? err.message : String(err));
    }
  }, [deviceId]);

  const refreshRemote = useCallback(async () => {
    if (!onlineRef.current) return;
    setRemoteLoading(true);
    try {
      let items: DeviceRecording[] = [];
      try {
        const res = await deviceCommands.audioRecordingsList(deviceId);
        items = (res.recordings ?? []).filter((entry) => RECORD_NAME_RE.test(entry.name));
      } catch {
        // Variantes con almacenamiento interno concedido: listar la carpeta directamente.
        const status = await deviceCommands.internalStatus(deviceId);
        if (!status.access) throw new Error('Sin acceso a la carpeta de grabaciones del teléfono');
        const listed = await deviceCommands.internalList(deviceId, RECORDS_ROOT);
        items = (listed.files ?? [])
          .filter((entry) => !entry.is_directory && RECORD_NAME_RE.test(entry.name))
          .map((entry) => ({
            name: entry.name,
            path: entry.path || `${RECORDS_ROOT}/${entry.name}`,
            size: entry.size,
            modified_at: entry.modified,
            created_at: entry.modified,
          }));
      }
      if (!onlineRef.current) return;
      setRemoteRecordings(items.sort((a, b) => (b.created_at ?? b.modified_at ?? 0) - (a.created_at ?? a.modified_at ?? 0)));
      setRemoteError(null);
    } catch (err) {
      if (onlineRef.current) setRemoteError(err instanceof Error ? err.message : String(err));
    } finally {
      if (onlineRef.current) setRemoteLoading(false);
    }
  }, [deviceId]);

  useEffect(() => {
    if (!online) {
      setSchedule(null);
      setRemoteRecordings([]);
      return;
    }
    void refreshSchedule();
    void refreshRemote();
  }, [online, refreshSchedule, refreshRemote]);

  useEffect(() => deviceSocket.onConnection((connected) => {
    if (connected) {
      void refreshSchedule();
      void refreshRemote();
    }
  }), [refreshSchedule, refreshRemote]);

  useEffect(() => deviceSocket.on((msg) => {
    if (msg.device_id !== deviceId || !SCHEDULE_EVENTS.has(msg.event || '')) return;
    void refreshSchedule();
    void refreshRemote();
  }), [deviceId, refreshSchedule, refreshRemote]);

  const saveSchedule = async () => {
    if (!scheduleDate || !scheduleStart || !scheduleEnd) {
      setScheduleError('Completa la fecha, la hora de inicio y la hora de fin');
      return;
    }
    if (scheduleEnd <= scheduleStart) {
      setScheduleError('El fin debe ser posterior al inicio, dentro del mismo día (máx. 12 h)');
      return;
    }
    setScheduleBusy(true);
    try {
      const res = await deviceCommands.audioScheduleSet(deviceId, {
        date: scheduleDate,
        start_hhmm: scheduleStart,
        end_hhmm: scheduleEnd,
      });
      setSchedule(res.schedule ?? null);
      setScheduleError(null);
    } catch (err) {
      setScheduleError(err instanceof Error ? err.message : String(err));
    } finally {
      setScheduleBusy(false);
    }
  };

  const clearSchedule = async () => {
    setScheduleBusy(true);
    try {
      const res = await deviceCommands.audioScheduleClear(deviceId);
      setSchedule(res.schedule ?? null);
      setScheduleError(null);
    } catch (err) {
      setScheduleError(err instanceof Error ? err.message : String(err));
    } finally {
      setScheduleBusy(false);
    }
  };

  const downloadRemote = (item: DeviceRecording) => {
    // Siempre por source=recordings (audio.recordings.read): la carpeta es
    // propiedad de la app y no exige MANAGE_EXTERNAL_STORAGE, a diferencia de
    // internal.read (ruta absoluta).
    const href = rangeUrl(deviceId, token, {
      source: 'recordings',
      name: item.name,
      size: item.size,
    });
    downloadUrl(href, item.name, true);
  };

  const deleteRemote = async (item: DeviceRecording) => {
    try {
      await deviceCommands.audioRecordingsDelete(deviceId, item.name);
      setRemoteRecordings((current) => current.filter((entry) => entry.name !== item.name));
      setRemoteError(null);
    } catch (err) {
      setRemoteError(err instanceof Error ? err.message : String(err));
    }
  };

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
        const seconds = (Date.now() - startedAt) / 1000;
        setRecordings((current) => {
          const name = recordFileName(startedAt, seconds, recorder.mimeType, current.map((item) => item.name));
          return [...current, {
            id: `${startedAt}-${Math.random().toString(36).slice(2, 8)}`,
            url: URL.createObjectURL(blob),
            name,
            size: blob.size,
            seconds,
            at: startedAt,
          }];
        });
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
      <PanelIntro title="Micrófono remoto" description="Audio continuo del teléfono por WebRTC, grabaciones locales del navegador y grabación programada one-shot en el teléfono (funciona sin conexión)." />
      <div className="rounded-[10px] border border-border bg-muted/20 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <CalendarClock size={16} className="text-[color:var(--primary)]" />
          <PanelTitle>Grabación programada (una sola vez)</PanelTitle>
          {schedule?.state && schedule.state !== 'idle' && (
            <Badge variant={schedule.state === 'recording' ? 'destructive' : schedule.state === 'failed' ? 'destructive' : 'outline'}>
              {SCHEDULE_STATE_LABELS[schedule.state] || schedule.state}
            </Badge>
          )}
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Se ejecuta una sola vez en la fecha y franja indicadas; sigue funcionando sin conexión y no se repite.
          Calidad: AAC 192 kbps, 44,1 kHz, estéreo. Notificación FGS e indicador de privacidad obligatorios.
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <Label className="flex flex-col items-stretch gap-1 text-xs leading-normal font-normal text-muted-foreground">
            Fecha
            <Input type="date" value={scheduleDate} onChange={(e) => setScheduleDate(e.target.value)} disabled={!online || scheduleBusy} className="h-9 w-[148px] text-sm" />
          </Label>
          <Label className="flex flex-col items-stretch gap-1 text-xs leading-normal font-normal text-muted-foreground">
            Inicio
            <Input type="time" value={scheduleStart} onChange={(e) => setScheduleStart(e.target.value)} disabled={!online || scheduleBusy} className="h-9 w-[104px] text-sm" />
          </Label>
          <Label className="flex flex-col items-stretch gap-1 text-xs leading-normal font-normal text-muted-foreground">
            Fin
            <Input type="time" value={scheduleEnd} onChange={(e) => setScheduleEnd(e.target.value)} disabled={!online || scheduleBusy} className="h-9 w-[104px] text-sm" />
          </Label>
          <Button size="sm" onClick={() => void saveSchedule()} disabled={!online || scheduleBusy}><CalendarClock size={15} /> Guardar</Button>
          {(schedule?.state === 'scheduled' || schedule?.state === 'recording') && (
            <Button variant="outline" size="sm" onClick={() => void clearSchedule()} disabled={!online || scheduleBusy}><Square size={15} /> Cancelar</Button>
          )}
        </div>
        {schedule?.date && schedule?.start_hhmm && schedule?.end_hhmm && (
          <p className="mt-2 text-xs text-muted-foreground">
            Programada: {schedule.date} de {schedule.start_hhmm} a {schedule.end_hhmm}
            {schedule.last_file_name ? ` · Último archivo: ${schedule.last_file_name}` : ''}
          </p>
        )}
        {scheduleError && <p className="mt-2 text-sm text-destructive">{scheduleError}</p>}
      </div>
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
      <div className="rounded-[10px] border border-border bg-muted/20 p-2">
        <div className="mb-2 flex flex-wrap items-center gap-2 px-1 text-sm font-semibold text-foreground">
          <Mic size={15} className="text-[color:var(--primary)]" /> Grabaciones en el teléfono ({remoteRecordings.length})
          <span className="ml-auto text-xs font-normal text-muted-foreground">Se borran a los 30 días o al desvincular</span>
          <Button variant="ghost" size="sm" onClick={() => void refreshRemote()} disabled={!online || remoteLoading} aria-label="Actualizar grabaciones del teléfono"><RefreshCw size={14} /></Button>
        </div>
        {remoteError && <p className="px-1 pb-2 text-sm text-destructive">{remoteError}</p>}
        {!remoteRecordings.length && !remoteLoading && !remoteError && (
          <p className="px-1 text-sm text-muted-foreground">Sin grabaciones en {RECORDS_ROOT}</p>
        )}
        {!!remoteRecordings.length && (
          <ul className="flex max-h-[260px] flex-col gap-1 overflow-y-auto">
            {remoteRecordings.map((item) => (
              <li key={item.name} className="flex items-center gap-2 rounded-md border border-border bg-card px-2 py-1.5 text-sm">
                <Mic size={15} className="shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate" title={`${item.path} · ${formatTimestamp(item.created_at ?? item.modified_at ?? 0)}`}>{item.name}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {formatBytes(item.size)} · {item.duration_label || formatRecordDuration(item.size / (192_000 / 8))}
                </span>
                <Button variant="ghost" size="icon-xs" type="button" aria-label={`Descargar ${item.name}`} title="Descargar" onClick={() => downloadRemote(item)} className="h-7 w-7 shrink-0 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"><Download size={14} /></Button>
                <Button variant="ghost" size="icon-xs" type="button" aria-label={`Eliminar ${item.name}`} title="Eliminar" onClick={() => void deleteRemote(item)} className="h-7 w-7 shrink-0 rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><Trash2 size={14} /></Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
