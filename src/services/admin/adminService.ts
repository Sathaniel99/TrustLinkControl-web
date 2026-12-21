import api from '@/services/http/client';
import { API_ENDPOINTS, adminDbSnapshotUrl } from '@/lib/endpoints';
import { BACKUP_TIMEOUT_MS } from '@/config/constants';
import type {
  AdminAccessEndResponse,
  AdminAccessReason,
  AdminAccessSession,
  AdminAccessStartResponse,
  AdminAuditEntry,
  AdminConfig,
  AdminDevice,
  AdminOverview,
  AdminSession,
  AdminUser,
} from '@/types/admin';
import type {
  ConfigResponse,
  DbColumn,
  DbRow,
  DevicesResponse,
  ImportResult,
  OverviewResponse,
  QueryResponse,
  SessionsResponse,
  SnapshotsResponse,
  TableResponse,
  UserPatch,
  UsersResponse,
} from '@/types/api/admin';

export async function fetchOverview(): Promise<OverviewResponse> {
  const { data } = await api.get<OverviewResponse>(API_ENDPOINTS.admin.overview);
  return data;
}

export async function fetchUsers(query: string): Promise<UsersResponse> {
  const { data } = await api.get<UsersResponse>(`${API_ENDPOINTS.admin.users}${query}`);
  return data;
}

export async function patchUser(id: string, patch: UserPatch): Promise<AdminUser> {
  const { data } = await api.patch<{ user: AdminUser }>(API_ENDPOINTS.admin.user(id), patch);
  return data.user;
}

export async function fetchDevices(query: string): Promise<DevicesResponse> {
  const { data } = await api.get<DevicesResponse>(`${API_ENDPOINTS.admin.devices}${query}`);
  return data;
}

export async function revokeDevice(id: string): Promise<void> {
  await api.post(API_ENDPOINTS.admin.revokeDevice(id));
}

export async function deleteDevice(id: string): Promise<void> {
  await api.delete(API_ENDPOINTS.admin.device(id));
}

export async function startAdminDeviceAccess(
  deviceId: string,
  payload: { reason: AdminAccessReason; note?: string }
): Promise<AdminAccessStartResponse> {
  const { data } = await api.post<AdminAccessStartResponse>(API_ENDPOINTS.admin.deviceAccess(deviceId), payload);
  return data;
}

/** Habilita o deshabilita el acceso auditado del admin al dispositivo. */
export async function setAdminDeviceAccessEnabled(
  deviceId: string,
  isMinor: boolean,
  note?: string
): Promise<{ ok: boolean; is_minor: boolean }> {
  const { data } = await api.patch<{ ok: boolean; is_minor: boolean }>(
    API_ENDPOINTS.admin.deviceAccessEnabled(deviceId),
    { is_minor: isMinor, note }
  );
  return data;
}

export async function endAdminDeviceAccess(deviceId: string, sessionId: string): Promise<AdminAccessEndResponse> {  const { data } = await api.post<AdminAccessEndResponse>(API_ENDPOINTS.admin.deviceAccessEnd(deviceId, sessionId));
  return data;
}

export async function fetchDeviceAccessSessions(deviceId: string): Promise<AdminAccessSession[]> {
  const { data } = await api.get<{ sessions: AdminAccessSession[] }>(API_ENDPOINTS.admin.deviceAccess(deviceId));
  return data.sessions ?? [];
}

export async function fetchActiveAdminAccesses(): Promise<AdminAccessSession[]> {
  const { data } = await api.get<{ sessions: AdminAccessSession[] }>(API_ENDPOINTS.admin.activeAccesses(true));
  return data.sessions ?? [];
}

export async function setDeviceMinor(deviceId: string, isMinor: boolean): Promise<AdminDevice | Record<string, unknown>> {
  const { data } = await api.patch<{ device: AdminDevice | Record<string, unknown> }>(API_ENDPOINTS.devices.minor(deviceId), {
    is_minor: isMinor,
  });
  return data.device;
}

export async function fetchSessions(query: string): Promise<SessionsResponse> {
  const { data } = await api.get<SessionsResponse>(`${API_ENDPOINTS.admin.sessions}${query}`);
  return data;
}

export async function endSession(id: string): Promise<number> {
  const { data } = await api.post<{ duration_sec: number }>(API_ENDPOINTS.admin.endSession(id));
  return data.duration_sec;
}

export async function fetchAudit(limit = 100): Promise<AdminAuditEntry[]> {
  const { data } = await api.get<{ entries: AdminAuditEntry[] }>(API_ENDPOINTS.admin.audit(limit));
  return data.entries ?? [];
}

export async function fetchConfig(): Promise<AdminConfig & ConfigResponse> {
  const { data } = await api.get<AdminConfig & ConfigResponse>(API_ENDPOINTS.admin.config);
  return data;
}

export async function fetchTables(): Promise<Array<{ name: string; rows: number; columns: number }>> {
  const { data } = await api.get<{ tables: Array<{ name: string; rows: number; columns: number }> }>(
    API_ENDPOINTS.admin.db.tables
  );
  return data.tables ?? [];
}

export async function fetchTable(name: string, query: string): Promise<TableResponse> {
  const { data } = await api.get<TableResponse>(`${API_ENDPOINTS.admin.db.table(name)}${query}`);
  return data;
}

export async function insertRow(name: string, payload: Record<string, unknown>): Promise<void> {
  await api.post(API_ENDPOINTS.admin.db.table(name), payload);
}

export async function updateRow(
  name: string,
  rowid: number | string,
  payload: Record<string, unknown>
): Promise<void> {
  await api.patch(API_ENDPOINTS.admin.db.row(name, rowid), payload);
}

export async function deleteRow(name: string, rowid: number | string): Promise<void> {
  await api.delete(API_ENDPOINTS.admin.db.row(name, rowid));
}

export async function runQuery(sql: string, confirm: boolean): Promise<QueryResponse> {
  const { data } = await api.post<QueryResponse>(API_ENDPOINTS.admin.db.query, {
    sql,
    confirm,
  });
  return data;
}

export async function downloadBackup(): Promise<Blob> {
  const { data } = await api.get<Blob>(API_ENDPOINTS.admin.db.backup, {
    responseType: 'blob',
    timeout: BACKUP_TIMEOUT_MS,
  });
  return data;
}

export async function importDatabase(
  sql: string,
  confirm: boolean,
  filename?: string
): Promise<ImportResult> {
  const { data } = await api.post<ImportResult>(
    API_ENDPOINTS.admin.db.import,
    { sql, confirm, filename },
    { timeout: BACKUP_TIMEOUT_MS }
  );
  return data;
}

export async function fetchSnapshots(): Promise<SnapshotsResponse> {
  const { data } = await api.get<SnapshotsResponse>(API_ENDPOINTS.admin.db.snapshots);
  return data;
}

export async function downloadSnapshot(id: string): Promise<Blob> {
  const { data } = await api.get<Blob>(adminDbSnapshotUrl(id), {
    responseType: 'blob',
    timeout: BACKUP_TIMEOUT_MS,
  });
  return data;
}

export type { AdminDevice, AdminOverview, AdminSession, DbColumn, DbRow };
