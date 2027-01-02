import { Frame, FramePanel } from "@/components/reui/frame"
import { Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperTitle, StepperTrigger } from "@/components/reui/stepper"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import { RiCheckboxBlankCircleLine, RiCheckLine } from "@remixicon/react"
import { useId, useRef, useState } from "react"
import { z } from "zod"
import { REGEXP_ONLY_DIGITS_AND_CHARS } from "input-otp"
import {
    InputOTP,
    InputOTPGroup,
    InputOTPSeparator,
    InputOTPSlot,
} from "@/components/ui/input-otp"

/* ------------------------------ Zod schemas ------------------------------ */

const emailSchema = z.object({
    email: z
        .string()
        .min(1, "El email es requerido.")
        .email("Ingresa un email válido."),
})

const otpSchema = z.object({
    code: z
        .string()
        .min(1, "El código es requerido.")
        .length(6, "El código debe tener 6 dígitos.")
        .regex(/^\d+$/, "Solo se permiten números."),
})

const passwordSchema = z
    .object({
        password: z
            .string()
            .min(8, "Mínimo 8 caracteres.")
            .regex(/[A-Z]/, "Debe contener al menos una mayúscula.")
            .regex(/[0-9]/, "Debe contener al menos un número."),
        confirmPassword: z.string().min(1, "Confirma tu contraseña."),
    })
    .refine((data) => data.password === data.confirmPassword, {
        message: "Las contraseñas no coinciden.",
        path: ["confirmPassword"],
    })

type FieldErrors = Record<string, string>

function collectErrors(error: z.ZodError): FieldErrors {
    const out: FieldErrors = {}
    for (const issue of error.issues) {
        const key = String(issue.path[0] ?? "")
        if (key && !out[key]) out[key] = issue.message
    }
    return out
}

/* -------------------------- Endpoints ficticios ------------------------- */

const delay = (ms = 900) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** Simula POST /auth/forgot-password */
async function requestPasswordReset(email: string) {
    await delay()
    if (email.toLowerCase() === "notfound@example.com") {
        throw new Error("No existe una cuenta con ese email.")
    }
    return { ok: true as const }
}

/** Simula POST /auth/verify-otp */
async function verifyOtp(code: string) {
    await delay()
    if (code !== "123456") {
        throw new Error("Código incorrecto. Inténtalo de nuevo.")
    }
    return { ok: true as const }
}

/** Simula POST /auth/reset-password */
async function resetPassword(_password: string) {
    await delay()
    return { ok: true as const }
}

/* ------------------------------ Pasos / UI ------------------------------ */

const steps = [
    { title: "Verificación", detail: "Verifica tu email." },
    { title: "Código OTP", detail: "Confirma tu email con nuestro código OTP." },
    { title: "Contraseña", detail: "Establece una nueva contraseña." },
]

const completedIndicator = (
    <span className="border-green-600 bg-green-600/30 text-green-600 flex size-5 items-center justify-center rounded-full border-2">
        <RiCheckLine aria-hidden="true" />
    </span>
)

const pendingIndicator = (
    <RiCheckboxBlankCircleLine className="text-ring/60 size-3.5" aria-hidden="true" />
)

const loadingIndicator = <Spinner className="text-yellow-400" />

const indicators = {
    completed: completedIndicator,
    inactive: pendingIndicator,
    loading: loadingIndicator,
}

// const inputClassName =
//     "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive"

/* ------------------------------ Component ------------------------------- */

const TitleFormStep = ({ step, length, title, detail }: { step: number, length: number, title: string, detail: string }) => {

    return (
        <>
            <div className="w-full text-center m-0">
                <Badge className="bg-blue-500/10 text-blue-600 dark:text-blue-400">
                    Paso {step} de {length}
                </Badge>
                <div className="">
                    <h2 className="text-lg font-semibold tracking-tight text-foreground">
                        {title}
                    </h2>
                    <p className="text-muted-foreground text-sm text-pretty leading-relaxed">
                        {detail}
                    </p>
                </div>
            </div>
        </>
    )
}

export const ForgotPasswordForm = () => {
    const id = useId()
    const panelId = `${id}-panel`
    const prevRef = useRef<HTMLButtonElement>(null)
    const nextRef = useRef<HTMLButtonElement>(null)

    /** Paso visible actualmente. */
    const [current, setCurrent] = useState(1)
    /** Pasos cuya API ya respondió con éxito. */
    const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set())
    const [isLoading, setIsLoading] = useState(false)
    const [serverError, setServerError] = useState<string | null>(null)
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

    /* Estado de los formularios */
    const [email, setEmail] = useState("")
    const [code, setCode] = useState("")
    const [password, setPassword] = useState("")
    const [confirmPassword, setConfirmPassword] = useState("")

    const allDone = current > steps.length

    /**
     * Solo se puede navegar hasta el primer paso no completado + 1.
     * Ej.: si completé 1 y 2, `maxReachable = 3`.
     */
    const maxReachable = Math.min(completedSteps.size + 1, steps.length + 1)
    const canGoTo = (step: number) => step >= 1 && step <= maxReachable

    function advanceTo(step: number) {
        setCurrent(step)
        setServerError(null)
        setFieldErrors({})
        if (step === 1) nextRef.current?.focus()
        if (step > steps.length) prevRef.current?.focus()
    }

    /** Navegación iniciada por el usuario (click en el nav o en Anterior). */
    function goTo(step: number) {
        if (isLoading || !canGoTo(step)) return
        advanceTo(step)
    }

    /** Validación + API + avance. Solo avanza si todo lo anterior está OK. */
    async function handleNext() {
        setServerError(null)
        setFieldErrors({})

        /* 1) Validación con Zod según el paso actual */
        let valid = true
        if (current === 1) {
            const parsed = emailSchema.safeParse({ email })
            if (!parsed.success) {
                setFieldErrors(collectErrors(parsed.error))
                valid = false
            }
        } else if (current === 2) {
            const parsed = otpSchema.safeParse({ code })
            if (!parsed.success) {
                setFieldErrors(collectErrors(parsed.error))
                valid = false
            }
        } else if (current === 3) {
            const parsed = passwordSchema.safeParse({ password, confirmPassword })
            if (!parsed.success) {
                setFieldErrors(collectErrors(parsed.error))
                valid = false
            }
        }
        if (!valid) return

        /* 2) Llamada al endpoint ficticio (solo si el paso aún no está completo) */
        if (!completedSteps.has(current)) {
            try {
                setIsLoading(true)
                if (current === 1) await requestPasswordReset(email)
                else if (current === 2) await verifyOtp(code)
                else if (current === 3) await resetPassword(password)
            } catch (err) {
                setServerError(
                    err instanceof Error ? err.message : "Ocurrió un error inesperado.",
                )
                return
            } finally {
                setIsLoading(false)
            }
        }

        /* 3) Marcar paso como completado y avanzar */
        setCompletedSteps((prev) => new Set(prev).add(current))
        advanceTo(current + 1)
    }

    const nextLabel = isLoading
        ? "Verificando..."
        : allDone
            ? "Finalizado"
            : current === steps.length
                ? "Finalizar"
                : "Siguiente"

    return (
        <Stepper
            value={current}
            onValueChange={goTo}
            orientation="vertical"
            indicators={indicators}
            className="mx-auto max-w-2xl"
            aria-label="Recuperar contraseña"
        >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
                {/* ---------------- Navegación lateral ---------------- */}
                <Frame
                    variant="ghost"
                    spacing="xs"
                    className="w-36 shrink-0 bg-transparent p-0 [--frame-panel-py-base:--spacing(1.5)]"
                >
                    <StepperNav className="gap-1.5">
                        {steps.map((item, index) => {
                            const step = index + 1
                            const status =
                                step < current
                                    ? "completado"
                                    : step === current
                                        ? "en progreso"
                                        : "pendiente"

                            return (
                                <StepperItem
                                    key={item.title}
                                    step={step}
                                    loading={isLoading && step === current}
                                >
                                    <StepperTrigger
                                        tabIndex={allDone && step === steps.length ? 0 : undefined}
                                        id={`${id}-tab-${step}`}
                                        aria-controls={panelId}
                                        aria-disabled={!canGoTo(step) || isLoading}
                                        render={<FramePanel />}
                                        className="
                                        transition-all
                                        hover:bg-muted/50 data-[state=active]:bg-muted/50 bg-transparent
                                        w-full gap-2 shadow-none
                                        rounded
                                        border-transparent px-[calc(var(--frame-panel-px)-1px)] data-[state=active]:border-(--frame-panel-border-color)
                                        aria-disabled:pointer-events-none aria-disabled:opacity-60
                                    "
                                    >
                                        <StepperIndicator className="size-3.5 overflow-visible bg-transparent data-[state=active]:bg-transparent data-[state=completed]:bg-transparent" />
                                        <StepperTitle className="data-[state=inactive]:text-muted-foreground min-w-0 flex-1 truncate leading-5 data-[state=active]:text-blue-500">
                                            {item.title}
                                        </StepperTitle>
                                        <span className="sr-only">, {status}</span>
                                        {step === current && (
                                            <span
                                                aria-hidden="true"
                                                className="pointer-events-none absolute inset-s-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-e-full bg-blue-500"
                                            />
                                        )}
                                    </StepperTrigger>
                                </StepperItem>
                            )
                        })}
                    </StepperNav>
                </Frame>

                <Separator aria-hidden="true" className="sm:hidden" />
                <Separator
                    aria-hidden="true"
                    orientation="vertical"
                    className="hidden sm:block"
                />

                {/* ---------------- Panel + botones ---------------- */}
                <div className="flex min-w-0 flex-1 flex-col gap-3 px-2 text-start sm:px-0">
                    <StepperPanel>
                        {/* Paso 1 — Email */}
                        <StepperContent value={1}>
                            <Field id={panelId} className="space-y-3">
                                <TitleFormStep step={1} length={steps.length} title={steps[0].title} detail={steps[0].detail} />
                                <Separator className={"border border-border m-0"} />
                                <Field className="">
                                    <Label htmlFor={`${id}-email`} className="text-sm font-medium">
                                        Email:
                                    </Label>
                                    <Input
                                        id={`${id}-email`}
                                        type="email"
                                        autoComplete="email"
                                        placeholder="tu@email.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        aria-invalid={!!fieldErrors.email}
                                        aria-describedby={
                                            fieldErrors.email ? `${id}-email-error` : undefined
                                        }
                                        disabled={isLoading}
                                        className="border-border"
                                    />
                                    <div className="h-5">
                                        {fieldErrors.email && (
                                            <FieldError id={`${id}-email-error`} className="text-xs bg-destructive/10 p-1 border border-destructive/60 rounded">
                                                {fieldErrors.email}
                                            </FieldError>
                                        )}
                                    </div>
                                    <FieldDescription className="text-xs">
                                        Prueba con cualquier email (usa{" "}
                                        <code>notfound@example.com</code> para simular error).
                                    </FieldDescription>
                                </Field>
                            </Field>
                        </StepperContent>

                        {/* Paso 2 — OTP */}
                        <StepperContent value={2}>
                            <div id={panelId} className="space-y-3">
                                <TitleFormStep step={2} length={steps.length} title={steps[0].title} detail={steps[0].detail} />
                                <Separator className={"border border-border"} />
                                <Field className="">
                                    <Label htmlFor={`${id}-code`} className="text-sm font-medium">
                                        Código OTP
                                    </Label>
                                    <InputOTP
                                        id={`${id}-code`}
                                        value={code}
                                        maxLength={6}
                                        onChange={(value) => setCode(value)}
                                        onComplete={() => {
                                            // opcional: auto-avanzar cuando los 6 dígitos estén completos
                                            // setCode(value)
                                            // if (!isLoading) handleNext()
                                        }}
                                        disabled={isLoading}
                                        aria-invalid={!!fieldErrors.code}
                                        aria-describedby={
                                            fieldErrors.code ? `${id}-code-error` : undefined
                                        }
                                        pattern={REGEXP_ONLY_DIGITS_AND_CHARS}
                                    >
                                        <InputOTPGroup>
                                            <InputOTPSlot index={0} />
                                            <InputOTPSlot index={1} />
                                            <InputOTPSlot index={2} />
                                        </InputOTPGroup>
                                        <InputOTPSeparator />
                                        <InputOTPGroup>
                                            <InputOTPSlot index={3} />
                                            <InputOTPSlot index={4} />
                                            <InputOTPSlot index={5} />
                                        </InputOTPGroup>
                                    </InputOTP>
                                    <div className="h-5">
                                        {fieldErrors.code && (
                                            <FieldError id={`${id}-code-error`} className="text-xs bg-destructive/10 p-1 border border-destructive/60 rounded">
                                                {fieldErrors.code}a
                                            </FieldError>
                                        )}
                                    </div>
                                    <p className="text-muted-foreground text-xs">
                                        Pista: el código válido es <code>123456</code>.
                                    </p>
                                </Field>
                            </div>
                        </StepperContent>

                        {/* Paso 3 — Contraseña */}
                        <StepperContent value={3}>
                            <div id={panelId} className="space-y-3">
                                <TitleFormStep step={3} length={steps.length} title={steps[0].title} detail={steps[0].detail} />
                                <Separator className={"border border-border"} />
                                <div className="space-y-1.5">
                                    <Label htmlFor={`${id}-password`} className="text-sm font-medium">
                                        Nueva contraseña:
                                    </Label>
                                    <Input
                                        id={`${id}-password`}
                                        type="password"
                                        autoComplete="new-password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        aria-invalid={!!fieldErrors.password}
                                        aria-describedby={
                                            fieldErrors.password ? `${id}-password-error` : undefined
                                        }
                                        disabled={isLoading}
                                        className="border-border"
                                    />
                                    <div className="h-5">
                                        {fieldErrors.password && (
                                            <FieldError id={`${id}-password-error`} className="text-xs bg-destructive/10 p-1 border border-destructive/60 rounded">
                                                {fieldErrors.password}
                                            </FieldError>
                                        )}
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor={`${id}-confirm`} className="text-sm font-medium">
                                        Confirmar contraseña:
                                    </Label>
                                    <Input
                                        id={`${id}-confirm`}
                                        type="password"
                                        autoComplete="new-password"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        aria-invalid={!!fieldErrors.confirmPassword}
                                        aria-describedby={
                                            fieldErrors.confirmPassword
                                                ? `${id}-confirm-error`
                                                : undefined
                                        }
                                        disabled={isLoading}
                                        className="border-border"
                                    />
                                    <div className="h-5">
                                        {fieldErrors.confirmPassword && (
                                            <FieldError id={`${id}-confirm-error`} className="text-xs bg-destructive/10 p-1 border border-destructive/60 rounded">
                                                {fieldErrors.confirmPassword}
                                            </FieldError>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </StepperContent>

                        {/* Paso final */}
                        <StepperContent value={steps.length + 1}>
                            <div id={panelId}>
                                <p className="text-muted-foreground text-xs">
                                    Todos los {steps.length} pasos completados
                                </p>
                                <p className="text-sm font-medium">Contraseña actualizada</p>
                                <p className="text-muted-foreground text-sm text-pretty">
                                    Tu contraseña se restableció correctamente. Ya puedes iniciar
                                    sesión.
                                </p>
                            </div>
                        </StepperContent>
                    </StepperPanel>

                    {serverError && (
                        <p role="alert" className="text-destructive text-sm">
                            {serverError}
                        </p>
                    )}

                    <div className="flex justify-start gap-2">
                        <Button
                            ref={prevRef}
                            variant="outline"
                            size="sm"
                            disabled={current === 1 || isLoading}
                            onClick={() => goTo(current - 1)}
                        >
                            Anterior
                        </Button>
                        <Button
                            ref={nextRef}
                            variant="outline"
                            size="sm"
                            disabled={allDone || isLoading}
                            onClick={handleNext}
                        >
                            {nextLabel}
                        </Button>
                    </div>
                </div>
            </div>
        </Stepper>
    )
}