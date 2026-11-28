import { ArrowRight, BatteryMedium, Clock3, HardDrive, Image as ImageIcon, Info, MapPin, Music2, ShieldCheck, Smartphone, Video } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { formatBytes } from '@/lib/device-commands';
import { formatMinutes, formatRelativeTime } from '@/lib/format';
import { useDeviceFacts, type StorageStats, type UsageStats } from '@/hooks/useDeviceFacts';
import type { Device as DeviceData } from '@/store/devices';
import { useDeviceStore, useSelectedDevice } from '@/store/devices';
import type { DeviceSettings } from '@/store/family';
import { useDeviceSettings } from '@/store/family';
import { DeviceSelector } from './DeviceSelector';
import { sectionDetails } from './dashboard-types';
import { toneStyles } from './dashboard-tokens';
import type { Tone } from './dashboard-tokens';
import { useDashboardUI } from './DashboardLayout';
import { EmptyState, MoreLink, PageHeader, Panel, PanelActionHeader, PanelBody, PanelDescription, PanelHeader, PanelTitle, PrimaryButton, ProgressBar, SectionNote, SecondaryButton, StatCard } from './ui';
import { Separator } from '../ui/separator';

type WeeklyChart = { day: string; minutes: number }[];
type Stat = { label: string; value: string; note: string; icon: typeof Clock3; tone: Tone };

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
      {stats.map((stat) => <StatCard key={stat.label} {...stat} />)}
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
    <Panel>
      <PanelHeader>
        <div className="min-w-0">
          <PanelTitle>Uso de {name}</PanelTitle>
          <PanelDescription>Tiempo de pantalla real de los últimos 7 días</PanelDescription>
        </div>
        <DeviceSelector compact />
      </PanelHeader>
      <PanelBody>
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
            <EmptyState><Info size={19} /><p>{usage?.permission === false ? 'La APK no tiene permiso de acceso al uso.' : 'Todavía no hay datos de uso del dispositivo.'}</p></EmptyState>
            {usage?.permission === false && canOpenSettings && (
              <SecondaryButton onClick={onOpenSettings}>Abrir permiso en el teléfono</SecondaryButton>
            )}
          </div>
        )}
      </PanelBody>
    </Panel>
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
    <Panel>
      <PanelActionHeader
        title="Dispositivos de la familia"
        description="Selecciona uno para actualizar el panel"
        action={<button type="button" aria-label="Ver todos los dispositivos" onClick={onNavigate} className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><ArrowRight size={17} /></button>}
      />
      <PanelBody className="flex flex-col">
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
      </PanelBody>
    </Panel>
  );
}

function RoutinesPanel({ selectedDevice, settings, onNavigate }: { selectedDevice?: DeviceData; settings: DeviceSettings; onNavigate: () => void }) {
  const description = selectedDevice
    ? `Horarios de ${selectedDevice.name || selectedDevice.model || 'este dispositivo'}`
    : 'Selecciona un dispositivo';

  return (
    <Panel>
      <PanelHeader>
        <div className="min-w-0"><PanelTitle>Rutinas de hoy</PanelTitle><PanelDescription>{description}</PanelDescription></div>
        <MoreLink onClick={onNavigate}>Ver rutinas</MoreLink>
      </PanelHeader>
      <PanelBody className="flex flex-col">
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
      </PanelBody>
    </Panel>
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
    <Panel>
      <PanelActionHeader title="Almacenamiento" description="Datos reales de StatFs y MediaStore" action={<button type="button" aria-label="Ver archivos" onClick={onNavigate} className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><ArrowRight size={17} /></button>} />
      <PanelBody>
        {ready ? (
          <>
            <div className="my-1 flex items-baseline justify-between">
              <strong className="text-2xl font-semibold tracking-tight">{formatBytes(storage!.used || 0)}</strong>
              <span className="text-sm text-muted-foreground">de {formatBytes(storage!.total || 0)} utilizados</span>
            </div>
            <ProgressBar value={storage!.percent || 0} />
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
          <EmptyState><HardDrive size={19} /><p>{selectedDevice ? 'La APK no ha devuelto estadísticas reales de almacenamiento.' : 'Selecciona un dispositivo para consultar su almacenamiento.'}</p></EmptyState>
        )}
      </PanelBody>
    </Panel>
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
      <PageHeader eyebrow={details.eyebrow} title="Resumen general" description={details.description} action={<PrimaryButton onClick={openPairing}><Smartphone size={16} /> Vincular dispositivo</PrimaryButton>} />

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

      <SectionNote>El acceso a ubicación y archivos requiere autorización explícita desde cada teléfono.</SectionNote>
    </>
  );
}
