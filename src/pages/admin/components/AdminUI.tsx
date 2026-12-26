import type { ReactNode } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button, type ButtonProps } from '@/components/ui/button';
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
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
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
      <AlertTitle className="text-destructive">Error</AlertTitle>
      <AlertDescription className="text-destructive">{message}</AlertDescription>
    </Alert>
  );
}

/** Aviso persistente de estado (éxito o error) basado en el Alert de shadcn. */
export function AdminNotice({ message, kind = 'ok' }: { message: string; kind?: 'ok' | 'error' }) {
  const destructive = kind === 'error';
  return (
    <Alert
      variant={destructive ? 'destructive' : 'default'}
      className={cn(
        'rounded-lg p-3 text-sm',
        destructive
          ? 'border border-destructive/30 bg-destructive/10 text-destructive'
          : 'border border-emerald-800/30 bg-emerald-50/95 text-emerald-900 dark:border-emerald-400/30 dark:bg-emerald-950/60 dark:text-emerald-100'
      )}
    >
      <AlertDescription className={destructive ? 'text-destructive' : 'text-emerald-900 dark:text-emerald-100'}>
        {message}
      </AlertDescription>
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

/**
 * Botón de acción de tabla: solo icono, con su etiqueta en un tooltip
 * (`aria-label` para lectores de pantalla). Si está deshabilitado, el tooltip
 * se ancla a un contenedor para que la razón siga siendo visible al pasar el cursor.
 */
export function IconActionButton({
  label,
  disabled,
  children,
  className,
  size = 'icon-sm',
  ...props
}: Omit<ButtonProps, 'aria-label' | 'size'> & { label: string; size?: ButtonProps['size'] }) {
  const button = (
    <Button
      {...props}
      size={size}
      disabled={disabled}
      aria-label={label}
      className={cn(size === 'icon-sm' && 'size-8', className)}
    >
      {children}
    </Button>
  );

  return (
    <Tooltip>
      {disabled ? (
        <TooltipTrigger render={<span className="inline-flex" />}>
          {button}
        </TooltipTrigger>
      ) : (
        <TooltipTrigger render={button} />
      )}
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/** Tooltip de texto para celdas o encabezados truncados de las tablas de admin. */
export function CellTooltip({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger render={<span className={cn('block truncate', className)} />}>
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
