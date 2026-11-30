import { useState } from 'react';
import { BatteryMedium, Check, Clock3, Image, Info, Phone, RefreshCw, ShieldCheck } from 'lucide-react';
import { IconTile, PanelDescription, PanelTitle } from '@/components/dashboard/ui';
import type { Tone } from '@/components/dashboard/dashboard-tokens';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { formatRelativeTime } from '@/lib/format';
import type { RemoteCommand, UpdateSettings } from '@/pages/dashboard/types';
import { useDeviceStore } from '@/store/devices';
import type { Device as DeviceData } from '@/store/devices';
import type { DeviceSettings, RemoteSession } from '@/store/family';

export function OverviewPanel({
  device, settings, updateSettings, sessions, onCommand, canSend,
}: {
  device: DeviceData;
  settings: DeviceSettings;
  updateSettings: UpdateSettings;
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
        <div className="flex min-h-[60px] items-center justify-between gap-[15px] border-b border-border py-[11px] last:border-b-0">
          <Label htmlFor="permission-camera" className="flex min-w-0 flex-col items-start gap-[5px] text-base font-semibold text-foreground">
            Cámara
            <span className="text-sm font-normal leading-[1.45] text-muted-foreground">Permite solicitar imágenes y vídeo remoto</span>
          </Label>
          <Switch
            id="permission-camera"
            checked={settings.permissions.camera}
            onCheckedChange={(value) => updateSettings({ permissions: { camera: value } }, { title: value ? 'Permiso de cámara activado' : 'Permiso de cámara revocado', detail: label, tone: value ? 'mint' : 'amber' })}
            aria-label="Cámara"
          />
        </div>
        <div className="flex min-h-[60px] items-center justify-between gap-[15px] border-b border-border py-[11px] last:border-b-0">
          <Label htmlFor="permission-microphone" className="flex min-w-0 flex-col items-start gap-[5px] text-base font-semibold text-foreground">
            Micrófono
            <span className="text-sm font-normal leading-[1.45] text-muted-foreground">Permite escuchar desde el teléfono</span>
          </Label>
          <Switch
            id="permission-microphone"
            checked={settings.permissions.microphone}
            onCheckedChange={(value) => updateSettings({ permissions: { microphone: value } }, { title: value ? 'Permiso de micrófono activado' : 'Permiso de micrófono revocado', detail: label, tone: value ? 'mint' : 'amber' })}
            aria-label="Micrófono"
          />
        </div>
        <div className="flex min-h-[60px] items-center justify-between gap-[15px] border-b border-border py-[11px] last:border-b-0">
          <Label htmlFor="permission-notifications" className="flex min-w-0 flex-col items-start gap-[5px] text-base font-semibold text-foreground">
            Notificaciones
            <span className="text-sm font-normal leading-[1.45] text-muted-foreground">Muestra avisos del dispositivo en el panel</span>
          </Label>
          <Switch
            id="permission-notifications"
            checked={settings.permissions.notifications}
            onCheckedChange={(value) => updateSettings({ permissions: { notifications: value } }, { title: value ? 'Notificaciones permitidas' : 'Notificaciones bloqueadas', detail: label, tone: 'blue' })}
            aria-label="Notificaciones"
          />
        </div>
        <div className="flex min-h-[60px] items-center justify-between gap-[15px] border-b border-border py-[11px] last:border-b-0">
          <Label htmlFor="permission-messages" className="flex min-w-0 flex-col items-start gap-[5px] text-base font-semibold text-foreground">
            Mensajes
            <span className="text-sm font-normal leading-[1.45] text-muted-foreground">Permite consultar mensajes desde el panel</span>
          </Label>
          <Switch
            id="permission-messages"
            checked={settings.permissions.messages}
            onCheckedChange={(value) => updateSettings({ permissions: { messages: value } }, { title: value ? 'Mensajes permitidos' : 'Mensajes bloqueados', detail: label, tone: 'violet' })}
            aria-label="Mensajes"
          />
        </div>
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
