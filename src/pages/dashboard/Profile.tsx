import { useState } from 'react';
import { Check, Copy, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useAuthStore } from '@/store/auth';
import { sectionDetails } from '@/components/dashboard/dashboard-types';
import { DemoNotice, IconTile, PageHeader, Panel, PanelBody, PanelDescription, PanelHeader, PanelTitle, SecondaryButton, SectionNote } from '@/components/dashboard/ui';

export default function Profile() {
  const { user } = useAuthStore();
  const [copied, setCopied] = useState(false);
  const details = sectionDetails.profile;

  const copy = async () => {
    if (!user?.parent_id) return;
    await navigator.clipboard.writeText(user.parent_id);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <>
      <PageHeader eyebrow={details.eyebrow} title="Perfil" description={details.description} />

      <DemoNotice><strong className="font-semibold text-foreground">Cuenta maestra</strong> · Comparte tu Parent ID solo con dispositivos que formen parte de tu familia.</DemoNotice>

      <Panel>
        <PanelHeader className="flex-col items-start gap-0 px-[17px] pb-2 pt-[15px]">
          <PanelTitle>Información de la cuenta</PanelTitle>
          <PanelDescription>Tu identidad dentro del panel familiar</PanelDescription>
        </PanelHeader>
        <PanelBody className="flex flex-col gap-4 px-[17px] pb-[17px] pt-3">
          <div className="flex items-center justify-between gap-4">
            <span className="text-base text-muted-foreground">Email</span>
            <span className="text-right text-base font-medium text-foreground">{user?.email}</span>
          </div>
          <Separator className="bg-border" />
          <div className="flex items-center justify-between gap-4">
            <span className="text-base text-muted-foreground">Nombre</span>
            <span className="text-right text-base font-medium text-foreground">{user?.display_name || '-'}</span>
          </div>
          <Separator className="bg-border" />
          <div className="flex items-center justify-between gap-4">
            <span className="text-base text-muted-foreground">Plan</span>
            <Badge variant={user?.is_pro ? 'default' : 'secondary'}>{user?.is_pro ? 'Pro' : 'Estándar'}</Badge>
          </div>
          <Separator className="bg-border" />
          <div className="flex items-center justify-between gap-4">
            <span className="text-base text-muted-foreground">Miembro desde</span>
            <span className="text-right text-base font-medium text-foreground">{user?.created_at ? new Date(user.created_at).toLocaleDateString() : '-'}</span>
          </div>
        </PanelBody>
      </Panel>

      <Panel>
        <PanelHeader className="flex-col items-start gap-0 px-[17px] pb-2 pt-[15px]">
          <IconTile tone="mint" className="h-8 w-8 rounded-lg"><ShieldCheck size={16} /></IconTile>
          <div className="mt-1">
            <PanelTitle>Parent ID</PanelTitle>
            <PanelDescription>Introduce este ID en la app Android para vincular el dispositivo.</PanelDescription>
          </div>
        </PanelHeader>
        <PanelBody className="px-[17px] pb-[17px] pt-3">
          <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 p-3">
            <code className="min-w-0 flex-1 truncate font-mono text-base font-medium text-[color:var(--primary)]">{user?.parent_id}</code>
            <SecondaryButton className="h-8 shrink-0 gap-1 text-sm" onClick={copy}>
              {copied ? <Check size={15} /> : <Copy size={15} />}
              {copied ? 'Copiado' : 'Copiar'}
            </SecondaryButton>
          </div>
        </PanelBody>
      </Panel>

      <SectionNote>El Parent ID permite vincular teléfonos; revísalo y guárdalo en un lugar seguro.</SectionNote>
    </>
  );
}
