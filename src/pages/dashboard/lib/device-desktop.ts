import type { DeviceTabId } from '@/pages/dashboard/types';

export const MIN_WINDOW_WIDTH = 320;
export const MIN_WINDOW_HEIGHT = 220;

/** Aplicaciones que usan cámara/micrófono: se abre una sola a la vez. */
export const exclusiveApps = new Set<DeviceTabId>(['camera', 'streaming', 'mic']);
