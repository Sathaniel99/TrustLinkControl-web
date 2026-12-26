import { Clock3, Moon, Smartphone } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { StepPanel } from "./StepPanel"

export function ScreenTimeStep() {
    return (
        <StepPanel
            icon={<Clock3 className="size-4" />}
            title="Tiempo de pantalla"
            subtitle="Perfil: Niños"
        >
            <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3.5">
                    <div className="relative size-[72px] shrink-0">
                        <svg viewBox="0 0 72 72" className="size-full">
                            <circle
                                cx="36"
                                cy="36"
                                r="29"
                                fill="none"
                                stroke="var(--muted)"
                                strokeWidth="7"
                            />
                            <circle
                                cx="36"
                                cy="36"
                                r="29"
                                fill="none"
                                stroke="var(--primary)"
                                strokeWidth="7"
                                strokeLinecap="round"
                                strokeDasharray="137 183"
                                transform="rotate(-90 36 36)"
                            />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center leading-tight">
                            <span className="text-xs font-semibold tabular-nums">1h 30m</span>
                            <span className="text-[9px] text-muted-foreground">de 2h</span>
                        </div>
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <p className="text-[11px] font-medium">Límite diario</p>
                        <p className="text-[10px] text-muted-foreground">Lun–Vie · 2 h</p>
                        <Badge variant="success" className="h-4 w-fit px-1.5 text-[10px]">
                            Activo
                        </Badge>
                    </div>
                </div>

                <div className="flex flex-col gap-2 border-t border-border/60 pt-2.5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="flex min-w-0 items-center gap-1.5 font-medium">
                            <Moon className="size-3.5 shrink-0 text-muted-foreground" />
                            Rutina nocturna
                        </span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">21:00</span>
                    </div>
                    <Progress
                        value={65}
                        className="[&_[data-slot=progress-track]]:h-1.5"
                    />
                    <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                        <Smartphone className="size-3 shrink-0" />
                        1 dispositivo asignado
                    </div>
                </div>
            </div>
        </StepPanel>
    )
}
