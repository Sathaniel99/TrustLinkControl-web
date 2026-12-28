import { useEffect, useMemo } from 'react';
import { AppWindow, Check, Globe2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from '@/components/ui/empty';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { formatRelativeTime } from '@/lib/format';
import { useDeviceEvents } from '@/hooks/useDeviceData';
import { useSelectedDevice } from '@/store/devices';
import { useDeviceRequests, useDeviceSettings, useFamilyStore, type AccessRequest } from '@/store/family';
import { DeviceSelector } from '@/components/dashboard/DeviceSelector';
import { sectionDetails } from '@/components/dashboard/dashboard-types';
import { IconTile, PageHeader } from '@/components/dashboard/DashboardUi';
import { MockDataBadge } from '@/components/dashboard/MockDataBadge';
import { cardClass, cardContentClass, cardHeaderClass, secondaryButtonClass } from '@/pages/dashboard/components/sections/SectionStyles';

export function WebSection() {
  const device = useSelectedDevice();
  const settings = useDeviceSettings(device?.id);
  const requests = useDeviceRequests(device?.id);
  const { events } = useDeviceEvents(device?.id);
  const resolveRequest = useFamilyStore((state) => state.resolveRequest);
  const addRequests = useFamilyStore((state) => state.addRequests);
  const updateSettings = useFamilyStore((state) => state.updateSettings);
  const details = sectionDetails.web;
  const pending = requests.filter((request) => request.status === 'pending');
  const detectedRequests = useMemo<AccessRequest[]>(() => {
    if (!device) return [];
    return events
      .filter((event) => /web|site|request|url|http/i.test(`${event.type} ${event.detail || ''}`))
      .map((event) => {
        const text = `${event.type} ${event.detail || ''}`;
        const site = text.match(/(?:https?:\/\/)?([\w.-]+\.[a-z]{2,})/i)?.[1] || 'sitio web';
        return {
          id: `event-${event.id}`,
          deviceId: device.id,
          site,
          detail: `Solicitud detectada en el dispositivo: ${event.detail || event.type}`,
          createdAt: event.created_at,
          status: 'pending' as const,
        };
      });
  }, [device, events]);
  useEffect(() => {
    if (device) addRequests(device.id, detectedRequests);
  }, [device, detectedRequests, addRequests]);

  return (
    <>
      <PageHeader eyebrow={details.eyebrow} title="Internet y aplicaciones" description={device ? `${details.description} · ${device.name || device.model || 'Dispositivo'}` : details.description} action={<DeviceSelector compact />} />

      <Separator />

      {!device ? (
        <Empty className="min-h-[150px] gap-2 !rounded-none !border-0 !p-0 text-base text-muted-foreground">
          <EmptyHeader className="max-w-none gap-2">
            <EmptyMedia className="mb-0"><Globe2 size={20} /></EmptyMedia>
            <EmptyDescription className="text-base">Selecciona un dispositivo para gestionar sus filtros.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-[14px] max-[820px]:grid-cols-1">
            <Card className={cardClass}>
              <CardHeader className={cardHeaderClass}>
                <div className="min-w-0"><div className="flex items-center gap-2"><CardTitle className="text-lg font-semibold tracking-tight text-foreground">Navegación segura</CardTitle><MockDataBadge compact /></div><CardDescription className="mt-1 text-base text-muted-foreground">Filtros y revisión familiar</CardDescription></div>
                <IconTile tone="blue" className="h-[33px] w-[33px] rounded-[9px]"><Globe2 size={18} /></IconTile>
              </CardHeader>
              <CardContent className={cn(cardContentClass, 'flex flex-col')}>
                <div className="flex min-h-[60px] items-center justify-between gap-[15px] border-b border-border py-[11px] last:border-b-0">
                  <Label htmlFor="web-safe-search" className="flex min-w-0 flex-col gap-[5px]">
                    <span className="text-base font-semibold text-foreground">Búsqueda segura</span>
                    <span className="text-sm leading-[1.45] text-muted-foreground">Filtra resultados explícitos en buscadores compatibles.</span>
                  </Label>
                  <Switch id="web-safe-search" aria-label="Búsqueda segura" checked={settings.safeSearch} onCheckedChange={(value) => updateSettings(device.id, { safeSearch: value }, { title: value ? 'Búsqueda segura activada' : 'Búsqueda segura desactivada', detail: device.name || device.model || 'Dispositivo familiar', tone: value ? 'mint' : 'amber' })} />
                </div>
                <div className="flex min-h-[60px] items-center justify-between gap-[15px] border-b border-border py-[11px] last:border-b-0">
                  <Label htmlFor="web-new-apps" className="flex min-w-0 flex-col gap-[5px]">
                    <span className="text-base font-semibold text-foreground">Avisar sobre apps nuevas</span>
                    <span className="text-sm leading-[1.45] text-muted-foreground">Notifica cuando se instala una aplicación.</span>
                  </Label>
                  <Switch id="web-new-apps" aria-label="Avisar sobre apps nuevas" checked={settings.newApps} onCheckedChange={(value) => updateSettings(device.id, { newApps: value }, { title: value ? 'Avisos de apps activados' : 'Avisos de apps desactivados', detail: device.name || device.model || 'Dispositivo familiar', tone: 'blue' })} />
                </div>
                <div className="flex min-h-[60px] items-center justify-between gap-[15px] border-b border-border py-[11px] last:border-b-0">
                  <Label htmlFor="web-requests" className="flex min-w-0 flex-col gap-[5px]">
                    <span className="text-base font-semibold text-foreground">Solicitudes de sitios web</span>
                    <span className="text-sm leading-[1.45] text-muted-foreground">El menor puede pedir acceso y ver el estado.</span>
                  </Label>
                  <Switch id="web-requests" aria-label="Solicitudes de sitios web" checked={settings.webRequests} onCheckedChange={(value) => updateSettings(device.id, { webRequests: value }, { title: value ? 'Solicitudes web habilitadas' : 'Solicitudes web deshabilitadas', detail: device.name || device.model || 'Dispositivo familiar', tone: 'blue' })} />
                </div>
              </CardContent>
            </Card>
            <Card className={cardClass}>
              <CardHeader className={cardHeaderClass}>
                <div className="min-w-0"><div className="flex items-center gap-2"><CardTitle className="text-lg font-semibold tracking-tight text-foreground">Límites por categoría</CardTitle><MockDataBadge compact /></div><CardDescription className="mt-1 text-base text-muted-foreground">Reglas familiares revisables</CardDescription></div>
                <IconTile tone="violet" className="h-[33px] w-[33px] rounded-[9px]"><AppWindow size={18} /></IconTile>
              </CardHeader>
              <CardContent className={cn(cardContentClass, 'flex flex-col')}>
                <div className="flex min-h-[60px] items-center justify-between gap-[15px] border-b border-border py-[11px] last:border-b-0">
                  <Label htmlFor="web-social" className="flex min-w-0 flex-col gap-[5px]">
                    <span className="text-base font-semibold text-foreground">Redes sociales</span>
                    <span className="text-sm leading-[1.45] text-muted-foreground">30 min al día</span>
                  </Label>
                  <Switch id="web-social" aria-label="Redes sociales" checked={settings.categoryLimits.social} onCheckedChange={(value) => updateSettings(device.id, { categoryLimits: { social: value } }, { title: value ? 'Límite de redes activado' : 'Límite de redes desactivado', detail: device.name || device.model || 'Dispositivo familiar', tone: 'violet' })} />
                </div>
                <div className="flex min-h-[60px] items-center justify-between gap-[15px] border-b border-border py-[11px] last:border-b-0">
                  <Label htmlFor="web-games" className="flex min-w-0 flex-col gap-[5px]">
                    <span className="text-base font-semibold text-foreground">Juegos</span>
                    <span className="text-sm leading-[1.45] text-muted-foreground">1 h al día · después de deberes</span>
                  </Label>
                  <Switch id="web-games" aria-label="Juegos" checked={settings.categoryLimits.games} onCheckedChange={(value) => updateSettings(device.id, { categoryLimits: { games: value } }, { title: value ? 'Límite de juegos activado' : 'Límite de juegos desactivado', detail: device.name || device.model || 'Dispositivo familiar', tone: 'violet' })} />
                </div>
                <div className="flex min-h-[60px] items-center justify-between gap-[15px] border-b border-border py-[11px] last:border-b-0">
                  <Label htmlFor="web-education" className="flex min-w-0 flex-col gap-[5px]">
                    <span className="text-base font-semibold text-foreground">Educación</span>
                    <span className="text-sm leading-[1.45] text-muted-foreground">Siempre permitido</span>
                  </Label>
                  <Switch id="web-education" aria-label="Educación" checked={settings.categoryLimits.education} onCheckedChange={(value) => updateSettings(device.id, { categoryLimits: { education: value } }, { title: value ? 'Acceso educativo permitido' : 'Acceso educativo restringido', detail: device.name || device.model || 'Dispositivo familiar', tone: 'mint' })} />
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className={cardClass}>
            <CardHeader className={cardHeaderClass}>
              <div className="min-w-0"><div className="flex items-center gap-2"><CardTitle className="text-lg font-semibold tracking-tight text-foreground">Solicitudes recientes</CardTitle><MockDataBadge compact /></div><CardDescription className="mt-1 text-base text-muted-foreground">Decisiones pendientes de {device.name || device.model || 'este dispositivo'}</CardDescription></div>
              <span className="rounded-md bg-[color-mix(in_srgb,var(--chart-4)_17%,var(--background))] px-2 py-[5px] text-sm text-[color:var(--chart-4)]">{pending.length} {pending.length === 1 ? 'pendiente' : 'pendientes'}</span>
            </CardHeader>
            <CardContent className={cn(cardContentClass, 'flex flex-col')}>
              {requests.length > 0 ? (
                requests.map((request) => (
                  <article key={request.id} className="flex flex-wrap items-center gap-[11px] border-b border-border py-[12px] last:border-b-0">
                    <span className={cn('grid h-[33px] w-[33px] shrink-0 place-items-center rounded-full text-sm font-bold', request.status === 'approved' ? 'bg-[#c6eadf] text-[#1c4c40]' : request.status === 'denied' ? 'bg-[#f0d6d6] text-[#6a2f2f]' : 'bg-[#cdbcf4] text-[#493e6e]')}>
                      {request.site.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-[5px]">
                      <strong className="text-base font-medium">Solicitud de acceso a <b className="font-semibold text-[color:var(--chart-2)]">{request.site}</b></strong>
                      <span className="text-sm text-muted-foreground">{formatRelativeTime(request.createdAt)} · {request.status === 'pending' ? 'Pendiente de revisión' : request.status === 'approved' ? 'Aprobada' : 'Rechazada'}</span>
                    </span>
                    {request.status === 'pending' ? (
                      <span className="flex gap-2">
                        <Button variant="outline" className={secondaryButtonClass} onClick={() => resolveRequest(device.id, request.id, 'approved')}><Check size={14} /> Aprobar</Button>
                        <Button variant="outline" className={secondaryButtonClass} onClick={() => resolveRequest(device.id, request.id, 'denied')}>Rechazar</Button>
                      </span>
                    ) : (
                      <span className="text-sm font-medium text-muted-foreground">{request.status === 'approved' ? 'Aprobada' : 'Rechazada'}</span>
                    )}
                  </article>
                ))
              ) : (
                <Empty className="min-h-[150px] gap-2 !rounded-none !border-0 !p-0 text-base text-muted-foreground">
                  <EmptyHeader className="max-w-none gap-2">
                    <EmptyMedia className="mb-0"><ShieldCheck size={19} /></EmptyMedia>
                    <EmptyDescription className="text-base">No hay solicitudes registradas para este dispositivo.</EmptyDescription>
                  </EmptyHeader>
                </Empty>
              )}
            </CardContent>
          </Card>

          <p className="flex items-center gap-[7px] text-sm leading-relaxed text-muted-foreground"><ShieldAlert size={14} className="shrink-0 text-[color:var(--chart-4)]" /> {settings.webRequests ? 'Las solicitudes aprobadas se reflejan en la actividad del dispositivo.' : 'Las solicitudes están deshabilitadas; activa la opción para recibirlas.'}</p>
        </>
      )}
    </>
  );
}
