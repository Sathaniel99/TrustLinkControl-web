import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollSpySection } from "@/components/ui/scroll-spy"
import { Textarea } from "@/components/ui/textarea"
import { API_ENDPOINTS } from "@/lib/endpoints"
import { notify, notifyFromError } from "@/lib/notifications"
import { ContactFormValues, contactSchema } from "@/schemas/landing/contact"
import { api } from "@/services/http/client"
import { zodResolver } from "@hookform/resolvers/zod"
import { cn } from "cn"
import { useState } from "react"
import { Controller, useForm } from "react-hook-form"

export const Contact = () => {
    const [sent, setSent] = useState(false);
    const {
        control,
        handleSubmit,
        formState: { errors, isSubmitting },
        reset,
    } = useForm<ContactFormValues>({
        resolver: zodResolver(contactSchema),
        defaultValues: { name: "", email: "", message: "" },
        mode: "onBlur",
    });

    const onSubmit = async (values: ContactFormValues) => {
        setSent(false);
        try {
            await api.post(API_ENDPOINTS.landing.comments, values);
            setSent(true);
            reset();
            notify.success("Comentario guardado", "Gracias por tu recomendación.");
        } catch (error) {
            notifyFromError(error, "No se pudo guardar el comentario");
        }
    };

    return (
        <ScrollSpySection value="contacto" className="mx-auto grid max-w-6xl gap-6 px-4 py-14 sm:px-6 lg:grid-cols-[0.95fr_1.05fr]">
            <div>
                <h2 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">¿Tienes una idea o recomendación?</h2>
                <p className="mt-4 max-w-xl leading-relaxed text-muted-foreground">
                    Cuéntanos qué podemos mejorar. Tu nombre, correo y mensaje se guardan para revisión del equipo; no se envían correos ni se publican.
                </p>
            </div>

            <Card className="border-border bg-card">
                <CardHeader>
                    <CardTitle>Enviar mensaje</CardTitle>
                    <CardDescription>Los comentarios se guardan para revisión del equipo.</CardDescription>
                </CardHeader>
                <CardContent>
                    <form className="grid gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
                        <div className="grid gap-2">
                            <Label htmlFor="landing-name">Nombre</Label>
                            <Controller
                                control={control}
                                name="name"
                                render={({ field }) => (
                                    <Input
                                        id="landing-name"
                                        placeholder="Tu nombre"
                                        maxLength={80}
                                        aria-invalid={!!errors.name}
                                        aria-describedby={errors.name ? "landing-name-error" : undefined}
                                        {...field}
                                    />
                                )}
                            />
                            <div className={cn("h-7 py-1 px-2", errors.name && "rounded bg-destructive/20 border border-destructive")}>
                                {errors.name && (
                                    <p id="landing-name-error" className="text-sm text-destructive">
                                        {errors.name.message}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="landing-email">Correo</Label>
                            <Controller
                                control={control}
                                name="email"
                                render={({ field }) => (
                                    <Input
                                        id="landing-email"
                                        type="email"
                                        placeholder="tu@correo.com"
                                        maxLength={160}
                                        aria-invalid={!!errors.email}
                                        aria-describedby={errors.email ? "landing-email-error" : undefined}
                                        {...field}
                                    />
                                )}
                            />
                            <div className={cn("h-7 py-1 px-2", errors.email && "rounded bg-destructive/20 border border-destructive")}>
                                {errors.email && (
                                    <p id="landing-email-error" className="text-sm text-destructive">
                                        {errors.email.message}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="landing-message">Mensaje o recomendación</Label>
                            <Controller
                                control={control}
                                name="message"
                                render={({ field }) => (
                                    <Textarea
                                        id="landing-message"
                                        placeholder="Cuéntanos cómo podemos mejorar..."
                                        maxLength={1000}
                                        rows={5}
                                        aria-invalid={!!errors.message}
                                        aria-describedby={errors.message ? "landing-message-error" : undefined}
                                        {...field}
                                    />
                                )}
                            />
                            <div className={cn("h-7 py-1 px-2", errors.message && "rounded bg-destructive/20 border border-destructive")}>
                                {errors.message && (
                                    <p id="landing-message-error" className="text-sm text-destructive">
                                        {errors.message.message}
                                    </p>
                                )}
                            </div>
                        </div>

                        {sent && (
                            <Alert className="border-border bg-muted">
                                <AlertTitle>Comentario guardado.</AlertTitle>
                                <AlertDescription>
                                    Recibimos tu mensaje y lo hemos guardado para revisión. Gracias.
                                </AlertDescription>
                            </Alert>
                        )}

                        <Button className="rounded!" type="submit" size="lg" disabled={isSubmitting}>
                            {isSubmitting ? "Guardando..." : "Enviar comentario"}
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </ScrollSpySection>
    )
}
