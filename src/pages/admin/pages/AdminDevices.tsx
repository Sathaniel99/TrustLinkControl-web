import { Label } from '@/components/ui/label';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, Lock, Search, ShieldOff, Trash2, Unlock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  AdminError,
  AdminLoading,
  AdminPanel,
  CellTooltip,
  EmptyAdmin,
  IconActionButton,
  Pagination,
  StatusBadge,
} from '@/pages/admin/components/AdminUI';
import { AdminColumnHeader, AdminDataTable } from '@/pages/admin/components/AdminDataTable';
import { createAdminColumnHelper, type AdminColumnDef } from '@/pages/admin/components/AdminTableConfig';
import { useAdminResource } from '@/hooks/useAdminResource';
import { notify, notifyFromError } from '@/lib/notifications';
import { confirmAction } from '@/store/confirm';
import api from '@/services/http/client';
import { ADMIN_ACCESS_REASON_LABELS, type AdminAccessReason, type AdminDevice } from '@/types/admin';
import { startAdminDeviceAccess, setAdminDeviceAccessEnabled } from '@/services/admin/adminService';
import { formatDate } from '@/lib/format';
import { API_ENDPOINTS } from '@/lib/endpoints';
import { isValidDevicesResponse } from '@/pages/admin/lib/adminResponse';

type DevicesResponse = { devices: AdminDevice[]; total: number; limit: number; offset: number };
const LIMIT = 25;
const columnHelper = createAdminColumnHelper<AdminDevice>();

export default function AdminDevices() {
  const navigate = useNavigate();
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [offset, setOffset] = useState(0);
  const [busy, setBusy] = useState('');
  const [actionError, setActionError] = useState('');
  const [accessTarget, setAccessTarget] = useState<AdminDevice | null>(null);
  const [accessReason, setAccessReason] = useState<AdminAccessReason>('verificacion_menor');
  const [accessNote, setAccessNote] = useState('');
  const [accessBusy, setAccessBusy] = useState(false);
  const [accessError, setAccessError] = useState('');

  const query = new URLSearchParams({ limit: String(LIMIT), offset: String(offset) });
  if (search) query.set('search', search);
  if (status) query.set('status', status);
  const { data, setData, error, loading, reload } = useAdminResource<DevicesResponse>(`${API_ENDPOINTS.admin.devices}?${query}`, isValidDevicesResponse);

  const revoke = async (device: AdminDevice) => {
    const label = device.name || device.device_id;
    if (!(await confirmAction({
      title: 'Revocar dispositivo',
      description: `¿Revocar el dispositivo ${label}? Se cerrará su conexión.`,
      confirmLabel: 'Revocar',
      destructive: true,
    }))) return;
    setBusy(device.id);
    setActionError('');
    try {
      await api.post(API_ENDPOINTS.admin.revokeDevice(device.id));
      setData((current) => current ? {
        ...current,
        devices: current.devices.map((d) => (d.id === device.id ? { ...d, status: 'revoked', online: 0 } : d)),
      } : current);
      notify.success('Dispositivo revocado', label);
    } catch (err) {
      setActionError(notifyFromError(err, 'No se pudo revocar el dispositivo'));
      reload();
    } finally {
      setBusy('');
    }
  };

  const remove = async (device: AdminDevice) => {
    const label = device.name || device.device_id;
    if (!(await confirmAction({
      title: 'Eliminar dispositivo',
      description: `¿ELIMINAR de la base de datos ${label}? Se borrarán también sus sesiones y eventos. Esta acción no se puede deshacer.`,
      confirmLabel: 'Eliminar',
      destructive: true,
    }))) return;
    setBusy(device.id);
    setActionError('');
    try {
      await api.delete(API_ENDPOINTS.admin.device(device.id));
      setData((current) => current ? {
        ...current,
        devices: current.devices.filter((d) => d.id !== device.id),
        total: Math.max(0, current.total - 1),
      } : current);
      notify.success('Dispositivo eliminado', label);
    } catch (err) {
      setActionError(notifyFromError(err, 'No se pudo eliminar el dispositivo'));
      reload();
    } finally {
      setBusy('');
    }
  };

  const applySearch = () => {
    setOffset(0);
    setSearch(input.trim());
  };

  /** Habilita el acceso auditado (antes solo el dueño podía marcar "Menor"). */
  const toggleAccessEnabled = async (device: AdminDevice) => {
    const enable = !device.is_minor;
    const label = device.name || device.device_id;
    const question = enable
      ? `¿Habilitar el acceso auditado a ${label}?\n\nPodrás entrar en su panel como si fueras el dueño. Queda registrado en auditoría y en el historial del dispositivo.`
      : `¿Deshabilitar el acceso auditado a ${label}?`;
    if (!(await confirmAction({
      title: enable ? 'Habilitar acceso auditado' : 'Deshabilitar acceso auditado',
      description: question,
      confirmLabel: enable ? 'Habilitar' : 'Deshabilitar',
    }))) return;
    setBusy(device.id);
    setActionError('');
    try {
      await setAdminDeviceAccessEnabled(device.id, enable);
      setData((current) => current ? {
        ...current,
        devices: current.devices.map((d) => (d.id === device.id ? { ...d, is_minor: enable } : d)),
      } : current);
      notify.success(enable ? 'Acceso auditado habilitado' : 'Acceso auditado deshabilitado', label);
    } catch (err) {
      setActionError(notifyFromError(err, 'No se pudo cambiar el acceso auditado'));
      reload();
    } finally {
      setBusy('');
    }
  };

  const openAccess = (device: AdminDevice) => {    setAccessTarget(device);
    setAccessReason('verificacion_menor');
    setAccessNote('');
    setAccessError('');
  };

  const submitAccess = async () => {
    if (!accessTarget) return;
    setAccessBusy(true);
    setAccessError('');
    try {
      const response = await startAdminDeviceAccess(accessTarget.id, {
        reason: accessReason,
        note: accessNote.trim() || undefined,
      });
      setAccessTarget(null);
      const params = new URLSearchParams({
        access_session: response.access_session_id,
        expires: response.expires_at,
        reason: accessReason,
      });
      navigate(`/dashboard/device/${accessTarget.id}?${params.toString()}`);
    } catch (err) {
      setAccessError(notifyFromError(err, 'No se pudo iniciar el acceso auditado'));
    } finally {
      setAccessBusy(false);
    }
  };

  const columns: AdminColumnDef<AdminDevice>[] = [
    columnHelper.accessor((device) => device.name || device.model || 'Sin nombre', {
      id: 'device',
      header: ({ column }) => <AdminColumnHeader column={column} title="Dispositivo" />,
      meta: { label: 'Dispositivo' },
      cell: ({ row }) => (
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <CellTooltip label={row.original.name || row.original.model || 'Sin nombre'}>
              <strong className="font-medium text-foreground">{row.original.name || row.original.model || 'Sin nombre'}</strong>
            </CellTooltip>
            {row.original.is_minor && <Badge variant="outline" className="text-[10px]">Menor</Badge>}
          </div>
          <CellTooltip label={[row.original.brand, row.original.model].filter(Boolean).join(' ') || '—'} className="text-xs text-muted-foreground">
            {[row.original.brand, row.original.model].filter(Boolean).join(' ') || '—'}
          </CellTooltip>
        </div>
      ),
    }),
    columnHelper.accessor((device) => device.user_name || device.user_email, {
      id: 'user',
      header: ({ column }) => <AdminColumnHeader column={column} title="Usuario" />,
      meta: { label: 'Usuario' },
      cell: ({ row }) => (
        <div className="flex flex-col">
          <CellTooltip label={row.original.user_name || row.original.user_email}>{row.original.user_name || row.original.user_email}</CellTooltip>
          <CellTooltip label={row.original.user_email} className="text-xs text-muted-foreground">{row.original.user_email}</CellTooltip>
        </div>
      ),
    }),
    columnHelper.accessor('device_id', {
      header: ({ column }) => <AdminColumnHeader column={column} title="ID de dispositivo" />,
      meta: { label: 'ID de dispositivo' },
      cell: ({ getValue }) => <CellTooltip label={getValue()} className="font-mono text-xs text-muted-foreground">{getValue()}</CellTooltip>,
    }),
    columnHelper.accessor('status', {
      header: ({ column }) => <AdminColumnHeader column={column} title="Estado" />,
      meta: { label: 'Estado' },
      cell: ({ row }) => <StatusBadge status={row.original.status} online={!!row.original.online} />,
    }),
    columnHelper.accessor((device) => device.battery_level, {
      id: 'battery',
      header: ({ column }) => <AdminColumnHeader column={column} title="Batería" />,
      meta: { label: 'Batería' },
      cell: ({ row }) => <span className="text-muted-foreground">{row.original.battery_level == null ? '—' : `${row.original.battery_level}%${row.original.charging ? ' ⚡' : ''}`}</span>,
    }),
    columnHelper.accessor('last_seen_at', {
      header: ({ column }) => <AdminColumnHeader column={column} title="Última conexión" />,
      meta: { label: 'Última conexión' },
      cell: ({ row }) => <span className="text-muted-foreground">{formatDate(row.original.last_seen_at)}</span>,
    }),
    columnHelper.display({
      id: 'actions',
      header: 'Acciones',
      meta: { label: 'Acciones' },
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => {
        const device = row.original;
        const disabled = busy === device.id || accessBusy;
        return (
          <div className="flex flex-wrap gap-1">
            {device.is_minor && device.status === 'active' && (
              <IconActionButton variant="success" label="Acceso" disabled={disabled} onClick={() => openAccess(device)}>
                <KeyRound size={14} />
              </IconActionButton>
            )}
            {device.status === 'active' && (
              <IconActionButton
                variant="outline"
                label={device.is_minor ? 'Quitar acceso' : 'Habilitar acceso'}
                disabled={disabled}
                onClick={() => void toggleAccessEnabled(device)}
              >
                {device.is_minor ? <Unlock size={14} /> : <Lock size={14} />}
              </IconActionButton>
            )}
            <IconActionButton
              variant="outline"
              label="Revocar"
              disabled={busy === device.id || device.status === 'revoked'}
              onClick={() => revoke(device)}
            >
              <ShieldOff size={14} />
            </IconActionButton>
            <IconActionButton variant="destructive" label="Eliminar" disabled={busy === device.id} onClick={() => remove(device)}>
              <Trash2 size={14} />
            </IconActionButton>
          </div>
        );
      },
    }),
  ];

  return (
    <div className="flex flex-col gap-4">
      {actionError && <AdminError message={actionError} />}
      <AdminPanel
        title="Dispositivos"
        description="Estado global de los teléfonos vinculados"
        action={
          <div className="flex flex-wrap gap-2">
            <Input value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') applySearch(); }} placeholder="Buscar dispositivo o usuario" className="h-9 w-52 max-[560px]:w-36" />
            <Button variant="outline" size="sm" onClick={applySearch}><Search size={15} /> Buscar</Button>
            <Select
              value={status || 'all'}
              onValueChange={(value) => { setStatus(value === 'all' ? '' : value); setOffset(0); }}
              options={[
                { value: 'all', label: 'Todos los estados' },
                { value: 'active', label: 'Activos' },
                { value: 'revoked', label: 'Revocados' },
              ]}
              className="w-44"
            />
          </div>
        }
      >
        {loading && !data ? <AdminLoading /> : error && !data ? <AdminError message={error} /> : !data || data.devices.length === 0 ? <EmptyAdmin>No hay dispositivos que coincidan con la búsqueda.</EmptyAdmin> : (
          <AdminDataTable
            columns={columns}
            data={data.devices}
            getRowId={(device) => device.id}
            filterColumn="device"
            filterPlaceholder="Filtrar dispositivos…"
          />
        )}
        {data && <Pagination offset={data.offset} limit={data.limit} total={data.total} onPrev={() => setOffset(Math.max(0, offset - LIMIT))} onNext={() => setOffset(offset + LIMIT)} />}
      </AdminPanel>

      <Dialog open={!!accessTarget} onOpenChange={(open) => { if (!open && !accessBusy) { setAccessTarget(null); setAccessError(''); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Acceso a dispositivo</DialogTitle>
            <DialogDescription>
              Crea una sesión temporal de administrador para {accessTarget?.name || accessTarget?.device_id || 'este dispositivo'}.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            {accessError && <AdminError message={accessError} />}
            <Label className="flex flex-col items-stretch gap-1 text-sm leading-normal font-normal">
              <span className="text-muted-foreground">Motivo</span>
              <Select
                value={accessReason}
                onValueChange={(value) => setAccessReason(value as AdminAccessReason)}
                options={(Object.keys(ADMIN_ACCESS_REASON_LABELS) as AdminAccessReason[]).map((reason) => ({
                  value: reason,
                  label: ADMIN_ACCESS_REASON_LABELS[reason],
                }))}
                className="w-full"
              />
            </Label>
            <Label className="flex flex-col items-stretch gap-1 text-sm leading-normal font-normal">
              <span className="text-muted-foreground">Nota opcional</span>
              <Input value={accessNote} onChange={(event) => setAccessNote(event.target.value)} placeholder="Contexto breve para auditoría" maxLength={500} />
            </Label>
          </div>
          <DialogFooter>
            <Button variant="outline" disabled={accessBusy} onClick={() => { setAccessTarget(null); setAccessError(''); }}>Cancelar</Button>
            <Button disabled={accessBusy} onClick={() => void submitAccess()}>{accessBusy ? 'Creando acceso...' : 'Iniciar acceso'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
