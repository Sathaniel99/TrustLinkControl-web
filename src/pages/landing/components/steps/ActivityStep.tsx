import { BarChart3, FolderOpen, Search, Smartphone } from "lucide-react"
import { StepPanel } from "./StepPanel"

const usage = [55, 80, 45, 95, 65, 35, 70]
const days = ["L", "M", "X", "J", "V", "S", "D"]

const activity = [
    { icon: Smartphone, label: "Apps", count: "12" },
    { icon: Search, label: "Búsquedas", count: "4" },
    { icon: FolderOpen, label: "Archivos", count: "3" },
]

export function ActivityStep() {
    return (
        <StepPanel
            icon={<BarChart3 className="size-4" />}
            title="Actividad"
            subtitle="Esta semana"
        >
            <div className="flex flex-col gap-2.5">
                <div>
                    <p className="mb-1 text-[11px] font-medium">Uso diario</p>
                    <div className="flex h-14 items-end gap-1.5 border-b border-border/60 pb-px">
                        {usage.map((height, index) => (
                            <span
                                key={days[index]}
                                style={{ height: `${height}%` }}
                                className={
                                    index === 3
                                        ? "flex-1 rounded-t-sm bg-primary"
                                        : "flex-1 rounded-t-sm bg-primary/40"
                                }
                            />
                        ))}
                    </div>
                    <div className="mt-1 flex gap-1.5">
                        {days.map((day) => (
                            <span
                                key={day}
                                className="flex-1 text-center text-[9px] text-muted-foreground"
                            >
                                {day}
                            </span>
                        ))}
                    </div>
                </div>

                <div className="flex flex-col gap-1.5 border-t border-border/60 pt-2.5">
                    {activity.map(({ icon: Icon, label, count }) => (
                        <div key={label} className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="flex min-w-0 items-center gap-1.5">
                                <Icon className="size-3.5 shrink-0 text-muted-foreground" />
                                <span className="truncate">{label}</span>
                            </span>
                            <span className="shrink-0 font-medium tabular-nums text-muted-foreground">
                                {count}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </StepPanel>
    )
}
