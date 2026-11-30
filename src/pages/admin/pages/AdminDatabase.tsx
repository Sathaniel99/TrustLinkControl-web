import { useEffect, useRef, useState } from 'react';
import { Database, Download, FileUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AdminError, AdminLoading, AdminPanel, EmptyAdmin, Pagination } from '@/pages/admin/components/AdminUI';
import { AdminDatabaseRowEditor } from '@/pages/admin/components/AdminDatabaseRowEditor';
import { AdminDatabaseSqlConsole } from '@/pages/admin/components/AdminDatabaseSqlConsole';
import { adminError, useAdminResource } from '@/hooks/useAdminResource';
import api from '@/services/http/client';
import {
  cell,
  inputValue,
  isBooleanColumn,
  isRoleColumn,
  LIMIT,
  payloadFrom,
  type DbRow,
  type Editor,
  type Message,
  type QueryResponse,
  type TableResponse,
  type DbTable,
} from '@/pages/admin/lib/adminDatabase';

export default function AdminDatabase() {
  const [table, setTable] = useState('');
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [pendingDelete, setPendingDelete] = useState<DbRow | null>(null);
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
    for (const column of rows.data?.columns || []) {
      values[column.name] = isBooleanColumn(column)
        ? '0'
        : isRoleColumn(column)
          ? 'usuario'
          : '';
    }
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

  const requestDelete = (row: DbRow) => {
    if (!Number.isInteger(Number(row._rowid))) return;
    setPendingDelete(row);
  };

  const deleteRow = async (row: DbRow) => {
    const rowid = Number(row._rowid);
    if (!Number.isInteger(rowid)) return;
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
      anchor.download = `trustlink-${new Date().toISOString().replace(/[:.]/g, '-')}.db`;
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
        <Alert
          variant={message.kind === 'error' ? 'destructive' : 'default'}
          className={message.kind === 'error'
            ? 'rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive'
            : 'rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-400'}
        >
          <AlertDescription className={message.kind === 'ok' ? 'text-emerald-400' : 'text-destructive'}>
            {message.text}
          </AlertDescription>
        </Alert>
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
                <Table className="w-full min-w-[900px] text-left text-sm">
                  <TableHeader className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                    <TableRow>
                      <TableHead className="py-2 pr-3">#</TableHead>
                      {rows.data.columns.map((column) => <TableHead key={column.name} className="py-2 pr-3" title={`${column.type}${column.notnull ? ' · obligatoria' : ''}${column.pk ? ' · clave' : ''}`}>{column.name}</TableHead>)}
                      <TableHead className="py-2">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.data.rows.map((row) => (
                      <TableRow key={String(row._rowid)} className="border-b border-border/70 last:border-b-0">
                        <TableCell className="py-[10px] pr-3 font-mono text-xs text-muted-foreground">{String(row._rowid ?? '—')}</TableCell>
                        {rows.data!.columns.map((column) => (
                          <TableCell key={column.name} className="max-w-[240px] truncate py-[10px] pr-3 font-mono text-xs" title={cell(row[column.name])}>{cell(row[column.name])}</TableCell>
                        ))}
                        <TableCell className="py-[10px]"><div className="flex gap-1">
                          <Button variant="outline" size="sm" disabled={busy} onClick={() => openEdit(row)}><Pencil size={14} /></Button>
                          <Button variant="destructive" size="sm" disabled={busy} onClick={() => requestDelete(row)}><Trash2 size={14} /></Button>
                        </div></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            {rows.data && <Pagination offset={rows.data.offset} limit={rows.data.limit} total={rows.data.total} onPrev={() => setOffset(Math.max(0, offset - LIMIT))} onNext={() => setOffset(offset + LIMIT)} />}
          </>
        )}
      </AdminPanel>

      <AdminDatabaseSqlConsole
        sql={sql}
        setSql={setSql}
        confirmSql={confirmSql}
        setConfirmSql={setConfirmSql}
        busy={busy}
        queryResult={queryResult}
        onRun={runSql}
      />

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

      {editor && (
        <AdminDatabaseRowEditor
          editor={editor}
          table={table}
          columns={rows.data?.columns ?? []}
          busy={busy}
          setEditor={setEditor}
          onSave={saveRow}
        />
      )}

      <Dialog open={pendingDelete !== null} onOpenChange={(open) => { if (!open) setPendingDelete(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Eliminar la fila #{pendingDelete ? Number(pendingDelete._rowid) : ''} de la tabla {table}?</DialogTitle>
            <DialogDescription>Se registrará en la auditoría. Esta acción no se puede deshacer.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingDelete(null)}>Cancelar</Button>
            <Button
              variant="destructive"
              disabled={busy}
              onClick={() => {
                const row = pendingDelete;
                setPendingDelete(null);
                if (row) void deleteRow(row);
              }}
            >
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
