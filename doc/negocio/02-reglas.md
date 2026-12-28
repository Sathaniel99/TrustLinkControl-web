# Reglas de negocio verificables del panel web

> **Última verificación:** 2026-12-28

## Sesión y roles

| Regla | Evidencia |
|---|---|
| Sin `token` vigente (`expiresAt > Date.now()`) y sin `refreshToken` no se abre ninguna ruta protegida; se redirige a `/login`. Si el access caducó pero hay `refreshToken`, se muestra `Spinner` y `ensureFreshToken()` renueva sin redirigir. Mientras el store persistido se hidrata se muestra `Spinner`, no un redirect prematuro. | `src/app/guards/ProtectedRoute.tsx`, `src/store/auth.ts` (`isAuthed`), `src/services/http/client.ts` (`ensureFreshToken`), `src/hooks/useSessionSync.ts` (`useAuthHydrated`) |
| `/admin` exige `user.role === 'admin'`; si no, vuelve a `/dashboard`. El rol se refresca sin recargar la página. | `src/app/guards/AdminGuard.tsx`, `src/hooks/useSessionSync.ts` |
| El store de auth guarda `user`, `token`, `refreshToken` y `expiresAt` en `trustlink-auth-v1`; `user.role` es opcional por compatibilidad con sesiones antiguas y `expiresAt` se calcula desde `expires_in` o el claim `exp` del JWT. | `src/store/auth.ts` (`computeExpiresAt`, `merge`) |
| Todo cierre de sesión definitivo pasa por `terminateSession()`: cierra el WS, borra `trustlink-session-*`, revoca el refresh en `/api/auth/logout` si hay red y redirige a `/login`. | `src/services/auth/session.ts`, `src/services/auth/redirect.ts` |
| Si el servidor no está en línea (sin respuesta, timeout, `502/503/504` o evento `offline`), se avisa con estado `degraded` y se **conserva la sesión**, reintentando automáticamente (20 s) sin logout; el refresh transitorio reintenta hasta 3 veces sin borrar tokens. Solo un refresh rechazado (`401` revocado/expirado) o `403 Cuenta bloqueada` cierra la sesión. | `ADR-007`, `src/services/http/client.ts`, `src/services/auth/sessionStatus.ts`, `src/hooks/useSessionSync.ts`, `src/components/auth/SessionStatusBanner.tsx` |
| El access se renueva proactivamente con 5 min de margen (`SESSION_REFRESH_SKEW_MS`), con temporizador dedicado y refuerzo en foco/visibilidad/`pageshow`; el perfil/rol/plan se actualiza desde `/api/auth/me` al arrancar, al volver a la pestaña, al recuperar la red, cada 60 s (20 s si `degraded`) y ante cambios de token; los eventos `storage` sincronizan login/logout entre pestañas. | `src/config/constants.ts`, `src/hooks/useSessionSync.ts`, `src/app/Providers.tsx` |
| «Renovar sesión» (`sessionKeepAlive`) ejecuta `ensureFreshToken()` + `/api/auth/me` bajo demanda y confirma el estado al usuario, sin ampliar el TTL del servidor ni añadir endpoints. | `src/services/auth/keepAlive.ts`, `src/components/dashboard/DashboardUserMenu.tsx`, `src/components/auth/SessionStatusBanner.tsx` |
| El WS conserva las suscripciones al renovar el token; un cierre `4001/4003` dispara `refreshAccessToken()` antes de reconectar y nunca cierra la sesión por sí solo. | `src/services/realtime/deviceSocket.ts`, `src/hooks/useSessionSync.ts` (`onAuthRequired`) |
| `changePassword` guarda el nuevo par de tokens con `setSession`; la sesión actual sigue activa. | `src/pages/dashboard/pages/Profile.tsx` |

## Dispositivos

| Regla | Evidencia |
|---|---|
| El identificador de URL es `devices.id` (UUID del servidor), no `device_id` (`AND-…`). | `src/app/route-paths.ts`, `src/lib/endpoints.ts` |
| `renameDevice` y `setMinor` solo actualizan el store si el servidor responde OK. | `src/store/devices.ts` |
| La revocación del tutor usa `POST /api/devices/:id/revoke`. | `src/services/devices/devicesService.ts` |
| Un dispositivo con más de 2 minutos sin señal se considera obsoleto y se bloquea el envío de comandos. | `src/pages/dashboard/hooks/useStaleDevice.ts` |
| Se puede enviar un comando solo si el dispositivo está online y el WS está conectado (`canSend`). | `src/pages/dashboard/Device.tsx` |

## Acceso administrativo auditado

| Regla | Evidencia |
|---|---|
| El administrador elige motivo de `verificacion_menor`, `incidente_seguridad` o `soporte_tecnico` y escribe una nota. | `src/pages/admin/pages/AdminDevices.tsx`, `src/types/admin.ts` |
| El escritorio lee `?access_session=`, `?expires=` y `?reason=` de la URL para mostrar `AdminAccessBanner`. | `src/pages/dashboard/Device.tsx` |
| Si llega un `error` con código `access_expired` o `admin_access_required`, se marca caducado y vuelve a `/admin/devices`. | `src/pages/dashboard/Device.tsx` |
| Con sesión de administrador no se puede alternar `is_minor` (`canManageMinor={!accessSessionId}`). | `src/pages/dashboard/Device.tsx` |
| «Finalizar acceso» llama a `POST /api/admin/devices/:id/access/:sessionId/end` y navega de vuelta aunque el servidor ya haya expirado la sesión. | `src/pages/dashboard/Device.tsx`, `src/services/admin/adminService.ts` |

## Estado familiar local

| Regla | Evidencia |
|---|---|
| Los ajustes por dispositivo se guardan en `trustlink-family-v1`; no hay endpoint para ellos. | `src/store/family.ts` |
| Valores por defecto: 180 min/día, `homeworkMode`, `bedtimeMode`, `safeSearch`, `newApps`, `webRequests` en `true`; `locationSharing` y `storageAccess` en `false`. | `src/store/family.ts` (`defaults`) |
| `seedActivity` y `seedRequests` devuelven listas vacías: no hay datos de ejemplo. | `src/store/family.ts` |
| `dailyLimitMinutes` se mueve entre 60 y 360 en pasos de 15; cambiarlo solo escribe en el store y añade actividad local. | `src/pages/dashboard/pages/time.tsx` |
| Las solicitudes web se sintetizan desde eventos del dispositivo cuyo tipo/detail coincide con web/sitio/url; aprobarlas o rechazarlas no envía nada a la APK. | `src/pages/dashboard/pages/web.tsx` |
| Crear/invitar miembros y comprar Pro son vistas previas con toast informativo. | `src/pages/dashboard/pages/Profile.tsx` |
| Los datos locales/preview del dashboard y sus variantes llevan el distintivo «Datos de prueba» (`src/components/dashboard/MockDataBadge.tsx`); nunca se aplica a dispositivos/presencia, uso/almacenamiento reales, eventos del servidor ni identidad/cuenta. | `src/pages/dashboard/pages/{OverviewSection,Time,Web,Storage,Activity,Devices,Profile}.tsx` |

## Preferencias y tema

| Regla | Evidencia |
|---|---|
| El tema se guarda en `trustlink-theme` y se aplica a `data-theme` y a la clase `dark` del `<html>`. | `src/store/theme.ts`, `index.html` |
| Las preferencias de paneles usan `usePersistentState` con claves `trustlink.ui.*`; se lee primero la clave legacy `airdroid.*` cuando existe. | `src/hooks/usePersistentState.ts` |
| Cámara, transmisión y micrófono son aplicaciones exclusivas en el escritorio. | `src/pages/dashboard/lib/device-desktop.ts` |
| Los favoritos multimedia se guardan por dispositivo en el estado familiar local. | `src/pages/dashboard/pages/storage.tsx` |

## Administración

| Regla | Evidencia |
|---|---|
| Las acciones destructivas o sensibles piden confirmación con `confirmAction` (`AlertDialog` global de shadcn), nunca `window.confirm`. | `src/store/confirm.ts`, `src/app/GlobalConfirmDialog.tsx`, `AdminUsers.tsx`, `AdminDevices.tsx`, `AdminSessions.tsx`, `Devices.tsx`, `FileBrowser.tsx`, `device-utils.ts` |
| El alta de usuarios desde `/admin/users` envía `POST /api/admin/users`; el `parent_id` lo genera únicamente el servidor y se muestra al admin una sola vez en un `AdminNotice` + `CodeDisplay`. | `src/pages/admin/components/AdminCreateUserDialog.tsx`, `src/pages/admin/pages/AdminUsers.tsx`, servidor `src/routes/admin.ts` (S-B10) |
| La consola SQL permite SELECT/EXPLAIN de solo lectura; cualquier mutación exige confirmación. | `src/pages/admin/components/AdminDatabaseSqlConsole.tsx` |
| El panel describe los cambios de plan/bloqueo como guardados en SQLite y efectivos en la siguiente petición. | `src/pages/admin/pages/AdminOverview.tsx` |
| La configuración mostrada excluye valores sensibles (solo lectura). | `src/pages/admin/pages/AdminConfig.tsx` |

## Límites y advertencias

- El Panel no promete control parental efectivo en Tiempo/Web: está marcado
  como **Local** en `flujos/NEGOCIO.md` (`W-B18`).
- `is_pro` solo cambia la presentación del plan; no desbloquea backend.
- El uso de cámara, micrófono, SMS y ubicación exige permisos concedidos en el
  teléfono y una sesión remota válida.
