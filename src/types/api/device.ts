export interface DeviceEventRecord {
  id: string;
  type: string;
  detail: string | null;
  created_at: string;
}

export interface RemoteStartResponse {
  session_id: string;
  device: { id: string; device_id: string; online: boolean };
  ice_servers: unknown;
  heartbeat_interval?: number;
}

export interface RangeParams {
  path?: string;
  uri?: string;
  name?: string;
  size?: number;
}
