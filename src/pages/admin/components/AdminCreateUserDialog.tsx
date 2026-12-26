import { useState, type FormEvent } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { API_ENDPOINTS } from '@/lib/endpoints';
import { notify, notifyFromError } from '@/lib/notifications';
import api from '@/services/http/client';
import type { AdminUser } from '@/types/admin';
import { isAdminUser, normalizeAdminUser } from '@/pages/admin/lib/adminResponse';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (user: AdminUser, parentId: string) => void;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AdminCreateUserDialog({ open, onOpenChange, onCreated }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [adminRole, setAdminRole] = useState(false);
  const [isPro, setIsPro] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const reset = () => {
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setDisplayName('');
    setAdminRole(false);
    setIsPro(false);
    setError('');
  };

  const close = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    const name = displayName.trim();

    if (!EMAIL_RE.test(normalizedEmail) || normalizedEmail.length > 160) {
      setError('Introduce un correo electrónico válido (máx. 160 caracteres).');
      return;
    }
    if (password.length < 8 || password.length > 128) {
      setError('La contraseña debe tener entre 8 y 128 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    if (name.length > 60) {
      setError('El nombre no puede superar los 60 caracteres.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await api.post<{ user: unknown; parent_id: unknown }>(API_ENDPOINTS.admin.createUser, {
        email: normalizedEmail,
        password,
        ...(name ? { display_name: name } : {}),
        role: adminRole ? 'admin' : 'usuario',
        is_pro: isPro,
      });
      if (!isAdminUser(res.data.user) || typeof res.data.parent_id !== 'string') {
        throw new Error('El servidor devolvió una respuesta inesperada.');
      }
      const created = normalizeAdminUser(res.data.user);
      notify.success('Usuario creado', `${created.email} ya puede iniciar sesión.`);
      onCreated(created, res.data.parent_id);
      close(false);
    } catch (err) {
      const detail = notifyFromError(err, 'No se pudo crear el usuario');
      setError(detail);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Crear usuario</DialogTitle>
          <DialogDescription>
            Se creará la cuenta en el servidor y se generará su Parent ID automáticamente.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-3">
          {error && (
            <Alert variant="destructive">
              <AlertTitle>No se pudo crear</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="create-user-email">Correo electrónico</Label>
            <Input
              id="create-user-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nombre@correo.com"
              autoComplete="off"
              maxLength={160}
              required
              disabled={submitting}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="create-user-name">Nombre visible (opcional)</Label>
            <Input
              id="create-user-name"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              placeholder="Nombre para mostrar"
              autoComplete="off"
              maxLength={60}
              disabled={submitting}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="create-user-password">Contraseña</Label>
              <Input
                id="create-user-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
                disabled={submitting}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="create-user-confirm">Confirmar contraseña</Label>
              <Input
                id="create-user-confirm"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
                disabled={submitting}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <div className="flex items-center gap-2">
              <Switch id="create-user-admin" checked={adminRole} onCheckedChange={setAdminRole} disabled={submitting} />
              <Label htmlFor="create-user-admin">Rol de administrador</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch id="create-user-pro" checked={isPro} onCheckedChange={setIsPro} disabled={submitting} />
              <Label htmlFor="create-user-pro">Plan Pro</Label>
            </div>
          </div>

          <DialogFooter className="pt-2">
            <DialogClose render={<Button variant="outline" disabled={submitting} />}>Cancelar</DialogClose>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Creando…' : 'Crear usuario'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default AdminCreateUserDialog;
