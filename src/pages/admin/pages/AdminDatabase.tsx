import { Label } from '@/components/ui/label';
import { useEffect, useRef, useState } from 'react';
import { Database, Download, FileUp, History, Pencil, Plus, Trash2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import {
  AdminError,
  AdminLoading,
  AdminPanel,
  CellTooltip,
  EmptyAdmin,
  IconActionButton,
  Pagination,
} from '@/pages/admin/components/AdminUI';
import { AdminColumnHeader, AdminDataTable } from '@/pages/admin/components/AdminDataTable';
import { createAdminColumnHelper, type AdminColumnDef } from '@/pages/admin/components/AdminTableConfig';
import { AdminDatabaseRowEditor } from '@/pages/admin/components/AdminDatabaseRowEditor';
import { AdminDatabaseSqlConsole } from '@/pages/admin/components/AdminDatabaseSqlConsole';
import { adminError, useAdminResource } from '@/hooks/useAdminResource';
import api from '@/services/http/client';
import { API_ENDPOINTS, adminDbSnapshotUrl } from '@/lib/endpoints';
import { BACKUP_TIMEOUT_MS, DOWNLOAD_TIMEOUT_MS } from '@/config/constants';
import {
  cell,
  inputValue,
  isBooleanColumn,
  isRoleColumn,
  LIMIT,
  payloadFrom,
  shortRowid,
  type DbRow,
  type Editor,
  type Message,
  type QueryResponse,
  type Snapshot,
  type TableResponse,
  type DbTable,
} from '@/pages/admin/lib/adminDatabase';
import { isDbTableList, isDbTableResponse, isSnapshotResponse } from '@/pages/admin/lib/adminResponse';

type ImportResult = { ok: boolean; snapshot_id: string; filename: string; tables: number; rows: number };
type SnapshotResponse = { snapshots: Snapshot[] };
const columnHelper = createAdminColumnHelper<DbRow>();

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
  const [snapshotOpen, setSnapshotOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const tableList = useAdminResource<{ tables: DbTable[] }>(API_ENDPOINTS.admin.db.tables, isDbTableList);
  const snapshots = useAdminResource<SnapshotResponse>(
    snapshotOpen ? API_ENDPOINTS.admin.db.snapshots : null,
    isSnapshotResponse
  );

  useEffect(() => {
    if (!table && tableList.data?.tables.length) setTable(tableList.data.tables[0].name);
  }, [tableList.data, table]);

  const query = new URLSearchParams({ limit: String(LIMIT), offset: String(offset) });
  if (search) query.set('search', search);
  const rows = useAdminResource<TableResponse>(
    table ? `${API_ENDPOINTS.admin.db.table(table)}?${query}` : null,
    isDbTableResponse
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
    if (snapshotOpen) snapshots.reload();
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
    setEditor({ rowid: row._rowid ? String(row._rowid) : null, values });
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
        await api.post(API_ENDPOINTS.admin.db.table(table), payload);
        setMessage({ kind: 'ok', text: 'Fila insertada' });
      } else {
        await api.patch(API_ENDPOINTS.admin.db.row(table, editor.rowid), payload);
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
    if (!row._rowid) return;
    setPendingDelete(row);
  };

  const deleteRow = async (row: DbRow) => {
    const rowid = row._rowid ? String(row._rowid) : '';
    if (!rowid) return;
    setBusy(true);
    setMessage(null);
    try {
      await api.delete(API_ENDPOINTS.admin.db.row(table, rowid));
      setMessage({ kind: 'ok', text: `Fila ${shortRowid(rowid)} eliminada` });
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
      const res = await api.post<QueryResponse>(API_ENDPOINTS.admin.db.query, { sql, confirm: confirmSql });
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
      const res = await api.get<Blob>(API_ENDPOINTS.admin.db.backup, {
        responseType: 'blob',
        timeout: BACKUP_TIMEOUT_MS,
      });
      const url = URL.createObjectURL(res.data);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `trustlink-${new Date().toISOString().replace(/[:.]/g, '-')}.sql`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setMessage({ kind: 'ok', text: 'Volcado SQL descargado' });
    } catch (err) {
      setMessage({ kind: 'error', text: adminError(err) });
    } finally {
      setBusy(false);
    }
  };

  const importDatabase = async () => {
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setMessage({ kind: 'error', text: 'Selecciona un archivo .sql' });
      return;
    }
    if (!importConfirm) {
      setMessage({ kind: 'error', text: 'Marca la confirmación antes de importar' });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const sqlText = await file.text();
      const res = await api.post<ImportResult>(
        API_ENDPOINTS.admin.db.import,
        { sql: sqlText, confirm: true, filename: file.name },
        { timeout: BACKUP_TIMEOUT_MS }
      );
      setMessage({
        kind: 'ok',
        text: `Importadas ${res.data.rows} filas de ${res.data.tables} tablas. Snapshot previo: ${res.data.snapshot_id}.`,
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

  const downloadSnapshot = async (snapshot: Snapshot) => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await api.get<Blob>(adminDbSnapshotUrl(snapshot.id), {
        responseType: 'blob',
        timeout: DOWNLOAD_TIMEOUT_MS,
      });
      const url = URL.createObjectURL(res.data);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `trustlink-snapshot-${snapshot.id}.sql`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setMessage({ kind: 'ok', text: 'Snapshot descargado' });
    } catch (err) {
      setMessage({ kind: 'error', text: adminError(err) });
    } finally {
      setBusy(false);
    }
  };

  const tables = tableList.data?.tables || [];

  const columns: AdminColumnDef<DbRow>[] = [
    columnHelper.accessor((row) => String(row._rowid ?? ''), {
      id: '_rowid',
      header: ({ column }) => <AdminColumnHeader column={column} title="ID" />,
      meta: { label: 'ID' },
      cell: ({ row }) => (
        <CellTooltip label={String(row.original._rowid ?? '')} className="font-mono text-xs text-muted-foreground">
          {shortRowid(row.original._rowid)}
        </CellTooltip>
      ),
    }),
    ...(rows.data?.columns ?? []).map((columnDef) =>
      columnHelper.accessor((row) => cell(row[columnDef.name]), {
        id: columnDef.name,
        header: ({ column }) => <AdminColumnHeader column={column} title={columnDef.name} />,
        meta: { label: columnDef.name },
        cell: ({ getValue }) => (
          <CellTooltip label={getValue()} className="max-w-[240px] font-mono text-xs">
            {getValue()}
          </CellTooltip>
        ),
      })
    ),
    columnHelper.display({
      id: 'actions',
      header: 'Acciones',
      meta: { label: 'Acciones' },
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <div className="flex gap-1">
          <IconActionButton variant="outline" label="Editar fila" disabled={busy} onClick={() => openEdit(row.original)}>
            <Pencil size={14} />
          </IconActionButton>
          <IconActionButton variant="destructive" label="Eliminar fila" disabled={busy} onClick={() => requestDelete(row.original)}>
            <Trash2 size={14} />
          </IconActionButton>
        </div>
      ),
    }),
  ];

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
        description="Explorador, edición y consultas sobre PostgreSQL"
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
                <AdminDataTable
                  columns={columns}
                  data={rows.data.rows}
                  getRowId={(row) => String(row._rowid ?? '')}
                  filterColumn="_rowid"
                  filterPlaceholder="Filtrar por ID…"
                />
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

      <AdminPanel title="Copia de seguridad e importación" description="Descarga un volcado SQL lógico o restáuralo. El servidor guarda un snapshot previo antes de importar.">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="flex flex-col gap-3 rounded-lg border border-border p-4">
            <div className="flex items-center gap-2 text-sm font-medium"><Download size={16} /> Descargar volcado</div>
            <p className="text-sm text-muted-foreground">Volcado lógico de PostgreSQL en texto SQL, restaurable desde este panel.</p>
            <Button variant="outline" size="sm" className="self-start" disabled={busy} onClick={downloadBackup}><Database size={15} /> Descargar .sql</Button>
          </div>
          <div className="flex flex-col gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
            <div className="flex items-center gap-2 text-sm font-medium"><FileUp size={16} /> Importar volcado</div>
            <p className="text-sm text-muted-foreground">Reemplaza las tablas por el contenido del volcado y crea un snapshot previo descargable. Se registran todas las acciones.</p>
            <Input ref={fileRef} type="file" aria-label="Archivo SQL" accept=".sql,text/sql,text/plain,application/sql" className="h-auto w-auto border-0 bg-transparent p-0 text-sm text-muted-foreground file:mr-3 file:rounded-md file:border file:border-border file:bg-card file:px-3 file:py-1 file:text-foreground" />
            <Label className="flex items-center gap-2 text-sm font-normal text-muted-foreground">
              <Checkbox checked={importConfirm} onCheckedChange={setImportConfirm} />
              Confirmo que quiero reemplazar los datos de la base de datos
            </Label>
            <Button variant="destructive" size="sm" className="self-start" disabled={busy} onClick={importDatabase}><FileUp size={15} /> Importar</Button>
          </div>
        </div>
        <div className="mt-4 border-t border-border pt-3">
          <Button variant="ghost" size="sm" onClick={() => setSnapshotOpen((open) => !open)}>
            <History size={15} /> {snapshotOpen ? 'Ocultar snapshots' : 'Ver snapshots previos'}
          </Button>
          {snapshotOpen && (
            <div className="mt-3">
              {snapshots.loading && !snapshots.data ? <AdminLoading /> : snapshots.error && !snapshots.data ? <AdminError message={snapshots.error} /> : !snapshots.data?.snapshots.length ? (
                <EmptyAdmin>No hay snapshots registrados.</EmptyAdmin>
              ) : (
                <div className="divide-y divide-border rounded-lg border border-border">
                  {snapshots.data.snapshots.map((snapshot) => (
                    <div key={snapshot.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                      <div>
                        <CellTooltip label={snapshot.id} className="font-medium">{shortRowid(snapshot.id)} · {snapshot.filename || 'importacion.sql'}</CellTooltip>
                        <div className="text-xs text-muted-foreground">{new Date(snapshot.created_at).toLocaleString()} · {Math.round(snapshot.size / 1024)} KB</div>
                      </div>
                      <Button variant="outline" size="sm" disabled={busy} onClick={() => void downloadSnapshot(snapshot)}><Download size={14} /> Descargar</Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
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
            <DialogTitle>¿Eliminar la fila {pendingDelete ? shortRowid(pendingDelete._rowid) : ''} de la tabla {table}?</DialogTitle>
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
