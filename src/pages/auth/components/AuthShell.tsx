import type { ReactNode } from 'react';
import { BrandLogo } from '@/components/brand/BrandLogo';

export function AuthShell({ titleId, title, subtitle, children, footer }: { titleId: string; title: string; subtitle: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="grid min-h-svh place-items-center bg-background px-4 py-8 text-foreground sm:px-6">
      <main className="w-full max-w-md rounded-2xl border border-border bg-card p-6 sm:p-7" aria-labelledby={titleId}>
        <div className="mb-5">
          <BrandLogo className="h-9 w-auto" />
        </div>

        <header className="mb-6">
          <h1 id={titleId} className="font-heading text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{subtitle}</p>
        </header>

        {children}

        {footer ? <footer className="mt-5 border-t border-border pt-4 text-sm text-muted-foreground">{footer}</footer> : null}
      </main>
    </div>
  );
}
