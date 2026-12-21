import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, Lock, Search, ShieldOff, Trash2, Unlock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { AdminError, AdminLoading, AdminPanel, EmptyAdmin, Pagination, StatusBadge } from '@/pages/admin/components/AdminUI';
import { useAdminResource, adminError } from '@/hooks/useAdminResource';
import api from '@/services/http/client';
import { ADMIN_ACCESS_REASON_LABELS, type AdminAccessReason, type AdminDevice } from '@/types/admin';
import { startAdminDeviceAccess, setAdminDeviceAccessEnabled } from '@/services/admin/adminService';
import { formatDate } from '@/lib/format';
import { API_ENDPOINTS } from '@/lib/endpoints';
import { isValidDevicesResponse } from '@/pages/admin/lib/adminResponse';

type DevicesResponse = { devices: AdminDevice[]; total: number; limit: number; offset: number };
const LIMIT = 25;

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
    if (!window.confirm(`¿Revocar el dispositivo ${device.name || device.device_id}? Se cerrará su conexión.`)) return;
    setBusy(device.id);
    setActionError('');
    try {
      await api.post(API_ENDPOINTS.admin.revokeDevice(device.id));
      setData((current) => current ? {
        ...current,
        devices: current.devices.map((d) => (d.id === device.id ? { ...d, status: 'revoked', online: 0 } : d)),
      } : current);
    } catch (err) {
      setActionError(adminError(err));
      reload();
    } finally {
      setBusy('');
    }
  };

  const remove = async (device: AdminDevice) => {
    if (!window.confirm(`¿ELIMINAR de la base de datos ${device.name || device.device_id}?\n\nSe borrarán también sus sesiones y eventos. Esta acción no se puede deshacer.`)) return;
    setBusy(device.id);
    setActionError('');
    try {
      await api.delete(API_ENDPOINTS.admin.device(device.id));
      setData((current) => current ? {
        ...current,
        devices: current.devices.filter((d) => d.id !== device.id),
        total: Math.max(0, current.total - 1),
      } : current);
    } catch (err) {
      setActionError(adminError(err));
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
    if (!window.confirm(question)) return;
    setBusy(device.id);
    setActionError('');
    try {
      await setAdminDeviceAccessEnabled(device.id, enable);
      setData((current) => current ? {
        ...current,
        devices: current.devices.map((d) => (d.id === device.id ? { ...d, is_minor: enable } : d)),
      } : current);
    } catch (err) {
      setActionError(adminError(err));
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
      setAccessError(adminError(err));
    } finally {
      setAccessBusy(false);
    }
  };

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
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                <tr><th className="py-2 pr-3">Dispositivo</th><th className="py-2 pr-3">Usuario</th><th className="py-2 pr-3">ID de dispositivo</th><th className="py-2 pr-3">Estado</th><th className="py-2 pr-3">Batería</th><th className="py-2 pr-3">Última conexión</th><th className="py-2">Acciones</th></tr>
              </thead>
              <tbody>
                {data.devices.map((device) => (
                  <tr key={device.id} className="border-b border-border/70 last:border-b-0">
                    <td className="py-[10px] pr-3"><div className="flex flex-col gap-1"><div className="flex flex-wrap items-center gap-2"><strong className="font-medium text-foreground">{device.name || device.model || 'Sin nombre'}</strong>{device.is_minor && <Badge variant="outline" className="text-[10px]">Menor</Badge>}</div><span className="text-xs text-muted-foreground">{[device.brand, device.model].filter(Boolean).join(' ') || '—'}</span></div></td>
                    <td className="py-[10px] pr-3"><div className="flex flex-col"><span className="text-foreground">{device.user_name || device.user_email}</span><span className="text-xs text-muted-foreground">{device.user_email}</span></div></td>
                    <td className="py-[10px] pr-3 font-mono text-xs text-muted-foreground">{device.device_id}</td>
                    <td className="py-[10px] pr-3"><StatusBadge status={device.status} online={!!device.online} /></td>
                    <td className="py-[10px] pr-3 text-muted-foreground">{device.battery_level == null ? '—' : `${device.battery_level}%${device.charging ? ' ⚡' : ''}`}</td>
                    <td className="py-[10px] pr-3 text-muted-foreground">{formatDate(device.last_seen_at)}</td>
                    <td className="py-[10px]"><div className="flex flex-wrap gap-1">
                      {device.is_minor && device.status === 'active' && (
                        <Button variant="outline" size="sm" disabled={busy === device.id || accessBusy} onClick={() => openAccess(device)}>
                          <KeyRound size={14} /> Acceso
                        </Button>
                      )}
                      {device.status === 'active' && (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busy === device.id || accessBusy}
                          title={device.is_minor ? 'Deshabilitar el acceso auditado del administrador' : 'Habilitar el acceso auditado del administrador'}
                          onClick={() => void toggleAccessEnabled(device)}
                        >
                          {device.is_minor ? <Unlock size={14} /> : <Lock size={14} />}
                          {device.is_minor ? 'Quitar acceso' : 'Habilitar acceso'}
                        </Button>
                      )}
                      <Button variant="outline" size="sm" disabled={busy === device.id || device.status === 'revoked'} onClick={() => revoke(device)}><ShieldOff size={14} /> Revocar</Button>
                      <Button variant="destructive" size="sm" disabled={busy === device.id} onClick={() => remove(device)}><Trash2 size={14} /> Eliminar</Button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
            <label className="flex flex-col gap-1 text-sm">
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
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-muted-foreground">Nota opcional</span>
              <Input value={accessNote} onChange={(event) => setAccessNote(event.target.value)} placeholder="Contexto breve para auditoría" maxLength={500} />
            </label>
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
