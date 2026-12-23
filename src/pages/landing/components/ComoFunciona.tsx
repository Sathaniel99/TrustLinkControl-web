import * as React from "react"
import { ArrowRight } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollStory, type ScrollStoryStep } from "@/components/scroll-story"
import { Crea_tu_cuenta } from "./steps/1.Crea_tu_cuenta"
import { Vincular_Device } from "./steps/2.Vincular_Device"
import { Alerts } from "./steps/7.Alerts"

interface Step {
    title: string
    description: string
    visual?: React.ReactNode
}

function StepVisual({ index }: { index: number }) {
    return (
        <div className="relative flex aspect-4/3 w-64 items-center justify-center overflow-hidden rounded-xl border border-border bg-background sm:w-72">
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_80%_at_50%_100%,color-mix(in_oklab,var(--primary)_16%,transparent),transparent_70%)]"
            />
            <span className="relative font-heading text-7xl font-semibold tracking-tighter text-foreground/85 sm:text-8xl">
                {String(index + 1).padStart(2, "0")}
            </span>
        </div>
    )
}

const steps: Step[] = [
    {
        title: "Crea tu cuenta",
        description: "Regístrate en menos de un minuto con tu correo.",
        visual: <Crea_tu_cuenta />
    },
    {
        title: "Vincula tus dispositivos",
        description: "Instala la app y asocia el dispositivo a tu control parental.",
        visual: <Vincular_Device />
    },
    {
        title: "Configura tus reglas",
        description: "Define horarios, filtros y alertas a tu medida.",
    },
    {
        title: "Gestiona el tiempo de pantalla",
        description: "Establece límites diarios y rutinas por dispositivo o por perfil.",
    },
    {
        title: "Filtra el contenido web",
        description: "Bloquea categorías y sitios concretos según la edad de cada menor.",
    },
    {
        title: "Revisa la actividad",
        description: "Consulta informes claros de uso, búsquedas, apps y archivos.",
    },
    {
        title: "Recibe alertas",
        description: "Avisos en tiempo real cuando algo requiere tu atención.",
        visual: <Alerts />
    },
]

export function ComoFunciona() {
    const storySteps: ScrollStoryStep[] = steps.map((step, index) => ({
        title: step.title,
        body: step.description,
        visual: step.visual ?? <StepVisual index={index} />,
    }))

    return (
        <section className="relative overflow-hidden rounded-2xl border border-border bg-card">
            {/* Halo decorativo lateral */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-32 -top-32 size-105 rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--primary)_14%,transparent),transparent)] blur-2xl"
            />

            {/* Grid: 1 columna en móvil, 2 en lg */}
            <div className="relative gap-8 p-5 sm:gap-10 sm:p-8 flex lg:gap-12 lg:p-14">
                {/* ─── Columna izquierda: cabecera ─── */}
                <div className="flex flex-2/6 flex-col">
                    <Badge
                        variant="outline"
                        className="mb-4 w-fit border-border/80 bg-background/60 text-muted-foreground backdrop-blur"
                    >
                        Cómo funciona
                    </Badge>

                    <h2 className="font-heading text-3xl font-semibold leading-[1.05] tracking-tight sm:text-4xl lg:text-5xl">
                        Así funciona
                        <br />
                        <span className="text-primary">TrustLink Control</span>
                    </h2>

                    <p className="mt-5 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
                        Sin configuraciones complicadas ni conocimientos técnicos. En
                        cuestión de minutos tendrás todo funcionando.
                    </p>

                    <Button className="mt-7 w-fit rounded-full" size="lg">
                        Comenzar ahora
                        <ArrowRight className="size-4" />
                    </Button>

                    <p className="mt-4 text-xs text-muted-foreground">
                        Sin tarjeta de crédito · Cancela cuando quieras
                    </p>
                </div>

                {/* ─── Columna derecha: ScrollStory con scroll propio ─── */}
                <div className="relative flex-4/6 min-w-0">
                    <div
                        className="
              max-h-[24rem] sm:max-h-[28rem] lg:max-h-[36rem]
              overflow-y-auto overscroll-contain
              pr-2 pb-12
              [scrollbar-width:thin] [scrollbar-color:var(--border)_transparent]
              [&::-webkit-scrollbar]:w-1.5
              [&::-webkit-scrollbar-track]:bg-transparent
              [&::-webkit-scrollbar-thumb]:rounded-full
              [&::-webkit-scrollbar-thumb]:bg-border
            "
                    >
                        <ScrollStory steps={storySteps} side="end" />
                    </div>

                    {/* Fade inferior como hint de scroll */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-card to-transparent"
                    />
                </div>
            </div>
        </section>
    )
}