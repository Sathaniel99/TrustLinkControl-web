import { useEffect, useState } from 'react';
import { useRemoteSessions } from '@/hooks/useDeviceData';
import { endRemoteSession, startRemoteSession } from '@/services/devices/remoteService';
import { useFamilyStore } from '@/store/family';

/** Reutiliza la sesión abierta después de recargar la página. */
export function useRemoteSession(
  deviceId?: string,
  deviceLabel = 'Dispositivo',
  { enabled = true, accessSessionId }: { enabled?: boolean; accessSessionId?: string | null } = {},
) {
  const storageKey = deviceId ? `trustlink-session-${deviceId}${accessSessionId ? `-${accessSessionId}` : ''}` : null;
  const [sessionId, setSessionId] = useState<string | null>(() => {
    if (!storageKey || typeof localStorage === 'undefined') return null;
    return localStorage.getItem(storageKey);
  });
  const [busy, setBusy] = useState(false);
  // Con el dispositivo desconectado se omiten las peticiones de sesiones.
  const { sessions, refresh } = useRemoteSessions(enabled && !accessSessionId);
  const addActivity = useFamilyStore((state) => state.addActivity);

  useEffect(() => {
    if (!deviceId || !enabled || !storageKey || accessSessionId) return;
    const active = sessions.find((session) =>
      !session.ended_at &&
      (session.device_id === deviceId ||
        (!session.device_id && (session.device_name === deviceLabel || session.device_model === deviceLabel)))
    );
    if (active) {
      setSessionId(active.id);
      localStorage.setItem(storageKey, active.id);
    } else if (sessionId && !sessions.some((session) => session.id === sessionId && !session.ended_at)) {
      setSessionId(null);
      localStorage.removeItem(storageKey);
    }
  }, [deviceId, deviceLabel, sessions, sessionId, enabled, storageKey, accessSessionId]);

  const start = async () => {
    if (!deviceId || !enabled) return;
    setBusy(true);
    try {
      const response = await startRemoteSession(deviceId, accessSessionId ?? undefined);
      setSessionId(response.session_id);
      if (storageKey) localStorage.setItem(storageKey, response.session_id);
      addActivity(deviceId, { title: 'Sesión remota iniciada', detail: deviceLabel, tone: 'mint' });
      await refresh();
    } catch {
      addActivity(deviceId, { title: 'No se pudo iniciar la sesión', detail: 'Revisa la conexión con el servidor', tone: 'amber' });
    } finally {
      setBusy(false);
    }
  };

  const end = async () => {
    if (!deviceId || !sessionId) return;
    const currentId = sessionId;
    setBusy(true);
    try {
      try {
        await endRemoteSession(currentId);
      } catch {
        /* se cierra la sesión local de todos modos */
      }
      setSessionId(null);
      if (storageKey) localStorage.removeItem(storageKey);
      addActivity(deviceId, { title: 'Sesión remota finalizada', detail: deviceLabel, tone: 'amber' });
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  return { sessions, sessionId, busy, start, end };
}
