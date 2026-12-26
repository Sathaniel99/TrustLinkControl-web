import * as React from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "cn"
import { ArrowLeft, Check, Circle, Lock, Menu, ShieldCheck, Signal, Smartphone, User, Wifi } from "lucide-react"
import { Android } from "@/components/ui/android"
import { Badge } from "@/components/ui/badge"
import { StepPanel } from "./StepPanel"

interface ProgressBarProps {
    from?: number
    to?: number
    duration?: number
    onComplete?: () => void
    className?: string
}

export function ProgressBar({
    from = 20,
    to = 100,
    duration = 6000,
    onComplete,
    className,
}: ProgressBarProps) {
    const [percent, setPercent] = React.useState(from)
    const completeRef = React.useRef(onComplete)
    React.useLayoutEffect(() => {
        completeRef.current = onComplete
    })

    React.useEffect(() => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            setPercent(to)
            completeRef.current?.()
            return
        }
        const start = performance.now()
        let raf = 0
        const tick = (now: number) => {
            const t = Math.min(1, (now - start) / duration)
            const eased = 1 - Math.pow(1 - t, 3)
            setPercent(from + (to - from) * eased)
            if (t < 1) raf = requestAnimationFrame(tick)
            else completeRef.current?.()
        }
        raf = requestAnimationFrame(tick)
        return () => cancelAnimationFrame(raf)
    }, [from, to, duration])

    return (
        <div
            className={cn("h-full rounded-full bg-primary", className)}
            style={{ width: `${percent}%` }}
        />
    )
}

function StatusBar() {
    return (
        <div className="flex w-full shrink-0 items-center justify-between bg-muted px-1 py-0.5 text-[4px] text-muted-foreground">
            <span className="tabular-nums">9:41</span>
            <div className="flex items-center gap-0.5">
                <Signal className="size-1.5 text-foreground" />
                <Wifi className="size-1.5 text-foreground" />
            </div>
        </div>
    )
}

function BottomNav() {
    return (
        <div className="flex shrink-0 items-center justify-evenly border-t border-border/60 bg-muted/40 py-0.5">
            <ArrowLeft className="size-1.5 text-muted-foreground" />
            <Circle className="size-1.5 text-muted-foreground" />
            <Menu className="size-1.5 text-muted-foreground" />
        </div>
    )
}

type Phase = "loading" | "linking" | "linked"

export const VincularDeviceStep = () => {
    const [phase, setPhase] = React.useState<Phase>("loading")

    const handleInstallComplete = React.useCallback(() => {
        setPhase("linking")
    }, [])

    React.useEffect(() => {
        if (phase !== "linking") return
        const id = setTimeout(() => setPhase("linked"), 3000)
        return () => clearTimeout(id)
    }, [phase])

    return (
        <StepPanel
            icon={<Smartphone className="size-4" />}
            title="Vincular dispositivo"
            subtitle="Android"
        >
            <div className="flex items-start justify-center gap-3 sm:gap-4">
                {/* Celular 1 · instalando app */}
                <Android className="w-20 shrink-0">
                    <div className="grid h-full grid-rows-[auto_1fr_auto] bg-background text-foreground">
                        <StatusBar />

                        <div className="flex min-h-0 flex-col gap-1 overflow-hidden px-1 py-1">
                            <div className="flex items-center justify-between">
                                <ArrowLeft className="size-2 text-muted-foreground" />
                                <span className="flex size-2.5 items-center justify-center rounded-[100%] bg-primary/10 text-primary">
                                    <User className="size-1.5" />
                                </span>
                            </div>

                            <div className="flex items-start gap-1">
                                <span className="flex size-4 shrink-0 items-center justify-center rounded bg-primary/10 text-primary">
                                    <ShieldCheck className="size-2.5" />
                                </span>
                                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                    <span className="truncate text-[5.5px] font-semibold leading-tight">
                                        TrustLink Control
                                    </span>
                                    {phase === "loading" ? (
                                        <span className="flex items-center gap-0.5 text-[4.5px] leading-none text-muted-foreground">
                                            <Spinner className="size-1.5" /> Instalando
                                        </span>
                                    ) : (
                                        <span className="flex items-center gap-0.5 text-[4.5px] font-medium leading-none text-primary">
                                            <Check className="size-1.5" strokeWidth={3} /> Instalado
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="h-1 overflow-hidden rounded-full bg-muted">
                                <ProgressBar
                                    from={20}
                                    to={100}
                                    duration={3500}
                                    onComplete={handleInstallComplete}
                                />
                            </div>

                            <div className="mt-0.5 flex min-h-0 flex-1 flex-col gap-0.5 overflow-hidden border-t border-border/60 pt-1">
                                <Skeleton className="h-1 w-full" />
                                <Skeleton className="h-1 w-full" />
                                <Skeleton className="h-1 w-3/4" />
                                <span className="my-0.5 border-b border-border/60" />
                                <Skeleton className="h-1 w-full" />
                                <Skeleton className="h-1 w-full" />
                                <Skeleton className="h-1 w-1/2" />
                            </div>
                        </div>

                        <BottomNav />
                    </div>
                </Android>

                {/* Celular 2 · vinculación */}
                <Android className="w-20 shrink-0">
                    <div className="grid h-full grid-rows-[auto_1fr_auto] bg-card text-foreground">
                        <StatusBar />

                        <div className="flex min-h-0 flex-col items-center justify-center overflow-hidden px-1">
                            {phase === "loading" ? (
                                <div className="flex flex-col items-center gap-1 text-muted-foreground">
                                    <Lock className="size-3" />
                                    <span className="text-[5px] leading-none">Esperando…</span>
                                </div>
                            ) : (
                                <div className="flex h-full min-h-0 w-full flex-col">
                                    <div className="flex items-center gap-1 border-b border-border/60 pb-1">
                                        <Skeleton className="size-2 shrink-0" />
                                        <Skeleton className="h-1 min-w-0 flex-1" />
                                    </div>

                                    <div className="mt-1 flex flex-col items-center gap-0.5">
                                        <Skeleton className="h-1.5 w-2/3" />
                                        <Skeleton className="h-1 w-full" />
                                        <Skeleton className="h-1 w-full" />
                                    </div>

                                    <p className="mt-1 w-full truncate text-[4.5px] font-medium leading-tight text-muted-foreground">
                                        Código de vinculación:
                                    </p>
                                    <div className="flex w-full items-center justify-center gap-0.5">
                                        <div className="min-w-0 flex-1 border-b border-border py-0.5">
                                            <Skeleton className="h-1 w-full" />
                                        </div>
                                        <span className="shrink-0 text-[3.5px] leading-none text-muted-foreground">-</span>
                                        <div className="min-w-0 flex-1 border-b border-border py-0.5">
                                            <Skeleton className="h-1 w-full" />
                                        </div>
                                        <span className="shrink-0 text-[3.5px] leading-none text-muted-foreground">-</span>
                                        <div className="min-w-0 flex-1 border-b border-border py-0.5">
                                            <Skeleton className="h-1 w-full" />
                                        </div>
                                    </div>

                                    <div
                                        className={cn(
                                            "mt-1 flex w-full items-center justify-center gap-0.5 rounded py-0.5 text-[5px] font-medium leading-none",
                                            phase === "linking"
                                                ? "bg-muted text-muted-foreground"
                                                : "bg-primary text-primary-foreground"
                                        )}
                                    >
                                        {phase === "linking" ? (
                                            <>
                                                <Spinner className="size-1.5" /> Vinculando
                                            </>
                                        ) : (
                                            "Vincular"
                                        )}
                                    </div>

                                    {phase === "linked" ? (
                                        <Badge
                                            variant="success"
                                            className="mt-1 h-auto w-full justify-start gap-1 rounded px-0.5 py-0.5 text-[4.5px] font-medium leading-tight"
                                        >
                                            <Check className="size-1.5 shrink-0" strokeWidth={3} />
                                            <span className="min-w-0">Vinculado correctamente</span>
                                        </Badge>
                                    ) : (
                                        <p className="mt-1 w-full truncate text-center text-[4.5px] leading-tight text-muted-foreground">
                                            Vincula los dispositivos
                                        </p>
                                    )}
                                    <Skeleton className="mt-1 min-h-3 w-full flex-1 rounded" />
                                </div>
                            )}
                        </div>

                        <BottomNav />
                    </div>
                </Android>
            </div>
        </StepPanel>
    )
}
