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
  is_minor: boolean;
};

export type AdminAccessReason = 'verificacion_menor' | 'incidente_seguridad' | 'soporte_tecnico';

export const ADMIN_ACCESS_REASON_LABELS: Record<AdminAccessReason, string> = {
  verificacion_menor: 'Verificación de menor',
  incidente_seguridad: 'Incidente de seguridad',
  soporte_tecnico: 'Soporte técnico',
};

export type AdminAccessSession = {
  id: string;
  reason: AdminAccessReason;
  note: string | null;
  admin_id: string;
  admin_email: string;
  started_at: string;
  expires_at: string;
  ended_at: string | null;
  commands_count: number;
  device_id?: string;
  device_name?: string | null;
};

export type AdminAccessStartResponse = {
  access_session_id: string;
  expires_at: string;
  device: { id: string; name: string | null; device_id: string; online: boolean };
  ice_servers: unknown;
};

export type AdminAccessEndResponse = {
  ok: boolean;
  duration_sec: number;
  commands_count: number;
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
  /** BIGSERIAL: `pg` lo entrega como cadena en algunos rangos. */
  id: number | string;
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
  github_sync_configured?: boolean;
  github_repo?: string;
  asset_name?: string;
};

export type ApkUpdateResponse = {
  ok: boolean;
  message: string;
  release: { tag: string; asset: string; bytes: number };
  apk: ApkInfo;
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
