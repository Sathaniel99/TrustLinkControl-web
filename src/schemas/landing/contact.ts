// schemas/landing/contact.ts
import { z } from "zod";

export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres.")
    .max(80, "El nombre no puede superar los 80 caracteres."),

  email: z
    .string()
    .trim()
    .min(1, "El correo es obligatorio.")
    .max(160, "El correo no puede superar los 160 caracteres.")
    .email("Introduce un correo válido."), // 👈 Así es correcto

  message: z
    .string()
    .trim()
    .min(10, "Cuéntanos un poco más (mínimo 10 caracteres).")
    .max(1000, "El mensaje no puede superar los 1000 caracteres."),
});

export type ContactFormValues = z.infer<typeof contactSchema>;