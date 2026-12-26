# Seguridad y permisos del panel web

> **Última verificación:** 2026-12-24
> La seguridad real la aplica el servidor. El panel implementa controles de UX
> (guardas, ocultación de rutas) y manejo de sesión.

## 1. Autenticación

- Login/registro por REST (`/api/auth/login`, `/api/auth/register`), propagando `expires_in` a `computeExpiresAt`.
- El access token y `expiresAt` se guardan en Zustand persistido (`trustlink-auth-v1`) y el token se envía como `Authorization: Bearer`.
- El refresh token también se guarda en `localStorage` (en claro) y se usa solo en `POST /api/auth/refresh`.
- El refresh **no rota** el refresh token; `setTokens` reemplaza el access token y `expiresAt`.
- Ante `401` se renueva una sola vez (single-flight) y se reintenta; si falla, si la cuenta está bloqueada (`403 Cuenta bloqueada`) o si el servidor no responde (sin red, timeout, `502/503/504`), `terminateSession()` cierra la sesión y redirige a `/login`.
- `terminateSession()` revoca el refresh token en `POST /api/auth/logout` de forma best-effort cuando hay conectividad (no reintenta si `offline`).

## 2. Autorización en UI

| Control | Implementación | Límite |
|---|---|---|
| Ruta privada | `ProtectedRoute` espera hidratación (`useAuthHydrated`) y exige `isAuthed()` (token + `expiresAt` vigente). | No valida la firma del token; el servidor confirma. |
| Ruta admin | `AdminGuard` exige `user.role === 'admin'`, refrescado por `useSessionSync` desde `/api/auth/me`. | Confía en el último estado local; el servidor confirma con `403`. |
| Acceso admin a dispositivo | `access_session_id` en URL + endpoints con `accessSessionId`. | Solo funciona si el servidor emitió la sesión. |
| Revocación visual | Botones llaman API; no ocultan por permiso fino. | El servidor decide. |

No hay control de permisos por capacidad en el cliente (solo admin/usuario). La UI puede mostrar acciones que luego fallen con `401/403`.

## 3. Secretos y datos sensibles

**No deben publicarse ni commitearse:**
- `.env` con valores reales.
- Tokens de usuario, refresh tokens, JWT.
- Datos personales (emails, nombres, Parent IDs reales, mensajes, ubicación, archivos).
- Dumps/capturas con sesiones reales.

**Notas:**
- Las variables `VITE_*` se incrustan en el bundle: nunca poner secretos.
- `fileRangeUrl` pone el token en query (`?token=`) para que `<video>/<audio>` pueda cargar; esto expone el token en historial del navegador y potencialmente en logs del servidor/proxy.
- `deviceSocket` también envía el token en la URL del WebSocket (`?token=`).
- No hay cookies de sesión; el riesgo CSRF es bajo, pero el riesgo de robo de token en XSS/localStorage es real.

## 4. Permisos del dispositivo (representados, no otorgados por web)

La web envía comandos, pero los permisos Android los concede la APK en el teléfono:
- Cámara, micrófono, almacenamiento, SMS, contactos, llamadas, ubicación, notificaciones, accesibilidad/captura de pantalla según APK.
- El panel muestra avisos como `stream.consent_required` cuando la APK no tiene consentimiento.

## 5. CORS / origen

- En desarrollo, Vite hace proxy de `/api` y `/ws`; el navegador ve mismo origen.
- En producción, `env.ts` ignora `VITE_API_BASE/WS_BASE` localhost y usa el origen actual o valores explícitos.
- CORS real lo configura el servidor (`CORS_ORIGINS`).

## 6. Datos locales y privacidad

- `localStorage` guarda sesión, IDs de dispositivos, ajustes familiares locales y preferencias de UI.
- La migración `airdroid*` → `trustlink*` copia y elimina claves legacy.
- Al cerrar sesión (`terminateSession`) se borran la sesión auth y las claves `trustlink-session-*`, pero no las preferencias de UI/familia/dispositivos.
- `ErrorBoundary` y toasts no envían telemetría externa.

## 7. Brechas de seguridad conocidas

| # | Brecha | Impacto | Mitigación actual |
|---|---|---|---|
| 1 | Tokens en `localStorage` y en query (`Range`/WS). | Exposición ante XSS/logs. | No hay secretos en VITE; refresh compartido; usar HTTPS/WSS. Cookies HttpOnly/BFF quedan en `ADR-005`. |
| 2 | `revoke: false` en cierres por servidor caído. | El refresh local ya se borró; la sesión del servidor se revoca al expirar o en logout explícito. | `terminateSession` llama a `/api/auth/logout` en logout voluntario; no reintenta sin red. |
| 3 | `AdminGuard` mira estado local, pero se refresca vía `/api/auth/me`. | UI engañosa durante la ventana de refresco si el rol cambió. | El servidor devuelve 403 y se cierra la sesión si es bloqueo. |
| 4 | Sin CSP definida por la web (la sirve el backend). | Depende del backend. | Ver servidor. |
| 5 | Sin confirmación fuerte para acciones sensibles en algunas rutas. | Borrado/revocación accidental. | Algunas acciones usan `confirm()`. |
| 6 | `api.apkDownloadUrl()` construye URL sin auth; `/api/download/apk` es público por diseño del servidor. | Descarga pública de APK. | Esperado. |
| 7 | Datos familiares locales pueden contener información sensible del menor. | Exposición local en navegador compartido. | Limpiar perfil/navegador. |

## 8. Reglas para cambios

- No guardar secretos en stores ni en `VITE_*`.
- No añadir rutas admin sin guarda y sin manejo de `403`.
- No registrar tokens, payloads de archivos, SMS, ubicación ni datos personales en consola.
- Si se cambia auth/refresh/storage, actualizar `W-S03/W-S04/W-S18`, `ADR-005` y este documento.