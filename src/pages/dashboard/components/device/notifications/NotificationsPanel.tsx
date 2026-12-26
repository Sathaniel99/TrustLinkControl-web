import { useEffect, useMemo, useState } from 'react';
import { CheckCheck, Search, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Empty, EmptyDescription } from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { usePersistentState } from '@/hooks/usePersistentState';
import { formatClock } from '@/lib/format';
import { cn } from '@/lib/utils';
import { deviceSocket } from '@/services/realtime/deviceSocket';
import type { SignalMessage } from '@/types/websocket';
import { PanelIntro } from '@/pages/dashboard/components/shared/PanelIntro';
import { makeId } from '@/pages/dashboard/lib/device-utils';
import type { NotificationEvent } from '@/pages/dashboard/types';

export function NotificationsPanel({ deviceId }: { deviceId: string }) {
  const [events, setEvents] = useState<NotificationEvent[]>([]);
  const [filter, setFilter] = usePersistentState<'all' | 'notifications' | 'events' | 'unread'>('trustlink.ui.notifications.filter', 'all');
  const [query, setQuery] = useState('');
  const [readIds, setReadIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(`trustlink-notifications-read-${deviceId}`);
      return new Set<string>(raw ? JSON.parse(raw) as string[] : []);
    } catch {
      return new Set<string>();
    }
  });
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    localStorage.setItem(`trustlink-notifications-read-${deviceId}`, JSON.stringify([...readIds]));
  }, [deviceId, readIds]);

  useEffect(() => {
    if (!deviceId) return;
    return deviceSocket.on((message: SignalMessage) => {
      if (message.device_id && message.device_id !== deviceId) return;
      if (message.type !== 'event' && message.type !== 'notification') return;
      const payload = (message.payload || {}) as Record<string, any>;
      const notification = (payload.notification || payload) as Record<string, any>;
      const at = Number(notification.post_time) ? new Date(Number(notification.post_time)).toISOString() : new Date().toISOString();
      const isNotification = !!(notification.package || notification.title || notification.text || notification.big_text);
      setEvents((current) => [...current.slice(-49), {
        id: makeId(),
        event: message.event || message.type,
        at,
        package: isNotification ? String(notification.package || '') : undefined,
        title: isNotification ? String(notification.title || '') : undefined,
        text: isNotification ? String(notification.text || notification.big_text || '') : undefined,
        detail: isNotification ? undefined : JSON.stringify(payload),
      }]);
    });
  }, [deviceId]);

  const visibleEvents = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return events.filter((event) => {
      if (filter === 'notifications' && !event.package) return false;
      if (filter === 'events' && event.package) return false;
      if (filter === 'unread' && readIds.has(event.id)) return false;
      if (!needle) return true;
      return [event.package, event.title, event.text, event.event, event.detail]
        .some((value) => value?.toLowerCase().includes(needle));
    });
  }, [events, filter, query, readIds]);

  const markRead = (id: string) => setReadIds((current) => new Set(current).add(id));
  const toggleExpanded = (event: NotificationEvent) => {
    markRead(event.id);
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(event.id)) next.delete(event.id); else next.add(event.id);
      return next;
    });
  };
  const unread = events.filter((event) => !readIds.has(event.id)).length;

  return (
    <div className="flex flex-col gap-4">
      <PanelIntro title="Notificaciones y eventos" description="Avisos en vivo de la APK. Filtra, marca como leídas y expande el contenido de cada aviso." />
      <div className="flex flex-wrap items-center gap-2">
        <Select label="Filtro" value={filter} onValueChange={setFilter} options={[
          { value: 'all', label: 'Todos' },
          { value: 'notifications', label: 'Notificaciones' },
          { value: 'events', label: 'Eventos' },
          { value: 'unread', label: `Sin leer (${unread})` },
        ]} />
        <Label className="flex h-[33px] min-w-[160px] flex-1 items-center gap-2 rounded-lg border border-border bg-background/60 px-2 font-normal leading-none text-muted-foreground">
          <Search size={14} className="shrink-0" />
          <Input aria-label="Buscar notificaciones" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar notificaciones" className="h-full border-0 bg-transparent p-0 text-sm text-foreground placeholder:text-muted-foreground" />
        </Label>
        <Button variant="outline" size="sm" onClick={() => setReadIds(new Set(events.map((event) => event.id)))} disabled={!unread}><CheckCheck size={15} /> Marcar leídas</Button>
        <Button variant="outline" size="sm" onClick={() => { setEvents([]); setReadIds(new Set()); setExpandedIds(new Set()); }} disabled={!events.length}><Trash2 size={15} /> Limpiar</Button>
      </div>
      {visibleEvents.length > 0 ? (
        <ul className="flex max-h-[420px] flex-col gap-2 overflow-y-auto">
          {visibleEvents.map((event) => {
            const expanded = expandedIds.has(event.id);
            const unreadItem = !readIds.has(event.id);
            return (
              <li key={event.id} className={cn('rounded-lg border p-3', unreadItem ? 'border-[color:var(--primary)] bg-muted/30' : 'border-border bg-card/60')}>
                <Button variant="ghost" type="button" onClick={() => toggleExpanded(event)} className="flex h-auto w-full flex-wrap items-center justify-start gap-2 whitespace-normal rounded-none p-0 text-left font-normal" aria-expanded={expanded}>
                  {event.package && <Badge variant="outline" className="border-border text-muted-foreground">{event.package}</Badge>}
                  {!event.package && <Badge variant="secondary">{event.event}</Badge>}
                  {unreadItem && <span className="h-2 w-2 rounded-full bg-[color:var(--primary)]" aria-label="Sin leer" />}
                  <time className="ml-auto text-sm text-muted-foreground">{formatClock(event.at)}</time>
                </Button>
                {event.title && <p className="mt-2 font-medium text-foreground">{event.title}</p>}
                {event.text && <p className={cn('mt-1 text-sm text-muted-foreground', !expanded && 'line-clamp-2')}>{event.text}</p>}
                {(event.detail || expanded) && <p className="mt-1 break-words font-mono text-xs text-muted-foreground">{event.detail || JSON.stringify(event)}</p>}
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty className="min-h-[150px] rounded-none border-0 p-6 text-base"><EmptyDescription>{events.length ? 'No hay avisos que coincidan con el filtro.' : 'Esperando eventos del dispositivo...'}</EmptyDescription></Empty>
      )}
    </div>
  );
}
