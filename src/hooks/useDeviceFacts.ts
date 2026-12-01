import { useCallback, useEffect, useState } from 'react';
import { getAdminAccessSessionIdFromLocation } from '@/lib/endpoints';
import { deviceSocket } from '@/services/realtime/deviceSocket';
import type { FileEntry } from '@/services/device/commands';
import { useDeviceCommand } from './useDeviceCommand';

export interface StorageStats {
  command?: string;
  available: boolean;
  total?: number;
  free?: number;
  used?: number;
  percent?: number;
  media_available?: boolean;
  images_bytes?: number;
  images_count?: number;
  videos_bytes?: number;
  videos_count?: number;
  audio_bytes?: number;
  audio_count?: number;
  other_bytes?: number;
  error?: string;
}

export interface UsageDay {
  date: string;
  minutes: number;
}

export interface UsageStats {
  command?: string;
  available: boolean;
  permission?: boolean;
  today_minutes?: number;
  daily: UsageDay[];
  error?: string;
}

export type RealMediaType = 'photo' | 'video' | 'audio';

export interface RealMediaItem {
  id: string;
  name: string;
  type: RealMediaType;
  size: number;
  date: number;
  mime: string;
  path?: string;
  uri?: string;
  source: FileEntry['source'];
}

const MEDIA_PATHS = [
  '/storage/emulated/0/DCIM/Camera',
  '/storage/emulated/0/DCIM',
  '/storage/emulated/0/Pictures',
  '/storage/emulated/0/Movies',
  '/storage/emulated/0/Movies/Peliculas',
  '/storage/emulated/0/Music',
  '/storage/emulated/0/Music/Samsung',
  '/storage/emulated/0/Download',
];

const EXTENSIONS: Record<string, RealMediaType> = {
  jpg: 'photo', jpeg: 'photo', png: 'photo', gif: 'photo', webp: 'photo', heic: 'photo', bmp: 'photo',
  mp4: 'video', m4v: 'video', mov: 'video', mkv: 'video', avi: 'video', '3gp': 'video', webm: 'video',
  m4a: 'audio', mp3: 'audio', wav: 'audio', ogg: 'audio', flac: 'audio', aac: 'audio',
};

function mediaType(entry: FileEntry): RealMediaType | null {
  const mime = entry.mime || '';
  if (mime.startsWith('image/')) return 'photo';
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('audio/')) return 'audio';
  const extension = entry.name.split('.').pop()?.toLowerCase() || '';
  return EXTENSIONS[extension] || null;
}

function useSocketConnected() {
  const [connected, setConnected] = useState(() => deviceSocket.isConnected());
  useEffect(() => {
    setConnected(deviceSocket.isConnected());
    return deviceSocket.onConnection(setConnected);
  }, []);
  return connected;
}

/** Datos reales del dispositivo para el panel familiar (no mocks). */
export function useDeviceFacts(deviceId?: string | null, online = false, accessSessionId?: string | null) {
  const connected = useSocketConnected();
  const canSend = !!deviceId && online && connected;
  const { run } = useDeviceCommand(deviceId, canSend);
  const resolvedAccessSessionId = accessSessionId ?? getAdminAccessSessionIdFromLocation();
  const [storage, setStorage] = useState<StorageStats | null>(null);
  const [usage, setUsage] = useState<UsageStats | null>(null);
  const [media, setMedia] = useState<RealMediaItem[]>([]);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async (signal?: AbortSignal) => {
    if (!canSend) return;
    setBusy(true);
    try {
      const [storageResult, usageResult, mediaResult] = await Promise.allSettled([
        run<StorageStats>('storage.stats', {}, { timeoutMs: 15000, signal, quiet: true }),
        run<UsageStats>('usage.stats', {}, { timeoutMs: 20000, signal, quiet: true }),
        (async () => {
          const listings = await Promise.allSettled(MEDIA_PATHS.map((path) =>
            run<{ files?: FileEntry[] }>('internal.list', { path }, { timeoutMs: 15000, signal, quiet: true })
          ));
          const seen = new Set<string>();
          const found: RealMediaItem[] = [];
          for (const listing of listings) {
            if (listing.status !== 'fulfilled') continue;
            for (const entry of listing.value.files || []) {
              if (entry.is_directory) continue;
              const type = mediaType(entry);
              if (!type) continue;
              const id = entry.path || entry.uri || entry.name;
              if (seen.has(id)) continue;
              seen.add(id);
              found.push({
                id, name: entry.name, type, size: Number(entry.size || 0),
                date: Number(entry.modified || 0), mime: entry.mime || '',
                path: entry.path, uri: entry.uri, source: entry.source || 'internal',
              });
            }
          }
          return found.sort((a, b) => b.date - a.date).slice(0, 80);
        })(),
      ]);
      if (signal?.aborted) return;
      setStorage(storageResult.status === 'fulfilled'
        ? storageResult.value
        : { available: false, error: 'La APK no respondió a storage.stats' });
      setUsage(usageResult.status === 'fulfilled'
        ? usageResult.value
        : { available: false, daily: [], error: 'La APK no respondió a usage.stats' });
      setMedia(mediaResult.status === 'fulfilled' ? mediaResult.value : []);
    } finally {
      if (!signal?.aborted) setBusy(false);
    }
  }, [canSend, run]);

  useEffect(() => {
    if (!deviceId) return;
    deviceSocket.subscribe(deviceId, resolvedAccessSessionId ?? undefined);
    const controller = new AbortController();
    void refresh(controller.signal);
    const off = deviceSocket.on((message) => {
      if (message.device_id === deviceId && (message.type === 'event' || message.type === 'presence')) {
        void refresh();
      }
    });
    return () => {
      controller.abort();
      off();
      deviceSocket.unsubscribe(deviceId);
    };
  }, [deviceId, refresh, resolvedAccessSessionId]);

  const openUsageSettings = useCallback(async () => {
    if (!canSend) return;
    try {
      await run('usage.settings', {}, { timeoutMs: 10000 });
      await refresh();
    } catch {
      /* el botón solo abre Ajustes; el usuario vuelve y se recarga */
    }
  }, [canSend, refresh, run]);

  return { storage, usage, media, busy, refresh, openUsageSettings, canSend };
}
