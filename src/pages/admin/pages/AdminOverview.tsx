import type { ReactNode } from 'react';
import { Download, HardDrive } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AdminError, AdminLoading, AdminPanel } from '@/pages/admin/components/AdminUI';
import { useAdminResource } from '@/hooks/useAdminResource';
import { formatBytes, formatDate, formatDuration } from '@/lib/format';
import type { AdminOverview as Overview } from '@/types/admin';
import { API_ENDPOINTS } from '@/lib/endpoints';
import { isAdminOverview } from '@/pages/admin/lib/adminResponse';

const secondaryButtonClass = 'min-h-9 rounded-lg border-border bg-card px-3 text-sm font-medium text-foreground shadow-none hover:bg-muted';

function StatCard({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-border bg-card p-4">
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <strong className="mt-2 block text-2xl font-semibold tabular-nums tracking-tight text-foreground">{value}</strong>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{note}</p>
    </div>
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
        <StatCard label="Usuarios" value={String(c.users)} note={`${c.admins} administrador(es)`} />
        <StatCard label="Planes" value={`${c.pro} Pro`} note={`${c.estandar} estándar`} />
        <StatCard label="Dispositivos en línea" value={String(c.online_devices)} note={`${c.devices} vinculados · ${c.revoked_devices} revocados`} />
        <StatCard label="Sesiones activas" value={String(c.active_sessions)} note={`${c.active_users} activos · ${c.blocked_users} bloqueados`} />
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
