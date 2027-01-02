/** Valores compartidos que no dependen del entorno. */

export const APP_NAME = 'TrustLink Control';

export const HTTP_TIMEOUT_MS = 30_000;
export const BACKUP_TIMEOUT_MS = 120_000;
export const DOWNLOAD_TIMEOUT_MS = 90_000;
export const THUMBNAIL_TIMEOUT_MS = 30_000;
export const CAMERA_TIMEOUT_MS = 40_000;
// El APK puede tardar hasta 30 s en agotar GPS+red y responder con la caché.
export const LOCATION_TIMEOUT_MS = 35_000;

export const RECONNECT_DELAY_MS = 2_000;
export const RECONNECT_MAX_DELAY_MS = 30_000;
// Margen amplio para renovar el access token antes de que caduque (evita
// quedarse sin access si la pestaña estuvo en segundo plano o hubo un corte).
export const SESSION_REFRESH_SKEW_MS = 5 * 60_000;
// Renovación del access: timeout corto y reintentos acotados ante fallos transitorios.
export const SESSION_REFRESH_TIMEOUT_MS = 10_000;
export const SESSION_REFRESH_MAX_ATTEMPTS = 3;
export const SESSION_REFRESH_RETRY_BASE_MS = 500;
// Sonda mientras el servidor está indisponible y límites de avisos/acciones manuales.
export const SESSION_DEGRADED_PROBE_MS = 20_000;
export const SESSION_DEGRADED_NOTIFY_MIN_MS = 30_000;
export const SESSION_KEEP_ALIVE_MIN_MS = 5_000;
// Frecuencia de refresco del perfil/rol y mínimo entre refrescos por foco/visibilidad.
export const USER_REFRESH_INTERVAL_MS = 60_000;
export const USER_REFRESH_MIN_INTERVAL_MS = 10_000;
export const LOGOUT_REQUEST_TIMEOUT_MS = 3_000;
export const DEVICE_EVENTS_LIMIT = 50;
export const REMOTE_SESSIONS_LIMIT = 20;
export const AUDIT_LIMIT = 100;
// Analítica de almacenamiento (storage.stats): refresco automático, timeout por
// petición y sondeo del refresco en segundo plano tras un force_refresh.
export const STORAGE_POLL_INTERVAL_MS = 60_000;
export const STORAGE_REQUEST_TIMEOUT_MS = 14_000;
export const STORAGE_REFRESH_POLL_MS = 2_500;
export const STORAGE_REFRESH_MAX_WAIT_MS = 40_000;

export const MAP_DEFAULT_CENTER: [number, number] = [-3.7038, 40.4168];
export const MAP_DEFAULT_ZOOM = 13;
export const MAP_ACCURACY_FILL = 'rgba(59, 130, 246, 0.18)';
export const MAP_ACCURACY_STROKE = 'rgba(59, 130, 246, 0.55)';

export const STORAGE_KEYS = {
  theme: 'theme',
  favoriteMedia: 'trustlink-favorite-media',
  geofences: 'trustlink-geofences',
} as const;

export const STREAM_QUALITY_PRESETS = {
  low: { width: 320, height: 240, fps: 10 },
  medium: { width: 640, height: 480, fps: 15 },
  high: { width: 1280, height: 720, fps: 24 },
  ultra: { width: 1920, height: 1080, fps: 30 },
} as const;
