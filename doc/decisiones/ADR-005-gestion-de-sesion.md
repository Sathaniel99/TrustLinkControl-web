# ADR-005 - Gestión de sesión en cliente y desconexión ante servidor caído

- **Estado:** Parcialmente supersedida por `ADR-007-sesion-resiliente.md` (punto 5)
- **Fecha:** 2026-12-24
- **Ámbito:** `TrustLinkControl-web`

## Contexto

El panel guardaba usuario y tokens en `trustlink-auth-v1`, pero no registraba caducidad,
no refrescaba el perfil sin recargar la página y no cerraba la sesión cuando el servidor
dejaba de responder: la UI podía mostrar datos en caché como si la sesión siguiera activa.
El servidor ya expone `expires_in` en `/api/auth/login`, `/api/auth/register` y
`/api/auth/refresh`, además de `GET /api/auth/me` y `POST /api/auth/logout`.

## Decisión

1. **Caducidad local:** `computeExpiresAt` (`src/store/auth.ts`) calcula `expiresAt` desde
   `expires_in` o, si falta, desde el claim `exp` del JWT. `isAuthed()` exige token y
   `expiresAt > Date.now()`; `isTokenExpiringSoon()` usa `SESSION_REFRESH_SKEW_MS` (60 s).
   `merge` del persist conserva compatibilidad con sesiones previas sin `expiresAt`.
2. **Refresco proactivo y single-flight:** `src/services/http/client.ts` renueva antes de
   caducar en el interceptor de request y comparte una única promesa `refreshing` ante
   varios `401`. Tras renovar, reintenta la petición y llama a `deviceSocket.reopen()`/`connect()`.
3. **Sincronización viva del usuario:** `useSessionSync()` (montado en `src/app/Providers.tsx`)
   usa `useSyncExternalStore` sobre `useAuthStore.persist` para la hidratación y llama a
   `me()` al arrancar, al recuperar foco/visibilidad/red, por temporizador
   (`USER_REFRESH_INTERVAL_MS`, 60 s) y ante cambios de token. El perfil/rol/plan se
   actualiza sin recargar la página; los eventos `storage` de `trustlink-auth-v1`
   sincronizan login/logout entre pestañas.
4. **Terminación centralizada:** `terminateSession()` (`src/services/auth/session.ts`) es la
   única fachada de cierre: cierra el WS, limpia el store y las claves
   `trustlink-session-*` del dispositivo, revoca el refresh token en
   `POST /api/auth/logout` de forma best-effort (solo si hay red) y redirige a `/login`
   mediante `goToLogin()` (`src/services/auth/redirect.ts`). Un guard `terminating`
   evita reentradas y `resetSessionTermination()` permite un nuevo login sin recargar.
5. **Servidor inalcanzable = desconectar (SUPERSEDIDA por ADR-007, 2026-12-28):** los
   puntos 1–4 siguen vigentes; la desconexión ante `502/503/504`, sin red o evento
   `offline` se sustituyó por aviso `degraded` sin logout y reintentos automáticos.
   Solo `401` de refresh revocado/expirado y `403 Cuenta bloqueada` cierran sesión.

## Consecuencias

**Positivas**
- El usuario ve cambios de perfil/rol/plan sin recargar y la sesión se sincroniza entre pestañas.
- No se muestran datos obsoletos como sesión activa cuando el servidor no está en línea.
- Todos los logout (menú de usuario, layout admin, interceptor, eventos de red) comparten una sola fachada.
- Cobertura automatizada en `src/test/authSession.test.ts` y `src/test/httpClientSession.test.ts`.

**Negativas / riesgos**
- Sigue habiendo tokens en `localStorage` y token en query de WS/Range (deuda P0 vigente).
- Cookies HttpOnly/BFF requieren cambios de servidor y se posponen; esta ADR no los sustituye.
- ~~Un servidor caído provoca cierre de sesión y nueva autenticación al recuperarse.~~
  Revertido por `ADR-007`: ahora avisa y mantiene la sesión hasta recuperar el servidor
  o hasta un rechazo definitivo del refresh.

## Alternativas consideradas

- **Solo cookies HttpOnly/BFF:** más seguro, pero exige backend y despliegue nuevos.
- **Mantener sesión cacheada offline:** evita fricción, pero contradice el requisito de
  desconectar al usuario si el servidor no está en línea.
- **Polling de `/api/auth/me` sin eventos de foco/red:** detecta cambios más tarde y no
  sincroniza pestañas con la misma rapidez.
