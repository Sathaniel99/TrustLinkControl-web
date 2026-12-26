import * as React from "react"
import { Check } from "lucide-react"
import { cn } from "cn"

interface StepPanelProps {
    icon: React.ReactNode
    title: string
    subtitle?: string
    children: React.ReactNode
    className?: string
}

/** Marco decorativo común para los esquemas ilustrativos de «Cómo funciona». */
export function StepPanel({
    icon,
    title,
    subtitle,
    children,
    className,
}: StepPanelProps) {
    return (
        <div
            aria-hidden="true"
            className={cn(
                "pointer-events-none w-64 select-none overflow-hidden rounded border border-border bg-background sm:w-72",
                className
            )}
        >
            <div className="flex items-center gap-2.5 border-b border-border/60 bg-primary/5 px-4 py-3">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
                    {icon}
                </div>
                <div className="min-w-0">
                    <p className="text-sm font-semibold leading-tight">{title}</p>
                    {subtitle && (
                        <p className="text-[11px] leading-tight text-muted-foreground">
                            {subtitle}
                        </p>
                    )}
                </div>
            </div>
            <div className="p-3.5">{children}</div>
        </div>
    )
}

/** Interruptor dibujado: decorativo, sin foco ni rol interactivo. */
export function StaticToggle({ on = true }: { on?: boolean }) {
    return (
        <span
            className={cn(
                "inline-flex h-4 w-7 shrink-0 items-center rounded-full border-2 p-[1px]",
                on ? "justify-end border-primary bg-primary" : "justify-start border-transparent bg-muted"
            )}
        >
            <span
                className={cn(
                    "block size-2.5 shrink-0 rounded-[100%] shadow-sm",
                    on ? "bg-background" : "bg-muted-foreground/70"
                )}
            />
        </span>
    )
}

/** Casilla dibujada: decorativa, sin foco ni rol interactivo. */
export function StaticCheck({ checked = true }: { checked?: boolean }) {
    return (
        <span
            className={cn(
                "inline-flex size-4 shrink-0 items-center justify-center rounded-[5px] border",
                checked
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-input"
            )}
        >
            {checked && <Check className="size-3" strokeWidth={3} />}
        </span>
    )
}
