# Observabilidad y errores del panel web

> **Última verificación:** 2026-12-15

## 1. Señales disponibles

| Señal | Dónde | Qué aporta |
|---|---|---|
| Toasts | `components/ui/toast.tsx` | Feedback de éxito/error al usuario. |
| Error boundary | `app/ErrorBoundary.tsx` | Captura errores de render; ofrece recargar. |
| Estado de conexión WS | `deviceSocket.onConnection`, `DashboardLayout`/`DesktopStatusIndicators` | Badge/consola de conectado/desconectado. |
| Estados de stream | `useRemoteStream` (`idle/starting/streaming/error`) | Diagnóstico de cámara/pantalla/mic. |
| Evento ICE | `window` `trustlink-ice-state` | Estado ICE en barra de escritorio. |
| `console.debug` WebRTC/WS | `useRemoteStream.ts`, `deviceSocket.ts` | Diagnóstico local en DevTools. |
| Errores de comando | `useDeviceCommand.error`, mensajes de panel | Errores de dispositivo/timeout. |
| Errores admin | `useAdminResource` / `adminError` | Mensaje de API en panel admin. |

No hay logging remoto, Sentry, métricas ni trazas.

## 2. Errores y manejo

| Capa | Comportamiento |
|---|---|
| HTTP 401 | Interceptor intenta refresh una vez; si falla hace logout y va a `/login`. |
| HTTP 403/4xx/5xx | Se propaga al llamador; UI muestra mensaje o toast. |
| Timeout HTTP | Axios 30 s (`HTTP_TIMEOUT_MS`); backup 120 s; import usa axios por defecto salvo override. |
| WS cerrado | `send()` devuelve `false`; `request()` rechaza; reconexión cada 2 s. |
| Timeout comando | `request()` rechaza a los 30 s por defecto; algunos comandos usan 40 s, 90 s, etc. |
| Render crash | `ErrorBoundary` muestra fallback. |
| Permisos/captura | Eventos `stream.consent_required`/errores de APK se muestran como texto. |

## 3. Timeouts y reintentos

| Operación | Valor | Reintento |
|---|---:|---|
| HTTP normal | 30 s | 1 reintento solo tras refresh 401. |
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

- DevTools Console: filtrar `[ws]` / `[webrtc]`.
- Network: comprobar `/api/*`, `/ws/signal` (101), `/api/webrtc/ice`.
- Application/Storage: revisar claves `trustlink-*` y legacy `airdroid-*`.
- Si el panel queda en login en bucle: revisar `trustlink-auth-v1` y respuesta de `/api/auth/refresh`.
- Si no llegan comandos: revisar badge WS, token, suscripción al `device_id` correcto.
- Si WebRTC no muestra vídeo: revisar ICE state, answer timeout, `stream.consent_required`, TURN del servidor.

## 5. Brechas

- No hay correlación de logs cliente/servidor por request ID.
- El token va en URL de WS/range y puede aparecer en logs.
- Los errores se pierden al recargar (no hay persistencia de diagnóstico).
- `console.debug` en producción puede exponer metadatos de señalización.