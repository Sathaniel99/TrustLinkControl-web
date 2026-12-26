"use client";

import { useState } from "react";
import { Check, Copy, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

type CodeDisplayProps = {
    code: string;               // "PRNT-XXXX-XXXX-XXXX"
    maskable?: boolean;         // mostrar botón de ocultar
    className?: string;
    onCopied?: () => void;
};

export function CodeDisplay({
    code,
    maskable = true,
    className,
    onCopied,
}: CodeDisplayProps) {
    const [copied, setCopied] = useState(false);
    const [hidden, setHidden] = useState(false);

    const groups = code.split("-");

    const copy = async () => {
        await navigator.clipboard.writeText(code);
        setCopied(true);
        onCopied?.();
        setTimeout(() => setCopied(false), 1500);
    };

    return (
        <div
            className={cn(
                "flex items-center gap-3 rounded border border-white/10 max-w-96",
                "bg-linear-to-br from-neutral-900 via-neutral-950 to-black",
                "px-2 py-1 shadow-lg shadow-black/40",
                className
            )}
        >
            {/* Segmentos */}
            <Tooltip>
                <TooltipTrigger render={<span className={cn('block truncate', className)} />}>
                    <div className={cn("flex items-center gap-1 font-mono tracking-widest select-all", hidden && "blur-[6px] select-none")}>
                        {groups.map((g, i) => (
                            <span key={i} className="flex items-center gap-2">
                                <span className="rounded bg-white/5 px-2.5 py-1 text-[12px] text-white ring-1 ring-inset ring-white/10 shadow-inner shadow-black/50">
                                    {g}
                                </span>
                                {i < groups.length - 1 && (
                                    <span className="text-white/30">-</span>
                                )}
                            </span>
                        ))}
                    </div>
                </TooltipTrigger>
                <TooltipContent className={hidden ? "hidden" : ""} >{code}</TooltipContent>
            </Tooltip>

            {/* Acciones */}
            <div className="ml-auto flex items-center gap-1">
                {maskable && (
                    <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => setHidden((v) => !v)}
                        className="h-8 w-8 text-white/60 hover:text-white hover:bg-white/10"
                        aria-label={hidden ? "Mostrar código" : "Ocultar código"}
                    >
                        {hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </Button>
                )}

                <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={copy}
                    className="h-8 w-8 text-white/60 hover:text-white hover:bg-white/10"
                    aria-label="Copiar código"
                >
                    {copied ? (
                        <Check className="h-4 w-4 text-emerald-400" />
                    ) : (
                        <Copy className="h-4 w-4" />
                    )}
                </Button>
            </div>
        </div>
    );
}