import { useCallback, useRef, useState } from 'react';
import { deviceSocket } from '@/services/realtime/deviceSocket';

interface CommandOptions {
  timeoutMs?: number;
  signal?: AbortSignal;
  quiet?: boolean;
  abortPrevious?: boolean;
}

/**
 * Envoltorio único para los comandos del dispositivo: timeout, cancelación,
 * estado de carga y error. `deviceSocket.request` ya correlaciona request_id.
 */
export function useDeviceCommand(deviceId?: string | null, canSend = true) {
  const controllerRef = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cancel = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
  }, []);

  const run = useCallback(async <T,>(
    command: string,
    params: Record<string, unknown> = {},
    options: CommandOptions = {}
  ): Promise<T> => {
    if (!deviceId || !canSend) throw new Error('El dispositivo no está disponible');
    if (options.abortPrevious) {
      controllerRef.current?.abort();
      controllerRef.current = null;
    }
    const controller = new AbortController();
    controllerRef.current = controller;
    setBusy(true);
    if (!options.quiet) setError(null);
    try {
      return await deviceSocket.request<T>(
        deviceId,
        command,
        params,
        options.timeoutMs ?? 30000,
        options.signal ?? controller.signal
      );
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === 'AbortError') throw cause;
      const message = cause instanceof Error ? cause.message : String(cause);
      if (!options.quiet) setError(message);
      throw cause;
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null;
      setBusy(false);
    }
  }, [deviceId, canSend]);

  return { run, busy, error, setError, cancel };
}
