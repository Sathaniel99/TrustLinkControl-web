import type { ReactNode } from 'react';
import { BrandLogo } from '@/components/brand/BrandLogo';

export function AuthShell({ titleId, title, subtitle, children, footer }: { titleId: string; title: string; subtitle: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="relative isolate grid min-h-svh place-items-center overflow-hidden bg-[linear-gradient(180deg,#eef7ff_0%,#f8fbff_45%,#f3f7fb_100%)] px-5 py-8 text-foreground">
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 left-[-8%] -z-10 h-[320px] w-[320px] rounded-full bg-[#dceefb] blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute top-[20%] right-[-6%] -z-10 h-[280px] w-[280px] rounded-full bg-[#fdeecf] blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute bottom-[-10%] left-[30%] -z-10 h-[260px] w-[260px] rounded-full bg-[#dff6ee] blur-3xl" />
      <main
        className="w-full max-w-[440px] rounded-[28px] border border-border bg-card/95 p-7 shadow-[0_20px_50px_rgba(31,59,92,0.10)] backdrop-blur max-[640px]:rounded-3xl max-[640px]:px-5 max-[640px]:py-6"
        aria-labelledby={titleId}
      >
        <div className="mb-4 flex justify-center">
          <div className="rounded-2xl bg-[#eef6ff] p-3 ring-1 ring-[#d7e8f8] dark:bg-[#1a3250] dark:ring-[#2b4a6a]">
            <BrandLogo className="h-10 w-auto" />
          </div>
        </div>

        <header className="mb-6 text-center">
          <p className="mb-2 inline-flex items-center rounded-full bg-[#eaf5ff] px-3 py-1 text-xs font-semibold text-[#3b82c4] ring-1 ring-[#d7e8f8]">
            Espacio familiar seguro
          </p>
          <h1 id={titleId} className="mt-2 text-[2rem] font-bold leading-[1.15] tracking-[-0.02em] text-[#1f3b5c]">
            {title}
          </h1>
          <p className="mt-2 text-[0.98rem] text-muted-foreground">{subtitle}</p>
        </header>

        {children}

        {footer ? <footer className="mt-5 text-center text-muted-foreground">{footer}</footer> : null}
      </main>
    </div>
  );
}
