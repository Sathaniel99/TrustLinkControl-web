import { ArrowRight, BatteryMedium, HardDrive, Image as ImageIcon, Info, MapPin, Music2, ShieldCheck, Smartphone, Video } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { formatBytes } from '@/services/device/commands';
import { formatMinutes, formatRelativeTime } from '@/lib/format';
import { useDeviceFacts, type StorageStats, type UsageStats } from '@/hooks/useDeviceFacts';
import type { Device as DeviceData } from '@/store/devices';
import { useDeviceStore, useSelectedDevice } from '@/store/devices';
import type { DeviceSettings } from '@/store/family';
import { useDeviceSettings } from '@/store/family';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from '@/components/ui/empty';
import { Item, ItemContent, ItemDescription } from '@/components/ui/item';
import { Progress } from '@/components/ui/progress';
import { DeviceSelector } from '@/components/dashboard/DeviceSelector';
import { sectionDetails } from '@/components/dashboard/dashboard-types';
import { useDashboardUI } from '@/pages/dashboard/layout/DashboardLayout';
import { PageHeader } from '@/components/dashboard/DashboardUi';
import { MockDataBadge } from '@/components/dashboard/MockDataBadge';
import { Separator } from '@/components/ui/separator';
import { cardClass, cardContentClass, cardHeaderClass, primaryButtonClass, secondaryButtonClass } from '@/pages/dashboard/components/sections/SectionStyles';

type WeeklyChart = { day: string; minutes: number }[];
type Stat = { label: string; value: string; note: string; mock?: boolean };

function OverviewStats({
  selectedDevice,
  settings,
  devices,
  storage,
  todayMinutes,
}: {
  selectedDevice?: DeviceData;
  settings: DeviceSettings;
  devices: DeviceData[];
  storage: StorageStats | null;
  todayMinutes?: number;
}) {
  const online = devices.filter((device) => device.online).length;
  const activeRules = Number(settings.safeSearch)
    + Number(settings.homeworkMode)
    + Number(settings.bedtimeMode)
    + Number(settings.categoryLimits.social)
    + Number(settings.categoryLimits.games)
    + Number(settings.categoryLimits.education)
    + Number(settings.paused);
  const stats: Stat[] = [
    {
      label: 'Tiempo de pantalla',
      value: selectedDevice ? formatMinutes(todayMinutes ?? settings.usageMinutes) : '-',
      note: selectedDevice && todayMinutes == null ? 'Esperando datos reales' : `Límite local ${formatMinutes(settings.dailyLimitMinutes)}`,
      mock: !selectedDevice || todayMinutes == null,
    },
    {
      label: 'Dispositivos conectados',
      value: `${online} de ${devices.length || 0}`,
      note: devices.length ? 'Estado en tiempo real' : 'Sin dispositivos',
    },
    { label: 'Reglas en vista previa', value: String(activeRules), note: 'Solo en el panel, no en el teléfono', mock: true },
    {
      label: 'Almacenamiento usado',
      value: storage?.available && storage.percent != null ? `${storage.percent}%` : '-',
      note: storage?.available && storage.used != null && storage.total != null
        ? `${formatBytes(storage.used)} de ${formatBytes(storage.total)}`
        : 'Sin datos reales',
    },
  ];

  return (
    <section aria-label="Resumen de hoy" className="grid grid-cols-4 gap-3 max-[1120px]:grid-cols-2 max-[560px]:gap-2">
      {stats.map(({ label, value, note, mock }) => (
        <Card key={label} className={cn(cardClass, 'gap-0 py-0')}>
          <CardContent className="p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-medium text-muted-foreground">{label}</p>
              {mock && <MockDataBadge compact />}
            </div>
            <strong className="mt-2 block text-2xl font-semibold tabular-nums tracking-tight text-foreground">{value}</strong>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{note}</p>
          </CardContent>
        </Card>
      ))}
    </section>
  );
}

function WeeklyUsagePanel({ selectedDevice, usage, chart, canOpenSettings, onOpenSettings }: {
  selectedDevice?: DeviceData;
  usage: UsageStats | null;
  chart: WeeklyChart;
  canOpenSettings: boolean;
  onOpenSettings: () => void;
}) {
  const maxMinutes = Math.max(...chart.map((day) => day.minutes), 1);
  const name = selectedDevice ? selectedDevice.name || selectedDevice.model || 'dispositivo' : 'la familia';
  const hasData = chart.length > 0;

  return (
    <Card className={cardClass}>
      <CardHeader className={cardHeaderClass}>
        <div className="min-w-0">
          <CardTitle className="text-lg font-semibold tracking-tight text-foreground">Uso de {name}</CardTitle>
          <CardDescription className="mt-1 text-base text-muted-foreground">Tiempo de pantalla real de los últimos 7 días</CardDescription>
        </div>
        <DeviceSelector compact />
      </CardHeader>
      <CardContent className={cardContentClass}>
        {hasData ? (
          <>
            <div className="mb-1 flex flex-wrap items-baseline gap-2.5">
              <strong className="text-2xl font-semibold tracking-tight">{formatMinutes(chart.reduce((sum, day) => sum + day.minutes, 0))}</strong>
              <span className="text-sm text-muted-foreground">semana actual · UsageStatsManager</span>
            </div>
            <div className="mt-2 flex h-47.5 items-end gap-2.5 px-2 pt-3" aria-label="Gráfico semanal de uso real">
              {chart.map((day) => (
                <div key={day.day} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                  <div className="w-full max-w-7.5 rounded-t-[5px] bg-primary" style={{ height: `${(day.minutes / maxMinutes) * 120}px` }} title={formatMinutes(day.minutes)} />
                  <span className="text-base text-muted-foreground">{day.day}</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="flex min-h-55 flex-col items-center justify-center gap-3 text-center">
            <Empty className="min-h-37.5 gap-2 rounded-none! border-0! p-0! text-base text-muted-foreground">
              <EmptyHeader className="max-w-none gap-2">
                <EmptyMedia className="mb-0"><Info size={19} /></EmptyMedia>
                <EmptyDescription className="text-base">{usage?.permission === false ? 'La APK no tiene permiso de acceso al uso.' : 'Todavía no hay datos de uso del dispositivo.'}</EmptyDescription>
              </EmptyHeader>
            </Empty>
            {usage?.permission === false && canOpenSettings && (
              <Button variant="outline" className={secondaryButtonClass} onClick={onOpenSettings}>Abrir permiso en el teléfono</Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function FamilyDeviceButton({
  device,
  active,
  onSelect,
}: {
  device: DeviceData;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <Button
      variant="ghost"
      type="button"
      onClick={onSelect}
      className={cn('flex h-auto w-full cursor-pointer items-center gap-2.5 whitespace-normal rounded-none rounded-b-lg border-b border-border p-0 py-2.5 text-left font-normal last:border-b-0 hover:bg-muted/40', active && 'bg-[color-mix(in_srgb,var(--primary)_10%,transparent)]')}
    >
      <span className="grid h-9 w-9 shrink-0 place-items-center text-[color:var(--primary)]">
        <Smartphone size={20} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1.25">
        <strong className="truncate text-base font-semibold">{device.name || device.model || 'Dispositivo'}</strong>
        <span className="flex items-center gap-1.25 text-sm text-muted-foreground">
          <i className={cn('h-1.5 w-1.5 rounded-full', device.online ? 'bg-primary' : 'bg-muted-foreground')} />
          {device.online ? 'En línea' : 'Desconectado'} · {formatRelativeTime(device.last_seen_at)}
        </span>
      </span>
      <span className="flex items-center gap-1 text-base text-muted-foreground"><BatteryMedium size={15} /> {device.battery_level != null ? `${device.battery_level}%${device.charging ? ' (cargando)' : ''}` : '-'}</span>
      {active && <span className="text-sm font-semibold text-primary">Activo</span>}
    </Button>
  );
}

function FamilyDevicesPanel({
  devices,
  selectedId,
  locationSharing,
  onSelect,
  onNavigate,
}: {
  devices: DeviceData[];
  selectedId: string | null;
  locationSharing: boolean;
  onSelect: (id: string) => void;
  onNavigate: () => void;
}) {
  return (
    <Card className={cardClass}>
      <CardHeader className={cardHeaderClass}>
        <div className="min-w-0">
          <CardTitle className="text-lg font-semibold tracking-tight text-foreground">Dispositivos de la familia</CardTitle>
          <CardDescription className="mt-1 text-base text-muted-foreground">Selecciona uno para actualizar el panel</CardDescription>
        </div>
        <CardAction>
          <Button variant="ghost" size="icon" aria-label="Ver todos los dispositivos" onClick={onNavigate} className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><ArrowRight size={17} /></Button>
        </CardAction>
      </CardHeader>
      <CardContent className={cn(cardContentClass, 'flex flex-col')}>
        {devices.slice(0, 3).map((device) => (
          <FamilyDeviceButton
            key={device.id}
            device={device}
            active={device.id === selectedId}
            onSelect={() => onSelect(device.id)}
          />
        ))}
        {!devices.length && <p className="py-3 text-base text-muted-foreground">No hay dispositivos vinculados.</p>}
        <div className="flex items-center gap-2 pt-3 text-sm text-muted-foreground">
          <MapPin size={15} className="text-chart-2" />
          <span>Ubicación {locationSharing ? 'compartida' : 'privada'}</span>
          <MockDataBadge compact className="ml-1" />
          <span className="ml-auto text-primary">{locationSharing ? 'Activa' : 'Configurable'}</span>
        </div>
      </CardContent>
    </Card>
  );
}

function RoutinesPanel({ selectedDevice, settings, onNavigate }: { selectedDevice?: DeviceData; settings: DeviceSettings; onNavigate: () => void }) {
  const description = selectedDevice
    ? `Horarios de ${selectedDevice.name || selectedDevice.model || 'este dispositivo'} · solo en el panel`
    : 'Selecciona un dispositivo';

  return (
    <Card className={cardClass}>
      <CardHeader className={cardHeaderClass}>
        <div className="min-w-0">
          <div className="flex items-center gap-2"><CardTitle className="text-lg font-semibold tracking-tight text-foreground">Rutinas de hoy</CardTitle><MockDataBadge compact /></div>
          <CardDescription className="mt-1 text-base text-muted-foreground">{description}</CardDescription>
        </div>
        <Button variant="link" onClick={onNavigate} className="h-auto gap-1.5 p-0 text-base text-primary hover:underline">Ver rutinas <ArrowRight size={14} /></Button>
      </CardHeader>
      <CardContent className={cn(cardContentClass, 'flex flex-col')}>
        <div className="grid min-h-12.5 grid-cols-[42px_9px_1fr_auto] items-center gap-2.5 border-b border-border">
          <span className="text-base tabular-nums text-muted-foreground">07:00</span>
          <span className={cn('h-2 w-2 rounded-[3px]', settings.homeworkMode ? 'bg-primary' : 'bg-muted-foreground')} />
          <span className="flex flex-col gap-1"><strong className="text-base font-semibold">Antes de clases</strong><span className="text-sm text-muted-foreground">Apps educativas disponibles</span></span>
          <span className={cn('rounded-[5px] px-1.5 py-1 text-sm', settings.homeworkMode ? 'bg-[color-mix(in_srgb,var(--primary)_17%,var(--background))] text-[color:var(--primary-ink)]' : 'bg-muted text-muted-foreground')}>{settings.homeworkMode ? 'Activo' : 'Pausado'}</span>
        </div>
        <div className="grid min-h-12.5 grid-cols-[42px_9px_1fr_auto] items-center gap-2.5">
          <span className="text-base tabular-nums text-muted-foreground">21:00</span>
          <span className={cn('h-2 w-2 rounded-[3px]', settings.bedtimeMode ? 'bg-chart-3' : 'bg-muted-foreground')} />
          <span className="flex flex-col gap-1"><strong className="text-base font-semibold">Hora de desconectar</strong><span className="text-sm text-muted-foreground">Descanso hasta las 07:00</span></span>
          <span className={cn('rounded-[5px] px-1.5 py-1 text-sm', settings.bedtimeMode ? 'bg-[color-mix(in_srgb,var(--primary)_17%,var(--background))] text-[color:var(--primary-ink)]' : 'bg-muted text-muted-foreground')}>{settings.bedtimeMode ? 'Programado' : 'Pausado'}</span>
        </div>
      </CardContent>
    </Card>
  );
}

function OverviewStoragePanel({ selectedDevice, storage, onNavigate }: { selectedDevice?: DeviceData; storage: StorageStats | null; onNavigate: () => void }) {
  const ready = !!selectedDevice && !!storage?.available;
  const rows = [
    { label: 'Fotos', value: storage?.media_available ? storage.images_bytes : null, icon: ImageIcon },
    { label: 'Vídeos', value: storage?.media_available ? storage.videos_bytes : null, icon: Video },
    { label: 'Audio', value: storage?.media_available ? storage.audio_bytes : null, icon: Music2 },
  ];
  return (
    <Card className={cardClass}>
      <CardHeader className={cardHeaderClass}>
        <div className="min-w-0">
          <CardTitle className="text-lg font-semibold tracking-tight text-foreground">Almacenamiento</CardTitle>
          <CardDescription className="mt-1 text-base text-muted-foreground">Datos reales de StatFs y MediaStore</CardDescription>
        </div>
        <CardAction>
          <Button variant="ghost" size="icon" aria-label="Ver archivos" onClick={onNavigate} className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><ArrowRight size={17} /></Button>
        </CardAction>
      </CardHeader>
      <CardContent className={cardContentClass}>
        {ready ? (
          <>
            <div className="my-1 flex items-baseline justify-between">
              <strong className="text-2xl font-semibold tracking-tight">{formatBytes(storage!.used || 0)}</strong>
              <span className="text-sm text-muted-foreground">de {formatBytes(storage!.total || 0)} utilizados</span>
            </div>
            <Progress className="[&_[data-slot=progress-track]]:h-full" value={Math.max(0, Math.min(100, storage!.percent || 0))} />
            <div className="mt-[14px] flex flex-col gap-2">
              {rows.map(({ label, value, icon: Icon }) => (
                <span key={label} className="flex items-center gap-[7px] text-sm text-muted-foreground">
                  <Icon size={13} /> {label}
                  <b className="ml-auto text-sm font-medium text-foreground">{value == null ? '—' : formatBytes(value)}</b>
                </span>
              ))}
            </div>
          </>
        ) : (
          <Empty className="min-h-[150px] gap-2 !rounded-none !border-0 !p-0 text-base text-muted-foreground">
            <EmptyHeader className="max-w-none gap-2">
              <EmptyMedia className="mb-0"><HardDrive size={19} /></EmptyMedia>
              <EmptyDescription className="text-base">{selectedDevice ? 'La APK no ha devuelto estadísticas reales de almacenamiento.' : 'Selecciona un dispositivo para consultar su almacenamiento.'}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </CardContent>
    </Card>
  );
}

export function OverviewSection() {
  const navigate = useNavigate();
  const devices = useDeviceStore((state) => state.devices);
  const selectedId = useDeviceStore((state) => state.selectedId);
  const selectDevice = useDeviceStore((state) => state.selectDevice);
  const selectedDevice = useSelectedDevice();
  const settings = useDeviceSettings(selectedDevice?.id);
  const { openPairing } = useDashboardUI();
  const details = sectionDetails.overview;
  const facts = useDeviceFacts(selectedDevice?.id, selectedDevice?.online);
  const chart = (facts.usage?.daily || []).map((day) => ({
    day: new Date(`${day.date}T12:00:00`).toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', ''),
    minutes: day.minutes,
  }));

  return (
    <>
      <PageHeader eyebrow={details.eyebrow} title="Resumen general" description={details.description} action={<Button className={primaryButtonClass} onClick={openPairing}><Smartphone size={16} /> Vincular dispositivo</Button>} />

      <Separator />

      <OverviewStats selectedDevice={selectedDevice} settings={settings} devices={devices} storage={facts.storage} todayMinutes={facts.usage?.today_minutes} />

      <div className="grid grid-cols-[minmax(0,1.43fr)_minmax(310px,0.9fr)] gap-3 max-[820px]:grid-cols-1">
        <WeeklyUsagePanel selectedDevice={selectedDevice} usage={facts.usage} chart={chart} canOpenSettings={facts.canSend} onOpenSettings={() => void facts.openUsageSettings()} />
        <FamilyDevicesPanel
          devices={devices}
          selectedId={selectedId}
          locationSharing={settings.locationSharing}
          onSelect={selectDevice}
          onNavigate={() => navigate(sectionDetails.devices.path)}
        />
      </div>

      <div className="grid grid-cols-[minmax(0,1.14fr)_minmax(300px,0.86fr)] gap-3 max-[820px]:grid-cols-1">
        <RoutinesPanel selectedDevice={selectedDevice} settings={settings} onNavigate={() => navigate(sectionDetails.time.path)} />
        <OverviewStoragePanel selectedDevice={selectedDevice} storage={facts.storage} onNavigate={() => navigate(sectionDetails.storage.path)} />
      </div>

      <Item className="w-full gap-[7px] rounded-none border-0 bg-transparent p-0" size="xs">
        <ItemContent className="flex-row items-center gap-[7px]">
          <ShieldCheck size={14} className="shrink-0 text-[color:var(--primary)]" />
          <ItemDescription className="line-clamp-none text-sm leading-relaxed text-muted-foreground">El acceso a ubicación y archivos requiere autorización explícita desde cada teléfono.</ItemDescription>
        </ItemContent>
      </Item>
    </>
  );
}
