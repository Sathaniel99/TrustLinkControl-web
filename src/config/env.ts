/** Normalización de variables de entorno de Vite. */

const apiBase = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');
const wsBase = (import.meta.env.VITE_WS_BASE || '').replace(/\/$/, '');

function defaultWebSocketBase(): string {
  if (wsBase) return wsBase;
  if (apiBase) return apiBase.replace(/^http/, 'ws');
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}`;
}

export const env = {
  apiBase,
  wsBase: defaultWebSocketBase(),
  isDev: import.meta.env.DEV,
  isProd: import.meta.env.PROD,
} as const;
