export interface Device {
  id: string;
  name: string | null;
  brand: string | null;
  model: string | null;
  manufacturer: string | null;
  android_version: string | null;
  sdk_level: number | null;
  app_version: string | null;
  status: string;
  online: boolean;
  last_seen_at: string | null;
  battery_level: number | null;
  charging: boolean;
  linked_at: string;
  is_minor: boolean;
}
