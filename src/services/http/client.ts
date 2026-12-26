import axios, { type InternalAxiosRequestConfig } from 'axios';
import { env } from '@/config/env';
import { HTTP_TIMEOUT_MS } from '@/config/constants';
import { API_ENDPOINTS } from '@/lib/endpoints';
import { deviceSocket } from '@/services/realtime/deviceSocket';
import { terminateSession } from '@/services/auth/session';
import { useAuthStore } from '@/store/auth';
import type { RefreshResponse } from '@/types/api/auth';

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean };

export const api = axios.create({
  baseURL: env.apiBase,
  timeout: HTTP_TIMEOUT_MS,
});

const PUBLIC_ENDPOINTS = [
  API_ENDPOINTS.auth.login,
  API_ENDPOINTS.auth.register,
  API_ENDPOINTS.auth.refresh,
  API_ENDPOINTS.auth.logout,
  API_ENDPOINTS.landing.comments,
] as const;

function isPublicEndpoint(url = ''): boolean {
  return PUBLIC_ENDPOINTS.some((endpoint) => url.includes(endpoint));
}

/** Servidor inalcanzable, timeout o gateway caído (502/503/504). */
function isServerUnavailable(error: unknown): boolean {
  const err = error as { code?: string; response?: { status?: number } };
  if (err.code === 'ERR_CANCELED' || err.code === 'ERR_BAD_REQUEST') return false;
  const status = err.response?.status;
  if (!status) return true;
  return status === 502 || status === 503 || status === 504;
}

let refreshing: Promise<string | null> | null = null;

/** Renueva el access token una sola vez aunque varias peticiones reciban 401. */
export async function refreshAccessToken(): Promise<string | null> {
  if (refreshing) return refreshing;
  const rt = useAuthStore.getState().refreshToken;
  if (!rt) {
    await terminateSession({ reason: 'unauthorized', revoke: false });
    return null;
  }
  refreshing = (async () => {
    try {
      const { data } = await axios.post<RefreshResponse>(
        `${env.apiBase}${API_ENDPOINTS.auth.refresh}`,
        { refresh_token: rt },
        { timeout: HTTP_TIMEOUT_MS }
      );
      useAuthStore.getState().setTokens(data.access_token, data.expires_in);
      if (data.user) useAuthStore.getState().setUser(data.user);
      // El WS puede haberse cerrado con el token anterior: reconectar si hace falta.
      deviceSocket.reopen();
      deviceSocket.connect();
      return data.access_token;
    } catch (error) {
      await terminateSession({
        reason: isServerUnavailable(error) ? 'offline' : 'unauthorized',
        revoke: false,
      });
      return null;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

/** Renueva proactivamente el token si está a punto de caducar. */
export async function ensureFreshToken(): Promise<string | null> {
  const state = useAuthStore.getState();
  if (!state.token || !state.isAuthed()) return null;
  return state.isTokenExpiringSoon() ? refreshAccessToken() : state.token;
}

api.interceptors.request.use(async (config) => {
  if (isPublicEndpoint(config.url ?? '')) return config;
  if (useAuthStore.getState().isTokenExpiringSoon()) {
    const token = await refreshAccessToken();
    if (!token) return Promise.reject(new axios.Cancel('Sesión finalizada'));
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
    return config;
  }
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = (error.config || {}) as RetryConfig;
    if (axios.isCancel(error) || isPublicEndpoint(original.url ?? '')) {
      return Promise.reject(error);
    }

    if (
      error.response?.status === 403 &&
      String((error.response.data as { error?: string } | undefined)?.error || '').includes('Cuenta bloqueada')
    ) {
      await terminateSession({ reason: 'blocked', revoke: false });
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const token = await refreshAccessToken();
      if (token) {
        original.headers = original.headers || {};
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      }
      return Promise.reject(error);
    }

    // Si el servidor no responde, desconectar al usuario en lugar de mostrar
    // datos en caché como si la sesión sigue activa (las rutas públicas ya salieron arriba).
    if (isServerUnavailable(error)) {
      void terminateSession({ reason: 'offline', revoke: false });
    }
    return Promise.reject(error);
  }
);

export default api;
