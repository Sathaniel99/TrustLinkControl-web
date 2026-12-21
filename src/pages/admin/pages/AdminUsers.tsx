import { useState } from 'react';
import { Search, UserCog } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ActiveBadge, AdminError, AdminLoading, AdminPanel, EmptyAdmin, Pagination, PlanBadge, RoleBadge } from '@/pages/admin/components/AdminUI';
import { useAdminResource, adminError } from '@/hooks/useAdminResource';
import api from '@/services/http/client';
import { formatDate } from '@/lib/format';
import type { AdminUser } from '@/types/admin';
import { useAuthStore } from '@/store/auth';
import { API_ENDPOINTS } from '@/lib/endpoints';
import { isValidUsersResponse, normalizeAdminUser, normalizeUsersResponse } from '@/pages/admin/lib/adminResponse';

type UsersResponse = { users: AdminUser[]; total: number; limit: number; offset: number };
type Patch = Partial<Pick<AdminUser, 'role' | 'is_pro' | 'is_active'>>;
const LIMIT = 25;

export default function AdminUsers() {
  const currentUserId = useAuthStore((state) => state.user?.id);
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const [busy, setBusy] = useState('');
  const [actionError, setActionError] = useState('');

  const query = new URLSearchParams({ limit: String(LIMIT), offset: String(offset) });
  if (search) query.set('search', search);
  const { data, setData, error, loading, reload } = useAdminResource<UsersResponse>(
    `${API_ENDPOINTS.admin.users}?${query}`,
    isValidUsersResponse,
    normalizeUsersResponse
  );

  const change = async (user: AdminUser, patch: Patch, confirmText: string) => {
    if (!window.confirm(confirmText)) return;
    setBusy(user.id);
    setActionError('');
    try {
      const res = await api.patch<{ user: AdminUser }>(API_ENDPOINTS.admin.user(user.id), patch);
      setData((current) =>
        current ? { ...current, users: current.users.map((u) => (u.id === user.id ? normalizeAdminUser(res.data.user) : u)) } : current
      );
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
        title="Usuarios"
        description="Planes Pro/Estándar y bloqueo de cuentas"
        action={
          <div className="flex gap-2">
            <Input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter') applySearch(); }}
              placeholder="Buscar email o Parent ID"
              className="h-9 w-56 max-[560px]:w-36"
            />
            <Button variant="outline" size="sm" onClick={applySearch}><Search size={15} /> Buscar</Button>
          </div>
        }
      >
        {loading && !data ? <AdminLoading /> : error && !data ? <AdminError message={error} /> : !data || data.users.length === 0 ? <EmptyAdmin>No hay usuarios que coincidan con la búsqueda.</EmptyAdmin> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                <tr><th className="py-2 pr-3">Usuario</th><th className="py-2 pr-3">Parent ID</th><th className="py-2 pr-3">Plan</th><th className="py-2 pr-3">Estado</th><th className="py-2 pr-3">Rol</th><th className="py-2 pr-3">Disp.</th><th className="py-2 pr-3">Último acceso</th><th className="py-2">Acciones</th></tr>
              </thead>
              <tbody>
                {data.users.map((user) => {
                  const self = user.id === currentUserId;
                  const disabled = busy === user.id;
                  return (
                    <tr key={user.id} className="border-b border-border/70 last:border-b-0">
                      <td className="py-[10px] pr-3"><div className="flex flex-col"><strong className="font-medium text-foreground">{user.display_name || user.email}</strong><span className="text-xs text-muted-foreground">{user.email}</span></div></td>
                      <td className="py-[10px] pr-3 font-mono text-xs text-muted-foreground">{user.parent_id}</td>
                      <td className="py-[10px] pr-3"><PlanBadge isPro={user.is_pro} /></td>
                      <td className="py-[10px] pr-3"><ActiveBadge active={user.is_active} /></td>
                      <td className="py-[10px] pr-3"><RoleBadge role={user.role} /></td>
                      <td className="py-[10px] pr-3">{user.devices_count ?? 0}</td>
                      <td className="py-[10px] pr-3 text-muted-foreground">{formatDate(user.last_login_at)}</td>
                      <td className="py-[10px]"><div className="flex flex-wrap gap-1">
                        <Button variant="outline" size="sm" disabled={disabled} onClick={() => change(user, { is_pro: !user.is_pro }, `¿${user.is_pro ? 'Quitar el plan Pro' : 'Hacer Pro'} a ${user.email}?`)}>{user.is_pro ? 'Quitar Pro' : 'Hacer Pro'}</Button>
                        <Button variant="outline" size="sm" disabled={disabled || self} title={self ? 'No puedes bloquearte a ti mismo' : undefined} onClick={() => change(user, { is_active: !user.is_active }, `¿${user.is_active ? 'Bloquear' : 'Desbloquear'} la cuenta de ${user.email}?`)}>{user.is_active ? 'Bloquear' : 'Desbloquear'}</Button>
                        <Button variant="ghost" size="sm" disabled={disabled || self} title={self ? 'No puedes cambiar tu propio rol' : undefined} onClick={() => change(user, { role: user.role === 'admin' ? 'usuario' : 'admin' }, `¿Cambiar el rol de ${user.email} a ${user.role === 'admin' ? 'usuario' : 'administrador'}?`)}>
                          <UserCog size={14} /> Rol
                        </Button>
                      </div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pagination offset={data.offset} limit={data.limit} total={data.total} onPrev={() => setOffset(Math.max(0, offset - LIMIT))} onNext={() => setOffset(offset + LIMIT)} />}
      </AdminPanel>
    </div>
  );
}
