import type { DesktopBounds, DesktopRect, ImageQuality } from '@/pages/dashboard/types';
import { confirmAction } from '@/store/confirm';

export function thumbnailMax(quality: ImageQuality, size: number) {
  if (quality === 'full') return 0;
  if (quality !== 'auto') return { high: 1280, medium: 720, low: 320 }[quality];
  if (size > 8 * 1024 * 1024) return 480;
  if (size > 2 * 1024 * 1024) return 720;
  if (size > 400 * 1024) return 1024;
  return 1280;
}

export function makeId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

export function padTime(seconds: number) {
  const value = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
}

/** Distancia aproximada en metros para evaluar geocercas en el navegador. */
export function distanceMeters(lat1: number, lon1: number, lat2: number, lon2: number) {
  const radians = (value: number) => value * Math.PI / 180;
  const dLat = radians(lat2 - lat1);
  const dLon = radians(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Ajusta una ventana a mitades/cuadrantes cuando se suelta cerca de un borde. */
export function snapTarget(rect: DesktopRect, bounds: DesktopBounds): DesktopRect | null {
  const edge = 12;
  const left = rect.x <= edge;
  const right = rect.x + rect.width >= bounds.width - edge;
  const top = rect.y <= edge;
  const bottom = rect.y + rect.height >= bounds.height - edge;
  if (!left && !right && !top && !bottom) return null;
  const halfWidth = Math.floor(bounds.width / 2);
  const halfHeight = Math.floor(bounds.height / 2);
  const x = left ? 0 : right ? bounds.width - halfWidth : rect.x;
  const y = top ? 0 : bottom ? bounds.height - halfHeight : rect.y;
  return {
    x,
    y,
    width: left || right ? halfWidth : bounds.width,
    height: top || bottom ? halfHeight : bounds.height,
  };
}

/** Extensión derivada del MIME real de MediaRecorder (no fija `.mp3`). */
export function recordFileExtension(mimeType?: string): string {
  const mime = (mimeType || '').toLowerCase();
  if (mime.includes('mp4') || mime.includes('aac') || mime.includes('m4a')) return 'm4a';
  if (mime.includes('ogg')) return 'ogg';
  if (mime.includes('mpeg') || mime.includes('mp3')) return 'mp3';
  if (mime.includes('webm')) return 'webm';
  return 'm4a';
}

export function formatRecordDuration(seconds: number): string {
  const minutes = Math.max(0, Math.round(seconds / 60));
  return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}m`;
}

/** Patrón común con la APK: `record-DD_MM_YYYY_-_HH_MM_-_XhYm.ext` y colisiones `_2`. */
export function recordFileName(
  startedAt: number,
  durationSeconds: number,
  mimeType?: string,
  existing: Iterable<string> = [],
): string {
  const date = new Date(startedAt);
  const pad = (value: number) => String(value).padStart(2, '0');
  const base = `record-${pad(date.getDate())}_${pad(date.getMonth() + 1)}_${date.getFullYear()}`
    + `_-_${pad(date.getHours())}_${pad(date.getMinutes())}`
    + `_-_${formatRecordDuration(durationSeconds)}`;
  const ext = recordFileExtension(mimeType);
  const used = new Set(existing);
  let candidate = `${base}.${ext}`;
  for (let suffix = 2; used.has(candidate); suffix++) candidate = `${base}_${suffix}.${ext}`;
  return candidate;
}

export async function downloadUrl(url: string, name: string, askConfirmation: boolean) {
  if (askConfirmation && !(await confirmAction({
    title: 'Descargar archivo',
    description: `¿Descargar "${name}" en este equipo?`,
    confirmLabel: 'Descargar',
  }))) return;
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

