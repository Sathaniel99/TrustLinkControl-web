import { describe, expect, it } from 'vitest';
import {
  isAdminConfig,
  isAdminOverview,
  isAuditResponse,
  isDbTableResponse,
  isDbTableList,
  isSnapshotResponse,
  isValidDevicesResponse,
  isValidSessionsResponse,
  isValidUsersResponse,
} from '@/pages/admin/lib/adminResponse';
import { shortRowid } from '@/pages/admin/lib/adminDatabase';
import { ADMIN_ACCESS_REASON_LABELS } from '@/types/admin';

const overview = {
  status: 'ok',
  version: '1.0.0',
  uptime_sec: 10,
  server_time: '2026-01-01T00:00:00.000Z',
  counts: { users: 1, admins: 1, online_devices: 0 },
  realtime: { devices: 0, panels: 0 },
  apk: { available: true, size: 1, modified_at: null, file: 'a.apk', url: '/a.apk' },
  config: { public_url: '', heartbeat_interval: 30, presence_timeout: 120, rate_limit_max: 300 },
};

const config = {
  public_url: 'http://localhost:8080',
  cors_origins: ['http://localhost:5173'],
  heartbeat_interval: 30,
  presence_timeout: 120,
  rate_limit_max: 300,
  rate_limit_window: '1 minute',
  ice_servers: [{ urls: 'stun:stun.l.google.com:19302' }],
  apk: { available: true, size: 1, modified_at: null, file: 'a.apk', url: '/a.apk' },
};

describe('validadores de respuestas admin', () => {
  it('rechaza respuestas 200 mal formadas (Promise serializada como {})', () => {
    expect(isAdminOverview({})).toBe(false);
    expect(isAdminConfig({})).toBe(false);
    expect(isValidUsersResponse({ users: {}, total: 2, limit: 25, offset: 0 })).toBe(false);
    expect(isValidSessionsResponse({ sessions: {}, total: 0, limit: 25, offset: 0 })).toBe(false);
    expect(isValidDevicesResponse({ devices: {}, total: 0, limit: 25, offset: 0 })).toBe(false);
    expect(isAuditResponse({ entries: {} })).toBe(false);
    expect(isDbTableList({ tables: {} })).toBe(false);
    expect(isDbTableResponse({ columns: {}, rows: {} })).toBe(false);
    expect(isSnapshotResponse({ snapshots: {} })).toBe(false);
  });

  it('acepta respuestas válidas', () => {
    expect(isAdminOverview(overview)).toBe(true);
    expect(isAdminConfig(config)).toBe(true);
    expect(isValidUsersResponse({ users: [], total: 0, limit: 25, offset: 0 })).toBe(true);
    expect(isDbTableList({ tables: [{ name: 'users', rows: 2, columns: 5 }] })).toBe(true);
    expect(isDbTableResponse({
      table: 'users',
      columns: [{ name: 'id', type: 'text', notnull: true, pk: true }],
      rows: [{ id: 'abc', _rowid: 'abc' }],
      total: 1,
      limit: 50,
      offset: 0,
    })).toBe(true);
  });

  it('muestra el id como cadena legible', () => {
    expect(shortRowid('01234567-89ab-cdef-0123-456789abcdef')).toBe('01234567…');
    expect(shortRowid('abc')).toBe('abc');
    expect(shortRowid(undefined)).toBe('—');
  });

  it('conserva las etiquetas de motivo de acceso', () => {
    expect(ADMIN_ACCESS_REASON_LABELS.verificacion_menor).toBe('Verificación de menor');
  });
});
