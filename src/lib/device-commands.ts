import { deviceSocket } from './ws';

/** Envoltorios de los comandos que la APK procesa en CommandRouter. */

export type StreamQuality = 'low' | 'medium' | 'high' | 'ultra';

/** Presets enviados a la APK; el capturador Camera2 usa width/height/fps. */
export const streamQualityPresets: Record<StreamQuality, { width: number; height: number; fps: number }> = {
  low: { width: 320, height: 240, fps: 10 },
  medium: { width: 640, height: 480, fps: 15 },
  high: { width: 1280, height: 720, fps: 24 },
  ultra: { width: 1920, height: 1080, fps: 30 },
};

export interface FileEntry {
  name: string;
  uri: string;
  path: string;
  size: number;
  mime: string;
  is_directory: boolean;
  modified: number;
  source: 'saf' | 'internal';
}

export interface SmsEntry {
  id: string;
  address: string;
  date: number;
  body: string;
  type: number;
}

export interface ContactEntry {
  id: string;
  name: string;
  number: string;
}

export interface CallEntry {
  id: string;
  number: string;
  date: number;
  duration: number;
  type: number;
}

export interface FileData {
  command: string;
  name: string;
  size: number;
  data: string;
  error?: string;
}

export interface LocationData {
  command: string;
  lat?: number;
  lon?: number;
  provider?: string;
  accuracy?: number;
  time?: number;
  error?: string;
  [key: string]: unknown;
}

export interface LocationStatus {
  command: string;
  gps_enabled: boolean;
  network_enabled: boolean;
  permission: boolean;
  fine_location: boolean;
  accessibility_enabled: boolean;
  device_owner: boolean;
  [key: string]: unknown;
}

export interface StatusData {
  command: string;
  access?: boolean;
  root?: string;
  active?: boolean;
  [key: string]: unknown;
}

function command<T>(deviceId: string, name: string, params: Record<string, unknown> = {}, timeoutMs?: number) {
  return deviceSocket.request<T>(deviceId, name, params, timeoutMs);
}

export const deviceCommands = {
  internalStatus: (deviceId: string) => command<StatusData>(deviceId, 'internal.status'),
  internalList: (deviceId: string, path = '') => command<StatusData & { path: string; files: FileEntry[] }>(deviceId, 'internal.list', { path }),
  internalRead: (deviceId: string, path: string, maxBytes?: number) =>
    command<FileData>(deviceId, 'internal.read', maxBytes ? { path, max_bytes: maxBytes } : { path }, 90000),
  fileList: (deviceId: string) => command<{ command: string; files: FileEntry[] }>(deviceId, 'file.list'),
  fileRead: (deviceId: string, uri: string, maxBytes?: number) =>
    command<FileData>(deviceId, 'file.read', maxBytes ? { uri, max_bytes: maxBytes } : { uri }, 90000),
  internalThumbnail: (deviceId: string, path: string, max: number, quality = 72) =>
    command<FileData>(deviceId, 'internal.thumbnail', { path, max, quality }, 30000),
  fileThumbnail: (deviceId: string, uri: string, max: number, quality = 72) =>
    command<FileData>(deviceId, 'file.thumbnail', { uri, max, quality }, 30000),
  smsList: (deviceId: string) => command<{ command: string; messages: SmsEntry[] }>(deviceId, 'sms.list'),
  smsSend: (deviceId: string, phone: string, body: string) => command<{ command: string; sent?: boolean; phone?: string; error?: string }>(deviceId, 'sms.send', { phone, body }),
  contactsList: (deviceId: string) => command<{ command: string; contacts: ContactEntry[] }>(deviceId, 'contacts.list'),
  callsList: (deviceId: string) => command<{ command: string; calls: CallEntry[] }>(deviceId, 'calls.list'),
  cameraPhoto: (deviceId: string, facing?: 'front' | 'back') =>
    command<FileData>(deviceId, 'camera.photo', facing ? { facing } : {}, 40000),
  cameraStop: (deviceId: string) => deviceSocket.send({ type: 'command', device_id: deviceId, payload: { command: 'camera.stop' } }),
  audioRecord: (deviceId: string, seconds = 2) => command<FileData>(deviceId, 'audio.record', { seconds }, 30000),
  audioStop: (deviceId: string) => deviceSocket.send({ type: 'command', device_id: deviceId, payload: { command: 'audio.stop' } }),
  locationStatus: (deviceId: string) => command<LocationStatus>(deviceId, 'location.status'),
  locationGet: (deviceId: string, timeoutMs = 1000) => command<LocationData>(deviceId, 'location.get', { timeout_ms: timeoutMs }, 20000),
  locationEnable: (deviceId: string) => command<LocationData>(deviceId, 'location.enable'),
  streamStatus: (deviceId: string) => command<StatusData>(deviceId, 'stream.status'),
  streamStart: (deviceId: string, sdp: string, source: 'screen' | 'camera' | 'mic' = 'screen', facing: 'front' | 'back' = 'back', quality: StreamQuality = 'medium') =>
    command<{ command: string; error?: string }>(deviceId, 'stream.start', {
      sdp, source, facing, quality, ...streamQualityPresets[quality],
    }, 30000),
  /** La APK responde con `webrtc answer`, no con un `response` normal. */
  streamStartSend: (deviceId: string, sdp: string, source: 'screen' | 'camera' | 'mic' = 'screen', facing: 'front' | 'back' = 'back', quality: StreamQuality = 'medium', requestId?: string) =>
    deviceSocket.send({
      type: 'command',
      device_id: deviceId,
      request_id: requestId || `stream.start-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      payload: {
        command: 'stream.start',
        sdp,
        source,
        facing,
        quality,
        width: streamQualityPresets[quality].width,
        height: streamQualityPresets[quality].height,
        fps: streamQualityPresets[quality].fps,
      },
    }),
  streamCandidate: (deviceId: string, candidate: RTCIceCandidateInit) =>
    deviceSocket.send({
      type: 'command',
      device_id: deviceId,
      payload: {
        command: 'stream.candidate',
        candidate: candidate.candidate,
        sdpMid: candidate.sdpMid,
        sdpMLineIndex: candidate.sdpMLineIndex,
      },
    }),
  streamStop: (deviceId: string) => deviceSocket.send({ type: 'command', device_id: deviceId, payload: { command: 'stream.stop' } }),
};

/** Convierte el Base64 devuelto por la APK en una Blob con su MIME. */
export function base64ToBlob(data: string, mime = 'application/octet-stream'): Blob {
  const binary = atob(data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

export function base64ToUrl(data: string, mime = 'application/octet-stream'): string {
  return URL.createObjectURL(base64ToBlob(data, mime));
}

const API_BASE = import.meta.env.VITE_API_BASE || '';

/** URL HTTP con soporte Range para reproducir vídeos grandes sin cargarlos en memoria. */
export function rangeUrl(deviceId: string, token: string | null, params: { path?: string; uri?: string; name?: string; size?: number }) {
  const query = new URLSearchParams();
  if (params.path) query.set('path', params.path);
  if (params.uri) query.set('uri', params.uri);
  if (params.name) query.set('name', params.name);
  if (params.size) query.set('size', String(params.size));
  if (token) query.set('token', token);
  return `${API_BASE}/api/devices/${encodeURIComponent(deviceId)}/files/range?${query.toString()}`;
}

export function formatTimestamp(value: number) {
  if (!value) return '-';
  return new Date(value).toLocaleString();
}

export function formatBytes(value: number) {
  if (!value) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(value) / Math.log(1024)), units.length - 1);
  return `${(value / 1024 ** index).toFixed(index ? 1 : 0)} ${units[index]}`;
}

export function guessMime(name: string, fallback: string) {
  const extension = name.split('.').pop()?.toLowerCase();
  const map: Record<string, string> = {
    jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif',
    webp: 'image/webp', bmp: 'image/bmp', heic: 'image/heic', svg: 'image/svg+xml',
    mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', mkv: 'video/x-matroska',
    webm: 'video/webm', avi: 'video/x-msvideo', '3gp': 'video/3gpp',
    m4a: 'audio/mp4', mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg',
    flac: 'audio/flac', aac: 'audio/aac', pdf: 'application/pdf',
    txt: 'text/plain', json: 'application/json',
  };
  const fromName = extension ? map[extension] : undefined;
  if (fromName) return fromName;
  if (fallback && fallback !== 'vnd.android.document/directory') return fallback;
  return 'application/octet-stream';
}
