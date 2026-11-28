import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Tone } from '@/components/dashboard/dashboard-tokens';

export type RequestStatus = 'pending' | 'approved' | 'denied';

export type DeviceSettingsPatch = Partial<Omit<DeviceSettings, 'categoryLimits' | 'permissions'>> & {
  categoryLimits?: Partial<DeviceSettings['categoryLimits']>;
  permissions?: Partial<DeviceSettings['permissions']>;
};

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

type ActivityInput = Pick<ActivityEntry, 'title' | 'detail'> & { tone?: Tone };

interface FamilyState {
  settingsByDevice: Record<string, DeviceSettings>;
  activityByDevice: Record<string, ActivityEntry[]>;
  requestsByDevice: Record<string, AccessRequest[]>;
  sessions: RemoteSession[];
  ensureDeviceData: (deviceId: string, deviceName: string) => void;
  updateSettings: (deviceId: string, patch: DeviceSettingsPatch, activity?: ActivityInput) => void;
  addActivity: (deviceId: string, activity: ActivityInput) => void;
  addRequests: (deviceId: string, incoming: AccessRequest[]) => void;
  resolveRequest: (deviceId: string, requestId: string, status: Exclude<RequestStatus, 'pending'>) => void;
  setSessions: (sessions: RemoteSession[]) => void;
}

function makeId(prefix: string) {
  const random = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${random}`;
}

function defaultSettings(_deviceId?: string): DeviceSettings {
  return {
    paused: false,
    usageMinutes: 0,
    dailyLimitMinutes: 180,
    homeworkMode: true,
    bedtimeMode: true,
    safeSearch: true,
    newApps: true,
    webRequests: true,
    locationSharing: false,
    storageAccess: false,
    categoryLimits: { social: true, games: true, education: true },
    permissions: { camera: false, microphone: false, notifications: true, messages: false },
    favoriteMediaIds: [],
  };
}

/** La actividad y las solicitudes se alimentan de eventos reales, no de semillas. */
function seedActivity(_deviceId?: string, _deviceName?: string): ActivityEntry[] {
  return [];
}

function seedRequests(_deviceId?: string, _deviceName?: string): AccessRequest[] {
  return [];
}

function entry(deviceId: string, activity: ActivityInput): ActivityEntry {
  return {
    id: makeId('activity'),
    deviceId,
    title: activity.title,
    detail: activity.detail,
    tone: activity.tone ?? 'blue',
    createdAt: new Date().toISOString(),
  };
}

const EMPTY_SETTINGS = defaultSettings('familiar');
const EMPTY_ACTIVITY: ActivityEntry[] = [];
const EMPTY_REQUESTS: AccessRequest[] = [];

export const useFamilyStore = create<FamilyState>()(
  persist(
    (set) => ({
      settingsByDevice: {},
      activityByDevice: {},
      requestsByDevice: {},
      sessions: [],

      ensureDeviceData: (deviceId, deviceName) =>
        set((state) => {
          if (state.settingsByDevice[deviceId] && state.activityByDevice[deviceId] && state.requestsByDevice[deviceId]) {
            return state;
          }
          return {
            settingsByDevice: state.settingsByDevice[deviceId]
              ? state.settingsByDevice
              : { ...state.settingsByDevice, [deviceId]: defaultSettings(deviceId) },
            activityByDevice: state.activityByDevice[deviceId]
              ? state.activityByDevice
              : { ...state.activityByDevice, [deviceId]: seedActivity(deviceId, deviceName) },
            requestsByDevice: state.requestsByDevice[deviceId]
              ? state.requestsByDevice
              : { ...state.requestsByDevice, [deviceId]: seedRequests(deviceId, deviceName) },
          };
        }),

      updateSettings: (deviceId, patch, activity) =>
        set((state) => {
          const current = state.settingsByDevice[deviceId] ?? defaultSettings(deviceId);
          const next: DeviceSettings = {
            ...current,
            ...patch,
            categoryLimits: { ...current.categoryLimits, ...(patch.categoryLimits ?? {}) },
            permissions: { ...current.permissions, ...(patch.permissions ?? {}) },
            favoriteMediaIds: patch.favoriteMediaIds ? [...patch.favoriteMediaIds] : current.favoriteMediaIds,
          };
          const history = state.activityByDevice[deviceId] ?? [];
          return {
            settingsByDevice: { ...state.settingsByDevice, [deviceId]: next },
            activityByDevice: activity
              ? { ...state.activityByDevice, [deviceId]: [entry(deviceId, activity), ...history] }
              : state.activityByDevice,
          };
        }),

      addActivity: (deviceId, activity) =>
        set((state) => ({
          activityByDevice: {
            ...state.activityByDevice,
            [deviceId]: [entry(deviceId, activity), ...(state.activityByDevice[deviceId] ?? [])],
          },
        })),

      addRequests: (deviceId, incoming) =>
        set((state) => {
          if (!incoming.length) return state;
          const current = state.requestsByDevice[deviceId] ?? [];
          const known = new Set(current.map((request) => request.id));
          const added = incoming.filter((request) => !known.has(request.id));
          if (!added.length) return state;
          return { requestsByDevice: { ...state.requestsByDevice, [deviceId]: [...added, ...current] } };
        }),

      resolveRequest: (deviceId, requestId, status) =>
        set((state) => {
          const requests = state.requestsByDevice[deviceId] ?? [];
          const target = requests.find((request) => request.id === requestId);
          const label = status === 'approved' ? 'aprobada' : 'rechazada';
          return {
            requestsByDevice: {
              ...state.requestsByDevice,
              [deviceId]: requests.map((request) => (request.id === requestId ? { ...request, status } : request)),
            },
            activityByDevice: target
              ? {
                  ...state.activityByDevice,
                  [deviceId]: [entry(deviceId, {
                    title: `Solicitud ${label}`,
                    detail: `Acceso a ${target.site} ${label} desde el panel familiar`,
                    tone: status === 'approved' ? 'mint' : 'amber',
                  }), ...(state.activityByDevice[deviceId] ?? [])],
                }
              : state.activityByDevice,
          };
        }),

      setSessions: (sessions) => set({ sessions }),
    }),
    {
      name: 'airdroid-family-v1',
      partialize: (state) => ({
        settingsByDevice: state.settingsByDevice,
        activityByDevice: state.activityByDevice,
        requestsByDevice: state.requestsByDevice,
      }),
    }
  )
);

export const useDeviceSettings = (deviceId?: string | null) => {
  const settings = useFamilyStore((state) => (deviceId ? state.settingsByDevice[deviceId] : undefined));
  return settings ?? EMPTY_SETTINGS;
};

export const useDeviceActivity = (deviceId?: string | null) =>
  useFamilyStore((state) => (deviceId ? state.activityByDevice[deviceId] ?? EMPTY_ACTIVITY : EMPTY_ACTIVITY));

export const useDeviceRequests = (deviceId?: string | null) =>
  useFamilyStore((state) => (deviceId ? state.requestsByDevice[deviceId] ?? EMPTY_REQUESTS : EMPTY_REQUESTS));

export const useStoredSessions = () => useFamilyStore((state) => state.sessions);
