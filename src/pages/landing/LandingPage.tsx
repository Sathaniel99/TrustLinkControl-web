import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Moon, ShieldCheck, Sun, Timer } from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuthStore } from '@/store/auth';
import { useThemeStore } from '@/store/theme';
import { AuthDialogs } from './components/AuthDialogs';
import { DashboardUserMenu } from '@/components/dashboard/dahsboard-usermenu';

const benefits = [
  {
    title: 'Supervisión con calma',
    description: 'Estado, actividad y herramientas importantes en un solo sitio, sin ruido innecesario.',
  },
  {
    title: 'Dispositivos vinculados',
    description: 'Identifica cada teléfono y consulta su actividad desde el panel del tutor.',
  },
  {
    title: 'Avisos que importan',
    description: 'Señales claras para actuar cuando algo necesita tu atención.',
  },
  {
    title: 'Confianza familiar',
    description: 'Un espacio pensado para acompañar, orientar y conversar en familia.',
  },
];

const steps = [
  { title: 'Crea tu cuenta', description: 'Regístrate y entra en tu espacio familiar.' },
  { title: 'Vincula dispositivos', description: 'Conecta los teléfonos con tu Parent ID.' },
  { title: 'Revisa la actividad', description: 'Consulta estado y eventos cuando lo necesites.' },
];

const highlights = [
  { icon: ShieldCheck, label: 'Supervisión del dispositivo' },
  { icon: MapPin, label: 'Ubicación y contexto' },
  { icon: Timer, label: 'Actividad y tiempos' },
];

export default function LandingPage() {
  const isAuthed = useAuthStore((state) => state.isAuthed());
  const { theme, toggleTheme } = useThemeStore();
  const [loginOpen, setLoginOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSent(true);
  };

  return (
    <div className="landing-page min-h-svh bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-background">
        <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6" aria-label="Navegación principal">
          <Link to="/" className="flex items-center gap-2" aria-label="Inicio de TrustLink Control">
            <BrandLogo className="h-8 sm:h-9" />
          </Link>

          <div className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
            <a href="#beneficios" className="rounded py-2 hover:text-foreground">Beneficios</a>
            <a href="#como-funciona" className="rounded py-2 hover:text-foreground">Cómo funciona</a>
            <a href="#contacto" className="rounded py-2 hover:text-foreground">Contacto</a>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </Button>

            {isAuthed ? (
              <DashboardUserMenu />
            ) : (
              <>
                <Button variant="ghost" className="hidden sm:inline-flex" onClick={() => setLoginOpen(true)}>
                  Iniciar sesión
                </Button>
                <Button onClick={() => setRegisterOpen(true)}>Crear cuenta</Button>
              </>
            )}
          </div>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl gap-10 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pb-20 lg:pt-16">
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
                <Button size="lg" render={<Link to="/dashboard" />} nativeButton={false}>
                  Abrir panel
                </Button>
              ) : (
                <Button size="lg" onClick={() => setRegisterOpen(true)}>
                  Crear cuenta
                </Button>
              )}
              <Button size="lg" variant="outline" render={<a href="#como-funciona" />} nativeButton={false}>
                Ver cómo funciona
              </Button>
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

          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-xl">Lo que verás en el panel</CardTitle>
              <CardDescription>Información del teléfono y actividad reciente, sin salir de una sola vista.</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-border">
                {[
                  'Dispositivos vinculados y su estado actual.',
                  'Eventos recientes del teléfono y cambios del panel.',
                  'Herramientas de revisión y acceso cuando el tutor lo necesita.',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                    <ShieldCheck size={16} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                    <span className="text-sm leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </section>

        <section id="beneficios" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="mb-8 max-w-2xl">
            <h2 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">Tecnología que cuida, no que complica.</h2>
            <p className="mt-3 text-muted-foreground">Una experiencia clara y útil para el día a día familiar.</p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {benefits.map(({ title, description }) => (
              <li key={title} className="rounded-xl border border-border bg-card p-4">
                <h3 className="text-base font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="como-funciona" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
            <h2 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">Empieza en tres pasos</h2>
            <ol className="mt-8 grid gap-4 md:grid-cols-3">
              {steps.map((step, index) => (
                <li key={step.title} className="rounded-xl border border-border bg-background p-4">
                  <span className="text-sm font-medium text-muted-foreground">{index + 1}</span>
                  <h3 className="mt-2 text-base font-semibold">{step.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="contacto" className="mx-auto grid max-w-6xl gap-6 px-4 py-14 sm:px-6 lg:grid-cols-[0.95fr_1.05fr]">
          <div>
            <h2 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">¿Tienes una idea o recomendación?</h2>
            <p className="mt-4 max-w-xl leading-relaxed text-muted-foreground">
              Este formulario es una vista previa local. No envía ni guarda mensajes.
            </p>
          </div>

          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle>Enviar mensaje</CardTitle>
              <CardDescription>Vista previa del formulario de contacto.</CardDescription>
            </CardHeader>
            <CardContent>
              <form className="grid gap-4" onSubmit={handleSubmit}>
                <div className="grid gap-2">
                  <Label htmlFor="landing-name">Nombre</Label>
                  <Input id="landing-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Tu nombre" maxLength={80} required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="landing-email">Correo</Label>
                  <Input id="landing-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" maxLength={160} required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="landing-message">Mensaje o recomendación</Label>
                  <Textarea id="landing-message" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Cuéntanos cómo podemos mejorar..." maxLength={1000} rows={5} required />
                </div>
                {sent && (
                  <Alert className="border-border bg-muted">
                    <AlertTitle>Vista previa completada.</AlertTitle>
                    <AlertDescription>No se envió ningún mensaje: este formulario todavía no está conectado.</AlertDescription>
                  </Alert>
                )}
                <Button type="submit" size="lg">Previsualizar mensaje</Button>
              </form>
            </CardContent>
          </Card>
        </section>
      </main>

      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground sm:px-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <BrandLogo iconOnly className="h-7" />
            <span>TrustLink Control. Cuidado digital familiar.</span>
          </div>
          <div className="flex gap-2">
            {isAuthed ? (
              <Link to="/dashboard" className="inline-flex min-h-9 items-center rounded px-2 hover:text-foreground">Ir al panel</Link>
            ) : (
              <>
                <button type="button" onClick={() => setLoginOpen(true)} className="inline-flex min-h-9 items-center rounded px-2 hover:text-foreground">Iniciar sesión</button>
                <button type="button" onClick={() => setRegisterOpen(true)} className="inline-flex min-h-9 items-center rounded px-2 hover:text-foreground">Crear cuenta</button>
              </>
            )}
          </div>
        </div>
      </footer>

      <AuthDialogs
        loginOpen={loginOpen}
        registerOpen={registerOpen}
        onLoginOpenChange={setLoginOpen}
        onRegisterOpenChange={setRegisterOpen}
      />
    </div>
  );
}
