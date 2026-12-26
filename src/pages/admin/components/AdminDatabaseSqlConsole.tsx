import { Label } from '@/components/ui/label';
import type { Dispatch, SetStateAction } from 'react';
import { Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { AdminDataTable } from '@/pages/admin/components/AdminDataTable';
import { createAdminColumnHelper, type AdminColumnDef } from '@/pages/admin/components/AdminTableConfig';
import { AdminPanel, CellTooltip, EmptyAdmin } from '@/pages/admin/components/AdminUI';
import { cell, type DbRow, type QueryResponse } from '@/pages/admin/lib/adminDatabase';

const columnHelper = createAdminColumnHelper<DbRow>();

export function AdminDatabaseSqlConsole({
  sql,
  setSql,
  confirmSql,
  setConfirmSql,
  busy,
  queryResult,
  onRun,
}: {
  sql: string;
  setSql: Dispatch<SetStateAction<string>>;
  confirmSql: boolean;
  setConfirmSql: Dispatch<SetStateAction<boolean>>;
  busy: boolean;
  queryResult: QueryResponse | null;
  onRun: () => void;
}) {
  const columns: AdminColumnDef<DbRow>[] = (queryResult?.columns || []).map((columnName) =>
    columnHelper.accessor((row) => cell(row[columnName]), {
      id: columnName,
      header: columnName,
      meta: { label: columnName },
      cell: ({ getValue }) => (
        <CellTooltip label={getValue()} className="max-w-[300px] font-mono text-xs">
          {getValue()}
        </CellTooltip>
      ),
    })
  );

  return (
    <AdminPanel title="Consola SQL" description="SELECT/EXPLAIN son de solo lectura; cualquier mutación requiere confirmación y se audita.">
      <Textarea
        value={sql}
        onChange={(event) => setSql(event.target.value)}
        rows={6}
        spellCheck={false}
        className="w-full resize-y font-mono text-sm"
        placeholder="SELECT * FROM users LIMIT 20;"
      />
      <div className="flex flex-wrap items-center gap-4 pt-3">
        <Button size="sm" disabled={busy || !sql.trim()} onClick={onRun}><Play size={15} /> Ejecutar</Button>
        <Label className="flex items-center gap-2 text-sm font-normal text-muted-foreground">
          <Checkbox checked={confirmSql} onCheckedChange={setConfirmSql} />
          Confirmo que esta sentencia puede modificar datos
        </Label>
      </div>
      {queryResult && (
        <div className="overflow-x-auto pt-4">
          {queryResult.rows ? (
            <>
              <div className="pb-2 text-xs text-muted-foreground">{queryResult.readOnly ? 'Solo lectura' : 'Resultado'} · {queryResult.rows.length} fila(s)</div>
              {queryResult.rows.length ? (
                <AdminDataTable
                  columns={columns}
                  data={queryResult.rows as DbRow[]}
                  getRowId={(row, index) => String(row._rowid ?? index)}
                  filterColumn={columns[0]?.id}
                  filterPlaceholder="Filtrar resultados…"
                  minWidth="min-w-[600px]"
                />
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
  );
}
