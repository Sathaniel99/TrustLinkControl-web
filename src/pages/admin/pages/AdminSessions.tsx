import { useState } from 'react';
import { PhoneOff } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  AdminError,
  AdminLoading,
  AdminPanel,
  CellTooltip,
  EmptyAdmin,
  IconActionButton,
  Pagination,
} from '@/pages/admin/components/AdminUI';
import { AdminColumnHeader, AdminDataTable } from '@/pages/admin/components/AdminDataTable';
import { createAdminColumnHelper, type AdminColumnDef } from '@/pages/admin/components/AdminTableConfig';
import { useAdminResource } from '@/hooks/useAdminResource';
import { notify, notifyFromError } from '@/lib/notifications';
import { confirmAction } from '@/store/confirm';
import api from '@/services/http/client';
import { formatDate, formatDuration } from '@/lib/format';
import { API_ENDPOINTS } from '@/lib/endpoints';
import type { AdminSession } from '@/types/admin';
import { isValidSessionsResponse } from '@/pages/admin/lib/adminResponse';

type SessionsResponse = { sessions: AdminSession[]; total: number; limit: number; offset: number };
const LIMIT = 25;
const columnHelper = createAdminColumnHelper<AdminSession>();

export default function AdminSessions() {
  const [activeOnly, setActiveOnly] = useState(true);
  const [offset, setOffset] = useState(0);
  const [busy, setBusy] = useState('');
  const [actionError, setActionError] = useState('');

  const query = new URLSearchParams({ limit: String(LIMIT), offset: String(offset) });
  if (activeOnly) query.set('active', 'true');
  const { data, setData, error, loading, reload } = useAdminResource<SessionsResponse>(`${API_ENDPOINTS.admin.sessions}?${query}`, isValidSessionsResponse);

  const end = async (session: AdminSession) => {
    const label = `${session.user_email} en ${session.device_name || session.device_id}`;
    if (!(await confirmAction({
      title: 'Finalizar sesión',
      description: `¿Finalizar la sesión de ${label}?`,
      confirmLabel: 'Finalizar',
      destructive: true,
    }))) return;
    setBusy(session.id);
    setActionError('');
    try {
      const res = await api.post<{ duration_sec: number }>(API_ENDPOINTS.admin.endSession(session.id));
      if (activeOnly) {
        setData((current) => current ? { ...current, sessions: current.sessions.filter((s) => s.id !== session.id), total: Math.max(0, current.total - 1) } : current);
      } else {
        setData((current) => current ? {
          ...current,
          sessions: current.sessions.map((s) => (s.id === session.id ? { ...s, ended_at: new Date().toISOString(), duration_sec: res.data.duration_sec } : s)),
        } : current);
      }
      notify.success('Sesión finalizada', label);
    } catch (err) {
      setActionError(notifyFromError(err, 'No se pudo finalizar la sesión'));
      reload();
    } finally {
      setBusy('');
    }
  };

  const columns: AdminColumnDef<AdminSession>[] = [
    columnHelper.accessor('user_email', {
      header: ({ column }) => <AdminColumnHeader column={column} title="Usuario" />,
      meta: { label: 'Usuario' },
      cell: ({ getValue }) => <CellTooltip label={getValue()}>{getValue()}</CellTooltip>,
    }),
    columnHelper.accessor((session) => session.device_name || 'Sin nombre', {
      id: 'device',
      header: ({ column }) => <AdminColumnHeader column={column} title="Dispositivo" />,
      meta: { label: 'Dispositivo' },
      cell: ({ row }) => (
        <div className="flex flex-col">
          <CellTooltip label={row.original.device_name || 'Sin nombre'}>{row.original.device_name || 'Sin nombre'}</CellTooltip>
          <CellTooltip label={row.original.hardware_id} className="font-mono text-xs text-muted-foreground">{row.original.hardware_id}</CellTooltip>
        </div>
      ),
    }),
    columnHelper.accessor((session) => session.client_type || '—', {
      id: 'client_type',
      header: ({ column }) => <AdminColumnHeader column={column} title="Cliente" />,
      meta: { label: 'Cliente' },
      cell: ({ getValue }) => <span className="text-muted-foreground">{getValue()}</span>,
    }),
    columnHelper.accessor('started_at', {
      header: ({ column }) => <AdminColumnHeader column={column} title="Inicio" />,
      meta: { label: 'Inicio' },
      cell: ({ row }) => <span className="text-muted-foreground">{formatDate(row.original.started_at)}</span>,
    }),
    columnHelper.accessor('duration_sec', {
      header: ({ column }) => <AdminColumnHeader column={column} title="Duración" />,
      meta: { label: 'Duración' },
      cell: ({ row }) => <span className="text-muted-foreground">{row.original.duration_sec != null ? formatDuration(row.original.duration_sec) : '—'}</span>,
    }),
    columnHelper.accessor((session) => (session.ended_at ? 'Finalizada' : 'Activa'), {
      id: 'status',
      header: ({ column }) => <AdminColumnHeader column={column} title="Estado" />,
      meta: { label: 'Estado' },
      cell: ({ row }) => <Badge variant={row.original.ended_at ? 'secondary' : 'success'}>{row.original.ended_at ? 'Finalizada' : 'Activa'}</Badge>,
    }),
    columnHelper.display({
      id: 'actions',
      header: 'Acción',
      meta: { label: 'Acción' },
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <IconActionButton
          variant="outline"
          label="Finalizar"
          disabled={!!row.original.ended_at || busy === row.original.id}
          onClick={() => end(row.original)}
        >
          <PhoneOff size={14} />
        </IconActionButton>
      ),
    }),
  ];

  return (
    <div className="flex flex-col gap-4">
      {actionError && <AdminError message={actionError} />}
      <AdminPanel
        title="Sesiones remotas"
        description="Conexiones registradas con los dispositivos"
        action={
          <Button variant={activeOnly ? 'default' : 'outline'} size="sm" onClick={() => { setActiveOnly(!activeOnly); setOffset(0); }}>
            {activeOnly ? 'Mostrando activas' : 'Mostrar solo activas'}
          </Button>
        }
      >
        {loading && !data ? <AdminLoading /> : error && !data ? <AdminError message={error} /> : !data || data.sessions.length === 0 ? <EmptyAdmin>No hay sesiones para mostrar.</EmptyAdmin> : (
          <AdminDataTable
            columns={columns}
            data={data.sessions}
            getRowId={(session) => session.id}
            filterColumn="user_email"
            filterPlaceholder="Filtrar sesiones…"
          />
        )}
        {data && <Pagination offset={data.offset} limit={data.limit} total={data.total} onPrev={() => setOffset(Math.max(0, offset - LIMIT))} onNext={() => setOffset(offset + LIMIT)} />}
      </AdminPanel>
    </div>
  );
}
