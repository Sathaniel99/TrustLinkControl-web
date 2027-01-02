import type { ReactNode } from 'react';
import { ArrowRight, BatteryMedium, FileText, HardDrive, Image as ImageIcon, Info, MapPin, Music2, Package, RefreshCw, ShieldCheck, Smartphone, Video, type LucideIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { formatBytes } from '@/services/device/commands';
import { formatMinutes, formatRelativeTime } from '@/lib/format';
import { useDeviceFacts, type UsageStats } from '@/hooks/useDeviceFacts';
import { useStorageAnalytics, type StorageAnalyticsState } from '@/hooks/useStorageAnalytics';
import { hasStorageBreakdown, type StorageBreakdown, type StorageBreakdownCategory, type StorageStatsResponse } from '@/types/device/storage';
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
  storage: StorageStatsResponse | null;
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
          <CardTitle className="text-lg font-semibold tracking-tight text-foreground">Uso de ( {name} )</CardTitle>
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
      className={cn(
        'group relative flex h-auto w-full cursor-pointer items-center gap-3 whitespace-normal rounded-lg border border-transparent p-3 text-left font-normal transition-all duration-150',
        'hover:border-border hover:bg-muted/50',
        active &&
        'border-primary/20 bg-[color-mix(in_srgb,var(--primary)_8%,transparent)] hover:bg-[color-mix(in_srgb,var(--primary)_12%,transparent)]'
      )}
    >
      {/* Icono con contenedor */}
      <span
        className={cn(
          'grid h-10 w-10 shrink-0 place-items-center rounded-lg transition-colors',
          active
            ? 'bg-[color-mix(in_srgb,var(--primary)_15%,transparent)] text-[color:var(--primary)]'
            : 'bg-muted text-muted-foreground group-hover:bg-muted/80 group-hover:text-foreground'
        )}
      >
        <Smartphone size={20} />
      </span>

      {/* Nombre + estado */}
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex items-center gap-2">
          <strong className="truncate text-sm font-semibold text-foreground">
            {device.name || device.model || 'Dispositivo'}
          </strong>
          {active && (
            <span className="inline-flex shrink-0 items-center rounded-full bg-[color-mix(in_srgb,var(--primary)_15%,transparent)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[color:var(--primary)]">
              Activo
            </span>
          )}
        </span>

        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="relative flex h-2 w-2">
            {device.online && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
            )}
            <span
              className={cn(
                'relative inline-flex h-2 w-2 rounded-full',
                device.online ? 'bg-primary' : 'bg-muted-foreground/60'
              )}
            />
          </span>
          <span className={cn(device.online && 'text-foreground/80')}>
            {device.online ? 'En línea' : 'Desconectado'}
          </span>
          <span className="text-muted-foreground/40">·</span>
          <span>{formatRelativeTime(device.last_seen_at)}</span>
        </span>
      </span>

      {/* Batería como chip semántico */}
      <span
        className={cn(
          'flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-medium tabular-nums transition-colors',
          device.battery_level == null
            ? 'bg-muted text-muted-foreground'
            : device.charging
              ? 'bg-[color-mix(in_srgb,var(--primary)_12%,transparent)] text-[color:var(--primary)]'
              : device.battery_level <= 20
                ? 'bg-destructive/10 text-destructive'
                : 'bg-muted text-muted-foreground'
        )}
      >
        <BatteryMedium size={14} />
        {device.battery_level != null
          ? `${device.battery_level}%${device.charging ? ' ⚡' : ''}`
          : '—'}
      </span>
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
    <Card className={`gap-0 ${cardClass}`}>
      <CardHeader className={`border-b border-border ${cardHeaderClass}`}>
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

type StorageRow = { label: string; value: string; icon: LucideIcon; count?: number };

function storageBytesLabel(value: number | undefined): string {
  return typeof value === 'number' && Number.isFinite(value) ? formatBytes(value) : '—';
}

function breakdownStorageRows(stats: StorageStatsResponse, breakdown: StorageBreakdown): StorageRow[] {
  const mediaValue = (item: StorageBreakdownCategory | undefined, allowPartial: boolean) => {
    if (item?.available === true) return storageBytesLabel(item.bytes);
    if (stats.query_available === false) return '—';
    if (allowPartial && stats.partial_media_access === true) return 'Acceso parcial';
    return 'Sin permiso';
  };
  const row = (label: string, icon: LucideIcon, item: StorageBreakdownCategory | undefined, value: string): StorageRow => ({
    label,
    icon,
    value,
    count: item?.available === true && typeof item.count === 'number' ? item.count : undefined,
  });
  return [
    row('Imágenes', ImageIcon, breakdown.images, mediaValue(breakdown.images, true)),
    row('Vídeos', Video, breakdown.videos, mediaValue(breakdown.videos, true)),
    row('Audio', Music2, breakdown.audio, mediaValue(breakdown.audio, false)),
    row('Documentos', FileText, breakdown.documents, breakdown.documents?.available === true ? storageBytesLabel(breakdown.documents.bytes) : '—'),
    row('APKs', Package, breakdown.apks, breakdown.apks?.available === true ? storageBytesLabel(breakdown.apks.bytes) : '—'),
    // `breakdown.other` no trae `count`: no se inventa ninguno en la UI.
    row('Otros', HardDrive, undefined, breakdown.other?.available === true ? storageBytesLabel(breakdown.other.bytes) : '—'),
  ];
}

function legacyStorageRows(stats: StorageStatsResponse): { rows: StorageRow[]; hasZero: boolean } {
  const media = stats.media_available === true;
  const otherBytes = typeof stats.other_bytes === 'number' && stats.other_bytes >= 0 ? stats.other_bytes : null;
  const rows: StorageRow[] = [
    { label: 'Fotos', icon: ImageIcon, value: media ? storageBytesLabel(stats.images_bytes) : 'Sin permiso' },
    { label: 'Vídeos', icon: Video, value: media ? storageBytesLabel(stats.videos_bytes) : 'Sin permiso' },
    { label: 'Audio', icon: Music2, value: media ? storageBytesLabel(stats.audio_bytes) : 'Sin permiso' },
    { label: 'Otros', icon: HardDrive, value: otherBytes != null ? formatBytes(otherBytes) : '—' },
  ];
  return { rows, hasZero: rows.some((row) => row.value === '0 B') };
}

function storageNotices(
  stats: StorageStatsResponse,
  options: { legacy?: boolean; legacyZero?: boolean; error?: string | null; canSend?: boolean; skip?: string } = {}
): string[] {
  const notices: string[] = [];
  if (stats.warning) notices.push(stats.warning);
  if (stats.error) notices.push(stats.error);
  if (options.legacy) {
    notices.push('Actualiza la APK en el teléfono para ver documentos y APKs');
    if (options.legacyZero) notices.push('En una APK antigua, un valor 0 B puede deberse a falta de permiso.');
  }
  if (stats.coverage === 'partial') {
    notices.push('Cobertura parcial: algunos archivos pueden no estar indexados por MediaStore y quedan en «Otros».');
  }
  if (stats.partial_media_access === true) {
    notices.push('Acceso parcial a fotos y vídeos: faltan permisos en la APK.');
  }
  if (options.error) notices.push(`No se pudo actualizar: ${options.error}`);
  if (options.canSend === false) notices.push('El dispositivo está desconectado; se muestran los últimos datos recibidos.');
  return notices.filter((notice) => notice !== options.skip);
}

function StorageNotices({ notices }: { notices: string[] }) {
  if (!notices.length) return null;
  return (
    <div className="mt-2 flex flex-col gap-1.5">
      {notices.map((notice, index) => (
        <p key={`${index}-${notice}`} className="rounded-md bg-muted px-2.5 py-1.5 text-xs leading-relaxed text-muted-foreground">{notice}</p>
      ))}
    </div>
  );
}

export function OverviewStoragePanel({ selectedDevice, analytics, onNavigate }: { selectedDevice?: DeviceData; analytics: StorageAnalyticsState; onNavigate: () => void }) {
  const { stats, loading, refreshing, error, canSend, refresh } = analytics;
  let content: ReactNode;

  if (!selectedDevice) {
    content = (
      <Empty className="min-h-[150px] gap-2 !rounded-none !border-0 !p-0 text-base text-muted-foreground">
        <EmptyHeader className="max-w-none gap-2">
          <EmptyMedia className="mb-0"><HardDrive size={19} /></EmptyMedia>
          <EmptyDescription className="text-base">Selecciona un dispositivo para consultar su almacenamiento.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  } else if (!stats && !canSend) {
    content = (
      <Empty className="min-h-[150px] gap-2 !rounded-none !border-0 !p-0 text-base text-muted-foreground">
        <EmptyHeader className="max-w-none gap-2">
          <EmptyMedia className="mb-0"><HardDrive size={19} /></EmptyMedia>
          <EmptyDescription className="text-base">
            {selectedDevice.online ? 'Sin conexión en tiempo real para consultar el almacenamiento.' : 'El dispositivo está desconectado.'}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  } else if (!stats && loading) {
    content = <p className="py-8 text-center text-sm text-muted-foreground">Consultando almacenamiento…</p>;
  } else if (!stats && error) {
    content = (
      <Empty className="min-h-[150px] gap-2 !rounded-none !border-0 !p-0 text-base text-muted-foreground">
        <EmptyHeader className="max-w-none gap-2">
          <EmptyMedia className="mb-0"><HardDrive size={19} /></EmptyMedia>
          <EmptyDescription className="text-base">{error}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  } else if (!stats) {
    content = <p className="py-8 text-center text-sm text-muted-foreground">Sin datos de almacenamiento.</p>;
  } else if (stats.available !== true) {
    const primary = stats.error || stats.warning || 'La APK no pudo leer el almacenamiento.';
    const notices = storageNotices(stats, { error, canSend, skip: primary });
    content = (
      <>
        <Empty className="min-h-[150px] gap-2 !rounded-none !border-0 !p-0 text-base text-muted-foreground">
          <EmptyHeader className="max-w-none gap-2">
            <EmptyMedia className="mb-0"><HardDrive size={19} /></EmptyMedia>
            <EmptyDescription className="text-base">{primary}</EmptyDescription>
          </EmptyHeader>
        </Empty>
        <StorageNotices notices={notices} />
      </>
    );
  } else {
    const breakdown = hasStorageBreakdown(stats) ? stats.breakdown : null;
    const legacy = breakdown ? null : legacyStorageRows(stats);
    const rows = breakdown ? breakdownStorageRows(stats, breakdown) : legacy?.rows ?? [];
    const notices = storageNotices(stats, {
      legacy: !breakdown,
      legacyZero: legacy?.hasZero === true,
      error,
      canSend,
    });
    const indicators: string[] = [];
    if (stats.from_cache === true) indicators.push('En caché');
    if (stats.stale === true) indicators.push('Desactualizado');
    if (stats.refreshing === true || refreshing) indicators.push('Actualizando…');
    const computedLabel = typeof stats.computed_at === 'number' && stats.computed_at > 0
      ? `Calculado ${formatRelativeTime(new Date(stats.computed_at).toISOString()).toLowerCase()}`
      : null;
    const percent = typeof stats.percent === 'number' && Number.isFinite(stats.percent)
      ? Math.max(0, Math.min(100, stats.percent))
      : 0;
    const freeLabel = typeof stats.free === 'number' && Number.isFinite(stats.free) ? formatBytes(stats.free) : null;

    content = (
      <>
        <div className="my-1 flex items-baseline justify-between gap-2">
          <strong className="text-2xl font-semibold tracking-tight">{storageBytesLabel(stats.used)}</strong>
          <span className="text-right text-sm text-muted-foreground">de {storageBytesLabel(stats.total)} utilizados</span>
        </div>
        <Progress className="[&_[data-slot=progress-track]]:h-full" value={percent} />
        {(freeLabel != null || indicators.length > 0 || computedLabel != null) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            {freeLabel != null && <span>Libre: {freeLabel}</span>}
            {indicators.map((indicator) => (
              <span key={indicator} className="rounded-full bg-muted px-2 py-0.5 font-medium text-muted-foreground">{indicator}</span>
            ))}
            {computedLabel != null && <span>{computedLabel}</span>}
          </div>
        )}
        <div className="mt-[14px] flex flex-col gap-2">
          {rows.map(({ label, value, icon: Icon, count }) => (
            <span key={label} className="flex items-center gap-[7px] text-sm text-muted-foreground">
              <Icon size={13} /> {label}
              <b className="ml-auto text-sm font-medium text-foreground">
                {value}
                {count != null && <span className="ml-1 font-normal text-muted-foreground">· {count.toLocaleString('es-ES')}</span>}
              </b>
            </span>
          ))}
        </div>
        <StorageNotices notices={notices} />
      </>
    );
  }

  return (
    <Card className={cardClass}>
      <CardHeader className={cardHeaderClass}>
        <div className="min-w-0">
          <CardTitle className="text-lg font-semibold tracking-tight text-foreground">Almacenamiento</CardTitle>
          <CardDescription className="mt-1 text-base text-muted-foreground">Datos reales de StatFs y MediaStore</CardDescription>
        </div>
        <CardAction className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Actualizar almacenamiento"
            title="Actualizar"
            disabled={!selectedDevice || !canSend || refreshing}
            onClick={refresh}
            className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <RefreshCw size={16} className={cn(refreshing && 'animate-spin')} />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Ver archivos" onClick={onNavigate} className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><ArrowRight size={17} /></Button>
        </CardAction>
      </CardHeader>
      <CardContent className={cardContentClass}>{content}</CardContent>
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
  const storageAnalytics = useStorageAnalytics(selectedDevice?.id, selectedDevice?.online);
  const chart = (facts.usage?.daily || []).map((day) => ({
    day: new Date(`${day.date}T12:00:00`).toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', ''),
    minutes: day.minutes,
  }));

  return (
    <>
      <PageHeader eyebrow={details.eyebrow} title="Resumen general" description={details.description} action={<Button className={primaryButtonClass} onClick={openPairing}><Smartphone size={16} /> Vincular dispositivo</Button>} />

      <Separator />

      <OverviewStats selectedDevice={selectedDevice} settings={settings} devices={devices} storage={storageAnalytics.stats} todayMinutes={facts.usage?.today_minutes} />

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
        <OverviewStoragePanel selectedDevice={selectedDevice} analytics={storageAnalytics} onNavigate={() => navigate(sectionDetails.storage.path)} />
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
