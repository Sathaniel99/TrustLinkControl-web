import type { DesktopBounds, DesktopRect, ImageQuality } from '@/pages/dashboard/types';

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

export function downloadUrl(url: string, name: string, askConfirmation: boolean) {
  if (askConfirmation && !window.confirm(`¿Descargar "${name}" en este equipo?`)) return;
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

