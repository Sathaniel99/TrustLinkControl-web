import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { LoginForm } from '@/pages/auth/components/LoginForm';
import { RegisterForm } from '@/pages/auth/components/RegisterForm';

type Props = {
  loginOpen: boolean;
  registerOpen: boolean;
  onLoginOpenChange: (open: boolean) => void;
  onRegisterOpenChange: (open: boolean) => void;
};

export function AuthDialogs({ loginOpen, registerOpen, onLoginOpenChange, onRegisterOpenChange }: Props) {
  return (
    <>
      <Dialog open={loginOpen} onOpenChange={onLoginOpenChange}>
        <DialogContent className="max-w-[440px] rounded-2xl border-border bg-card p-6 text-foreground">
          <DialogHeader>
            <DialogTitle className="text-2xl font-semibold tracking-tight">Iniciar sesión</DialogTitle>
            <DialogDescription>Accede a tu cuenta maestra para gestionar tu familia digital.</DialogDescription>
          </DialogHeader>
          <LoginForm
            onSuccess={() => onLoginOpenChange(false)}
            onSwitchRegister={() => {
              onLoginOpenChange(false);
              onRegisterOpenChange(true);
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={registerOpen} onOpenChange={onRegisterOpenChange}>
        <DialogContent className="max-w-[440px] rounded-2xl border-border bg-card p-6 text-foreground">
          <DialogHeader>
            <DialogTitle className="text-2xl font-semibold tracking-tight">Crear cuenta</DialogTitle>
            <DialogDescription>Genera tu cuenta maestra y empieza a cuidar tu entorno digital.</DialogDescription>
          </DialogHeader>
          <RegisterForm
            onSwitchLogin={() => {
              onRegisterOpenChange(false);
              onLoginOpenChange(true);
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
