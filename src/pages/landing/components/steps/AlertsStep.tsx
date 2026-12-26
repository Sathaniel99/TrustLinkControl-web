import { BellRing, Clock3, Globe, ShieldAlert } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { cn } from "cn"
import { StaticToggle, StepPanel } from "./StepPanel"

const alerts = [
    {
        icon: ShieldAlert,
        title: "Intento de acceso",
        when: "Ahora",
        badge: "Bloqueado",
        variant: "destructive",
        badgeClassName: "bg-destructive text-destructive-foreground dark:bg-destructive",
    },
    {
        icon: Clock3,
        title: "Tiempo agotado",
        when: "Hace 5 min",
        badge: "21:00",
        variant: "outline",
        badgeClassName: "",
    },
    {
        icon: Globe,
        title: "Sitio bloqueado",
        when: "Ayer",
        badge: "Registrado",
        variant: "success",
        badgeClassName: "text-emerald-800 dark:text-emerald-300",
    },
] as const

export function AlertsStep() {
    return (
        <StepPanel
            icon={<BellRing className="size-4" />}
            title="Alertas"
            subtitle="En tiempo real"
        >
            <div className="flex flex-col gap-2">
                <div className="flex flex-col gap-1.5">
                    {alerts.map(({ icon: Icon, title, when, badge, variant, badgeClassName }) => (
                        <div
                            key={title}
                            className="flex items-center gap-2 rounded-lg border border-border/60 bg-muted/40 px-2 py-1.5"
                        >
                            <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <Icon className="size-3.5" />
                            </span>
                            <div className="flex min-w-0 flex-1 flex-col">
                                <span className="truncate text-[11px] font-medium leading-tight">
                                    {title}
                                </span>
                                <span className="text-[10px] leading-tight text-muted-foreground">
                                    {when}
                                </span>
                            </div>
                            <Badge
                                variant={variant}
                                className={cn("h-4 shrink-0 px-1.5 text-[10px]", badgeClassName)}
                            >
                                {badge}
                            </Badge>
                        </div>
                    ))}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2 text-[11px]">
                    <span className="flex min-w-0 items-center gap-1.5 font-medium">
                        <BellRing className="size-3.5 shrink-0 text-muted-foreground" />
                        <span className="truncate">Notificaciones activas</span>
                    </span>
                    <StaticToggle />
                </div>
            </div>
        </StepPanel>
    )
}
