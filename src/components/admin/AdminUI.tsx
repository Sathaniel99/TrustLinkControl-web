import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight, LoaderCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState, Panel, PanelBody, PanelDescription, PanelHeader, PanelTitle } from '@/components/dashboard/ui';

export function AdminLoading() {
  return <div className="flex min-h-[180px] items-center justify-center gap-2 text-muted-foreground"><LoaderCircle size={18} className="animate-spin" /> Cargando…</div>;
}

export function AdminError({ message }: { message: string }) {
  return <Panel><PanelBody><div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{message}</div></PanelBody></Panel>;
}

export function PlanBadge({ isPro }: { isPro: boolean }) {
  return <Badge variant={isPro ? 'default' : 'secondary'}>{isPro ? 'Pro' : 'Estándar'}</Badge>;
}

export function ActiveBadge({ active }: { active: boolean }) {
  return <Badge variant={active ? 'success' : 'destructive'}>{active ? 'Activo' : 'Bloqueado'}</Badge>;
}

export function RoleBadge({ role }: { role: 'usuario' | 'admin' }) {
  return <Badge variant={role === 'admin' ? 'default' : 'outline'}>{role === 'admin' ? 'Admin' : 'Usuario'}</Badge>;
}

export function StatusBadge({ status, online }: { status: string; online?: boolean }) {
  const revoked = status === 'revoked';
  return (
    <Badge variant={revoked ? 'destructive' : online ? 'success' : 'secondary'}>
      {revoked ? 'Revocado' : online ? 'En línea' : 'Desconectado'}
    </Badge>
  );
}

export function AdminPanel({ title, description, action, children }: { title: string; description: string; action?: ReactNode; children: ReactNode }) {
  return (
    <Panel>
      <PanelHeader>
        <div className="min-w-0"><PanelTitle>{title}</PanelTitle><PanelDescription>{description}</PanelDescription></div>
        {action}
      </PanelHeader>
      <PanelBody>{children}</PanelBody>
    </Panel>
  );
}

export function Pagination({ offset, limit, total, onPrev, onNext }: { offset: number; limit: number; total: number; onPrev: () => void; onNext: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 text-sm text-muted-foreground">
      <span>{total ? `${offset + 1}–${Math.min(offset + limit, total)} de ${total}` : 'Sin resultados'}</span>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={offset <= 0} onClick={onPrev}><ChevronLeft size={14} /> Anterior</Button>
        <Button variant="outline" size="sm" disabled={offset + limit >= total} onClick={onNext}>Siguiente <ChevronRight size={14} /></Button>
      </div>
    </div>
  );
}

export function EmptyAdmin({ children }: { children: ReactNode }) {
  return <EmptyState>{children}</EmptyState>;
}
