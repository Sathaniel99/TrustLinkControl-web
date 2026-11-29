import { useEffect, useRef, useState } from 'react';
import { Database, Download, FileUp, Pencil, Play, Plus, Save, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { AdminError, AdminLoading, AdminPanel, EmptyAdmin, Pagination } from '@/components/admin/AdminUI';
import { adminError, useAdminResource } from '@/hooks/useAdminResource';
import api from '@/lib/api';

type DbTable = { name: string; rows: number; columns: number };
type DbColumn = { name: string; type: string; notnull: boolean; pk: boolean };
type DbRow = Record<string, unknown> & { _rowid?: number };
type TableResponse = {
  table: string;
  columns: DbColumn[];
  rows: DbRow[];
  total: number;
  limit: number;
  offset: number;
};
type QueryResponse = {
  rows?: DbRow[];
  columns?: string[];
  readOnly?: boolean;
  ok?: boolean;
  changes?: number;
  multiple?: boolean;
  lastInsertRowid?: string;
};
type Editor = { rowid: number | null; values: Record<string, string> };
type Message = { kind: 'ok' | 'error'; text: string };

const LIMIT = 50;

function cell(value: unknown): string {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function inputValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

/** "NULL" explícito se envía como null; vacío se deja al valor por defecto. */
function payloadFrom(values: Record<string, string>, includeEmpty: boolean): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  for (const [key, raw] of Object.entries(values)) {
    if (raw === 'NULL') payload[key] = null;
    else if (raw !== '' || includeEmpty) payload[key] = raw;
  }
  return payload;
}

export default function AdminDatabase() {
  const [table, setTable] = useState('');
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const [sql, setSql] = useState('SELECT * FROM users LIMIT 20;');
  const [confirmSql, setConfirmSql] = useState(false);
  const [queryResult, setQueryResult] = useState<QueryResponse | null>(null);
  const [importConfirm, setImportConfirm] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const tableList = useAdminResource<{ tables: DbTable[] }>('/api/admin/db/tables');

  useEffect(() => {
    if (!table && tableList.data?.tables.length) setTable(tableList.data.tables[0].name);
  }, [tableList.data, table]);

  const query = new URLSearchParams({ limit: String(LIMIT), offset: String(offset) });
  if (search) query.set('search', search);
  const rows = useAdminResource<TableResponse>(
    table ? `/api/admin/db/table/${encodeURIComponent(table)}?${query}` : null
  );

  const loadTable = (name: string) => {
    setTable(name);
    setOffset(0);
    setInput('');
    setSearch('');
    setEditor(null);
    setQueryResult(null);
    setMessage(null);
  };

  const reloadAll = () => {
    tableList.reload();
    rows.reload();
  };

  const openNew = () => {
    const values: Record<string, string> = {};
    for (const column of rows.data?.columns || []) values[column.name] = '';
    setEditor({ rowid: null, values });
    setMessage(null);
  };

  const openEdit = (row: DbRow) => {
    const values: Record<string, string> = {};
    for (const column of rows.data?.columns || []) {
      if (column.pk) continue;
      values[column.name] = inputValue(row[column.name]);
    }
    setEditor({ rowid: Number(row._rowid), values });
    setMessage(null);
  };

  const saveRow = async () => {
    if (!editor || !table) return;
    const payload = payloadFrom(editor.values, editor.rowid === null);
    if (!Object.keys(payload).length) {
      setMessage({ kind: 'error', text: 'Indica al menos un valor' });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      if (editor.rowid === null) {
        await api.post(`/api/admin/db/table/${encodeURIComponent(table)}`, payload);
        setMessage({ kind: 'ok', text: 'Fila insertada' });
      } else {
        await api.patch(`/api/admin/db/table/${encodeURIComponent(table)}/${editor.rowid}`, payload);
        setMessage({ kind: 'ok', text: 'Fila actualizada' });
      }
      setEditor(null);
      reloadAll();
    } catch (err) {
      setMessage({ kind: 'error', text: adminError(err) });
    } finally {
      setBusy(false);
    }
  };

  const deleteRow = async (row: DbRow) => {
    const rowid = Number(row._rowid);
    if (!Number.isInteger(rowid)) return;
    if (!window.confirm(`¿Eliminar la fila #${rowid} de la tabla ${table}?\n\nSe registrará en la auditoría. Esta acción no se puede deshacer.`)) return;
    setBusy(true);
    setMessage(null);
    try {
      await api.delete(`/api/admin/db/table/${encodeURIComponent(table)}/${rowid}`);
      setMessage({ kind: 'ok', text: `Fila #${rowid} eliminada` });
      setEditor((current) => (current?.rowid === rowid ? null : current));
      reloadAll();
    } catch (err) {
      setMessage({ kind: 'error', text: adminError(err) });
    } finally {
      setBusy(false);
    }
  };

  const runSql = async () => {
    if (!sql.trim()) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await api.post<QueryResponse>('/api/admin/db/query', { sql, confirm: confirmSql });
      setQueryResult(res.data);
      setMessage({
        kind: 'ok',
        text: res.data.rows
          ? `${res.data.rows.length} fila(s) devuelta(s)`
          : `${res.data.changes ?? 0} fila(s) afectada(s)`,
      });
      reloadAll();
    } catch (err) {
      setQueryResult(null);
      setMessage({ kind: 'error', text: adminError(err) });
    } finally {
      setBusy(false);
    }
  };

  const downloadBackup = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await api.get<Blob>('/api/admin/db/backup', { responseType: 'blob', timeout: 120000 });
      const url = URL.createObjectURL(res.data);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `airdroid-${new Date().toISOString().replace(/[:.]/g, '-')}.db`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setMessage({ kind: 'ok', text: 'Copia de seguridad descargada' });
    } catch (err) {
      setMessage({ kind: 'error', text: adminError(err) });
    } finally {
      setBusy(false);
    }
  };

  const importDatabase = async () => {
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setMessage({ kind: 'error', text: 'Selecciona un archivo .db' });
      return;
    }
    if (!importConfirm) {
      setMessage({ kind: 'error', text: 'Marca la confirmación antes de importar' });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
        reader.onerror = () => reject(reader.error || new Error('No se pudo leer el archivo'));
        reader.readAsDataURL(file);
      });
      const res = await api.post<{ message: string; backup_file?: string }>(
        '/api/admin/db/import',
        { dataBase64: base64, filename: file.name, confirm: true },
        { timeout: 180000 }
      );
      setMessage({
        kind: 'ok',
        text: `${res.data.message}${res.data.backup_file ? ` Respaldo previo: ${res.data.backup_file}.` : ''}`,
      });
      setImportConfirm(false);
      if (fileRef.current) fileRef.current.value = '';
      setTable('');
      reloadAll();
    } catch (err) {
      setMessage({ kind: 'error', text: adminError(err) });
    } finally {
      setBusy(false);
    }
  };

  const tables = tableList.data?.tables || [];

  return (
    <div className="flex flex-col gap-4">
      {message && (
        <div className={message.kind === 'error' ? '' : 'rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-400'}>
          {message.kind === 'error' ? <AdminError message={message.text} /> : message.text}
        </div>
      )}

      <AdminPanel
        title="Base de datos"
        description="Explorador, edición y consultas sobre la SQLite real del servidor"
        action={
          <div className="flex flex-wrap gap-2">
            {tables.length > 0 && (
              <Select
                value={table || tables[0].name}
                onValueChange={loadTable}
                options={tables.map((item) => ({ value: item.name, label: `${item.name} (${item.rows})` }))}
                className="w-60"
              />
            )}
            <Input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter') { setOffset(0); setSearch(input.trim()); } }}
              placeholder="Buscar en esta tabla"
              className="h-9 w-52 max-[560px]:w-36"
            />
            <Button variant="outline" size="sm" onClick={() => { setOffset(0); setSearch(input.trim()); }}>Buscar</Button>
            <Button variant="default" size="sm" disabled={!table || busy} onClick={openNew}><Plus size={15} /> Nueva fila</Button>
          </div>
        }
      >
        {tableList.loading && !tableList.data ? <AdminLoading /> : tableList.error && !tableList.data ? <AdminError message={tableList.error} /> : (
          <>
            {rows.loading && !rows.data ? <AdminLoading /> : rows.error && !rows.data ? <AdminError message={rows.error} /> : !rows.data || rows.data.rows.length === 0 ? (
              <EmptyAdmin>No hay filas en esta tabla.</EmptyAdmin>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left text-sm">
                  <thead className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="py-2 pr-3">#</th>
                      {rows.data.columns.map((column) => <th key={column.name} className="py-2 pr-3" title={`${column.type}${column.notnull ? ' · obligatoria' : ''}${column.pk ? ' · clave' : ''}`}>{column.name}</th>)}
                      <th className="py-2">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.data.rows.map((row) => (
                      <tr key={String(row._rowid)} className="border-b border-border/70 last:border-b-0">
                        <td className="py-[10px] pr-3 font-mono text-xs text-muted-foreground">{String(row._rowid ?? '—')}</td>
                        {rows.data!.columns.map((column) => (
                          <td key={column.name} className="max-w-[240px] truncate py-[10px] pr-3 font-mono text-xs" title={cell(row[column.name])}>{cell(row[column.name])}</td>
                        ))}
                        <td className="py-[10px]"><div className="flex flex-wrap gap-1">
                          <Button variant="outline" size="sm" disabled={busy} onClick={() => openEdit(row)}><Pencil size={14} /> Editar</Button>
                          <Button variant="destructive" size="sm" disabled={busy} onClick={() => deleteRow(row)}><Trash2 size={14} /> Borrar</Button>
                        </div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {rows.data && <Pagination offset={rows.data.offset} limit={rows.data.limit} total={rows.data.total} onPrev={() => setOffset(Math.max(0, offset - LIMIT))} onNext={() => setOffset(offset + LIMIT)} />}
          </>
        )}
      </AdminPanel>

      {editor && (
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
            <Button size="sm" disabled={busy} onClick={saveRow}><Save size={15} /> Guardar fila</Button>
          </div>
        </AdminPanel>
      )}

      <AdminPanel title="Consola SQL" description="SELECT/EXPLAIN son de solo lectura; cualquier mutación requiere confirmación y se audita.">
        <textarea
          value={sql}
          onChange={(event) => setSql(event.target.value)}
          rows={6}
          spellCheck={false}
          className="w-full resize-y rounded-lg border border-border bg-input p-3 font-mono text-sm text-foreground outline-none focus:ring-2 focus:ring-ring/30"
          placeholder="SELECT * FROM users LIMIT 20;"
        />
        <div className="flex flex-wrap items-center gap-4 pt-3">
          <Button size="sm" disabled={busy || !sql.trim()} onClick={runSql}><Play size={15} /> Ejecutar</Button>
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input type="checkbox" checked={confirmSql} onChange={(event) => setConfirmSql(event.target.checked)} />
            Confirmo que esta sentencia puede modificar datos
          </label>
        </div>
        {queryResult && (
          <div className="overflow-x-auto pt-4">
            {queryResult.rows ? (
              <>
                <div className="pb-2 text-xs text-muted-foreground">{queryResult.readOnly ? 'Solo lectura' : 'Resultado'} · {queryResult.rows.length} fila(s)</div>
                {queryResult.rows.length ? (
                  <table className="w-full min-w-[600px] text-left text-sm">
                    <thead className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                      <tr>{(queryResult.columns || []).map((column) => <th key={column} className="py-2 pr-3">{column}</th>)}</tr>
                    </thead>
                    <tbody>
                      {queryResult.rows.map((row, index) => (
                        <tr key={index} className="border-b border-border/70 last:border-b-0">
                          {(queryResult.columns || []).map((column) => <td key={column} className="max-w-[300px] truncate py-2 pr-3 font-mono text-xs" title={cell(row[column])}>{cell(row[column])}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : <EmptyAdmin>La consulta no devolvió filas.</EmptyAdmin>}
              </>
            ) : (
              <div className="text-sm text-muted-foreground">
                {queryResult.multiple ? 'Sentencias ejecutadas.' : `${queryResult.changes ?? 0} fila(s) afectada(s).`}
                {queryResult.lastInsertRowid ? ` rowid: ${queryResult.lastInsertRowid}` : ''}
              </div>
            )}
          </div>
        )}
      </AdminPanel>

      <AdminPanel title="Copia de seguridad e importación" description="Descarga la SQLite actual o reemplázala por otra. El servidor guarda un respaldo antes de importar.">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="flex flex-col gap-3 rounded-lg border border-border p-4">
            <div className="flex items-center gap-2 text-sm font-medium"><Download size={16} /> Descargar copia</div>
            <p className="text-sm text-muted-foreground">Se aplica un checkpoint WAL antes de copiar el fichero para que la copia sea consistente.</p>
            <Button variant="outline" size="sm" className="self-start" disabled={busy} onClick={downloadBackup}><Database size={15} /> Descargar .db</Button>
          </div>
          <div className="flex flex-col gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
            <div className="flex items-center gap-2 text-sm font-medium"><FileUp size={16} /> Importar base de datos</div>
            <p className="text-sm text-muted-foreground">Reemplaza la BD completa y cierra las conexiones activas. Se crea un archivo <code>.bak-*</code> junto a la original. Pueden caducar las sesiones.</p>
            <input ref={fileRef} type="file" accept=".db,.sqlite,.sqlite3,application/x-sqlite3,application/octet-stream" className="text-sm text-muted-foreground file:mr-3 file:rounded-md file:border file:border-border file:bg-card file:px-3 file:py-1 file:text-foreground" />
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input type="checkbox" checked={importConfirm} onChange={(event) => setImportConfirm(event.target.checked)} />
              Confirmo que quiero reemplazar la base de datos
            </label>
            <Button variant="destructive" size="sm" className="self-start" disabled={busy} onClick={importDatabase}><FileUp size={15} /> Importar</Button>
          </div>
        </div>
      </AdminPanel>
    </div>
  );
}
