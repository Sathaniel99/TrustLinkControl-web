import { useState, type ReactNode } from 'react';
import { Download, LockKeyhole, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AdminError, AdminLoading, AdminPanel } from '@/pages/admin/components/AdminUI';
import { useAdminResource } from '@/hooks/useAdminResource';
import api from '@/services/http/client';
import { formatBytes, formatDate } from '@/lib/format';
import { API_ENDPOINTS } from '@/lib/endpoints';
import { notify, notifyFromError } from '@/lib/notifications';
import type { AdminConfig as Config, ApkUpdateResponse } from '@/types/admin';
import { isAdminConfig } from '@/pages/admin/lib/adminResponse';

const secondaryButtonClass = 'min-h-[33px] rounded-lg border-border bg-card px-[13px] text-sm font-medium text-foreground shadow-none hover:bg-muted';

function Row({ label, value }: { label: string; value: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-2 last:border-b-0"><span className="text-muted-foreground">{label}</span><strong className="text-right font-medium text-foreground">{value}</strong></div>;
}

export default function AdminConfig() {
  const { data, error, loading, reload } = useAdminResource<Config>(API_ENDPOINTS.admin.config, isAdminConfig);
  const [updatingApk, setUpdatingApk] = useState(false);

  const updateApk = async () => {
    setUpdatingApk(true);
    try {
      const res = await api.post<ApkUpdateResponse>(API_ENDPOINTS.admin.apkUpdate);
      notify.success('APK actualizada', res.data.message || `Release ${res.data.release?.tag || 'latest'}`);
      reload();
    } catch (err) {
      notifyFromError(err, 'No se pudo actualizar la APK');
    } finally {
      setUpdatingApk(false);
    }
  };

  if (loading && !data) return <AdminLoading />;
  if (error && !data) return <AdminError message={error} />;
  if (!data) return null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end"><Button variant="outline" className={secondaryButtonClass} onClick={reload}>Actualizar</Button></div>
      <div className="grid gap-4 lg:grid-cols-2">
        <AdminPanel title="Configuración del servidor" description="Solo valores no sensibles (lectura)">
          <Row label="URL pública" value={data.public_url} />
          <Row label="Orígenes CORS" value={data.cors_origins.join(', ') || '—'} />
          <Row label="Intervalo de heartbeat" value={`${data.heartbeat_interval} s`} />
          <Row label="Timeout de presencia" value={`${data.presence_timeout} s`} />
          <Row label="Límite de peticiones" value={`${data.rate_limit_max} / ${data.rate_limit_window}`} />
        </AdminPanel>

        <AdminPanel title="ICE / APK" description="Servidores STUN/TURN y archivo de descarga">
          {data.ice_servers.length === 0 ? <Row label="ICE" value="Sin servidores" /> : data.ice_servers.map((server, index) => (
            <Row key={index} label={`Servidor ICE ${index + 1}`} value={Array.isArray(server.urls) ? server.urls.join(', ') : server.urls} />
          ))}
          <Row label="APK disponible" value={data.apk.available ? 'Sí' : 'No'} />
          <Row label="Tamaño de la APK" value={formatBytes(data.apk.size)} />
          <Row label="Modificada" value={formatDate(data.apk.modified_at)} />
          <Row label="Origen GitHub" value={data.apk.github_sync_configured ? (data.apk.github_repo || 'Configurado') : 'No configurado'} />
          <Row
            label="Descarga"
            value={
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button variant="link" size="xs" nativeButton={false} render={<a href={data.apk.url} download="androidaccessgame.apk" />} className="h-auto p-0 gap-1 text-sm">
                  <Download size={14} /> Descargar
                </Button>
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => void updateApk()}
                  disabled={updatingApk || !data.apk.github_sync_configured}
                  title={data.apk.github_sync_configured ? 'Descarga la última release desde GitHub y actualiza el archivo del servidor' : 'Configura GITHUB_APK_TOKEN (o GITHUB_FULL_ACCESS_TOKEN_CLASSIC) en el servidor'}
                >
                  <RefreshCw size={14} className={updatingApk ? 'animate-spin' : ''} />
                  {updatingApk ? 'Actualizando…' : 'Actualizar desde GitHub'}
                </Button>
              </div>
            }
          />
        </AdminPanel>
      </div>

      <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 p-3 text-sm text-muted-foreground">
        <LockKeyhole size={15} className="shrink-0" /> Los secretos JWT, la ruta de la base de datos, las credenciales TURN y el token de GitHub nunca se envían al panel.
      </div>
    </div>
  );
}
