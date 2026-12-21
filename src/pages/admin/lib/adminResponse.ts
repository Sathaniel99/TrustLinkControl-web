/** Validadores de forma para respuestas del panel de administración. */
import type { AdminAuditEntry, AdminConfig, AdminDevice, AdminOverview, AdminSession, AdminUser } from '@/types/admin';
import type { DbColumn, DbRow, DbTable } from '@/types/api/admin';
import type { Snapshot } from '@/pages/admin/lib/adminDatabase';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isArrayOf<T>(value: unknown, check: (item: unknown) => item is T): value is T[] {
  return Array.isArray(value) && value.every((item) => check(item));
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/** `pg` devuelve BIGSERIAL/COUNT como cadena y los INTEGER de flags como 0/1. */
function isNumberLike(value: unknown): value is number | string {
  return isNumber(value) || (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value)));
}

function isBooleanLike(value: unknown): value is boolean | number | string {
  return value === true || value === false || value === 0 || value === 1 || value === '0' || value === '1';
}

function toBoolean(value: unknown): boolean {
  return value === true || value === 1 || value === '1';
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

export function isAdminUser(value: unknown): value is AdminUser {
  if (!isRecord(value)) return false;
  return typeof value.id === 'string'
    && typeof value.email === 'string'
    && typeof value.parent_id === 'string'
    && isNullableString(value.display_name)
    && (value.role === 'usuario' || value.role === 'admin')
    && isBooleanLike(value.is_pro)
    && isBooleanLike(value.is_active)
    && typeof value.created_at === 'string'
    && isNullableString(value.last_login_at);
}

export function isAdminDevice(value: unknown): value is AdminDevice {
  if (!isRecord(value)) return false;
  return typeof value.id === 'string'
    && typeof value.device_id === 'string'
    && typeof value.status === 'string'
    && typeof value.linked_at === 'string'
    && typeof value.user_parent_id === 'string'
    && typeof value.user_email === 'string'
    && typeof value.is_minor === 'boolean';
}

export function isAdminSession(value: unknown): value is AdminSession {
  if (!isRecord(value)) return false;
  return typeof value.id === 'string'
    && typeof value.device_id === 'string'
    && typeof value.hardware_id === 'string'
    && typeof value.user_email === 'string'
    && typeof value.started_at === 'string';
}

export function isAdminAuditEntry(value: unknown): value is AdminAuditEntry {
  if (!isRecord(value)) return false;
  return isNumberLike(value.id)
    && typeof value.admin_id === 'string'
    && typeof value.admin_email === 'string'
    && typeof value.action === 'string'
    && typeof value.target_type === 'string'
    && typeof value.target_id === 'string'
    && typeof value.created_at === 'string';
}

export function paginatedList<T>(
  key: string,
  check: (item: unknown) => item is T
): (value: unknown) => value is Record<string, unknown> & { total: number; limit: number; offset: number } {
  return (value): value is Record<string, unknown> & { total: number; limit: number; offset: number } =>
    isRecord(value)
    && isArrayOf(value[key], check)
    && isNumber(value.total)
    && isNumber(value.limit)
    && isNumber(value.offset);
}

export const isValidUsersResponse = (value: unknown): value is { users: AdminUser[]; total: number; limit: number; offset: number } => {
  if (!isRecord(value) || !isArrayOf(value.users, isAdminUser)) return false;
  return isNumber(value.total) && isNumber(value.limit) && isNumber(value.offset);
};

export const isValidDevicesResponse = (value: unknown): value is { devices: AdminDevice[]; total: number; limit: number; offset: number } => {
  if (!isRecord(value) || !isArrayOf(value.devices, isAdminDevice)) return false;
  return isNumber(value.total) && isNumber(value.limit) && isNumber(value.offset);
};

export const isValidSessionsResponse = (value: unknown): value is { sessions: AdminSession[]; total: number; limit: number; offset: number } => {
  if (!isRecord(value) || !isArrayOf(value.sessions, isAdminSession)) return false;
  return isNumber(value.total) && isNumber(value.limit) && isNumber(value.offset);
};

export const isAuditResponse = (value: unknown): value is { entries: AdminAuditEntry[] } =>
  isRecord(value) && isArrayOf(value.entries, isAdminAuditEntry);

type UsersPayload = { users: AdminUser[]; total: number; limit: number; offset: number };

/** Convierte los flags numéricos de PostgreSQL a los booleanos que espera la UI. */
export function normalizeAdminUser(user: AdminUser): AdminUser {
  return { ...user, is_pro: toBoolean(user.is_pro), is_active: toBoolean(user.is_active) };
}

export function normalizeUsersResponse(value: UsersPayload): UsersPayload {
  return { ...value, users: value.users.map(normalizeAdminUser) };
}

export const isDbTableList = (value: unknown): value is { tables: DbTable[] } => {
  if (!isRecord(value) || !Array.isArray(value.tables)) return false;
  return value.tables.every((table) => isRecord(table)
    && typeof table.name === 'string'
    && isNumber(table.rows)
    && isNumber(table.columns));
};

function isDbColumn(value: unknown): value is DbColumn {
  return isRecord(value)
    && typeof value.name === 'string'
    && typeof value.type === 'string'
    && typeof value.notnull === 'boolean'
    && typeof value.pk === 'boolean';
}

function isDbRow(value: unknown): value is DbRow {
  return isRecord(value) && (value._rowid === undefined || typeof value._rowid === 'string');
}

export const isDbTableResponse = (value: unknown): value is {
  table: string;
  columns: DbColumn[];
  rows: DbRow[];
  total: number;
  limit: number;
  offset: number;
} => {
  if (!isRecord(value) || typeof value.table !== 'string') return false;
  return isArrayOf(value.columns, isDbColumn)
    && isArrayOf(value.rows, isDbRow)
    && isNumber(value.total)
    && isNumber(value.limit)
    && isNumber(value.offset);
};

export const isSnapshotResponse = (value: unknown): value is { snapshots: Snapshot[] } => {
  if (!isRecord(value) || !Array.isArray(value.snapshots)) return false;
  return value.snapshots.every((snapshot) => isRecord(snapshot)
    && typeof snapshot.id === 'string'
    && typeof snapshot.created_at === 'string'
    && typeof snapshot.admin_id === 'string'
    && isNumber(snapshot.size)
    && isNullableString(snapshot.filename));
};

export function isAdminConfig(value: unknown): value is AdminConfig {
  if (!isRecord(value) || typeof value.public_url !== 'string' || !Array.isArray(value.cors_origins)) return false;
  return isNumber(value.heartbeat_interval)
    && isNumber(value.presence_timeout)
    && isNumber(value.rate_limit_max)
    && typeof value.rate_limit_window === 'string'
    && isRecord(value.apk)
    && Array.isArray(value.ice_servers);
}

export function isAdminOverview(value: unknown): value is AdminOverview {
  if (!isRecord(value) || typeof value.status !== 'string' || !isRecord(value.counts)) return false;
  return Object.values(value.counts).every(isNumberLike);
}
