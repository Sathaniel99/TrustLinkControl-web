import { useCallback, useEffect, useRef, useState } from 'react';
import {
  STORAGE_POLL_INTERVAL_MS,
  STORAGE_REFRESH_MAX_WAIT_MS,
  STORAGE_REFRESH_POLL_MS,
  STORAGE_REQUEST_TIMEOUT_MS,
} from '@/config/constants';
import { useSocketConnected } from '@/pages/dashboard/hooks/useDevicePresence';
import { deviceCommands } from '@/services/device/commands';
import type { StorageStatsResponse } from '@/types/device/storage';

export interface StorageAnalyticsState {
  stats: StorageStatsResponse | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  canSend: boolean;
  refresh: () => void;
}

function isAbortError(cause: unknown): boolean {
  if (typeof DOMException !== 'undefined' && cause instanceof DOMException && cause.name === 'AbortError') return true;
  return cause instanceof Error && cause.name === 'AbortError';
}

/** Traduce errores de transporte/WS/APK a un mensaje legible sin ocultar `payload.error`. */
export function storageErrorMessage(cause: unknown): string {
  const raw = cause instanceof Error ? cause.message : String(cause ?? '');
  const message = raw.trim();
  if (!message) return 'No se pudo consultar el almacenamiento';
  if (/timeout/i.test(message)) return 'Tiempo de espera agotado al consultar el almacenamiento';
  if (/no est[aá]s suscrito|not_subscribed/i.test(message)) return 'No estás suscrito a ese dispositivo';
  if (/desconectado|device_offline|no se pudo entregar|websocket no conectado|no est[aá] disponible/i.test(message)) {
    return 'El dispositivo está desconectado';
  }
  return message;
}

function abortableDelay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Comando cancelado', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    function onAbort() {
      clearTimeout(timer);
      reject(new DOMException('Comando cancelado', 'AbortError'));
    }
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * Analítica real de almacenamiento del dispositivo (`storage.stats`).
 *
 * No mantiene suscripción propia a `presence`/`event`: el panel ya está
 * suscrito mientras está montado. Consulta con `force_refresh:false` al
 * montar, al cambiar de dispositivo, cada 60 s visible y al volver a la
 * pestaña; el botón «Actualizar» envía `force_refresh:true` y sondea mientras
 * la APK responde `refreshing:true` (no existe evento `storage.updated`).
 */
export function useStorageAnalytics(deviceId?: string | null, online = false): StorageAnalyticsState {
  const connected = useSocketConnected();
  const canSend = !!deviceId && online && connected;
  const [stats, setStats] = useState<StorageStatsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const generationRef = useRef(0);
  const deviceRef = useRef<string | null>(null);
  const manualControllerRef = useRef<AbortController | null>(null);
  const manualRunningRef = useRef(false);
  const manualEpochRef = useRef(0);
  const autoInFlightRef = useRef(false);

  useEffect(() => {
    const generation = ++generationRef.current;
    const currentDevice = deviceId ?? null;
    if (deviceRef.current !== currentDevice) {
      deviceRef.current = currentDevice;
      setStats(null);
      setError(null);
    }
    manualControllerRef.current?.abort();
    manualControllerRef.current = null;
    manualRunningRef.current = false;
    autoInFlightRef.current = false;
    setRefreshing(false);
    setLoading(false);
    if (!deviceId || !canSend) return;

    const controller = new AbortController();
    let active = true;

    const load = async (initial: boolean) => {
      if (!active || controller.signal.aborted || generation !== generationRef.current) return;
      if (manualRunningRef.current || autoInFlightRef.current) return;
      autoInFlightRef.current = true;
      const epoch = manualEpochRef.current;
      if (initial) setLoading(true);
      try {
        const result = await deviceCommands.storageStats(deviceId, {
          forceRefresh: false,
          timeoutMs: STORAGE_REQUEST_TIMEOUT_MS,
          signal: controller.signal,
        });
        if (!active || controller.signal.aborted || generation !== generationRef.current) return;
        // Una respuesta automática antigua no debe pisar un «Actualizar» posterior.
        if (manualRunningRef.current || epoch !== manualEpochRef.current) return;
        setStats(result);
        setError(null);
      } catch (cause) {
        if (isAbortError(cause)) return;
        if (!active || generation !== generationRef.current || manualRunningRef.current) return;
        if (epoch !== manualEpochRef.current) return;
        setError(storageErrorMessage(cause));
      } finally {
        if (generation === generationRef.current) {
          autoInFlightRef.current = false;
          if (initial) setLoading(false);
        }
      }
    };

    void load(true);

    const interval = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      void load(false);
    }, STORAGE_POLL_INTERVAL_MS);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') void load(false);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      active = false;
      controller.abort();
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (manualControllerRef.current) {
        manualControllerRef.current.abort();
        manualControllerRef.current = null;
        manualRunningRef.current = false;
      }
      // Invalida promesas pendientes (desmontaje o cambio de dispositivo/conexión).
      generationRef.current += 1;
    };
  }, [deviceId, canSend]);

  const refresh = useCallback(() => {
    if (!deviceId || !canSend || manualRunningRef.current) return;
    const generation = generationRef.current;
    const controller = new AbortController();
    manualControllerRef.current = controller;
    manualRunningRef.current = true;
    manualEpochRef.current += 1;
    setRefreshing(true);
    setError(null);

    const run = async () => {
      try {
        const first = await deviceCommands.storageStats(deviceId, {
          forceRefresh: true,
          timeoutMs: STORAGE_REQUEST_TIMEOUT_MS,
          signal: controller.signal,
        });
        if (controller.signal.aborted || generation !== generationRef.current) return;
        setStats(first);
        setError(null);
        if (first.refreshing !== true) return;

        const baseline = typeof first.computed_at === 'number' && first.computed_at > 0 ? first.computed_at : 0;
        const deadline = Date.now() + STORAGE_REFRESH_MAX_WAIT_MS;
        while (!controller.signal.aborted && generation === generationRef.current && Date.now() < deadline) {
          await abortableDelay(STORAGE_REFRESH_POLL_MS, controller.signal);
          if (controller.signal.aborted || generation !== generationRef.current || Date.now() >= deadline) return;
          const next = await deviceCommands.storageStats(deviceId, {
            forceRefresh: false,
            timeoutMs: STORAGE_REQUEST_TIMEOUT_MS,
            signal: controller.signal,
          });
          if (controller.signal.aborted || generation !== generationRef.current) return;
          setStats(next);
          setError(null);
          if (next.refreshing !== true) return;
          const computed = typeof next.computed_at === 'number' ? next.computed_at : 0;
          const isNew = baseline > 0 ? computed > baseline : computed > 0;
          if (isNew && next.stale !== true) return;
        }
      } catch (cause) {
        if (isAbortError(cause)) return;
        if (generation !== generationRef.current) return;
        setError(storageErrorMessage(cause));
      } finally {
        if (manualControllerRef.current === controller) {
          manualControllerRef.current = null;
          manualRunningRef.current = false;
          if (generation === generationRef.current) setRefreshing(false);
        }
      }
    };

    void run();
  }, [deviceId, canSend]);

  return { stats, loading, refreshing, error, canSend, refresh };
}
