import { AuthShell } from "./components/AuthShell";
import { ForgotPasswordForm } from "./components/ForgotPasswordForm";

export default function ForgotPassword() {
    return (
        <AuthShell
            titleId="forgot-passw-title"
            title="Recuperar contraseña"
            subtitle="Recupera la contraseña de tu cuenta"
        >
            <ForgotPasswordForm />
        </AuthShell>)
}