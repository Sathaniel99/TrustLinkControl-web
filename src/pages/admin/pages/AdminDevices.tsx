import { useState } from 'react';
import { Search, ShieldOff, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { AdminError, AdminLoading, AdminPanel, EmptyAdmin, Pagination, StatusBadge } from '@/pages/admin/components/AdminUI';
import { useAdminResource, adminError } from '@/hooks/useAdminResource';
import api from '@/services/http/client';
import { formatDate } from '@/lib/format';
import type { AdminDevice } from '@/types/admin';

type DevicesResponse = { devices: AdminDevice[]; total: number; limit: number; offset: number };
const LIMIT = 25;

export default function AdminDevices() {
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [offset, setOffset] = useState(0);
  const [busy, setBusy] = useState('');
  const [actionError, setActionError] = useState('');

  const query = new URLSearchParams({ limit: String(LIMIT), offset: String(offset) });
  if (search) query.set('search', search);
  if (status) query.set('status', status);
  const { data, setData, error, loading, reload } = useAdminResource<DevicesResponse>(`/api/admin/devices?${query}`);

  const revoke = async (device: AdminDevice) => {
    if (!window.confirm(`¿Revocar el dispositivo ${device.name || device.device_id}? Se cerrará su conexión.`)) return;
    setBusy(device.id);
    setActionError('');
    try {
      await api.post(`/api/admin/devices/${device.id}/revoke`);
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
      await api.delete(`/api/admin/devices/${device.id}`);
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
                    <td className="py-[10px] pr-3"><div className="flex flex-col"><strong className="font-medium text-foreground">{device.name || device.model || 'Sin nombre'}</strong><span className="text-xs text-muted-foreground">{[device.brand, device.model].filter(Boolean).join(' ') || '—'}</span></div></td>
                    <td className="py-[10px] pr-3"><div className="flex flex-col"><span className="text-foreground">{device.user_name || device.user_email}</span><span className="text-xs text-muted-foreground">{device.user_email}</span></div></td>
                    <td className="py-[10px] pr-3 font-mono text-xs text-muted-foreground">{device.device_id}</td>
                    <td className="py-[10px] pr-3"><StatusBadge status={device.status} online={!!device.online} /></td>
                    <td className="py-[10px] pr-3 text-muted-foreground">{device.battery_level == null ? '—' : `${device.battery_level}%${device.charging ? ' ⚡' : ''}`}</td>
                    <td className="py-[10px] pr-3 text-muted-foreground">{formatDate(device.last_seen_at)}</td>
                    <td className="py-[10px]"><div className="flex flex-wrap gap-1">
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
    </div>
  );
}
