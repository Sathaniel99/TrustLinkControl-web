import { useState } from 'react';
import { Check, Copy, Eye, EyeOff, KeyRound, Lock, MailPlus, Pencil, ShieldCheck, Sparkles, Trash2, UserPlus, Users, X } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import { Item, ItemContent, ItemDescription } from '@/components/ui/item';
import { Label } from '@/components/ui/label';
import { Select, type SelectOption } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { notify, notifyFromError } from '@/lib/notifications';
import { cn } from '@/lib/utils';
import { changePassword, updateProfile } from '@/services/auth/authService';
import { useAuthStore } from '@/store/auth';
import { sectionDetails } from '@/components/dashboard/dashboard-types';
import { IconTile, PageHeader } from '@/components/dashboard/DashboardUi';
import { MockDataBadge } from '@/components/dashboard/MockDataBadge';

const cardClass = 'min-w-0 rounded-[10px] border border-border bg-card !shadow-none [--card-spacing:--spacing(3)]';
const cardHeaderClass = 'flex min-h-[46px] flex-row items-center justify-between gap-[12px] px-[15px] pb-[3px] pt-[12px]';
const cardContentClass = 'px-[15px] pb-[14px] pt-2';
const secondaryButtonClass = 'h-auto min-h-[30px] gap-1.5 rounded-lg border-border bg-card px-[11px] font-medium text-foreground shadow-none';

const baseBenefits = [
  'Vincular teléfonos con tu Parent ID',
  'Tiempo de pantalla y rutinas esenciales',
  'Control de apps y permisos por dispositivo',
];

const proBenefits = [
  'Estadísticas avanzadas y tendencias',
  'Dispositivos y perfiles ilimitados',
  'Rutinas personalizadas por horario',
  'Soporte prioritario',
];

const roleOptions: SelectOption[] = [
  { value: 'Adulto', label: 'Adulto' },
  { value: 'Menor', label: 'Menor' },
];

type Member = { id: string; name: string; detail: string; master?: boolean };

export default function Profile() {
  const { user, setSession, setUser } = useAuthStore();
  const [copied, setCopied] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editBusy, setEditBusy] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const details = sectionDetails.profile;
  const isPro = Boolean(user?.is_pro);
  const [members, setMembers] = useState<Member[]>(() => [
    { id: 'owner', name: user?.display_name || 'Tú', detail: user?.email || 'Cuenta maestra', master: true },
  ]);
  const [memberOpen, setMemberOpen] = useState(false);
  const [memberMode, setMemberMode] = useState<'create' | 'invite'>('create');
  const [memberName, setMemberName] = useState('');
  const [memberDetail, setMemberDetail] = useState('');
  const [memberRole, setMemberRole] = useState('Adulto');

  const openMemberDialog = (mode: 'create' | 'invite') => {
    setMemberMode(mode);
    setMemberName('');
    setMemberDetail('');
    setMemberRole('Adulto');
    setMemberOpen(true);
  };

  const submitMember = () => {
    const value = memberMode === 'create' ? memberName.trim() : memberDetail.trim();
    if (!value) return;
    setMembers((current) => [...current, memberMode === 'create'
      ? { id: `member-${Date.now()}`, name: value, detail: `Rol: ${memberRole}` }
      : { id: `member-${Date.now()}`, name: value.split('@')[0] || value, detail: value }]);
    setMemberOpen(false);
    notify.info(
      memberMode === 'create' ? 'Miembro creado en la vista previa' : 'Invitación preparada',
      'La gestión de miembros todavía no está conectada al servidor.'
    );
  };

  const copy = async () => {
    if (!user?.parent_id) return;
    await navigator.clipboard.writeText(user.parent_id);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const resetPasswordForm = () => {
    setPasswordError(null);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowCurrentPassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
  };

  const openPasswordDialog = () => {
    resetPasswordForm();
    setPasswordOpen(true);
  };

  const openEditDialog = () => {
    setEditName(user?.display_name || '');
    setEditError(null);
    setEditOpen(true);
  };

  const submitEditProfile = async () => {
    const displayName = editName.trim();
    if (!displayName) {
      setEditError('El nombre es obligatorio.');
      return;
    }
    if (displayName.length > 60) {
      setEditError('El nombre no puede superar 60 caracteres.');
      return;
    }
    setEditBusy(true);
    setEditError(null);
    try {
      const data = await updateProfile(displayName);
      setUser(data.user);
      setEditOpen(false);
      notify.success('Perfil actualizado', 'Tus datos de usuario se guardaron correctamente.');
    } catch (error) {
      const message = notifyFromError(error, 'No se pudo actualizar el perfil');
      setEditError(message);
    } finally {
      setEditBusy(false);
    }
  };

  const submitPassword = async () => {
    const current = currentPassword;
    const next = newPassword;
    const confirm = confirmPassword;
    if (!current || !next || !confirm) {
      setPasswordError('Completa todos los campos.');
      return;
    }
    if (next.length < 8 || next.length > 128) {
      setPasswordError('La nueva contraseña debe tener entre 8 y 128 caracteres.');
      return;
    }
    if (next !== confirm) {
      setPasswordError('La confirmación no coincide con la nueva contraseña.');
      return;
    }
    if (current === next) {
      setPasswordError('La nueva contraseña debe ser distinta a la actual.');
      return;
    }

    setPasswordBusy(true);
    setPasswordError(null);
    try {
      const data = await changePassword(current, next);
      setSession(data.user, data.access_token, data.refresh_token, data.expires_in);
      setPasswordOpen(false);
      resetPasswordForm();
      notify.success('Contraseña actualizada', 'Tu sesión se mantuvo activa con credenciales nuevas.');
    } catch (error) {
      const message = notifyFromError(error, 'No se pudo cambiar la contraseña');
      setPasswordError(message);
    } finally {
      setPasswordBusy(false);
    }
  };

  return (
    <>
      <PageHeader eyebrow={details.eyebrow} title="Perfil" description={details.description} />

      <Alert role="status" className="flex min-h-[38px] items-center gap-[9px] rounded-[9px] border-[color-mix(in_srgb,var(--chart-2)_21%,var(--border))] bg-[color-mix(in_srgb,var(--chart-2)_9%,var(--card))] px-[11px] py-[7px] text-sm leading-relaxed text-muted-foreground">
        <IconTile tone="blue" className="h-5 w-5"><ShieldCheck size={14} /></IconTile>
        <div className="min-w-0 flex-1">
          <AlertTitle className="inline font-semibold text-foreground">Cuenta maestra</AlertTitle>
          <span className="text-muted-foreground"> · </span>
          <AlertDescription className="inline text-sm leading-relaxed text-muted-foreground">Comparte tu Parent ID solo con dispositivos que formen parte de tu familia.</AlertDescription>
        </div>
      </Alert>

      <div className="grid items-start gap-[13px] md:grid-cols-2">
      <Card className={cn(cardClass, 'md:order-1')}>
        <CardHeader className={cn(cardHeaderClass, 'flex-col items-start gap-0 pb-0')}>
          <div className="flex w-full items-start justify-between gap-3">
            <div className="min-w-0">
              <CardTitle className="text-base font-semibold tracking-tight text-foreground">Información de la cuenta</CardTitle>
              <CardDescription className="mt-0.5 text-sm text-muted-foreground">Tu identidad dentro del panel familiar</CardDescription>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button variant="outline" size="sm" className={secondaryButtonClass} onClick={openEditDialog}>
                <Pencil size={14} /> Editar datos
              </Button>
              <Button variant="outline" size="sm" className={secondaryButtonClass} onClick={openPasswordDialog}>
                <Lock size={14} /> Cambiar contraseña
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className={cn(cardContentClass, 'grid grid-cols-2 gap-[7px]')}>
          <div className="grid min-w-0 grid-cols-[minmax(0,auto)_minmax(0,1fr)] items-center gap-x-3 rounded-lg border border-border bg-muted/25 px-[10px] py-[7px]">
            <span className="text-sm text-muted-foreground">Email</span>
            <span className="truncate text-right text-sm font-medium text-foreground">{user?.email}</span>
          </div>
          <div className="grid min-w-0 grid-cols-[minmax(0,auto)_minmax(0,1fr)] items-center gap-x-3 rounded-lg border border-border bg-muted/25 px-[10px] py-[7px]">
            <span className="text-sm text-muted-foreground">Nombre</span>
            <span className="truncate text-right text-sm font-medium text-foreground">{user?.display_name || '-'}</span>
          </div>
          <div className="grid min-w-0 grid-cols-[minmax(0,auto)_minmax(0,1fr)] items-center gap-x-3 rounded-lg border border-border bg-muted/25 px-[10px] py-[7px]">
            <span className="text-sm text-muted-foreground">Plan</span>
            <Badge variant={isPro ? 'outline' : 'secondary'} className="justify-self-end">{isPro ? 'Pro' : 'Estándar'}</Badge>
          </div>
          <div className="grid min-w-0 grid-cols-[minmax(0,auto)_minmax(0,1fr)] items-center gap-x-3 rounded-lg border border-border bg-muted/25 px-[10px] py-[7px]">
            <span className="text-sm text-muted-foreground">Miembro desde</span>
            <span className="truncate text-right text-sm font-medium text-foreground">{user?.created_at ? new Date(user.created_at).toLocaleDateString() : '-'}</span>
          </div>
        </CardContent>
      </Card>

      <Card className={cn(cardClass, 'md:order-3', isPro && 'border-[color-mix(in_srgb,var(--primary)_26%,var(--border))]')}>
        <CardHeader className={cn(cardHeaderClass, 'flex-col items-start gap-0 pb-0')}>
          <div className="flex w-full items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <IconTile tone={isPro ? 'violet' : 'amber'} className="h-7 w-7 rounded-lg"><Sparkles size={14} /></IconTile>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2"><CardTitle className="text-base font-semibold tracking-tight text-foreground">Tu plan</CardTitle><MockDataBadge compact /></div>
                <CardDescription className="mt-0.5 text-sm text-muted-foreground">Prestaciones de tu cuenta TrustLink Control</CardDescription>
              </div>
            </div>
            <Badge variant={isPro ? 'outline' : 'secondary'} className="shrink-0">{isPro ? 'Pro activo' : 'Plan estándar'}</Badge>
          </div>
        </CardHeader>
        <CardContent className={cn(cardContentClass, 'flex flex-col gap-3')}>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {isPro
              ? 'Tienes acceso a todas las funciones de control familiar. Gracias por confiar en TrustLink Control.'
              : 'Tu plan actual cubre lo esencial. Activa Pro para obtener todas las herramientas de control familiar.'}
          </p>
          <ul className="flex flex-col gap-1.5">
            {baseBenefits.map((benefit) => (
              <li key={benefit} className="flex items-start gap-2 text-sm text-foreground">
                <Check size={14} className="mt-[2px] shrink-0 text-[color:var(--primary-ink)]" />
                <span>{benefit}</span>
              </li>
            ))}
            {proBenefits.map((benefit) => (
              <li key={benefit} className={cn('flex items-start gap-2 text-sm', isPro ? 'text-foreground' : 'text-muted-foreground/75')}>
                {isPro
                  ? <Check size={14} className="mt-[2px] shrink-0 text-[color:var(--primary-ink)]" />
                  : <Lock size={13} className="mt-[3px] shrink-0 text-muted-foreground/70" />}
                <span>{benefit}</span>
                {!isPro && <Badge variant="outline" className="ml-auto shrink-0">Pro</Badge>}
              </li>
            ))}
          </ul>
          {!isPro && (
            <>
              <Separator className="bg-border" />
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs leading-relaxed text-muted-foreground">Da el siguiente paso y desbloquea todo el panel.</p>
                <Button size="sm" className="shrink-0" onClick={() => setPlanOpen(true)}>
                  <Sparkles size={14} /> Comprar Plan Pro
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card className={cn(cardClass, 'md:order-2')}>
        <CardHeader className={cn(cardHeaderClass, 'flex-col items-start gap-0 pb-0')}>
          <IconTile tone="mint" className="h-7 w-7 rounded-lg"><ShieldCheck size={14} /></IconTile>
          <div className="mt-0.5">
            <CardTitle className="text-base font-semibold tracking-tight text-foreground">Parent ID</CardTitle>
            <CardDescription className="mt-0.5 text-sm text-muted-foreground">Introduce este ID en la app Android para vincular el dispositivo.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className={cardContentClass}>
          <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 p-2">
            <code className="min-w-0 flex-1 truncate font-mono text-sm font-medium text-[color:var(--primary-ink)]">{user?.parent_id}</code>
            <Button variant="outline" className={cn(secondaryButtonClass, 'h-7 shrink-0 gap-1 text-xs')} onClick={copy}>
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {copied ? 'Copiado' : 'Copiar'}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className={cn(cardClass, 'md:order-4', isPro
        ? 'border-[color-mix(in_srgb,var(--primary)_26%,var(--border))]'
        : 'border-dashed bg-muted/20')}>
        <CardHeader className={cn(cardHeaderClass, 'flex-col items-start gap-0 pb-0')}>
          <div className="flex w-full items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <IconTile tone="blue" className={cn('h-7 w-7 rounded-lg', !isPro && 'opacity-60 saturate-50')}><Users size={14} /></IconTile>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2"><CardTitle className="text-base font-semibold tracking-tight text-foreground">Plan familiar</CardTitle><MockDataBadge compact /></div>
                <CardDescription className="mt-0.5 text-sm text-muted-foreground">
                  {isPro ? 'Crea o añade miembros a tu cuenta' : 'Disponible al activar el Plan Pro'}
                </CardDescription>
              </div>
            </div>
            {isPro ? (
              <Badge variant="outline" className="shrink-0 text-xs">{members.length} {members.length === 1 ? 'miembro' : 'miembros'}</Badge>
            ) : (
              <Badge variant="outline" className="shrink-0 gap-1 text-xs"><Lock size={11} /> Pro</Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className={cn(cardContentClass, 'flex flex-col gap-[9px]')}>
          <div className="relative">
            <div className={cn('grid gap-[7px]', !isPro && 'pointer-events-none select-none opacity-40 saturate-50')}>
              {members.map((member) => (
                <div key={member.id} className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-[9px] rounded-lg border border-border bg-muted/25 px-[9px] py-[7px]">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,var(--primary)_17%,var(--background))] text-xs font-semibold text-[color:var(--primary-ink)]">
                    {member.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-foreground">{member.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{member.detail}</span>
                  </span>
                  {member.master ? (
                    <Badge variant="secondary" className="shrink-0 text-xs">Maestro</Badge>
                  ) : (
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      type="button"
                      onClick={() => setMembers((current) => current.filter((item) => item.id !== member.id))}
                      aria-label={`Quitar a ${member.name}`}
                      disabled={!isPro}
                      className="h-7 w-7 rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none"
                    >
                      <Trash2 size={13} />
                    </Button>
                  )}
                </div>
              ))}
            </div>
            {!isPro && (
              <div className="absolute inset-0 grid place-items-center rounded-lg bg-card/45 backdrop-blur-[1px]">
                <span className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground shadow-sm">
                  <Lock size={14} className="shrink-0 text-muted-foreground" /> Bloqueado · Plan Pro
                </span>
              </div>
            )}
          </div>
          {isPro ? (
            <div className="grid grid-cols-2 gap-[7px]">
              <Button variant="outline" size="sm" className={cn(secondaryButtonClass, 'w-full text-xs')} onClick={() => openMemberDialog('create')}>
                <UserPlus size={14} /> Crear miembro
              </Button>
              <Button variant="outline" size="sm" className={cn(secondaryButtonClass, 'w-full text-xs')} onClick={() => openMemberDialog('invite')}>
                <MailPlus size={14} /> Añadir miembro
              </Button>
            </div>
          ) : (
            <Button size="sm" className="w-full" onClick={() => setPlanOpen(true)}>
              <Sparkles size={14} /> Comprar Plan Pro
            </Button>
          )}
          <p className="text-xs leading-relaxed text-muted-foreground">
            {isPro
              ? 'Los miembros comparten la supervisión del plan familiar.'
              : 'Crea y gestiona miembros con el Plan Pro.'}
          </p>
        </CardContent>
      </Card>
      </div>

      <Item className="w-full gap-[6px] rounded-none border-0 bg-transparent p-0" size="xs">
        <ItemContent className="flex-row items-center gap-[6px]">
          <ShieldCheck size={13} className="shrink-0 text-[color:var(--primary-ink)]" />
          <ItemDescription className="line-clamp-none text-xs leading-relaxed text-muted-foreground">El Parent ID permite vincular teléfonos; revísalo y guárdalo en un lugar seguro.</ItemDescription>
        </ItemContent>
      </Item>

      <Dialog open={planOpen} onOpenChange={setPlanOpen}>
        <DialogContent className="max-w-[440px] gap-0 rounded-2xl border border-border bg-card p-0 text-foreground shadow-2xl sm:max-w-[440px]" showCloseButton={false}>
          <div className="p-6">
            <DialogClose
              aria-label="Cerrar"
              className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X size={16} />
              <span className="sr-only">Cerrar</span>
            </DialogClose>
            <DialogHeader className="gap-0">
              <IconTile tone="violet" className="mb-4 h-10 w-10 rounded-xl"><Sparkles size={20} strokeWidth={1.7} /></IconTile>
              <p className="mb-1 text-sm font-medium text-muted-foreground">Mejora tu panel</p>
              <div className="flex flex-wrap items-center gap-2"><DialogTitle className="text-2xl font-semibold tracking-tight text-foreground">Plan Pro</DialogTitle><MockDataBadge compact /></div>
              <DialogDescription className="mb-4 mt-1.5 text-sm leading-relaxed text-muted-foreground">
                Todas las herramientas para acompañar a tu familia sin límites, con estadísticas y rutinas avanzadas.
              </DialogDescription>
            </DialogHeader>
            <ul className="flex flex-col gap-2.5">
              {proBenefits.map((benefit) => (
                <li key={benefit} className="flex items-start gap-[9px]">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-[6px] bg-[color-mix(in_srgb,var(--primary)_17%,var(--background))] text-[color:var(--primary-ink)]">
                    <Check size={12} strokeWidth={2.4} />
                  </span>
                  <span className="text-sm text-foreground">{benefit}</span>
                </li>
              ))}
            </ul>
            <Alert className="my-4 flex items-center gap-[7px] rounded-lg border border-border bg-card p-2 text-xs text-muted-foreground">
              <ShieldCheck size={14} className="shrink-0 text-[color:var(--primary-ink)]" />
              <AlertDescription className="text-xs text-muted-foreground">La activación del Plan Pro se gestionará de forma segura al continuar.</AlertDescription>
            </Alert>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" size="sm" />}>Ahora no</DialogClose>
              <Button
                size="sm"
                onClick={() => {
                  setPlanOpen(false);
                  notify.info(
                    'Compra no disponible todavía',
                    'La pasarela de pago no está conectada. Escribe a ayuda@trustlinkcontrol.example para activar el Plan Pro.'
                  );
                }}
              >
                Continuar con la compra
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={editOpen}
        onOpenChange={(open) => {
          setEditOpen(open);
          if (!open) setEditError(null);
        }}
      >
        <DialogContent className="max-w-[440px] gap-0 rounded-2xl border border-border bg-card p-0 text-foreground shadow-2xl sm:max-w-[440px]" showCloseButton={false}>
          <div className="p-6">
            <DialogClose
              aria-label="Cerrar"
              className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X size={16} />
              <span className="sr-only">Cerrar</span>
            </DialogClose>
            <DialogHeader className="gap-0">
              <IconTile tone="blue" className="mb-4 h-10 w-10 rounded-xl"><Pencil size={20} strokeWidth={1.7} /></IconTile>
              <p className="mb-1 text-sm font-medium text-muted-foreground">Cuenta</p>
              <DialogTitle className="text-2xl font-semibold tracking-tight text-foreground">Editar datos</DialogTitle>
              <DialogDescription className="mb-4 mt-1.5 text-sm leading-relaxed text-muted-foreground">
                Actualiza la información visible de tu cuenta.
              </DialogDescription>
            </DialogHeader>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void submitEditProfile();
              }}
              className="flex flex-col gap-3"
            >
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="profile-name">Nombre</Label>
                <Input
                  id="profile-name"
                  value={editName}
                  onChange={(event) => setEditName(event.target.value)}
                  placeholder="Tu nombre"
                  maxLength={60}
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="profile-email">Email</Label>
                <Input id="profile-email" value={user?.email || ''} disabled readOnly />
              </div>
              {editError && (
                <Alert variant="destructive" className="rounded-lg p-2 text-xs">
                  <AlertDescription className="text-xs">{editError}</AlertDescription>
                </Alert>
              )}
              <DialogFooter>
                <DialogClose render={<Button variant="outline" size="sm" disabled={editBusy} />}>Cancelar</DialogClose>
                <Button type="submit" size="sm" disabled={editBusy}>
                  {editBusy ? 'Guardando...' : 'Guardar cambios'}
                </Button>
              </DialogFooter>
            </form>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={passwordOpen}
        onOpenChange={(open) => {
          setPasswordOpen(open);
          if (!open) resetPasswordForm();
        }}
      >
        <DialogContent className="max-w-[440px] gap-0 rounded-2xl border border-border bg-card p-0 text-foreground shadow-2xl sm:max-w-[440px]" showCloseButton={false}>
          <div className="p-6">
            <DialogClose
              aria-label="Cerrar"
              className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X size={16} />
              <span className="sr-only">Cerrar</span>
            </DialogClose>
            <DialogHeader className="gap-0">
              <IconTile tone="blue" className="mb-4 h-10 w-10 rounded-xl"><KeyRound size={20} strokeWidth={1.7} /></IconTile>
              <p className="mb-1 text-sm font-medium text-muted-foreground">Seguridad</p>
              <DialogTitle className="text-2xl font-semibold tracking-tight text-foreground">Cambiar contraseña</DialogTitle>
              <DialogDescription className="mb-4 mt-1.5 text-sm leading-relaxed text-muted-foreground">
                Introduce tu contraseña actual y una nueva. Las demás sesiones se cerrarán.
              </DialogDescription>
            </DialogHeader>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void submitPassword();
              }}
              className="flex flex-col gap-3"
            >
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="current-password">Contraseña actual</Label>
                <div className="relative">
                  <Input
                    id="current-password"
                    type={showCurrentPassword ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                    autoComplete="current-password"
                    maxLength={128}
                    required
                    className="pr-10"
                  />
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    type="button"
                    className="absolute right-2 top-1/2 h-7 w-7 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    onClick={() => setShowCurrentPassword((value) => !value)}
                    aria-label={showCurrentPassword ? 'Ocultar contraseña actual' : 'Mostrar contraseña actual'}
                  >
                    {showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </Button>
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="new-password">Nueva contraseña</Label>
                <div className="relative">
                  <Input
                    id="new-password"
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    required
                    className="pr-10"
                  />
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    type="button"
                    className="absolute right-2 top-1/2 h-7 w-7 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    onClick={() => setShowNewPassword((value) => !value)}
                    aria-label={showNewPassword ? 'Ocultar nueva contraseña' : 'Mostrar nueva contraseña'}
                  >
                    {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </Button>
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="confirm-password">Confirmar nueva contraseña</Label>
                <div className="relative">
                  <Input
                    id="confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    required
                    className="pr-10"
                  />
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    type="button"
                    className="absolute right-2 top-1/2 h-7 w-7 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    onClick={() => setShowConfirmPassword((value) => !value)}
                    aria-label={showConfirmPassword ? 'Ocultar confirmación' : 'Mostrar confirmación'}
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </Button>
                </div>
              </div>
              {passwordError && (
                <Alert variant="destructive" className="rounded-lg p-2 text-xs">
                  <AlertDescription className="text-xs">{passwordError}</AlertDescription>
                </Alert>
              )}
              <DialogFooter>
                <DialogClose render={<Button variant="outline" size="sm" disabled={passwordBusy} />}>Cancelar</DialogClose>
                <Button type="submit" size="sm" disabled={passwordBusy}>
                  {passwordBusy ? 'Actualizando...' : 'Guardar contraseña'}
                </Button>
              </DialogFooter>
            </form>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={memberOpen} onOpenChange={setMemberOpen}>
        <DialogContent className="max-w-[440px] gap-0 rounded-2xl border border-border bg-card p-0 text-foreground shadow-2xl sm:max-w-[440px]" showCloseButton={false}>
          <div className="p-6">
            <DialogClose
              aria-label="Cerrar"
              className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X size={16} />
              <span className="sr-only">Cerrar</span>
            </DialogClose>
            <DialogHeader className="gap-0">
              <IconTile tone="blue" className="mb-4 h-10 w-10 rounded-xl"><Users size={20} strokeWidth={1.7} /></IconTile>
              <p className="mb-1 text-sm font-medium text-muted-foreground">Plan familiar</p>
              <DialogTitle className="text-2xl font-semibold tracking-tight text-foreground">
                {memberMode === 'create' ? 'Crear miembro' : 'Añadir miembro'}
              </DialogTitle>
              <DialogDescription className="mb-4 mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {memberMode === 'create'
                  ? 'Define el nombre y el rol del nuevo miembro de tu familia.'
                  : 'Introduce un correo o Parent ID para preparar una invitación.'}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={(event) => { event.preventDefault(); submitMember(); }} className="flex flex-col gap-3">
              {memberMode === 'create' ? (
                <>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="member-name">Nombre</Label>
                    <Input id="member-name" value={memberName} onChange={(event) => setMemberName(event.target.value)} placeholder="Nombre del miembro" maxLength={80} required />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="member-role">Rol</Label>
                    <Select id="member-role" value={memberRole} onValueChange={setMemberRole} options={roleOptions} className="w-full" />
                  </div>
                </>
              ) : (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="member-invite">Correo o Parent ID</Label>
                  <Input id="member-invite" value={memberDetail} onChange={(event) => setMemberDetail(event.target.value)} placeholder="nombre@ejemplo.com o Parent ID" maxLength={120} required />
                </div>
              )}
              <Alert className="flex items-center gap-[7px] rounded-lg border border-border bg-card p-2 text-xs text-muted-foreground">
                <ShieldCheck size={14} className="shrink-0 text-[color:var(--primary-ink)]" />
                <AlertDescription className="text-xs text-muted-foreground">Vista previa: los miembros no se guardan en el servidor todavía.</AlertDescription>
              </Alert>
              <DialogFooter>
                <DialogClose render={<Button variant="outline" size="sm" />}>Cancelar</DialogClose>
                <Button
                  type="submit"
                  size="sm"
                  disabled={!(memberMode === 'create' ? memberName.trim() : memberDetail.trim())}
                >
                  {memberMode === 'create' ? 'Crear miembro' : 'Preparar invitación'}
                </Button>
              </DialogFooter>
            </form>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
