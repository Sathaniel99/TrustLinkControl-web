import { useState } from 'react';
import { Crown, Lock, Plus, Search, Unlock, UserCog } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  ActiveBadge,
  AdminError,
  AdminLoading,
  AdminNotice,
  AdminPanel,
  CellTooltip,
  EmptyAdmin,
  IconActionButton,
  Pagination,
  PlanBadge,
  RoleBadge,
} from '@/pages/admin/components/AdminUI';
import { AdminCreateUserDialog } from '@/pages/admin/components/AdminCreateUserDialog';
import { AdminColumnHeader, AdminDataTable } from '@/pages/admin/components/AdminDataTable';
import { createAdminColumnHelper, type AdminColumnDef } from '@/pages/admin/components/AdminTableConfig';
import { useAdminResource } from '@/hooks/useAdminResource';
import api from '@/services/http/client';
import { formatDate } from '@/lib/format';
import type { AdminUser } from '@/types/admin';
import { useAuthStore } from '@/store/auth';
import { API_ENDPOINTS } from '@/lib/endpoints';
import { notify, notifyFromError } from '@/lib/notifications';
import { confirmAction } from '@/store/confirm';
import { isValidUsersResponse, normalizeAdminUser, normalizeUsersResponse } from '@/pages/admin/lib/adminResponse';
import { cn } from 'cn';
import { CodeDisplay } from '../components/CodeDisplay';

type UsersResponse = { users: AdminUser[]; total: number; limit: number; offset: number };
type Patch = Partial<Pick<AdminUser, 'role' | 'is_pro' | 'is_active'>>;
const LIMIT = 25;
const columnHelper = createAdminColumnHelper<AdminUser>();

export default function AdminUsers() {
  const currentUserId = useAuthStore((state) => state.user?.id);
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const [busy, setBusy] = useState('');
  const [actionError, setActionError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [createdParentId, setCreatedParentId] = useState('');

  const query = new URLSearchParams({ limit: String(LIMIT), offset: String(offset) });
  if (search) query.set('search', search);
  const { data, setData, error, loading, reload } = useAdminResource<UsersResponse>(
    `${API_ENDPOINTS.admin.users}?${query}`,
    isValidUsersResponse,
    normalizeUsersResponse
  );

  const change = async (user: AdminUser, patch: Patch, confirmText: string) => {
    if (!(await confirmAction({ title: 'Confirmar cambio', description: confirmText, confirmLabel: 'Aplicar' }))) return;
    setBusy(user.id);
    setActionError('');
    try {
      const res = await api.patch<{ user: AdminUser }>(API_ENDPOINTS.admin.user(user.id), patch);
      setData((current) =>
        current ? { ...current, users: current.users.map((u) => (u.id === user.id ? normalizeAdminUser(res.data.user) : u)) } : current
      );
      notify.success('Usuario actualizado', user.email);
    } catch (err) {
      setActionError(notifyFromError(err, 'No se pudo actualizar el usuario'));
      reload();
    } finally {
      setBusy('');
    }
  };

  const applySearch = () => {
    setOffset(0);
    setSearch(input.trim());
  };

  const columns: AdminColumnDef<AdminUser>[] = [
    columnHelper.accessor((user) => user.display_name || user.email, {
      id: 'user',
      header: ({ column }) => <AdminColumnHeader column={column} title="Usuario" />,
      meta: { label: 'Usuario' },
      cell: ({ row }) => (
        <div className="flex flex-col">
          <CellTooltip label={row.original.display_name || row.original.email}>
            <strong className="font-medium text-foreground">{row.original.display_name || row.original.email}</strong>
          </CellTooltip>
          <CellTooltip label={row.original.email} className="text-xs text-muted-foreground">
            {row.original.email}
          </CellTooltip>
        </div>
      ),
    }),
    columnHelper.accessor('parent_id', {
      header: ({ column }) => <AdminColumnHeader column={column} title="Parent ID" />,
      meta: { label: 'Parent ID' },
      cell: ({ getValue }) => <CodeDisplay code={getValue()} />,
    }),
    columnHelper.accessor('is_pro', {
      header: ({ column }) => <AdminColumnHeader column={column} title="Plan" />,
      meta: { label: 'Plan' },
      cell: ({ row }) => <PlanBadge isPro={row.original.is_pro} />,
    }),
    columnHelper.accessor('is_active', {
      header: ({ column }) => <AdminColumnHeader column={column} title="Estado" />,
      meta: { label: 'Estado' },
      cell: ({ row }) => <ActiveBadge active={row.original.is_active} />,
    }),
    columnHelper.accessor('role', {
      header: ({ column }) => <AdminColumnHeader column={column} title="Rol" />,
      meta: { label: 'Rol' },
      cell: ({ row }) => <RoleBadge role={row.original.role} />,
    }),
    columnHelper.accessor((user) => user.devices_count ?? 0, {
      id: 'devices_count',
      header: ({ column }) => <AdminColumnHeader column={column} title="Disp." />,
      meta: { label: 'Disp.' },
    }),
    columnHelper.accessor('last_login_at', {
      header: ({ column }) => <AdminColumnHeader column={column} title="Último acceso" />,
      meta: { label: 'Último acceso' },
      cell: ({ row }) => <span className="text-muted-foreground">{formatDate(row.original.last_login_at)}</span>,
    }),
    columnHelper.display({
      id: 'actions',
      header: 'Acciones',
      meta: { label: 'Acciones' },
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => {
        const user = row.original;
        const self = user.id === currentUserId;
        const disabled = busy === user.id;
        return (
          <div className="flex flex-wrap gap-1">
            <IconActionButton
              variant="outline"
              label={user.is_pro ? 'Quitar Pro' : 'Hacer Pro'}
              className={cn(
                "relative transition-all duration-200 ease-out font-semibold text-white",
                "ring-1 ring-inset active:scale-[0.98] active:brightness-95 active:shadow-md",
                !user.is_pro
                  ? [
                    // Premium dorado
                    "bg-radial-[at_100%_0%]! from-white from-0% via-yellow-400 via-40% to-yellow-700 to-100%",
                    "shadow-lg shadow-yellow-950/40 ring-white/25",
                    "hover:brightness-110 hover:shadow-xl hover:shadow-yellow-900/50 hover:ring-white/40",
                  ]
                  : [
                    // Premium rojo
                    "bg-radial-[at_100%_0%]! from-white from-0% via-red-400 via-40% to-red-700 to-100%",
                    "shadow-lg shadow-red-950/40 ring-white/25",
                    "hover:brightness-110 hover:shadow-xl hover:shadow-red-900/50 hover:ring-white/40",
                  ]
              )}
              disabled={disabled}
              onClick={() => change(user, { is_pro: !user.is_pro }, `¿${user.is_pro ? 'Quitar el plan Pro' : 'Hacer Pro'} a ${user.email}?`)}
            >
              <Crown size={14} />
            </IconActionButton>
            <IconActionButton
              variant="outline"
              label={user.is_active ? 'Bloquear' : 'Desbloquear'}
              disabled={disabled || self}
              onClick={() => change(user, { is_active: !user.is_active }, `¿${user.is_active ? 'Bloquear' : 'Desbloquear'} la cuenta de ${user.email}?`)}
            >
              {user.is_active ? <Lock size={14} /> : <Unlock size={14} />}
            </IconActionButton>
            <IconActionButton
              variant="ghost"
              label="Cambiar rol"
              disabled={disabled || self}
              onClick={() => change(user, { role: user.role === 'admin' ? 'usuario' : 'admin' }, `¿Cambiar el rol de ${user.email} a ${user.role === 'admin' ? 'usuario' : 'administrador'}?`)}
            >
              <UserCog size={14} />
            </IconActionButton>
          </div>
        );
      },
    }),
  ];

  return (
    <div className="flex flex-col gap-4">
      {actionError && <AdminError message={actionError} />}
      {createdParentId && (
        <div className="flex flex-wrap items-center gap-3">
          <AdminNotice message="Usuario creado. Parent ID generado (se muestra una sola vez): compártelo con el tutor para vincular dispositivos." />
          <CodeDisplay code={createdParentId} />
        </div>
      )}
      <AdminPanel
        title="Usuarios"
        description="Planes Pro/Estándar y bloqueo de cuentas"
        action={
          <div className="flex items-center gap-2">
            <Input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter') applySearch(); }}
              placeholder="Buscar email o Parent ID"
              className="h-9 w-56 max-[560px]:w-36"
            />
            <Button variant="outline" size="sm" onClick={applySearch}><Search size={15} /> Buscar</Button>
            <IconActionButton
              variant="outline"
              size="icon-sm"
              label="Crear usuario"
              onClick={() => setCreateOpen(true)}
            >
              <Plus size={15} />
            </IconActionButton>
          </div>
        }
      >
        {loading && !data ? <AdminLoading /> : error && !data ? <AdminError message={error} /> : !data || data.users.length === 0 ? <EmptyAdmin>No hay usuarios que coincidan con la búsqueda.</EmptyAdmin> : (
          <AdminDataTable
            columns={columns}
            data={data.users}
            getRowId={(user) => user.id}
            filterColumn="user"
            filterPlaceholder="Filtrar usuarios…"
          />
        )}
        {data && <Pagination offset={data.offset} limit={data.limit} total={data.total} onPrev={() => setOffset(Math.max(0, offset - LIMIT))} onNext={() => setOffset(offset + LIMIT)} />}
      </AdminPanel>
      <AdminCreateUserDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={(_user, parentId) => {
          setCreatedParentId(parentId);
          setOffset(0);
          setInput('');
          setSearch('');
          reload();
        }}
      />
    </div>
  );
}
