import { Bell, Shield, SlidersHorizontal } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { StaticToggle, StepPanel } from "./StepPanel"

const days = [
    { label: "L", active: true },
    { label: "M", active: true },
    { label: "X", active: true },
    { label: "J", active: true },
    { label: "V", active: true },
    { label: "S", active: false },
    { label: "D", active: false },
]

export function RulesStep() {
    return (
        <StepPanel
            icon={<SlidersHorizontal className="size-4" />}
            title="Reglas"
            subtitle="3 activas"
        >
            <div className="flex flex-col gap-2.5">
                <div>
                    <p className="mb-1.5 text-[11px] font-medium">Horario escolar</p>
                    <div className="flex gap-1">
                        {days.map((day) => (
                            <span
                                key={day.label}
                                className={
                                    day.active
                                        ? "flex h-5 flex-1 items-center justify-center rounded-full bg-primary text-[10px] font-medium text-primary-foreground"
                                        : "flex h-5 flex-1 items-center justify-center rounded-full bg-muted text-[10px] text-muted-foreground"
                                }
                            >
                                {day.label}
                            </span>
                        ))}
                    </div>
                </div>

                <div className="flex flex-col gap-2 border-t border-border/60 pt-2.5">
                    <div className="flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-1.5 text-[11px] font-medium">
                            <Shield className="size-3.5 shrink-0 text-muted-foreground" />
                            Filtros web
                        </span>
                        <Badge variant="success" className="h-4 px-1.5 text-[10px]">
                            Activo
                        </Badge>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-1.5 text-[11px] font-medium">
                            <Bell className="size-3.5 shrink-0 text-muted-foreground" />
                            Alertas
                        </span>
                        <StaticToggle />
                    </div>
                </div>
            </div>
        </StepPanel>
    )
}
