import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import {
  SESSION_DEGRADED_PROBE_MS,
  SESSION_REFRESH_SKEW_MS,
  USER_REFRESH_INTERVAL_MS,
  USER_REFRESH_MIN_INTERVAL_MS,
} from '@/config/constants';
import { ensureFreshToken, refreshAccessToken } from '@/services/http/client';
import { me } from '@/services/auth/authService';
import { resetSessionTermination } from '@/services/auth/session';
import { markSessionDegraded, markSessionVerified } from '@/services/auth/sessionStatus';
import { deviceSocket } from '@/services/realtime/deviceSocket';
import { useAuthStore } from '@/store/auth';
import { useSessionStatus } from '@/hooks/useSessionStatus';

/** Suscripción sincronizada al estado de hidratación del store persistido (React `useSyncExternalStore`). */
export function useAuthHydrated(): boolean {
  return useSyncExternalStore(
    (onStoreChange) => useAuthStore.persist.onFinishHydration(onStoreChange),
    () => useAuthStore.persist.hasHydrated(),
    () => false
  );
}

/**
 * Mantiene viva la sesión del usuario:
 * - refresca perfil/rol/plan desde `/api/auth/me` al arrancar, al volver a la
 *   pestaña, al recuperar la red y periódicamente (sin recargar la página);
 * - renueva el access token antes de su caducidad, incluso si `expiresAt` ya pasó
 *   pero el refresh token sigue vigente;
 * - sincroniza login/logout entre pestañas y cierra el WS al perder la sesión;
 * - ante servidor inalcanzable avisa y mantiene la sesión, reintentando hasta
 *   recuperar la conexión (sin cerrar sesión por cortes transitorios).
 */
export function useSessionSync(): void {
  const token = useAuthStore((state) => state.token);
  const refreshToken = useAuthStore((state) => state.refreshToken);
  const expiresAt = useAuthStore((state) => state.expiresAt);
  const hydrated = useAuthHydrated();
  const { connectivity } = useSessionStatus();
  const lastSyncRef = useRef(0);

  const syncUser = useCallback(async (force = false) => {
    const state = useAuthStore.getState();
    if (!state.token && !state.refreshToken) return;
    if (!force && Date.now() - lastSyncRef.current < USER_REFRESH_MIN_INTERVAL_MS) return;
    lastSyncRef.current = Date.now();
    state.setUserSyncing(true);
    try {
      // `isAuthed()` solo describe la vigencia del access; si caducó pero hay
      // refresh token, `ensureFreshToken()` lo renueva sin redirigir a /login.
      const fresh = await ensureFreshToken();
      if (!fresh) return;
      const user = await me();
      useAuthStore.getState().setUser(user);
      markSessionVerified();
    } catch {
      // El interceptor o el cierre de sesión ya decidieron qué hacer.
    } finally {
      useAuthStore.getState().setUserSyncing(false);
    }
  }, []);

  // Hidratación inicial y reacción a cambios de token (login, refresh, logout u otra pestaña).
  useEffect(() => {
    if (!hydrated) return;
    resetSessionTermination();
    if (!token) {
      deviceSocket.close();
      return;
    }
    deviceSocket.reopen();
    deviceSocket.connect();
    void syncUser(true);
  }, [hydrated, token, syncUser]);

  // El servidor cerró /ws/signal con 4001/4003 (access inválido): renovar antes de reconectar.
  useEffect(() => deviceSocket.onAuthRequired(() => void refreshAccessToken()), []);

  // Sincronización entre pestañas: `persist` no rehidrata solo al cambiar localStorage.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== 'trustlink-auth-v1' && event.key !== null) return;
      void useAuthStore.persist.rehydrate();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Refresco por visibilidad, foco, red, bfcache y temporizador mientras haya sesión.
  useEffect(() => {
    if (!hydrated || !token) return;

    const onVisible = () => {
      if (document.visibilityState === 'visible') void syncUser(true);
    };
    const onFocus = () => void syncUser();
    const onPageShow = (ev: PageTransitionEvent) => {
      if (ev.persisted) void syncUser(true);
    };
    const onOnline = () => void syncUser(true);
    const onOffline = () => markSessionDegraded();

    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onFocus);
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    const timer = window.setInterval(
      () => void syncUser(),
      connectivity === 'degraded' ? SESSION_DEGRADED_PROBE_MS : USER_REFRESH_INTERVAL_MS
    );

    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.clearInterval(timer);
    };
  }, [hydrated, token, connectivity, syncUser]);

  // Renovación programada desde `expiresAt - skew`, independiente del intervalo
  // (los navegadores limitan `setInterval` en pestañas en segundo plano).
  useEffect(() => {
    if (!hydrated || !token || !refreshToken || expiresAt === null) return;
    const delay = Math.max(0, expiresAt - SESSION_REFRESH_SKEW_MS - Date.now());
    const timer = window.setTimeout(() => void refreshAccessToken(), delay);
    return () => window.clearTimeout(timer);
  }, [hydrated, token, refreshToken, expiresAt]);
}
