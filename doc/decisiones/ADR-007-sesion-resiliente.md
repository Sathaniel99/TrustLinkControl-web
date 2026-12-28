# ADR-007 - Sesión resiliente: renovación proactiva y aviso sin desconexión ante servidor caído

- **Estado:** Aceptada
- **Fecha:** 2026-12-28
- **Ámbito:** `TrustLinkControl-web`
- **Supersede:** punto 5 de `ADR-005-gestion-de-sesion.md` («Servidor inalcanzable = desconectar»)

## Contexto

Con `ADR-005` el panel cerraba la sesión ante el primer error sin respuesta, timeout o
`502/503/504`, y ante el evento `offline` del navegador. En uso real esto producía
desconexiones frecuentes: un corte breve de red, un reinicio del servidor o un único
gateway caído borraba `trustlink-auth-v1` y obligaba a volver a iniciar sesión aunque el
refresh token (30 días en `TrustLinkControl-server`) seguiría válido.

Además existían dos debilidades en la renovación:

- `SESSION_REFRESH_SKEW_MS` era 60 s, igual que `USER_REFRESH_INTERVAL_MS`, sin margen
  ante un timeout de 30 s o una pestaña en segundo plano con timers limitados.
- `isAuthed()` (`src/store/auth.ts`) solo mide la vigencia del access token (30 min);
  `ProtectedRoute.tsx`, `ensureFreshToken()` y `syncUser()` redirigían o abandonaban la
  recuperación cuando `expiresAt` había pasado, sin intentar el refresh válido.
- `deviceSocket.reopen()` limpiaba las suscripciones en cada renovación y `onclose` con
  código `4001/4003` reintentaba cada 2 s con el mismo access caducado.

El servidor (`TrustLinkControl-server`) no cambia: sigue siendo la autoridad y sigue
emitiendo access de 30 min y refresh de 30 días sin rotación.

## Decisión

1. **Servidor inalcanzable ≠ logout:** `isServerUnavailable` en
   `src/services/http/client.ts` y `onOffline` en `src/hooks/useSessionSync.ts` marcan
   el estado `degraded` y emiten un aviso limitado (`markSessionDegraded`,
   `src/services/auth/sessionStatus.ts`), conservando tokens y suscripciones. Un banner
   global (`src/components/auth/SessionStatusBanner.tsx`) ofrece «Reintentar ahora».
   `terminateSession()` queda reservado a logout voluntario y rechazos definitivos
   (`401` de refresh revocado/expirado, `403 Cuenta bloqueada`).
2. **Estado de conectividad en memoria:** `sessionStatus.ts` expone
   `online | degraded | restoring`, `lastVerifiedAt` y `lastErrorAt` mediante
   `useSyncExternalStore` (`src/hooks/useSessionStatus.ts`). No añade claves a
   `localStorage`; se reinicia en `terminateSession()`.
3. **Renovación proactiva amplia:** `SESSION_REFRESH_SKEW_MS = 5 min`,
   `SESSION_REFRESH_TIMEOUT_MS = 10 s`, `SESSION_REFRESH_MAX_ATTEMPTS = 3` con backoff
   exponencial corto ante fallos transitorios (sin borrar el refresh), programación
   dedicada desde `expiresAt - skew` y refuerzo en `visibilitychange`/`focus`/`pageshow`.
   Mientras está `degraded` se sonda cada `SESSION_DEGRADED_PROBE_MS` (20 s).
4. **Access caducado con refresh vigente no es logout:** `ensureFreshToken()` y
   `syncUser()` renuevan aunque `expiresAt` haya pasado; `ProtectedRoute.tsx` muestra
   el `Spinner` mientras exista `refreshToken` y solo redirige a `/login` cuando
   `terminateSession()` lo elimina.
5. **WS coherente con la renovación:** `deviceSocket.reopen()` conserva
   `subscribed`/`subscribeRefs` (solo `close()` los limpia), `connect()` sustituye el
   socket cuando cambia el token y `onAuthRequired` dispara `refreshAccessToken()` ante
   cierre `4001/4003`; la reconexión usa backoff exponencial acotado
   (`RECONNECT_MAX_DELAY_MS = 30 s`).
6. **Acción manual «Renovar sesión»:** `sessionKeepAlive()`
   (`src/services/auth/keepAlive.ts`) llama a `ensureFreshToken()` + `/api/auth/me`,
   con throttling `SESSION_KEEP_ALIVE_MIN_MS` (5 s). Se ofrece en
   `src/components/dashboard/DashboardUserMenu.tsx` y en el banner de servidor caído.
   No crea endpoints ni amplía la superficie de tokens.

## Consecuencias

**Positivas**
- Un corte breve de red o un 503 aislado ya no obliga a reautenticarse.
- La renovación ocurre con 5 min de margen y se recupera tras volver de segundo plano.
- Las suscripciones del WS sobreviven a la renovación del access.
- El botón manual da verificación y diagnóstico explícitos sin prometer sesión infinita.

**Negativas / riesgos**
- Si el servidor cae de forma prolongada, la UI muestra datos en caché con aviso
  `degraded`; cuando el refresh expire de verdad en el servidor (30 días, revocación o
  bloqueo), el siguiente refresh devuelve `401/403` y `terminateSession()` cierra sesión.
- Mientras está `degraded` hay reintentos periódicos (20 s) y del WS con backoff; se
  evita la tormenta con single-flight por pestaña y avisos limitados (30 s).
- Siguen vigentes los riesgos de `ADR-005`: tokens en `localStorage` y token en query
  de WS/Range (deuda P0), sin cookies HttpOnly/BFF.

## Alternativas consideradas

- **Mantener `ADR-005` (logout inmediato):** descartada por causar la desconexión
  frecuente reportada.
- **Sesión deslizante o refresh de mayor duración en servidor:** descartada; requiere
  contrato nuevo en `TrustLinkControl-server` y amplía la ventana de robo de tokens.
- **Solo subir el TTL del access:** no resuelve cortes de red ni renovación en segundo
  plano y aumenta la ventana de validez de un token filtrado.

## Evidencia / pruebas

`src/test/httpClientSession.test.ts` (8 tests), `src/test/sessionResilience.test.tsx`
(4 tests), `src/test/deviceSocketSession.test.ts` (2 tests) y `src/test/authSession.test.ts`
(7 tests); `typecheck`, `lint`, `test` y `build` en verde (2026-12-28).
