import type { Tone } from '@/components/dashboard/dashboard-tokens';
import type { DeviceSettingsPatch } from '@/store/family';

/** Tipos compartidos por el feature de dispositivo (pestañas, hooks y paneles). */

export type DeviceTabId =
  | 'overview' | 'files' | 'camera' | 'streaming' | 'mic'
  | 'sms' | 'calls' | 'location' | 'notifications';

export interface ConsoleMessage {
  id: string;
  direction: 'in' | 'out';
  type: string;
  detail: string;
  at: string;
}

export type CommandResult = Record<string, any> | null;
export type RemoteCommand = (command: string, params?: Record<string, unknown>, label?: string) => Promise<CommandResult>;

export type FileView = 'grid' | 'list' | 'compact';
export type ImageQuality = 'auto' | 'high' | 'medium' | 'low' | 'full';
export type CameraFacing = 'back' | 'front';
export type MapLayer = 'streets' | 'satellite' | 'dark';
export type Geofence = { id: string; label: string; lat: number; lon: number; radius: number; inside: boolean };
export type FenceProperties = { id: string; label: string; radius: number; lat: number; lon: number };

export type LocalRecording = {
  id: string;
  url: string;
  name: string;
  size: number;
  seconds: number;
  at: number;
};

export interface NotificationEvent {
  id: string;
  event: string;
  at: string;
  package?: string;
  title?: string;
  text?: string;
  detail?: string;
}

export type UpdateSettings = (
  patch: DeviceSettingsPatch,
  activity?: { title: string; detail: string; tone?: Tone },
) => void;

export type DesktopRect = { x: number; y: number; width: number; height: number };

export type DesktopWindowState = DesktopRect & {
  id: string;
  app: DeviceTabId;
  z: number;
  minimized: boolean;
  maximized: boolean;
  restore?: DesktopRect;
};

export type DesktopBounds = { width: number; height: number };
