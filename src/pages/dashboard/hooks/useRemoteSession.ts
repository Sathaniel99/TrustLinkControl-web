import { useEffect, useState } from 'react';
import { useRemoteSessions } from '@/hooks/useDeviceData';
import { endRemoteSession, startRemoteSession } from '@/services/devices/remoteService';
import { useFamilyStore } from '@/store/family';

/** Reutiliza la sesión abierta después de recargar la página. */
export function useRemoteSession(
  deviceId?: string,
  deviceLabel = 'Dispositivo',
  { enabled = true }: { enabled?: boolean } = {},
) {
  const [sessionId, setSessionId] = useState<string | null>(() => {
    if (!deviceId || typeof localStorage === 'undefined') return null;
    return localStorage.getItem(`trustlink-session-${deviceId}`);
  });
  const [busy, setBusy] = useState(false);
  // Con el dispositivo desconectado se omiten las peticiones de sesiones.
  const { sessions, refresh } = useRemoteSessions(enabled);
  const addActivity = useFamilyStore((state) => state.addActivity);

  useEffect(() => {
    if (!deviceId || !enabled) return;
    const active = sessions.find((session) =>
      !session.ended_at &&
      (session.device_id === deviceId ||
        (!session.device_id && (session.device_name === deviceLabel || session.device_model === deviceLabel)))
    );
    if (active) {
      setSessionId(active.id);
      localStorage.setItem(`trustlink-session-${deviceId}`, active.id);
    } else if (sessionId && !sessions.some((session) => session.id === sessionId && !session.ended_at)) {
      setSessionId(null);
      localStorage.removeItem(`trustlink-session-${deviceId}`);
    }
  }, [deviceId, deviceLabel, sessions, sessionId, enabled]);

  const start = async () => {
    if (!deviceId || !enabled) return;
    setBusy(true);
    try {
      const response = await startRemoteSession(deviceId);
      setSessionId(response.session_id);
      localStorage.setItem(`trustlink-session-${deviceId}`, response.session_id);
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
      localStorage.removeItem(`trustlink-session-${deviceId}`);
      addActivity(deviceId, { title: 'Sesión remota finalizada', detail: deviceLabel, tone: 'amber' });
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  return { sessions, sessionId, busy, start, end };
}
