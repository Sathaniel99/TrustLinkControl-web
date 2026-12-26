import { Badge } from '@/components/ui/badge';
import {
  AdminError,
  AdminLoading,
  AdminPanel,
  CellTooltip,
  EmptyAdmin,
} from '@/pages/admin/components/AdminUI';
import { AdminColumnHeader, AdminDataTable } from '@/pages/admin/components/AdminDataTable';
import { createAdminColumnHelper, type AdminColumnDef } from '@/pages/admin/components/AdminTableConfig';
import { useAdminResource } from '@/hooks/useAdminResource';
import { formatDate } from '@/lib/format';
import { API_ENDPOINTS } from '@/lib/endpoints';
import type { AdminAuditEntry } from '@/types/admin';
import { isAuditResponse } from '@/pages/admin/lib/adminResponse';

type AuditResponse = { entries: AdminAuditEntry[] };
const columnHelper = createAdminColumnHelper<AdminAuditEntry>();

export default function AdminAudit() {
  const { data, error, loading } = useAdminResource<AuditResponse>(API_ENDPOINTS.admin.audit(100), isAuditResponse);

  const columns: AdminColumnDef<AdminAuditEntry>[] = [
    columnHelper.accessor('created_at', {
      header: ({ column }) => <AdminColumnHeader column={column} title="Fecha" />,
      meta: { label: 'Fecha' },
      cell: ({ row }) => <span className="whitespace-nowrap text-muted-foreground">{formatDate(row.original.created_at)}</span>,
    }),
    columnHelper.accessor('admin_email', {
      header: ({ column }) => <AdminColumnHeader column={column} title="Administrador" />,
      meta: { label: 'Administrador' },
      cell: ({ getValue }) => <CellTooltip label={getValue()}>{getValue()}</CellTooltip>,
    }),
    columnHelper.accessor('action', {
      header: ({ column }) => <AdminColumnHeader column={column} title="Acción" />,
      meta: { label: 'Acción' },
      cell: ({ getValue }) => <Badge variant="outline">{getValue()}</Badge>,
    }),
    columnHelper.accessor('target_type', {
      header: ({ column }) => <AdminColumnHeader column={column} title="Objetivo" />,
      meta: { label: 'Objetivo' },
      cell: ({ row }) => {
        const shortId = row.original.target_id.slice(0, 12) + (row.original.target_id.length > 12 ? '…' : '');
        return (
          <div className="flex flex-col">
            <span>{row.original.target_type}</span>
            <CellTooltip label={row.original.target_id} className="font-mono text-xs text-muted-foreground">{shortId}</CellTooltip>
          </div>
        );
      },
    }),
    columnHelper.accessor((entry) => JSON.stringify(entry.detail, null, 0), {
      id: 'detail',
      header: ({ column }) => <AdminColumnHeader column={column} title="Detalles" />,
      meta: { label: 'Detalles' },
      enableSorting: false,
      cell: ({ getValue }) => (
        <CellTooltip label={getValue()} className="max-w-[400px]">
          <pre className="overflow-x-auto whitespace-pre-wrap break-all font-mono text-xs text-muted-foreground">{getValue()}</pre>
        </CellTooltip>
      ),
    }),
  ];

  return (
    <AdminPanel title="Auditoría" description="Registro de acciones realizadas desde el panel de administración">
      {loading && !data ? <AdminLoading /> : error && !data ? <AdminError message={error} /> : !data || data.entries.length === 0 ? <EmptyAdmin>Todavía no hay acciones registradas.</EmptyAdmin> : (
        <AdminDataTable
          columns={columns}
          data={data.entries}
          getRowId={(entry) => String(entry.id)}
          filterColumn="action"
          filterPlaceholder="Filtrar acciones…"
          minWidth="min-w-[800px]"
          rowClassName={() => 'border-b border-border/70 align-top last:border-b-0'}
        />
      )}
    </AdminPanel>
  );
}
