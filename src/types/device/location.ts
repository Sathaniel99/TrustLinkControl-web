export type MapLayer = 'streets' | 'satellite' | 'dark';

export interface Geofence {
  id: string;
  label: string;
  lat: number;
  lon: number;
  radius: number;
  inside: boolean;
}

export interface FenceProperties {
  id: string;
  label: string;
  radius: number;
  lat: number;
  lon: number;
}

export interface LocationData {
  command: string;
  lat?: number;
  lon?: number;
  provider?: string;
  accuracy?: number;
  time?: number;
  error?: string;
  /** La posición viene de la caché del dispositivo, no de un fix nuevo. */
  stale?: boolean;
  /** Aviso no bloqueante (p. ej. se usó la última posición conocida). */
  warning?: string;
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
