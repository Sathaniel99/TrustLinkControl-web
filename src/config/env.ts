/** Normalización de variables de entorno de Vite. */

const rawApiBase = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');
const rawWsBase = (import.meta.env.VITE_WS_BASE || '').replace(/\/$/, '');

/**
 * Un build de producción no puede apuntar a localhost: en el navegador del
 * usuario eso significa "su propio PC" y todas las peticiones fallan con
 * "Network Error". Si el .env quedó con la configuración local de desarrollo,
 * se ignora y se usa el mismo origen que sirve el panel.
 */
function pointsToLocalhost(value: string): boolean {
  return /^(https?|wss?):\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(value);
}

const apiBase = import.meta.env.PROD && pointsToLocalhost(rawApiBase) ? '' : rawApiBase;
const wsBase = import.meta.env.PROD && pointsToLocalhost(rawWsBase) ? '' : rawWsBase;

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
