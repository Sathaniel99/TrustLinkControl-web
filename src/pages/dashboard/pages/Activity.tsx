import { useMemo, type ElementType } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, AppWindow, ArrowRight, Bell, Clock3, Info, MapPin, MessageSquare, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from '@/components/ui/empty';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { formatRelativeTime } from '@/lib/format';
import { useDeviceEvents } from '@/hooks/useDeviceData';
import { useSelectedDevice } from '@/store/devices';
import { useDeviceActivity } from '@/store/family';
import { DeviceSelector } from '@/components/dashboard/DeviceSelector';
import { sectionDetails } from '@/components/dashboard/dashboard-types';
import { IconTile, PageHeader } from '@/components/dashboard/DashboardUi';
import { MockDataBadge } from '@/components/dashboard/MockDataBadge';
import { cardClass, cardContentClass, cardHeaderClass, secondaryButtonClass } from '@/pages/dashboard/components/sections/SectionStyles';

type TimelineItem = {
  id: string;
  title: string;
  detail: string;
  meta: string;
  time: string;
  tone: 'mint' | 'blue' | 'violet' | 'amber';
  icon: ElementType;
  createdAt: string;
  mock?: boolean;
};

function eventPresentation(type: string): Pick<TimelineItem, 'tone' | 'icon' | 'title'> {
  if (/limit|time|schedule/i.test(type)) return { tone: 'blue', icon: Clock3, title: 'Regla de tiempo actualizada' };
  if (/web|site|app|request/i.test(type)) return { tone: 'violet', icon: AppWindow, title: 'Actividad de aplicaciones' };
  if (/location|permission/i.test(type)) return { tone: 'amber', icon: MapPin, title: 'Permiso revisado' };
  if (/notif/i.test(type)) return { tone: 'amber', icon: Bell, title: 'Notificación del dispositivo' };
  if (/message|sms/i.test(type)) return { tone: 'blue', icon: MessageSquare, title: 'Mensaje registrado' };
  return { tone: 'mint', icon: ShieldCheck, title: 'Evento del dispositivo' };
}

export function ActivitySection() {
  const navigate = useNavigate();
  const device = useSelectedDevice();
  const { events } = useDeviceEvents(device?.id);
  const localActivity = useDeviceActivity(device?.id);
  const details = sectionDetails.activity;

  const items = useMemo<TimelineItem[]>(() => {
    const server: TimelineItem[] = events.map((event) => {
      const presentation = eventPresentation(event.type);
      return {
        id: `server-${event.id}`,
        ...presentation,
        detail: event.detail || event.type,
        meta: 'Evento del teléfono',
        time: formatRelativeTime(event.created_at),
        createdAt: event.created_at,
      };
    });
    const local: TimelineItem[] = localActivity.map((entry) => ({
      id: `local-${entry.id}`,
      title: entry.title,
      detail: entry.detail,
      meta: 'Cambio desde el panel',
      mock: true,
      time: formatRelativeTime(entry.createdAt),
      tone: entry.tone,
      icon: entry.title.toLowerCase().includes('ubicación') ? MapPin : ShieldCheck,
      createdAt: entry.createdAt,
    }));
    return [...server, ...local].sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime());
  }, [events, localActivity]);

  return (
    <>
      <PageHeader eyebrow={details.eyebrow} title="Actividad reciente" description={device ? `${details.description} · ${device.name || device.model || 'Dispositivo'}` : details.description} action={<DeviceSelector compact />} />

      <Separator />

      {!device ? (
        <Empty className="min-h-[150px] gap-2 !rounded-none !border-0 !p-0 text-base text-muted-foreground">
          <EmptyHeader className="max-w-none gap-2">
            <EmptyMedia className="mb-0"><Activity size={20} /></EmptyMedia>
            <EmptyDescription className="text-base">Selecciona un dispositivo para consultar su actividad.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Card className={cardClass}>
          <CardHeader className={cardHeaderClass}>
            <div className="min-w-0">
              <CardTitle className="text-lg font-semibold tracking-tight text-foreground">Eventos de {device.name || device.model || 'este dispositivo'}</CardTitle>
              <CardDescription className="mt-1 text-base text-muted-foreground">Eventos del teléfono y cambios del panel</CardDescription>
            </div>
            <CardAction>
              <Button variant="outline" className={secondaryButtonClass} onClick={() => navigate(sectionDetails.devices.path)}>Gestionar <ArrowRight size={14} /></Button>
            </CardAction>
          </CardHeader>
          <CardContent className={cn(cardContentClass, 'flex flex-col')}>
            {items.length > 0 ? items.map((item) => (
              <article key={item.id} className="flex min-h-[67px] items-center gap-3 border-b border-border last:border-b-0">
                <IconTile tone={item.tone} className="h-8 w-8 rounded-[9px]"><item.icon size={16} /></IconTile>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <strong className="text-base font-semibold">{item.title}</strong>
                  <span className="text-sm text-muted-foreground">{item.detail}</span>
                  <small className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">{item.meta}{item.mock && <MockDataBadge compact />}</small>
                </span>
                <time className="whitespace-nowrap text-sm text-muted-foreground">{item.time}</time>
              </article>
            )) : (
              <Empty className="min-h-[150px] gap-2 !rounded-none !border-0 !p-0 text-base text-muted-foreground">
                <EmptyHeader className="max-w-none gap-2">
                  <EmptyMedia className="mb-0"><Info size={19} /></EmptyMedia>
                  <EmptyDescription className="text-base">Todavía no hay eventos para este dispositivo.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
          </CardContent>
        </Card>
      )}
    </>
  );
}
