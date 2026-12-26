import { beforeEach, describe, expect, it, vi } from 'vitest';
import axios from 'axios';
import { computeExpiresAt, useAuthStore } from '@/store/auth';
import type { User } from '@/types/auth';
import { clearDeviceSessionStorage, resetSessionTermination, terminateSession } from '@/services/auth/session';
import { goToLogin } from '@/services/auth/redirect';
import { deviceSocket } from '@/services/realtime/deviceSocket';

vi.mock('@/services/auth/redirect', () => ({ goToLogin: vi.fn() }));

const closeSpy = vi.spyOn(deviceSocket, 'close').mockImplementation(() => {});
const logoutPostSpy = vi.spyOn(axios, 'post').mockResolvedValue({ data: { ok: true } });
const assignSpy = vi.mocked(goToLogin);

function makeJwt(expSeconds: number): string {
  const payload = btoa(JSON.stringify({ exp: expSeconds }));
  return `header.${payload.replace(/\+/g, '-').replace(/\//g, '_')}.signature`;
}

const demoUser: User = {
  id: 'u-1',
  email: 'tutor@example.com',
  parent_id: 'PRNT-1',
  display_name: 'Tutor',
  role: 'usuario',
  is_pro: false,
  is_active: true,
  created_at: '2026-01-01T00:00:00.000Z',
};

describe('sesión: caducidad y almacenamiento', () => {
  beforeEach(() => {
    vi.useRealTimers();
    localStorage.clear();
    useAuthStore.getState().logout();
    resetSessionTermination();
    closeSpy.mockClear();
    logoutPostSpy.mockClear();
    logoutPostSpy.mockResolvedValue({ data: { ok: true } });
    assignSpy.mockClear();
  });

  it('calcula expiresAt desde expires_in y, si falta, desde el claim exp del JWT', () => {
    const now = Date.now();
    expect(computeExpiresAt(300, 'opaco')).toBeGreaterThanOrEqual(now + 299_000);
    expect(computeExpiresAt(undefined, makeJwt(1_800_000_000))).toBe(1_800_000_000_000);
    expect(computeExpiresAt(undefined, 'opaco')).toBeNull();
    expect(computeExpiresAt(undefined, null)).toBeNull();
    expect(computeExpiresAt(-1, makeJwt(1_800_000_000))).toBe(1_800_000_000_000);
  });

  it('registra expiresAt en login/setTokens y bloquea tokens caducados', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-01T12:00:00.000Z'));
    const store = useAuthStore.getState();
    store.login(demoUser, 'access-1', 'refresh-1', 600);
    expect(useAuthStore.getState().isAuthed()).toBe(true);
    expect(useAuthStore.getState().isTokenExpiringSoon()).toBe(false);

    vi.advanceTimersByTime(570_000); // quedan 30 s < skew de 60 s
    expect(useAuthStore.getState().isTokenExpiringSoon()).toBe(true);

    vi.advanceTimersByTime(30_000);
    expect(useAuthStore.getState().isAuthed()).toBe(false);
    useAuthStore.getState().logout();
    expect(useAuthStore.getState().isAuthed()).toBe(false);
    expect(useAuthStore.getState().expiresAt).toBeNull();
  });

  it('acepta sesiones previas sin expiresAt en localStorage (compatibilidad)', async () => {
    const exp = Math.floor(Date.now() / 1000) + 3600;
    localStorage.setItem('trustlink-auth-v1', JSON.stringify({
      state: {
        user: demoUser,
        token: makeJwt(exp),
        refreshToken: 'refresh-viejo',
      },
      version: 0,
    }));
    await useAuthStore.persist.rehydrate();
    expect(useAuthStore.getState().expiresAt).toBe(exp * 1000);
    expect(useAuthStore.getState().isAuthed()).toBe(true);
  });

  it('limpia únicamente las claves de sesión del dispositivo', () => {
    localStorage.setItem('trustlink-session-abc', '1');
    localStorage.setItem('trustlink-session-xyz', '2');
    localStorage.setItem('trustlink-other', 'conservar');
    clearDeviceSessionStorage();
    expect(localStorage.getItem('trustlink-session-abc')).toBeNull();
    expect(localStorage.getItem('trustlink-session-xyz')).toBeNull();
    expect(localStorage.getItem('trustlink-other')).toBe('conservar');
  });
});

describe('sesión: terminateSession', () => {
  beforeEach(() => {
    vi.useRealTimers();
    localStorage.clear();
    resetSessionTermination();
    closeSpy.mockClear();
    logoutPostSpy.mockClear();
    logoutPostSpy.mockResolvedValue({ data: { ok: true } });
    assignSpy.mockClear();
    useAuthStore.getState().setSession(demoUser, 'access-1', 'refresh-1', 3600);
  });

  it('cierra WS, limpia estado y revoca el refresh token en el servidor', async () => {
    localStorage.setItem('trustlink-session-abc', '1');
    await terminateSession({ reason: 'logout' });

    expect(closeSpy).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().token).toBeNull();
    expect(useAuthStore.getState().refreshToken).toBeNull();
    expect(useAuthStore.getState().user).toBeNull();
    expect(localStorage.getItem('trustlink-session-abc')).toBeNull();
    expect(logoutPostSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/auth/logout'),
      { refresh_token: 'refresh-1' },
      expect.objectContaining({ headers: { Authorization: 'Bearer access-1' } })
    );
    expect(assignSpy).toHaveBeenCalledTimes(1);
  });

  it('no revoca cuando no hay conectividad ni redirige si se pide', async () => {
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true });
    await terminateSession({ reason: 'offline', redirect: false });
    expect(logoutPostSpy).not.toHaveBeenCalled();
    expect(assignSpy).not.toHaveBeenCalled();
    expect(useAuthStore.getState().token).toBeNull();
    Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
  });

  it('es idempotente hasta resetSessionTermination', async () => {
    const first = terminateSession({ reason: 'logout' });
    const second = terminateSession({ reason: 'logout' });
    await Promise.all([first, second]);
    expect(logoutPostSpy).toHaveBeenCalledTimes(1);
    expect(closeSpy).toHaveBeenCalledTimes(1);

    resetSessionTermination();
    useAuthStore.getState().setSession(demoUser, 'access-2', 'refresh-2', 3600);
    await terminateSession({ reason: 'logout' });
    expect(logoutPostSpy).toHaveBeenCalledTimes(2);
  });
});
