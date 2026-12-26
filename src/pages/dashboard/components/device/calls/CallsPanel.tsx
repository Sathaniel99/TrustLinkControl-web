import { useCallback, useEffect, useMemo, useState } from 'react';
import { Phone, RefreshCw, Users } from 'lucide-react';
import { PanelTitle } from '@/components/dashboard/DashboardUi';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Empty, EmptyDescription } from '@/components/ui/empty';
import { formatTimestamp, type CallEntry, type ContactEntry } from '@/services/device/commands';
import { cn } from '@/lib/utils';
import { PanelIntro } from '@/pages/dashboard/components/shared/PanelIntro';
import type { RemoteCommand } from '@/pages/dashboard/types';

export function CallsPanel({ runCommand, online }: { runCommand: RemoteCommand; online: boolean }) {
  const [calls, setCalls] = useState<CallEntry[]>([]);
  const [contacts, setContacts] = useState<ContactEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const [selectedNumber, setSelectedNumber] = useState<string | null>(null);

  const contactName = useCallback((number: string) => contacts.find((contact) => contact.number === number)?.name || number, [contacts]);
  const threads = useMemo(() => {
    const grouped = new Map<string, CallEntry[]>();
    for (const call of calls) {
      const key = call.number || 'Desconocido';
      grouped.set(key, [...(grouped.get(key) || []), call]);
    }
    return [...grouped.entries()]
      .map(([number, items]) => ({ number, items: items.sort((a, b) => b.date - a.date), last: items[0]?.date || 0 }))
      .sort((a, b) => b.last - a.last);
  }, [calls]);
  const activeNumber = threads.some((thread) => thread.number === selectedNumber) ? selectedNumber : threads[0]?.number || null;
  const activeCalls = threads.find((thread) => thread.number === activeNumber)?.items || [];

  const load = useCallback(async () => {
    if (!online) return;
    setBusy(true);
    try {
      const [callResult, contactResult] = await Promise.all([
        runCommand('calls.list', {}, 'Listar llamadas'),
        runCommand('contacts.list', {}, 'Listar contactos'),
      ]);
      setCalls((callResult?.calls || []) as CallEntry[]);
      setContacts((contactResult?.contacts || []) as ContactEntry[]);
    } finally {
      setBusy(false);
    }
  }, [online, runCommand]);

  useEffect(() => { void load(); }, [load]);

  const callType = (type: number) => ({ 1: 'Entrante', 2: 'Saliente', 3: 'Perdida', 4: 'Rechazada', 5: 'Cancelada' }[type] || `Tipo ${type}`);

  return (
    <div className="flex flex-col gap-4">
      <PanelIntro title="Llamadas y contactos" description="Historial de llamadas y agenda leídos directamente de los proveedores de contenido de Android." />
      <Button variant="outline" size="sm" onClick={() => void load()} disabled={!online || busy}><RefreshCw size={15} /> Actualizar</Button>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-[10px] border border-border bg-muted/30 p-3">
          <div className="mb-2 flex items-center gap-2"><Phone size={15} className="text-[color:var(--primary)]" /><PanelTitle>Conversaciones</PanelTitle><span className="ml-auto text-sm text-muted-foreground">{threads.length}</span></div>
          {threads.length > 0 ? (
            <ul className="flex max-h-[260px] flex-col gap-1 overflow-y-auto">
              {threads.map((thread) => (
                <li key={thread.number}>
                  <Button variant="ghost" type="button" onClick={() => setSelectedNumber(thread.number)}
                    className={cn('flex h-auto w-full items-center justify-start gap-2 whitespace-normal rounded-md p-0 px-2 py-2 text-left text-sm font-normal hover:bg-muted', thread.number === activeNumber && 'bg-muted')}>
                    <span className="min-w-0 flex-1"><strong className="block truncate text-foreground">{contactName(thread.number)}</strong><span className="block truncate text-xs text-muted-foreground">{thread.number}</span></span>
                    <Badge variant="outline" className="border-border text-muted-foreground">{thread.items.length}</Badge>
                    <time className="text-muted-foreground">{formatTimestamp(thread.last)}</time>
                  </Button>
                </li>
              ))}
            </ul>
          ) : <Empty className="min-h-[150px] rounded-none border-0 p-6 text-base"><EmptyDescription>{busy ? 'Leyendo llamadas...' : 'Sin llamadas o sin permiso.'}</EmptyDescription></Empty>}
          {activeCalls.length > 0 && (
            <div className="mt-3 rounded-lg border border-border bg-card/60 p-2">
              <PanelTitle>Historial con {contactName(activeNumber || '')}</PanelTitle>
              <ul className="mt-2 flex max-h-[180px] flex-col gap-1 overflow-y-auto">
                {activeCalls.map((call) => (
                  <li key={call.id} className="flex items-center gap-2 border-b border-border py-1.5 text-xs last:border-0">
                    <Badge variant="outline" className="border-border text-muted-foreground">{callType(call.type)}</Badge>
                    <span className="ml-auto text-muted-foreground">{call.duration}s</span>
                    <time className="text-muted-foreground">{formatTimestamp(call.date)}</time>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="rounded-[10px] border border-border bg-muted/30 p-3">
          <div className="mb-2 flex items-center gap-2"><Users size={15} className="text-[color:var(--primary)]" /><PanelTitle>Contactos</PanelTitle><span className="ml-auto text-sm text-muted-foreground">{contacts.length}</span></div>
          {contacts.length > 0 ? (
            <ul className="flex max-h-[260px] flex-col gap-1 overflow-y-auto">
              {contacts.map((contact) => (
                <li key={`${contact.id}-${contact.number}`} className="flex items-center gap-2 border-b border-border py-2 text-sm last:border-0">
                  <span className="min-w-0 flex-1 truncate text-foreground">{contact.name}</span>
                  <span className="text-muted-foreground">{contact.number}</span>
                </li>
              ))}
            </ul>
          ) : <Empty className="min-h-[150px] rounded-none border-0 p-6 text-base"><EmptyDescription>{busy ? 'Leyendo contactos...' : 'Sin contactos o sin permiso.'}</EmptyDescription></Empty>}
        </div>
      </div>
    </div>
  );
}
