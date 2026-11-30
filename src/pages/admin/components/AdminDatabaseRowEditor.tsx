import type { Dispatch, SetStateAction } from 'react';
import { Save, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AdminPanel } from '@/pages/admin/components/AdminUI';
import type { Editor } from '@/pages/admin/lib/adminDatabase';

export function AdminDatabaseRowEditor({
  editor,
  table,
  busy,
  setEditor,
  onSave,
}: {
  editor: Editor;
  table: string;
  busy: boolean;
  setEditor: Dispatch<SetStateAction<Editor | null>>;
  onSave: () => void;
}) {
  return (
    <AdminPanel
      title={editor.rowid === null ? `Nueva fila en ${table}` : `Editar fila #${editor.rowid} de ${table}`}
      description="Deja un campo vacío para usar su valor por defecto; escribe NULL para guardar nulo."
      action={<Button variant="ghost" size="sm" onClick={() => setEditor(null)}><X size={15} /> Cancelar</Button>}
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {Object.entries(editor.values).map(([key, value]) => (
          <label key={key} className="flex flex-col gap-1 text-sm">
            <span className="font-mono text-xs text-muted-foreground">{key}</span>
            <Input
              value={value}
              onChange={(event) => setEditor((current) => current ? { ...current, values: { ...current.values, [key]: event.target.value } } : current)}
              className="h-9"
            />
          </label>
        ))}
      </div>
      <div className="flex justify-end pt-4">
        <Button size="sm" disabled={busy} onClick={onSave}><Save size={15} /> Guardar fila</Button>
      </div>
    </AdminPanel>
  );
}
