# Observabilidad y errores del panel web

> **Última verificación:** 2027-01-01

## 1. Señales disponibles

| Señal | Dónde | Qué aporta |
|---|---|---|
| Toasts | `lib/notifications.ts` → `components/ui/toast.tsx` | Fachada global `notify.*` / `notifyFromError` de éxito, error, aviso e info en auth, landing, dashboard, admin y sesión. |
| Confirmaciones | `store/confirm.ts`, `app/GlobalConfirmDialog.tsx`, `components/ui/alert-dialog.tsx` | `confirmAction` sustituye `window.confirm` por `AlertDialog` de Base UI. |
| Alertas inline | `components/ui/alert.tsx`, `pages/admin/components/AdminUI.tsx` (`AdminNotice`, `AdminError`) | Errores de formulario y avisos persistentes. |
| Error boundary | `app/ErrorBoundary.tsx` | Captura errores de render; ofrece recargar. |
| Estado de conexión WS | `deviceSocket.onConnection`, `DashboardLayout`/`DesktopStatusIndicators` | Badge/consola de conectado/desconectado. |
| Estados de stream | `useRemoteStream` (`idle/starting/streaming/error`) | Diagnóstico de cámara/pantalla/mic. |
| Evento ICE | `window` `trustlink-ice-state` | Estado ICE en barra de escritorio. |
| `console.debug` WebRTC/WS | `useRemoteStream.ts`, `deviceSocket.ts` | Diagnóstico local en DevTools. |
| `console.info` de sesión | `services/auth/session.ts` | `[session] sesión cerrada (<reason>)` para `offline`, `unauthorized`, `blocked`, `expired`; además `notify.warning('Sesión cerrada', …)`; nunca registra tokens. `offline` ya no se emite ante caída del servidor (`ADR-007`), solo en logout/cierre definitivo. |
| Estado de sesión `online/degraded/restoring` | `services/auth/sessionStatus.ts`, `hooks/useSessionStatus.ts`, `components/auth/SessionStatusBanner.tsx` | Aviso «Servidor no disponible» sin logout + botón «Reintentar ahora»; `lastVerifiedAt`/`lastErrorAt` en memoria. |
| `Spinner` de hidratación/restauración | `ProtectedRoute.tsx`, `AdminGuard.tsx` | Indica que `useAuthHydrated()` aún no resolvió el store persistido o que se está renovando un access caducado con `refreshToken` vigente. |
| Errores de comando | `useDeviceCommand.error`, mensajes de panel | Errores de dispositivo/timeout. |
| Estado de almacenamiento | `useStorageAnalytics` (`loading`, `refreshing`, `error`), avisos inline en `OverviewStoragePanel` (`StorageNotices`) | Error de transporte/suscripción/APK sin convertirlo en `0 B`; estado «En caché»/«Desactualizado»/«Actualizando…» y antigüedad `computed_at`; avisos de `coverage:'partial'`, `partial_media_access`, `warning` de MediaStore y compatibilidad legacy. No emite toasts ni logs propios. |
| Errores admin | `useAdminResource` / `adminError` | Mensaje de API en panel admin. |

No hay logging remoto, Sentry, métricas ni trazas.

## 2. Errores y manejo

| Capa | Comportamiento |
|---|---|
| HTTP 401 | Renovación proactiva o single-flight (hasta 3 intentos ante fallo transitorio, reintento 1 vez de la petición original); si el refresh es rechazado, `terminateSession()` → `/login`. |
| HTTP `403 Cuenta bloqueada` | `terminateSession({ reason: 'blocked', revoke: false })`; se propaga al llamador. |
| HTTP 4xx/5xx | Se propaga al llamador; la vista usa `notifyFromError` y `Alert`/`AdminError` (sin toast genérico en `services/http/client.ts`). |
| Sin red / timeout / `502/503/504` | `markSessionDegraded()` avisa (máx. 1 toast cada 30 s) y conserva tokens; se propaga al llamador y `useSessionSync` sonda la recuperación (`ADR-007`). |
| Evento `offline` del navegador | `useSessionSync` llama a `markSessionDegraded()`; **sin logout**; `online` fuerza `syncUser(true)`. |
| Timeout HTTP | Axios 30 s (`HTTP_TIMEOUT_MS`); refresh 10 s (`SESSION_REFRESH_TIMEOUT_MS`); backup 120 s; import usa axios por defecto salvo override. |
| WS cerrado | `send()` devuelve `false`; `request()` rechaza; reconexión con backoff 2 s → 30 s; `4001/4003` dispara `refreshAccessToken()`. |
| Timeout comando | `request()` rechaza a los 30 s por defecto; algunos comandos usan 40 s, 90 s, etc.; `storage.stats` usa 14 s (`STORAGE_REQUEST_TIMEOUT_MS`). |
| Error de `storage.stats` | `deviceSocket.request` rechaza `type:'error'` o `payload.error` (ignora `payload.code`); `storageErrorMessage` mapea timeout/offline/sin suscripción y conserva el mensaje literal de APK/servidor; sin `stats` muestra error y nunca `0 B`; con datos previos conserva y avisa «No se pudo actualizar: …». `AbortError` se ignora. | No aplica (sin toast). |
| `available:false` / `query_available:false` en `storage.stats` | Se resuelve como respuesta normal si no trae `payload.error`: `available:false` pinta `warning`/genérico sin barra; `available:true` + `query_available:false` pinta `StatFs` y `warning` con categorías `—`. | Sin convertir a `0 B`. |
| Render crash | `ErrorBoundary` muestra fallback. |
| Permisos/captura | Eventos `stream.consent_required`/errores de APK se muestran como texto. |

## 3. Timeouts y reintentos

| Operación | Valor | Reintento |
|---|---:|---|
| HTTP normal | 30 s | 1 reintento solo tras refresh 401 (proactivo o single-flight). |
| Refresh `/api/auth/refresh` | 10 s (`SESSION_REFRESH_TIMEOUT_MS`) | Hasta 3 intentos (`SESSION_REFRESH_MAX_ATTEMPTS`) con backoff 500 ms/1 s ante fallo transitorio, sin borrar tokens; single-flight por pestaña. |
| Logout / revoke | 3 s (`LOGOUT_REQUEST_TIMEOUT_MS`) | No; best-effort sin red. |
| Refresco de usuario `/api/auth/me` | 60 s (`USER_REFRESH_INTERVAL_MS`), 20 s (`SESSION_DEGRADED_PROBE_MS`) si `degraded`; mínimo 10 s por foco/visibilidad | No; ante fallo manda el interceptor. |
| Renovación programada del access | `expiresAt - 5 min` (`SESSION_REFRESH_SKEW_MS`) + foco/visibilidad/`pageshow` | Single-flight; reanudada por sonda `degraded`. |
| Acción «Renovar sesión» | Throttle 5 s (`SESSION_KEEP_ALIVE_MIN_MS`) | No; `ensureFreshToken()` + `/api/auth/me`. |
| Backup BD | 120 s | No. |
| Descarga/lectura archivo | 90 s | No. |
| Miniatura | 30 s | No. |
| Cámara foto | 40 s | No. |
| Ubicación | 35 s (cliente), 20 s (param APK get) | No. |
| Comando WS por defecto | 30 s | No. |
| `storage.stats` (web) | 14 s (`STORAGE_REQUEST_TIMEOUT_MS`) | No; consulta automática cada 60 s (`STORAGE_POLL_INTERVAL_MS`) solo con pestaña visible y al volver a visible; botón «Actualizar»: `force_refresh:true` + sondeo cada 2,5 s (`STORAGE_REFRESH_POLL_MS`) con tope de 40 s (`STORAGE_REFRESH_MAX_WAIT_MS`), sin sondeo si la respuesta no trae `refreshing`. |
| Mensajes (`useDeviceMessages`) | 40 s | No. |
| WS reconnect | 2 s → 30 s exponencial (`RECONNECT_DELAY_MS`, `RECONNECT_MAX_DELAY_MS`) | Infinito mientras `reconnect=true`; `4001/4003` solicita refresh antes de reconectar. |
| Watchdog stream | cada 2 s; cutoff 12 s / 10 s | 1 reintento a 900 ms. |
| Answer WebRTC | 15 s | 1 reintento del stream por `failStream`. |

## 4. Diagnóstico práctico

- DevTools Console: filtrar `[ws]` / `[webrtc]` / `[session]`.
- Network: comprobar `/api/*`, `/api/auth/me`, `/api/auth/logout`, `/ws/signal` (101), `/api/webrtc/ice`.
- Application/Storage: revisar claves `trustlink-*` y legacy `airdroid-*`.
- Si el panel queda en login: revisar el `reason` de `[session] sesión cerrada (...)`, `trustlink-auth-v1` (`expiresAt`, `refreshToken`) y la respuesta de `/api/auth/refresh`. Un servidor caído ya **no** cierra la sesión: muestra el banner «Servidor no disponible» (`degraded`); si se cierra, hubo un `401/403` definitivo, logout o regeneración de `JWT_*_SECRET` en el despliegue del servidor (`ADR-007`, `W-S18`).
- Si no llegan comandos: revisar badge WS, token, suscripción al `device_id` correcto.
- Si almacenamiento queda vacío o con aviso: revisar badge WS, `device_id` seleccionado y suscripción activa (la crea `useDeviceFacts`); el mensaje literal de error (`No estás suscrito…`, `El dispositivo está desconectado`, timeout de 14 s, `payload.error` de la APK) y, en el panel, `En caché`/`Desactualizado`/`Actualizando…`, `warning` de MediaStore (`query_available:false`), `coverage:'partial'` o aviso de APK legacy. La rama de error de `deviceSocket.request` no muestra `payload.code` (solo mensaje).
- Si WebRTC no muestra vídeo: revisar ICE state, answer timeout, `stream.consent_required`, TURN del servidor.

## 5. Brechas

- No hay correlación de logs cliente/servidor por request ID.
- El token va en URL de WS/range y puede aparecer en logs.
- Los errores se pierden al recargar (no hay persistencia de diagnóstico).
- `console.debug` en producción puede exponer metadatos de señalización.
- `deviceSocket.request` ignora `payload.code` (deuda #48 del servidor): los errores de `storage.stats` se muestran por `payload.message`/`payload.error`; `useStorageAnalytics` no llama a `useDeviceMessages`, así que no dispara el toast/redirección global de `access_expired`/`admin_access_required` (solo muestra el mensaje en la tarjeta).