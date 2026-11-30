import { useEffect, useMemo, useState } from 'react';
import type { Device as DeviceData } from '@/store/devices';

/** Umbral de desconexión prolongada: 2 minutos sin señal del dispositivo. */
export const STALE_OFFLINE_MS = 2 * 60 * 1000;
/** Margen breve para no bloquear antes de recibir la primera presencia por WS. */
const PRESENCE_GRACE_MS = 2000;
/** Reevaluación frecuente para que el bloqueo salte en cuanto se cumpla el umbral. */
const TICK_MS = 10_000;

type StaleDeviceInput = {
  online: boolean;
  onlineWs: boolean | null;
  lastSeenAt: string | null | undefined;
  now?: number;
};

/**
 * Decide si un dispositivo debe considerarse desconectado hace demasiado tiempo.
 * Puro y sin dependencias de React para poder probarlo y reutilizarlo.
 */
export function isStaleOffline({
  online, onlineWs, lastSeenAt, now = Date.now(),
}: StaleDeviceInput) {
  if (!lastSeenAt) return !(online || onlineWs === true);
  const seen = new Date(lastSeenAt).getTime();
  if (!Number.isFinite(seen)) return true;
  const elapsed = now - seen;
  // Fechas en el futuro: desfase de reloj, no bloqueamos.
  if (elapsed < 0) return false;
  // `last_seen_at` del servidor es la señal fiable: un flag `online` cacheado
  // en localStorage no debe mantener el escritorio activo indefinidamente.
  return elapsed >= STALE_OFFLINE_MS;
}

/**
 * Estado de desconexión prolongada del dispositivo abierto en el escritorio.
 * Se reevalúa cada 10 s, al enfocar la pestaña y cuando cambian presencia o WS.
 */
export function useStaleDevice(
  device: DeviceData | undefined,
  onlineWs: boolean | null,
  connected: boolean,
) {
  const [now, setNow] = useState(() => Date.now());
  const [connectedAt, setConnectedAt] = useState<number | null>(() => (connected ? Date.now() : null));

  useEffect(() => {
    setConnectedAt(connected ? Date.now() : null);
  }, [connected]);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = window.setInterval(tick, TICK_MS);
    window.addEventListener('focus', tick);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', tick);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);

  const online = !!device?.online || onlineWs === true;
  const lastSeenAt = device?.last_seen_at;

  return useMemo(() => {
    const current = Math.max(now, Date.now());
    if (!isStaleOffline({ online, onlineWs, lastSeenAt, now: current })) return false;
    if (onlineWs === null && connected && connectedAt !== null && current - connectedAt < PRESENCE_GRACE_MS) return false;
    return true;
  }, [online, onlineWs, lastSeenAt, connected, connectedAt, now]);
}
