import * as React from "react"
import { ArrowRight } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollStory, type ScrollStoryStep } from "@/components/ScrollStory"
import { CreateAccountStep } from "./steps/CreateAccountStep"
import { VincularDeviceStep } from "./steps/VincularDeviceStep"
import { RulesStep } from "./steps/RulesStep"
import { ScreenTimeStep } from "./steps/ScreenTimeStep"
import { WebFilterStep } from "./steps/WebFilterStep"
import { ActivityStep } from "./steps/ActivityStep"
import { AlertsStep } from "./steps/AlertsStep"


interface Step {
    title: string
    description: string
    visual: React.ReactNode
}

const steps: Step[] = [
    {
        title: "Crea tu cuenta",
        description: "Regístrate en menos de un minuto con tu correo.",
        visual: <CreateAccountStep />
    },
    {
        title: "Vincula tus dispositivos",
        description: "Instala la app y asocia el dispositivo a tu control parental.",
        visual: <VincularDeviceStep />
    },
    {
        title: "Configura tus reglas",
        description: "Define horarios, filtros y alertas a tu medida.",
        visual: <RulesStep />,
    },
    {
        title: "Gestiona el tiempo de pantalla",
        description: "Establece límites diarios y rutinas por dispositivo o por perfil.",
        visual: <ScreenTimeStep />,
    },
    {
        title: "Filtra el contenido web",
        description: "Bloquea categorías y sitios concretos según la edad de cada menor.",
        visual: <WebFilterStep />,
    },
    {
        title: "Revisa la actividad",
        description: "Consulta informes claros de uso, búsquedas, apps y archivos.",
        visual: <ActivityStep />,
    },
    {
        title: "Recibe alertas",
        description: "Avisos en tiempo real cuando algo requiere tu atención.",
        visual: <AlertsStep />
    },
]

const storySteps: ScrollStoryStep[] = steps.map((step) => ({
    title: step.title,
    body: step.description,
    visual: step.visual,
}))

export function ComoFunciona({ handled }: { handled: () => void }) {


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

                    <Button className="mt-7 w-fit rounded-full" size="lg" onClick={handled}>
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
              max-h-96 sm:max-h-112 lg:max-h-144
              overflow-y-auto overscroll-contain
              pr-2 pb-12
              scrollbar-thin [scrollbar-color:var(--border)_transparent]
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