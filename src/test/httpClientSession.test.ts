import axios, { type AxiosAdapter, type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  terminateSession: vi.fn<(...args: unknown[]) => Promise<void>>(),
  reopen: vi.fn(),
  connect: vi.fn(),
  close: vi.fn(),
}));

vi.mock('@/services/auth/session', () => ({
  terminateSession: (...args: unknown[]) => mocks.terminateSession(...args),
}));
vi.mock('@/services/realtime/deviceSocket', () => ({
  deviceSocket: { reopen: mocks.reopen, connect: mocks.connect, close: mocks.close },
}));

const { terminateSession: terminateSessionMock, reopen: reopenMock, connect: connectMock } = mocks;

import api, { ensureFreshToken, refreshAccessToken } from '@/services/http/client';
import { getSessionStatus, resetSessionStatus } from '@/services/auth/sessionStatus';
import { useAuthStore } from '@/store/auth';
import type { User } from '@/types/auth';

const demoUser: User = {
  id: 'u-1',
  email: 'tutor@example.com',
  parent_id: 'PRNT-1',
  display_name: null,
  role: 'usuario',
  is_pro: false,
  is_active: true,
  created_at: '2026-01-01T00:00:00.000Z',
};

let currentAdapter: AxiosAdapter;

api.defaults.adapter = async (config) => currentAdapter(config);

function httpError(status: number, config: InternalAxiosRequestConfig, data: unknown = {}): AxiosError {
  const error = new Error(`HTTP ${status}`) as AxiosError;
  error.isAxiosError = true;
  error.config = config;
  error.response = {
    data,
    status,
    statusText: '',
    headers: {},
    config,
  };
  return error;
}

const okAdapter: AxiosAdapter = async (config) => ({
  data: { ok: true },
  status: 200,
  statusText: 'OK',
  headers: {},
  config,
});

describe('interceptor HTTP de sesión', () => {
  beforeEach(() => {
    useAuthStore.getState().logout();
    currentAdapter = okAdapter;
    terminateSessionMock.mockClear();
    reopenMock.mockClear();
    connectMock.mockClear();
    resetSessionStatus();
    vi.restoreAllMocks();
    vi.spyOn(axios, 'post');
  });

  it('renueva una sola vez aunque varias peticiones reciban 401 y reintenta con el nuevo token', async () => {
    useAuthStore.getState().setSession(
      demoUser,
      'access-viejo',
      'refresh-1',
      600
    );

    vi.mocked(axios.post).mockResolvedValue({ data: { access_token: 'access-nuevo', expires_in: 900 } });

    let calls = 0;
    const seenTokens: Array<string | undefined> = [];
    currentAdapter = async (config) => {
      calls += 1;
      seenTokens.push(String(config.headers?.Authorization ?? ''));
      if (calls === 1) throw httpError(401, config);
      return okAdapter(config);
    };

    const [first, second] = await Promise.all([
      api.get('/api/devices'),
      api.get('/api/devices'),
    ]);
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(vi.mocked(axios.post)).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().token).toBe('access-nuevo');
    expect(reopenMock).toHaveBeenCalledTimes(1);
    expect(connectMock).toHaveBeenCalledTimes(1);
    expect(seenTokens.filter((token) => token === 'Bearer access-nuevo').length).toBeGreaterThanOrEqual(1);
  });

  it('cierra la sesión por bloqueo ante 403 «Cuenta bloqueada»', async () => {
    useAuthStore.getState().setTokens('access-1', 600);
    currentAdapter = async (config) => {
      throw httpError(403, config, { error: 'Cuenta bloqueada' });
    };
    await expect(api.get('/api/devices')).rejects.toMatchObject({ response: { status: 403 } });
    expect(terminateSessionMock).toHaveBeenCalledWith({ reason: 'blocked', revoke: false });
  });

  it('avisa y conserva la sesión cuando el servidor responde 503', async () => {
    useAuthStore.getState().setSession(demoUser, 'access-1', 'refresh-1', 600);
    currentAdapter = async (config) => {
      throw httpError(503, config);
    };
    await expect(api.get('/api/devices')).rejects.toMatchObject({ response: { status: 503 } });
    expect(terminateSessionMock).not.toHaveBeenCalled();
    expect(getSessionStatus().connectivity).toBe('degraded');
    expect(useAuthStore.getState().refreshToken).toBe('refresh-1');
  });

  it('renueva proactivamente si el token está a punto de caducar y no renueva si está fresco', async () => {
    vi.mocked(axios.post).mockResolvedValue({ data: { access_token: 'access-refrescado', expires_in: 900 } });
    useAuthStore.getState().setSession(
      demoUser,
      'access-1',
      'refresh-1',
      600
    );
    expect(await ensureFreshToken()).toBe('access-1');
    expect(axios.post).not.toHaveBeenCalled();

    useAuthStore.getState().setTokens('access-casi', 30);
    expect(await ensureFreshToken()).toBe('access-refrescado');
    expect(axios.post).toHaveBeenCalledTimes(1);
  });

  it('conserva la sesión y avisa si el refresco falla sin respuesta del servidor', async () => {
    useAuthStore.getState().setSession(demoUser, 'access-1', 'refresh-1', 600);
    vi.mocked(axios.post).mockRejectedValue(new Error('Network Error'));
    expect(await refreshAccessToken()).toBeNull();
    expect(vi.mocked(axios.post)).toHaveBeenCalledTimes(3);
    expect(terminateSessionMock).not.toHaveBeenCalled();
    expect(getSessionStatus().connectivity).toBe('degraded');
    expect(useAuthStore.getState().refreshToken).toBe('refresh-1');
  });

  it('recupera la sesión si un reintento de refresco transitorio tiene éxito', async () => {
    useAuthStore.getState().setSession(demoUser, 'access-1', 'refresh-1', 600);
    vi.mocked(axios.post)
      .mockRejectedValueOnce(new Error('Network Error'))
      .mockResolvedValueOnce({ data: { access_token: 'access-nuevo', expires_in: 900 } });
    expect(await refreshAccessToken()).toBe('access-nuevo');
    expect(terminateSessionMock).not.toHaveBeenCalled();
    expect(getSessionStatus().connectivity).toBe('online');
    expect(useAuthStore.getState().token).toBe('access-nuevo');
  });

  it('cierra la sesión si el refresco es rechazado de forma definitiva (401)', async () => {
    useAuthStore.getState().setSession(demoUser, 'access-1', 'refresh-1', 600);
    vi.mocked(axios.post).mockRejectedValue(httpError(401, {} as never, { error: 'Sesión revocada o inválida' }));
    expect(await refreshAccessToken()).toBeNull();
    expect(vi.mocked(axios.post)).toHaveBeenCalledTimes(1);
    expect(terminateSessionMock).toHaveBeenCalledWith({ reason: 'unauthorized', revoke: false });
  });

  it('renueva aunque expiresAt ya haya pasado si el refresh token sigue vigente', async () => {
    useAuthStore.getState().setSession(demoUser, 'access-viejo', 'refresh-1', 600);
    useAuthStore.setState({ expiresAt: Date.now() - 1_000 });
    vi.mocked(axios.post).mockResolvedValue({ data: { access_token: 'access-nuevo', expires_in: 900 } });
    expect(await ensureFreshToken()).toBe('access-nuevo');
    expect(terminateSessionMock).not.toHaveBeenCalled();
    expect(getSessionStatus().connectivity).toBe('online');
  });
});
