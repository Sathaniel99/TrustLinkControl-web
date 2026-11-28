import api from './api';
import type { Device } from '@/store/devices';
import type { RemoteSession } from '@/store/family';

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

export async function renameDevice(id: string, name: string): Promise<Device> {
  const { data } = await api.patch(`/api/devices/${id}`, { name });
  return data.device as Device;
}

export async function revokeDevice(id: string): Promise<void> {
  await api.post(`/api/devices/${id}/revoke`);
}

export async function fetchDeviceEvents(id: string): Promise<DeviceEventRecord[]> {
  const { data } = await api.get(`/api/devices/${id}/events?limit=50`);
  return (data.events ?? []) as DeviceEventRecord[];
}

export async function startRemoteSession(deviceId: string): Promise<RemoteStartResponse> {
  const { data } = await api.post('/api/remote/session/start', { device_id: deviceId, client_type: 'web' });
  return data as RemoteStartResponse;
}

export async function endRemoteSession(sessionId: string): Promise<void> {
  await api.post(`/api/remote/session/${sessionId}/end`);
}

export async function fetchRemoteSessions(): Promise<RemoteSession[]> {
  const { data } = await api.get('/api/remote/sessions?limit=20');
  return (data.sessions ?? []) as RemoteSession[];
}
