import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import api from '@/services/http/client';
import { useAuthStore } from '@/store/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Spinner } from '@/components/ui/spinner';
import { DASHBOARD_SECTION_PATHS } from '@/app/route-paths';
import { API_ENDPOINTS } from '@/lib/endpoints';
import { notify, notifyFromError } from '@/lib/notifications';

type Props = {
  onSuccess?: () => void;
  onSwitchRegister?: () => void;
  showRegisterLink?: boolean;
};

export function LoginForm({ onSuccess, onSwitchRegister, showRegisterLink = true }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const login = useAuthStore((state) => state.login);
  const navigate = useNavigate();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await api.post(API_ENDPOINTS.auth.login, { email, password });
      login(
        response.data.user,
        response.data.access_token,
        response.data.refresh_token,
        response.data.expires_in
      );
      notify.success('Sesión iniciada', response.data.user?.display_name || response.data.user?.email);
      onSuccess?.();
      navigate(DASHBOARD_SECTION_PATHS.overview);
    } catch (err: any) {
      setError(notifyFromError(err, 'Error al iniciar sesión'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && (
        <Alert variant="destructive" className="border-destructive/40 bg-destructive/10">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-2">
        <Label htmlFor="login-email">Correo electrónico</Label>
        <Input id="login-email" type="email" placeholder="nombre@correo.com" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" />
      </div>

      <div className="space-y-2">
        <Label htmlFor="login-password">Contraseña</Label>
        <div className="relative">
          <Input id="login-password" type={showPassword ? 'text' : 'password'} className="pr-10" value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password" />
          <Button type="button" variant="ghost" size="icon" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} className="absolute right-0 top-0 text-muted-foreground hover:text-foreground">
            {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
          </Button>
        </div>
      </div>

      <Button type="submit" className="w-full gap-2" disabled={loading}>
        {loading ? <><Spinner /> Accediendo...</> : 'Iniciar sesión'}
      </Button>

      {showRegisterLink && (
        <p className="pt-1 text-center text-sm text-muted-foreground">
          ¿No tienes cuenta?{' '}
          {onSwitchRegister ? (
            <Button type="button" variant="link" size="xs" onClick={onSwitchRegister} className="h-auto p-0 text-sm font-medium">Crear cuenta</Button>
          ) : (
            <Button variant="link" size="xs" render={<Link to="/register" />} nativeButton={false} className="h-auto p-0 text-sm font-medium">Crear cuenta</Button>
          )}
        </p>
      )}
    </form>
  );
}
