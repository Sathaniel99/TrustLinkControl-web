import { SESSION_KEEP_ALIVE_MIN_MS } from '@/config/constants';
import { notify } from '@/lib/notifications';
import { ensureFreshToken } from '@/services/http/client';
import { me } from '@/services/auth/authService';
import { markSessionDegraded, markSessionRestoring, markSessionVerified } from '@/services/auth/sessionStatus';
import { useAuthStore } from '@/store/auth';

let lastKeepAliveAt = 0;

/**
 * Acción manual «Renovar / verificar sesión ahora»: renueva el access si hace
 * falta y confirma perfil/rol/estado contra `/api/auth/me`. No amplía la
 * validez del refresh en el servidor; ante indisponibilidad mantiene la sesión
 * local y notifica, y ante un rechazo definitivo `terminateSession` cierra.
 */
export async function sessionKeepAlive(): Promise<boolean> {
  const state = useAuthStore.getState();
  if (!state.token && !state.refreshToken) return false;
  const now = Date.now();
  if (now - lastKeepAliveAt < SESSION_KEEP_ALIVE_MIN_MS) return false;
  lastKeepAliveAt = now;

  markSessionRestoring();
  try {
    const token = await ensureFreshToken();
    if (!token) {
      if (useAuthStore.getState().token) markSessionDegraded();
      return false;
    }
    const user = await me();
    useAuthStore.getState().setUser(user);
    markSessionVerified();
    notify.success('Sesión activa', 'Tu sesión está verificada y al día.');
    return true;
  } catch {
    // El interceptor HTTP ya decidió: degraded (sin logout) o cierre definitivo.
    if (useAuthStore.getState().token) markSessionDegraded();
    return false;
  }
}
