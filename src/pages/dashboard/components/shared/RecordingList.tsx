import { Button } from '@/components/ui/button';
import { Download, Trash2, type LucideIcon } from 'lucide-react';
import { formatBytes, formatTimestamp } from '@/services/device/commands';
import { downloadUrl, padTime } from '@/pages/dashboard/lib/device-utils';
import type { LocalRecording } from '@/pages/dashboard/types';

/** Lista en memoria de grabaciones: cada una conserva su Blob y se descarga por separado. */
export function RecordingList({ items, onDelete, icon: Icon, label }: {
  items: LocalRecording[];
  onDelete: (id: string) => void;
  icon: LucideIcon;
  label: string;
}) {
  if (!items.length) return null;
  return (
    <div className="rounded-[10px] border border-border bg-muted/20 p-2">
      <div className="mb-2 flex flex-wrap items-center gap-2 px-1 text-sm font-semibold text-foreground">
        <Icon size={15} className="text-[color:var(--primary)]" /> {label} ({items.length})
        <span className="ml-auto text-xs font-normal text-muted-foreground">Lista local · se borra al recargar</span>
      </div>
      <ul className="flex max-h-[220px] flex-col gap-1 overflow-y-auto">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-2 rounded-md border border-border bg-card px-2 py-1.5 text-sm">
            <Icon size={15} className="shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate" title={`${item.name} · ${formatTimestamp(item.at)}`}>{item.name}</span>
            <span className="shrink-0 text-xs text-muted-foreground">{formatBytes(item.size)} · {padTime(item.seconds)}</span>
            <Button variant="ghost" size="icon-xs" type="button" aria-label={`Descargar ${item.name}`} title="Descargar" onClick={() => downloadUrl(item.url, item.name, false)} className="h-7 w-7 shrink-0 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"><Download size={14} /></Button>
            <Button variant="ghost" size="icon-xs" type="button" aria-label={`Eliminar ${item.name}`} title="Eliminar" onClick={() => onDelete(item.id)} className="h-7 w-7 shrink-0 rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><Trash2 size={14} /></Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
