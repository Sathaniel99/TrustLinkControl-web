import type {
  AdminAuditEntry,
  AdminConfig,
  AdminDevice,
  AdminOverview,
  AdminSession,
  AdminUser,
} from '@/types/admin';
import type { Paginated } from '@/types/api/common';

export type UsersResponse = Paginated<unknown> & { users: AdminUser[] };
export type DevicesResponse = Paginated<unknown> & { devices: AdminDevice[] };
export type SessionsResponse = Paginated<unknown> & { sessions: AdminSession[] };
export type AuditResponse = { entries: AdminAuditEntry[] };
export type OverviewResponse = AdminOverview;
export type ConfigResponse = AdminConfig;

export type UserPatch = Partial<Pick<AdminUser, 'role' | 'is_pro' | 'is_active'>>;

export type DbTable = { name: string; rows: number; columns: number };
export type DbColumn = { name: string; type: string; notnull: boolean; pk: boolean };
export type DbRow = Record<string, unknown> & { _rowid?: string };

export type TableResponse = Paginated<unknown> & {
  table: string;
  columns: DbColumn[];
  rows: DbRow[];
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

export type DbEditor = { rowid: string | null; values: Record<string, string> };
export type DbMessage = { kind: 'ok' | 'error'; text: string };

/** Snapshot previo creado por el servidor antes de una importación SQL. */
export type Snapshot = {
  id: string;
  created_at: string;
  admin_id: string;
  filename: string | null;
  size: number;
};

export type SnapshotsResponse = { snapshots: Snapshot[] };
export type ImportResult = {
  ok: boolean;
  snapshot_id: string;
  filename: string;
  tables: number;
  rows: number;
};

export type LandingCommentStatus = 'nuevo' | 'visto' | 'archivado';

export type LandingComment = {
  id: string;
  name: string;
  email: string;
  message: string;
  created_at: string;
  status: LandingCommentStatus;
  visto_at: string | null;
};

export type LandingCommentsResponse = {
  comments: LandingComment[];
  total: number;
  limit: number;
  offset: number;
  counts: { nuevo: number; visto: number; archivado: number };
};
