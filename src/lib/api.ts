import axios from 'axios';
import { useAuthStore } from '../store/auth';

// En producción el panel se sirve desde el mismo dominio que la API, así que
// una URL relativa evita tener que recompilar el front con la URL pública.
// VITE_API_BASE sigue disponible para despliegues separados.
const baseURL = import.meta.env.VITE_API_BASE || '';

export const api = axios.create({
  baseURL,
  timeout: 30000,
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
            const res = await axios.post(`${baseURL}/api/auth/refresh`, { refresh_token: rt });
            const token = res.data.access_token;
            useAuthStore.getState().setTokens(token);
            if (res.data.user) {
              useAuthStore.setState({ user: res.data.user });
            }
            return token;
          } catch {
            useAuthStore.getState().logout();
            if (location.pathname !== '/login') location.href = '/login';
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
