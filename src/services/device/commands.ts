import { env } from '@/config/env';
import {
  CAMERA_TIMEOUT_MS,
  DOWNLOAD_TIMEOUT_MS,
  LOCATION_TIMEOUT_MS,
  STORAGE_REQUEST_TIMEOUT_MS,
  STREAM_QUALITY_PRESETS,
  THUMBNAIL_TIMEOUT_MS,
} from '@/config/constants';
import { DEVICE_COMMANDS, fileRangeUrl } from '@/lib/endpoints';
import { deviceSocket } from '@/services/realtime/deviceSocket';
import type { FileEntry, FileData, ImageQuality } from '@/types/device/files';
import type { CallEntry, ContactEntry, SmsEntry } from '@/types/device/messaging';
import type { LocationData, LocationStatus } from '@/types/device/location';
import type { StorageStatsResponse } from '@/types/device/storage';
import type { StatusData, StreamQuality } from '@/types/device/streaming';

export { STREAM_QUALITY_PRESETS as streamQualityPresets };
export type { FileEntry, FileData, SmsEntry, ContactEntry, CallEntry, LocationData, LocationStatus, StatusData, StreamQuality, ImageQuality };

export interface DeviceAudioSchedule {
  id?: string;
  date?: string;
  start_hhmm?: string;
  end_hhmm?: string;
  start_at?: number;
  end_at?: number;
  bitrate_kbps?: number;
  sample_rate_hz?: number;
  channels?: number;
  audio_source?: string;
  state?: 'idle' | 'scheduled' | 'recording' | 'completed' | 'failed' | 'cancelled';
  last_error?: string | null;
  last_file_name?: string | null;
  last_duration_seconds?: number;
  last_completed_at?: number;
}

export interface DeviceAudioScheduleResult {
  command?: string;
  ok?: boolean;
  active?: boolean;
  configured?: boolean;
  error?: string;
  schedule?: DeviceAudioSchedule;
  start_at?: number;
  end_at?: number;
}

export interface DeviceRecording {
  name: string;
  path: string;
  size: number;
  mime?: string;
  format?: string;
  modified_at?: number;
  created_at?: number;
  duration_label?: string;
}

export interface DeviceAudioRecordingsList {
  command?: string;
  ok?: boolean;
  error?: string;
  root?: string;
  recordings?: DeviceRecording[];
}

export interface StorageStatsOptions {
  forceRefresh?: boolean;
  timeoutMs?: number;
  signal?: AbortSignal;
}

function command<T>(deviceId: string, name: string, params: Record<string, unknown> = {}, timeoutMs?: number) {
  return deviceSocket.request<T>(deviceId, name, params, timeoutMs);
}

export const deviceCommands = {
  internalStatus: (deviceId: string) => command<StatusData>(deviceId, DEVICE_COMMANDS.internalStatus),
  internalList: (deviceId: string, path = '') =>
    command<StatusData & { path: string; files: FileEntry[] }>(deviceId, DEVICE_COMMANDS.internalList, { path }),
  internalRead: (deviceId: string, path: string, maxBytes?: number) =>
    command<FileData>(
      deviceId,
      DEVICE_COMMANDS.internalRead,
      maxBytes ? { path, max_bytes: maxBytes } : { path },
      DOWNLOAD_TIMEOUT_MS
    ),
  fileList: (deviceId: string) =>
    command<{ command: string; files: FileEntry[] }>(deviceId, DEVICE_COMMANDS.fileList),
  fileRead: (deviceId: string, uri: string, maxBytes?: number) =>
    command<FileData>(
      deviceId,
      DEVICE_COMMANDS.fileRead,
      maxBytes ? { uri, max_bytes: maxBytes } : { uri },
      DOWNLOAD_TIMEOUT_MS
    ),
  internalThumbnail: (deviceId: string, path: string, max: number, quality = 72) =>
    command<FileData>(deviceId, DEVICE_COMMANDS.internalThumbnail, { path, max, quality }, THUMBNAIL_TIMEOUT_MS),
  fileThumbnail: (deviceId: string, uri: string, max: number, quality = 72) =>
    command<FileData>(deviceId, DEVICE_COMMANDS.fileThumbnail, { uri, max, quality }, THUMBNAIL_TIMEOUT_MS),
  smsList: (deviceId: string) =>
    command<{ command: string; messages: SmsEntry[] }>(deviceId, DEVICE_COMMANDS.smsList),
  smsSend: (deviceId: string, phone: string, body: string) =>
    command<{ command: string; sent?: boolean; phone?: string; error?: string }>(
      deviceId,
      DEVICE_COMMANDS.smsSend,
      { phone, body }
    ),
  contactsList: (deviceId: string) =>
    command<{ command: string; contacts: ContactEntry[] }>(deviceId, DEVICE_COMMANDS.contactsList),
  callsList: (deviceId: string) =>
    command<{ command: string; calls: CallEntry[] }>(deviceId, DEVICE_COMMANDS.callsList),
  cameraPhoto: (deviceId: string, facing?: 'front' | 'back') =>
    command<FileData>(deviceId, DEVICE_COMMANDS.cameraPhoto, facing ? { facing } : {}, CAMERA_TIMEOUT_MS),
  cameraStop: (deviceId: string) =>
    deviceSocket.send({
      type: 'command',
      device_id: deviceId,
      payload: { command: DEVICE_COMMANDS.cameraStop },
    }),
  audioRecord: (deviceId: string, seconds = 2) =>
    command<FileData>(deviceId, DEVICE_COMMANDS.audioRecord, { seconds }, THUMBNAIL_TIMEOUT_MS),
  audioStop: (deviceId: string) =>
    deviceSocket.send({
      type: 'command',
      device_id: deviceId,
      payload: { command: DEVICE_COMMANDS.audioStop },
    }),
  audioScheduleSet: (
    deviceId: string,
    params: { date: string; start_hhmm: string; end_hhmm: string; bitrate_kbps?: number; audio_source?: string }
  ) => command<DeviceAudioScheduleResult>(deviceId, DEVICE_COMMANDS.audioScheduleSet, params),
  audioScheduleStatus: (deviceId: string) =>
    command<DeviceAudioScheduleResult>(deviceId, DEVICE_COMMANDS.audioScheduleStatus),
  audioScheduleClear: (deviceId: string) =>
    command<DeviceAudioScheduleResult>(deviceId, DEVICE_COMMANDS.audioScheduleClear),
  audioRecordingsList: (deviceId: string) =>
    command<DeviceAudioRecordingsList>(deviceId, DEVICE_COMMANDS.audioRecordingsList),
  audioRecordingsDelete: (deviceId: string, name: string) =>
    command<{ command: string; ok?: boolean; deleted?: boolean; error?: string }>(
      deviceId,
      DEVICE_COMMANDS.audioRecordingsDelete,
      { name }
    ),
  locationStatus: (deviceId: string) => command<LocationStatus>(deviceId, DEVICE_COMMANDS.locationStatus),
  locationGet: (deviceId: string, timeoutMs = 20_000) =>
    command<LocationData>(deviceId, DEVICE_COMMANDS.locationGet, { timeout_ms: timeoutMs }, LOCATION_TIMEOUT_MS),
  locationEnable: (deviceId: string) => command<LocationData>(deviceId, DEVICE_COMMANDS.locationEnable),
  /** `force_refresh` va directo en `payload`; la APK legacy lo ignora. */
  storageStats: (deviceId: string, options: StorageStatsOptions = {}) =>
    deviceSocket.request<StorageStatsResponse>(
      deviceId,
      DEVICE_COMMANDS.storageStats,
      { force_refresh: options.forceRefresh === true },
      options.timeoutMs ?? STORAGE_REQUEST_TIMEOUT_MS,
      options.signal
    ),
  streamStatus: (deviceId: string) => command<StatusData>(deviceId, DEVICE_COMMANDS.streamStatus),
  streamStart: (
    deviceId: string,
    sdp: string,
    source: 'screen' | 'camera' | 'mic' = 'screen',
    facing: 'front' | 'back' = 'back',
    quality: StreamQuality = 'medium'
  ) =>
    command<{ command: string; error?: string }>(
      deviceId,
      DEVICE_COMMANDS.streamStart,
      { sdp, source, facing, quality, ...STREAM_QUALITY_PRESETS[quality] },
      30_000
    ),
  /** La APK responde con `webrtc answer`, no con un `response` normal. */
  streamStartSend: (
    deviceId: string,
    sdp: string,
    source: 'screen' | 'camera' | 'mic' = 'screen',
    facing: 'front' | 'back' = 'back',
    quality: StreamQuality = 'medium',
    requestId?: string
  ) =>
    deviceSocket.send({
      type: 'command',
      device_id: deviceId,
      request_id:
        requestId || `stream.start-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      payload: {
        command: DEVICE_COMMANDS.streamStart,
        sdp,
        source,
        facing,
        quality,
        width: STREAM_QUALITY_PRESETS[quality].width,
        height: STREAM_QUALITY_PRESETS[quality].height,
        fps: STREAM_QUALITY_PRESETS[quality].fps,
      },
    }),
  streamCandidate: (deviceId: string, candidate: RTCIceCandidateInit) =>
    deviceSocket.send({
      type: 'command',
      device_id: deviceId,
      payload: {
        command: DEVICE_COMMANDS.streamCandidate,
        candidate: candidate.candidate,
        sdpMid: candidate.sdpMid,
        sdpMLineIndex: candidate.sdpMLineIndex,
      },
    }),
  streamStop: (deviceId: string) =>
    deviceSocket.send({
      type: 'command',
      device_id: deviceId,
      payload: { command: DEVICE_COMMANDS.streamStop },
    }),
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

/** URL HTTP con soporte Range para reproducir vídeos grandes sin cargarlos en memoria. */
export function rangeUrl(
  deviceId: string,
  token: string | null,
  params: { path?: string; uri?: string; name?: string; size?: number; source?: 'recordings' }
) {
  return fileRangeUrl(env.apiBase, deviceId, token, params);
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
