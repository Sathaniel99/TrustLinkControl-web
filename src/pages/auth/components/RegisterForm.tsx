import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Check, Copy, Eye, EyeOff } from 'lucide-react';
import api from '@/services/http/client';
import { API_ENDPOINTS } from '@/lib/endpoints';
import { notify, notifyFromError } from '@/lib/notifications';
import { ROUTES } from '@/app/route-paths';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Terms } from '@/components/terms/terms';
import { TERMS_SECTIONS, TERMS_STORAGE_KEY, TERMS_UPDATED, TERMS_VERSION } from '@/pages/legal/terms-content';

type Props = {
  onSwitchLogin?: () => void;
  showLoginLink?: boolean;
};

export function RegisterForm({ onSwitchLogin, showLoginLink = true }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [parentId, setParentId] = useState('');
  const [copied, setCopied] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!acceptedTerms) {
      setError('Debes aceptar los Términos y condiciones para crear una cuenta.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await api.post(API_ENDPOINTS.auth.register, { email, password, display_name: displayName });
      setParentId(response.data.parent_id);
      notify.success('Cuenta creada', 'Guarda tu Parent ID para vincular dispositivos.');
    } catch (err: any) {
      setError(notifyFromError(err, 'Error al registrarse'));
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
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">Guarda tu Parent ID para vincular dispositivos.</p>
        <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 p-3">
          <code className="break-all font-mono text-lg font-medium text-[color:var(--primary)]">{parentId}</code>
          <Button variant="ghost" size="sm" onClick={copy} className="shrink-0 gap-1">
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? 'Copiado' : 'Copiar'}
          </Button>
        </div>
        {onSwitchLogin ? (
          <Button className="w-full" onClick={onSwitchLogin}>
            Ir al login <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        ) : (
          <Button className="w-full" render={<Link to="/login" />} nativeButton={false}>
            Ir al login <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && (
        <Alert variant="destructive" className="border-destructive/40 bg-destructive/10">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="space-y-2">
        <Label htmlFor="register-name">Nombre</Label>
        <Input id="register-name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} required autoComplete="name" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="register-email">Correo electrónico</Label>
        <Input id="register-email" type="email" placeholder="nombre@correo.com" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="register-password">Contraseña (mín. 8)</Label>
        <div className="relative">
          <Input id="register-password" type={showPassword ? 'text' : 'password'} className="pr-10" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="new-password" />
          <Button type="button" variant="ghost" size="icon" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} className="absolute right-0 top-0 text-muted-foreground hover:text-foreground">
            {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
          </Button>
        </div>
      </div>
            <div className="flex items-start gap-3">
        <Checkbox
          id="register-terms"
          checked={acceptedTerms}
          onCheckedChange={(value) => setAcceptedTerms(value === true)}
          aria-label="Aceptar términos y condiciones"
        />
        <div className="grid gap-1.5 leading-none">
          <Label htmlFor="register-terms" className="text-xs leading-relaxed font-normal text-muted-foreground">
            Al crear una cuenta aceptas los{' '}
            <button
              type="button"
              className="font-medium text-primary underline-offset-4 hover:underline"
              onClick={() => setTermsOpen(true)}
            >
              Términos y condiciones
            </button>
            .
          </Label>
        </div>
      </div>
      <Button type="submit" className="w-full" disabled={loading || !acceptedTerms}>
        {loading ? 'Creando...' : 'Crear cuenta'}
      </Button>

      <Dialog open={termsOpen} onOpenChange={setTermsOpen}>
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto rounded-2xl border-border bg-background p-4 text-foreground sm:p-6">
          <DialogHeader className="sr-only">
            <DialogTitle>Términos y condiciones</DialogTitle>
            <DialogDescription>Lee y acepta los términos para crear tu cuenta.</DialogDescription>
          </DialogHeader>
          <Terms
            title="Términos y condiciones"
            name="Skim"
            version={TERMS_VERSION}
            updated={TERMS_UPDATED}
            sections={TERMS_SECTIONS}
            onAccept={async (version) => {
              localStorage.setItem(TERMS_STORAGE_KEY, version);
              setAcceptedTerms(true);
              notify.success('Términos aceptados', `Versión ${version} registrada en este dispositivo.`);
              setTermsOpen(false);
            }}
            onDecline={() => setTermsOpen(false)}
          />
        </DialogContent>
      </Dialog>
      {showLoginLink && (
        <p className="pt-1 text-center text-sm text-muted-foreground">
          ¿Ya tienes cuenta?{' '}
          {onSwitchLogin ? (
            <Button type="button" variant="link" size="xs" onClick={onSwitchLogin} className="h-auto p-0 text-sm font-medium">Inicia sesión</Button>
          ) : (
            <Button variant="link" size="xs" render={<Link to={ROUTES.login} />} nativeButton={false} className="h-auto p-0 text-sm font-medium">Inicia sesión</Button>
          )}
        </p>
      )}
    </form>
  );
}
