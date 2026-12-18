import axios from 'axios';
import { env } from '@/config/env';
import { HTTP_TIMEOUT_MS } from '@/config/constants';
import { API_ENDPOINTS } from '@/lib/endpoints';
import { useAuthStore } from '@/store/auth';

export const api = axios.create({
  baseURL: env.apiBase,
  timeout: HTTP_TIMEOUT_MS,
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshing: Promise<string | null> | null = null;

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      if (!refreshing) {
        refreshing = (async () => {
          try {
            const rt = useAuthStore.getState().refreshToken;
            if (!rt) throw new Error('no refresh');
            const res = await axios.post(`${env.apiBase}${API_ENDPOINTS.auth.refresh}`, {
              refresh_token: rt,
            });
            const token = res.data.access_token;
            useAuthStore.getState().setTokens(token);
            if (res.data.user) {
              useAuthStore.setState({ user: res.data.user });
            }
            return token;
          } catch {
            useAuthStore.getState().logout();
            if (!location.pathname.endsWith('/login')) { const base = import.meta.env.BASE_URL || '/'; location.href = `${base}login`; }
            return null;
          } finally {
            refreshing = null;
          }
        })();
      }
      const token = await refreshing;
      if (token && original.headers) {
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      }
    }
    return Promise.reject(error);
  }
);

export default api;
