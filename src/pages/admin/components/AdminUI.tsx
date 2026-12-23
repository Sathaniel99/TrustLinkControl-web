import type { ReactNode } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { adminCardGradientClass, panelCardClass, panelCardContentClass, panelCardHeaderClass } from '@/components/ui/panel-styles';
import { Empty, EmptyDescription } from '@/components/ui/empty';
import {
  Pagination as ShadcnPagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

export function AdminLoading() {
  return (
    <div className="flex min-h-[180px] items-center justify-center gap-2 text-muted-foreground">
      <Spinner className="size-[18px]" /> Cargando…
    </div>
  );
}

export function AdminError({ message }: { message: string }) {
  return (
    <Alert variant="destructive" className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
      <AlertDescription className="text-destructive">{message}</AlertDescription>
    </Alert>
  );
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
    <Card className={cn(panelCardClass, adminCardGradientClass)}>
      <CardHeader className={panelCardHeaderClass}>
        <div className="min-w-0">
          <CardTitle className="font-heading text-lg font-semibold tracking-tight text-foreground">{title}</CardTitle>
          <CardDescription className="mt-1 text-sm text-muted-foreground">{description}</CardDescription>
        </div>
        {action && <CardAction className="self-center justify-self-end">{action}</CardAction>}
      </CardHeader>
      <CardContent className={panelCardContentClass}>{children}</CardContent>
    </Card>
  );
}

export function Pagination({ offset, limit, total, onPrev, onNext }: { offset: number; limit: number; total: number; onPrev: () => void; onNext: () => void }) {
  const hasPrev = offset > 0;
  const hasNext = offset + limit < total;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 text-sm text-muted-foreground">
      <span>{total ? `${offset + 1}–${Math.min(offset + limit, total)} de ${total}` : 'Sin resultados'}</span>
      <ShadcnPagination className="mx-0 w-auto justify-end">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              text="Anterior"
              aria-disabled={!hasPrev}
              className={cn('[&_span]:block', !hasPrev && 'pointer-events-none opacity-50')}
              onClick={hasPrev ? onPrev : undefined}
            />
          </PaginationItem>
          <PaginationItem>
            <PaginationNext
              text="Siguiente"
              aria-disabled={!hasNext}
              className={cn('[&_span]:block', !hasNext && 'pointer-events-none opacity-50')}
              onClick={hasNext ? onNext : undefined}
            />
          </PaginationItem>
        </PaginationContent>
      </ShadcnPagination>
    </div>
  );
}

export function EmptyAdmin({ children }: { children: ReactNode }) {
  return (
    <Empty className="min-h-[150px] rounded-none border-0 p-4 text-base text-muted-foreground">
      <EmptyDescription className="text-base">{children}</EmptyDescription>
    </Empty>
  );
}
