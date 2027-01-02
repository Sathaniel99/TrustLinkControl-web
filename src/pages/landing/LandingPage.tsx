import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, MapPin, ShieldCheck, Smartphone, Timer, Users } from 'lucide-react';
import { useThemeStore } from '@/store/theme';
import { ROUTES } from '@/app/route-paths';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuthStore } from '@/store/auth';
import { AuthDialogs } from './components/AuthDialogs';
import { AtlasFooter } from '@/components/AtlasFooter';
import { Contact } from './components/Contact';
import { Header } from './components/Header';
import { ScrollSpy, ScrollSpyLink, ScrollSpySection, ScrollSpyViewport } from '@/components/ui/scroll-spy';
import { ComoFunciona } from './components/ComoFunciona';

const benefits = [
  {
    icon: ShieldCheck,
    title: 'Supervisión con calma',
    description: 'Estado, actividad y herramientas importantes en un solo sitio, sin ruido innecesario.',
  },
  {
    icon: Smartphone,
    title: 'Dispositivos vinculados',
    description: 'Identifica cada teléfono y consulta su actividad desde el panel del tutor.',
  },
  {
    icon: Bell,
    title: 'Avisos que importan',
    description: 'Señales claras para actuar cuando algo necesita tu atención.',
  },
  {
    icon: Users,
    title: 'Confianza familiar',
    description: 'Un espacio pensado para acompañar, orientar y conversar en familia.',
  },
];

export const steps = [
  { title: 'Crea tu cuenta', description: 'Regístrate y entra en tu espacio familiar.' },
  { title: 'Consulta tu PARENT-ID', description: 'Al crear tu cuenta recibiras un código de vinculación personal. ¡No lo pierdas!' },
  { title: 'Vincula dispositivos', description: 'Descarga la APK desde tu panel personal e instalala en el dispositivo a vincular, usa tu PARENT-ID para realizar la vinculación.' },
  { title: 'Revisa la actividad', description: 'Consulta estado, eventos y otras características cuando las necesites.' },
];

const highlights = [
  { icon: ShieldCheck, label: 'Supervisión del dispositivo' },
  { icon: MapPin, label: 'Ubicación y contexto' },
  { icon: Timer, label: 'Actividad y tiempos' },
];

export default function LandingPage() {
  const isAuthed = useAuthStore((state) => state.isAuthed());
  const theme = useThemeStore((state) => state.theme);
  const [loginOpen, setLoginOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);

  const HUBS = [
    // --- Originales ---
    { label: "NYC", lat: 40.71, lon: -74.01 },
    { label: "LDN", lat: 51.51, lon: -0.13 },
    { label: "SIN", lat: 1.35, lon: 103.82 },
    { label: "SYD", lat: -33.87, lon: 151.21 },

    // --- Caribe / Latinoamérica ---
    { label: "HAV", lat: 23.11, lon: -82.37 },   // La Habana 🇨🇺
    { label: "MEX", lat: 19.43, lon: -99.13 },   // Ciudad de México 🇲🇽
    { label: "BOG", lat: 4.71, lon: -74.07 },   // Bogotá 🇨🇴
    { label: "LIM", lat: -12.05, lon: -77.04 },   // Lima 🇵🇪
    { label: "SCL", lat: -33.45, lon: -70.67 },   // Santiago 🇨🇱
    { label: "EZE", lat: -34.60, lon: -58.38 },   // Buenos Aires 🇦🇷
    { label: "GRU", lat: -23.55, lon: -46.63 },   // São Paulo 🇧🇷
    { label: "PTY", lat: 8.98, lon: -79.52 },   // Panamá 🇵🇦
    { label: "SJO", lat: 9.93, lon: -84.08 },   // San José 🇨🇷
    { label: "SDQ", lat: 18.47, lon: -69.90 },   // Santo Domingo 🇩🇴

    // --- Europa ---
    { label: "MAD", lat: 40.42, lon: -3.70 },   // Madrid 🇪🇸
    { label: "BCN", lat: 41.39, lon: 2.17 },   // Barcelona 🇪🇸
    { label: "PAR", lat: 48.86, lon: 2.35 },   // París 🇫🇷
    { label: "BER", lat: 52.52, lon: 13.40 },   // Berlín 🇩🇪
    { label: "AMS", lat: 52.37, lon: 4.90 },   // Ámsterdam 🇳🇱
    { label: "FCO", lat: 41.90, lon: 12.50 },   // Roma 🇮🇹
    { label: "LIS", lat: 38.72, lon: -9.14 },   // Lisboa 🇵🇹
    { label: "ZRH", lat: 47.38, lon: 8.54 },   // Zúrich 🇨🇭
    { label: "STO", lat: 59.33, lon: 18.07 },   // Estocolmo 🇸🇪
    { label: "MOW", lat: 55.76, lon: 37.62 },   // Moscú 🇷🇺
  ];

  const navigate = useNavigate();

  return (
    <ScrollSpy className="landing-page min-h-svh bg-border dark:bg-background text-foreground flex flex-col">

      <Header setRegisterOpen={setRegisterOpen} setLoginOpen={setLoginOpen} />


      <ScrollSpyViewport className='block'>

        <main>

          <ScrollSpySection value='inicio' className="mx-auto grid max-w-6xl gap-10 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pb-20 lg:pt-16">

            <div>
              <p className="text-sm font-medium text-muted-foreground">Panel familiar TrustLink Control</p>
              <h1 className="mt-3 max-w-3xl font-heading text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
                Tu familia, conectada con calma y confianza.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Consulta el estado de los teléfonos vinculados, revisa la actividad y mantén la información importante a mano.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                {isAuthed ? (
                  <Button size="lg" className="rounded-2xl" render={<Link to="/dashboard" />} nativeButton={false}>
                    Abrir panel
                  </Button>
                ) : (
                  <Button size="lg" className="rounded-2xl" onClick={() => setRegisterOpen(true)}>
                    Crear cuenta
                  </Button>
                )}
                <ScrollSpyLink value='como-funciona' className="group/button font-bold inline-flex shrink-0 items-center justify-center rounded-xl border bg-clip-padding text-sm whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:bg-transparent dark:hover:bg-input/30 h-10 gap-1.5 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3">Ver cómo funciona</ScrollSpyLink>
              </div>

              <ul className="mt-8 grid gap-2 sm:grid-cols-3">
                {highlights.map(({ icon: Icon, label }) => (
                  <li key={label} className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2">
                    <Icon size={16} className="shrink-0 text-primary" aria-hidden="true" />
                    <span className="text-sm font-medium">{label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Card className="overflow-hidden border-border bg-card">
              <CardHeader className="border-b border-border bg-muted/40 pb-4">
                <p className="text-xs font-medium text-muted-foreground">Vista previa del panel</p>
                <CardTitle className="mt-2 text-xl">Lo importante, a la vista</CardTitle>
                <CardDescription>Así se organiza la información de un dispositivo vinculado.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <ul className="divide-y divide-border">
                  <li className="flex items-center justify-between gap-4 px-5 py-4">
                    <div>
                      <p className="text-sm font-medium text-foreground">Dispositivo vinculado</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">Estado y última actividad</p>
                    </div>
                    <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground">
                      <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                      En línea
                    </span>
                  </li>
                  <li className="flex items-center justify-between gap-4 px-5 py-4">
                    <span className="text-sm text-muted-foreground">Actividad y eventos recientes</span>
                    <span className="text-sm font-medium text-foreground">En el panel</span>
                  </li>
                  <li className="flex items-center justify-between gap-4 px-5 py-4">
                    <span className="text-sm text-muted-foreground">Ubicación compartida</span>
                    <span className="text-sm font-medium text-var(--primary-ink)">Con permiso</span>
                  </li>
                </ul>
                <div className="border-t border-border bg-muted/30 px-5 py-3">
                  <p className="text-xs leading-relaxed text-muted-foreground">Esquema ilustrativo. El panel muestra los datos reales de tus dispositivos.</p>
                </div>
              </CardContent>
            </Card>

          </ScrollSpySection>

          <ScrollSpySection value="beneficios" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <div className="mb-8 max-w-2xl">
              <h2 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">Tecnología que cuida, no que complica.</h2>
              <p className="mt-3 text-muted-foreground">Una experiencia clara y útil para el día a día familiar.</p>
            </div>
            <ul className="grid gap-x-8 gap-y-8 sm:grid-cols-2">
              {benefits.map(({ icon: Icon, title, description }) => (
                <li key={title} className="flex gap-4">
                  <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-lg bg-[color-mix(in_srgb,var(--primary)_10%,var(--background))] text-(--primary-ink)">
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-foreground">{title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </ScrollSpySection>

          <ScrollSpySection value="como-funciona" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <ComoFunciona handled={() => isAuthed ? navigate("/dashboard") : setLoginOpen(true)} />
          </ScrollSpySection>

          <Contact />

        </main>
      </ScrollSpyViewport>


      <AtlasFooter
        logo={<img className='size-10' title='Logo TLC' alt='Logo TrustLink Control' src={theme == 'dark' ? '/brand/darkicon.webp' : '/brand/lighticon.webp'} />}
        brand='TrustLink Control'
        tagline="Cuidado digital familiar."
        className='border-2 border-b-0 border-border rounded-md rounded-b-none overflow-hidden'
        action={{ label: `${isAuthed ? "Ir al panel" : "Registrarse"}`, href: `${isAuthed ? "/dashboard" : "/register"}` }}
        legal={`© ${new Date().getFullYear()} TrustLink Control SA.`}

        hubs={HUBS}

        // columns={[
        //   {
        //     title: "Panel",
        //     links: [
        //       { label: "Resumen", href: "/dashboard" },
        //       { label: "Dispositivos", href: "/dashboard/devices" },
        //       { label: "Tiempo y rutinas", href: "/dashboard/time" },
        //       { label: "Internet y apps", href: "/dashboard/web" },
        //       { label: "Archivos", href: "/dashboard/storage" },
        //       { label: "Actividad", href: "/dashboard/activity" },
        //       { label: "Perfil", href: "/dashboard/profile" },
        //     ],
        //   },
        //   {
        //     title: "Cuenta",
        //     links: [
        //       { label: "Iniciar sesión", href: "/login" },
        //       { label: "Crear cuenta", href: "/register" },
        //     ],
        //   },
        // ]}

        legalLinks={[{ label: "Términos y condiciones", href: ROUTES.termsConditions }]}

        accent={theme == "dark" ? 'var(--chart-3)' : 'var(--foreground)'}
        tone='auto'


      />
      <AuthDialogs
        loginOpen={loginOpen}
        registerOpen={registerOpen}
        onLoginOpenChange={setLoginOpen}
        onRegisterOpenChange={setRegisterOpen}
      />

    </ScrollSpy >
  );
}
