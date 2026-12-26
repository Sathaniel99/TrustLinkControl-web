import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { USER_REFRESH_INTERVAL_MS, USER_REFRESH_MIN_INTERVAL_MS } from '@/config/constants';
import { ensureFreshToken } from '@/services/http/client';
import { me } from '@/services/auth/authService';
import { resetSessionTermination, terminateSession } from '@/services/auth/session';
import { deviceSocket } from '@/services/realtime/deviceSocket';
import { useAuthStore } from '@/store/auth';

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
 * - renueva el access token antes de su caducidad;
 * - sincroniza login/logout entre pestañas y cierra el WS al perder la sesión;
 * - desconecta al usuario si el servidor deja de estar disponible.
 */
export function useSessionSync(): void {
  const token = useAuthStore((state) => state.token);
  const hydrated = useAuthHydrated();
  const lastSyncRef = useRef(0);

  const syncUser = useCallback(async (force = false) => {
    const state = useAuthStore.getState();
    if (!state.token || !state.isAuthed()) return;
    if (!force && Date.now() - lastSyncRef.current < USER_REFRESH_MIN_INTERVAL_MS) return;
    lastSyncRef.current = Date.now();
    state.setUserSyncing(true);
    try {
      await ensureFreshToken();
      // `me()` pasa por `api`: el interceptor ya gestiona 401/403 y servidor caído.
      const user = await me();
      useAuthStore.getState().setUser(user);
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

  // Sincronización entre pestañas: `persist` no rehidrata solo al cambiar localStorage.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== 'trustlink-auth-v1' && event.key !== null) return;
      void useAuthStore.persist.rehydrate();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Refresco por visibilidad, foco, red y temporizador mientras haya sesión.
  useEffect(() => {
    if (!hydrated || !token) return;

    const onVisible = () => {
      if (document.visibilityState === 'visible') void syncUser();
    };
    const onOnline = () => void syncUser(true);
    const onOffline = () => {
      if (useAuthStore.getState().isAuthed()) {
        void terminateSession({ reason: 'offline', revoke: false });
      }
    };

    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    const timer = window.setInterval(() => void syncUser(), USER_REFRESH_INTERVAL_MS);

    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.clearInterval(timer);
    };
  }, [hydrated, token, syncUser]);
}
