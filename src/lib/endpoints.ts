/**
 * Catálogo único de rutas HTTP, WebSocket y comandos de la APK.
 *
 * Los componentes y servicios deben importar de aquí en lugar de escribir
 * literales. Las funciones con parámetros construyen la ruta codificando los
 * valores dinámicos.
 */

export const API_ENDPOINTS = {
  auth: {
    login: '/api/auth/login',
    register: '/api/auth/register',
    refresh: '/api/auth/refresh',
    password: '/api/auth/password',
    profile: '/api/auth/profile',
    me: '/api/auth/me',
    logout: '/api/auth/logout',
  },
  devices: {
    list: '/api/devices',
    detail: (id: string, accessSessionId?: string) => {
      const base = `/api/devices/${encodeURIComponent(id)}`;
      if (!accessSessionId) return base;
      const query = new URLSearchParams({ access_session_id: accessSessionId });
      return `${base}?${query}`;
    },
    events: (id: string, limit = 50, accessSessionId?: string) => {
      const query = new URLSearchParams({ limit: String(limit) });
      if (accessSessionId) query.set('access_session_id', accessSessionId);
      return `/api/devices/${encodeURIComponent(id)}/events?${query}`;
    },
    revoke: (id: string) => `/api/devices/${encodeURIComponent(id)}/revoke`,
    range: (id: string) => `/api/devices/${encodeURIComponent(id)}/files/range`,
    minor: (id: string) => `/api/devices/${encodeURIComponent(id)}/minor`,
  },
  remote: {
    start: '/api/remote/session/start',
    end: (sessionId: string) => `/api/remote/session/${encodeURIComponent(sessionId)}/end`,
    list: (limit = 20) => `/api/remote/sessions?limit=${limit}`,
  },
  webrtc: {
    ice: '/api/webrtc/ice',
  },
  download: {
    apk: '/api/download/apk',
    apkAdmin: '/api/download/apk-admin',
  },
  landing: {
    comments: '/api/landing/comments',
  },
  /** Enlaces públicos usados desde el menú de usuario, fuera de la API REST. */
  publicLinks: {
    openKids: '/openkids',
    openApkScheme: 'trustlink://open',
  },
  admin: {
    overview: '/api/admin/overview',
    users: '/api/admin/users',
    createUser: '/api/admin/users',
    user: (id: string) => `/api/admin/users/${encodeURIComponent(id)}`,
    devices: '/api/admin/devices',
    device: (id: string) => `/api/admin/devices/${encodeURIComponent(id)}`,
    revokeDevice: (id: string) => `/api/admin/devices/${encodeURIComponent(id)}/revoke`,
    deviceAccess: (id: string) => `/api/admin/devices/${encodeURIComponent(id)}/access`,
    deviceAccessEnabled: (id: string) =>
      `/api/admin/devices/${encodeURIComponent(id)}/access-enabled`,
    deviceAccessEnd: (id: string, sessionId: string) =>
      `/api/admin/devices/${encodeURIComponent(id)}/access/${encodeURIComponent(sessionId)}/end`,
    activeAccesses: (active = true) => `/api/admin/access?active=${active ? 'true' : 'false'}`,
    sessions: '/api/admin/sessions',
    endSession: (id: string) => `/api/admin/sessions/${encodeURIComponent(id)}/end`,
    audit: (limit = 100) => `/api/admin/audit?limit=${limit}`,
    config: '/api/admin/config',
    apkUpdate: '/api/admin/apk/update',
    landingComments: (params?: { status?: 'nuevo' | 'visto' | 'archivado'; limit?: number; offset?: number }) => {
      const query = new URLSearchParams();
      if (params?.status) query.set('status', params.status);
      if (params?.limit != null) query.set('limit', String(params.limit));
      if (params?.offset != null) query.set('offset', String(params.offset));
      const suffix = query.toString();
      return `/api/admin/landing/comments${suffix ? `?${suffix}` : ''}`;
    },
    landingComment: (id: string) => `/api/admin/landing/comments/${encodeURIComponent(id)}`,
    db: {
      tables: '/api/admin/db/tables',
      table: (name: string) => `/api/admin/db/table/${encodeURIComponent(name)}`,
      row: (name: string, rowid: number | string) =>
        `/api/admin/db/table/${encodeURIComponent(name)}/${encodeURIComponent(String(rowid))}`,
      query: '/api/admin/db/query',
      backup: '/api/admin/db/backup',
      import: '/api/admin/db/import',
      snapshots: '/api/admin/db/snapshots',
      snapshot: (id: string) => `/api/admin/db/snapshots/${encodeURIComponent(id)}`,
    },
  },
} as const;

/** Atajo para la pantalla de base de datos; usa el catálogo único de rutas. */
export const adminDbSnapshotUrl = (id: string) => API_ENDPOINTS.admin.db.snapshot(id);

export const WS_ENDPOINTS = {
  signal: '/ws/signal',
} as const;

/** Nombres que CommandRouter entiende en la APK. */
export const DEVICE_COMMANDS = {
  internalStatus: 'internal.status',
  internalList: 'internal.list',
  internalRead: 'internal.read',
  fileList: 'file.list',
  fileRead: 'file.read',
  internalThumbnail: 'internal.thumbnail',
  fileThumbnail: 'file.thumbnail',
  smsList: 'sms.list',
  smsSend: 'sms.send',
  contactsList: 'contacts.list',
  callsList: 'calls.list',
  cameraPhoto: 'camera.photo',
  cameraStop: 'camera.stop',
  audioRecord: 'audio.record',
  audioStop: 'audio.stop',
  audioScheduleSet: 'audio.schedule.set',
  audioScheduleStatus: 'audio.schedule.status',
  audioScheduleClear: 'audio.schedule.clear',
  audioRecordingsList: 'audio.recordings.list',
  audioRecordingsRead: 'audio.recordings.read',
  audioRecordingsDelete: 'audio.recordings.delete',
  locationStatus: 'location.status',
  locationGet: 'location.get',
  locationEnable: 'location.enable',
  storageStats: 'storage.stats',
  streamStatus: 'stream.status',
  streamStart: 'stream.start',
  streamCandidate: 'stream.candidate',
  streamStop: 'stream.stop',
  subscribe: 'subscribe',
  unsubscribe: 'unsubscribe',
} as const;

export type DeviceCommandName = (typeof DEVICE_COMMANDS)[keyof typeof DEVICE_COMMANDS];

export function getAdminAccessSessionIdFromLocation(locationSearch = typeof window !== 'undefined' ? window.location.search : ''): string | null {
  const value = new URLSearchParams(locationSearch).get('access_session');
  return value && value.trim() ? value : null;
}

/** Construye la URL con soporte Range para vídeos grandes. */
export function fileRangeUrl(
  base: string,
  deviceId: string,
  token: string | null,
  params: { path?: string; uri?: string; name?: string; size?: number; source?: 'recordings' }
): string {
  const query = new URLSearchParams();
  if (params.source) query.set('source', params.source);
  if (params.path) query.set('path', params.path);
  if (params.uri) query.set('uri', params.uri);
  if (params.name) query.set('name', params.name);
  if (params.size) query.set('size', String(params.size));
  if (token) query.set('token', token);
  const accessSessionId = getAdminAccessSessionIdFromLocation();
  if (accessSessionId) query.set('access_session_id', accessSessionId);
  const suffix = query.toString();
  return `${base}${API_ENDPOINTS.devices.range(deviceId)}${suffix ? `?${suffix}` : ''}`;
}
