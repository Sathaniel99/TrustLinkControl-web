import type { ReactNode } from 'react';
import { Activity, Download, HardDrive, MonitorSmartphone, ShieldCheck, Users } from 'lucide-react';
import { SecondaryButton, StatCard } from '@/components/dashboard/ui';
import { AdminError, AdminLoading, AdminPanel } from '@/components/admin/AdminUI';
import { useAdminResource } from '@/hooks/useAdminResource';
import { formatBytes, formatDate, formatDuration, type AdminOverview as Overview } from '@/lib/admin';

function Row({ label, value }: { label: string; value: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-2 last:border-b-0"><span className="text-muted-foreground">{label}</span><strong className="font-medium text-foreground">{value}</strong></div>;
}

export default function AdminOverview() {
  const { data, error, loading, reload } = useAdminResource<Overview>('/api/admin/overview');

  if (loading && !data) return <AdminLoading />;
  if (error && !data) return <AdminError message={error} />;
  if (!data) return null;

  const c = data.counts;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">Última comprobación: {formatDate(data.server_time)}</p>
        <SecondaryButton onClick={reload}>Actualizar</SecondaryButton>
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
          action={<a href={data.apk.url} download="androidaccessgame.apk"><SecondaryButton><Download size={15} /> Descargar</SecondaryButton></a>}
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
        <HardDrive size={15} className="shrink-0" /> Los cambios de plan y bloqueo se guardan en SQLite; el bloqueo surte efecto en la siguiente petición, aunque el token siga vigente.
      </div>
    </div>
  );
}
