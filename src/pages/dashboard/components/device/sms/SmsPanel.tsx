import { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageSquare, RefreshCw, Send } from 'lucide-react';
import { PanelTitle } from '@/components/dashboard/DashboardUi';
import { Button } from '@/components/ui/button';
import { Empty, EmptyDescription } from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { formatTimestamp, type SmsEntry } from '@/services/device/commands';
import { cn } from '@/lib/utils';
import { PanelIntro } from '@/pages/dashboard/components/shared/PanelIntro';
import type { RemoteCommand } from '@/pages/dashboard/types';

export function SmsPanel({ runCommand, online }: { runCommand: RemoteCommand; online: boolean }) {
  const [messages, setMessages] = useState<SmsEntry[]>([]);
  const [phone, setPhone] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [selectedThread, setSelectedThread] = useState<string | null>(null);

  const threads = useMemo(() => {
    const grouped = new Map<string, SmsEntry[]>();
    for (const message of messages) {
      const key = message.address || 'Desconocido';
      grouped.set(key, [...(grouped.get(key) || []), message]);
    }
    return [...grouped.entries()]
      .map(([address, items]) => ({ address, items: items.sort((a, b) => a.date - b.date), last: Math.max(...items.map((item) => item.date)) }))
      .sort((a, b) => b.last - a.last);
  }, [messages]);
  const activeThread = threads.some((thread) => thread.address === selectedThread) ? selectedThread : threads[0]?.address || null;
  const activeMessages = threads.find((thread) => thread.address === activeThread)?.items || [];

  const load = useCallback(async () => {
    if (!online) return;
    setBusy(true);
    try {
      const result = await runCommand('sms.list', {}, 'Listar SMS');
      setMessages((result?.messages || []) as SmsEntry[]);
    } finally {
      setBusy(false);
    }
  }, [online, runCommand]);

  useEffect(() => { void load(); }, [load]);

  const send = async () => {
    if (!phone.trim() || !body.trim()) return;
    setBusy(true);
    try {
      const result = await runCommand('sms.send', { phone, body }, 'Enviar SMS');
      if (result?.sent) {
        setBody('');
        await load();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <PanelIntro title="Mensajes del teléfono" description="Conversaciones agrupadas por remitente, leídas de Android y con envío directo desde el panel." />
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={!online || busy}><RefreshCw size={15} /> Actualizar</Button>
        <span className="ml-auto text-sm text-muted-foreground">{threads.length} conversaciones · {messages.length} mensajes</span>
      </div>
      {threads.length > 0 ? (
        <div className="grid min-h-0 gap-3 md:grid-cols-[210px,minmax(0,1fr)]">
          <ul className="flex max-h-[320px] flex-col gap-1 overflow-y-auto rounded-[10px] border border-border p-1" aria-label="Conversaciones">
            {threads.map((thread) => (
              <li key={thread.address}>
                <Button variant="ghost" type="button" onClick={() => { setSelectedThread(thread.address); setPhone(thread.address); }}
                  className={cn('flex h-auto w-full flex-col items-stretch justify-start gap-1 whitespace-normal rounded-md p-0 px-2 py-2 text-left text-sm font-normal hover:bg-muted', thread.address === activeThread && 'bg-muted')}>
                  <span className="flex items-center gap-2"><MessageSquare size={14} className="shrink-0 text-[color:var(--primary)]" /><strong className="min-w-0 flex-1 truncate">{thread.address}</strong></span>
                  <span className="truncate pl-[22px] text-xs text-muted-foreground">{thread.items[thread.items.length - 1]?.body}</span>
                  <time className="pl-[22px] text-[10px] text-muted-foreground">{formatTimestamp(thread.last)}</time>
                </Button>
              </li>
            ))}
          </ul>
          <ul className="flex max-h-[320px] flex-col gap-2 overflow-y-auto rounded-[10px] border border-border bg-muted/20 p-2" aria-label="Mensajes de la conversación">
            {activeMessages.map((message) => (
              <li key={message.id} className={cn('max-w-[86%] rounded-lg px-3 py-2 text-sm', message.type === 2 ? 'ml-auto bg-[color:var(--primary)]/25' : 'mr-auto bg-card')}>
                <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                  <span>{message.type === 2 ? 'Enviado' : 'Recibido'}</span>
                  <time className="ml-auto">{formatTimestamp(message.date)}</time>
                </div>
                <p className="mt-1 whitespace-pre-wrap break-words text-foreground">{message.body}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <Empty className="min-h-[150px] rounded-none border-0 p-6 text-base"><EmptyDescription>{busy ? 'Leyendo SMS...' : 'No hay mensajes o no hay permiso concedido.'}</EmptyDescription></Empty>
      )}
      <div className="flex flex-col gap-2 rounded-[10px] border border-border bg-muted/30 p-3">
        <PanelTitle>Responder conversación</PanelTitle>
        <Input aria-label="Número" placeholder="Número de teléfono" value={phone} onChange={(event) => { setPhone(event.target.value); setSelectedThread(event.target.value || null); }} />
        <Input aria-label="Mensaje" placeholder="Mensaje" value={body} onChange={(event) => setBody(event.target.value)} />
        <Button variant="outline" size="sm" disabled={!online || busy || !phone.trim() || !body.trim()} onClick={() => void send()}><Send size={15} /> Enviar</Button>
      </div>
    </div>
  );
}
