import type { Tone } from '@/types/dashboard';

export type RequestStatus = 'pending' | 'approved' | 'denied';

export interface DeviceSettings {
  paused: boolean;
  usageMinutes: number;
  dailyLimitMinutes: number;
  homeworkMode: boolean;
  bedtimeMode: boolean;
  safeSearch: boolean;
  newApps: boolean;
  webRequests: boolean;
  locationSharing: boolean;
  storageAccess: boolean;
  categoryLimits: {
    social: boolean;
    games: boolean;
    education: boolean;
  };
  permissions: {
    camera: boolean;
    microphone: boolean;
    notifications: boolean;
    messages: boolean;
  };
  favoriteMediaIds: string[];
}

export type DeviceSettingsPatch = Partial<Omit<DeviceSettings, 'categoryLimits' | 'permissions'>> & {
  categoryLimits?: Partial<DeviceSettings['categoryLimits']>;
  permissions?: Partial<DeviceSettings['permissions']>;
};

export interface ActivityEntry {
  id: string;
  deviceId: string;
  title: string;
  detail: string;
  tone: Tone;
  createdAt: string;
}

export interface AccessRequest {
  id: string;
  deviceId: string;
  site: string;
  detail: string;
  createdAt: string;
  status: RequestStatus;
}

export interface RemoteSession {
  id: string;
  device_id?: string;
  device_name?: string | null;
  device_model?: string | null;
  started_at: string;
  ended_at: string | null;
  duration_sec: number | null;
  client_type: string;
}

export type ActivityInput = Pick<ActivityEntry, 'title' | 'detail'> & { tone?: Tone };
