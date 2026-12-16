# Reglas de negocio verificables del panel web

> **Última verificación:** 2026-12-15

## Sesión y roles

| Regla | Evidencia |
|---|---|
| Sin `token` en el store no se abre ninguna ruta protegida; se redirige a `/login`. | `src/app/guards/ProtectedRoute.tsx` |
| `/admin` exige `user.role === 'admin'`; si no, vuelve a `/dashboard`. | `src/app/guards/AdminGuard.tsx` |
| El store de auth guarda `user`, `token` y `refreshToken` en `trustlink-auth-v1`; `user.role` es opcional por compatibilidad con sesiones antiguas. | `src/store/auth.ts` |
| `logout()` limpia la sesión; el interceptor HTTP también la limpia si el refresh falla. | `src/store/auth.ts`, `src/services/http/client.ts` |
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
| Las acciones destructivas piden `window.confirm` antes de ejecutarse. | `AdminUsers.tsx`, `AdminDevices.tsx`, `AdminSessions.tsx`, `AdminDatabase.tsx` |
| La consola SQL permite SELECT/EXPLAIN de solo lectura; cualquier mutación exige confirmación. | `src/pages/admin/components/AdminDatabaseSqlConsole.tsx` |
| El panel describe los cambios de plan/bloqueo como guardados en SQLite y efectivos en la siguiente petición. | `src/pages/admin/pages/AdminOverview.tsx` |
| La configuración mostrada excluye valores sensibles (solo lectura). | `src/pages/admin/pages/AdminConfig.tsx` |

## Límites y advertencias

- El Panel no promete control parental efectivo en Tiempo/Web: está marcado
  como **Local** en `flujos/NEGOCIO.md` (`W-B18`).
- `is_pro` solo cambia la presentación del plan; no desbloquea backend.
- El uso de cámara, micrófono, SMS y ubicación exige permisos concedidos en el
  teléfono y una sesión remota válida.
