import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownUp, ArrowLeft, Bell, Camera, Check, CheckCheck, Circle, Clock3, Crosshair, Download,
  FileText, Folder, Home, Image, Info, Layers, Loader2, MapPin, Maximize2, Mic, Minimize2,
  BatteryCharging, BatteryMedium, MessageSquare, Minus, Monitor, Navigation, PanelLeftClose, PanelLeftOpen, Phone, Play,
  Radio, RefreshCw, Search, Send, ShieldCheck, Square, Star, Trash2, Users, Video, VideoOff,
  Volume2, VolumeX, Wifi, WifiOff, X,
} from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useNavigate, useParams } from 'react-router-dom';
import api from '@/lib/api';
import { endRemoteSession, startRemoteSession } from '@/lib/deviceApi';
import {
  base64ToUrl, formatBytes, formatTimestamp, guessMime, rangeUrl, streamQualityPresets,
  type CallEntry, type ContactEntry, type FileEntry, type LocationData,
  type LocationStatus, type SmsEntry, type StreamQuality,
} from '@/lib/device-commands';
import { formatClock, formatRelativeTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useRemoteStream, type IceIndicatorState } from '@/hooks/useRemoteStream';
import { useDeviceCommand } from '@/hooks/useDeviceCommand';
import { usePersistentState } from '@/hooks/usePersistentState';
import { useGainedStream } from '@/hooks/useGainedStream';
import { useRemoteSessions } from '@/hooks/useDeviceData';
import { deviceSocket, type SignalMessage } from '@/lib/ws';
import { useAuthStore } from '@/store/auth';
import { useDeviceStore } from '@/store/devices';
import type { Device as DeviceData } from '@/store/devices';
import { useThemeStore } from '@/store/theme';
import type { DeviceSettings, DeviceSettingsPatch, RemoteSession } from '@/store/family';
import { useDeviceSettings, useFamilyStore } from '@/store/family';
import { Badge } from '@/components/ui/badge';
import { Breadcrumb, BreadcrumbButton, BreadcrumbItem, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import { Input } from '@/components/ui/input';
import { Select, type SelectOption } from '@/components/ui/select';
import { sectionDetails } from '@/components/dashboard/dashboard-types';
import type { Tone } from '@/components/dashboard/dashboard-tokens';
import { EmptyState, IconTile, PanelDescription, PanelTitle, PrimaryButton, SecondaryButton, TextLink, ToggleRow } from '@/components/dashboard/ui';

const tabs = [
  { id: 'overview', label: 'Resumen', icon: Info },
  { id: 'files', label: 'Archivos', icon: Folder },
  { id: 'camera', label: 'Cámara', icon: Camera },
  { id: 'streaming', label: 'Transmisión', icon: Monitor },
  { id: 'mic', label: 'Micrófono', icon: Mic },
  { id: 'sms', label: 'Mensajes', icon: MessageSquare },
  { id: 'calls', label: 'Llamadas', icon: Phone },
  { id: 'location', label: 'Ubicación', icon: MapPin },
  { id: 'notifications', label: 'Notificaciones', icon: Bell },
] as const;

const monitoredTypes = new Set(['response', 'file-chunk', 'webrtc', 'event', 'notification', 'log', 'error']);

type FileView = 'grid' | 'list' | 'compact';
type ImageQuality = 'auto' | 'high' | 'medium' | 'low' | 'full';
type CameraFacing = 'back' | 'front';
type MapLayer = 'streets' | 'satellite';
type Geofence = { id: string; label: string; lat: number; lon: number; radius: number; inside: boolean };

const layerOptions: readonly SelectOption<MapLayer>[] = [
  { value: 'streets', label: 'Calles' },
  { value: 'satellite', label: 'Satélite' },
];

const intervalOptions: readonly SelectOption<string>[] = [
  { value: '10', label: '10 s' },
  { value: '30', label: '30 s' },
  { value: '60', label: '1 min' },
  { value: '300', label: '5 min' },
];

const viewOptions: readonly SelectOption<FileView>[] = [
  { value: 'grid', label: 'Miniaturas' },
  { value: 'list', label: 'Lista' },
  { value: 'compact', label: 'Compacta' },
];
const sortOptions: readonly SelectOption<'name' | 'size' | 'date'>[] = [
  { value: 'date', label: 'Fecha' },
  { value: 'name', label: 'Nombre' },
  { value: 'size', label: 'Tamaño' },
];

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

const qualityOptions: readonly SelectOption<ImageQuality>[] = [
  { value: 'auto', label: 'Automática' },
  { value: 'high', label: 'Alta (1280 px)' },
  { value: 'medium', label: 'Media (720 px)' },
  { value: 'low', label: 'Baja (320 px)' },
  { value: 'full', label: 'Original' },
];

function thumbnailMax(quality: ImageQuality, size: number) {
  if (quality === 'full') return 0;
  if (quality !== 'auto') return { high: 1280, medium: 720, low: 320 }[quality];
  if (size > 8 * 1024 * 1024) return 480;
  if (size > 2 * 1024 * 1024) return 720;
  if (size > 400 * 1024) return 1024;
  return 1280;
}

interface ConsoleMessage {
  id: string;
  direction: 'in' | 'out';
  type: string;
  detail: string;
  at: string;
}

type CommandResult = Record<string, any> | null;
type RemoteCommand = (command: string, params?: Record<string, unknown>, label?: string) => Promise<CommandResult>;

function makeId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

function padTime(seconds: number) {
  const value = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
}

/** Distancia aproximada en metros para evaluar geocercas en el navegador. */
function distanceMeters(lat1: number, lon1: number, lat2: number, lon2: number) {
  const radians = (value: number) => value * Math.PI / 180;
  const dLat = radians(lat2 - lat1);
  const dLon = radians(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Ajusta una ventana a mitades/cuadrantes cuando se suelta cerca de un borde. */
function snapTarget(rect: DesktopRect, bounds: DesktopBounds): DesktopRect | null {
  const edge = 12;
  const left = rect.x <= edge;
  const right = rect.x + rect.width >= bounds.width - edge;
  const top = rect.y <= edge;
  const bottom = rect.y + rect.height >= bounds.height - edge;
  if (!left && !right && !top && !bottom) return null;
  const halfWidth = Math.floor(bounds.width / 2);
  const halfHeight = Math.floor(bounds.height / 2);
  const x = left ? 0 : right ? bounds.width - halfWidth : rect.x;
  const y = top ? 0 : bottom ? bounds.height - halfHeight : rect.y;
  return {
    x,
    y,
    width: left || right ? halfWidth : bounds.width,
    height: top || bottom ? halfHeight : bounds.height,
  };
}

function useSocketConnected() {
  const [connected, setConnected] = useState(deviceSocket.isConnected());
  useEffect(() => {
    setConnected(deviceSocket.isConnected());
    return deviceSocket.onConnection(setConnected);
  }, []);
  return connected;
}

function useIceIndicator() {
  const [state, setState] = useState<IceIndicatorState>('idle');
  useEffect(() => {
    const onIce = (event: Event) => setState((event as CustomEvent<IceIndicatorState>).detail);
    window.addEventListener('airdroid-ice-state', onIce);
    return () => window.removeEventListener('airdroid-ice-state', onIce);
  }, []);
  return state;
}

function useDevicePresence(id?: string) {
  const upsert = useDeviceStore((state) => state.upsert);
  const [onlineWs, setOnlineWs] = useState<boolean | null>(null);
  const connected = useSocketConnected();

  useEffect(() => {
    if (!id) return;
    let active = true;
    const load = async () => {
      try {
        const response = await api.get(`/api/devices/${id}`);
        if (!active) return;
        upsert(response.data.device);
        setOnlineWs(response.data.online_ws);
      } catch {
        /* se muestra el dispositivo guardado */
      }
    };

    void load();
    deviceSocket.subscribe(id);
    const off = deviceSocket.on((message) => {
      if (message.type === 'presence' && message.device_id === id) void load();
    });
    return () => {
      active = false;
      deviceSocket.unsubscribe(id);
      off();
    };
  }, [id, upsert, connected]);

  return onlineWs;
}

function useDeviceMessages(deviceId?: string, canSend = false, deviceLabel = 'Dispositivo') {
  const [messages, setMessages] = useState<ConsoleMessage[]>([]);
  const addActivity = useFamilyStore((state) => state.addActivity);
  // Todas las órdenes del escritorio pasan por el mismo envoltorio: timeout,
  // cancelación, estado y errores uniformes.
  const { run } = useDeviceCommand(deviceId, canSend);

  const append = useCallback((message: ConsoleMessage) => {
    setMessages((current) => [...current.slice(-99), message]);
  }, []);

  useEffect(() => {
    if (!deviceId) return;
    const off = deviceSocket.on((message) => {
      if (message.device_id && message.device_id !== deviceId) return;
      if (!monitoredTypes.has(message.type)) return;
      const payload = message.payload ?? {};
      const detail = payload.error || payload.message || JSON.stringify(payload);
      append({
        id: makeId(),
        direction: 'in',
        type: message.type === 'event' && message.event ? `event:${message.event}` : message.type,
        detail: String(detail).slice(0, 4000),
        at: new Date().toISOString(),
      });
    });
    return () => { off(); };
  }, [deviceId, append]);

  const runCommand = useCallback<RemoteCommand>(async (command, params = {}, label = command) => {
    if (!deviceId || !canSend) {
      const detail = `${label}: el dispositivo no está disponible`;
      append({ id: makeId(), direction: 'in', type: 'sin-conexión', detail, at: new Date().toISOString() });
      showToast('Dispositivo no disponible', detail, 'error');
      return null;
    }
    append({
      id: makeId(), direction: 'out', type: command,
      detail: JSON.stringify(params), at: new Date().toISOString(),
    });
    try {
      const result = await run<CommandResult>(command, params, { timeoutMs: 40000 });
      addActivity(deviceId, { title: `Comando: ${label}`, detail: deviceLabel, tone: 'blue' });
      return result;
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      append({ id: makeId(), direction: 'in', type: 'error', detail, at: new Date().toISOString() });
      addActivity(deviceId, { title: `Error en ${label}`, detail, tone: 'amber' });
      showToast(`Error en ${label}`, detail, 'error');
      return null;
    }
  }, [deviceId, canSend, append, addActivity, deviceLabel, run]);

  const clear = useCallback(() => setMessages([]), []);
  return { messages, runCommand, clear };
}

/** Reutiliza la sesión abierta después de recargar la página. */
function useRemoteSession(deviceId?: string, deviceLabel = 'Dispositivo') {
  const [sessionId, setSessionId] = useState<string | null>(() => {
    if (!deviceId || typeof localStorage === 'undefined') return null;
    return localStorage.getItem(`airdroid-session-${deviceId}`);
  });
  const [busy, setBusy] = useState(false);
  const { sessions, refresh } = useRemoteSessions();
  const addActivity = useFamilyStore((state) => state.addActivity);

  useEffect(() => {
    if (!deviceId) return;
    const active = sessions.find((session) =>
      !session.ended_at &&
      (session.device_id === deviceId ||
        (!session.device_id && (session.device_name === deviceLabel || session.device_model === deviceLabel)))
    );
    if (active) {
      setSessionId(active.id);
      localStorage.setItem(`airdroid-session-${deviceId}`, active.id);
    } else if (sessionId && !sessions.some((session) => session.id === sessionId && !session.ended_at)) {
      setSessionId(null);
      localStorage.removeItem(`airdroid-session-${deviceId}`);
    }
  }, [deviceId, deviceLabel, sessions, sessionId]);

  const start = async () => {
    if (!deviceId) return;
    setBusy(true);
    try {
      const response = await startRemoteSession(deviceId);
      setSessionId(response.session_id);
      localStorage.setItem(`airdroid-session-${deviceId}`, response.session_id);
      addActivity(deviceId, { title: 'Sesión remota iniciada', detail: deviceLabel, tone: 'mint' });
      await refresh();
    } catch {
      addActivity(deviceId, { title: 'No se pudo iniciar la sesión', detail: 'Revisa la conexión con el servidor', tone: 'amber' });
    } finally {
      setBusy(false);
    }
  };

  const end = async () => {
    if (!deviceId || !sessionId) return;
    const currentId = sessionId;
    setBusy(true);
    try {
      try {
        await endRemoteSession(currentId);
      } catch {
        /* se cierra la sesión local de todos modos */
      }
      setSessionId(null);
      localStorage.removeItem(`airdroid-session-${deviceId}`);
      addActivity(deviceId, { title: 'Sesión remota finalizada', detail: deviceLabel, tone: 'amber' });
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  return { sessions, sessionId, busy, start, end };
}

function PanelIntro({ title, description }: { title: string; description: string }) {
  return (
    <div>
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
    </div>
  );
}

function ErrorLine({ error }: { error: string | null }) {
  if (!error) return null;
  return <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">{error}</p>;
}

type ToastTone = 'success' | 'error' | 'info';
type ToastItem = { id: string; title: string; detail?: string; tone: ToastTone };

/** Avisos accesibles sin propagar props por toda la vista del dispositivo. */
function showToast(title: string, detail?: string, tone: ToastTone = 'info') {
  window.dispatchEvent(new CustomEvent<ToastItem>('airdroid-toast', {
    detail: { id: makeId(), title, detail, tone },
  }));
}

function ToastStack() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    const onToast = (event: Event) => {
      const toast = (event as CustomEvent<ToastItem>).detail;
      setItems((current) => [...current.slice(-3), toast]);
      window.setTimeout(() => setItems((current) => current.filter((item) => item.id !== toast.id)), 4200);
    };
    window.addEventListener('airdroid-toast', onToast);
    return () => window.removeEventListener('airdroid-toast', onToast);
  }, []);

  return (
    <div className="pointer-events-none absolute right-3 top-3 z-[9999] flex w-[min(320px,calc(100%-24px))] flex-col gap-2" role="status" aria-live="polite" aria-atomic="false">
      {items.map((item) => (
        <div key={item.id} className={cn(
          'rounded-lg border bg-card/95 px-3 py-2 text-sm shadow-lg backdrop-blur',
          item.tone === 'success' && 'border-[color:var(--primary)]',
          item.tone === 'error' && 'border-destructive/60 text-destructive',
          item.tone === 'info' && 'border-border',
        )}>
          <strong className="block font-semibold">{item.title}</strong>
          {item.detail && <span className="mt-1 block text-xs text-muted-foreground">{item.detail}</span>}
        </div>
      ))}
    </div>
  );
}

function ToolbarButton({ onClick, disabled, children, title }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <SecondaryButton disabled={disabled} onClick={onClick} title={title}>{children}</SecondaryButton>;
}

/** Ganancia del audio capturado en el dispositivo (100% = normal, 400% = +12 dB). */
function GainControl({
  label, value, onChange, disabled,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex h-10 items-center gap-2 rounded-lg border border-border bg-background/60 px-3 text-sm text-muted-foreground">
      <Volume2 size={15} className="shrink-0 text-[color:var(--primary)]" />
      <span className="whitespace-nowrap">{label}</span>
      <input
        type="range"
        min={100}
        max={400}
        step={25}
        value={value}
        disabled={disabled}
        aria-label={`Volumen de ${label.toLowerCase()}`}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-1.5 w-28 cursor-pointer accent-[color:var(--primary)] disabled:cursor-not-allowed disabled:opacity-50"
      />
      <span className="w-11 text-right text-xs tabular-nums text-foreground">{value}%</span>
    </label>
  );
}

type LocalRecording = {
  id: string;
  url: string;
  name: string;
  size: number;
  seconds: number;
  at: number;
};

/** Lista en memoria de grabaciones: cada una conserva su Blob y se descarga por separado. */
function RecordingList({ items, onDelete, icon: Icon, label }: {
  items: LocalRecording[];
  onDelete: (id: string) => void;
  icon: typeof Video;
  label: string;
}) {
  if (!items.length) return null;
  return (
    <div className="rounded-[10px] border border-border bg-muted/20 p-2">
      <div className="mb-2 flex flex-wrap items-center gap-2 px-1 text-sm font-semibold text-foreground">
        <Icon size={15} className="text-[color:var(--primary)]" /> {label} ({items.length})
        <span className="ml-auto text-xs font-normal text-muted-foreground">Lista local · se borra al recargar</span>
      </div>
      <ul className="flex max-h-[220px] flex-col gap-1 overflow-y-auto">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-2 rounded-md border border-border bg-card px-2 py-1.5 text-sm">
            <Icon size={15} className="shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate" title={`${item.name} · ${formatTimestamp(item.at)}`}>{item.name}</span>
            <span className="shrink-0 text-xs text-muted-foreground">{formatBytes(item.size)} · {padTime(item.seconds)}</span>
            <button type="button" aria-label={`Descargar ${item.name}`} title="Descargar" onClick={() => downloadUrl(item.url, item.name, false)} className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"><Download size={14} /></button>
            <button type="button" aria-label={`Eliminar ${item.name}`} title="Eliminar" onClick={() => onDelete(item.id)} className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><Trash2 size={14} /></button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function DeviceOverview({
  device, settings, updateSettings, sessions, onCommand, canSend,
}: {
  device: DeviceData;
  settings: DeviceSettings;
  updateSettings: (patch: DeviceSettingsPatch, activity?: { title: string; detail: string; tone?: Tone }) => void;
  sessions: RemoteSession[];
  onCommand: RemoteCommand;
  canSend: boolean;
}) {
  const upsert = useDeviceStore((state) => state.upsert);
  const [refreshing, setRefreshing] = useState(false);
  const [batteryError, setBatteryError] = useState<string | null>(null);

  const refreshBattery = async () => {
    setRefreshing(true);
    setBatteryError(null);
    try {
      const result = await onCommand('battery.get', {}, 'Consultar batería');
      const level = typeof result?.level === 'number' && result.level >= 0 ? result.level : null;
      if (level === null) throw new Error('La APK no devolvió el nivel de batería');
      upsert({ ...device, battery_level: level, charging: Boolean(result?.charging) });
    } catch (error) {
      setBatteryError(error instanceof Error ? error.message : String(error));
    } finally {
      setRefreshing(false);
    }
  };

  const info: { label: string; value: string; icon: typeof Info; tone: Tone }[] = [
    { label: 'Fabricante', value: device.manufacturer || '-', icon: Info, tone: 'mint' },
    { label: 'Modelo', value: device.model || '-', icon: Image, tone: 'blue' },
    { label: 'Android / SDK', value: `${device.android_version || '-'} / ${device.sdk_level ?? '-'}`, icon: Phone, tone: 'violet' },
  ];
  const deviceSessions = sessions.filter((session) => !session.device_name || session.device_name === device.name || session.device_model === device.model);
  const label = device.name || device.model || 'Dispositivo';

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 min-[1100px]:grid-cols-4">
        {info.map(({ label: infoLabel, value, icon: Icon, tone }) => (
          <div key={infoLabel} className="min-w-0 rounded-[10px] border border-border bg-muted/55 p-4">
            <div className="flex items-center gap-2">
              <IconTile tone={tone} className="h-6 w-6 shrink-0 rounded-md"><Icon size={14} /></IconTile>
              <p className="truncate text-base font-semibold uppercase tracking-wide text-muted-foreground/80">{infoLabel}</p>
            </div>
            <p className="mt-2 truncate text-base font-medium text-foreground" title={value}>{value}</p>
          </div>
        ))}
        <div className="min-w-0 rounded-[10px] border border-border bg-muted/55 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <IconTile tone="amber" className="h-6 w-6 shrink-0 rounded-md"><BatteryMedium size={14} /></IconTile>
            <p className="truncate text-base font-semibold uppercase tracking-wide text-muted-foreground/80">Batería</p>
            <button
              type="button"
              aria-label="Actualizar batería"
              disabled={!canSend || refreshing}
              onClick={() => void refreshBattery()}
              className="ml-auto inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-sm text-muted-foreground transition-colors hover:bg-background/60 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} /> Actualizar
            </button>
          </div>
          {device.battery_level !== null ? (
            <>
              <div className="mt-2 flex items-baseline gap-2">
                <strong className="text-2xl font-semibold text-foreground">{device.battery_level}%</strong>
                <span className="truncate text-sm text-muted-foreground">{device.charging ? 'Cargando' : 'Con batería'}</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-background/70">
                <div className="h-full rounded-full bg-[color:var(--primary)]" style={{ width: `${Math.min(100, Math.max(0, device.battery_level))}%` }} />
              </div>
            </>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">Sin datos. La APK envía la batería cada 30 s o puedes consultarla ahora.</p>
          )}
          {batteryError && <p className="mt-2 truncate text-sm text-destructive" title={batteryError}>{batteryError}</p>}
        </div>
      </div>

      <div className="rounded-[10px] border border-border bg-muted/55 p-4">
        <div className="mb-2 flex items-center gap-2">
          <ShieldCheck size={17} className="text-[color:var(--primary)]" />
          <PanelTitle>Permisos del teléfono</PanelTitle>
        </div>
        <PanelDescription>Los comandos se envían por WebSocket; la APK comprueba cada permiso antes de responder.</PanelDescription>
        <ToggleRow label="Cámara" description="Permite solicitar imágenes y vídeo remoto" checked={settings.permissions.camera} onChange={(value) => updateSettings({ permissions: { camera: value } }, { title: value ? 'Permiso de cámara activado' : 'Permiso de cámara revocado', detail: label, tone: value ? 'mint' : 'amber' })} />
        <ToggleRow label="Micrófono" description="Permite escuchar desde el teléfono" checked={settings.permissions.microphone} onChange={(value) => updateSettings({ permissions: { microphone: value } }, { title: value ? 'Permiso de micrófono activado' : 'Permiso de micrófono revocado', detail: label, tone: value ? 'mint' : 'amber' })} />
        <ToggleRow label="Notificaciones" description="Muestra avisos del dispositivo en el panel" checked={settings.permissions.notifications} onChange={(value) => updateSettings({ permissions: { notifications: value } }, { title: value ? 'Notificaciones permitidas' : 'Notificaciones bloqueadas', detail: label, tone: 'blue' })} />
        <ToggleRow label="Mensajes" description="Permite consultar mensajes desde el panel" checked={settings.permissions.messages} onChange={(value) => updateSettings({ permissions: { messages: value } }, { title: value ? 'Mensajes permitidos' : 'Mensajes bloqueados', detail: label, tone: 'violet' })} />
      </div>

      <div className="rounded-[10px] border border-border bg-muted/55 p-4">
        <div className="flex items-center gap-2">
          <Clock3 size={17} className="text-[color:var(--primary)]" />
          <PanelTitle>Sesiones remotas</PanelTitle>
        </div>
        {deviceSessions.length > 0 ? (
          <ul className="mt-2 flex flex-col gap-2">
            {deviceSessions.slice(0, 4).map((session) => (
              <li key={session.id} className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <Check size={14} className="text-[color:var(--primary)]" />
                <span>{formatRelativeTime(session.started_at)} · {session.client_type}</span>
                <span className="ml-auto">{session.ended_at ? `${session.duration_sec ?? 0} s` : 'En curso'}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">No hay sesiones registradas para este dispositivo.</p>
        )}
      </div>
    </div>
  );
}

function downloadUrl(url: string, name: string, askConfirmation: boolean) {
  if (askConfirmation && !window.confirm(`¿Descargar "${name}" en este equipo?`)) return;
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

function FileBrowser({ deviceId, runCommand, online, gallery = false }: { deviceId: string; runCommand: RemoteCommand; online: boolean; gallery?: boolean }) {
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [path, setPath] = useState('');
  const [access, setAccess] = useState<boolean | null>(null);
  const [root, setRoot] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = usePersistentState<FileView>('airdroid.ui.files.view', 'grid');
  const [quality, setQuality] = usePersistentState<ImageQuality>('airdroid.ui.files.quality', 'auto');
  const [thumbs, setThumbs] = useState<Record<string, { url: string; bytes: number }>>({});
  const [preview, setPreview] = useState<{ url: string; name: string; mime: string; size: number; expected: number; entry: FileEntry } | null>(null);
  const [streamEntry, setStreamEntry] = useState<FileEntry | null>(null);
  const token = useAuthStore((state) => state.token);
  const urlsRef = useRef<Set<string>>(new Set());
  const sentinelRef = useRef<HTMLLIElement | null>(null);
  const gridSentinelRef = useRef<HTMLDivElement | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [sortBy, setSortBy] = usePersistentState<'name' | 'size' | 'date'>('airdroid.ui.files.sortBy', 'date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(60);
  const fileKey = (entry: FileEntry) => `${entry.source}:${entry.path || entry.uri}`;

  const visibleFiles = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = files.filter((entry) => !needle || entry.name.toLowerCase().includes(needle));
    const sign = sortDir === 'asc' ? 1 : -1;
    return filtered.sort((left, right) => {
      if (left.is_directory !== right.is_directory) return left.is_directory ? -1 : 1;
      const value = sortBy === 'name'
        ? left.name.localeCompare(right.name, 'es')
        : sortBy === 'size'
          ? left.size - right.size
          : left.modified - right.modified;
      return value * sign;
    });
  }, [files, query, sortBy, sortDir]);
  const shownFiles = visibleFiles.slice(0, limit);

  useEffect(() => { setLimit(60); }, [path, query, sortBy, sortDir]);

  useEffect(() => {
    const nodes = [sentinelRef.current, gridSentinelRef.current].filter((node): node is HTMLLIElement | HTMLDivElement => !!node);
    if (!nodes.length || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setLimit((current) => Math.min(current + 60, visibleFiles.length));
      }
    }, { rootMargin: '240px' });
    for (const node of nodes) observer.observe(node);
    return () => observer.disconnect();
  }, [visibleFiles.length, limit]);

  const toggleSelected = (key: string) => setSelectedKeys((current) => {
    const next = new Set(current);
    if (next.has(key)) next.delete(key); else next.add(key);
    return next;
  });

  const bulkDelete = async () => {
    if (!selectedKeys.size) return;
    const targets = files.filter((entry) => selectedKeys.has(fileKey(entry)));
    if (!window.confirm(`¿Eliminar ${targets.length} elemento(s) del dispositivo?`)) return;
    for (const entry of targets) {
      await runCommand(entry.source === 'internal'
        ? 'file.delete'
        : 'file.delete', entry.source === 'internal'
        ? { path: entry.path }
        : { uri: entry.uri }, `Eliminar ${entry.name}`);
    }
    setSelectedKeys(new Set());
    showToast('Eliminación completada', `${targets.length} elemento(s)`, 'success');
    await load();
  };

  const trackUrl = (url: string) => { urlsRef.current.add(url); return url; };
  useEffect(() => () => {
    for (const url of urlsRef.current) URL.revokeObjectURL(url);
    urlsRef.current.clear();
  }, []);

  const load = useCallback(async (targetPath = path) => {
    if (!online) return;
    setBusy(true);
    setError(null);
    setPreview(null);
    setStreamEntry(null);
    setThumbs((current) => {
      for (const thumb of Object.values(current)) URL.revokeObjectURL(thumb.url);
      return {};
    });
    try {
      const internal = await runCommand('internal.list', { path: targetPath }, 'Listar almacenamiento interno');
      const saf = internal ? null : await runCommand('file.list', {}, 'Listar archivos compartidos');
      const internalFiles = (internal?.files || []) as FileEntry[];
      const safFiles = (saf?.files || []) as FileEntry[];
      const combined = [...internalFiles, ...safFiles].filter((entry) =>
        gallery ? (entry.mime || '').startsWith('image/') || /\.(jpe?g|png|gif|webp|heic)$/i.test(entry.name) : true
      );
      setFiles(combined);
      setPath(targetPath);
      if (internal) {
        setAccess(internal.access === true);
        setRoot(String(internal.path || root));
      }
    } finally {
      setBusy(false);
    }
  }, [online, path, root, gallery, runCommand]);

  useEffect(() => { void load(''); }, [deviceId, online, gallery]); // eslint-disable-line react-hooks/exhaustive-deps

  // Miniaturas bajo demanda: la APK reduce la imagen antes de enviarla por el WS.
  useEffect(() => {
    if (!online || view === 'list') return;
    let cancelled = false;
    const images = shownFiles.filter((entry) => !entry.is_directory && (entry.mime || '').startsWith('image/'));
    void (async () => {
      for (const entry of images) {
        if (cancelled) return;
        const key = fileKey(entry);
        if (thumbs[key]) continue;
        const max = thumbnailMax(quality === 'full' ? 'low' : quality, entry.size);
        try {
          const result = entry.source === 'internal'
            ? await deviceSocket.request<Record<string, any>>(deviceId, 'internal.thumbnail', { path: entry.path, max, quality: 62 }, 15000)
            : await deviceSocket.request<Record<string, any>>(deviceId, 'file.thumbnail', { uri: entry.uri, max, quality: 62 }, 15000);
          if (cancelled) return;
          if (result?.data) setThumbs((current) => ({ ...current, [key]: { url: trackUrl(base64ToUrl(result.data, 'image/jpeg')), bytes: Number(result.size || 0) } }));
        } catch {
          /* la versión antigua de la APK no tiene este comando */
        }
      }
    })();
    return () => { cancelled = true; };
  }, [shownFiles, deviceId, online, view, quality, query, sortBy, sortDir, limit]); // eslint-disable-line react-hooks/exhaustive-deps

  const open = async (entry: FileEntry) => {
    if (entry.is_directory) {
      await load(entry.path || entry.uri);
      return;
    }
    setBusy(true);
    setError(null);
    setStreamEntry(null);
    const mime = guessMime(entry.name, entry.mime);
    try {
      if (quality !== 'full' && mime.startsWith('image/')) {
        const max = thumbnailMax(quality, entry.size);
        const result = entry.source === 'internal'
          ? await runCommand('internal.thumbnail', { path: entry.path, max, quality: quality === 'low' ? 58 : 78 }, `Miniatura de ${entry.name}`)
          : await runCommand('file.thumbnail', { uri: entry.uri, max, quality: 78 }, `Miniatura de ${entry.name}`);
        if (result?.data) {
          setPreview({ url: trackUrl(base64ToUrl(result.data, 'image/jpeg')), name: entry.name, mime: 'image/jpeg', size: Number(result.size || 0), expected: Number(entry.size || 0), entry });
          return;
        }
      }
      if (mime.startsWith('video/') || mime.startsWith('audio/')) {
        setPreview({ url: '', name: entry.name, mime, size: Number(entry.size || 0), expected: Number(entry.size || 0), entry });
        setStreamEntry(entry);
        return;
      }
      const result = entry.source === 'internal'
        ? await runCommand('internal.read', { path: entry.path }, `Leer ${entry.name}`)
        : await runCommand('file.read', { uri: entry.uri }, `Leer ${entry.name}`);
      if (result?.data) {
        const size = Number(result.size || 0);
        const expected = Number(entry.size || 0);
        setPreview({ url: trackUrl(base64ToUrl(result.data, mime)), name: entry.name, mime, size, expected, entry });
        if (expected > 0 && size < expected) {
          setError(`El archivo llegó incompleto (${formatBytes(size)} de ${formatBytes(expected)}). Usa la descarga por rangos para archivos grandes.`);
        }
      } else if (result?.error) setError(String(result.error));
    } finally {
      setBusy(false);
    }
  };

  const segments = path.split('/').filter(Boolean);
  const crumbs = [{ label: 'Inicio', path: '' }, ...segments.map((segment, index) => ({
    label: segment,
    path: `/${segments.slice(0, index + 1).join('/')}`,
  }))];
  const previewLabel = preview?.mime.startsWith('image/') ? 'Imagen'
    : preview?.mime.startsWith('video/') ? 'Vídeo'
      : preview?.mime.startsWith('audio/') ? 'Audio' : 'Archivo';
  const rangeHref = (entry: FileEntry) => rangeUrl(deviceId, token, entry.source === 'internal'
    ? { path: entry.path, name: entry.name, size: entry.size }
    : { uri: entry.uri, name: entry.name, size: entry.size });

  const entryIcon = (entry: FileEntry) => {
    const mime = guessMime(entry.name, entry.mime);
    if (entry.is_directory) return <Folder size={17} className="shrink-0 text-[color:var(--primary)]" />;
    if (mime.startsWith('image/')) return <Image size={17} className="shrink-0 text-[color:var(--chart-2)]" />;
    if (mime.startsWith('video/')) return <Video size={17} className="shrink-0 text-[color:var(--chart-3)]" />;
    if (mime.startsWith('audio/')) return <Radio size={17} className="shrink-0 text-[color:var(--chart-4)]" />;
    return <FileText size={17} className="shrink-0 text-muted-foreground" />;
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="shrink-0">
        <PanelIntro
          title={gallery ? 'Galería del dispositivo' : 'Archivos del teléfono'}
          description="Elige vista y calidad: las imágenes se redimensionan en la APK antes de viajar. Los vídeos grandes se reproducen por HTTP con rangos."
        />
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Select label="Vista" value={view} onValueChange={setView} options={viewOptions} />
        <Select label="Orden" value={sortBy} onValueChange={setSortBy} options={sortOptions} />
        <ToolbarButton onClick={() => setSortDir((value) => value === 'asc' ? 'desc' : 'asc')} title="Cambiar sentido del orden"><ArrowDownUp size={15} /> {sortDir === 'asc' ? 'Asc.' : 'Desc.'}</ToolbarButton>
        <Select label="Calidad de miniaturas" value={quality} onValueChange={setQuality} options={qualityOptions} />
        <label className="flex h-[33px] min-w-[160px] flex-1 items-center gap-2 rounded-lg border border-border bg-background/60 px-2 text-muted-foreground">
          <Search size={14} className="shrink-0" />
          <input aria-label="Buscar archivos" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar archivos" className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground" />
        </label>
        <ToolbarButton onClick={() => void load()} disabled={!online || busy}><RefreshCw size={15} className={busy ? 'animate-spin' : ''} /> Actualizar</ToolbarButton>
        <ToolbarButton onClick={() => void bulkDelete()} disabled={!online || busy || !selectedKeys.size} title="Eliminar seleccionados"><Trash2 size={15} /> {selectedKeys.size || ''}</ToolbarButton>
        <Badge variant="outline" className="border-border text-muted-foreground">{access === null ? 'Acceso: consultando' : access ? `Acceso interno: ${root || 'sí'}` : 'Solo archivos compartidos'}</Badge>
        <span className="ml-auto text-sm text-muted-foreground">{shownFiles.length}/{visibleFiles.length} elementos</span>
      </div>
      <Breadcrumb className="shrink-0 rounded-lg border border-border bg-muted/30 px-3 py-2">
        <BreadcrumbList>
          {crumbs.map((crumb, index) => (
            <BreadcrumbItem key={crumb.path || 'root'}>
              {index === crumbs.length - 1 ? (
                <BreadcrumbPage className="inline-flex items-center gap-1">
                  {index === 0 && <Home size={13} />}{crumb.label}
                </BreadcrumbPage>
              ) : (
                <>
                  <BreadcrumbButton onClick={() => void load(crumb.path)}>
                    {index === 0 && <Home size={13} className="mr-1 inline" />}{crumb.label}
                  </BreadcrumbButton>
                  <BreadcrumbSeparator />
                </>
              )}
            </BreadcrumbItem>
          ))}
        </BreadcrumbList>
      </Breadcrumb>
      <div className="shrink-0"><ErrorLine error={error} /></div>
      {preview && (
        <div className="max-h-[45%] shrink-0 overflow-y-auto rounded-[10px] border border-border bg-muted/30 p-3">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="border-border text-muted-foreground">{previewLabel}</Badge>
            <strong className="truncate text-sm text-foreground">{preview.name}</strong>
            <span className="text-sm text-muted-foreground">{formatBytes(preview.size)} / {formatBytes(preview.expected)}</span>
            {preview.url && <button type="button" onClick={() => downloadUrl(preview.url, preview.name, false)} className="inline-flex items-center gap-1 text-sm text-[color:var(--primary)] hover:underline"><Download size={14} /> Descargar</button>}
            <button type="button" onClick={() => downloadUrl(rangeHref(preview.entry), preview.name, true)} className="inline-flex items-center gap-1 text-sm text-[color:var(--primary)] hover:underline"><Download size={14} /> Descargar completo</button>
          </div>
          {preview.mime.startsWith('image/') && preview.url ? (
            <img src={preview.url} alt={preview.name} className="max-h-[420px] w-full rounded-md object-contain" />
          ) : streamEntry ? (
            <div className="flex flex-col gap-2">
              {preview.mime.startsWith('video/') ? (
                <video controls src={rangeHref(streamEntry)} className="max-h-[460px] w-full rounded-md bg-black" />
              ) : (
                <audio controls src={rangeHref(streamEntry)} className="w-full" />
              )}
              <p className="text-sm text-muted-foreground">Streaming HTTP con soporte <code>Range</code>: el navegador solicita solo los fragmentos necesarios.</p>
            </div>
          ) : (
            <div className="flex flex-col items-start gap-2 rounded-md border border-dashed border-border px-3 py-4 text-sm text-muted-foreground">
              <FileText size={20} />
              Vista previa no disponible para este tipo de archivo.
              <ToolbarButton onClick={() => downloadUrl(preview.url, preview.name, true)}><Download size={15} /> Descargar con confirmación</ToolbarButton>
            </div>
          )}
        </div>
      )}
      {shownFiles.length > 0 ? view === 'list' ? (
        <ul className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto rounded-[10px] border border-border">
          {shownFiles.map((entry) => {
            const key = fileKey(entry);
            const selected = selectedKeys.has(key);
            return (
              <li key={key} className={cn('flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted', selected && 'bg-[color-mix(in_srgb,var(--primary)_14%,transparent)]')}>
                <input type="checkbox" aria-label={`Seleccionar ${entry.name}`} checked={selected} onChange={() => toggleSelected(key)} className="accent-[color:var(--primary)]" />
                <button type="button" onClick={() => void open(entry)} title={`${entry.name}\n${formatTimestamp(entry.modified)}\n${guessMime(entry.name, entry.mime)}`} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                  {entryIcon(entry)}
                  <span className="min-w-0 flex-1 truncate text-foreground">{entry.name}</span>
                  <Badge variant="outline" className="border-border text-muted-foreground">{entry.source}</Badge>
                  <span className="text-muted-foreground">{entry.is_directory ? '-' : formatBytes(entry.size)}</span>
                </button>
              </li>
            );
          })}
          {limit < visibleFiles.length && <li ref={sentinelRef} className="py-2 text-center text-xs text-muted-foreground">Cargando más…</li>}
        </ul>
      ) : (
        <div className={view === 'grid'
          ? 'grid min-h-0 flex-1 auto-rows-max content-start grid-cols-[repeat(auto-fill,minmax(128px,1fr))] gap-2 overflow-y-auto'
          : 'grid min-h-0 flex-1 auto-rows-max content-start grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-1 overflow-y-auto'}>
          {shownFiles.map((entry) => {
            const key = fileKey(entry);
            const thumb = thumbs[key];
            const selected = selectedKeys.has(key);
            return (
              <div key={key} className={cn('relative', selected && 'ring-2 ring-[color:var(--primary)] rounded-lg')}>
                <input type="checkbox" aria-label={`Seleccionar ${entry.name}`} checked={selected} onChange={() => toggleSelected(key)} className="absolute right-2 top-2 z-10 h-4 w-4 accent-[color:var(--primary)]" />
                <button type="button" onClick={() => void open(entry)}
                  className={view === 'grid'
                    ? 'flex w-full flex-col gap-1 overflow-hidden rounded-lg border border-border bg-muted/20 p-2 text-left hover:border-[color:var(--primary)]'
                    : 'flex w-full min-w-0 items-start gap-1.5 overflow-hidden rounded-md border border-border bg-muted/20 p-1.5 text-left hover:border-[color:var(--primary)]'}>
                  {!entry.is_directory && thumb ? (
                    <img src={thumb.url} alt="" className={view === 'grid' ? 'aspect-square w-full rounded object-cover' : 'h-9 w-9 shrink-0 rounded object-cover'} />
                  ) : (
                    <span className={view === 'grid' ? 'grid aspect-square w-full place-items-center rounded bg-muted' : 'grid h-9 w-9 shrink-0 place-items-center rounded bg-muted'}>{entryIcon(entry)}</span>
                  )}
                  <span className={view === 'grid' ? 'flex w-full flex-col gap-1' : 'flex min-w-0 flex-1 flex-col gap-0.5'}>
                    <span className="w-full truncate text-xs text-foreground" title={`${entry.name}\n${formatTimestamp(entry.modified)}\n${guessMime(entry.name, entry.mime)}`}>{entry.name}</span>
                    <span className="flex w-full items-center gap-1 text-[11px] text-muted-foreground">
                      <span className="truncate">{entry.is_directory ? 'Carpeta' : formatBytes(entry.size)}</span>
                      <Badge variant="outline" className="ml-auto shrink-0 border-border px-1 py-0 text-[9px] leading-4 text-muted-foreground">{entry.source === 'internal' ? 'interno' : 'SAF'}</Badge>
                    </span>
                  </span>
                </button>
              </div>
            );
          })}
          {limit < visibleFiles.length && <div ref={gridSentinelRef} className="col-span-full py-2 text-center text-xs text-muted-foreground">Cargando más…</div>}
        </div>
      ) : (
        <EmptyState>{busy ? 'Leyendo el dispositivo...' : visibleFiles.length ? 'Carga diferida: desplázate para ver más.' : 'No hay archivos para mostrar.'}</EmptyState>
      )}
    </div>
  );
}

/** Fotogramas JPEG de la cámara while la APK no expone un track WebRTC de cámara. */
function useCameraFrames(deviceId: string | undefined, facing: CameraFacing, enabled: boolean) {
  const [frame, setFrame] = useState<{ url: string; size: number; at: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || !deviceId) {
      setFrame(null);
      return;
    }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let url: string | null = null;
    const controller = new AbortController();
    setError(null);

    const loop = async () => {
      if (cancelled) return;
      try {
        const result = await deviceSocket.request<Record<string, any>>(deviceId, 'camera.photo', { facing }, 20000, controller.signal);
        if (cancelled) return;
        if (result?.data) {
          if (url) URL.revokeObjectURL(url);
          url = base64ToUrl(String(result.data), String(result.mime || 'image/jpeg'));
          setFrame({ url, size: Number(result.size || 0), at: Date.now() });
        } else if (result?.error) {
          setError(String(result.error));
        }
      } catch (err) {
        if (!cancelled && !(err instanceof DOMException && err.name === 'AbortError')) {
          setError(err instanceof Error ? err.message : String(err));
        }
      } finally {
        if (!cancelled) timer = setTimeout(() => void loop(), 500);
      }
    };

    void loop();
    return () => {
      cancelled = true;
      controller.abort();
      if (timer) clearTimeout(timer);
      if (url) URL.revokeObjectURL(url);
      setFrame(null);
      if (deviceSocket.isConnected()) deviceSocket.send({ type: 'command', device_id: deviceId, payload: { command: 'camera.stop' } });
    };
  }, [deviceId, facing, enabled]);

  return { frame, error };
}

function CameraPanel({ deviceId, runCommand, online }: { deviceId: string; runCommand: RemoteCommand; online: boolean }) {
  const [facing, setFacing] = usePersistentState<CameraFacing>('airdroid.ui.camera.facing', 'back');
  const [streamQuality, setStreamQuality] = usePersistentState<StreamQuality>('airdroid.ui.camera.quality', 'medium');
  const [cameraGain, setCameraGain] = usePersistentState<number>('airdroid.ui.camera.gain', 100);
  const [watching, setWatching] = useState(false);
  const [photo, setPhoto] = useState<{ url: string; size: number } | null>(null);
  const [capture, setCapture] = useState<{ url: string; size: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [muted, setMuted] = useState(true);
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
  const gainedStream = useGainedStream(live.stream, cameraGain);
  useEffect(() => {
    if (videoRef.current && gainedStream) videoRef.current.srcObject = gainedStream;
  }, [gainedStream]);

  useEffect(() => {
    if (watching && online) void live.start();
    else live.stop();
    return () => live.stop(false);
  }, [watching, online, live.start, live.stop]); // eslint-disable-line react-hooks/exhaustive-deps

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
    try {
      const result = await runCommand('camera.photo', { facing }, 'Tomar foto');
      if (result?.data) setPhoto({ url: base64ToUrl(String(result.data), 'image/jpeg'), size: Number(result.size || 0) });
      else if (result?.error) setError(String(result.error));
    } finally {
      setBusy(false);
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
        <ToolbarButton onClick={() => void takePhoto()} disabled={!online || busy}>
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Camera size={15} />} Tomar foto
        </ToolbarButton>
        {watching
          ? <ToolbarButton onClick={() => { setWatching(false); stopRecording(); }}><VideoOff size={15} /> Detener cámara</ToolbarButton>
          : <ToolbarButton onClick={() => { setError(null); setWatching(true); }} disabled={!online}><Video size={15} /> Ver cámara</ToolbarButton>}
        <ToolbarButton onClick={() => setMuted((value) => !value)}>{muted ? <VolumeX size={15} /> : <Volume2 size={15} />}{muted ? 'Activar sonido' : 'Silenciar'}</ToolbarButton>
        <GainControl label="Audio de cámara" value={cameraGain} onChange={setCameraGain} />
        <ToolbarButton onClick={() => setShowOverlay((value) => !value)} title="Mostrar u ocultar controles flotantes">{showOverlay ? <PanelLeftClose size={15} /> : <PanelLeftOpen size={15} />} Controles</ToolbarButton>
        <ToolbarButton onClick={() => setShowMini((value) => !value)} title="Mostrar u ocultar miniatura"><Image size={15} /> Miniatura</ToolbarButton>
        {recording
          ? <ToolbarButton onClick={stopRecording}><Square size={15} /> Detener grabación</ToolbarButton>
          : <ToolbarButton onClick={startRecording} disabled={!watching || (!live.stream && !frame)}><Circle size={15} className="fill-destructive text-destructive" /> Grabar</ToolbarButton>}
        {recording && <Badge variant="destructive"><span className="mr-1 inline-block h-2 w-2 animate-pulse rounded-full bg-white" />GRABANDO {padTime(recordSeconds)}</Badge>}
        <Badge variant={live.state === 'streaming' ? 'success' : 'outline'} className="border-border text-muted-foreground">WebRTC: {live.state}</Badge>
        {photo && <button type="button" onClick={() => downloadUrl(photo.url, `camera-${facing}.jpg`, false)} className="inline-flex min-h-[33px] items-center gap-2 rounded-lg border border-border bg-card px-[13px] text-sm"><Download size={15} /> Descargar foto</button>}
        {capture && <button type="button" onClick={() => downloadUrl(capture.url, `captura-${facing}.jpg`, false)} className="inline-flex min-h-[33px] items-center gap-2 rounded-lg border border-border bg-card px-[13px] text-sm"><Download size={15} /> Descargar captura</button>}
      </div>
      <ErrorLine error={error || live.error || frameError} />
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
                  <button type="button" aria-label={muted ? 'Activar sonido' : 'Silenciar'} title={muted ? 'Activar sonido' : 'Silenciar'} onClick={() => setMuted((value) => !value)}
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
          <ToolbarButton onClick={live.stream ? captureImage : () => frame && setCapture({ url: frame.url, size: frame.size })}><Camera size={15} /> Capturar imagen</ToolbarButton>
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

function StreamingPanel({ deviceId, online }: { deviceId: string; online: boolean }) {
  const stream = useRemoteStream(deviceId);
  const [muted, setMuted] = useState(true);
  const active = stream.state === 'streaming' || stream.state === 'starting';

  return (
    <div className="flex flex-col gap-4">
      <PanelIntro title="Duplicar pantalla" description="Envía el vídeo de la pantalla del dispositivo al navegador mediante WebRTC. La primera vez debes conceder captura de pantalla en la APK." />
      <div className="flex flex-wrap items-center gap-2">
        {active
          ? <ToolbarButton onClick={() => stream.stop()}><Square size={15} /> Detener transmisión</ToolbarButton>
          : <ToolbarButton onClick={() => void stream.start()} disabled={!online}><Play size={15} /> Iniciar transmisión</ToolbarButton>}
        <ToolbarButton onClick={() => setMuted((value) => !value)}>{muted ? <VolumeX size={15} /> : <Volume2 size={15} />}{muted ? 'Activar sonido' : 'Silenciar'}</ToolbarButton>
        <Badge variant={active ? 'success' : 'outline'} className="border-border text-muted-foreground"><Circle size={10} className={active ? 'fill-current' : ''} /> WebRTC: {stream.state}</Badge>
      </div>
      {stream.error && <ErrorLine error={stream.error} />}
      {stream.error?.includes('captura de pantalla') && (
        <div className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-500">
          En la tablet abre <strong>Permisos y acceso → Permitir captura de pantalla → Comenzar ahora</strong> y vuelve a iniciar la transmisión.
        </div>
      )}
      {active ? (
        <video ref={stream.videoRef} autoPlay playsInline muted={muted} className="aspect-video w-full rounded-xl border border-border bg-black" />
      ) : (
        <div className="flex aspect-video flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 text-sm text-muted-foreground">
          <Monitor size={28} />
          {online ? 'Pulsa «Iniciar transmisión» para duplicar la pantalla' : 'Sin conexión con el dispositivo'}
        </div>
      )}
    </div>
  );
}

function MicPanel({ deviceId, online }: { deviceId: string; online: boolean }) {
  const [liveOn, setLiveOn] = useState(false);
  const [micGain, setMicGain] = usePersistentState<number>('airdroid.ui.mic.gain', 100);
  const [level, setLevel] = useState(0);
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [liveSeconds, setLiveSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [recordings, setRecordings] = useState<LocalRecording[]>([]);
  // Audio continuo por WebRTC: un único track en lugar de un AAC nuevo cada segundo.
  const live = useRemoteStream(deviceId, { source: 'mic' });
  const gainedStream = useGainedStream(live.stream, micGain);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordingsRef = useRef<LocalRecording[]>([]);
  const startRef = useRef(0);
  const liveStartRef = useRef(0);

  useEffect(() => {
    if (liveOn && online) void live.start();
    else live.stop();
    return () => live.stop(false);
  }, [liveOn, online, live.start, live.stop]);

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
          ? <ToolbarButton onClick={() => { setLiveOn(false); setLiveSeconds(0); stopRecording(); }}><Square size={15} /> Detener micrófono</ToolbarButton>
          : <ToolbarButton onClick={() => { setError(null); liveStartRef.current = Date.now(); setLiveSeconds(0); setLiveOn(true); }} disabled={!online}><Mic size={15} /> Iniciar micrófono</ToolbarButton>}
        {recording
          ? <ToolbarButton onClick={stopRecording}><Square size={15} /> Detener grabación</ToolbarButton>
          : <ToolbarButton onClick={startRecording} disabled={!live.stream}><Circle size={15} className="fill-destructive text-destructive" /> Grabar</ToolbarButton>}
        {recording && <Badge variant="destructive"><span className="mr-1 inline-block h-2 w-2 animate-pulse rounded-full bg-white" />GRABANDO {padTime(elapsed)}</Badge>}
        {liveOn && <Badge variant={live.state === 'streaming' ? 'success' : 'outline'}><Radio size={12} /> {live.state === 'streaming' ? 'EN VIVO' : live.state.toUpperCase()} {padTime(liveSeconds)}</Badge>}
        <GainControl label="Micrófono" value={micGain} onChange={setMicGain} />
      </div>
      <ErrorLine error={error || live.error} />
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
          <ToolbarButton onClick={() => void audioRef.current?.play().catch(() => setError('El navegador bloqueó la reproducción; pulsa de nuevo para reproducir'))}><Play size={15} /> Reproducir audio</ToolbarButton>
        </div>
      ) : (
        <EmptyState>{online ? 'Pulsa «Iniciar micrófono» para escuchar el teléfono' : 'Sin conexión con el dispositivo'}</EmptyState>
      )}
      <RecordingList items={recordings} onDelete={deleteRecording} icon={Mic} label="Grabaciones locales" />
    </div>
  );
}

function SmsPanel({ runCommand, online }: { runCommand: RemoteCommand; online: boolean }) {
  const [messages, setMessages] = useState<SmsEntry[]>([]);
  const [phone, setPhone] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [selectedThread, setSelectedThread] = useState<string | null>(null);

  const threads = useMemo(() => {
    const grouped = new Map<string, SmsEntry[]>();
    for (const message of messages) {
      const key = message.address || 'Desconocido';
      grouped.set(key, [...(grouped.get(key) || []), message]);
    }
    return [...grouped.entries()]
      .map(([address, items]) => ({ address, items: items.sort((a, b) => a.date - b.date), last: Math.max(...items.map((item) => item.date)) }))
      .sort((a, b) => b.last - a.last);
  }, [messages]);
  const activeThread = threads.some((thread) => thread.address === selectedThread) ? selectedThread : threads[0]?.address || null;
  const activeMessages = threads.find((thread) => thread.address === activeThread)?.items || [];

  const load = useCallback(async () => {
    if (!online) return;
    setBusy(true);
    try {
      const result = await runCommand('sms.list', {}, 'Listar SMS');
      setMessages((result?.messages || []) as SmsEntry[]);
    } finally {
      setBusy(false);
    }
  }, [online, runCommand]);

  useEffect(() => { void load(); }, [load]);

  const send = async () => {
    if (!phone.trim() || !body.trim()) return;
    setBusy(true);
    try {
      const result = await runCommand('sms.send', { phone, body }, 'Enviar SMS');
      if (result?.sent) {
        setBody('');
        await load();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <PanelIntro title="Mensajes del teléfono" description="Conversaciones agrupadas por remitente, leídas de Android y con envío directo desde el panel." />
      <div className="flex flex-wrap gap-2">
        <ToolbarButton onClick={() => void load()} disabled={!online || busy}><RefreshCw size={15} /> Actualizar</ToolbarButton>
        <span className="ml-auto text-sm text-muted-foreground">{threads.length} conversaciones · {messages.length} mensajes</span>
      </div>
      {threads.length > 0 ? (
        <div className="grid min-h-0 gap-3 md:grid-cols-[210px,minmax(0,1fr)]">
          <ul className="flex max-h-[320px] flex-col gap-1 overflow-y-auto rounded-[10px] border border-border p-1" aria-label="Conversaciones">
            {threads.map((thread) => (
              <li key={thread.address}>
                <button type="button" onClick={() => { setSelectedThread(thread.address); setPhone(thread.address); }}
                  className={cn('flex w-full flex-col gap-1 rounded-md px-2 py-2 text-left text-sm hover:bg-muted', thread.address === activeThread && 'bg-muted')}>
                  <span className="flex items-center gap-2"><MessageSquare size={14} className="shrink-0 text-[color:var(--primary)]" /><strong className="min-w-0 flex-1 truncate">{thread.address}</strong></span>
                  <span className="truncate pl-[22px] text-xs text-muted-foreground">{thread.items[thread.items.length - 1]?.body}</span>
                  <time className="pl-[22px] text-[10px] text-muted-foreground">{formatTimestamp(thread.last)}</time>
                </button>
              </li>
            ))}
          </ul>
          <ul className="flex max-h-[320px] flex-col gap-2 overflow-y-auto rounded-[10px] border border-border bg-muted/20 p-2" aria-label="Mensajes de la conversación">
            {activeMessages.map((message) => (
              <li key={message.id} className={cn('max-w-[86%] rounded-lg px-3 py-2 text-sm', message.type === 2 ? 'ml-auto bg-[color:var(--primary)]/25' : 'mr-auto bg-card')}>
                <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                  <span>{message.type === 2 ? 'Enviado' : 'Recibido'}</span>
                  <time className="ml-auto">{formatTimestamp(message.date)}</time>
                </div>
                <p className="mt-1 whitespace-pre-wrap break-words text-foreground">{message.body}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <EmptyState>{busy ? 'Leyendo SMS...' : 'No hay mensajes o no hay permiso concedido.'}</EmptyState>
      )}
      <div className="flex flex-col gap-2 rounded-[10px] border border-border bg-muted/30 p-3">
        <PanelTitle>Responder conversación</PanelTitle>
        <Input aria-label="Número" placeholder="Número de teléfono" value={phone} onChange={(event) => { setPhone(event.target.value); setSelectedThread(event.target.value || null); }} />
        <Input aria-label="Mensaje" placeholder="Mensaje" value={body} onChange={(event) => setBody(event.target.value)} />
        <SecondaryButton disabled={!online || busy || !phone.trim() || !body.trim()} onClick={() => void send()}><Send size={15} /> Enviar</SecondaryButton>
      </div>
    </div>
  );
}

function CallsPanel({ runCommand, online }: { runCommand: RemoteCommand; online: boolean }) {
  const [calls, setCalls] = useState<CallEntry[]>([]);
  const [contacts, setContacts] = useState<ContactEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const [selectedNumber, setSelectedNumber] = useState<string | null>(null);

  const contactName = useCallback((number: string) => contacts.find((contact) => contact.number === number)?.name || number, [contacts]);
  const threads = useMemo(() => {
    const grouped = new Map<string, CallEntry[]>();
    for (const call of calls) {
      const key = call.number || 'Desconocido';
      grouped.set(key, [...(grouped.get(key) || []), call]);
    }
    return [...grouped.entries()]
      .map(([number, items]) => ({ number, items: items.sort((a, b) => b.date - a.date), last: items[0]?.date || 0 }))
      .sort((a, b) => b.last - a.last);
  }, [calls]);
  const activeNumber = threads.some((thread) => thread.number === selectedNumber) ? selectedNumber : threads[0]?.number || null;
  const activeCalls = threads.find((thread) => thread.number === activeNumber)?.items || [];

  const load = useCallback(async () => {
    if (!online) return;
    setBusy(true);
    try {
      const [callResult, contactResult] = await Promise.all([
        runCommand('calls.list', {}, 'Listar llamadas'),
        runCommand('contacts.list', {}, 'Listar contactos'),
      ]);
      setCalls((callResult?.calls || []) as CallEntry[]);
      setContacts((contactResult?.contacts || []) as ContactEntry[]);
    } finally {
      setBusy(false);
    }
  }, [online, runCommand]);

  useEffect(() => { void load(); }, [load]);

  const callType = (type: number) => ({ 1: 'Entrante', 2: 'Saliente', 3: 'Perdida', 4: 'Rechazada', 5: 'Cancelada' }[type] || `Tipo ${type}`);

  return (
    <div className="flex flex-col gap-4">
      <PanelIntro title="Llamadas y contactos" description="Historial de llamadas y agenda leídos directamente de los proveedores de contenido de Android." />
      <ToolbarButton onClick={() => void load()} disabled={!online || busy}><RefreshCw size={15} /> Actualizar</ToolbarButton>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-[10px] border border-border bg-muted/30 p-3">
          <div className="mb-2 flex items-center gap-2"><Phone size={15} className="text-[color:var(--primary)]" /><PanelTitle>Conversaciones</PanelTitle><span className="ml-auto text-sm text-muted-foreground">{threads.length}</span></div>
          {threads.length > 0 ? (
            <ul className="flex max-h-[260px] flex-col gap-1 overflow-y-auto">
              {threads.map((thread) => (
                <li key={thread.number}>
                  <button type="button" onClick={() => setSelectedNumber(thread.number)}
                    className={cn('flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-muted', thread.number === activeNumber && 'bg-muted')}>
                    <span className="min-w-0 flex-1"><strong className="block truncate text-foreground">{contactName(thread.number)}</strong><span className="block truncate text-xs text-muted-foreground">{thread.number}</span></span>
                    <Badge variant="outline" className="border-border text-muted-foreground">{thread.items.length}</Badge>
                    <time className="text-muted-foreground">{formatTimestamp(thread.last)}</time>
                  </button>
                </li>
              ))}
            </ul>
          ) : <EmptyState>{busy ? 'Leyendo llamadas...' : 'Sin llamadas o sin permiso.'}</EmptyState>}
          {activeCalls.length > 0 && (
            <div className="mt-3 rounded-lg border border-border bg-card/60 p-2">
              <PanelTitle>Historial con {contactName(activeNumber || '')}</PanelTitle>
              <ul className="mt-2 flex max-h-[180px] flex-col gap-1 overflow-y-auto">
                {activeCalls.map((call) => (
                  <li key={call.id} className="flex items-center gap-2 border-b border-border py-1.5 text-xs last:border-0">
                    <Badge variant="outline" className="border-border text-muted-foreground">{callType(call.type)}</Badge>
                    <span className="ml-auto text-muted-foreground">{call.duration}s</span>
                    <time className="text-muted-foreground">{formatTimestamp(call.date)}</time>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="rounded-[10px] border border-border bg-muted/30 p-3">
          <div className="mb-2 flex items-center gap-2"><Users size={15} className="text-[color:var(--primary)]" /><PanelTitle>Contactos</PanelTitle><span className="ml-auto text-sm text-muted-foreground">{contacts.length}</span></div>
          {contacts.length > 0 ? (
            <ul className="flex max-h-[260px] flex-col gap-1 overflow-y-auto">
              {contacts.map((contact) => (
                <li key={`${contact.id}-${contact.number}`} className="flex items-center gap-2 border-b border-border py-2 text-sm last:border-0">
                  <span className="min-w-0 flex-1 truncate text-foreground">{contact.name}</span>
                  <span className="text-muted-foreground">{contact.number}</span>
                </li>
              ))}
            </ul>
          ) : <EmptyState>{busy ? 'Leyendo contactos...' : 'Sin contactos o sin permiso.'}</EmptyState>}
        </div>
      </div>
    </div>
  );
}

function LocationMap({ lat, lon, accuracy, layer, geofences }: {
  lat?: number; lon?: number; accuracy?: number; layer: MapLayer; geofences: Geofence[];
}) {
  const container = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const overlaysRef = useRef<L.LayerGroup | null>(null);
  const hasCoords = typeof lat === 'number' && typeof lon === 'number';

  useEffect(() => {
    if (!container.current || mapRef.current) return;
    const map = L.map(container.current, {
      center: hasCoords ? [lat as number, lon as number] : [40.4168, -3.7038],
      zoom: hasCoords ? 15 : 2,
    });
    overlaysRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    const frame = requestAnimationFrame(() => map.invalidateSize({ animate: false }));
    return () => {
      cancelAnimationFrame(frame);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      tileRef.current = null;
      overlaysRef.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    tileRef.current?.remove();
    const streets = layer === 'streets';
    // ArcGIS World_Imagery no es alcanzable desde este entorno; las teselas
    // satelitales de Google sí responden y mantienen el mismo esquema xyz.
    tileRef.current = L.tileLayer(
      streets
        ? 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
        : 'https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
      {
        maxZoom: 19,
        attribution: streets
          ? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          : 'Imagen &copy; Google',
      },
    ).addTo(map);
    tileRef.current.bringToBack();
  }, [layer]);

  // El mapa vive dentro de una ventana redimensionable: Leaflet necesita
  // recalcular su tamaño cada vez que el lienzo cambia (incluido maximize).
  useEffect(() => {
    const map = mapRef.current;
    const node = container.current;
    if (!map || !node || typeof ResizeObserver === 'undefined') return;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => map.invalidateSize({ animate: false }));
    });
    observer.observe(node);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markerRef.current?.remove();
    markerRef.current = null;
    if (hasCoords) {
      const icon = L.divIcon({
        className: '',
        html: '<div style="width:18px;height:18px;border-radius:50%;background:#10b981;border:3px solid white;box-shadow:0 0 0 2px rgba(16,185,129,.45)"></div>',
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });
      markerRef.current = L.marker([lat as number, lon as number], { icon }).addTo(map);
      map.flyTo([lat as number, lon as number], 15, { duration: 0.8 });
    }
  }, [lat, lon, hasCoords]);

  useEffect(() => {
    const group = overlaysRef.current;
    if (!group) return;
    group.clearLayers();
    if (hasCoords && typeof accuracy === 'number' && accuracy > 0) {
      L.circle([lat as number, lon as number], {
        radius: Math.min(accuracy, 5000),
        color: '#7ba8f4',
        fillColor: '#7ba8f4',
        fillOpacity: 0.12,
        weight: 1,
      }).addTo(group);
    }
    for (const fence of geofences) {
      L.circle([fence.lat, fence.lon], {
        radius: fence.radius,
        color: fence.inside ? '#10b981' : '#e99c69',
        fillColor: fence.inside ? '#10b981' : '#e99c69',
        fillOpacity: 0.08,
        weight: 2,
        dashArray: '5 5',
      }).bindTooltip(`${fence.label} · ${fence.radius} m`).addTo(group);
    }
  }, [lat, lon, accuracy, geofences, hasCoords]);

  return <div ref={container} className="h-full min-h-[260px] w-full rounded-xl border border-border bg-muted" />;
}

function LocationPanel({ deviceId, runCommand, online }: { deviceId: string; runCommand: RemoteCommand; online: boolean }) {
  const [status, setStatus] = useState<LocationStatus | null>(null);
  const [location, setLocation] = useState<LocationData | null>(() => {
    try {
      const raw = localStorage.getItem(`airdroid-location-${deviceId}`);
      return raw ? JSON.parse(raw) as LocationData : null;
    } catch {
      return null;
    }
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [layer, setLayer] = usePersistentState<MapLayer>('airdroid.ui.location.layer', 'streets');
  const [tracking, setTracking] = useState(false);
  const [intervalSec, setIntervalSec] = usePersistentState<number>('airdroid.ui.location.interval', 30);
  const [fenceRadius, setFenceRadius] = useState(200);
  const [geofences, setGeofences] = useState<Geofence[]>(() => {
    try {
      const raw = localStorage.getItem(`airdroid-geofences-${deviceId}`);
      return raw ? JSON.parse(raw) as Geofence[] : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(`airdroid-geofences-${deviceId}`, JSON.stringify(geofences));
  }, [deviceId, geofences]);

  const load = useCallback(async () => {
    if (!online) return;
    setBusy(true);
    try {
      setStatus((await runCommand('location.status', {}, 'Estado de ubicación')) as LocationStatus | null);
    } finally {
      setBusy(false);
    }
  }, [online, runCommand]);

  useEffect(() => { void load(); }, [load]);

  const getLocation = useCallback(async () => {
    if (!online) return;
    setBusy(true);
    setError(null);
    try {
      const timeoutMs = clamp(intervalSec * 1000, 3000, 60000);
      const result = await runCommand('location.get', { timeout_ms: timeoutMs }, 'Obtener ubicación') as LocationData | null;
      if (!result) return;
      if (result.error) {
        setError(String(result.error));
        return;
      }
      setLocation(result);
      setGeofences((current) => current.map((fence) => ({
        ...fence,
        inside: typeof result.lat === 'number' && typeof result.lon === 'number'
          ? distanceMeters(fence.lat, fence.lon, result.lat, result.lon) <= fence.radius
          : false,
      })));
      localStorage.setItem(`airdroid-location-${deviceId}`, JSON.stringify(result));
    } finally {
      setBusy(false);
    }
  }, [deviceId, online, runCommand, intervalSec]);

  useEffect(() => {
    if (!tracking || !online) return;
    void getLocation();
    const timer = setInterval(() => void getLocation(), Math.max(5, intervalSec) * 1000);
    return () => clearInterval(timer);
  }, [tracking, online, intervalSec, getLocation]);

  const addGeofence = () => {
    if (typeof location?.lat !== 'number' || typeof location?.lon !== 'number') {
      setError('Obtén una posición antes de crear una geocerca.');
      return;
    }
    const radius = clamp(fenceRadius, 50, 10000);
    setGeofences((current) => [...current, {
      id: makeId(),
      label: `Zona ${current.length + 1}`,
      lat: location.lat as number,
      lon: location.lon as number,
      radius,
      inside: true,
    }]);
    showToast('Geocerca creada', `Radio ${radius} m en la posición actual`, 'success');
  };

  const enable = async () => {
    setBusy(true);
    try {
      await runCommand('location.enable', {}, 'Activar ubicación');
      await load();
    } finally {
      setBusy(false);
    }
  };

  const flags: { label: string; value: boolean | undefined }[] = [
    { label: 'Permiso', value: status?.permission },
    { label: 'GPS', value: status?.gps_enabled },
    { label: 'Red', value: status?.network_enabled },
    { label: 'Acceso fino', value: status?.fine_location },
    { label: 'Device owner', value: status?.device_owner },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="shrink-0">
        <PanelIntro title="Ubicación del dispositivo" description="La APK comprueba permisos y estado del GPS antes de solicitar una posición nueva. Calles con OpenStreetMap y satélite con Google." />
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <ToolbarButton onClick={() => void load()} disabled={!online || busy}><RefreshCw size={15} /> Estado</ToolbarButton>
        <ToolbarButton onClick={() => void getLocation()} disabled={!online || busy}><Navigation size={15} /> Obtener posición</ToolbarButton>
        <ToolbarButton onClick={() => void enable()} disabled={!online || busy}><MapPin size={15} /> Activar ubicación</ToolbarButton>
        <ToolbarButton onClick={() => setTracking((value) => !value)} disabled={!online} title="Consultar la posición de forma periódica"><Crosshair size={15} /> {tracking ? 'Detener seguimiento' : 'Seguir'}</ToolbarButton>
        <Select label="Intervalo" value={String(intervalSec)} onValueChange={(value) => setIntervalSec(Number(value))} options={intervalOptions} />
        <Select label="Capa" value={layer} onValueChange={setLayer} options={layerOptions} />
        <label className="flex h-[33px] items-center gap-2 rounded-lg border border-border bg-background/60 px-2 text-sm text-muted-foreground">
          Radio
          <input type="number" min={50} max={10000} step={50} aria-label="Radio de la geocerca en metros" value={fenceRadius} onChange={(event) => setFenceRadius(Number(event.target.value))} className="w-16 bg-transparent text-foreground outline-none" />
          m
        </label>
        <ToolbarButton onClick={addGeofence} disabled={!online || typeof location?.lat !== 'number'} title="Crear geocerca en la posición actual"><Layers size={15} /> Geocerca</ToolbarButton>
        <div className="ml-auto flex flex-wrap gap-1">
          {flags.map(({ label, value }) => (
            <Badge key={label} variant={value === true ? 'success' : value === false ? 'destructive' : 'outline'} className="gap-1 border-border text-muted-foreground">
              {label} <strong>{value === undefined ? '?' : value ? 'sí' : 'no'}</strong>
            </Badge>
          ))}
        </div>
      </div>
      <div className="shrink-0"><ErrorLine error={error} /></div>
      <div className="min-h-[260px] flex-1 overflow-hidden">
        <LocationMap lat={location?.lat} lon={location?.lon} accuracy={location?.accuracy} layer={layer} geofences={geofences} />
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1 font-medium text-foreground"><MapPin size={14} className="text-[color:var(--primary)]" /> Última posición</span>
        <span className="font-mono">{location?.lat ?? '?'}, {location?.lon ?? '?'}</span>
        <span>Proveedor: {location?.provider || '-'}</span>
        <span>Precisión: {location?.accuracy ?? '-'} m</span>
        <span>{location?.time ? formatTimestamp(location.time) : '-'}</span>
      </div>
      {geofences.length > 0 && (
        <div className="flex shrink-0 flex-wrap gap-2">
          {geofences.map((fence) => (
            <Badge key={fence.id} variant={fence.inside ? 'success' : 'outline'} className="gap-2 border-border">
              <Crosshair size={12} /> {fence.label} · {fence.radius} m · {fence.inside ? 'dentro' : 'fuera'}
              <button type="button" aria-label={`Eliminar ${fence.label}`} onClick={() => setGeofences((current) => current.filter((item) => item.id !== fence.id))} className="rounded hover:text-destructive"><X size={12} /></button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

interface NotificationEvent {
  id: string;
  event: string;
  at: string;
  package?: string;
  title?: string;
  text?: string;
  detail?: string;
}

function NotificationsPanel({ deviceId }: { deviceId: string }) {
  const [events, setEvents] = useState<NotificationEvent[]>([]);
  const [filter, setFilter] = usePersistentState<'all' | 'notifications' | 'events' | 'unread'>('airdroid.ui.notifications.filter', 'all');
  const [query, setQuery] = useState('');
  const [readIds, setReadIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(`airdroid-notifications-read-${deviceId}`);
      return new Set<string>(raw ? JSON.parse(raw) as string[] : []);
    } catch {
      return new Set<string>();
    }
  });
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    localStorage.setItem(`airdroid-notifications-read-${deviceId}`, JSON.stringify([...readIds]));
  }, [deviceId, readIds]);

  useEffect(() => {
    if (!deviceId) return;
    return deviceSocket.on((message: SignalMessage) => {
      if (message.device_id && message.device_id !== deviceId) return;
      if (message.type !== 'event' && message.type !== 'notification') return;
      const payload = (message.payload || {}) as Record<string, any>;
      const notification = (payload.notification || payload) as Record<string, any>;
      const at = Number(notification.post_time) ? new Date(Number(notification.post_time)).toISOString() : new Date().toISOString();
      const isNotification = !!(notification.package || notification.title || notification.text || notification.big_text);
      setEvents((current) => [...current.slice(-49), {
        id: makeId(),
        event: message.event || message.type,
        at,
        package: isNotification ? String(notification.package || '') : undefined,
        title: isNotification ? String(notification.title || '') : undefined,
        text: isNotification ? String(notification.text || notification.big_text || '') : undefined,
        detail: isNotification ? undefined : JSON.stringify(payload),
      }]);
    });
  }, [deviceId]);

  const visibleEvents = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return events.filter((event) => {
      if (filter === 'notifications' && !event.package) return false;
      if (filter === 'events' && event.package) return false;
      if (filter === 'unread' && readIds.has(event.id)) return false;
      if (!needle) return true;
      return [event.package, event.title, event.text, event.event, event.detail]
        .some((value) => value?.toLowerCase().includes(needle));
    });
  }, [events, filter, query, readIds]);

  const markRead = (id: string) => setReadIds((current) => new Set(current).add(id));
  const toggleExpanded = (event: NotificationEvent) => {
    markRead(event.id);
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(event.id)) next.delete(event.id); else next.add(event.id);
      return next;
    });
  };
  const unread = events.filter((event) => !readIds.has(event.id)).length;

  return (
    <div className="flex flex-col gap-4">
      <PanelIntro title="Notificaciones y eventos" description="Avisos en vivo de la APK. Filtra, marca como leídas y expande el contenido de cada aviso." />
      <div className="flex flex-wrap items-center gap-2">
        <Select label="Filtro" value={filter} onValueChange={setFilter} options={[
          { value: 'all', label: 'Todos' },
          { value: 'notifications', label: 'Notificaciones' },
          { value: 'events', label: 'Eventos' },
          { value: 'unread', label: `Sin leer (${unread})` },
        ]} />
        <label className="flex h-[33px] min-w-[160px] flex-1 items-center gap-2 rounded-lg border border-border bg-background/60 px-2 text-muted-foreground">
          <Search size={14} className="shrink-0" />
          <input aria-label="Buscar notificaciones" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar notificaciones" className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground" />
        </label>
        <ToolbarButton onClick={() => setReadIds(new Set(events.map((event) => event.id)))} disabled={!unread}><CheckCheck size={15} /> Marcar leídas</ToolbarButton>
        <ToolbarButton onClick={() => { setEvents([]); setReadIds(new Set()); setExpandedIds(new Set()); }} disabled={!events.length}><Trash2 size={15} /> Limpiar</ToolbarButton>
      </div>
      {visibleEvents.length > 0 ? (
        <ul className="flex max-h-[420px] flex-col gap-2 overflow-y-auto">
          {visibleEvents.map((event) => {
            const expanded = expandedIds.has(event.id);
            const unreadItem = !readIds.has(event.id);
            return (
              <li key={event.id} className={cn('rounded-lg border p-3', unreadItem ? 'border-[color:var(--primary)] bg-muted/30' : 'border-border bg-card/60')}>
                <button type="button" onClick={() => toggleExpanded(event)} className="flex w-full flex-wrap items-center gap-2 text-left" aria-expanded={expanded}>
                  {event.package && <Badge variant="outline" className="border-border text-muted-foreground">{event.package}</Badge>}
                  {!event.package && <Badge variant="secondary">{event.event}</Badge>}
                  {unreadItem && <span className="h-2 w-2 rounded-full bg-[color:var(--primary)]" aria-label="Sin leer" />}
                  <time className="ml-auto text-sm text-muted-foreground">{formatClock(event.at)}</time>
                </button>
                {event.title && <p className="mt-2 font-medium text-foreground">{event.title}</p>}
                {event.text && <p className={cn('mt-1 text-sm text-muted-foreground', !expanded && 'line-clamp-2')}>{event.text}</p>}
                {(event.detail || expanded) && <p className="mt-1 break-words font-mono text-xs text-muted-foreground">{event.detail || JSON.stringify(event)}</p>}
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState>{events.length ? 'No hay avisos que coincidan con el filtro.' : 'Esperando eventos del dispositivo...'}</EmptyState>
      )}
    </div>
  );
}

/** Indicadores unificados del escritorio: conexión, batería, ICE y sincronía. */
function DesktopStatusIndicators({
  canSend, device, iceState,
}: {
  canSend: boolean;
  device: DeviceData;
  iceState: IceIndicatorState;
}) {
  const iceLabels: Record<IceIndicatorState, string> = {
    idle: 'ICE inactivo',
    checking: 'ICE negociando',
    connecting: 'ICE conectando',
    connected: 'ICE conectado',
    completed: 'ICE estable',
    disconnected: 'ICE desconectado',
    failed: 'ICE fallido',
    closed: 'ICE cerrado',
  };
  const iceReady = iceState === 'connected' || iceState === 'completed';
  const icePending = iceState === 'checking' || iceState === 'connecting';
  const batteryIcon = device.charging ? BatteryCharging : BatteryMedium;
  const BatteryIcon = batteryIcon;

  return (
    <div className="ml-auto flex shrink-0 flex-wrap items-center justify-end gap-2 text-xs text-muted-foreground">
      <span
        title={canSend ? 'Señal WebSocket lista para enviar comandos' : 'Sin canal WebSocket'}
        className={cn('inline-flex items-center gap-1 rounded-md border px-1.5 py-1', canSend ? 'border-[color:var(--primary)]/40 text-foreground' : 'border-border')}
      >
        {canSend ? <Wifi size={12} className="text-[color:var(--primary)]" /> : <WifiOff size={12} />} WS
      </span>
      {device.battery_level !== null && (
        <span title={device.charging ? 'Batería cargando' : 'Nivel de batería'} className="inline-flex items-center gap-1">
          <BatteryIcon size={12} className={device.charging ? 'text-[color:var(--chart-4)]' : ''} /> {device.battery_level}%{device.charging ? '+' : ''}
        </span>
      )}
      <span
        title="Estado ICE de WebRTC (TURN local 127.0.0.1:3478)"
        className={cn('inline-flex items-center gap-1', iceReady && 'text-[color:var(--primary)]', icePending && 'text-[color:var(--chart-4)]', (iceState === 'failed' || iceState === 'disconnected') && 'text-destructive')}
      >
        <Navigation size={12} className={icePending ? 'animate-pulse' : ''} /> {iceLabels[iceState]}
      </span>
      <span title={device.last_seen_at ? `Última sincronización: ${device.last_seen_at}` : 'Sin sincronización registrada'} className="inline-flex items-center gap-1">
        <Clock3 size={12} /> {device.last_seen_at ? formatRelativeTime(device.last_seen_at) : '-'}
      </span>
    </div>
  );
}

function DeviceHeader({
  device, onlineWs, connected, sessionId, busy, onStart, onEnd,
}: {
  device: DeviceData;
  onlineWs: boolean | null;
  connected: boolean;
  sessionId: string | null;
  busy: boolean;
  onStart: () => void;
  onEnd: () => void;
}) {
  const renameDevice = useDeviceStore((state) => state.renameDevice);
  const [renaming, setRenaming] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);

  const saveName = async () => {
    const name = draftName.trim();
    if (!name || name.length > 80) {
      setNameError('El nombre debe tener entre 1 y 80 caracteres.');
      return;
    }
    setSavingName(true);
    setNameError(null);
    try {
      await renameDevice(device.id, name);
      setRenaming(false);
    } catch {
      setNameError('No se pudo guardar el nombre.');
    } finally {
      setSavingName(false);
    }
  };

  return (
    // El nombre del dispositivo ya está en la navbar; aquí solo van las acciones.
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={device.online ? 'success' : 'secondary'} className="gap-[6px] text-xs">
          {device.online ? <Wifi size={12} /> : <WifiOff size={12} />}
          {device.online ? 'En línea' : 'Desconectado'}
        </Badge>
        <Badge variant={connected ? 'success' : 'outline'} className="gap-[6px] border-border text-xs text-muted-foreground">
          WS {connected ? 'conectado' : 'sin conexión'}
        </Badge>
        {onlineWs !== null && <Badge variant="outline" className="border-border text-xs text-muted-foreground">Presencia: {onlineWs ? 'activa' : 'inactiva'}</Badge>}
        {renaming ? (
          <div className="flex flex-wrap items-center gap-2">
            <Input
              aria-label="Nuevo nombre del dispositivo"
              value={draftName}
              maxLength={80}
              onChange={(event) => { setDraftName(event.target.value); setNameError(null); }}
              onKeyDown={(event) => { if (event.key === 'Enter') void saveName(); }}
              className="h-8 w-[190px] text-xs"
            />
            <PrimaryButton className="h-8 text-xs" disabled={savingName || !draftName.trim()} onClick={() => void saveName()}>Guardar</PrimaryButton>
            <SecondaryButton className="h-8 text-xs" disabled={savingName} onClick={() => { setRenaming(false); setNameError(null); }}>Cancelar</SecondaryButton>
            {nameError && <span className="w-full text-xs text-destructive">{nameError}</span>}
          </div>
        ) : (
          <>
            <SecondaryButton className="h-8 text-xs" onClick={() => { setDraftName(device.name || device.model || ''); setNameError(null); setRenaming(true); }}>Renombrar</SecondaryButton>
            {sessionId ? (
              <SecondaryButton className="h-8 text-xs" disabled={busy} onClick={onEnd}>Finalizar sesión</SecondaryButton>
            ) : (
              <PrimaryButton className="h-8 text-xs" disabled={busy} onClick={onStart}>Iniciar sesión remota</PrimaryButton>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function DeviceTabContent({
  tab, device, settings, updateSettings, sessions, onCommand, canSend, deviceId,
}: {
  tab: string;
  device: DeviceData;
  settings: DeviceSettings;
  updateSettings: (patch: DeviceSettingsPatch, activity?: { title: string; detail: string; tone?: Tone }) => void;
  sessions: RemoteSession[];
  onCommand: RemoteCommand;
  canSend: boolean;
  deviceId: string;
}) {
  const content = useMemo(() => {
    switch (tab) {
      case 'overview': return <DeviceOverview device={device} settings={settings} updateSettings={updateSettings} sessions={sessions} onCommand={onCommand} canSend={canSend} />;
      case 'files': return <FileBrowser deviceId={deviceId} runCommand={onCommand} online={canSend} />;
      case 'camera': return <CameraPanel deviceId={deviceId} runCommand={onCommand} online={canSend} />;
      case 'streaming': return <StreamingPanel deviceId={deviceId} online={canSend} />;
      case 'mic': return <MicPanel deviceId={deviceId} online={canSend} />;
      case 'sms': return <SmsPanel runCommand={onCommand} online={canSend} />;
      case 'calls': return <CallsPanel runCommand={onCommand} online={canSend} />;
      case 'location': return <LocationPanel deviceId={deviceId} runCommand={onCommand} online={canSend} />;
      case 'notifications': return <NotificationsPanel deviceId={deviceId} />;
      default: return null;
    }
  }, [tab, device, settings, updateSettings, sessions, deviceId, onCommand, canSend]);

  return content;
}

type DesktopAppId = (typeof tabs)[number]['id'];

type DesktopRect = { x: number; y: number; width: number; height: number };

type DesktopWindowState = DesktopRect & {
  id: string;
  app: DesktopAppId;
  z: number;
  minimized: boolean;
  maximized: boolean;
  restore?: DesktopRect;
};

type DesktopBounds = { width: number; height: number };

const MIN_WINDOW_WIDTH = 320;
const MIN_WINDOW_HEIGHT = 220;

/** Aplicaciones que usan cámara/micrófono: se abre una sola a la vez. */
const exclusiveApps = new Set<DesktopAppId>(['camera', 'streaming', 'mic']);

function DesktopWindow({
  windowState, tab, subtitle, bounds, onFocus, onMinimize, onClose, onToggleMaximize, onGeometry, onSnapPreview, children,
}: {
  windowState: DesktopWindowState;
  tab: (typeof tabs)[number];
  subtitle: string;
  bounds: DesktopBounds;
  onFocus: () => void;
  onMinimize: () => void;
  onClose: () => void;
  onToggleMaximize: () => void;
  onGeometry: (rect: DesktopRect) => void;
  onSnapPreview?: (rect: DesktopRect | null) => void;
  children: React.ReactNode;
}) {
  const Icon = tab.icon;
  const width = windowState.maximized ? bounds.width : Math.min(windowState.width, bounds.width);
  const height = windowState.maximized ? bounds.height : Math.min(windowState.height, bounds.height);
  const x = windowState.maximized ? 0 : clamp(windowState.x, 0, Math.max(0, bounds.width - width));
  const y = windowState.maximized ? 0 : clamp(windowState.y, 0, Math.max(0, bounds.height - height));

  const startDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button') || windowState.maximized) return;
    event.preventDefault();
    onFocus();
    const origin = { px: event.clientX, py: event.clientY, x, y };
    let target: DesktopRect | null = null;
    const move = (pointer: PointerEvent) => {
      const rect = {
        x: clamp(origin.x + pointer.clientX - origin.px, 0, Math.max(0, bounds.width - width)),
        y: clamp(origin.y + pointer.clientY - origin.py, 0, Math.max(0, bounds.height - height)),
        width,
        height,
      };
      target = snapTarget(rect, bounds);
      onSnapPreview?.(target);
      onGeometry(rect);
    };
    const stop = () => {
      onSnapPreview?.(null);
      if (target) {
        onGeometry(target);
        showToast('Ventana ajustada', `${Math.round(target.width)}×${Math.round(target.height)}`, 'info');
      }
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
  };

  const startResize = (event: React.PointerEvent<HTMLDivElement>, direction: 'e' | 's' | 'se') => {
    if (windowState.maximized) return;
    event.preventDefault();
    event.stopPropagation();
    onFocus();
    const origin = { px: event.clientX, py: event.clientY, width, height };
    const move = (pointer: PointerEvent) => {
      const rect: DesktopRect = { x, y, width, height };
      if (direction === 'e' || direction === 'se') {
        const maxWidth = Math.max(MIN_WINDOW_WIDTH, bounds.width - x);
        rect.width = clamp(origin.width + pointer.clientX - origin.px, Math.min(MIN_WINDOW_WIDTH, maxWidth), maxWidth);
      }
      if (direction === 's' || direction === 'se') {
        const maxHeight = Math.max(MIN_WINDOW_HEIGHT, bounds.height - y);
        rect.height = clamp(origin.height + pointer.clientY - origin.py, Math.min(MIN_WINDOW_HEIGHT, maxHeight), maxHeight);
      }
      onGeometry(rect);
    };
    const stop = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
  };

  return (
    <section
      onPointerDown={onFocus}
      aria-label={`Ventana ${tab.label}`}
      className={cn(
        'absolute flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xl ring-1 ring-black/20',
        windowState.minimized && 'hidden',
      )}
      style={{ left: x, top: y, width, height, zIndex: windowState.z }}
    >
      <div
        onPointerDown={startDrag}
        onDoubleClick={onToggleMaximize}
        className={cn(
          'flex h-9 shrink-0 select-none items-center gap-2 border-b border-border bg-muted/70 px-3',
          windowState.maximized ? 'cursor-default' : 'cursor-move',
        )}
      >
        <Icon size={14} className="shrink-0 text-[color:var(--primary)]" />
        <span className="truncate text-sm font-semibold text-foreground">{tab.label}</span>
        <span className="ml-2 hidden truncate text-xs text-muted-foreground sm:block">{subtitle}</span>
        <div className="ml-auto flex shrink-0 gap-1">
          <button
            type="button"
            aria-label={`Minimizar ${tab.label}`}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={onMinimize}
            className="grid h-6 w-6 place-items-center rounded-md text-muted-foreground hover:bg-background/70 hover:text-foreground"
          >
            <Minus size={13} />
          </button>
          <button
            type="button"
            aria-label={windowState.maximized ? `Restaurar ${tab.label}` : `Maximizar ${tab.label}`}
            title={windowState.maximized ? 'Restaurar' : 'Maximizar'}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={onToggleMaximize}
            className="grid h-6 w-6 place-items-center rounded-md text-muted-foreground hover:bg-background/70 hover:text-foreground"
          >
            {windowState.maximized ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
          </button>
          <button
            type="button"
            aria-label={`Cerrar ${tab.label}`}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={onClose}
            className="grid h-6 w-6 place-items-center rounded-md text-muted-foreground hover:bg-destructive/20 hover:text-destructive"
          >
            <X size={13} />
          </button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-4">{children}</div>
      {!windowState.maximized && (
        <>
          <div
            aria-hidden="true"
            onPointerDown={(event) => startResize(event, 'e')}
            className="absolute bottom-3 right-0 top-9 w-[6px] cursor-ew-resize hover:bg-[color-mix(in_srgb,var(--primary)_22%,transparent)]"
          />
          <div
            aria-hidden="true"
            onPointerDown={(event) => startResize(event, 's')}
            className="absolute bottom-0 left-0 right-3 h-[6px] cursor-ns-resize hover:bg-[color-mix(in_srgb,var(--primary)_22%,transparent)]"
          />
          <div
            aria-hidden="true"
            onPointerDown={(event) => startResize(event, 'se')}
            className="absolute bottom-0 right-0 h-[14px] w-[14px] cursor-nwse-resize rounded-tl-md bg-[color-mix(in_srgb,var(--primary)_35%,transparent)]"
          />
        </>
      )}
    </section>
  );
}

function DeviceDesktop({
  header, onBack, title, subtitle, device, settings, updateSettings, sessions, onCommand, canSend, deviceId,
}: {
  header: React.ReactNode;
  onBack: () => void;
  title: string;
  subtitle: string;
  device: DeviceData;
  settings: DeviceSettings;
  updateSettings: (patch: DeviceSettingsPatch, activity?: { title: string; detail: string; tone?: Tone }) => void;
  sessions: RemoteSession[];
  onCommand: RemoteCommand;
  canSend: boolean;
  deviceId: string;
}) {
  const workspaceRef = useRef<HTMLDivElement>(null);
  const iceState = useIceIndicator();
  const theme = useThemeStore((state) => state.theme);
  const [bounds, setBounds] = useState<DesktopBounds>({ width: 1000, height: 640 });
  const [windows, setWindows] = useState<DesktopWindowState[]>(() => {
    const fallback: DesktopWindowState[] = [
      { id: 'overview', app: 'overview', x: 24, y: 20, width: 760, height: 520, z: 1, minimized: false, maximized: false },
    ];
    try {
      const raw = localStorage.getItem(`airdroid-desktop-${deviceId}`);
      const parsed = raw ? JSON.parse(raw) as DesktopWindowState[] : [];
      const valid = parsed.filter((item) => item && typeof item.id === 'string'
        && tabs.some((tab) => tab.id === item.app) && Number.isFinite(item.x) && Number.isFinite(item.y)
        && Number.isFinite(item.width) && Number.isFinite(item.height));
      return valid.length ? valid.map((item) => ({
        ...item,
        width: Math.max(MIN_WINDOW_WIDTH, item.width),
        height: Math.max(MIN_WINDOW_HEIGHT, item.height),
        minimized: false,
      })) : fallback;
    } catch {
      return fallback;
    }
  });
  const topZRef = useRef(Math.max(1, ...windows.map((item) => item.z || 0)));
  const [snapPreview, setSnapPreview] = useState<DesktopRect | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarQuery, setSidebarQuery] = useState('');
  const [favorites, setFavorites] = useState<DesktopAppId[]>(() => {
    try {
      const raw = localStorage.getItem(`airdroid-desktop-favorites-${deviceId}`);
      const parsed = raw ? JSON.parse(raw) as string[] : [];
      return parsed.filter((value): value is DesktopAppId => tabs.some((tab) => tab.id === value));
    } catch {
      return [];
    }
  });
  const [clock, setClock] = useState(() => new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }));

  useEffect(() => {
    localStorage.setItem(`airdroid-desktop-${deviceId}`, JSON.stringify(windows));
  }, [deviceId, windows]);

  useEffect(() => {
    localStorage.setItem(`airdroid-desktop-favorites-${deviceId}`, JSON.stringify(favorites));
  }, [deviceId, favorites]);

  useEffect(() => {
    const node = workspaceRef.current;
    if (!node) return;
    const measure = () => {
      const rect = node.getBoundingClientRect();
      setBounds({ width: Math.max(0, rect.width), height: Math.max(0, rect.height) });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClock(new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }));
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  const focus = (id: string) => {
    const z = ++topZRef.current;
    setWindows((current) => current.map((item) => (item.id === id ? { ...item, z } : item)));
  };

  const openApp = (app: DesktopAppId) => {
    setWindows((current) => {
      const z = ++topZRef.current;
      const existing = current.find((item) => item.app === app);
      if (existing) return current.map((item) => (item.id === existing.id ? { ...item, minimized: false, z } : item));
      const keep = exclusiveApps.has(app) ? current.filter((item) => !exclusiveApps.has(item.app)) : current;
      const slot = keep.length % 4;
      const offset = slot * 24;
      return [...keep, {
        // Id estable por aplicación: al reabrir una ventana exclusiva no se
        // remonta el panel y se conservan sus selecciones.
        id: app,
        app,
        x: 24 + offset,
        y: 20 + offset,
        width: Math.max(MIN_WINDOW_WIDTH, Math.min(760, bounds.width - 48 - offset)),
        height: Math.max(MIN_WINDOW_HEIGHT, Math.min(520, bounds.height - 48 - offset)),
        z,
        minimized: false,
        maximized: false,
      }];
    });
  };

  const toggleMaximize = (id: string) => {
    const z = ++topZRef.current;
    setWindows((current) => current.map((item) => {
      if (item.id !== id) return item;
      if (!item.maximized) {
        return {
          ...item,
          restore: { x: item.x, y: item.y, width: item.width, height: item.height },
          x: 0, y: 0, width: bounds.width, height: bounds.height, maximized: true, z,
        };
      }
      const restore = item.restore ?? { x: 24, y: 20, width: 760, height: 520 };
      return { ...item, ...restore, restore: undefined, maximized: false, z };
    }));
  };

  const setGeometry = (id: string, rect: DesktopRect) => {
    setWindows((current) => current.map((item) => (item.id === id ? { ...item, ...rect } : item)));
  };

  const handleTaskbar = (item: DesktopWindowState) => {
    if (item.minimized) {
      const z = ++topZRef.current;
      setWindows((current) => current.map((windowItem) => (windowItem.id === item.id ? { ...windowItem, minimized: false, z } : windowItem)));
    } else if (item.z === topZRef.current) {
      setWindows((current) => current.map((windowItem) => (windowItem.id === item.id ? { ...windowItem, minimized: true } : windowItem)));
    } else {
      focus(item.id);
    }
  };

  const mobile = bounds.width < 620;
  const activeWindow = [...windows].filter((item) => !item.minimized).sort((a, b) => b.z - a.z)[0];
  const visibleWindows = mobile ? (activeWindow ? [activeWindow] : []) : windows;
  const sidebarTabs = tabs
    .filter((tab) => !sidebarQuery.trim() || tab.label.toLowerCase().includes(sidebarQuery.trim().toLowerCase()))
    .sort((a, b) => Number(favorites.includes(b.id)) - Number(favorites.includes(a.id)));
  const toggleFavorite = (app: DesktopAppId) => setFavorites((current) => (
    current.includes(app) ? current.filter((item) => item !== app) : [...current, app]
  ));
  const taskbarApps = [...new Set(windows.map((item) => item.app))];
  // El escritorio sigue el tema global, con colores del sistema para ambos fondos.
  const themeStyle = {
    backgroundImage: 'radial-gradient(circle at 82% 12%, color-mix(in srgb, var(--primary) 24%, transparent), transparent 46%), linear-gradient(140deg, var(--background) 0%, var(--card) 58%, var(--background) 100%)',
    gridColor: theme === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.07)',
  };

  return (
    <div className="relative flex h-full min-h-0 w-full flex-col overflow-hidden">
      <ToastStack />
      {/* Barra superior estilo macOS: el DeviceHeader real vive aquí dentro. */}
      <header className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-border bg-card/85 px-3 py-2 backdrop-blur">
        <div className="flex shrink-0 items-center gap-[6px]" aria-hidden="true">
          <span className="h-[11px] w-[11px] rounded-full bg-[#ff5f57]" />
          <span className="h-[11px] w-[11px] rounded-full bg-[#febc2e]" />
          <span className="h-[11px] w-[11px] rounded-full bg-[#28c840]" />
        </div>
        <TextLink onClick={onBack} className="shrink-0 text-xs"><ArrowLeft size={14} /> Volver a dispositivos</TextLink>
        <span className="hidden h-6 w-px shrink-0 bg-border sm:block" />
        {header}
        <DesktopStatusIndicators canSend={canSend} device={device} iceState={iceState} />
      </header>

      <div className="flex min-h-0 flex-1">
        <aside
          aria-label="Aplicaciones del escritorio"
          className={cn(
            'flex shrink-0 flex-col gap-1 overflow-y-auto border-r border-border bg-card/70 p-2 transition-[width]',
            sidebarCollapsed ? 'w-[52px]' : 'w-[150px] max-[820px]:w-[112px]',
          )}
        >
          <div className="flex items-center gap-1">
            {!sidebarCollapsed && <span className="px-1 text-xs font-bold uppercase tracking-widest text-muted-foreground/75">Apps</span>}
            <button type="button" onClick={() => setSidebarCollapsed((value) => !value)}
              aria-label={sidebarCollapsed ? 'Expandir aplicaciones' : 'Contraer aplicaciones'}
              title={sidebarCollapsed ? 'Expandir' : 'Contraer'}
              className="ml-auto grid h-7 w-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
              {sidebarCollapsed ? <PanelLeftOpen size={14} /> : <PanelLeftClose size={14} />}
            </button>
          </div>
          {!sidebarCollapsed && (
            <label className="flex h-[30px] items-center gap-1 rounded-md border border-border bg-background/60 px-2 text-muted-foreground">
              <Search size={12} className="shrink-0" />
              <input aria-label="Buscar aplicaciones" value={sidebarQuery} onChange={(event) => setSidebarQuery(event.target.value)} placeholder="Buscar" className="w-full min-w-0 bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground" />
            </label>
          )}
          {sidebarTabs.map((tab) => {
            const Icon = tab.icon;
            const opened = windows.some((item) => item.app === tab.id && !item.minimized);
            const favorite = favorites.includes(tab.id);
            return (
              <div key={tab.id} className={cn('flex items-center gap-1 rounded-lg', opened && 'bg-[color-mix(in_srgb,var(--primary)_14%,transparent)]')}>
                <button
                  type="button"
                  title={`Abrir ${tab.label}`}
                  aria-label={`Abrir ${tab.label}`}
                  onClick={() => openApp(tab.id)}
                  className={cn(
                    'flex min-h-[38px] min-w-0 flex-1 items-center gap-2 rounded-lg px-2 text-left text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
                    sidebarCollapsed && 'justify-center px-0',
                    opened && 'font-semibold text-[color:var(--primary)]',
                  )}
                >
                  <Icon size={17} strokeWidth={1.8} className="shrink-0" />
                  {!sidebarCollapsed && <span className="truncate">{tab.label}</span>}
                </button>
                {!sidebarCollapsed && (
                  <button type="button" aria-label={favorite ? `Quitar ${tab.label} de favoritos` : `Marcar ${tab.label} como favorito`}
                    title="Favorito" onClick={() => toggleFavorite(tab.id)}
                    className={cn('grid h-7 w-6 shrink-0 place-items-center rounded text-muted-foreground hover:bg-muted', favorite && 'text-[color:var(--chart-4)]')}>
                    <Star size={12} fill={favorite ? 'currentColor' : 'none'} />
                  </button>
                )}
              </div>
            );
          })}
          {sidebarTabs.length === 0 && !sidebarCollapsed && <p className="px-2 py-3 text-xs text-muted-foreground">Sin aplicaciones coincidentes.</p>}
          <div className="mt-auto flex items-center gap-2 border-t border-border px-2 pt-3 text-xs text-muted-foreground">
            <i className={cn('h-[6px] w-[6px] shrink-0 rounded-full', device.online ? 'bg-[color:var(--primary)]' : 'bg-muted-foreground')} />
            {!sidebarCollapsed && <span className="truncate">Escritorio · {title}</span>}
          </div>
        </aside>

        {/* Único área donde pueden vivir las ventanas: queda limitada por la
            cabecera, la sidebar y la barra de tareas. */}
        <div ref={workspaceRef} className="relative min-w-0 flex-1 overflow-hidden bg-card/40">
          <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: themeStyle.backgroundImage }} />
          <div
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              backgroundImage: `linear-gradient(${themeStyle.gridColor} 1px, transparent 1px), linear-gradient(90deg, ${themeStyle.gridColor} 1px, transparent 1px)`,
              backgroundSize: '32px 32px',
            }}
          />
          {snapPreview && (
            <div className="pointer-events-none absolute z-[9000] rounded-xl border-2 border-[color:var(--primary)] bg-[color-mix(in_srgb,var(--primary)_16%,transparent)]"
              style={{ left: snapPreview.x, top: snapPreview.y, width: snapPreview.width, height: snapPreview.height }} />
          )}
          {mobile && <p className="pointer-events-none absolute left-2 top-2 z-[9000] rounded-md bg-card/80 px-2 py-1 text-[11px] text-muted-foreground">Modo móvil: una aplicación a la vez</p>}

          {visibleWindows.map((item) => {
            const tab = tabs.find((candidate) => candidate.id === item.app);
            if (!tab) return null;
            return (
              <DesktopWindow
                key={item.id}
                windowState={mobile ? { ...item, x: 0, y: 0, width: bounds.width, height: bounds.height, maximized: true } : item}
                tab={tab}
                subtitle={subtitle}
                bounds={bounds}
                onFocus={() => focus(item.id)}
                onMinimize={() => setWindows((current) => current.map((windowItem) => (windowItem.id === item.id ? { ...windowItem, minimized: true } : windowItem)))}
                onClose={() => setWindows((current) => current.filter((windowItem) => windowItem.id !== item.id))}
                onToggleMaximize={() => toggleMaximize(item.id)}
                onGeometry={(rect) => setGeometry(item.id, rect)}
                onSnapPreview={setSnapPreview}
              >
                <DeviceTabContent
                  tab={item.app}
                  device={device}
                  settings={settings}
                  updateSettings={updateSettings}
                  sessions={sessions}
                  onCommand={onCommand}
                  canSend={canSend}
                  deviceId={deviceId}
                />
              </DesktopWindow>
            );
          })}
        </div>
      </div>

      {/* Barra de tareas, siempre abajo y fuera del área de ventanas. */}
      <footer className="flex h-[54px] shrink-0 items-center gap-2 border-t border-border bg-card/90 px-3 backdrop-blur">
        <button
          type="button"
          onClick={() => openApp('overview')}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-background/60 px-3 text-sm font-semibold text-foreground hover:bg-muted"
        >
          <Home size={15} className="text-[color:var(--primary)]" /> Inicio
        </button>
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto">
          {taskbarApps.map((app) => {
            const tab = tabs.find((candidate) => candidate.id === app);
            if (!tab) return null;
            const Icon = tab.icon;
            const items = windows.filter((item) => item.app === app);
            const active = items.some((item) => !item.minimized && item.z === topZRef.current);
            return (
              <button
                key={app}
                type="button"
                title={`${tab.label} · ${items.length} ventana(s) · ${items.some((item) => item.maximized) ? 'maximizada' : `${Math.round(items[0]?.width || 0)}×${Math.round(items[0]?.height || 0)}`}`}
                aria-label={`${tab.label}: ${items.length} ventana(s)`}
                onClick={() => handleTaskbar([...items].sort((a, b) => b.z - a.z)[0])}
                className={cn(
                  'inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border px-3 text-sm',
                  active
                    ? 'border-[color:var(--primary)] bg-[color-mix(in_srgb,var(--primary)_18%,transparent)] text-foreground'
                    : 'border-border bg-background/50 text-muted-foreground hover:bg-muted',
                )}
              >
                <Icon size={14} /> {tab.label}
                {items.length > 1 && <span className="rounded bg-muted px-1 text-[10px] text-muted-foreground">{items.length}</span>}
                {active && <span className="h-[6px] w-[6px] rounded-full bg-[color:var(--primary)]" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
        <span className="shrink-0 font-mono text-sm text-muted-foreground">{clock}</span>
      </footer>
    </div>
  );
}

export default function Device() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const devices = useDeviceStore((state) => state.devices);
  const selectDevice = useDeviceStore((state) => state.selectDevice);
  const device = devices.find((item) => item.id === id);
  const settings = useDeviceSettings(id);
  const updateSettingsState = useFamilyStore((state) => state.updateSettings);
  const onlineWs = useDevicePresence(id);
  const connected = useSocketConnected();
  const deviceLabel = device?.name || device?.model || 'Dispositivo';
  const online = !!device?.online || onlineWs === true;
  const canSend = online && connected;
  const { runCommand } = useDeviceMessages(id, canSend, deviceLabel);
  const { sessions, sessionId, busy, start, end } = useRemoteSession(id, deviceLabel);

  useEffect(() => {
    if (id && devices.some((item) => item.id === id)) selectDevice(id);
  }, [id, devices, selectDevice]);

  const updateSettings = (patch: DeviceSettingsPatch, action?: { title: string; detail: string; tone?: Tone }) => {
    if (!id) return;
    updateSettingsState(id, patch, action);
  };

  if (!device || !id) {
    return <p className="text-sm text-muted-foreground">Cargando dispositivo...</p>;
  }

  return (
    <DeviceDesktop
      header={
        <DeviceHeader
          device={device}
          onlineWs={onlineWs}
          connected={connected}
          sessionId={sessionId}
          busy={busy}
          onStart={() => void start()}
          onEnd={() => void end()}
        />
      }
      onBack={() => navigate(sectionDetails.devices.path)}
      title={deviceLabel}
      subtitle={`${device.brand || ''} ${device.model || ''} · Android ${device.android_version || '-'}`}
      device={device}
      settings={settings}
      updateSettings={updateSettings}
      sessions={sessions}
      onCommand={runCommand}
      canSend={canSend}
      deviceId={id}
    />
  );
}
