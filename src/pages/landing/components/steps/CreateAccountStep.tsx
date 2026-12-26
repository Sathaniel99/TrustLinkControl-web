import { Skeleton } from "@/components/ui/skeleton"
import { UserPlus } from "lucide-react"
import { StepPanel } from "./StepPanel"

export const CreateAccountStep = () => {
    return (
        <StepPanel
            icon={<UserPlus className="size-4" />}
            title="Crear cuenta"
            subtitle="30 segundos"
        >
            {/* Cuerpo: skeleton del formulario */}
            <div className="flex flex-col items-center space-y-2.5">
                <div className="space-y-1 w-full">
                    <Skeleton className="bg-indigo-900/50 h-2 w-10 rounded-full" />
                    <Skeleton className="bg-indigo-900/50 h-6 w-full rounded" />
                </div>

                <div className="space-y-1 w-full">
                    <Skeleton className="bg-indigo-900/50 h-2 w-12 rounded-full" />
                    <Skeleton className="bg-indigo-900/50 h-6 w-full rounded" />
                </div>

                <div className="space-y-1 w-full">
                    <Skeleton className="bg-indigo-900/50 h-2 w-12 rounded-full" />
                    <Skeleton className="bg-indigo-900/50 h-6 w-full rounded" />
                </div>

                {/* Botón */}
                <Skeleton className="bg-indigo-900/50 h-6 w-full rounded-md" />

                <Skeleton className="bg-indigo-900/50 h-2 w-50 rounded-full" />
            </div>
        </StepPanel>
    )
}
