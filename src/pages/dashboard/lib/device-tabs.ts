import type { LucideIcon } from 'lucide-react';
import {
  Bell, Camera, Folder, Info, MapPin, MessageSquare, Mic, Monitor, Phone,
} from 'lucide-react';
import type { DeviceTabId } from '@/pages/dashboard/types';

export const deviceTabs = [
  { id: 'overview', label: 'Resumen', icon: Info },
  { id: 'files', label: 'Archivos', icon: Folder },
  { id: 'camera', label: 'Cámara', icon: Camera },
  { id: 'streaming', label: 'Transmisión', icon: Monitor },
  { id: 'mic', label: 'Micrófono', icon: Mic },
  { id: 'sms', label: 'Mensajes', icon: MessageSquare },
  { id: 'calls', label: 'Llamadas', icon: Phone },
  { id: 'location', label: 'Ubicación', icon: MapPin },
  { id: 'notifications', label: 'Notificaciones', icon: Bell },
] as const satisfies readonly { id: DeviceTabId; label: string; icon: LucideIcon }[];

export type DeviceTab = (typeof deviceTabs)[number];

export const monitoredTypes = new Set(['response', 'file-chunk', 'webrtc', 'event', 'notification', 'log', 'error']);
