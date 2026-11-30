import { AuthShell } from '@/pages/auth/components/AuthShell';
import { RegisterForm } from '@/pages/auth/components/RegisterForm';

export default function Register() {
  return (
    <AuthShell
      titleId="register-title"
      title="Crear cuenta"
      subtitle="Genera tu cuenta maestra"
    >
      <RegisterForm />
    </AuthShell>
  );
}
