import { ArrowRight, BatteryMedium, Check, Clock3, HardDrive, Image as ImageIcon, Info, MapPin, Music2, ShieldCheck, Smartphone, Video } from 'lucide-react';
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
import { toneStyles } from '@/components/dashboard/dashboard-tokens';
import type { Tone } from '@/components/dashboard/dashboard-tokens';
import { useDashboardUI } from '@/pages/dashboard/layout/DashboardLayout';
import { IconTile, PageHeader } from '@/components/dashboard/ui';
import { Separator } from '@/components/ui/separator';

type WeeklyChart = { day: string; minutes: number }[];
type Stat = { label: string; value: string; note: string; icon: typeof Clock3; tone: Tone };

// Clases de los antiguos Panel/PanelBody, aplicadas directamente a Card.
const cardClass = 'min-w-0 rounded-[11px] border border-border bg-card !shadow-none';
const cardHeaderClass = 'flex min-h-[59px] flex-row items-center justify-between space-y-0 gap-[14px] px-[17px] pb-[5px] pt-[15px]';
const cardContentClass = 'px-[17px] pb-[17px] pt-3';
const primaryButtonClass = 'h-[37px] gap-2 rounded-lg px-[13px] text-base font-semibold shadow-none hover:bg-primary hover:brightness-110';
const secondaryButtonClass = 'h-auto min-h-[33px] gap-2 rounded-lg border-border bg-card px-[13px] font-medium text-foreground shadow-none';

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
      note: selectedDevice && todayMinutes == null ? 'Esperando datos reales' : `Límite ${formatMinutes(settings.dailyLimitMinutes)}`,
      icon: Clock3,
      tone: 'mint',
    },
    {
      label: 'Dispositivos conectados',
      value: `${online} de ${devices.length || 0}`,
      note: devices.length ? 'Estado en tiempo real' : 'Sin dispositivos',
      icon: Smartphone,
      tone: 'blue',
    },
    { label: 'Reglas activas', value: String(activeRules), note: 'Filtros y rutinas', icon: ShieldCheck, tone: 'violet' },
    {
      label: 'Almacenamiento usado',
      value: storage?.available && storage.percent != null ? `${storage.percent}%` : '-',
      note: storage?.available && storage.used != null && storage.total != null
        ? `${formatBytes(storage.used)} de ${formatBytes(storage.total)}`
        : 'Sin datos reales',
      icon: HardDrive,
      tone: 'amber',
    },
  ];

  return (
    <section aria-label="Resumen de hoy" className="grid grid-cols-4 gap-[13px] max-[1120px]:grid-cols-2 max-[560px]:gap-[9px]">
      {stats.map(({ label, value, note, icon: Icon, tone }) => (
        <Card key={label} className={cn(cardClass, 'gap-0 py-0')}>
          <CardContent className="p-4 pb-[14px] max-[560px]:p-3">
            <IconTile tone={tone} className="mb-3 h-[31px] w-[31px] rounded-lg"><Icon size={17} strokeWidth={1.8} /></IconTile>
            <p className="overflow-hidden text-ellipsis whitespace-nowrap text-base text-muted-foreground">{label}</p>
            <strong className="mt-[5px] block text-2xl font-semibold tracking-tight text-foreground">{value}</strong>
            <span className="mt-2 flex items-center gap-1 text-sm text-muted-foreground"><Check size={13} className="text-[color:var(--primary)]" /> {note}</span>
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
            <div className="mb-1 flex flex-wrap items-baseline gap-[10px]">
              <strong className="text-2xl font-semibold tracking-tight">{formatMinutes(chart.reduce((sum, day) => sum + day.minutes, 0))}</strong>
              <span className="text-sm text-muted-foreground">semana actual · UsageStatsManager</span>
            </div>
            <div className="mt-2 flex h-[190px] items-end gap-[10px] px-2 pt-3" aria-label="Gráfico semanal de uso real">
              {chart.map((day) => (
                <div key={day.day} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                  <div className="w-full max-w-[30px] rounded-t-[5px] bg-[color:var(--primary)]" style={{ height: `${(day.minutes / maxMinutes) * 120}px` }} title={formatMinutes(day.minutes)} />
                  <span className="text-base text-muted-foreground">{day.day}</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 text-center">
            <Empty className="min-h-[150px] gap-2 !rounded-none !border-0 !p-0 text-base text-muted-foreground">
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
  index,
  active,
  onSelect,
}: {
  device: DeviceData;
  index: number;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn('flex w-full cursor-pointer items-center gap-[10px] rounded-lg border-b border-border py-[10px] text-left last:border-b-0 hover:bg-muted/40', active && 'bg-[color-mix(in_srgb,var(--primary)_10%,transparent)]')}
    >
      <span className={cn('grid h-[38px] w-[38px] shrink-0 place-items-center rounded-[10px] border border-transparent', index % 2 ? cn(toneStyles.blue, 'border-[color-mix(in_srgb,var(--chart-2)_20%,transparent)]') : cn(toneStyles.mint, 'border-[color-mix(in_srgb,var(--primary)_20%,transparent)]'))}>
        <Smartphone size={20} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-[5px]">
        <strong className="truncate text-base font-semibold">{device.name || device.model || 'Dispositivo'}</strong>
        <span className="flex items-center gap-[5px] text-sm text-muted-foreground">
          <i className={cn('h-[6px] w-[6px] rounded-full', device.online ? 'bg-[color:var(--primary)]' : 'bg-muted-foreground')} />
          {device.online ? 'En línea' : 'Desconectado'} · {formatRelativeTime(device.last_seen_at)}
        </span>
      </span>
      <span className="flex items-center gap-1 text-base text-muted-foreground"><BatteryMedium size={15} /> {device.battery_level != null ? `${device.battery_level}%${device.charging ? ' (cargando)' : ''}` : '-'}</span>
      {active && <span className="text-sm font-semibold text-[color:var(--primary)]">Activo</span>}
    </button>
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
        {devices.slice(0, 3).map((device, index) => (
          <FamilyDeviceButton
            key={device.id}
            device={device}
            index={index}
            active={device.id === selectedId}
            onSelect={() => onSelect(device.id)}
          />
        ))}
        {!devices.length && <p className="py-3 text-base text-muted-foreground">No hay dispositivos vinculados.</p>}
        <div className="flex items-center gap-[7px] pt-[13px] text-sm text-muted-foreground">
          <MapPin size={15} className="text-[color:var(--chart-2)]" />
          <span>Ubicación {locationSharing ? 'compartida' : 'privada'}</span>
          <span className="ml-auto text-[color:var(--primary)]">{locationSharing ? 'Activa' : 'Configurable'}</span>
        </div>
      </CardContent>
    </Card>
  );
}

function RoutinesPanel({ selectedDevice, settings, onNavigate }: { selectedDevice?: DeviceData; settings: DeviceSettings; onNavigate: () => void }) {
  const description = selectedDevice
    ? `Horarios de ${selectedDevice.name || selectedDevice.model || 'este dispositivo'}`
    : 'Selecciona un dispositivo';

  return (
    <Card className={cardClass}>
      <CardHeader className={cardHeaderClass}>
        <div className="min-w-0"><CardTitle className="text-lg font-semibold tracking-tight text-foreground">Rutinas de hoy</CardTitle><CardDescription className="mt-1 text-base text-muted-foreground">{description}</CardDescription></div>
        <Button variant="link" onClick={onNavigate} className="h-auto gap-[6px] p-0 text-base text-[color:var(--primary)] hover:underline">Ver rutinas <ArrowRight size={14} /></Button>
      </CardHeader>
      <CardContent className={cn(cardContentClass, 'flex flex-col')}>
        <div className="grid min-h-[50px] grid-cols-[42px_9px_1fr_auto] items-center gap-[10px] border-b border-border">
          <span className="text-base tabular-nums text-muted-foreground">07:00</span>
          <span className={cn('h-2 w-2 rounded-[3px]', settings.homeworkMode ? 'bg-[color:var(--primary)]' : 'bg-muted-foreground')} />
          <span className="flex flex-col gap-1"><strong className="text-base font-semibold">Antes de clases</strong><span className="text-sm text-muted-foreground">Apps educativas disponibles</span></span>
          <span className={cn('rounded-[5px] px-[6px] py-1 text-sm', settings.homeworkMode ? 'bg-[color-mix(in_srgb,var(--primary)_17%,var(--background))] text-[color:var(--primary)]' : 'bg-muted text-muted-foreground')}>{settings.homeworkMode ? 'Activo' : 'Pausado'}</span>
        </div>
        <div className="grid min-h-[50px] grid-cols-[42px_9px_1fr_auto] items-center gap-[10px]">
          <span className="text-base tabular-nums text-muted-foreground">21:00</span>
          <span className={cn('h-2 w-2 rounded-[3px]', settings.bedtimeMode ? 'bg-[color:var(--chart-3)]' : 'bg-muted-foreground')} />
          <span className="flex flex-col gap-1"><strong className="text-base font-semibold">Hora de desconectar</strong><span className="text-sm text-muted-foreground">Descanso hasta las 07:00</span></span>
          <span className={cn('rounded-[5px] px-[6px] py-1 text-sm', settings.bedtimeMode ? 'bg-[color-mix(in_srgb,var(--primary)_17%,var(--background))] text-[color:var(--primary)]' : 'bg-muted text-muted-foreground')}>{settings.bedtimeMode ? 'Programado' : 'Pausado'}</span>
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

      <div className="grid grid-cols-[minmax(0,1.43fr)_minmax(310px,0.9fr)] gap-[14px] max-[820px]:grid-cols-1">
        <WeeklyUsagePanel selectedDevice={selectedDevice} usage={facts.usage} chart={chart} canOpenSettings={facts.canSend} onOpenSettings={() => void facts.openUsageSettings()} />
        <FamilyDevicesPanel
          devices={devices}
          selectedId={selectedId}
          locationSharing={settings.locationSharing}
          onSelect={selectDevice}
          onNavigate={() => navigate(sectionDetails.devices.path)}
        />
      </div>

      <div className="grid grid-cols-[minmax(0,1.14fr)_minmax(300px,0.86fr)] gap-[14px] max-[820px]:grid-cols-1">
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
