export type DbTable = { name: string; rows: number; columns: number };
export type DbColumn = { name: string; type: string; notnull: boolean; pk: boolean };
export type DbRow = Record<string, unknown> & { _rowid?: number };
export type TableResponse = {
  table: string;
  columns: DbColumn[];
  rows: DbRow[];
  total: number;
  limit: number;
  offset: number;
};
export type QueryResponse = {
  rows?: DbRow[];
  columns?: string[];
  readOnly?: boolean;
  ok?: boolean;
  changes?: number;
  multiple?: boolean;
  lastInsertRowid?: string;
};
export type Editor = { rowid: number | null; values: Record<string, string> };
export type Message = { kind: 'ok' | 'error'; text: string };

export const LIMIT = 50;

export function cell(value: unknown): string {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export function inputValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

/** "NULL" explícito se envía como null; vacío se deja al valor por defecto. */
export function payloadFrom(values: Record<string, string>, includeEmpty: boolean): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  for (const [key, raw] of Object.entries(values)) {
    if (raw === 'NULL') payload[key] = null;
    else if (raw !== '' || includeEmpty) payload[key] = raw;
  }
  return payload;
}
