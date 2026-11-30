import { AuthShell } from '@/pages/auth/components/AuthShell';
import { LoginForm } from '@/pages/auth/components/LoginForm';

export default function Login() {
  return (
    <AuthShell
      titleId="login-title"
      title="Iniciar sesión"
      subtitle="Accede a tu cuenta maestra"
    >
      <LoginForm />
    </AuthShell>
  );
}
