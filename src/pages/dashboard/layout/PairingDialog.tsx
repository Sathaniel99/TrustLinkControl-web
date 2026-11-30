import { ShieldCheck, Smartphone, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
import { sectionDetails } from '@/components/dashboard/dashboard-types';

type Props = { open: boolean; onOpenChange: (open: boolean) => void };

export function PairingDialog({ open, onOpenChange }: Props) {
  const navigate = useNavigate();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[430px] gap-0 rounded-2xl border border-border bg-card p-0 text-foreground shadow-2xl sm:max-w-[430px]" showCloseButton={false}>
        <div className="p-7">
          <DialogClose
            aria-label="Cerrar"
            className="absolute right-[13px] top-[13px] grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X size={18} />
          </DialogClose>
          <DialogHeader className="gap-0">
            <span className="mb-[18px] grid h-11 w-11 place-items-center rounded-[13px] border border-[color-mix(in_srgb,var(--primary)_24%,transparent)] bg-[color-mix(in_srgb,var(--primary)_17%,var(--background))] text-[color:var(--primary)]">
              <Smartphone size={23} strokeWidth={1.7} />
            </span>
            <p className="mb-[7px] text-sm font-bold uppercase tracking-widest text-muted-foreground">Vinculación transparente</p>
            <DialogTitle className="text-3xl font-semibold tracking-tight text-foreground">Conecta un teléfono</DialogTitle>
            <DialogDescription className="mb-[17px] mt-[9px] text-base leading-relaxed text-muted-foreground">Instala la app compañera en el teléfono y usa tu Parent ID para vincularlo de forma segura.</DialogDescription>
          </DialogHeader>
          <ol className="flex flex-col gap-[13px]">
            {[
              ['Instala la app familiar', 'Debe estar visible en el dispositivo del menor.'],
              ['Vincula con tu Parent ID', 'Cópialo desde tu perfil y pégalo en la app Android.'],
              ['Elige permisos específicos', 'Tiempo, apps, ubicación o medios: cada uno es opcional.'],
            ].map(([title, detail], index) => (
              <li key={title} className="flex items-start gap-[10px]">
                <span className="grid h-[22px] w-[22px] shrink-0 place-items-center rounded-[7px] bg-[color-mix(in_srgb,var(--primary)_17%,var(--background))] text-base font-bold text-[color:var(--primary)]">{index + 1}</span>
                <span className="flex flex-col gap-1">
                  <strong className="text-base font-semibold text-foreground">{title}</strong>
                  <small className="text-sm leading-[1.45] text-muted-foreground">{detail}</small>
                </span>
              </li>
            ))}
          </ol>
          <Alert className="my-[17px] flex items-center gap-[7px] rounded-lg border border-border bg-card p-[10px] text-sm text-muted-foreground">
            <ShieldCheck size={15} className="shrink-0 text-[color:var(--primary)]" />
            <AlertDescription className="text-sm text-muted-foreground">No hay acceso oculto; los permisos pueden revisarse o revocarse.</AlertDescription>
          </Alert>
          <DialogFooter>
            <Button className="w-full" onClick={() => { onOpenChange(false); navigate(sectionDetails.profile.path); }}>Ver mi Parent ID</Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
