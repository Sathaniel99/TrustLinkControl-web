import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  HeartHandshake,
  MessageSquareHeart,
  Moon,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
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

const benefits = [
  {
    icon: ShieldCheck,
    title: 'Supervisión con calma',
    description:
      'Acompaña el uso digital de tu familia con límites claros, sin alarmas innecesarias y con información fácil de entender.',
  },
  {
    icon: Smartphone,
    title: 'Todo en un solo lugar',
    description:
      'Consulta dispositivos, actividad, ubicación y herramientas importantes desde un panel limpio y cercano.',
  },
  {
    icon: BellRing,
    title: 'Avisos que importan',
    description:
      'Recibe señales útiles sobre lo que ocurre en los dispositivos vinculados para actuar a tiempo y con confianza.',
  },
  {
    icon: HeartHandshake,
    title: 'Confianza familiar',
    description:
      'TrustLink Control está pensado para cuidar, orientar y conversar, no solo para vigilar.',
  },
];

const steps = [
  {
    title: 'Crea tu cuenta',
    description: 'Regístrate en minutos y accede a tu panel familiar con un entorno seguro.',
  },
  {
    title: 'Vincula dispositivos',
    description: 'Conecta los dispositivos que quieras acompañar usando tu Parent ID.',
  },
  {
    title: 'Acompaña con tranquilidad',
    description: 'Revisa actividad, define hábitos saludables y mantén el control con claridad.',
  },
];

export default function LandingPage() {
  const { theme, toggleTheme } = useThemeStore();
  const isAuthed = useAuthStore((state) => state.isAuthed());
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
      <div className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_color-mix(in_srgb,var(--panel-glow)_75%,white)_0%,_var(--background)_55%,_color-mix(in_srgb,var(--secondary)_55%,var(--background))_100%)]" />
      <div className="pointer-events-none fixed inset-0 -z-10 opacity-40 [background-image:radial-gradient(color-mix(in_srgb,var(--primary)_22%,transparent)_1px,transparent_1px)] [background-size:28px_28px]" />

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
              <Button render={<Link to="/dashboard" />} nativeButton={false}>
                Ir al panel
              </Button>
            ) : (
              <>
                <Button variant="ghost" className="hidden sm:inline-flex" render={<Link to="/login" />} nativeButton={false}>
                  Iniciar sesión
                </Button>
                <Button render={<Link to="/register" />} nativeButton={false}>
                  Registrarse
                </Button>
              </>
            )}
          </div>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl gap-10 px-4 pb-16 pt-14 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:pb-24 lg:pt-20">
          <div>
            <Badge className="mb-4 border-border bg-secondary text-secondary-foreground hover:bg-secondary">
              <Sparkles size={14} /> Bienestar digital familiar
            </Badge>
            <h1 className="max-w-3xl font-heading text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Cuidado digital con calma, alegría y confianza.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              TrustLink Control ayuda a las familias a acompañar el uso de la tecnología con claridad.
              Visualiza lo importante, crea hábitos saludables y mantén la tranquilidad de saber que todos
              están bien conectados.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" render={<Link to="/register" />} nativeButton={false}>
                Crear cuenta gratis <ArrowRight size={16} />
              </Button>
              <Button size="lg" variant="outline" render={<Link to="/login" />} nativeButton={false}>
                Ya tengo cuenta
              </Button>
            </div>
            <div className="mt-8 flex flex-wrap gap-3 text-sm text-muted-foreground">
              <div className="rounded-full border border-border bg-card/70 px-4 py-2">Fácil de usar</div>
              <div className="rounded-full border border-border bg-card/70 px-4 py-2">Pensado para familias</div>
              <div className="rounded-full border border-border bg-card/70 px-4 py-2">Información clara</div>
            </div>
          </div>

          <Card className="border-border/80 bg-card/85 shadow-xl shadow-primary/5 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-xl">Un panel que se siente cercano</CardTitle>
              <CardDescription>
                Diseñado para que padres y tutores tomen decisiones con serenidad, no con estrés.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3">
              {[
                'Visualiza el estado de los dispositivos vinculados.',
                'Acompaña rutinas, tiempos y hábitos digitales.',
                'Recibe información útil con un diseño claro y amable.',
              ].map((item) => (
                <div key={item} className="flex items-start gap-3 rounded-xl border border-border bg-muted/45 px-4 py-3">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary/15 text-primary">
                    <ShieldCheck size={14} />
                  </span>
                  <p className="text-sm leading-relaxed">{item}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </section>

        <section id="beneficios" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="mb-10 max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Beneficios</p>
            <h2 className="mt-2 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
              Tecnología que cuida, no que complica.
            </h2>
            <p className="mt-3 text-muted-foreground">
              Una experiencia simple, luminosa y útil para el día a día familiar.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {benefits.map(({ icon: Icon, title, description }) => (
              <Card key={title} className="border-border/80 bg-card/80">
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
          <div className="rounded-[28px] border border-border/80 bg-card/70 p-6 sm:p-10">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Cómo funciona</p>
            <h2 className="mt-2 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
              Empieza en tres pasos sencillos
            </h2>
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
            <h2 className="mt-2 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
              ¿Tienes una idea o recomendación?
            </h2>
            <p className="mt-4 max-w-xl text-muted-foreground leading-relaxed">
              Nos encanta escuchar a las familias. Envíanos un mensaje con sugerencias, dudas o funciones
              que te gustaría ver en TrustLink Control.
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

          <Card className="border-border/80 bg-card/85">
            <CardHeader>
              <CardTitle>Enviar mensaje</CardTitle>
              <CardDescription>Este formulario es una vista previa para recibir comentarios de usuarios.</CardDescription>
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
                  <Textarea id="landing-message" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Cuéntanos cómo podemos mejorar..." maxLength={600} rows={5} required />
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
            <Link to="/login" className="hover:text-foreground">Iniciar sesión</Link>
            <Link to="/register" className="hover:text-foreground">Registrarse</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
