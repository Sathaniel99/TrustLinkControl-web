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

const BOOLEAN_TYPE = /BOOL/i;
const INTEGER_TYPE = /INT|NUM/i;
const BOOLEAN_NAME = /^(is|has|can|allow|enabled|online|charging|active|revoked)(_|$)/i;
const NUMERIC_TYPE = /INT|REAL|NUM|DEC|FLOA|DOUB/i;
const LONG_TEXT_NAME = /^(description|notes?|message|text|sql|payload|metadata|body|content|comment)$/i;
const DATE_TYPE = /DATE|TIME/i;
const DATE_NAME = /(^|_)(at|date|time)$/i;

/** Columnas 0/1 que se editan mejor con un switch que con un input. */
export function isBooleanColumn(column: DbColumn): boolean {
  const type = column.type || '';
  if (BOOLEAN_TYPE.test(type)) return true;
  return INTEGER_TYPE.test(type) && BOOLEAN_NAME.test(column.name);
}

/** Columnas numéricas que no son booleanas. */
export function isNumericColumn(column: DbColumn): boolean {
  return NUMERIC_TYPE.test(column.type || '') && !isBooleanColumn(column);
}

/** Texto libre que merece un textarea en lugar de una sola línea. */
export function isLongTextColumn(column: DbColumn): boolean {
  return /TEXT|CHAR|CLOB/i.test(column.type || '') && LONG_TEXT_NAME.test(column.name);
}

/** Columnas de fecha/hora guardadas como texto ISO (created_at, last_seen_at…). */
export function isDateColumn(column: DbColumn): boolean {
  if (isBooleanColumn(column) || isNumericColumn(column)) return false;
  const type = column.type || '';
  if (DATE_TYPE.test(type)) return true;
  return /TEXT|CHAR|CLOB/i.test(type) && DATE_NAME.test(column.name);
}

/** La columna de rol tiene un conjunto cerrado de valores. */
export function isRoleColumn(column: DbColumn): boolean {
  return /^role$/i.test(column.name) && !isBooleanColumn(column) && !isNumericColumn(column);
}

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
