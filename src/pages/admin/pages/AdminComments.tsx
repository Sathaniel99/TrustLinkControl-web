import { useMemo, useState } from 'react';
import { Archive, ArchiveRestore, CheckCheck, Copy, Eye, Mail, RotateCcw, Trash2, Undo2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAdminResource } from '@/hooks/useAdminResource';
import { formatDate } from '@/lib/format';
import { API_ENDPOINTS } from '@/lib/endpoints';
import { notify, notifyFromError } from '@/lib/notifications';
import { confirmAction } from '@/store/confirm';
import api from '@/services/http/client';
import type { LandingComment, LandingCommentStatus, LandingCommentsResponse } from '@/types/api/admin';
import { AdminColumnHeader, AdminDataTable } from '@/pages/admin/components/AdminDataTable';
import { createAdminColumnHelper, type AdminColumnDef } from '@/pages/admin/components/AdminTableConfig';
import { AdminError, AdminLoading, AdminPanel, CellTooltip, EmptyAdmin, IconActionButton, Pagination } from '@/pages/admin/components/AdminUI';

const LIMIT = 25;
const columnHelper = createAdminColumnHelper<LandingComment>();

const STATUS_LABEL: Record<LandingCommentStatus, string> = {
  nuevo: 'No visto',
  visto: 'Visto',
  archivado: 'Archivado',
};

function StatusBadge({ status }: { status: LandingCommentStatus }) {
  const variant = status === 'nuevo' ? 'default' : status === 'visto' ? 'success' : 'secondary';
  return <Badge variant={variant}>{STATUS_LABEL[status]}</Badge>;
}

function isLandingCommentsResponse(value: unknown): value is LandingCommentsResponse {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  const counts = v.counts as Record<string, unknown> | undefined;
  return Array.isArray(v.comments)
    && typeof v.total === 'number'
    && typeof v.limit === 'number'
    && typeof v.offset === 'number'
    && typeof counts === 'object' && counts !== null
    && typeof (counts as Record<string, unknown>).nuevo === 'number'
    && typeof (counts as Record<string, unknown>).visto === 'number'
    && typeof (counts as Record<string, unknown>).archivado === 'number';
}

export default function AdminComments() {
  const [status, setStatus] = useState<LandingCommentStatus>('nuevo');
  const [offset, setOffset] = useState(0);
  const [filter, setFilter] = useState('');
  const [busy, setBusy] = useState('');
  const [actionError, setActionError] = useState('');
  const [detail, setDetail] = useState<LandingComment | null>(null);

  const { data, error, loading, reload } = useAdminResource<LandingCommentsResponse>(
    API_ENDPOINTS.admin.landingComments({ status, limit: LIMIT, offset }),
    isLandingCommentsResponse,
  );

  const rows = useMemo(() => {
    const list = data?.comments ?? [];
    const q = filter.trim().toLowerCase();
    if (!q) return list;
    return list.filter((c) => `${c.name} ${c.email} ${c.message}`.toLowerCase().includes(q));
  }, [data?.comments, filter]);

  const counts = data?.counts ?? { nuevo: 0, visto: 0, archivado: 0 };

  const changeStatus = async (comment: LandingComment, next: LandingCommentStatus, successMessage: string) => {
    setBusy(comment.id);
    setActionError('');
    try {
      await api.patch(API_ENDPOINTS.admin.landingComment(comment.id), { status: next });
      notify.success(successMessage, comment.email);
      if (detail?.id === comment.id) setDetail({ ...detail, status: next, visto_at: next === 'visto' ? (detail.visto_at || new Date().toISOString()) : null });
      reload();
    } catch (err) {
      setActionError(notifyFromError(err, 'No se pudo actualizar el comentario'));
    } finally {
      setBusy('');
    }
  };

  const remove = async (comment: LandingComment) => {
    if (!(await confirmAction({
      title: 'Eliminar comentario',
      description: `Se eliminará el comentario de ${comment.email}. Esta acción no se puede deshacer.`,
      confirmLabel: 'Eliminar',
      destructive: true,
    }))) return;
    setBusy(comment.id);
    setActionError('');
    try {
      await api.delete(API_ENDPOINTS.admin.landingComment(comment.id));
      notify.success('Comentario eliminado', comment.email);
      if (detail?.id === comment.id) setDetail(null);
      reload();
    } catch (err) {
      setActionError(notifyFromError(err, 'No se pudo eliminar el comentario'));
    } finally {
      setBusy('');
    }
  };

  const copyEmail = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      notify.success('Email copiado', email);
    } catch {
      notify.error('No se pudo copiar el email');
    }
  };

  const columns: AdminColumnDef<LandingComment>[] = [
    columnHelper.accessor('created_at', {
      header: ({ column }) => <AdminColumnHeader column={column} title="Fecha" />,
      meta: { label: 'Fecha' },
      cell: ({ row }) => <span className="whitespace-nowrap text-muted-foreground">{formatDate(row.original.created_at)}</span>,
    }),
    columnHelper.accessor('name', {
      header: ({ column }) => <AdminColumnHeader column={column} title="Nombre" />,
      meta: { label: 'Nombre' },
      cell: ({ getValue }) => (
        <CellTooltip label={getValue()} className="max-w-[170px] font-medium text-foreground">
          {getValue()}
        </CellTooltip>
      ),
    }),
    columnHelper.accessor('email', {
      header: ({ column }) => <AdminColumnHeader column={column} title="Email" />,
      meta: { label: 'Email' },
      cell: ({ getValue }) => (
        <CellTooltip label={getValue()} className="max-w-[220px] text-muted-foreground">
          {getValue()}
        </CellTooltip>
      ),
    }),
    columnHelper.accessor('message', {
      header: ({ column }) => <AdminColumnHeader column={column} title="Comentario" />,
      meta: { label: 'Comentario' },
      enableSorting: false,
      cell: ({ getValue }) => (
        <CellTooltip label={getValue()} className="max-w-[360px] text-muted-foreground">
          {getValue()}
        </CellTooltip>
      ),
    }),
    columnHelper.accessor('status', {
      header: ({ column }) => <AdminColumnHeader column={column} title="Estado" />,
      meta: { label: 'Estado' },
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    }),
    columnHelper.display({
      id: 'actions',
      header: () => <div className="text-right">Acciones</div>,
      meta: { label: 'Acciones' },
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => {
        const c = row.original;
        const disabled = busy === c.id;
        return (
          <div className="flex items-center justify-end gap-1 whitespace-nowrap">
            <IconActionButton variant="outline" label="Ver detalle" disabled={disabled} onClick={() => setDetail(c)}>
              <Eye size={14} />
            </IconActionButton>
            <IconActionButton variant="outline" label="Copiar email" disabled={disabled} onClick={() => void copyEmail(c.email)}>
              <Copy size={14} />
            </IconActionButton>
            {c.status !== 'visto' && (
              <IconActionButton variant="outline" label="Marcar visto" disabled={disabled} onClick={() => void changeStatus(c, 'visto', 'Marcado como visto')}>
                <CheckCheck size={14} />
              </IconActionButton>
            )}
            {c.status !== 'nuevo' && (
              <IconActionButton variant="outline" label="Marcar no visto" disabled={disabled} onClick={() => void changeStatus(c, 'nuevo', 'Marcado como no visto')}>
                <Undo2 size={14} />
              </IconActionButton>
            )}
            {c.status !== 'archivado' ? (
              <IconActionButton variant="outline" label="Archivar" disabled={disabled} onClick={() => void changeStatus(c, 'archivado', 'Comentario archivado')}>
                <Archive size={14} />
              </IconActionButton>
            ) : (
              <IconActionButton variant="outline" label="Restaurar" disabled={disabled} onClick={() => void changeStatus(c, 'nuevo', 'Comentario restaurado')}>
                <ArchiveRestore size={14} />
              </IconActionButton>
            )}
          </div>
        );
      },
    }),
  ];

  return (
    <div className="flex flex-col gap-4">
      {actionError && <AdminError message={actionError} />}
      <AdminPanel
        title="Comentarios del landing"
        description="Recomendaciones recibidas desde #contacto. Privados del equipo."
        action={
          <div className="flex items-center gap-2">
            <Input
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="Filtrar en esta página"
              aria-label="Filtrar comentarios"
              className="h-9 w-56 max-[560px]:w-36"
            />
            <Button variant="outline" size="sm" onClick={() => reload()}>Recargar</Button>
          </div>
        }
      >
        <Tabs
          value={status}
          onValueChange={(value) => {
            setStatus(value as LandingCommentStatus);
            setOffset(0);
            setFilter('');
          }}
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <TabsList variant="line" className="w-full justify-start border-b border-border sm:w-auto sm:min-w-[420px]">
              <TabsTrigger value="nuevo">
                No vistos
                <Badge variant="secondary" className="ml-1.5 px-1.5 py-0 text-[11px] tabular-nums">{counts.nuevo}</Badge>
              </TabsTrigger>
              <TabsTrigger value="archivado">
                Archivados
                <Badge variant="secondary" className="ml-1.5 px-1.5 py-0 text-[11px] tabular-nums">{counts.archivado}</Badge>
              </TabsTrigger>
              <TabsTrigger value="visto">
                Vistos
                <Badge variant="secondary" className="ml-1.5 px-1.5 py-0 text-[11px] tabular-nums">{counts.visto}</Badge>
              </TabsTrigger>
            </TabsList>
            <span className="text-xs text-muted-foreground">
              {rows.length} {rows.length === 1 ? 'resultado' : 'resultados'} en esta página
            </span>
          </div>

          {loading && !data ? (
            <AdminLoading />
          ) : error && !data ? (
            <AdminError message={error} />
          ) : rows.length === 0 ? (
            <EmptyAdmin>
              {filter.trim() ? 'No hay comentarios que coincidan con el filtro.' : 'No hay comentarios en esta pestaña.'}
            </EmptyAdmin>
          ) : (
            <AdminDataTable
              columns={columns}
              data={rows}
              getRowId={(row) => row.id}
              minWidth="min-w-[920px]"
            />
          )}

          {data && (
            <Pagination
              offset={data.offset}
              limit={data.limit}
              total={data.total}
              onPrev={() => setOffset(Math.max(0, offset - LIMIT))}
              onNext={() => setOffset(offset + LIMIT)}
            />
          )}
        </Tabs>
      </AdminPanel>

      <Dialog open={detail !== null} onOpenChange={(open) => { if (!open) setDetail(null); }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Comentario del landing</DialogTitle>
            <DialogDescription>Detalle privado. No se publica en la landing.</DialogDescription>
          </DialogHeader>
          {detail && (
            <div className="flex flex-col gap-4 text-sm">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Nombre</div>
                  <div className="mt-1 text-foreground">{detail.name}</div>
                </div>
                <div>
                  <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Email</div>
                  <div className="mt-1 text-foreground break-all">{detail.email}</div>
                </div>
                <div>
                  <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Fecha</div>
                  <div className="mt-1 text-foreground">{formatDate(detail.created_at)}</div>
                </div>
                <div>
                  <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Estado</div>
                  <div className="mt-1"><StatusBadge status={detail.status} /></div>
                </div>
              </div>
              <div>
                <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Comentario</div>
                <div className="mt-2 whitespace-pre-wrap rounded-lg border border-border bg-muted/30 p-3 text-foreground">
                  {detail.message}
                </div>
              </div>
            </div>
          )}
          <DialogFooter className="flex-wrap gap-2">
            {detail && (
              <>
                <Button variant="outline" onClick={() => void copyEmail(detail.email)}>
                  <Copy size={14} /> Copiar email
                </Button>
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={<a href={`mailto:${detail.email}?subject=${encodeURIComponent('Respuesta a tu comentario en TrustLink')}`} />}
                >
                  <Mail size={14} /> Responder
                </Button>
                {detail.status !== 'visto' && (
                  <Button variant="outline" disabled={busy === detail.id} onClick={() => void changeStatus(detail, 'visto', 'Marcado como visto')}>
                    <CheckCheck size={14} /> Marcar visto
                  </Button>
                )}
                {detail.status !== 'nuevo' && (
                  <Button variant="outline" disabled={busy === detail.id} onClick={() => void changeStatus(detail, 'nuevo', 'Marcado como no visto')}>
                    <RotateCcw size={14} /> Marcar no visto
                  </Button>
                )}
                {detail.status !== 'archivado' ? (
                  <Button variant="outline" disabled={busy === detail.id} onClick={() => void changeStatus(detail, 'archivado', 'Comentario archivado')}>
                    <Archive size={14} /> Archivar
                  </Button>
                ) : (
                  <Button variant="outline" disabled={busy === detail.id} onClick={() => void changeStatus(detail, 'nuevo', 'Comentario restaurado')}>
                    <ArchiveRestore size={14} /> Restaurar
                  </Button>
                )}
                <Button variant="destructive" disabled={busy === detail.id} onClick={() => void remove(detail)}>
                  <Trash2 size={14} /> Eliminar
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
