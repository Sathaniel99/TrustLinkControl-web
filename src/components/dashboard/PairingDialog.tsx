import { useEffect, useRef } from 'react';
import { ShieldCheck, Smartphone, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PrimaryButton } from './ui';
import { sectionDetails } from './dashboard-types';

export function PairingDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="pairing-title"
      className="fixed inset-0 m-auto h-fit w-[calc(100%-40px)] max-w-[430px] rounded-2xl border border-border bg-card p-0 text-foreground shadow-2xl backdrop:bg-[#050914b8] backdrop:backdrop-blur-sm"
    >
      <section className="p-7">
        <button type="button" aria-label="Cerrar" onClick={onClose} className="absolute right-[13px] top-[13px] grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
          <X size={18} />
        </button>
        <span className="mb-[18px] grid h-11 w-11 place-items-center rounded-[13px] border border-[color-mix(in_srgb,var(--primary)_24%,transparent)] bg-[color-mix(in_srgb,var(--primary)_17%,var(--background))] text-[color:var(--primary)]">
          <Smartphone size={23} strokeWidth={1.7} />
        </span>
        <p className="mb-[7px] text-sm font-bold uppercase tracking-widest text-muted-foreground">Vinculación transparente</p>
        <h2 id="pairing-title" className="text-3xl font-semibold tracking-tight text-foreground">Conecta un teléfono</h2>
        <p className="mb-[17px] mt-[9px] text-base leading-relaxed text-muted-foreground">Instala la app compañera en el teléfono y usa tu Parent ID para vincularlo de forma segura.</p>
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
        <div className="my-[17px] flex items-center gap-[7px] rounded-lg border border-border bg-card p-[10px] text-sm text-muted-foreground">
          <ShieldCheck size={15} className="shrink-0 text-[color:var(--primary)]" />
          No hay acceso oculto; los permisos pueden revisarse o revocarse.
        </div>
        <PrimaryButton className="w-full" onClick={() => { onClose(); navigate(sectionDetails.profile.path); }}>Ver mi Parent ID</PrimaryButton>
      </section>
    </dialog>
  );
}
