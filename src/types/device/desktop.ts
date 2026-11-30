export type DesktopAppId =
  | 'overview'
  | 'files'
  | 'camera'
  | 'streaming'
  | 'mic'
  | 'sms'
  | 'calls'
  | 'location'
  | 'notifications';

export type DesktopRect = { x: number; y: number; width: number; height: number };

export type DesktopWindowState = DesktopRect & {
  id: string;
  app: DesktopAppId;
  z: number;
  minimized: boolean;
  maximized: boolean;
  restore?: DesktopRect;
};

export type DesktopBounds = { width: number; height: number };
