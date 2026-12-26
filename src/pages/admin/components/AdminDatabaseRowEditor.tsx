import { Label } from '@/components/ui/label';
import type { Dispatch, SetStateAction } from 'react';
import { Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { DateTimePicker } from '@/components/ui/date-time-picker';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  isBooleanColumn,
  isDateColumn,
  isLongTextColumn,
  isNumericColumn,
  isRoleColumn,
  type DbColumn,
  type Editor,
} from '@/pages/admin/lib/adminDatabase';

const ROLE_OPTIONS = [
  { value: 'usuario', label: 'Usuario' },
  { value: 'admin', label: 'Administrador' },
];

export function AdminDatabaseRowEditor({
  editor,
  table,
  columns,
  busy,
  setEditor,
  onSave,
}: {
  editor: Editor;
  table: string;
  columns: DbColumn[];
  busy: boolean;
  setEditor: Dispatch<SetStateAction<Editor | null>>;
  onSave: () => void;
}) {
  const byName = new Map(columns.map((column) => [column.name, column]));

  const update = (key: string, value: string) =>
    setEditor((current) =>
      current ? { ...current, values: { ...current.values, [key]: value } } : current
    );

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next && !busy) setEditor(null);
      }}
    >
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {editor.rowid === null ? `Nueva fila en ${table}` : `Editar fila #${editor.rowid} de ${table}`}
          </DialogTitle>
          <DialogDescription>
            Deja un campo vacío para usar su valor por defecto; escribe NULL para guardar nulo.
          </DialogDescription>
        </DialogHeader>

        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            onSave();
          }}
        >
          <div className="grid max-h-[60vh] grid-cols-1 gap-3 overflow-y-auto pr-1 md:grid-cols-2">
            {Object.entries(editor.values).map(([key, value]) => {
              const column = byName.get(key);
              const boolean = column ? isBooleanColumn(column) : false;
              const numeric = column ? isNumericColumn(column) : false;
              const longText = column ? isLongTextColumn(column) : false;
              const date = column ? isDateColumn(column) : false;
              const role = column ? isRoleColumn(column) : false;
              const isNull = value === 'NULL';
              const checked = value === '1' || value.toLowerCase() === 'true';
              const type = column?.type || 'TEXT';
              const meta = [column?.pk ? 'PK' : null, type, column?.notnull ? 'NOT NULL' : null]
                .filter(Boolean)
                .join(' · ');

              if (boolean) {
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/30 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-mono text-xs text-foreground">{key}</div>
                      <div className="truncate text-[10px] uppercase tracking-wide text-muted-foreground">
                        {meta} · {isNull ? 'NULL' : checked ? 'Sí' : 'No'}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {column && !column.notnull && !column.pk && (
                        <Button
                          type="button"
                          size="xs"
                          variant={isNull ? 'secondary' : 'ghost'}
                          className="font-mono text-[10px]"
                          disabled={busy}
                          onClick={() => update(key, isNull ? '0' : 'NULL')}
                        >
                          NULL
                        </Button>
                      )}
                      <Switch
                        aria-label={key}
                        checked={checked}
                        disabled={busy || isNull}
                        onCheckedChange={(next) => update(key, next ? '1' : '0')}
                      />
                    </div>
                  </div>
                );
              }

              if (date) {
                return (
                  <div key={key} className="flex flex-col gap-1 text-sm">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate font-mono text-xs text-foreground">{key}</span>
                      <span className="shrink-0 text-[10px] uppercase tracking-wide text-muted-foreground">
                        {meta}
                      </span>
                    </span>
                    <DateTimePicker
                      value={value}
                      disabled={busy}
                      nullable={!column?.notnull && !column?.pk}
                      onChange={(next) => update(key, next)}
                    />
                  </div>
                );
              }

              if (role) {
                const options =
                  value && !ROLE_OPTIONS.some((option) => option.value === value)
                    ? [{ value, label: value }, ...ROLE_OPTIONS]
                    : ROLE_OPTIONS;
                return (
                  <Label key={key} className="flex flex-col items-stretch gap-1 text-sm leading-normal font-normal">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate font-mono text-xs text-foreground">{key}</span>
                      <span className="shrink-0 text-[10px] uppercase tracking-wide text-muted-foreground">
                        {meta}
                      </span>
                    </span>
                    <Select
                      value={value || 'usuario'}
                      onValueChange={(next) => update(key, next)}
                      options={options}
                      disabled={busy}
                      className="w-full"
                    />
                  </Label>
                );
              }

              return (
                <Label key={key} className="flex flex-col items-stretch gap-1 text-sm leading-normal font-normal">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate font-mono text-xs text-foreground">{key}</span>
                    <span className="shrink-0 text-[10px] uppercase tracking-wide text-muted-foreground">
                      {meta}
                    </span>
                  </span>
                  {longText ? (
                    <Textarea
                      value={isNull ? '' : value}
                      placeholder={isNull ? 'NULL' : undefined}
                      disabled={busy}
                      onChange={(event) => update(key, event.target.value)}
                      className="min-h-20"
                    />
                  ) : (
                    <Input
                      type={numeric ? 'number' : 'text'}
                      step={numeric ? 'any' : undefined}
                      inputMode={numeric ? 'decimal' : undefined}
                      value={isNull ? '' : value}
                      placeholder={isNull ? 'NULL' : undefined}
                      disabled={busy}
                      onChange={(event) => update(key, event.target.value)}
                      className="h-9"
                    />
                  )}
                </Label>
              );
            })}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" disabled={busy} onClick={() => setEditor(null)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={busy}>
              <Save size={15} /> Guardar fila
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
