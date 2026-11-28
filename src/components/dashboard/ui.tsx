import type { ButtonHTMLAttributes, ElementType, HTMLAttributes, ReactNode } from 'react';
import { ArrowRight, Check, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toneStyles } from './dashboard-tokens';
import type { Tone } from './dashboard-tokens';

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

export function DemoNotice({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex min-h-[42px] items-center gap-[10px] rounded-[9px] border border-[color-mix(in_srgb,var(--chart-2)_21%,var(--border))] bg-[color-mix(in_srgb,var(--chart-2)_9%,var(--card))] px-3 py-[9px] text-base leading-relaxed text-muted-foreground" role="status">
      <IconTile tone="blue" className="h-6 w-6"><ShieldCheck size={17} /></IconTile>
      <span className="min-w-0 flex-1">{children}</span>
      {action}
    </div>
  );
}

export function PrimaryButton({ className, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <Button className={cn('inline-flex h-[37px] items-center justify-center gap-2 rounded-lg border border-transparent px-[13px] text-base font-semibold text-primary-foreground shadow-none hover:brightness-110', className)} {...props}>
      {children}
    </Button>
  );
}

export function SecondaryButton({ className, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <Button variant="outline" className={cn('inline-flex min-h-[33px] items-center justify-center gap-2 rounded-lg border-border bg-card px-[13px] text-sm font-medium text-foreground shadow-none hover:bg-muted', className)} {...props}>
      {children}
    </Button>
  );
}

export function TextLink({ className, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={cn('inline-flex items-center gap-[6px] border-0 bg-transparent text-base text-[color:var(--primary)] hover:underline', className)} {...props}>
      {children}
    </button>
  );
}

export function SelectChip({ children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className="inline-flex min-h-[29px] items-center gap-[9px] rounded-[7px] border border-border bg-card px-[9px] text-sm text-muted-foreground" {...props}>
      {children}
    </button>
  );
}

export function Panel({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <Card className={cn('min-w-0 rounded-[11px] border border-border bg-card !shadow-none', className)} {...props}>{children}</Card>;
}

export function PanelHeader({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <CardHeader className={cn('flex min-h-[59px] flex-row items-center justify-between space-y-0 gap-[14px] px-[17px] pb-[5px] pt-[15px]', className)} {...props}>
      {children}
    </CardHeader>
  );
}

export function PanelTitle({ className, children, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <CardTitle className={cn('text-lg font-semibold tracking-tight text-foreground', className)} {...props}>{children}</CardTitle>;
}

export function PanelDescription({ className, children, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <CardDescription className={cn('mt-1 text-base text-muted-foreground', className)} {...props}>{children}</CardDescription>;
}

export function PanelActionHeader({ title, description, action, className }: { title: ReactNode; description: ReactNode; action: ReactNode; className?: string }) {
  return (
    <PanelHeader className={className}>
      <div className="min-w-0"><PanelTitle>{title}</PanelTitle><PanelDescription>{description}</PanelDescription></div>
      {action}
    </PanelHeader>
  );
}

export function PanelBody({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <CardContent className={cn('px-[17px] pb-[17px] pt-3', className)} {...props}>{children}</CardContent>;
}

export function StatCard({ label, value, note, icon: Icon, tone }: { label: string; value: string; note: string; icon: ElementType; tone: Tone }) {
  return (
    <article className="min-w-0 rounded-[11px] border border-border bg-card p-4 pb-[14px] max-[560px]:p-3">
      <IconTile tone={tone} className="mb-3 h-[31px] w-[31px] rounded-lg"><Icon size={17} strokeWidth={1.8} /></IconTile>
      <p className="overflow-hidden text-ellipsis whitespace-nowrap text-base text-muted-foreground">{label}</p>
      <strong className="mt-[5px] block text-2xl font-semibold tracking-tight text-foreground">{value}</strong>
      <span className="mt-2 flex items-center gap-1 text-sm text-muted-foreground"><Check size={13} className="text-[color:var(--primary)]" /> {note}</span>
    </article>
  );
}

export function StatusPill({ online }: { online: boolean }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-[6px] rounded-[20px] border border-border px-2 py-[5px] text-sm text-muted-foreground">
      <i className={cn('h-[6px] w-[6px] rounded-full', online ? 'bg-[color:var(--primary)]' : 'bg-muted-foreground')} />
      {online ? 'En línea' : 'Desconectado'}
    </span>
  );
}

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn('h-[7px] overflow-hidden rounded-lg bg-muted', className)}>
      <span className="block h-full rounded-[inherit] bg-[color:var(--primary)]" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function ToggleRow({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <div className="flex min-h-[60px] items-center justify-between gap-[15px] border-b border-border py-[11px] last:border-b-0">
      <div className="flex min-w-0 flex-col gap-[5px]">
        <strong className="text-base font-semibold text-foreground">{label}</strong>
        <span className="text-sm leading-[1.45] text-muted-foreground">{description}</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn('inline-flex h-5 w-[34px] shrink-0 items-center rounded-[20px] border border-border bg-muted p-[2px] transition-colors', checked && 'border-[color:var(--primary)] bg-[color:var(--primary)]')}
      >
        <span className={cn('h-[14px] w-[14px] rounded-full bg-[#9aa8bb] transition-transform', checked && 'translate-x-[14px] bg-white')} />
      </button>
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="flex min-h-[150px] flex-col items-center justify-center gap-2 text-center text-base text-muted-foreground">{children}</div>;
}

export function SectionNote({ children }: { children: ReactNode }) {
  return <p className="flex items-center gap-[7px] text-sm leading-relaxed text-muted-foreground"><ShieldCheck size={14} className="shrink-0 text-[color:var(--primary)]" /> {children}</p>;
}

export function MoreLink({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return <TextLink onClick={onClick}>{children} <ArrowRight size={14} /></TextLink>;
}
