import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { CardDescription, CardTitle } from '@/components/ui/card';
import { iconTileToneStyles } from '@/components/dashboard/dashboard-tokens';
import type { Tone } from '@/components/dashboard/dashboard-tokens';

export function IconTile({ tone = 'mint', className, children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return <span className={cn('grid shrink-0 place-items-center rounded-lg', iconTileToneStyles[tone], className)}>{children}</span>;
}

export function PageHeader({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end sm:gap-5">
      <div className="min-w-0">
        <p className="text-sm font-medium text-muted-foreground">{eyebrow}</p>
        <h2 className="mt-1 font-heading text-3xl font-semibold tracking-tight">{title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}

/** Aliases ligeros sobre CardTitle/CardDescription de shadcn con los estilos del panel. */
export function PanelTitle({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <CardTitle className={cn('font-heading text-lg font-semibold tracking-tight text-foreground', className)} {...props}>{children}</CardTitle>;
}

export function PanelDescription({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <CardDescription className={cn('mt-1 text-sm text-muted-foreground', className)} {...props}>{children}</CardDescription>;
}
