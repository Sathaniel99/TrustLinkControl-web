import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Check, Copy, Eye, EyeOff } from 'lucide-react';
import api from '@/services/http/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AuthShell } from '@/pages/auth/components/AuthShell';

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [parentId, setParentId] = useState('');
  const [copied, setCopied] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await api.post('/api/auth/register', { email, password, display_name: displayName });
      setParentId(response.data.parent_id);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Error al registrarse');
    } finally {
      setLoading(false);
    }
  };

  const copy = async () => {
    await navigator.clipboard.writeText(parentId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (parentId) {
    return (
      <AuthShell titleId="created-title" title="Cuenta creada" subtitle="Guarda tu Parent ID para vincular dispositivos">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 p-3">
            <code className="break-all font-mono text-lg font-medium text-[color:var(--primary)]">{parentId}</code>
            <Button variant="ghost" size="sm" onClick={copy} className="shrink-0 gap-1">
              {copied ? <Check size={15} /> : <Copy size={15} />}
              {copied ? 'Copiado' : 'Copiar'}
            </Button>
          </div>
          <Button className="w-full" render={<Link to="/login" />}>
            Ir al login <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      titleId="register-title"
      title="Crear cuenta"
      subtitle="Genera tu cuenta maestra"
      footer={<p className="mt-[22px] text-center text-sm text-muted-foreground">¿Ya tienes cuenta? <Link to="/login" className="font-medium text-[color:var(--primary)] no-underline hover:underline">Inicia sesión</Link></p>}
    >
      <form onSubmit={submit} className="space-y-4">
        {error && (
          <Alert variant="destructive" className="border-destructive/40 bg-destructive/10">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="space-y-2">
          <Label htmlFor="name">Nombre</Label>
          <Input id="name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Correo electrónico</Label>
          <Input id="email" type="email" placeholder="nombre@correo.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Contraseña (mín. 8)</Label>
          <div className="relative">
            <Input id="password" type={showPassword ? 'text' : 'password'} className="pr-10" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} required />
            <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} className="absolute right-0 top-0 grid h-10 w-10 place-items-center text-muted-foreground hover:text-foreground">
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? 'Creando...' : 'Crear cuenta'}
        </Button>
      </form>
    </AuthShell>
  );
}
