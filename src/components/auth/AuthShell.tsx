import type { ReactNode } from 'react';
import { ShieldCheck } from 'lucide-react';

export function AuthShell({ titleId, title, subtitle, children, footer }: { titleId: string; title: string; subtitle: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="relative isolate grid min-h-svh place-items-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_0%,#15213a_0%,var(--background)_58%)] px-5 py-8 text-foreground">
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[300px] w-[min(70vw,800px)] animate-aurora-drift rounded-full bg-[linear-gradient(110deg,#36c9a0_2%,#4387d7_48%,#8067df_100%)] opacity-20 blur-[85px] max-[640px]:w-[110vw] motion-reduce:animate-none" />
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 left-[20%] -z-10 h-[250px] w-[min(45vw,520px)] animate-aurora-wave rounded-full bg-[linear-gradient(100deg,#6de0b7,#547be3_65%,#aa69dc)] opacity-[.16] blur-[85px] motion-reduce:animate-none" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-[.14] [background-image:radial-gradient(currentColor_.65px,transparent_.65px)] [background-size:24px_24px] [mask-image:linear-gradient(to_bottom,transparent,#000_48%,transparent)]" />

      <section className="w-full max-w-[420px] rounded-[calc(var(--radius)+4px)] border border-border bg-[color-mix(in_srgb,var(--card)_96%,transparent)] p-[30px] shadow-[0_16px_48px_#03071222] backdrop-blur-xl max-[640px]:p-5" aria-labelledby={titleId}>
        <div className="mx-auto mb-7 flex w-fit items-center gap-[10px] text-lg font-semibold tracking-tight">
          <span className="grid h-[34px] w-[34px] place-items-center rounded-[9px] bg-[linear-gradient(145deg,#498c98,#5376bd_62%,#795ec2)] text-white"><ShieldCheck size={21} strokeWidth={2.2} /></span>
          <span>AirDroid <strong className="font-medium text-muted-foreground">Propio</strong></span>
        </div>

        <header className="mb-6 text-center">
          <h1 id={titleId} className="text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-[7px] text-base text-muted-foreground">{subtitle}</p>
        </header>

        {children}
        {footer}
      </section>
    </div>
  );
}
