import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, FileText, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { ROUTES } from '@/app/route-paths';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  PRIVACY_SECTIONS,
  PRIVACY_UPDATED,
  TERMS_SECTIONS,
  TERMS_STORAGE_KEY,
  TERMS_UPDATED,
  TERMS_VERSION,
} from '@/pages/legal/terms-content';
import { ScrollSpy, ScrollSpyLink, ScrollSpyNav, ScrollSpySection, ScrollSpyViewport } from '@/components/ui/scroll-spy';

type Section = {
  id: string;
  title: string;
  tldr: string;
  body: JSX.Element;
};

const termSections = TERMS_SECTIONS as Section[];
const privacySections = PRIVACY_SECTIONS as Section[];

function SectionBlock({ section, index }: { section: Section; index: number }) {
  return (
    <article id={section.id} className="scroll-mt-28 rounded-2xl border border-border/70 bg-background/60 p-5 sm:p-6">
      <div className="flex items-start gap-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-semibold text-primary">
          {index + 1}
        </div>
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="text-[11px]">Sección {index + 1}</Badge>
          </div>
          <h3 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">{section.title}</h3>
          <p className="text-sm leading-relaxed text-primary/90">{section.tldr}</p>
        </div>
      </div>
      <Separator className="my-4" />
      <div className="text-sm leading-7 text-muted-foreground sm:text-[15px]">{section.body}</div>
    </article>
  );
}

function LegalDoc({ id, badge, title, description, updated, sections, icon: Icon }: { id: string; badge: string; title: string; description: string; updated: string; sections: Section[]; icon: typeof FileText }) {
  return (
    <ScrollSpySection value={id} className="scroll-mt-28">
      <Card className="border-border/70 bg-card/75 backdrop-blur-sm">
        <CardHeader className="gap-3 border-b border-border/60 pb-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <Badge variant="secondary" className="w-fit gap-1.5">
                <Icon className="size-3.5" />
                {badge}
              </Badge>
              <CardTitle className="font-heading text-2xl tracking-tight sm:text-3xl">{title}</CardTitle>
              <CardDescription className="max-w-3xl text-sm leading-7 sm:text-base">{description}</CardDescription>
            </div>
            <Badge variant="outline" className="h-7 px-3 text-xs text-muted-foreground">
              {updated}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 pt-6">
          {sections.map((section, index) => (
            <SectionBlock key={section.id} section={section} index={index} />
          ))}
        </CardContent>
      </Card>
    </ScrollSpySection>
  );
}

export function TermsPage() {
  const location = useLocation();
  const [acceptedVersion, setAcceptedVersion] = useState<string | null>(() => {
    try {
      return localStorage.getItem(TERMS_STORAGE_KEY);
    } catch {
      return null;
    }
  });

  const isAccepted = acceptedVersion === TERMS_VERSION;

  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.replace('#', '');
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [location.hash]);

  const handleAccept = () => {
    try {
      localStorage.setItem(TERMS_STORAGE_KEY, TERMS_VERSION);
    } catch {
      // ignore storage errors; still show local confirmation
    }
    setAcceptedVersion(TERMS_VERSION);
  };

  return (
    <div className="min-h-svh bg-[radial-gradient(ellipse_at_top,color-mix(in_srgb,var(--primary)_10%,transparent),transparent_55%),linear-gradient(to_bottom,var(--background),color-mix(in_srgb,var(--muted)_35%,var(--background)))] text-foreground">
      <ScrollSpy>
        <header className="sticky top-0 z-20 border-b border-border/70 bg-background/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <Link to={ROUTES.home} className="flex items-center gap-3" aria-label="Inicio de TrustLink Control">
              <BrandLogo className="h-8" />
            </Link>
            <Button variant="outline" size="sm" render={<Link to={ROUTES.home} />} nativeButton={false}>
              <ArrowLeft className="size-4" />
              Volver
            </Button>
          </div>
        </header>

        <ScrollSpyViewport>
          <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6 sm:py-12">
            <Card className="overflow-hidden border-border/70 bg-card/75 backdrop-blur-sm">
              <CardHeader className="gap-5 sm:p-8">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>Legal</Badge>
                  <Badge variant="outline">Versión {TERMS_VERSION}</Badge>
                </div>
                <div className="grid gap-6 lg:grid-cols-[1.4fr_0.9fr] lg:items-end">
                  <div className="space-y-4">
                    <CardTitle className="max-w-3xl font-heading text-3xl tracking-tight text-balance sm:text-4xl lg:text-5xl">
                      Términos y privacidad
                    </CardTitle>
                    <CardDescription className="max-w-2xl text-sm leading-7 sm:text-base">
                      Aquí encontrarás las condiciones de uso de TrustLink Control y cómo tratamos la información.
                      Queremos que sea claro, directo y fácil de consultar.
                    </CardDescription>
                    <ScrollSpyNav>
                      <div className="flex flex-wrap gap-2">
                        <ScrollSpyLink className="group/button inline-flex shrink-0 items-center justify-start rounded-xl border border-transparent bg-clip-padding text-sm font-semibold whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground" value="terminos" >
                          <FileText className="size-4" />
                          Términos y condiciones
                        </ScrollSpyLink>
                        <ScrollSpyLink className="group/button inline-flex shrink-0 items-center justify-start rounded-xl border border-border bg-clip-padding text-sm font-semibold whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:bg-transparent dark:hover:bg-input/30" value="privacidad" >
                          <ShieldCheck className="size-4" />
                          Privacidad
                        </ScrollSpyLink>
                      </div>
                    </ScrollSpyNav>
                  </div>

                  <Card size="sm" className="border-border/70 bg-background/70">
                    <CardContent className="grid gap-3 pt-0">
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="text-muted-foreground">Términos</span>
                        <span className="font-medium text-foreground">{TERMS_UPDATED.replace('Actualizado ', '')}</span>
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="text-muted-foreground">Privacidad</span>
                        <span className="font-medium text-foreground">{PRIVACY_UPDATED.replace('Actualizado ', '')}</span>
                      </div>
                      <Separator />
                      {isAccepted ? (
                        <div className="flex items-start gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                          <span>Versión {TERMS_VERSION} marcada como leída en este dispositivo.</span>
                        </div>
                      ) : (
                        <Button onClick={handleAccept} className="w-full">
                          Marcar términos como leídos
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </CardHeader>
            </Card>

            <LegalDoc
              id="terminos"
              badge="Documento 01"
              title="Términos y condiciones"
              description="Las reglas de uso de la plataforma, tu cuenta y la vinculación de dispositivos."
              updated={TERMS_UPDATED}
              sections={termSections}
              icon={FileText}
            />

            <div className="flex items-center gap-4" aria-hidden="true">
              <Separator className="flex-1" />
              <Badge variant="outline">Privacidad</Badge>
              <Separator className="flex-1" />
            </div>

            <LegalDoc
              id="privacidad"
              badge="Documento 02"
              title="Política de privacidad"
              description="Qué datos tratamos, para qué los usamos y qué opciones tienes sobre tu información."
              updated={PRIVACY_UPDATED}
              sections={privacySections}
              icon={ShieldCheck}
            />

            <Alert className="border-border/70 bg-muted/30">
              <ShieldCheck />
              <AlertTitle>Nota importante</AlertTitle>
              <AlertDescription>
                Estos documentos son un borrador operativo para la publicación del producto y no constituyen asesoría legal.
                Si necesitas una versión legal definitiva, revísalos con asesoría profesional antes de su publicación final.
              </AlertDescription>
            </Alert>
          </main>
        </ScrollSpyViewport>
      </ScrollSpy>
    </div >
  );
}

export default TermsPage;
