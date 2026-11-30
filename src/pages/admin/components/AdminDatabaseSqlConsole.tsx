import type { Dispatch, SetStateAction } from 'react';
import { Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { AdminPanel, EmptyAdmin } from '@/pages/admin/components/AdminUI';
import { cell, type QueryResponse } from '@/pages/admin/lib/adminDatabase';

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
                <Table className="w-full min-w-[600px] text-left text-sm">
                  <TableHeader className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                    <TableRow>{(queryResult.columns || []).map((column) => <TableHead key={column} className="py-2 pr-3">{column}</TableHead>)}</TableRow>
                  </TableHeader>
                  <TableBody>
                    {queryResult.rows.map((row, index) => (
                      <TableRow key={index} className="border-b border-border/70 last:border-b-0">
                        {(queryResult.columns || []).map((column) => <TableCell key={column} className="max-w-[300px] truncate py-2 pr-3 font-mono text-xs" title={cell(row[column])}>{cell(row[column])}</TableCell>)}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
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
