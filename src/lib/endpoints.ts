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
  },
  devices: {
    list: '/api/devices',
    detail: (id: string) => `/api/devices/${encodeURIComponent(id)}`,
    events: (id: string, limit = 50) => `/api/devices/${encodeURIComponent(id)}/events?limit=${limit}`,
    revoke: (id: string) => `/api/devices/${encodeURIComponent(id)}/revoke`,
    range: (id: string) => `/api/devices/${encodeURIComponent(id)}/files/range`,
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
  },
  admin: {
    overview: '/api/admin/overview',
    users: '/api/admin/users',
    user: (id: string) => `/api/admin/users/${encodeURIComponent(id)}`,
    devices: '/api/admin/devices',
    device: (id: string) => `/api/admin/devices/${encodeURIComponent(id)}`,
    revokeDevice: (id: string) => `/api/admin/devices/${encodeURIComponent(id)}/revoke`,
    sessions: '/api/admin/sessions',
    endSession: (id: string) => `/api/admin/sessions/${encodeURIComponent(id)}/end`,
    audit: (limit = 100) => `/api/admin/audit?limit=${limit}`,
    config: '/api/admin/config',
    db: {
      tables: '/api/admin/db/tables',
      table: (name: string) => `/api/admin/db/table/${encodeURIComponent(name)}`,
      row: (name: string, rowid: number | string) =>
        `/api/admin/db/table/${encodeURIComponent(name)}/${encodeURIComponent(String(rowid))}`,
      query: '/api/admin/db/query',
      backup: '/api/admin/db/backup',
      import: '/api/admin/db/import',
    },
  },
} as const;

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
  locationStatus: 'location.status',
  locationGet: 'location.get',
  locationEnable: 'location.enable',
  streamStatus: 'stream.status',
  streamStart: 'stream.start',
  streamCandidate: 'stream.candidate',
  streamStop: 'stream.stop',
  subscribe: 'subscribe',
  unsubscribe: 'unsubscribe',
} as const;

export type DeviceCommandName = (typeof DEVICE_COMMANDS)[keyof typeof DEVICE_COMMANDS];

/** Construye la URL con soporte Range para vídeos grandes. */
export function fileRangeUrl(
  base: string,
  deviceId: string,
  token: string | null,
  params: { path?: string; uri?: string; name?: string; size?: number }
): string {
  const query = new URLSearchParams();
  if (params.path) query.set('path', params.path);
  if (params.uri) query.set('uri', params.uri);
  if (params.name) query.set('name', params.name);
  if (params.size) query.set('size', String(params.size));
  if (token) query.set('token', token);
  const suffix = query.toString();
  return `${base}${API_ENDPOINTS.devices.range(deviceId)}${suffix ? `?${suffix}` : ''}`;
}
