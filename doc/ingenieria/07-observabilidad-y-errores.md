# Observabilidad y errores del panel web

> **Última verificación:** 2026-12-25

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
| `console.info` de sesión | `services/auth/session.ts` | `[session] sesión cerrada (<reason>)` para `offline`, `unauthorized`, `blocked`, `expired`; además `notify.warning('Sesión cerrada', …)`; nunca registra tokens. |
| `Spinner` de hidratación | `ProtectedRoute.tsx`, `AdminGuard.tsx` | Indica que `useAuthHydrated()` aún no resolvió el store persistido. |
| Errores de comando | `useDeviceCommand.error`, mensajes de panel | Errores de dispositivo/timeout. |
| Errores admin | `useAdminResource` / `adminError` | Mensaje de API en panel admin. |

No hay logging remoto, Sentry, métricas ni trazas.

## 2. Errores y manejo

| Capa | Comportamiento |
|---|---|
| HTTP 401 | Refresh proactivo o single-flight; reintento 1 vez; si falla, `terminateSession()` → `/login`. |
| HTTP `403 Cuenta bloqueada` | `terminateSession({ reason: 'blocked', revoke: false })`; se propaga al llamador. |
| HTTP 4xx/5xx | Se propaga al llamador; la vista usa `notifyFromError` y `Alert`/`AdminError` (sin toast genérico en `services/http/client.ts`). |
| Sin red / timeout / `502/503/504` | `terminateSession({ reason: 'offline', revoke: false })`; se propaga al llamador. |
| Evento `offline` del navegador | `useSessionSync` cierra la sesión sin revoke y redirige a `/login`. |
| Timeout HTTP | Axios 30 s (`HTTP_TIMEOUT_MS`); backup 120 s; import usa axios por defecto salvo override. |
| WS cerrado | `send()` devuelve `false`; `request()` rechaza; reconexión cada 2 s. |
| Timeout comando | `request()` rechaza a los 30 s por defecto; algunos comandos usan 40 s, 90 s, etc. |
| Render crash | `ErrorBoundary` muestra fallback. |
| Permisos/captura | Eventos `stream.consent_required`/errores de APK se muestran como texto. |

## 3. Timeouts y reintentos

| Operación | Valor | Reintento |
|---|---:|---|
| HTTP normal | 30 s | 1 reintento solo tras refresh 401 (proactivo o single-flight). |
| Logout / revoke | 3 s (`LOGOUT_REQUEST_TIMEOUT_MS`) | No; best-effort sin red. |
| Refresco de usuario `/api/auth/me` | 60 s (`USER_REFRESH_INTERVAL_MS`); mínimo 10 s por foco/visibilidad | No; ante fallo manda el interceptor. |
| Backup BD | 120 s | No. |
| Descarga/lectura archivo | 90 s | No. |
| Miniatura | 30 s | No. |
| Cámara foto | 40 s | No. |
| Ubicación | 35 s (cliente), 20 s (param APK get) | No. |
| Comando WS por defecto | 30 s | No. |
| Mensajes (`useDeviceMessages`) | 40 s | No. |
| WS reconnect | 2 s fijo | Infinito mientras `reconnect=true`. |
| Watchdog stream | cada 2 s; cutoff 12 s / 10 s | 1 reintento a 900 ms. |
| Answer WebRTC | 15 s | 1 reintento del stream por `failStream`. |

## 4. Diagnóstico práctico

- DevTools Console: filtrar `[ws]` / `[webrtc]` / `[session]`.
- Network: comprobar `/api/*`, `/api/auth/me`, `/api/auth/logout`, `/ws/signal` (101), `/api/webrtc/ice`.
- Application/Storage: revisar claves `trustlink-*` y legacy `airdroid-*`.
- Si el panel queda en login en bucle: revisar `trustlink-auth-v1` (`expiresAt`), respuesta de `/api/auth/refresh` y disponibilidad del servidor; un servidor caído cierra la sesión por diseño (`W-S18`).
- Si no llegan comandos: revisar badge WS, token, suscripción al `device_id` correcto.
- Si WebRTC no muestra vídeo: revisar ICE state, answer timeout, `stream.consent_required`, TURN del servidor.

## 5. Brechas

- No hay correlación de logs cliente/servidor por request ID.
- El token va en URL de WS/range y puede aparecer en logs.
- Los errores se pierden al recargar (no hay persistencia de diagnóstico).
- `console.debug` en producción puede exponer metadatos de señalización.