import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  storageStats: vi.fn(),
}));

vi.mock('@/services/device/commands', () => ({
  deviceCommands: { storageStats: mocks.storageStats },
}));
vi.mock('@/pages/dashboard/hooks/useDevicePresence', () => ({
  useSocketConnected: () => true,
}));

import {
  STORAGE_POLL_INTERVAL_MS,
  STORAGE_REFRESH_POLL_MS,
  STORAGE_REQUEST_TIMEOUT_MS,
} from '@/config/constants';
import { storageErrorMessage, useStorageAnalytics } from '@/hooks/useStorageAnalytics';
import type { StorageStatsResponse } from '@/types/device/storage';

const baseStats: StorageStatsResponse = {
  command: 'storage.stats',
  schema_version: 1,
  available: true,
  total: 1_000_000,
  free: 400_000,
  used: 600_000,
  percent: 60,
  query_available: true,
  from_cache: false,
  stale: false,
  refreshing: false,
  computed_at: 1_000,
};

async function flush() {
  await act(async () => {
    await Promise.resolve();
  });
}

describe('useStorageAnalytics', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mocks.storageStats.mockReset();
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
  });

  it('consulta al montar con force_refresh:false y cada 60 s solo con la pestaña visible', async () => {
    mocks.storageStats.mockResolvedValue({ ...baseStats });
    const { result } = renderHook(() => useStorageAnalytics('dev-1', true));

    expect(result.current.loading).toBe(true);
    await flush();
    expect(mocks.storageStats).toHaveBeenCalledTimes(1);
    expect(mocks.storageStats).toHaveBeenLastCalledWith(
      'dev-1',
      expect.objectContaining({ forceRefresh: false, timeoutMs: STORAGE_REQUEST_TIMEOUT_MS })
    );
    expect(result.current.loading).toBe(false);
    expect(result.current.stats?.available).toBe(true);

    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(STORAGE_POLL_INTERVAL_MS);
    });
    expect(mocks.storageStats).toHaveBeenCalledTimes(1);

    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
      await Promise.resolve();
    });
    expect(mocks.storageStats).toHaveBeenCalledTimes(2);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(STORAGE_POLL_INTERVAL_MS);
    });
    expect(mocks.storageStats).toHaveBeenCalledTimes(3);
  });

  it('envía force_refresh:true y sondea cada 2,5 s hasta computed_at nuevo y stale:false', async () => {
    mocks.storageStats.mockResolvedValueOnce({ ...baseStats, from_cache: true, computed_at: 500 });
    const { result } = renderHook(() => useStorageAnalytics('dev-1', true));
    await flush();

    const force = { ...baseStats, from_cache: true, computed_at: 500, stale: true, refreshing: true };
    const fresh = { ...baseStats, from_cache: false, computed_at: 900, stale: false, refreshing: false };
    mocks.storageStats
      .mockResolvedValueOnce(force)
      .mockResolvedValueOnce(force)
      .mockResolvedValueOnce(fresh);

    act(() => {
      result.current.refresh();
    });
    expect(result.current.refreshing).toBe(true);
    await flush();
    expect(mocks.storageStats).toHaveBeenCalledTimes(2);
    expect(mocks.storageStats).toHaveBeenLastCalledWith('dev-1', expect.objectContaining({ forceRefresh: true }));
    expect(result.current.stats?.computed_at).toBe(500);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(STORAGE_REFRESH_POLL_MS);
    });
    expect(mocks.storageStats).toHaveBeenCalledTimes(3);
    expect(mocks.storageStats).toHaveBeenLastCalledWith('dev-1', expect.objectContaining({ forceRefresh: false }));
    expect(result.current.refreshing).toBe(true);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(STORAGE_REFRESH_POLL_MS);
    });
    expect(mocks.storageStats).toHaveBeenCalledTimes(4);
    expect(result.current.refreshing).toBe(false);
    expect(result.current.stats?.computed_at).toBe(900);
    expect(result.current.stats?.stale).toBe(false);
  });

  it('corta el sondeo a los 40 s si la APK sigue refreshing', async () => {
    mocks.storageStats.mockResolvedValue({ ...baseStats, computed_at: 500, stale: true, refreshing: true, from_cache: true });
    const { result } = renderHook(() => useStorageAnalytics('dev-1', true));
    await flush();

    act(() => {
      result.current.refresh();
    });
    await flush();
    expect(result.current.refreshing).toBe(true);
    const callsAfterForce = mocks.storageStats.mock.calls.length;

    await act(async () => {
      await vi.advanceTimersByTimeAsync(40_000);
    });
    expect(result.current.refreshing).toBe(false);
    const callsAtStop = mocks.storageStats.mock.calls.length;
    expect(callsAtStop).toBeGreaterThan(callsAfterForce);
    expect(callsAtStop).toBeLessThanOrEqual(callsAfterForce + Math.ceil(40_000 / STORAGE_REFRESH_POLL_MS) + 1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_000);
    });
    expect(mocks.storageStats.mock.calls.length).toBe(callsAtStop);
  });

  it('no sondea tras force_refresh si la respuesta legacy no trae refreshing', async () => {
    mocks.storageStats.mockResolvedValue({
      available: true,
      total: 1_000,
      free: 500,
      used: 500,
      percent: 50,
      media_available: true,
      images_bytes: 100,
    });
    const { result } = renderHook(() => useStorageAnalytics('dev-1', true));
    await flush();

    act(() => {
      result.current.refresh();
    });
    await flush();
    expect(mocks.storageStats).toHaveBeenCalledTimes(2);
    expect(result.current.refreshing).toBe(false);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_000);
    });
    expect(mocks.storageStats).toHaveBeenCalledTimes(2);
  });

  it('expone errores legibles y conserva el error de la APK', async () => {
    mocks.storageStats.mockRejectedValueOnce(new Error('Timeout esperando storage.stats'));
    const { result } = renderHook(() => useStorageAnalytics('dev-1', true));
    await flush();
    expect(result.current.error).toBe('Tiempo de espera agotado al consultar el almacenamiento');
    expect(result.current.stats).toBeNull();

    mocks.storageStats.mockRejectedValueOnce(new Error('No estás suscrito a ese dispositivo'));
    act(() => {
      result.current.refresh();
    });
    await flush();
    expect(result.current.error).toBe('No estás suscrito a ese dispositivo');

    mocks.storageStats.mockRejectedValueOnce(new Error('No se pudo calcular el almacenamiento'));
    act(() => {
      result.current.refresh();
    });
    await flush();
    expect(result.current.error).toBe('No se pudo calcular el almacenamiento');
  });

  it('mapea device_offline y errores de transporte literales', () => {
    expect(storageErrorMessage(new Error('El dispositivo está desconectado'))).toBe('El dispositivo está desconectado');
    expect(storageErrorMessage(new Error('No se pudo entregar el mensaje al dispositivo'))).toBe('El dispositivo está desconectado');
    expect(storageErrorMessage(new Error('WebSocket no conectado'))).toBe('El dispositivo está desconectado');
    expect(storageErrorMessage(new Error('Timeout esperando storage.stats'))).toBe('Tiempo de espera agotado al consultar el almacenamiento');
    expect(storageErrorMessage(new Error('No estás suscrito a ese dispositivo'))).toBe('No estás suscrito a ese dispositivo');
    expect(storageErrorMessage(new Error('No se pudo calcular el almacenamiento'))).toBe('No se pudo calcular el almacenamiento');
    expect(storageErrorMessage(new Error(''))).toBe('No se pudo consultar el almacenamiento');
  });

  it('aborta la petición anterior y descarta respuestas fuera de orden al cambiar de dispositivo', async () => {
    let resolveFirst!: (value: StorageStatsResponse) => void;
    let resolveSecond!: (value: StorageStatsResponse) => void;
    const signals: AbortSignal[] = [];
    mocks.storageStats.mockImplementation((deviceId: string, options: { signal?: AbortSignal }) => {
      if (options.signal) signals.push(options.signal);
      return new Promise<StorageStatsResponse>((resolve) => {
        if (deviceId === 'dev-1') resolveFirst = resolve;
        else resolveSecond = resolve;
      });
    });

    const { result, rerender, unmount } = renderHook(({ id }) => useStorageAnalytics(id, true), {
      initialProps: { id: 'dev-1' },
    });
    expect(mocks.storageStats).toHaveBeenCalledTimes(1);
    const firstSignal = signals[0];

    rerender({ id: 'dev-2' });
    expect(firstSignal.aborted).toBe(true);

    await act(async () => {
      resolveSecond({ ...baseStats, computed_at: 2_000 });
      await Promise.resolve();
    });
    expect(result.current.stats?.computed_at).toBe(2_000);

    await act(async () => {
      resolveFirst({ ...baseStats, computed_at: 1_000 });
      await Promise.resolve();
    });
    expect(result.current.stats?.computed_at).toBe(2_000);
    unmount();
  });

  it('ignora AbortError al perder la conexión sin mostrarlo como error', async () => {
    mocks.storageStats.mockImplementation(
      (_deviceId: string, options: { signal?: AbortSignal }) =>
        new Promise((_resolve, reject) => {
          options.signal?.addEventListener('abort', () => {
            reject(new DOMException('Comando cancelado', 'AbortError'));
          });
        })
    );
    const { result, rerender } = renderHook(
      ({ id, online }) => useStorageAnalytics(id, online),
      { initialProps: { id: 'dev-1', online: true } }
    );

    rerender({ id: 'dev-1', online: false });
    await flush();
    expect(result.current.error).toBeNull();
    expect(result.current.stats).toBeNull();
  });

  it('no consulta al montar si el dispositivo está offline o sin socket', async () => {
    const { result, rerender } = renderHook(
      ({ id, online }) => useStorageAnalytics(id, online),
      { initialProps: { id: 'dev-1', online: false } }
    );
    await flush();
    expect(mocks.storageStats).not.toHaveBeenCalled();
    expect(result.current.canSend).toBe(false);
    act(() => {
      result.current.refresh();
    });
    await flush();
    expect(mocks.storageStats).not.toHaveBeenCalled();

    mocks.storageStats.mockResolvedValue({ ...baseStats });
    rerender({ id: 'dev-1', online: true });
    await flush();
    expect(mocks.storageStats).toHaveBeenCalledTimes(1);
    expect(result.current.canSend).toBe(true);
  });

  it('una respuesta automática antigua no pisa el resultado de un Actualizar posterior', async () => {
    let resolveAuto!: (value: StorageStatsResponse) => void;
    let resolveManual!: (value: StorageStatsResponse) => void;
    mocks.storageStats
      .mockImplementationOnce(() => new Promise<StorageStatsResponse>((resolve) => { resolveAuto = resolve; }))
      .mockImplementationOnce(() => new Promise<StorageStatsResponse>((resolve) => { resolveManual = resolve; }));

    const { result } = renderHook(() => useStorageAnalytics('dev-1', true));
    act(() => {
      result.current.refresh();
    });

    await act(async () => {
      resolveManual({ ...baseStats, computed_at: 2_000, used: 222_000 });
      await Promise.resolve();
    });
    expect(result.current.stats?.computed_at).toBe(2_000);
    expect(result.current.refreshing).toBe(false);

    await act(async () => {
      resolveAuto({ ...baseStats, computed_at: 1_000, used: 111_000 });
      await Promise.resolve();
    });
    expect(result.current.stats?.computed_at).toBe(2_000);
    expect(result.current.stats?.used).toBe(222_000);
  });
});
