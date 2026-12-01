import api from '@/services/http/client';
import { API_ENDPOINTS } from '@/lib/endpoints';
import { DEVICE_EVENTS_LIMIT } from '@/config/constants';
import type { Device } from '@/types/devices';
import type { DeviceEventRecord } from '@/types/api/device';

export async function fetchDevices(): Promise<Device[]> {
  const { data } = await api.get<{ devices: Device[] }>(API_ENDPOINTS.devices.list);
  return data.devices ?? [];
}

export async function fetchDevice(id: string, accessSessionId?: string): Promise<{ device: Device; online_ws?: boolean }> {
  const { data } = await api.get<{ device: Device; online_ws?: boolean }>(API_ENDPOINTS.devices.detail(id, accessSessionId));
  return data;
}

export async function renameDevice(id: string, name: string): Promise<Device> {
  const { data } = await api.patch<{ device: Device }>(API_ENDPOINTS.devices.detail(id), { name });
  return data.device;
}

/** Marca o desmarca el dispositivo como de menor (solo el dueño). */
export async function setDeviceMinor(id: string, isMinor: boolean): Promise<Device> {
  const { data } = await api.patch<{ device: Device }>(API_ENDPOINTS.devices.minor(id), { is_minor: isMinor });
  return data.device;
}

export async function revokeDevice(id: string): Promise<void> {
  await api.post(API_ENDPOINTS.devices.revoke(id));
}

export async function fetchDeviceEvents(id: string, accessSessionId?: string): Promise<DeviceEventRecord[]> {
  const { data } = await api.get<{ events: DeviceEventRecord[] }>(
    API_ENDPOINTS.devices.events(id, DEVICE_EVENTS_LIMIT, accessSessionId)
  );
  return data.events ?? [];
}
