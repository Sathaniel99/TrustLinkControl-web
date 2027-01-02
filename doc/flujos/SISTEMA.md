# Flujos de sistema del panel web

> **Última verificación:** 2027-01-01
> Cada flujo describe el comportamiento **real** de `src/`. Los identificadores
> `W-Sxx` se usan en la tabla de trazabilidad de `doc/README.md`.
> El panel **no interpreta** los comandos: los envía por `/ws/signal` y el
> servidor los reenvía a la APK.

---

## W-S01 — Bootstrap: `main.tsx`, providers, `ErrorBoundary` y tema

**Estado:** Implementado
**Objetivo:** montar React con un orden que migre el almacenamiento y aplique el tema antes del primer render.
**Actores:** navegador.
**Precondiciones:** `index.html` con `<div id="app">`.

**Disparador:** carga de cualquier URL.

**Pasos:**
1. `index.html` ejecuta un script en línea que lee `trustlink-theme` (o `airdroid-theme`) y aplica `data-theme` y la clase `dark` antes de pintar.
2. `main.tsx` importa primero `./lib/storage-migration`, que copia claves `airdroid*` a `trustlink*` y elimina las antiguas.
3. `initTheme()` vuelve a sincronizar el DOM con el store.
4. Se monta `<React.StrictMode><App /></React.StrictMode>` sobre `#app`.
5. `App` compone `BrowserRouter` → `Providers` → `AppRoutes`.
6. `Providers` envuelve con `ErrorBoundary`, `TooltipProvider` y `Toaster`.

**Interno (código):**
- `index.html` — script inicial de tema.
- `src/main.tsx` — orden de importación, `initTheme`, `createRoot`.
- `src/app/App.tsx` — `BrowserRouter`, `Providers`, `AppRoutes`.
- `src/app/providers.tsx` — `Providers`.
- `src/app/ErrorBoundary.tsx` — `ErrorBoundary`, `getDerivedStateFromError`.
- `src/components/ui/toast.tsx` — `Toaster`.
- `src/components/ui/tooltip.tsx` — `TooltipProvider`.

**Datos y estado:**
- `localStorage`: claves migradas y `trustlink-theme`.
- Estado de React en memoria; no hay store global de bootstrap.

**Mensajes, endpoints o eventos:**
- Ninguno; no se consulta al servidor durante el bootstrap.

**Resultado:** aplicación montada sin destello de tema y con captura global de errores de render.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| `#app` ausente | `createRoot(null!)` lanza | Pantalla en blanco (no debería ocurrir) |
| `localStorage` bloqueado | Excepciones capturadas | Tema por defecto `dark`; sin migración |
| Error de render | `ErrorBoundary` | «Algo ha fallado» + recargar |

**Límites y casos borde:** `ErrorBoundary` solo cubre errores de render de React, no promesas rechazadas ni errores fuera del árbol. `StrictMode` duplica efectos en desarrollo, por lo que las suscripciones WS y los temporizadores deben limpiarse (lo hacen). El bootstrap no valida la sesión contra el servidor.

**Evidencia / pruebas:** lectura de `main.tsx`, `App.tsx`, `providers.tsx` y `index.html`; prueba de humo.

```mermaid
flowchart TD
    A[index.html] --> B[Script de tema]
    B --> C[main.tsx]
    C --> D[storage-migration]
    D --> E[initTheme]
    E --> F[ReactDOM.createRoot]
    F --> G[App]
    G --> H[BrowserRouter]
    H --> I[Providers]
    I --> J[ErrorBoundary]
    J --> K[TooltipProvider + Toaster]
    K --> L[AppRoutes]
```

---

## W-S02 — Routing y guardas: `ProtectedRoute`, `AdminGuard`, `LegacyDeviceRedirect` y 404

**Estado:** Implementado
**Objetivo:** resolver rutas públicas, privadas y de administración con redirecciones compatibles.
**Actores:** navegador, visitante, tutor, administrador.

**Disparador:** navegación o recarga de una URL.

**Pasos:**
1. Las rutas públicas `/`, `/login` y `/register` se renderizan sin guarda.
2. `ProtectedRoute` comprueba `token` en `useAuthStore`; sin token redirige a `/login`.
3. Dentro de la guarda, `/dashboard` usa `DashboardLayout` con rutas hijas: índice, `devices`, `time`, `web`, `storage`, `activity`, `profile` y `device/:id`.
4. `/profile` redirige a `/dashboard/profile`; `/device/:id` usa `LegacyDeviceRedirect` hacia `/dashboard/device/:id`.
5. `/admin` usa `AdminGuard`, que exige `user.role === 'admin'`; si no, redirige a `/dashboard`.
6. Las páginas de panel y admin se cargan con `lazy` y un `Suspense` con `Spinner`.
7. Cualquier ruta desconocida redirige a `/dashboard`.

**Interno (código):**
- `src/app/AppRoutes.tsx` — `AppRoutes`, `RouteFallback`, rutas lazy.
- `src/app/guards/ProtectedRoute.tsx` — `ProtectedRoute`.
- `src/app/guards/AdminGuard.tsx` — `AdminGuard`.
- `src/app/guards/LegacyDeviceRedirect.tsx` — `LegacyDeviceRedirect`.
- `src/app/route-paths.ts` — `ROUTES`, `DASHBOARD_SECTION_PATHS`, `ADMIN_ROUTES`.

**Datos y estado:**
- `trustlink-auth-v1`: `token` y `user.role`.
- Sin estado de navegación persistido.

**Mensajes, endpoints o eventos:**
- Ninguno; las guardas son locales.

**Resultado:** cada URL lleva a la pantalla correcta o a una redirección segura.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Sin token en ruta privada | `Navigate` a `/login` | No se monta el panel |
| Usuario no admin en `/admin` | `Navigate` a `/dashboard` | No se monta el panel admin |
| URL antigua `/device/:id` | Redirección | Conserva el ID |
| Ruta inexistente | Redirección a `/dashboard` | Sin 404 visual |

**Límites y casos borde:** `ProtectedRoute` solo mira la presencia del token, no su expiración ni el rol; el servidor rechaza después. `AdminGuard` confía en el `user` persistido: si el rol cambió en el servidor, la web lo descubre al recibir `403`. No hay página 404 propia. Las rutas hijas no usan `index` para `/admin` más allá de `AdminOverview`.

**Evidencia / pruebas:** lectura de `AppRoutes.tsx` y las tres guardas; navegación manual.

```mermaid
flowchart TD
    A[URL] --> B{¿/login, /register o /?}
    B -- Sí --> C[Pública]
    B -- No --> D{¿Token?}
    D -- No --> E[/login]
    D -- Sí --> F{¿/admin?}
    F -- No --> G[DashboardLayout]
    F -- Sí --> H{role === admin}
    H -- No --> I[/dashboard]
    H -- Sí --> J[AdminLayout]
    G --> K[Lazy + Suspense]
    J --> K
    K --> L[Pantalla]
```

---

## W-S03 — Auth store: hidratación, caducidad, persistencia y migración de claves

**Estado:** Implementado
**Objetivo:** conservar usuario, tokens y caducidad entre recargas y exponer el estado de sesión al resto de la app.
**Actores:** navegador.

**Disparador:** primer uso de `useAuthStore` o login/refresh/logout.

**Pasos:**
1. `zustand/persist` hidrata desde `trustlink-auth-v1` (clave migrada desde `airdroid-auth-v1` si existía).
2. `merge` calcula `expiresAt` con `computeExpiresAt(expires_in, token)` o, si falta, desde el claim `exp` del JWT, manteniendo compatibilidad con sesiones previas.
3. `login`/`setSession` guardan `user`, `token`, `refreshToken` y `expiresAt`; `setTokens` actualiza access token y caducidad sin rotar el refresh.
4. `setUser` actualiza los datos del perfil (y `userSyncing` marca la sincronización en curso) sin tocar tokens.
5. `logout` deja `user`, `token`, `refreshToken` y `expiresAt` en `null` y el middleware persiste el estado vacío.
6. `isAuthed()` devuelve `!!token && (expiresAt === null || expiresAt > Date.now())` y describe **solo la vigencia del access token**, no la existencia de sesión: un `false` con `refreshToken` presente dispara renovación (`W-S04`/`W-S18`) en lugar de logout. `isTokenExpiringSoon(skewMs)` aplica el margen `SESSION_REFRESH_SKEW_MS` (5 min). Ambos los usan la landing, las guardas y el cliente HTTP.

**Interno (código):**
- `src/store/auth.ts` — `useAuthStore`, `computeExpiresAt`, `login`, `setTokens`, `setSession`, `setUser`, `setUserSyncing`, `logout`, `isAuthed`, `isTokenExpiringSoon`, `merge`.
- `src/lib/storage-migration.ts` — migración previa de claves.
- `src/hooks/useSessionSync.ts` — `useAuthHydrated` (`useSyncExternalStore` sobre `persist`).

**Datos y estado:**
- `trustlink-auth-v1`: `{ state: { user, token, refreshToken, expiresAt }, version }`; `userSyncing` no se persiste.
- Sin cookies; todo en `localStorage`.

**Mensajes, endpoints o eventos:**
- `expires_in` de `/api/auth/login`, `/api/auth/register` y `/api/auth/refresh`; el perfil se consulta en `W-S18`.

**Resultado:** la sesión sobrevive a recargas, con caducidad local computable y sin redirección prematura antes de la hidratación.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| JSON corrupto en la clave | Persist falla y usa el estado inicial | Sesión perdida |
| `localStorage` bloqueado | Persist no escribe | Sesión solo en memoria |
| `expiresAt` ausente | `merge` deriva el claim `exp` del JWT; si tampoco hay, queda `null` | Compatible con sesiones previas |
| Token caducado | `isAuthed()` devuelve `false` | Con `refreshToken` vigente el cliente HTTP renueva; sin refresh o ante rechazo definitivo cierra sesión |
| Logout | Estado vacío persistido | Vuelta a `/login` |

**Límites y casos borde:** el store **no** valida el token criptográficamente ni consulta `/api/auth/me` por sí mismo (lo hace `W-S18`). `refreshToken` se persiste en claro (deuda P0). Si un token opaco no trae `expires_in` ni JWT con `exp`, `expiresAt` es `null` y `isAuthed()` depende de la respuesta del servidor.

**Evidencia / pruebas:** `src/test/authSession.test.ts` (7 tests: `computeExpiresAt`, `isTokenExpiringSoon`, `isAuthed`, hidratación de sesiones previas y limpieza de almacenamiento); lectura de `store/auth.ts` y `storage-migration.ts`.

```mermaid
flowchart TD
    A[Arranque] --> B[persist hidrata trustlink-auth-v1]
    B --> C[computeExpiresAt desde expires_in o exp]
    C --> D{¿Token vigente?}
    D -- Sí --> E[isAuthed true]
    D -- No --> F[isAuthed false]
    G[login/setSession] --> H[user + token + refresh + expiresAt]
    H --> I[persist]
    J[refresh/setTokens] --> K[access + expiresAt]
    L[logout/terminateSession] --> M[null + persist]
```

---

## W-S04 — Cliente HTTP: base, timeouts, `Authorization`, errores, refresh y resiliencia

**Estado:** Implementado
**Objetivo:** centralizar las llamadas REST con token, timeout, renovación proactiva resistente y aviso sin desconexión cuando el servidor no está disponible (`ADR-007`).
**Actores:** cualquier servicio que use `api`.

**Disparador:** petición HTTP de un servicio o hook.

**Pasos:**
1. `axios.create` usa `baseURL = env.apiBase` y `timeout = HTTP_TIMEOUT_MS` (30 s).
2. El interceptor de request omite login/register/refresh/logout, renueva si `isTokenExpiringSoon()` (margen `SESSION_REFRESH_SKEW_MS` = 5 min) o `!isAuthed()` con `refreshToken` presente, y añade `Authorization: Bearer` desde `useAuthStore.getState()`.
3. Ante `401` y si la petición no se reintentó (`_retry`), se comparte una única promesa de refresh (`refreshing`, single-flight por pestaña).
4. `refreshAccessToken()` llama a `POST /api/auth/refresh` con `refresh_token` y `SESSION_REFRESH_TIMEOUT_MS` (10 s); ante fallo transitorio reintenta hasta `SESSION_REFRESH_MAX_ATTEMPTS` (3) con backoff exponencial corto (`SESSION_REFRESH_RETRY_BASE_MS` = 500 ms) **sin borrar** el refresh. Tras renovar: `setTokens(data.access_token, data.expires_in)`, `setUser(data.user)` si viene, `markSessionVerified()` y `deviceSocket.reopen()`/`connect()` conservando suscripciones.
5. Si el refresh falla de forma definitiva (`401` revocado/expirado o `403 Cuenta bloqueada`), `terminateSession()` cierra la sesión con `reason: 'unauthorized' | 'blocked'` (sin revoke); si agota los reintentos transitorios, `markSessionDegraded()` avisa y mantiene la sesión.
6. La petición original se reintenta una sola vez con el token nuevo; si no se obtiene token, se rechaza con `axios.Cancel('Servidor no disponible')` y la sesión local permanece intacta.
7. Ante `403` con `error` que contenga «Cuenta bloqueada», llama a `terminateSession({ reason: 'blocked', revoke: false })`.
8. Ante error sin respuesta (sin red, DNS, timeout) o `502/503/504`, `markSessionDegraded()` notifica (limitado a `SESSION_DEGRADED_NOTIFY_MIN_MS` = 30 s) y marca el estado `degraded` sin cerrar sesión; `useSessionSync` sonda la recuperación.

**Interno (código):**
- `src/services/http/client.ts` — `api`, `refreshAccessToken`, `ensureFreshToken`, `isServerUnavailable`, `isBlockedError`, interceptores, `refreshing`.
- `src/services/auth/sessionStatus.ts` — `markSessionDegraded`, `markSessionVerified`, `markSessionRestoring`, `resetSessionStatus`.
- `src/services/auth/session.ts` — `terminateSession`, fachada única de cierre definitivo.
- `src/config/env.ts` — `env.apiBase`, `env.wsBase`.
- `src/config/constants.ts` — `HTTP_TIMEOUT_MS`, `SESSION_REFRESH_*`, `SESSION_DEGRADED_*`.
- `src/lib/endpoints.ts` — `API_ENDPOINTS.auth.*`.

**Datos y estado:**
- `trustlink-auth-v1` para tokens y `expiresAt`; `_retry` en la petición para evitar bucles.
- Estado `online | degraded | restoring` en memoria (`sessionStatus.ts`), sin claves nuevas en `localStorage`.

**Mensajes, endpoints o eventos:**
- `POST /api/auth/refresh` → `{ access_token, expires_in, user? }`.
- Cualquier endpoint REST de `API_ENDPOINTS`.

**Resultado:** peticiones autenticadas, renovación proactiva con margen ampliamente suficiente y aviso sin desconexión ante indisponibilidad del servidor.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Sin red / DNS / timeout 30 s | Error sin `response.status` | `markSessionDegraded()`; aviso, sesión intacta, reintentos; se propaga |
| `401` con refresh válido | Refresh + reintento | Continúa la operación (una sola renovación compartida) |
| `401` de refresh revocado/expirado | Sin access renovado | `terminateSession({ reason: 'unauthorized', revoke: false })` → `/login` |
| `403 Cuenta bloqueada` | `{ error: 'Cuenta bloqueada' }` | `terminateSession({ reason: 'blocked', revoke: false })` |
| Otro `403` | Error de permisos | No se reintenta ni cierra sesión |
| `502/503/504` | Gateway caído | `markSessionDegraded()`; aviso, sesión intacta; se propaga |

**Límites y casos borde:** el refresh **no rota** el refresh token. `terminateSession` usa el guard `terminating` para no reentrar y `goToLogin()` respeta `BASE_URL` (GitHub Pages). El token viaja en cada request; no hay CSRF porque no se usan cookies. Las respuestas exitosas (`markSessionVerified()`) y la sonda de `useSessionSync` devuelven el estado a `online`. Si la caída del servidor dura más que el refresh real (30 días, revocación o bloqueo), el refresco definitivo cierra la sesión. Ver `ADR-007`.

**Evidencia / pruebas:** `src/test/httpClientSession.test.ts` (8 tests: single-flight ante `401`, `403 Cuenta bloqueada`, `503` sin logout, refresh proactivo, reintentos transitorios, recuperación, `401` definitivo y expiración de access con refresh válido); lectura de `client.ts`.

```mermaid
sequenceDiagram
    participant W as Servicio
    participant H as api
    participant S as Servidor
    W->>H: GET/POST
    H->>H: Añade Bearer (renueva si procede)
    H->>S: Petición
    alt 200
        S-->>H: Datos
        H-->>W: Datos
    else 401
        S-->>H: 401
        H->>S: POST /api/auth/refresh (hasta 3 intentos)
        alt refresh válido
            S-->>H: access_token
            H->>S: Reintenta original
            S-->>H: Datos
            H-->>W: Datos
        else servidor inalcanzable
            H-->>W: degraded + aviso (sesión intacta)
        else refresh revocado/expirado
            H->>H: terminateSession + /login
        end
    end
```

---

## W-S05 — Device store: lista, selección, persistencia y normalización

**Estado:** Implementado
**Objetivo:** mantener la lista de teléfonos, el seleccionado y sus actualizaciones sin perder la selección válida.
**Actores:** hooks y páginas del panel.

**Disparador:** carga de dispositivos, presencia, renombrado o revocación.

**Pasos:**
1. `setDevices` reemplaza la lista y conserva `selectedId` si sigue existiendo; si no, elige el primero o `null`.
2. `upsert` actualiza por `id` o inserta al principio, y vuelve a validar la selección.
3. `removeDevice` elimina y reasigna la selección.
4. `selectDevice` solo acepta un ID presente en la lista.
5. `renameDevice` llama al servidor y solo actualiza el store si la petición tiene éxito.
6. `setMinor` hace lo mismo con el flag de menor (acceso admin).
7. `persist` guarda solo `devices` y `selectedId` en `trustlink-devices-v1`.

**Interno (código):**
- `src/store/devices.ts` — `useDeviceStore`, `keepValidSelection`, `useSelectedDevice`.
- `src/services/devices/devicesService.ts` — `renameDevice`, `setDeviceMinor`.

**Datos y estado:**
- `trustlink-devices-v1`.
- `Device` incluye `online`, `last_seen_at`, `battery_level`, `charging`, versión de Android, etc.

**Mensajes, endpoints o eventos:**
- `PATCH /api/devices/:id` `{ name }`.
- `PATCH /api/devices/:id/minor` `{ is_minor }` (según servicio).
- Actualizaciones por presencia y comandos.

**Resultado:** una única fuente de verdad para la lista y la selección.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Renombrado falla | Error del servidor | El nombre anterior se conserva |
| Selección inexistente | `selectDevice` | Se guarda `null` |
| Lista vacía | `[]` | Selección `null` |
| `localStorage` bloqueado | Excepción de persist | Lista solo en memoria |

**Límites y casos borde:** el store persiste datos que pueden quedar obsoletos (batería, `online`) y no se reconcilia solo al arrancar: la primera consulta de presencia los actualiza. `upsert` reemplaza el objeto completo, no hace merge parcial; quien lo llama debe enviar el dispositivo íntegro. La selección persiste entre cuentas si se comparte el navegador.

**Evidencia / pruebas:** lectura de `store/devices.ts`; navegación con varios dispositivos.

```mermaid
flowchart TD
    A[setDevices / upsert] --> B[keepValidSelection]
    B --> C{¿selectedId existe?}
    C -- Sí --> D[Conserva]
    C -- No --> E[Primero o null]
    D --> F[persist trustlink-devices-v1]
    E --> F
    G[renameDevice] --> H[PATCH /api/devices/:id]
    H -->|ok| I[upsert]
    H -->|error| J[Sin cambio]
```

---

## W-S06 — WebSocket `/ws/signal`: conexión, reconexión, `subscribe`/`unsubscribe`

**Estado:** Implementado
**Objetivo:** mantener un canal autenticado por dispositivo con reconexión y suscripciones compartidas.
**Actores:** panel, servidor.

**Disparador:** montaje de hooks que necesitan presencia/comandos o llamada a `connect()`.

**Pasos:**
1. `connect()` exige `token`; si la URL (token) no cambió y ya hay socket `OPEN`/`CONNECTING`, no duplica conexión. Si cambió (refresh), sustituye el socket anterior sin disparar su `onclose` ni limpiar suscripciones, y rechaza las esperas en vuelo del socket anterior.
2. Construye `env.wsBase + /ws/signal?token=...` y crea `WebSocket`.
3. En `onopen` reinicia el contador de backoff, reenvía las suscripciones activas y notifica a `connectionHandlers`.
4. En `onclose` rechaza todas las esperas pendientes, notifica desconexión y, si `reconnect` es `true`, programa otro intento con backoff exponencial acotado (`RECONNECT_DELAY_MS` = 2 s → `RECONNECT_MAX_DELAY_MS` = 30 s). Con código `4001`/`4003` emite `onAuthRequired`, que `useSessionSync` conecta a `refreshAccessToken()`; el cierre del WS **nunca** cierra la sesión por sí mismo.
5. `subscribe(deviceId, accessSessionId?)` incrementa una referencia; solo envía `subscribe` en la primera referencia o si cambia el contexto de acceso.
6. `unsubscribe` decrementa; solo envía `unsubscribe` al llegar a cero.
7. `reopen()` solo reactiva `reconnect` tras login o renovación de token, conservando `subscribed`/`subscribeRefs`. `close()` desactiva la reconexión, limpia suscripciones y cierra.

**Interno (código):**
- `src/services/realtime/deviceSocket.ts` — `DeviceSocket`, `connect`, `subscribe`, `unsubscribe`, `onConnection`, `onAuthRequired`, `reopen`, `close`, `deviceSocket`.
- `src/pages/dashboard/hooks/useDevicePresence.ts` — `useSocketConnected` (estado de conexión reutilizable por hooks como `useStorageAnalytics`, sin suscripción propia).
- `src/hooks/useStorageAnalytics.ts` — consume `useSocketConnected` y `deviceCommands.storageStats`; no llama a `subscribe`/`unsubscribe` ni registra handlers `on` (se apoya en la suscripción activa de `useDeviceFacts` en `OverviewSection`).
- `src/config/constants.ts` — `RECONNECT_DELAY_MS`, `RECONNECT_MAX_DELAY_MS`.
- `src/lib/endpoints.ts` — `WS_ENDPOINTS.signal`.

**Datos y estado:**
- `subscribed`: dispositivo → `accessSessionId`.
- `subscribeRefs`: contador por dispositivo.
- `connectionHandlers`: suscriptores de estado de conexión.
- `authRequiredHandlers`, `reconnectAttempts`, `url`: emisión de renovación, backoff y detección de cambio de token.

**Mensajes, endpoints o eventos:**
- Cliente → servidor: `{ type:'subscribe', device_id, access_session_id? }`, `{ type:'unsubscribe', device_id }`, comandos.
- Servidor → cliente: `presence`, `event`, `response`, `file-chunk`, `webrtc`, `webrtc-answer`, `webrtc-ice`, `error`.

**Resultado:** el panel mantiene presencia y comandos con reconexión automática y renovación coherente del token.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Sin token | `connect()` no hace nada | Sin canal |
| `onerror` | `ws.close()` | Dispara reconexión con backoff |
| Cierre de red | Esperas rechazadas | Los hooks muestran error; sin logout |
| Servidor caído | Backoff 2 s → 30 s | Reintentos indefinidos, sesión intacta |
| `4001`/`4003` (token inválido) | Cierre del WS | `onAuthRequired` → `refreshAccessToken()` y reconexión con token nuevo |

**Límites y casos borde:** **no hay ping/pong de aplicación**; el navegador/proxy mantiene la conexión. El token va en la URL (`?token=`), por lo que puede quedar en logs. `subscribe` no reenvía el `access_session_id` salvo que cambie; si el servidor invalida el acceso, el cliente se entera por `access_expired` (frame `error` correlacionado por `request_id` desde `ADR-008` del servidor). Al reconectar se reenvían las suscripciones, pero no los comandos en vuelo (ya fueron rechazados). Si el refresh es rechazado de forma definitiva, `terminateSession()` cierra el socket y limpia las suscripciones. `unsubscribe` decrementa `subscribeRefs` y solo envía `unsubscribe` al llegar a cero; **no** rechaza los `waiters` en vuelo de ese dispositivo (siguen hasta respuesta, timeout o `AbortSignal`). `request` resuelve `response`/`file-chunk`/`webrtc*`/`error` por `request_id` (`msg.request_id || msg.id`). Ver `ADR-007`.

**Evidencia / pruebas:** `src/test/deviceSocketSession.test.ts` (2 tests: conservación de suscripciones tras renovación y reacción a `4001`); lectura de `deviceSocket.ts`, `useDevicePresence.ts` y `useStorageAnalytics.ts`; `src/test/storageAnalytics.test.tsx` (abort, reconexión/canSend y carreras); conexión y reconexión manual con servidor.

```mermaid
stateDiagram-v2
    [*] --> Cerrado
    Cerrado --> Conectando: connect() con token
    Conectando --> Abierto: onopen
    Conectando --> Cerrado: onerror
    Abierto --> Cerrado: onclose
    Cerrado --> Conectando: setTimeout 2 s si reconnect
    Abierto --> Abierto: subscribe/unsubscribe con refs
```

---

## W-S07 — Comando remoto: `request_id`, correlación, timeout, `busy` y error

**Estado:** Implementado
**Objetivo:** enviar comandos a la APK y resolver la respuesta correcta con timeout y cancelación.
**Actores:** paneles del dispositivo, `useDeviceCommand`.

**Disparador:** acción del usuario (batería, archivos, SMS, ubicación, etc.).

**Pasos:**
1. `useDeviceCommand.run` exige `deviceId` y `canSend`; si no, lanza «El dispositivo no está disponible».
2. Si `abortPrevious`, aborta el comando anterior.
3. Crea un `AbortController`, marca `busy` y limpia el error (salvo `quiet`).
4. `deviceSocket.request` genera `requestId = ${command}-${Date.now()}-${random}` y registra un `waiter`.
5. Envía `{ type:'command', device_id, request_id, payload:{ command, ...params } }`.
6. Si el socket no está abierto, cancela y rechaza.
7. A la llegada de `response`, `file-chunk`, `webrtc`, `webrtc-answer`, `webrtc-ice` o `error` con el mismo `request_id`, resuelve; si `type:'error'` o `payload.error`, rechaza.
8. El timeout (30 s por defecto) elimina el `waiter` y rechaza con «Timeout esperando …».
9. `finally` apaga `busy`.

**Interno (código):**
- `src/hooks/useDeviceCommand.ts` — `run`, `cancel`, `busy`, `error`.
- `src/services/realtime/deviceSocket.ts` — `request`, `cancel`, `waiters`, `RESPONSE_TYPES`.
- `src/services/device/commands.ts` — `deviceCommands`, `deviceCommands.storageStats`, `StorageStatsOptions`, timeouts por operación (`STORAGE_REQUEST_TIMEOUT_MS` = 14 s para `storage.stats`).
- `src/hooks/useStorageAnalytics.ts` — `storageErrorMessage` mapea timeout/offline/sin suscripción y conserva el mensaje de `payload.error`; ignora `AbortError` y descarta respuestas fuera de orden.

**Datos y estado:**
- `waiters: Map<requestId, Waiter>`.
- `busy` y `error` locales por hook.

**Mensajes, endpoints o eventos:**
- `command` con `payload.command` (ver `DEVICE_COMMANDS`).
- Respuestas correlacionadas por `request_id`.

**Resultado:** cada acción obtiene su resultado o un error claro, sin mezclar respuestas de comandos simultáneos.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Socket cerrado | `throw new Error('WebSocket no conectado')` síncrono | No se envía ni crea `waiter`; el hook async lo captura como error |
| Sin dispositivo | «El dispositivo no está disponible» | No se envía |
| Timeout | «Timeout esperando {command}» | Se libera el `waiter` |
| `error` del servidor/dispositivo o `payload.error` en `response` | `Error(String(payload.error \|\| payload.message \|\| 'Error del dispositivo'))` | Se rechaza la promesa; `payload.code` se ignora |
| Respuesta APK con `payload.error` (p. ej. `storage.stats` excepcional) | Llega como `response` pero `request` rechaza por `payload.error` | Se muestra el mensaje de la APK; no se resuelve como estadísticas |
| Cancelación | `AbortError` (`DOMException`) | No se muestra como fallo |
| Cancelación por timeout/abort | `clearTimeout`, elimina `waiter` y rechaza | En `useStorageAnalytics` se ignora `AbortError` |
| Respuesta con otro `request_id` | Se ignora para esa espera | La resuelve su propio `waiter` |

**Límites y casos borde:** `deviceCommands.cameraStop`, `streamCandidate`, `streamStop`, `streamStartSend` y los comandos de una sola vía usan `send`, no `request`, por lo que no esperan respuesta. `request` es síncrono al lanzar si el WS no está abierto (`!isConnected()`); `waiters` se correlaciona por `msg.request_id || msg.id` en `RESPONSE_TYPES` (`response`, `file-chunk`, `webrtc`, `webrtc-answer`, `webrtc-ice`, `error`). El servidor **no reenvía** `type:'error'` de la APK, pero sí `response` con `payload.error`; el cliente rechaza ambos y no expone `payload.code`, solo el mensaje (deuda #48). `unsubscribe` no limpia waiters en vuelo. Un `waiter` cancelado no deja temporizador. No hay reintento automático de comandos (salvo WebRTC); `storage.stats` usa 14 s por petición y la web gestiona el sondeo de refresco en `useStorageAnalytics`. El servidor correlaciona `request_id` en sus errores previos al reenvío (`ADR-008` del servidor).

**Evidencia / pruebas:** lectura de `useDeviceCommand.ts`, `deviceSocket.ts`, `commands.ts` y `useStorageAnalytics.ts`; `src/test/storageAnalytics.test.tsx` (timeout, sin suscripción, `payload.error`, abort silencioso, carrera/cambio de dispositivo) y `src/test/overviewStoragePanel.test.tsx` (estados degradados); prueba manual de batería y archivos.

```mermaid
sequenceDiagram
    participant U as Usuario
    participant H as useDeviceCommand
    participant S as deviceSocket
    participant V as Servidor
    participant A as APK
    U->>H: Acción
    H->>S: request(command)
    S->>S: request_id + waiter
    S->>V: command
    V->>A: reenvía
    A-->>V: response request_id
    V-->>S: response
    S->>S: resuelve waiter
    S-->>H: payload
    H-->>U: Resultado
    Note over S: timeout 30 s o abort
```

---

## W-S08 — Presencia, offline y detección de dispositivo obsoleto

**Estado:** Implementado
**Objetivo:** reflejar si el teléfono está conectado, refrescar `last_seen_at` y bloquear el escritorio si lleva demasiado tiempo sin señal.
**Actores:** `useDevicePresence`, `useStaleDevice`, `deviceStore`.

**Disparador:** apertura de un dispositivo o mensaje `presence`.

**Pasos:**
1. `useDevicePresence` consulta `GET /api/devices/:id` al montar y cada 10 s.
2. Se suscribe al dispositivo en el socket y escucha `presence` para refrescar.
3. `upsert` actualiza el `deviceStore` y guarda `online_ws` en estado local.
4. `useStaleDevice` reevalúa cada 10 s, al enfocar la pestaña y al cambiar visibilidad.
5. `isStaleOffline` compara `last_seen_at` con 2 minutos (`STALE_OFFLINE_MS`); sin fecha, usa `online`/`onlineWs`.
6. Si el WS acaba de conectar y aún no hay presencia (`onlineWs === null`), hay una gracia de 2 s.
7. Si el dispositivo es obsoleto, `OfflinePanel` cubre el escritorio.

**Interno (código):**
- `src/pages/dashboard/hooks/useDevicePresence.ts` — `useSocketConnected`, `useDevicePresence`.
- `src/pages/dashboard/hooks/useStaleDevice.ts` — `isStaleOffline`, `useStaleDevice`, `STALE_OFFLINE_MS`.
- `src/pages/dashboard/components/shared/OfflinePanel.tsx`.
- `src/test/stale-device.test.ts`.

**Datos y estado:**
- `deviceStore`: `online`, `last_seen_at`.
- `onlineWs` local; no se persiste.
- Temporizador de 10 s y listeners de foco/visibilidad.

**Mensajes, endpoints o eventos:**
- `GET /api/devices/:id` (con `access_session_id` si aplica).
- WS `presence`.

**Resultado:** el panel distingue «conectado ahora», «sin señal reciente» y «offline prolongado».

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Error de red en el detalle | Excepción capturada | Se mantiene el dispositivo guardado |
| `last_seen_at` inválida | `isStaleOffline` → `true` | `OfflinePanel` |
| Fecha futura | `false` | No se bloquea (desfase de reloj) |
| `online` cacheado pero `last_seen_at` antiguo | `true` | Se bloquea |
| WS recién conectado sin presencia | Gracia de 2 s | No se bloquea aún |

**Límites y casos borde:** el refresco de detalle cada 10 s es la única fuente si el WS no avisa; no hay `ping` de aplicación. `online` del store puede quedar desactualizado hasta el siguiente refresco. La gracia de 2 s solo aplica con `onlineWs === null`. El umbral de 2 minutos es fijo y no configurable. El detalle se consulta incluso con el panel cerrado si otro hook mantiene el dispositivo montado.

**Evidencia / pruebas:** lectura de ambos hooks; `src/test/stale-device.test.ts` en verde.

```mermaid
flowchart TD
    A[Abrir dispositivo] --> B[GET detalle]
    B --> C[upsert + onlineWs]
    D[WS presence] --> B
    B --> E[Cada 10 s]
    E --> F[isStaleOffline]
    F -->|≥ 2 min| G[OfflinePanel]
    F -->|< 2 min| H[Escritorio activo]
    I[Foco / visibilidad] --> F
```

---

## W-S09 — WebRTC: oferta, `stream.start`, answer, ICE, watchdog y cierre

**Estado:** Implementado
**Objetivo:** recibir vídeo/audio del teléfono por WebRTC con reintento y respaldo.
**Actores:** `useRemoteStream`, cámara/pantalla/micrófono.

**Disparador:** `start()` de un panel de stream.

**Pasos:**
1. `fetchIceServers()` pide `GET /api/webrtc/ice`.
2. Crea `RTCPeerConnection` con esos servidores; **no fuerza `iceTransportPolicy: 'relay'`**.
3. Añade transceptores `recvonly`: audio para `mic`; vídeo y audio para `screen`/`camera`.
4. Para vídeo, arranca un watchdog cada 2 s que mira fotogramas decodificados.
5. `createOffer` + `setLocalDescription`; envía `stream.start` con `sdp`, `source`, `facing`, `quality` y dimensiones/fps, con un `request_id` propio.
6. Escucha `webrtc` con `payload.command === 'answer'` (15 s de timeout) y `candidate`; los candidatos remotos se guardan hasta tener `remoteDescription`.
7. Publica candidatos locales con `stream.candidate`.
8. Al recibir tracks, crea un `MediaStream` nuevo por track y pasa a `streaming`.
9. Si no hay fotogramas en 12 s o se pierden 10 s tras haberlos visto, reintenta **una vez** a los 900 ms; si vuelve a fallar, error.
10. `stream.stopped` detiene; `stream.started` fija `kind`; `stream.consent_required` muestra aviso; `stream.failed` reintenta.
11. `stop()` cierra peer, temporizadores, listeners y envía `stream.stop` si procede.

**Interno (código):**
- `src/hooks/useRemoteStream.ts` — `useRemoteStream`, `startInternal`, `failStream`, `stop`, `decodedVideoFrames`, `publishIceState`.
- `src/services/device/commands.ts` — `streamStartSend`, `streamCandidate`, `streamStop`.
- `src/services/webrtc/webrtcService.ts` — `fetchIceServers`.
- `src/lib/endpoints.ts` — `API_ENDPOINTS.webrtc.ice`.

**Datos y estado:**
- `peerRef`, `pendingCandidatesRef`, `watchdogRef`, `retryTimerRef`, `startRef`.
- Evento `window` `trustlink-ice-state` para la barra de estado.

**Mensajes, endpoints o eventos:**
- `GET /api/webrtc/ice` → `{ ice_servers }`.
- WS: `stream.start`, `stream.candidate`, `stream.stop`; respuestas `webrtc`, `webrtc-answer`, `webrtc-ice`; eventos `stream.started`, `stream.stopped`, `stream.consent_required`, `stream.failed`.

**Resultado:** stream en vivo con reintento único y diagnóstico de ICE.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Sin servidores ICE | Lista vacía | Puede fallar fuera de LAN |
| Answer ausente | Timeout 15 s | `failStream` con reintento |
| ICE `failed` | `oniceconnectionstatechange` | Reintento único |
| Sin fotogramas >12 s | Watchdog | Reintento a los 900 ms |
| Sin fotogramas tras reintento | `stop(false,'error')` | Error visible |
| `stream.consent_required` | Evento | Aviso; el usuario debe aceptar en el móvil |
| `stream.stopped` | Evento | Cierre limpio |

**Límites y casos borde:** la política ICE por defecto prueba host/srflx y deja TURN como respaldo; esto **contradice** la propuesta de forzar `relay` (ADR-003) y se documenta como realidad. El watchdog solo aplica a vídeo, no a `mic`. El `request_id` de `stream.start` no se registra en `waiters`; la respuesta se escucha por evento. Los candidatos remotos que llegan antes del answer se encolan. Si el componente se desmonta, `stop(false)` evita enviar comandos tardíos.

**Evidencia / pruebas:** lectura de `useRemoteStream.ts`; prueba manual de cámara, pantalla y micrófono; contraste con APK A-S11 y servidor S-S07.

```mermaid
sequenceDiagram
    participant W as Panel
    participant S as Servidor
    participant A as APK
    W->>S: GET /api/webrtc/ice
    S-->>W: ice_servers
    W->>W: RTCPeerConnection + transceivers
    W->>S: stream.start { sdp, source, quality }
    S->>A: reenvía
    A-->>S: webrtc { answer }
    S-->>W: webrtc
    W->>W: setRemoteDescription + ICE
    A-->>W: RTP
    W->>W: watchdog 2 s
    alt sin fotogramas
        W->>W: reintento único 900 ms
    end
    W->>S: stream.stop al cerrar
```

---

## W-S10 — Archivos: `Range`, `?token=` y reproducción en `<video>`/`<audio>`

**Estado:** Implementado
**Objetivo:** reproducir y descargar archivos grandes sin cargarlos completos en memoria.
**Actores:** `FileBrowser`, reproductor, `fileRangeUrl`.

**Disparador:** previsualización o descarga de un archivo.

**Pasos:**
1. `fileRangeUrl` construye `/api/devices/:id/files/range` con `path` o `uri`, `name`, `size`, `token` y `access_session_id` si la URL actual lo trae.
2. El `<video>`/`<audio>` usa esa URL como `src`; el navegador envía `Range` y recibe `206`.
3. Para archivos pequeños o no multimedia, se usa `internal.read`/`file.read` con `max_bytes` y timeout de 90 s.
4. La descarga directa usa `fileRangeHref` con el token del store.
5. Si el archivo leído completo no coincide con `size`, se avisa de archivo incompleto.

**Interno (código):**
- `src/lib/endpoints.ts` — `fileRangeUrl`, `API_ENDPOINTS.devices.range`.
- `src/services/devices/filesService.ts` — `fileRangeHref`.
- `src/services/device/commands.ts` — `rangeUrl`, `internalRead`, `fileRead`, `DOWNLOAD_TIMEOUT_MS`.
- `src/pages/dashboard/components/device/files/FileBrowser.tsx` — `open`, `preview`.

**Datos y estado:**
- Token de sesión en el query de la URL.
- `blob:` temporales para miniaturas/lecturas; se revocan al desmontar.

**Mensajes, endpoints o eventos:**
- `GET /api/devices/:id/files/range?...` con `Range` → `206`/`200`.
- Comandos `internal.read`, `file.read`.

**Resultado:** reproducción fluida y descarga por rangos con autenticación por query.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Token ausente | `401` del servidor | No reproduce |
| `Range` inválido | `416` | Reproductor falla; se puede descargar completo |
| Archivo inexistente | `404` | Mensaje |
| Lectura completa incompleta | `size < expected` | Aviso |
| Timeout de lectura | 90 s | Error |

**Límites y casos borde:** el token en la URL puede acabar en historial/logs del servidor; es el precio de que `<video>` no pueda enviar cabeceras. `fileRangeUrl` lee el `access_session_id` de `window.location`, no de un parámetro explícito, lo que acopla la construcción al contexto del navegador. No hay subtítulos ni transcodificación. El servidor debe soportar `Range`; si devuelve `200` completo, el navegador igualmente reproduce pero sin seeking eficiente.

**Evidencia / pruebas:** lectura de `endpoints.ts`, `filesService.ts` y `FileBrowser.tsx`; reproducción de vídeo manual.

```mermaid
sequenceDiagram
    participant W as FileBrowser
    participant B as Navegador
    participant S as Servidor
    W->>W: fileRangeUrl(path, token)
    W->>B: src = URL
    B->>S: GET files/range + Range
    alt soportado
        S-->>B: 206 parcial
        B-->>W: Reproduce / seeking
    else no soportado
        S-->>B: 200 completo
    end
    W->>S: internal.read si no es multimedia
    S-->>W: Base64
```

---

## W-S11 — Miniaturas: carga, caché, calidad y respaldo

**Estado:** Implementado
**Objetivo:** mostrar miniaturas de imágenes y vídeos sin descargar el archivo completo.
**Actores:** `FileBrowser`, galería, almacenamiento.

**Disparador:** entrada visible en la lista (IntersectionObserver) o apertura de vista previa.

**Pasos:**
1. `FileBrowser` observa las tarjetas y pide la miniatura cuando entran en pantalla.
2. Usa `internal.thumbnail` para rutas internas y `file.thumbnail` para URIs SAF, con `max: 320` y calidad 72.
3. El timeout es `THUMBNAIL_TIMEOUT_MS` (30 s); las peticiones se deduplican por clave.
4. La respuesta Base64 se convierte a `blob:` y se guarda en un `Record` en memoria.
5. Al desmontar se revocan las URLs; no hay caché persistente entre recargas.
6. La calidad de vista (`auto`/alta/baja) y el modo rejilla/lista se guardan en `usePersistentState`.

**Interno (código):**
- `src/pages/dashboard/components/device/files/FileBrowser.tsx` — `thumbRequestsRef`, `thumbs`, `IntersectionObserver`, `guessMime`.
- `src/services/device/commands.ts` — `internalThumbnail`, `fileThumbnail`, `base64ToUrl`.
- `src/config/constants.ts` — `THUMBNAIL_TIMEOUT_MS`.

**Datos y estado:**
- `thumbs` en memoria; `blob:` revocados.
- `trustlink.ui.files.view`, `trustlink.ui.files.quality`.

**Mensajes, endpoints o eventos:**
- Comandos `internal.thumbnail { path, max, quality }` y `file.thumbnail { uri, max, quality }`.

**Resultado:** galería ágil con miniaturas bajo demanda.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Timeout | 30 s | Se omite la miniatura |
| APK sin soporte | `error` | Se usa icono/placeholder |
| Base64 inválido | `atob` falla | Se omite |
| Muchas tarjetas | Solo visibles | Se limita el trabajo |

**Límites y casos borde:** la miniatura de vídeo puede tardar más y bloquear el comando 30 s. No hay reintento ni caché en disco; al cambiar de carpeta se vuelven a pedir las visibles. El tamaño `320` es fijo para la rejilla, aunque la vista previa usa otra ruta. La deduplicación es por clave de archivo, no por tamaño/calidad.

**Evidencia / pruebas:** lectura de `FileBrowser.tsx` y `commands.ts`; galería manual.

```mermaid
flowchart TD
    A[Tarjeta visible] --> B{¿Ya en thumbs?}
    B -- Sí --> C[Usa blob]
    B -- No --> D[internal.thumbnail / file.thumbnail]
    D --> E{¿Respuesta?}
    E -- Sí --> F[base64ToUrl]
    F --> G[Guarda en memoria]
    E -- No / timeout --> H[Placeholder]
```

---

## W-S12 — `useAdminResource`: búsqueda, paginación y refresco

**Estado:** Implementado
**Objetivo:** estandarizar la carga de recursos admin con URL, recarga y error legible.
**Actores:** páginas de administración.

**Disparador:** montaje de una página admin o cambio de URL.

**Pasos:**
1. El hook recibe una URL completa (o `null` para no cargar).
2. En cada cambio de `url` o `tick`, marca `loading`, limpia `error` y hace `GET`.
3. Si la respuesta llega y el componente sigue montado, guarda `data`.
4. Si falla, guarda `err.response.data.error`, `err.message` o un texto por defecto.
5. Expone `setData` para actualizaciones optimistas y `reload()` para forzar otra carga.
6. Las páginas construyen `URLSearchParams` con `limit`, `offset`, `search` y filtros, y reinician el offset al buscar.

**Interno (código):**
- `src/hooks/useAdminResource.ts` — `useAdminResource`, `adminError`.
- `src/pages/admin/pages/*` — construcción de URLs y paginación.

**Datos y estado:**
- `data`, `error`, `loading`, `tick`; sin persistencia.

**Mensajes, endpoints o eventos:**
- Cualquier `GET /api/admin/*`.

**Resultado:** carga uniforme con estados de error y recarga manual.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| `url = null` | No hay petición | `loading:false` |
| `403` | Error del servidor | Mensaje de permisos |
| `401` | El cliente HTTP refresca o cierra sesión | Redirección |
| Desmontaje durante la carga | `alive = false` | No se actualiza estado |
| Error de red | `err.message` | Mensaje |

**Límites y casos borde:** no hay cancelación real de la petición (`AbortController`), solo se ignora la respuesta. No hay caché ni deduplicación entre páginas. La paginación y la búsqueda son responsabilidad de cada página; el hook no las interpreta. `data` puede quedar visible mientras `loading` es `true` durante una recarga.

**Evidencia / pruebas:** lectura de `useAdminResource.ts`; navegación admin.

```mermaid
flowchart TD
    A[URL o reload] --> B{¿url?}
    B -- No --> C[loading false]
    B -- Sí --> D[loading true + GET]
    D --> E{¿Éxito?}
    E -- Sí --> F[data]
    E -- No --> G[error legible]
    F --> H[setData / reload]
    G --> H
```

---

## W-S13 — `family` store: persistencia local y actividad sintetizada

**Estado:** Local
**Objetivo:** guardar ajustes familiares, actividad y solicitudes **solo en el navegador** para la vista previa del panel.
**Actores:** páginas de tiempo, web, resumen, actividad y perfil.

**Disparador:** cambio de un ajuste, aprobación de solicitud o inicio/fin de sesión.

**Pasos:**
1. `ensureDeviceData` crea ajustes por defecto y listas vacías para un dispositivo nuevo.
2. `updateSettings` fusiona el parche, conserva `categoryLimits` y `permissions` y, si se pasa `activity`, añade una entrada al historial.
3. `addActivity` inserta una entrada con ID y fecha.
4. `addRequests` deduplica por ID y antepone las nuevas.
5. `resolveRequest` cambia el estado y registra actividad.
6. `setSessions` guarda las sesiones remotas en memoria (no se persiste).
7. `persist` guarda `settingsByDevice`, `activityByDevice` y `requestsByDevice` en `trustlink-family-v1`.

**Interno (código):**
- `src/store/family.ts` — `useFamilyStore`, `defaultSettings`, `seedActivity`, `seedRequests`, `entry`, `useDeviceSettings`, `useDeviceActivity`, `useDeviceRequests`, `useStoredSessions`.
- `src/types/family.ts`.

**Datos y estado:**
- `trustlink-family-v1`.
- `defaults`: `dailyLimitMinutes:180`, `homeworkMode/bedtimeMode/safeSearch/newApps/webRequests:true`, `locationSharing/storageAccess:false`, `permissions {camera:false,microphone:false,notifications:true,messages:false}`.

**Mensajes, endpoints o eventos:**
- Ninguno: **no se envía nada al servidor ni a la APK**.

**Resultado:** una vista previa coherente y persistente de la configuración familiar.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| `localStorage` lleno | Excepción de persist | Cambios solo en memoria |
| JSON corrupto | Persist descarta | Se usan defaults |
| Dispositivo nuevo | `ensureDeviceData` | Defaults |
| Solicitud duplicada | `addRequests` | Se ignora |

**Límites y casos borde:** **brecha de negocio**: estos ajustes no se aplican en el teléfono. La actividad y las solicitudes son locales; borrar el almacenamiento las pierde. `seedActivity`/`seedRequests` devuelven vacío (no hay datos falsos). `sessions` no se persiste, por lo que se recarga desde el servidor. No hay validación de límites en el store; cada página valida.

**Evidencia / pruebas:** lectura de `store/family.ts`; verificación de que no existe comando de aplicación.

```mermaid
flowchart TD
    A[updateSettings] --> B[Fusiona ajustes]
    B --> C[trustlink-family-v1]
    B --> D{¿activity?}
    D -- Sí --> E[Añade entrada]
    E --> C
    F[addRequests] --> G[Deduplica por ID]
    G --> C
    H[resolveRequest] --> I[Cambia estado + actividad]
    I --> C
    J[setSessions] --> K[Memoria]
    C -.->|NO| L[Servidor o APK]
```

---

## W-S14 — `background-runtime.ts`: montaje del fondo visual

**Estado:** Implementado
**Objetivo:** dibujar fondos WebGL animados sin bloquear la interfaz y respetando accesibilidad y batería.
**Actores:** `BackgroundCanvas`, `background-runtime`.

**Disparador:** montaje de un `BackgroundCanvas` con una escena.

**Pasos:**
1. `BackgroundCanvas` llama a `mountBackground(root, canvas, options)` en un efecto y destruye al desmontar.
2. `start` crea un contexto WebGL2 (`alpha`, `premultipliedAlpha`, `low-power`), compila la escena y, si hay simulación, su programa.
3. Un único `requestAnimationFrame` recorre todas las instancias activas.
4. `IntersectionObserver` y `ResizeObserver` pausan/redimensionan; `MutationObserver` reacciona a cambios de tema.
5. `visibilitychange` y `prefers-reduced-motion` pausan o congelan la animación.
6. La escala de render se reduce automáticamente si los fotogramas son lentos (hasta la mitad).
7. Al desmontar se libera el contexto (`WEBGL_lose_context`) para no agotar el límite del navegador.
8. Si WebGL2 no está disponible, el contenedor muestra el `fallback`.

**Interno (código):**
- `src/components/ui/background-canvas.tsx` — `BackgroundCanvas`.
- `src/lib/background-runtime.ts` — `mountBackground`, `start`, `Instance`, `PRELUDE`, `MAIN`, `parse`, `surfaceOf`.

**Datos y estado:**
- Instancias en `running`, `mounted`, `byRoot`, `byCanvas`.
- Atributos `data-state` (`loading`, `live`, `still`, `unsupported`).

**Mensajes, endpoints o eventos:**
- Ninguno; todo es local.

**Resultado:** fondo animado con degradación y sin fugas de contexto.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Sin WebGL2 | `state('unsupported')` | Se muestra el fallback |
| Shader no compila | `console.warn` | `unsupported` |
| Contexto perdido | `state('loading')` | Se reconstruye al restaurar |
| Movimiento reducido | `still` | Sin animación |
| Pestaña oculta | Sin `requestAnimationFrame` | Ahorro de batería |

**Límites y casos borde:** cada canvas consume un contexto WebGL; el runtime los libera, pero abrir muchas ventanas con fondos puede agotar el límite antes de que el navegador los recicle. La animación no es imprescindible: sin WebGL la app sigue. El render usa `devicePixelRatio` limitado a 2 y escala automática. No hay configuración de usuario para desactivar el fondo.

**Evidencia / pruebas:** lectura de `background-runtime.ts` y `background-canvas.tsx`; observación en navegador.

```mermaid
flowchart TD
    A[BackgroundCanvas] --> B[mountBackground]
    B --> C{¿WebGL2?}
    C -- No --> D[fallback / unsupported]
    C -- Sí --> E[Compila escena + simulación]
    E --> F[Un solo rAF]
    F --> G[IntersectionObserver]
    F --> H[ResizeObserver]
    F --> I[prefers-reduced-motion]
    F --> J[MutationObserver de tema]
    K[Desmontaje] --> L[loseContext]
```

---

## W-S15 — Tema: inicialización, `trustlink-theme` y persistencia

**Estado:** Implementado
**Objetivo:** aplicar claro/oscuro de forma estable y recordar la elección.
**Actores:** `useThemeStore`, `index.html`, botones de tema.

**Disparador:** carga inicial o pulsación del botón de tema.

**Pasos:**
1. `readTheme` lee `trustlink-theme`; si no, `airdroid-theme`; si no, `dark`.
2. `index.html` repite la lectura antes de React para evitar el destello.
3. `initTheme` aplica el tema del store al DOM (`data-theme` y clase `dark`).
4. `setTheme` aplica al DOM, intenta persistir y actualiza el estado.
5. `toggleTheme` alterna entre `dark` y `light`.

**Interno (código):**
- `src/store/theme.ts` — `useThemeStore`, `applyTheme`, `initTheme`, `readTheme`.
- `index.html` — script inicial.
- `src/styles/light-theme.css`.

**Datos y estado:**
- `trustlink-theme` (`'dark'`/`'light'`); `airdroid-theme` como legado.

**Mensajes, endpoints o eventos:**
- Ninguno.

**Resultado:** tema consistente entre recargas y sincronizado con el fondo WebGL.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| `localStorage` bloqueado | Excepción capturada | Tema en memoria |
| Valor inválido | `readTheme` | `dark` |
| Cambio de tema | `MutationObserver` del fondo | Se recolorean las escenas |

**Límites y casos borde:** el tema es por navegador, no por cuenta. No hay opción «sistema» (`prefers-color-scheme`) salvo el valor por defecto `dark`. Si el script de `index.html` y el store quedan desincronizados por una edición manual de `localStorage`, `initTheme` corrige al montar.

**Evidencia / pruebas:** lectura de `theme.ts` y `index.html`; cambio de tema manual.

```mermaid
flowchart TD
    A[index.html] --> B[Lee trustlink-theme / airdroid-theme]
    B --> C[Aplica data-theme + dark]
    D[main.tsx] --> E[initTheme]
    E --> C
    F[Botón] --> G[toggleTheme]
    G --> H[setTheme]
    H --> I[localStorage trustlink-theme]
    H --> C
```

---

## W-S16 — Toasts, errores de UI y recuperación

**Estado:** Implementado
**Objetivo:** informar de acciones y fallos sin romper la pantalla.
**Actores:** cualquier página o componente.

**Disparador:** acción completada, error de comando/HTTP o excepción de render.

**Pasos:**
1. Toda acción del frontend (auth, landing, dashboard, admin, sesión) usa la fachada `notify.success/error/warning/info` o `notifyFromError` de `src/lib/notifications.ts`, que delega en `toast.add` del `ToastManager` de Base UI con timeouts por tipo.
2. `Toaster` (montado en `src/app/Providers.tsx`) renderiza el viewport y los estilos por tipo (`success`, `error`, `info`, `warning`, `loading`).
3. Las confirmaciones y alertas persistentes usan primitivas shadcn: `confirmAction` → `useConfirmStore` → `GlobalConfirmDialog` (`components/ui/alert-dialog.tsx`, Base UI `AlertDialog`); los avisos inline usan `Alert` / `AdminNotice` y los errores de formulario `Alert` dentro del diálogo.
4. `terminateSession({ reason })` emite `notify.warning('Sesión cerrada', …)` cuando el motivo no es `logout` (`offline`, `unauthorized`, `blocked`, `expired`), sin toasts genéricos en `services/http/client.ts` para evitar duplicados con los `Alert` de cada vista.
5. Los errores de comandos se muestran en el panel (`useDeviceCommand.error`) y además emiten `notify.error` desde `useDeviceMessages.ts`.
6. Un error de render lo captura `ErrorBoundary`, muestra el mensaje y ofrece «Recargar la página».
7. Los errores de red no se reintentan solos, salvo el refresh de `401`.

**Interno (código):**
- `src/lib/notifications.ts` — `notify`, `notifyFromError`, `DEFAULT_TIMEOUT`.
- `src/components/ui/toast.tsx` — `toast`, `Toaster`, `ToastProvider`.
- `src/store/confirm.ts` — `useConfirmStore`, `confirmAction`; `src/app/GlobalConfirmDialog.tsx`.
- `src/components/ui/alert-dialog.tsx` — `AlertDialog*`; `src/components/ui/alert.tsx` — `Alert*`; `src/pages/admin/components/AdminUI.tsx` — `AdminNotice`.
- `src/app/ErrorBoundary.tsx`, `src/app/Providers.tsx`.
- `src/hooks/useAdminResource.ts` — `adminError` (normalizador de texto, sin toast).

**Datos y estado:**
- Cola de toasts y petición de confirmación en memoria; sin persistencia.

**Mensajes, endpoints o eventos:**
- Ninguno propio; los textos dependen de cada acción.

**Resultado:** feedback inmediato y recuperación sin recargar toda la app, con confirmaciones accesibles en todo el frontend.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Error de render | `ErrorBoundary` | Pantalla de error + recargar |
| Error de comando | `error` local + `notify.error` | Mensaje en el panel y toast |
| Error HTTP con cuerpo | `response.data.error` | `notifyFromError` extrae el mensaje y emite toast de error |
| Timeout | Mensaje de timeout | El usuario puede reintentar |
| Toast duplicado | Cola | Se apilan |

**Límites y casos borde:** `ErrorBoundary` no captura errores asíncronos (promesas, `setTimeout`) ni errores en event handlers; esos deben capturarse localmente. Los toasts no se persisten ni se registran. No hay traducción automática de códigos HTTP; el mensaje depende del servidor. Un error de WebSocket se convierte en mensaje de comando, no en toast global. Al abrirse una nueva confirmación mientras hay otra pendiente, la anterior se resuelve como cancelada.

**Evidencia / pruebas:** lectura de `notifications.ts`, `toast.tsx`, `alert-dialog.tsx`, `GlobalConfirmDialog.tsx`, `session.ts`, `ErrorBoundary.tsx` y `useAdminResource.ts`; `npm.cmd run test` (10 archivos, 56 tests, 2027-01-01); `src/test/overviewStoragePanel.test.tsx` cubre avisos inline de almacenamiento; acciones manuales.

```mermaid
flowchart TD
    A[Acción] --> B{¿Éxito?}
    B -- Sí --> C[notify.success]
    B -- No --> D{¿Tipo?}
    D -- Comando --> E[error local + notify.error]
    D -- HTTP --> F[notifyFromError + Alert / AdminNotice]
    D -- Render --> G[ErrorBoundary]
    G --> H[Recargar página]
    I[Acción destructiva] --> J[confirmAction → AlertDialog global]
```

---

## W-S17 — Build, variables `VITE_*`, alias y tests

**Estado:** Implementado
**Objetivo:** compilar y verificar el panel con una configuración reproducible.
**Actores:** desarrollador, CI.

**Disparador:** `pnpm dev`, `pnpm build`, `pnpm test` o `pnpm check`.

**Pasos:**
1. Vite resuelve `@` → `./src` y carga `@vitejs/plugin-react` y `@tailwindcss/vite`.
2. En desarrollo escucha en `5173` con `host: true` y proxy `/api` y `/ws` (con `ws:true`) al servidor Websson.
3. `env.ts` normaliza `VITE_API_BASE` y `VITE_WS_BASE`; en producción ignora localhost y deriva `wsBase` del API u origen.
4. `build` ejecuta `tsc` y `vite build`; `manualChunks` separa react, mapas e iconos.
5. `typecheck` es `tsc --noEmit`; `lint` es `eslint .`; `test` es `vitest run`.
6. `check` encadena typecheck, lint, test y build.
7. Vitest usa jsdom y `src/test/setup.ts`; las pruebas actuales (10 archivos, 56 tests, 2027-01-01) son `smoke.test.ts`, `stale-device.test.ts`, `adminResponse.test.ts`, `recordFileName.test.ts`, `authSession.test.ts`, `httpClientSession.test.ts`, `sessionResilience.test.tsx`, `deviceSocketSession.test.ts`, `storageAnalytics.test.tsx` y `overviewStoragePanel.test.tsx`.

**Interno (código):**
- `vite.config.ts` — alias, proxy, `manualChunks`.
- `src/config/env.ts` — `env`.
- `package.json` — scripts y dependencias.
- `src/test/setup.ts`, `src/test/smoke.test.ts`, `src/test/stale-device.test.ts`, `src/test/adminResponse.test.ts`, `src/test/recordFileName.test.ts`, `src/test/authSession.test.ts`, `src/test/httpClientSession.test.ts`, `src/test/sessionResilience.test.tsx`, `src/test/deviceSocketSession.test.ts`, `src/test/storageAnalytics.test.tsx`, `src/test/overviewStoragePanel.test.tsx`.
- `.env.example`.

**Datos y estado:**
- `.env` local (no se versiona); `VITE_*` se incrustan en el bundle.

**Mensajes, endpoints o eventos:**
- Proxy de desarrollo hacia `https://wzdv3qk0-express-trustlink-control.apps-2.websson.cloud`.

**Resultado:** build reproducible y proxy de desarrollo funcional.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| `tsc` con errores | `build` falla | No se genera `dist/` |
| ESLint con errores | `lint` falla | `check` se detiene |
| Test falla | `vitest` no cero | `check` se detiene |
| `VITE_API_BASE` localhost en prod | Se ignora | Usa el origen |
| Proxy caído | `502` en dev | Peticiones fallan |

**Límites y casos borde:** el proxy solo aplica en desarrollo; en producción el panel debe servirse desde el mismo origen o con `VITE_API_BASE`/`VITE_WS_BASE` correctos. Las variables `VITE_*` son **públicas** en el bundle: nunca deben contener secretos. `pnpm` no está declarado con `packageManager`; los scripts funcionan con npm (en este entorno `npm.cmd`). La cobertura es **media** (10 archivos, 56 tests): hay componentes con Testing Library y WS simulado, pero no sockets reales ni E2E contra servidor/APK. **Limitación 2027-01-01:** `npm.cmd run typecheck` y `npm.cmd run build` fallan por 6 `TS6133` preexistentes ajenos al almacenamiento (`LoginForm.tsx`, `DashboardSidebar.tsx`, `OverviewSection.tsx`; ver `09-deuda-tecnica.md` #37); `npx.cmd vite build` sí compila.

**Evidencia / pruebas:** ejecución de `npm.cmd run typecheck` (6 `TS6133` preexistentes, 0 nuevos), `npm.cmd run lint` (0 errores, 22 warnings preexistentes), `npm.cmd run test` (10 archivos, 56 tests en verde) y `npx.cmd vite build` (OK) el 2027-01-01 (ver `doc/ingenieria/06-pruebas-y-verificacion.md`).

```mermaid
flowchart TD
    A[pnpm dev] --> B[Vite 5173 + proxy /api /ws]
    A --> C[Alias @ → src]
    D[pnpm build] --> E[tsc]
    E --> F[vite build]
    F --> G[dist/ + manualChunks]
    H[pnpm test] --> I[vitest + jsdom]
    J[pnpm check] --> E
    J --> K[eslint]
    J --> I
    J --> F
```

---

## W-S18 — Sincronización viva de la sesión y terminación centralizada

**Estado:** Implementado
**Objetivo:** mantener el perfil/rol/plan actualizado sin recargar la página, renovar el access antes de caducar, sincronizar login/logout entre pestañas y cerrar la sesión de forma única ante logout o rechazo definitivo, avisando sin desconectar si el servidor cae (`ADR-007`).
**Actores:** navegador, `Providers`, guardas, menú de usuario e interceptor HTTP.

**Disparador:** montaje de `Providers`, cambio de token, foco/visibilidad, `pageshow`, reconexión de red, expiración programada, temporizador, sonda `degraded`, acción manual o logout.

**Pasos:**
1. `useSessionSync()` (montado en `src/app/Providers.tsx`) usa `useAuthHydrated()` (`useSyncExternalStore` sobre `useAuthStore.persist`) para esperar la hidratación antes de decidir rutas o lanzar peticiones.
2. Al hidratar o cambiar `token`, llama a `resetSessionTermination()`, abre/reconecta `deviceSocket` si hay token (o lo cierra si no) y ejecuta `syncUser(true)`.
3. `syncUser()` respeta `USER_REFRESH_MIN_INTERVAL_MS` (10 s) salvo `force`, llama a `ensureFreshToken()` (que renueva aunque `expiresAt` haya pasado si hay `refreshToken`) y luego a `me()` (`GET /api/auth/me` vía `api`, con `setUserSyncing` activo); `setUser(user)` actualiza nombre, rol y plan sin recargar, y `markSessionVerified()` devuelve el estado a `online`.
4. Un listener `storage` sobre `trustlink-auth-v1` llama a `useAuthStore.persist.rehydrate()` para reflejar login/logout de otras pestañas; los cortes transitorios ya no escriben una clave vacía, así que no cierran las demás pestañas.
5. `visibilitychange`/`pageshow` (persisted) y `online` fuerzan `syncUser(true)`; `focus` sincroniza con throttle; `offline` llama a `markSessionDegraded()` (aviso sin logout).
6. Un temporizador dedicado programa `refreshAccessToken()` en `expiresAt - SESSION_REFRESH_SKEW_MS` (5 min de margen) y un intervalo de `USER_REFRESH_INTERVAL_MS` (60 s), o `SESSION_DEGRADED_PROBE_MS` (20 s) mientras el estado es `degraded`, refresca el usuario.
7. `deviceSocket.onAuthRequired()` solicita `refreshAccessToken()` si el servidor cerró `/ws/signal` con `4001/4003`; `reopen()` conserva las suscripciones al reconectar con el nuevo token.
8. Todo logout voluntario pasa por `terminateSession()`: cierra `deviceSocket`, ejecuta `logout()`, borra claves `trustlink-session-*`, reinicia `sessionStatus`, revoca `POST /api/auth/logout` con axios directo (best-effort, solo si `navigator.onLine !== false`) y redirige con `goToLogin()` (`BASE_URL` + `/login`). El guard `terminating` evita reentradas y `resetSessionTermination()` lo libera tras un nuevo login.
9. «Renovar sesión» (`sessionKeepAlive()` en `src/services/auth/keepAlive.ts`, en `DashboardUserMenu.tsx` y en `SessionStatusBanner.tsx`) ejecuta `ensureFreshToken()` + `/api/auth/me` bajo demanda con throttling `SESSION_KEEP_ALIVE_MIN_MS` (5 s) y feedback explícito.
10. `ProtectedRoute.tsx` muestra `Spinner` mientras `!isAuthed()` pero exista `refreshToken`: la restauración del access no redirige a `/login`.

**Interno (código):**
- `src/hooks/useSessionSync.ts` — `useSessionSync`, `useAuthHydrated`.
- `src/hooks/useSessionStatus.ts`, `src/services/auth/sessionStatus.ts` — estado de conectividad en memoria.
- `src/app/Providers.tsx`, `src/components/auth/SessionStatusBanner.tsx` — montaje y aviso global `degraded`.
- `src/app/guards/ProtectedRoute.tsx`, `src/app/guards/AdminGuard.tsx` — espera de hidratación/restauración con `Spinner` y lectura de rol actualizado.
- `src/services/auth/session.ts` — `terminateSession`, `clearDeviceSessionStorage`, `resetSessionTermination`.
- `src/services/auth/keepAlive.ts` — `sessionKeepAlive`.
- `src/services/auth/redirect.ts` — `goToLogin`.
- `src/services/auth/authService.ts` — `me`, `logoutOnServer`, propagación de `expires_in`.
- `src/services/realtime/deviceSocket.ts` — `onAuthRequired`, `reopen`, `connect`, backoff.
- `src/config/constants.ts` — `SESSION_REFRESH_*`, `SESSION_DEGRADED_*`, `SESSION_KEEP_ALIVE_MIN_MS`, `USER_REFRESH_*`, `RECONNECT_*`, `LOGOUT_REQUEST_TIMEOUT_MS`.

**Datos y estado:**
- `trustlink-auth-v1`: `user`, `token`, `refreshToken`, `expiresAt`; `userSyncing` solo en memoria.
- `trustlink-session-*` en `localStorage`: borrados al cerrar sesión en este dispositivo.
- `sessionStatus` (`connectivity`, `lastVerifiedAt`, `lastErrorAt`): solo en memoria, sin clave `localStorage`.

**Mensajes, endpoints o eventos:**
- `GET /api/auth/me` → `User` (actualiza `user.role`, `is_pro`, `is_active`, `display_name`).
- `POST /api/auth/refresh` → `{ access_token, expires_in, user? }`.
- `POST /api/auth/logout` con `{ refresh_token }` y `Authorization: Bearer` → revoca la sesión por `sid`.
- Eventos del navegador: `storage`, `focus`, `visibilitychange`, `pageshow`, `online`, `offline`.

**Resultado:** cambios de perfil/rol/plan visibles sin recargar, renovación automática del access y aviso sin desconexión si el servidor deja de estar en línea.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| `/api/auth/me` falla | `401`, `403`, red o `5xx` | El interceptor de `W-S04` renueva, marca `degraded` o cierra si es definitivo; `syncUser` no sobrescribe el usuario |
| `offline` del navegador | Sin red | `markSessionDegraded()`, aviso y sonda cada 20 s; tokens intactos |
| Refresh `401`/`403` definitivo | Sesión revocada o cuenta bloqueada | `terminateSession` → `/login` |
| `navigator.onLine === false` al cerrar | Sin petición | No se intenta revoke; se limpia estado local y se redirige |
| `POST /api/auth/logout` falla | Timeout 3 s o error de red | Best-effort: la sesión local ya quedó cerrada |
| Reentrada de cierre | Guard `terminating` activo | Segunda llamada ignorada hasta `resetSessionTermination()` |

**Límites y casos borde:** no hay cookies HttpOnly ni BFF (ver `ADR-005` y `ADR-007`). Un servidor caído mantiene la sesión local y avisa; si el rechazo del refresh llega a ser definitivo (30 días, revocación, bloqueo o rotación de secretos JWT en el servidor), se cierra sesión. La sincronización multi-pestaña depende de que el navegador emita `storage` (no se dispara en la misma pestaña).

**Evidencia / pruebas:** `src/test/authSession.test.ts` (7 tests), `src/test/httpClientSession.test.ts` (8 tests), `src/test/sessionResilience.test.tsx` (4 tests), `src/test/deviceSocketSession.test.ts` (2 tests), `src/test/storageAnalytics.test.tsx` (10 tests), `src/test/overviewStoragePanel.test.tsx` (10 tests); `npm.cmd run typecheck` (6 `TS6133` preexistentes, 0 nuevos), `npm.cmd run lint` (0 errores), `npm.cmd run test` (10 archivos, 56 tests) y `npx.cmd vite build` OK (2027-01-01); `npm.cmd run build` se detiene en `tsc` por los `TS6133` preexistentes #37.

```mermaid
flowchart TD
    A[Providers monta useSessionSync] --> B[useAuthHydrated]
    B --> C{¿Access vigente?}
    C -- Sí --> D[deviceSocket.reopen/connect + me vía api]
    C -- No, hay refreshToken --> R[Spinner en ProtectedRoute + ensureFreshToken]
    R -- Éxito --> D
    C -- No, sin refreshToken --> E[deviceSocket.close + /login]
    D --> F[setUser + markSessionVerified sin recargar]
    G[focus/visibility/pageshow/online/temporizador] --> D
    P[expiresAt - 5 min] --> Q[refreshAccessToken programado]
    H[storage de otra pestaña] --> I[persist.rehydrate] --> B
    J[offline / 401 fallido / 403 bloqueada / 5xx] --> T{¿Definitivo?}
    T -- Sí --> K[terminateSession]
    T -- No --> U[markSessionDegraded + banner + sonda 20 s]
    U --> G
    V[4001/4003 en WS] --> Q
    L[logout de menú] --> K
    K --> M[close WS + logout + limpiar trustlink-session-*]
    M --> N[POST /api/auth/logout best-effort]
    N --> O[goToLogin -> /login]
```
