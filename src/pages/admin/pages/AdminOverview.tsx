import type { ElementType, ReactNode } from 'react';
import { Activity, Check, Download, HardDrive, MonitorSmartphone, ShieldCheck, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { adminCardGradientClass, panelCardClass } from '@/components/ui/panel-styles';
import { AdminError, AdminLoading, AdminPanel } from '@/pages/admin/components/AdminUI';
import { cn } from '@/lib/utils';
import { useAdminResource } from '@/hooks/useAdminResource';
import { formatBytes, formatDate, formatDuration } from '@/lib/format';
import type { AdminOverview as Overview } from '@/types/admin';
import { API_ENDPOINTS } from '@/lib/endpoints';
import { isAdminOverview } from '@/pages/admin/lib/adminResponse';

const secondaryButtonClass = 'min-h-9 rounded-lg border-border bg-card px-3 text-sm font-medium text-foreground shadow-none hover:bg-muted';

type Tone = 'mint' | 'blue' | 'violet' | 'amber';

/** Tono por categoría en el icono; el texto usa --primary-ink para cumplir AA sobre el fondo teñido. */
const toneStyles: Record<Tone, string> = {
  mint: 'bg-[color-mix(in_srgb,var(--primary)_14%,var(--background))] text-[color:var(--primary-ink)]',
  blue: 'bg-[color-mix(in_srgb,var(--chart-2)_14%,var(--background))] text-[color:var(--primary-ink)]',
  violet: 'bg-[color-mix(in_srgb,var(--chart-3)_14%,var(--background))] text-[color:var(--primary-ink)]',
  amber: 'bg-[color-mix(in_srgb,var(--chart-4)_14%,var(--background))] text-[color:var(--primary-ink)]',
};

function StatCard({ label, value, note, icon: Icon, tone }: { label: string; value: string; note: string; icon: ElementType; tone: Tone }) {
  return (
    <Card className={cn(panelCardClass, adminCardGradientClass, 'gap-0 p-4 max-[560px]:p-3')}>
      <span className={cn('mb-3 grid h-[31px] w-[31px] shrink-0 place-items-center rounded-lg', toneStyles[tone])}>
        <Icon size={17} strokeWidth={1.8} />
      </span>
      <p className="overflow-hidden text-ellipsis whitespace-nowrap text-sm font-medium text-muted-foreground">{label}</p>
      <strong className="mt-2 block text-2xl font-semibold tabular-nums tracking-tight text-foreground">{value}</strong>
      <span className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
        <Check size={13} className="shrink-0 text-[color:var(--primary-ink)]" /> {note}
      </span>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-2 last:border-b-0"><span className="text-muted-foreground">{label}</span><strong className="font-medium text-foreground">{value}</strong></div>;
}

export default function AdminOverview() {
  const { data, error, loading, reload } = useAdminResource<Overview>(API_ENDPOINTS.admin.overview, isAdminOverview);

  if (loading && !data) return <AdminLoading />;
  if (error && !data) return <AdminError message={error} />;
  if (!data) return null;

  const c = data.counts;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">Última comprobación: {formatDate(data.server_time)}</p>
        <Button variant="outline" className={secondaryButtonClass} onClick={reload}>Actualizar</Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Usuarios" value={String(c.users)} note={`${c.admins} administrador(es)`} icon={Users} tone="blue" />
        <StatCard label="Planes" value={`${c.pro} Pro`} note={`${c.estandar} estándar`} icon={ShieldCheck} tone="mint" />
        <StatCard label="Dispositivos en línea" value={String(c.online_devices)} note={`${c.devices} vinculados · ${c.revoked_devices} revocados`} icon={MonitorSmartphone} tone="violet" />
        <StatCard label="Sesiones activas" value={String(c.active_sessions)} note={`${c.active_users} activos · ${c.blocked_users} bloqueados`} icon={Activity} tone="amber" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <AdminPanel title="Estado del servidor" description="Tiempo en marcha y conexiones en tiempo real">
          <Row label="Estado" value={data.status === 'ok' ? 'Operativo' : data.status} />
          <Row label="Versión" value={data.version} />
          <Row label="Tiempo en marcha" value={formatDuration(data.uptime_sec)} />
          <Row label="Conexiones de dispositivos" value={data.realtime.devices} />
          <Row label="Paneles conectados" value={data.realtime.panels} />
          <Row label="URL pública" value={data.config.public_url} />
          <Row label="Límite de peticiones" value={`${data.config.rate_limit_max} / min`} />
        </AdminPanel>

        <AdminPanel
          title="APK del dispositivo"
          description="Archivo servido desde /api/download/apk"
          action={
            <Button
              variant="outline"
              size="sm"
              className={secondaryButtonClass}
              nativeButton={false}
              render={<a href={data.apk.url} download="androidaccessgame.apk" />}
            >
              <Download size={15} /> Descargar
            </Button>
          }
        >
          <Row label="Disponible" value={data.apk.available ? 'Sí' : 'No (copia la APK a public/Downloads)'} />
          <Row label="Tamaño" value={formatBytes(data.apk.size)} />
          <Row label="Última modificación" value={formatDate(data.apk.modified_at)} />
          <Row label="Ruta" value={data.apk.file} />
          <Row label="Heartbeat" value={`${data.config.heartbeat_interval} s`} />
          <Row label="Presencia" value={`${data.config.presence_timeout} s`} />
        </AdminPanel>
      </div>

      <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 p-3 text-sm text-muted-foreground">
        <HardDrive size={15} className="shrink-0" /> Los cambios de plan y bloqueo se guardan en PostgreSQL; el bloqueo surte efecto en la siguiente petición, aunque el token siga vigente.
      </div>
    </div>
  );
}
