import { Badge } from '@/components/ui/badge';
import { AdminError, AdminLoading, AdminPanel, EmptyAdmin } from '@/pages/admin/components/AdminUI';
import { useAdminResource } from '@/hooks/useAdminResource';
import { formatDate } from '@/lib/format';
import { API_ENDPOINTS } from '@/lib/endpoints';
import type { AdminAuditEntry } from '@/types/admin';
import { isAuditResponse } from '@/pages/admin/lib/adminResponse';

type AuditResponse = { entries: AdminAuditEntry[] };

export default function AdminAudit() {
  const { data, error, loading } = useAdminResource<AuditResponse>(API_ENDPOINTS.admin.audit(100), isAuditResponse);

  return (
    <AdminPanel title="Auditoría" description="Registro de acciones realizadas desde el panel de administración">
      {loading && !data ? <AdminLoading /> : error && !data ? <AdminError message={error} /> : !data || data.entries.length === 0 ? <EmptyAdmin>Todavía no hay acciones registradas.</EmptyAdmin> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
              <tr><th className="py-2 pr-3">Fecha</th><th className="py-2 pr-3">Administrador</th><th className="py-2 pr-3">Acción</th><th className="py-2 pr-3">Objetivo</th><th className="py-2">Detalles</th></tr>
            </thead>
            <tbody>
              {data.entries.map((entry) => (
                <tr key={entry.id} className="border-b border-border/70 align-top last:border-b-0">
                  <td className="py-[10px] pr-3 whitespace-nowrap text-muted-foreground">{formatDate(entry.created_at)}</td>
                  <td className="py-[10px] pr-3">{entry.admin_email}</td>
                  <td className="py-[10px] pr-3"><Badge variant="outline">{entry.action}</Badge></td>
                  <td className="py-[10px] pr-3"><div className="flex flex-col"><span>{entry.target_type}</span><span className="font-mono text-xs text-muted-foreground">{entry.target_id.slice(0, 12)}{entry.target_id.length > 12 ? '…' : ''}</span></div></td>
                  <td className="py-[10px]"><pre className="max-w-[400px] overflow-x-auto whitespace-pre-wrap break-all font-mono text-xs text-muted-foreground">{JSON.stringify(entry.detail, null, 0)}</pre></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminPanel>
  );
}
