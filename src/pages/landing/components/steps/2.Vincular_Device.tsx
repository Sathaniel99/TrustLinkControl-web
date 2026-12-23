"use client"
import * as React from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "cn"
import { ArrowLeft, Check, Circle, Lock, Menu, Signal, User, Wifi } from "lucide-react"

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
            className={cn("h-full rounded-full bg-green-600", className)}
            style={{ width: `${percent}%` }}
        />
    )
}

function StatusBar() {
    return (
        <div className="flex w-full shrink-0 items-center border-b border-zinc-800 bg-zinc-900 px-1.5 py-0.5 text-[4px] text-zinc-400">
            <span className="flex-1 tabular-nums">INTERNET</span>
            <div className="flex flex-1 justify-center">
                <div className="flex h-1.5 w-4 items-center justify-center rounded-full bg-black">
                    <div className="size-1 rounded-full bg-white/30" />
                </div>
            </div>
            <div className="flex flex-1 items-center justify-end gap-0.5">
                <span className="size-1 rounded-full bg-white" />
                <span className="size-1 rounded-[1px] bg-white/20" />
                <Wifi className="size-1.5 text-white" />
                <div className="relative flex items-center">
                    <span className="absolute -left-2 text-[3px] leading-none text-white">4G</span>
                    <Signal className="size-1.5 text-white" />
                </div>
            </div>
        </div>
    )
}

function BottomNav() {
    return (
        <div className="flex items-center justify-evenly border-t border-zinc-800 py-0.5">
            <ArrowLeft className="size-1.5 text-zinc-500" />
            <Circle className="size-1.5 text-zinc-500" />
            <Menu className="size-1.5 text-zinc-500" />
        </div>
    )
}

type Phase = "loading" | "linking" | "linked"

export const Vincular_Device = () => {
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
        <div
            aria-hidden="true"
            className="pointer-events-none w-64 select-none overflow-hidden rounded border border-border bg-background sm:w-72"
        >
            <div className="flex items-start relative justify-center gap-4 p-4">

                {phase === "linked" && (
                <div className="absolute w-full h-full flex justify-center items-center bg-black/50 z-10">
                    <div className="py-3 flex flex-col items-center gap-1 px-1 bg-green-800/50 w-full border border-green-800">
                        <div className="flex size-5 items-center justify-center rounded-full bg-green-600/15">
                            <Check className="size-3 text-green-600" />
                        </div>
                        <span className="text-center text-xs font-medium leading-tight text-accent-foreground">
                            Vinculado correctamente
                        </span>
                    </div>
                </div>
                )}

                {/* Celular 1 · instalando app */}
                <div className="relative flex h-48 w-28 flex-col overflow-hidden rounded-lg border border-border bg-zinc-950">
                    <StatusBar />
                    <div className="flex flex-1 flex-col bg-zinc-950">
                        <div className="flex items-center justify-between px-1.5 py-1">
                            <ArrowLeft className="size-2 text-white" />
                            <div className="flex size-2 items-center justify-center rounded-full bg-zinc-700">
                                <User className="size-1.5 text-white" />
                            </div>
                        </div>

                        <div className="flex items-start gap-1.5 px-1.5">
                            <img src="/brand/darkicon.webp" alt="" className="size-6 shrink-0 rounded" />
                            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                <span className="truncate text-[5px] font-medium leading-tight text-white">
                                    TrustLink Control
                                </span>
                                {phase === "loading" ? (
                                    <span className="text-[4px] leading-none text-zinc-400">Instalando</span>
                                ) : (
                                    <span className="flex items-center gap-0.5 text-[4px] leading-none text-green-500">
                                        <Check className="size-1.5" /> Instalado
                                    </span>
                                )}
                                <div className="mt-0.5 h-1 overflow-hidden rounded-full bg-zinc-800">
                                    <ProgressBar from={20} to={100} duration={3500} onComplete={handleInstallComplete} />
                                </div>
                            </div>
                        </div>

                        <div className="mt-1 flex flex-1 flex-col gap-1 overflow-hidden border-t border-zinc-800 p-1.5">
                            <Skeleton className="h-1.5 w-full bg-zinc-800" />
                            <Skeleton className="h-1.5 w-full bg-zinc-800" />
                            <Skeleton className="h-1.5 w-full bg-zinc-800" />
                            <span className="border border-neutral-600/50" />
                            <Skeleton className="h-1.5 w-full bg-zinc-800" />
                            <Skeleton className="h-1.5 w-full bg-zinc-800" />
                            <Skeleton className="h-1.5 w-full bg-zinc-800" />
                            <Skeleton className="h-1.5 w-1/2 bg-zinc-800" />
                            <span className="border border-neutral-600/50" />
                            <Skeleton className="h-1.5 w-full bg-zinc-800" />
                            <Skeleton className="h-1.5 w-full bg-zinc-800" />
                            <Skeleton className="h-1.5 w-1/2 bg-zinc-800" />
                        </div>
                    </div>
                    <BottomNav />
                </div>

                {/* Celular 2 · vinculación */}
                <div
                    className="relative flex h-48 w-28 flex-col overflow-hidden rounded-lg border border-border bg-zinc-950 transition-all duration-500 ease-out"
                >
                    <StatusBar />
                    <div className="flex flex-1 flex-col items-center justify-center bg-zinc-50 px-1">

                        {phase === "loading" ? (
                            <div className="flex flex-col items-center gap-1">
                                <Lock className="size-3 text-zinc-400" />
                                <span className="text-[5px] leading-none text-zinc-400">Esperando…</span>
                            </div>
                        ) :
                            <>
                                {/* Header */}
                                <div className="flex flex-row justify-start w-full px-1 gap-1 mb-2">
                                    <Skeleton className="h-2 w-2" />
                                    <Skeleton className="h-2 w-16" />
                                </div>

                                <div className="flex flex-col items-center w-full px-1">
                                    <Skeleton className="h-3 w-16 mb-1" />
                                    <Skeleton className="h-1 w-24" />
                                    <Skeleton className="h-1 w-24" />
                                </div>

                                <div className="w-full mt-2 px-2">
                                    <p className="text-[5px] text-black">Código de vinculación:</p>
                                </div>
                                <div className="flex w-full flex-col items-center px-2">
                                    <div className="flex flex-row justify-center w-full mb-1">
                                        {["P", "R", "N", "T"].map((elemnt, index) => (
                                            <div className="w-7 text-black text-center text-[6px] border-b border-border" key={index}>{elemnt}</div>
                                        ))}
                                        <div className="w-4 text-black text-center text-[6px]">-</div>
                                        {["X", "X", "X", "X"].map((elemnt, index) => (
                                            <div className="w-7 text-black text-center text-[6px] border-b border-border" key={index}>{elemnt}</div>
                                        ))}
                                        <div className="w-4 text-black text-center text-[6px]">-</div>
                                        {["X", "X", "X", "X"].map((elemnt, index) => (
                                            <div className="w-7 text-black text-center text-[6px] border-b border-border" key={index}>{elemnt}</div>
                                        ))}
                                    </div>
                                    <Skeleton className="h-1 w-24 mb-1" />
                                    <div className={cn(
                                        "flex w-full items-center justify-center gap-1 rounded py-0.5 text-[6px] text-white",
                                        phase === "linking" ? "bg-neutral-700" : "bg-indigo-700/80")}>
                                        {phase === "linking" ? <><Spinner className="size-2.5" /> Vinculando</> : (<>Vincular</>)}
                                    </div>
                                </div>
                                <div className="h-4 mt-1">
                                    {phase === "linked" ? (
                                        <div className="flex flex-row items-center gap-1 px-1 bg-green-700/20 border border-green-700/50">
                                            <div className="flex size-3 items-center justify-center rounded-full bg-green-600/15">
                                                <Check className="size-2 text-green-600" />
                                            </div>
                                            <span className="text-center text-[5px] font-medium leading-tight text-green-700">
                                                Vinculado correctamente
                                            </span>
                                        </div>
                                    ) : <p className="text-[6px] text-black px-1 text-center border border-transparent">Vincula los dispostivos</p>}
                                </div>
                                <Skeleton className="h-10 w-full rounded" />
                            </>}

                    </div>
                    <BottomNav />
                </div>
            </div>
        </div>
    )
}