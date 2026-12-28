import axios from 'axios';
import { env } from '@/config/env';
import { LOGOUT_REQUEST_TIMEOUT_MS } from '@/config/constants';
import { API_ENDPOINTS } from '@/lib/endpoints';
import { notify } from '@/lib/notifications';
import { goToLogin } from '@/services/auth/redirect';
import { resetSessionStatus } from '@/services/auth/sessionStatus';
import { deviceSocket } from '@/services/realtime/deviceSocket';
import { useAuthStore } from '@/store/auth';

export type SessionTerminationReason = 'logout' | 'offline' | 'unauthorized' | 'blocked' | 'expired';

export interface TerminateSessionOptions {
  reason?: SessionTerminationReason;
  /** Solicita revocación del refresh token en el servidor (best-effort). */
  revoke?: boolean;
  /** Redirige a /login al terminar. */
  redirect?: boolean;
}

let terminating = false;

/** Permite un nuevo cierre de sesión tras un login posterior sin recargar la página. */
export function resetSessionTermination(): void {
  terminating = false;
}

/** Borra las claves locales ligadas a la sesión del usuario en este dispositivo. */
export function clearDeviceSessionStorage(): void {
  try {
    for (const key of Object.keys(window.localStorage)) {
      if (key.startsWith('trustlink-session-')) {
        window.localStorage.removeItem(key);
      }
    }
  } catch {
    /* localStorage puede estar bloqueado; la sesión en memoria ya se limpió. */
  }
}

/**
 * Fachada de cierre de sesión: cierra el canal WS, limpia el estado local y
 * revoca el refresh token en el servidor cuando hay conectividad. Se usa tanto
 * desde el menú de usuario como desde el interceptor HTTP ante pérdida de sesión.
 */
export async function terminateSession(options: TerminateSessionOptions = {}): Promise<void> {
  const { reason = 'logout', revoke = true, redirect = true } = options;
  if (terminating) return;
  terminating = true;
  const { token, refreshToken } = useAuthStore.getState();

  deviceSocket.close();
  useAuthStore.getState().logout();
  clearDeviceSessionStorage();
  resetSessionStatus();

  // El servidor ya tiene POST /api/auth/logout y revoca auth_sessions por `sid`.
  // Se llama con axios directo para no reentrar en el interceptor de `api`.
  if (revoke && refreshToken && navigator.onLine !== false) {
    try {
      await axios.post(
        `${env.apiBase}${API_ENDPOINTS.auth.logout}`,
        { refresh_token: refreshToken },
        {
          timeout: LOGOUT_REQUEST_TIMEOUT_MS,
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        }
      );
    } catch {
      // Best-effort: si el servidor está caído, la sesión local ya fue cerrada.
    }
  }

  if (reason !== 'logout') {
    const messages: Record<Exclude<SessionTerminationReason, 'logout'>, string> = {
      offline: 'Se perdió la conexión con el servidor',
      unauthorized: 'Tu sesión ha expirado',
      blocked: 'Tu cuenta ha sido bloqueada',
      expired: 'Tu sesión ha caducado',
    };
    notify.warning('Sesión cerrada', messages[reason]);
    console.info(`[session] sesión cerrada (${reason})`);
  }

  if (redirect) goToLogin();
}
