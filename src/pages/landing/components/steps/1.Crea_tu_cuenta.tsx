import { Skeleton } from "@/components/ui/skeleton"
import { UserPlus } from "lucide-react"

export const Crea_tu_cuenta = () => {
    return (
        <div
            aria-hidden="true"
            className="pointer-events-none w-64 select-none relative overflow-hidden rounded border border-border bg-background sm:w-72"
        >
            {/* Cabecera: real, para dar contexto */}
            <div className="flex items-center gap-2.5 border-b border-border/60 bg-primary/5 px-4 py-3">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
                    <UserPlus className="size-4" />
                </div>
                <div className="min-w-0">
                    <p className="text-sm font-semibold leading-tight">Crear cuenta</p>
                    <p className="text-[11px] leading-tight text-muted-foreground">
                        30 segundos
                    </p>
                </div>
            </div>

            {/* Cuerpo: skeleton del formulario */}
            <div className="flex flex-col items-center space-y-2.5 p-3">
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
        </div>
    )
}