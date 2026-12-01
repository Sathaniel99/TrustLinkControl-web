import { useCallback, useEffect, useState } from 'react';
import { fetchDeviceEvents } from '@/services/devices/devicesService';
import { fetchRemoteSessions } from '@/services/devices/remoteService';
import type { DeviceEventRecord } from '@/types/api/device';
import { deviceSocket } from '@/services/realtime/deviceSocket';
import { useFamilyStore } from '@/store/family';

export function useDeviceEvents(deviceId?: string | null, accessSessionId?: string | null) {
  const [events, setEvents] = useState<DeviceEventRecord[]>([]);

  const refresh = useCallback(async () => {
    if (!deviceId) {
      setEvents([]);
      return;
    }
    try {
      setEvents(await fetchDeviceEvents(deviceId, accessSessionId ?? undefined));
    } catch {
      setEvents([]);
    }
  }, [deviceId, accessSessionId]);

  useEffect(() => {
    void refresh();
    const off = deviceSocket.on((message) => {
      if (message.type === 'event' && message.device_id === deviceId) void refresh();
    });
    return () => { off(); };
  }, [deviceId, refresh]);

  return { events, refresh };
}

export function useRemoteSessions(enabled = true) {
  const sessions = useFamilyStore((state) => state.sessions);
  const setSessions = useFamilyStore((state) => state.setSessions);

  const refresh = useCallback(async () => {
    try {
      setSessions(await fetchRemoteSessions());
    } catch {
      setSessions([]);
    }
  }, [setSessions]);

  useEffect(() => {
    if (!enabled) return;
    void refresh();
  }, [refresh, enabled]);

  return { sessions, refresh };
}
