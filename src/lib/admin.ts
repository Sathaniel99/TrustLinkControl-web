export type AdminRole = 'usuario' | 'admin';

export type AdminUser = {
  id: string;
  email: string;
  parent_id: string;
  display_name: string | null;
  role: AdminRole;
  is_pro: boolean;
  is_active: boolean;
  created_at: string;
  last_login_at: string | null;
  devices_count?: number;
};

export type AdminDevice = {
  id: string;
  device_id: string;
  name: string | null;
  brand: string | null;
  model: string | null;
  status: string;
  online: number | boolean;
  last_seen_at: string | null;
  battery_level: number | null;
  charging: number | boolean;
  linked_at: string;
  user_parent_id: string;
  user_email: string;
  user_name: string | null;
};

export type AdminSession = {
  id: string;
  device_id: string;
  hardware_id: string;
  device_name: string | null;
  user_email: string;
  client_type: string | null;
  client_ip: string | null;
  started_at: string;
  ended_at: string | null;
  duration_sec: number | null;
};

export type AdminAuditEntry = {
  id: number;
  admin_id: string;
  admin_email: string;
  action: string;
  target_type: string;
  target_id: string;
  detail: Record<string, unknown>;
  ip: string | null;
  created_at: string;
};

export type ApkInfo = {
  available: boolean;
  size: number;
  modified_at: string | null;
  file: string;
  url: string;
};

export type AdminOverview = {
  status: string;
  version: string;
  uptime_sec: number;
  server_time: string;
  counts: {
    users: number;
    admins: number;
    pro: number;
    estandar: number;
    active_users: number;
    blocked_users: number;
    devices: number;
    online_devices: number;
    revoked_devices: number;
    active_sessions: number;
  };
  realtime: { devices: number; panels: number };
  apk: ApkInfo;
  config: {
    public_url: string;
    heartbeat_interval: number;
    presence_timeout: number;
    rate_limit_max: number;
  };
};

export type AdminConfig = {
  public_url: string;
  cors_origins: string[];
  heartbeat_interval: number;
  presence_timeout: number;
  rate_limit_max: number;
  rate_limit_window: string;
  ice_servers: Array<{ urls: string | string[] }>;
  apk: ApkInfo;
};

export function formatBytes(bytes = 0): string {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** i).toFixed(i ? 1 : 0)} ${units[i]}`;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export function formatDuration(seconds = 0): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h && `${h} h`, m && `${m} min`, `${sec} s`].filter(Boolean).join(' ');
}
