import { Ban, ShieldCheck } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { StaticCheck, StepPanel } from "./StepPanel"

const categories = ["Adultos", "Juegos", "Redes sociales"]

export function WebFilterStep() {
    return (
        <StepPanel
            icon={<ShieldCheck className="size-4" />}
            title="Filtro web"
            subtitle="Edad 10+"
        >
            <div className="flex flex-col gap-2.5">
                <p className="text-[11px] font-medium">Categorías bloqueadas</p>
                <div className="grid grid-cols-2 gap-x-2 gap-y-2">
                    {categories.map((category) => (
                        <span key={category} className="flex min-w-0 items-center gap-1.5">
                            <StaticCheck />
                            <span className="truncate text-[11px]">{category}</span>
                        </span>
                    ))}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                    <span className="flex min-w-0 items-center gap-1.5">
                        <Ban className="size-3.5 shrink-0 text-muted-foreground" />
                        <span className="truncate text-[11px] font-medium">sitio-ejemplo.com</span>
                    </span>
                    <Badge variant="destructive" className="h-4 shrink-0 px-1.5 text-[10px]">
                        Bloqueado
                    </Badge>
                </div>
            </div>
        </StepPanel>
    )
}
