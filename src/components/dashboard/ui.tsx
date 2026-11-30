import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { CardDescription, CardTitle } from '@/components/ui/card';
import { toneStyles } from '@/components/dashboard/dashboard-tokens';
import type { Tone } from '@/components/dashboard/dashboard-tokens';

export function IconTile({ tone = 'mint', className, children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return <span className={cn('grid shrink-0 place-items-center rounded-lg', toneStyles[tone], className)}>{children}</span>;
}

export function PageHeader({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start justify-between gap-3 max-[560px]:gap-3 sm:flex-row sm:items-end sm:gap-5">
      <div className="min-w-0">
        <p className="mb-[7px] text-sm font-bold uppercase tracking-widest text-muted-foreground">{eyebrow}</p>
        <h2 className="text-3xl font-semibold leading-tight tracking-tight text-foreground">{title}</h2>
        <p className="mt-[7px] text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}

/** Aliases ligeros sobre CardTitle/CardDescription de shadcn con los estilos del panel. */
export function PanelTitle({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <CardTitle className={cn('text-lg font-semibold tracking-tight text-foreground', className)} {...props}>{children}</CardTitle>;
}

export function PanelDescription({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <CardDescription className={cn('mt-1 text-base text-muted-foreground', className)} {...props}>{children}</CardDescription>;
}
