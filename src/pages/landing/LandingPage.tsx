import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  HeartHandshake,
  MapPin,
  MessageSquareHeart,
  Moon,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Timer,
} from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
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
    icon: ShieldCheck,
    title: 'Supervisión con calma',
    description: 'Acompaña el mundo digital de tu familia con límites claros, información útil y una experiencia fácil de entender.',
  },
  {
    icon: Smartphone,
    title: 'Todo en un solo lugar',
    description: 'Consulta dispositivos, actividad y herramientas importantes desde un panel limpio, moderno y cercano.',
  },
  {
    icon: BellRing,
    title: 'Avisos que importan',
    description: 'Recibe señales relevantes para actuar a tiempo, con tranquilidad y sin ruido innecesario.',
  },
  {
    icon: HeartHandshake,
    title: 'Confianza familiar',
    description: 'Diseñado para cuidar, orientar y conversar. La tecnología al servicio del bienestar familiar.',
  },
];

const steps = [
  { title: 'Crea tu cuenta', description: 'Regístrate en minutos y accede a tu espacio familiar con un entorno seguro.' },
  { title: 'Vincula dispositivos', description: 'Conecta los dispositivos que quieras acompañar usando tu Parent ID.' },
  { title: 'Acompaña con tranquilidad', description: 'Revisa actividad, crea hábitos saludables y mantén el control con claridad.' },
];

const highlights = [
  { icon: MapPin, label: 'Ubicación y contexto' },
  { icon: Timer, label: 'Hábitos y tiempos' },
  { icon: ShieldCheck, label: 'Protección familiar' },
];

export default function LandingPage() {
  const { theme, toggleTheme } = useThemeStore();
  const isAuthed = useAuthStore((state) => state.isAuthed());
  const [loginOpen, setLoginOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSent(true);
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <div className="landing-page min-h-svh bg-background text-foreground">
      <div className="pointer-events-none fixed inset-0 -z-10 g-[radial-gradient(ellipse_at_top,color-mix(in_srgb,var(--panel-glow)_75%,white)_0%,var(--background)_52%,color-mix(in_srgb,var(--secondary)_55%,var(--background))_100%)]" />
      <div className="pointer-events-none fixed inset-0 -z-10 opacity-35 bg-[radial-gradient(color-mix(in_srgb,var(--primary)_20%,transparent)_1px,transparent_1px)]" />

      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/80 backdrop-blur-xl">
        <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2" aria-label="Inicio de TrustLink Control">
            <BrandLogo className="h-8 sm:h-9" />
          </Link>

          <div className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
            <a href="#beneficios" className="transition-colors hover:text-foreground">Beneficios</a>
            <a href="#como-funciona" className="transition-colors hover:text-foreground">Cómo funciona</a>
            <a href="#contacto" className="transition-colors hover:text-foreground">Contacto</a>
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
                <Button onClick={() => setRegisterOpen(true)}>Registrarse</Button>
              </>
            )}
          </div>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl gap-10 px-4 pb-16 pt-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pb-24 lg:pt-20">
          <div>
            <Badge className="mb-4 border-border bg-secondary text-secondary-foreground hover:bg-secondary">
              <Sparkles size={14} /> Bienestar digital familiar
            </Badge>
            <h1 className="max-w-3xl font-heading text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Tu familia, conectada con <span className="text-primary">calma</span> y <span className="text-primary">confianza</span>.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              TrustLink Control es el panel familiar para acompañar el uso de la tecnología con claridad.
              Visualiza lo importante, fomenta hábitos saludables y cuida lo que más quieres con una experiencia simple y luminosa.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              {isAuthed ? (
                <Button size="lg" render={<Link to="/dashboard" />} nativeButton={false}>
                  Ir al panel <ArrowRight size={16} />
                </Button>
              ) : (
                <Button size="lg" onClick={() => setRegisterOpen(true)}>
                  Crear cuenta gratis <ArrowRight size={16} />
                </Button>
              )}
              <Button size="lg" variant="outline" render={<a href="#como-funciona" />} nativeButton={false}>
                Ver cómo funciona
              </Button>
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {highlights.map(({ icon: Icon, label }) => (
                <div key={label} className="flex items-center gap-3 rounded-2xl border border-border/80 bg-card/70 px-4 py-3 shadow-sm backdrop-blur">
                  <div className="grid h-9 w-9 place-items-center rounded-xl bg-[#eaf5ff] text-[#3b82c4]">
                    <Icon size={18} />
                  </div>
                  <span className="text-sm font-medium">{label}</span>
                </div>
              ))}
            </div>
          </div>

          <Card className="relative overflow-hidden border-border bg-card shadow-xl shadow-primary/8">
            <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-primary/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-12 -left-12 h-36 w-36 rounded-full bg-accent/50 blur-3xl" />
            <CardHeader className="relative">
              <CardTitle className="text-xl">Un panel que se siente cercano</CardTitle>
              <CardDescription>
                Inspirado en lo mejor del control parental moderno: claro, seguro y diseñado para la tranquilidad real.
              </CardDescription>
            </CardHeader>
            <CardContent className="relative grid gap-3">
              {[
                'Visualiza el estado de los dispositivos vinculados en un vistazo.',
                'Acompaña rutinas, tiempos y hábitos digitales con equilibrio.',
                'Recibe información útil con un diseño claro, amable y confiable.',
              ].map((item) => (
                <div key={item} className="flex items-start gap-3 rounded-xl border border-border bg-muted/50 px-4 py-3">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary/15 text-primary">
                    <ShieldCheck size={14} />
                  </span>
                  <p className="text-sm leading-relaxed">{item}</p>
                </div>
              ))}
              <div className="mt-2 rounded-xl border border-primary/20 bg-secondary/50 p-4">
                <p className="text-sm font-medium">Hecho para familias que buscan cuidado digital, no complicación.</p>
              </div>
            </CardContent>
          </Card>
        </section>

        <section id="beneficios" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="mb-10 max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Beneficios</p>
            <h2 className="mt-2 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">Tecnología que cuida, no que complica.</h2>
            <p className="mt-3 text-muted-foreground">Una experiencia simple, luminosa y útil para el día a día familiar.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {benefits.map(({ icon: Icon, title, description }) => (
              <Card key={title} className="border-border bg-card transition hover:-translate-y-0.5 hover:shadow-md">
                <CardHeader>
                  <div className="mb-2 grid h-11 w-11 place-items-center rounded-2xl bg-secondary text-primary">
                    <Icon size={20} />
                  </div>
                  <CardTitle className="text-lg">{title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section id="como-funciona" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="rounded-[28px] border border-border bg-card p-6 shadow-sm sm:p-10">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Cómo funciona</p>
            <h2 className="mt-2 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">Empieza en tres pasos sencillos</h2>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {steps.map((step, index) => (
                <div key={step.title} className="rounded-2xl border border-border bg-background/60 p-5">
                  <div className="mb-3 grid h-9 w-9 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                    {index + 1}
                  </div>
                  <h3 className="text-lg font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="contacto" className="mx-auto grid max-w-6xl gap-6 px-4 py-16 sm:px-6 lg:grid-cols-[0.95fr_1.05fr]">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Contacto</p>
            <h2 className="mt-2 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">¿Tienes una idea o recomendación?</h2>
            <p className="mt-4 max-w-xl leading-relaxed text-muted-foreground">
              Nos encanta escuchar a las familias. Envíanos un mensaje con sugerencias, dudas o funciones que te gustaría ver en TrustLink Control.
            </p>
            <div className="mt-6 rounded-2xl border border-border bg-secondary/50 p-5">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/15 text-primary">
                  <MessageSquareHeart size={20} />
                </div>
                <div>
                  <p className="font-medium">Tu opinión nos ayuda a crecer</p>
                  <p className="text-sm text-muted-foreground">Cada mensaje nos acerca a un producto más útil y humano.</p>
                </div>
              </div>
            </div>
          </div>

          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle>Enviar mensaje</CardTitle>
              <CardDescription>Este formulario es una vista previa para recibir comentarios de usuarios.</CardDescription>
            </CardHeader>
            <CardContent>
              <form className="grid gap-4" onSubmit={handleSubmit}>
                <div className="grid gap-2">
                  <Label htmlFor="landing-name">Nombre</Label>
                  <Input id="landing-name" className='rounded dark:focus:bg-blue-400/20!' value={name} onChange={(e) => setName(e.target.value)} placeholder="Tu nombre" maxLength={80} required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="landing-email">Correo</Label>
                  <Input id="landing-email" className='rounded dark:focus:bg-blue-400/20!' type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" maxLength={160} required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="landing-message">Mensaje o recomendación</Label>
                  <Textarea id="landing-message" className='rounded dark:focus:bg-blue-400/20!' value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Cuéntanos cómo podemos mejorar..." maxLength={1000} rows={5} required />
                </div>
                {sent && (
                  <Alert className="border-primary/25 bg-secondary/60">
                    <Sparkles size={16} />
                    <AlertTitle>¡Gracias por tu mensaje!</AlertTitle>
                    <AlertDescription>
                      Recibimos tu recomendación en esta vista previa. La conexión con el servidor se puede agregar después.
                    </AlertDescription>
                  </Alert>
                )}
                <Button type="submit" size="lg">Enviar recomendación</Button>
              </form>
            </CardContent>
          </Card>

        </section>
      </main>

      <footer className="border-t border-border/70 bg-background/70">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground sm:px-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <BrandLogo iconOnly className="h-7" />
            <span>TrustLink Control — cuidado digital familiar.</span>
          </div>
          <div className="flex gap-4">
            {isAuthed ? (
              <Link to="/dashboard" className="hover:text-foreground">Ir al panel</Link>
            ) : (
              <>
                <button type="button" onClick={() => setLoginOpen(true)} className="hover:text-foreground">Iniciar sesión</button>
                <button type="button" onClick={() => setRegisterOpen(true)} className="hover:text-foreground">Registrarse</button>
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
