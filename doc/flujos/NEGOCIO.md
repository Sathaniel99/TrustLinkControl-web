# Flujos de negocio del panel web

> **Última verificación:** 2027-01-01
> Plantilla: estado, objetivo, actores, precondiciones, disparador, pasos, código,
> datos, mensajes, resultado, errores, límites, evidencia y diagrama.
> Leyenda de estados en [`doc/README.md`](../README.md#leyenda-de-estados).
>
> El panel **no interpreta comandos**: los envía por `/ws/signal` y el servidor los
> reenvía a la APK. Las funciones de tiempo y filtros web son **locales** (ver W-B18).

---

## W-B01 — Landing pública y navegación

**Estado:** Implementado
**Objetivo:** presentar el producto, permitir iniciar sesión o registrarse y entrar al panel si ya hay sesión.
**Actores:** visitante, tutor autenticado.
**Precondiciones:** ninguna.

**Disparador:** navegación a `/`.

**Pasos:**
1. La cabecera muestra el logo, anclas `#beneficios`, `#como-funciona`, `#contacto`, el botón de tema y las acciones de sesión.
2. Sin token se ofrecen «Iniciar sesión» y «Crear cuenta», que abren `AuthDialogs`; con token se muestra `DashboardUserMenu`.
3. Las secciones de beneficios, pasos y destacados son contenido estático, no métricas; los CTA abren el registro o la página de login.
4. El formulario de contacto valida con `contactSchema` en el navegador y envía `name`, `email` y `message` a `POST /api/landing/comments` con `api.post` (sin `Authorization`). En éxito muestra `Alert` en línea + `notify.success` y limpia los campos; en error emite `notifyFromError` y conserva los valores.
5. El botón de tema alterna claro/oscuro y persiste la preferencia (ver W-B29).

**Interno (código):**
- `src/pages/landing/LandingPage.tsx` — `LandingPage`, `handleSubmit`, `benefits`, `steps`.
- `src/pages/landing/components/AuthDialogs.tsx` — diálogos de login/registro embebidos.
- `src/pages/landing/components/ComoFunciona.tsx` — sección de pasos con `ScrollStory`; `Step.visual` es obligatorio para los 7 pasos y ya no hay fallback numérico (`StepVisual` eliminado).
- `src/pages/landing/components/steps/StepPanel.tsx` — `StepPanel`, `StaticToggle` y `StaticCheck`: marco y controles decorativos compartidos (`aria-hidden`, `pointer-events-none select-none`, ancho `w-64 sm:w-72`), sin elementos enfocables.
- `src/pages/landing/components/steps/CreateAccountStep.tsx`, `RulesStep.tsx`, `ScreenTimeStep.tsx`, `WebFilterStep.tsx`, `ActivityStep.tsx` — esquemas estáticos sobre `StepPanel` (formulario, reglas/horarios, anillo de tiempo y rutina, categorías y dominio bloqueado, minigráfico y recuento de actividad); solo tokens del tema, `lucide-react`, `Badge` y `Progress`.
- `src/pages/landing/components/steps/VincularDeviceStep.tsx` — `VincularDeviceStep`/`ProgressBar`: dos `Android` (`w-20 shrink-0`, marco y pantalla con tokens) sobre `StepPanel` (cabecera «Vincular dispositivo · Android»), con `StatusBar`/`BottomNav` minimalistas y tres fases (`loading` → `linking` → `linked`): móvil 1 «Instalando»/`Spinner` → «Instalado»/`Check` con `ProgressBar` en `bg-primary` (`onComplete={handleInstallComplete}`, respeta `prefers-reduced-motion`); móvil 2 «Esperando…» → «Código de vinculación» (código enmascarado con `Skeleton`, píldora estática «Vincular»/«Vinculando» y `Badge variant="success"` «Vinculado correctamente»). Sin colores fijos ni elementos enfocables bajo `aria-hidden`.
- `src/pages/landing/components/steps/AlertsStep.tsx` — `AlertsStep`/`StepPanel`: feed estático de 3 avisos sobre `StepPanel` (cabecera `BellRing` · «Alertas» · «En tiempo real»), con tiles `bg-primary/10 text-primary`, hora y `Badge` por severidad («Bloqueado», «21:00», «Registrado», con clases de contraste AA en claro y oscuro) y fila inferior «Notificaciones activas» + `StaticToggle`. Sin `NotificationBell`, `inert`, `animate-pulse` ni contador inventado; `NotificationBell.tsx` se conserva intacto para la cabecera real.
- `src/components/dashboard/DashboardUserMenu.tsx` — `DashboardUserMenu` cuando `isAuthed()`.
- `src/components/ThemeToggle.tsx` — `ThemeToggle` (alternador compartido, variante `pill` en landing).
- `src/pages/landing/components/Contact.tsx` — `Contact`, `onSubmit`: valida con `zodResolver(contactSchema)`, envía con `api.post(API_ENDPOINTS.landing.comments, values)`, gestiona `isSubmitting`, `sent` (`Alert` en línea) y `notify`/`notifyFromError`; sin `console.log` de PII.
- `src/schemas/landing/contact.ts` — `contactSchema`, `ContactFormValues`: `name` 2–80, `email` ≤160 válido, `message` 10–1000.
- `src/lib/endpoints.ts` — `API_ENDPOINTS.landing.comments` (`/api/landing/comments`).
- `src/services/http/client.ts` — `PUBLIC_ENDPOINTS` / `isPublicEndpoint`: exime esta ruta de refresh, bloqueo de cuenta y cierre de sesión por `502/503/504`.
- `src/store/theme.ts` — `useThemeStore`, `toggleTheme`, `setTheme`.

**Datos y estado:**
- `localStorage.trustlink-theme` (tema).
- Estado React local del formulario (`isSubmitting`, `sent`, valores de `react-hook-form`); los comentarios se persisten en el servidor (`landing_comments`, S-B18), no en `localStorage`.

**Mensajes, endpoints o eventos:**
- `POST /api/landing/comments` → `201 { message, id, created_at }` (público, sin token; 5 envíos/10 min por IP en servidor).

**Resultado:** el visitante conoce el producto, accede al registro o al login y puede enviar una recomendación que queda guardada para revisión del equipo; el tutor autenticado ve el menú de cuenta.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Campos inválidos | `contactSchema` (cliente); `400 { error, details }` (servidor) | No se envía / valores conservados + `notifyFromError` |
| `429` rate limit | `{ statusCode:429, error }` | `notifyFromError` con el mensaje del servidor; valores conservados |
| Servidor inalcanzable / `502/503/504` | Sin respuesta | `notifyFromError`; **no** cierra sesión ni pide refresh (ruta pública) |
| Token ausente | Se muestran login/registro | Nada |
| Error de tema en `localStorage` | Se ignora | El tema sigue en memoria |

**Límites y casos borde:** el formulario guarda `name`, `email` y `message` para revisión del equipo (lo dice explícitamente), **no** se publica en la landing ni envía correos; los comentarios son visibles solo para el administrador del servidor. La landing no ofrece descarga directa de la APK (solo el panel admin, W-B30). Los CTA cambian según `isAuthed()` en el momento del render.

**Evidencia / pruebas:** lectura de `LandingPage.tsx` y `AuthDialogs.tsx`; prueba de humo `src/test/smoke.test.ts`. El alternador de tema usa `ThemeToggle` (`variant="pill"`, con `TextMorph` en la etiqueta) controlado por `useThemeStore`; la tarjeta del hero es un esquema ilustrativo marcado como ejemplo, sin datos ni métricas inventadas. La paleta light de `.landing-page` y `src/styles/light-theme.css` separa fondo, cards y borde (2026-12-22). Responsividad del segundo teléfono de `VincularDeviceStep` verificada en navegador a 320, 375, 640, 768 y 1280 px (0 elementos recortados en `android-screen`, `scrollWidth === clientWidth`, `axe` 0 violaciones) el 2026-12-25. Los 7 visuales de `ComoFunciona` verificados en navegador en los mismos anchos y en tema claro/oscuro: `overflow === 0` en cada panel, sin recortes de contenido en los 7 pasos (solo el `marquee` decorativo de `AlertsStep` se desplaza intencionadamente dentro de su contenedor), `axe-core` 0 violaciones (44 passes, 1 `incomplete` preexistente) y `detect.js` 111 hallazgos (por debajo de la línea base de 112). Rediseño de `VincularDeviceStep` con dos `Android` sobre `StepPanel` verificado el 2026-12-26 en los mismos anchos y temas: `overflow === 0`, 0 elementos recortados respecto al panel y a `[data-slot="android-screen"]`, 0 enfocables bajo `aria-hidden`, las tres fases (`loading`, `linking`, `linked` con «Vinculado correctamente») sin recortes, `axe-core` 0 violaciones y `detect.js` 107 hallazgos (4 menos que los 111 anteriores al retirar los puntos de `StatusBar`); wiring conservado en 362/363. Rediseño de `AlertsStep` como feed de avisos sobre `StepPanel` verificado el 2026-12-26 en los mismos anchos y temas: `overflow === 0`, 0 recortes y 0 enfocables, `axe-core` 0 violaciones en claro y oscuro tras ajustar el contraste de los `Badge`, `detect.js` 106 hallazgos (1 menos, 0 en `AlertsStep.tsx`) y wiring 362/363 sin cambios. Guardado de comentarios verificado el 2026-12-26 en navegador (Edge vía `agent-browser`, `XMLHttpRequest` simulado para `201`/`400`/`429`/`503`): `201` muestra `Alert` «Comentario guardado» + toast y limpia los campos; `400`/`429`/`503` conservan los valores y muestran `notifyFromError` sin cerrar sesión; consola vacía (sin PII) y `axe-core` 0 violaciones en `#contacto` (15 passes); `typecheck`, `lint` (0 errores, 13 warnings), `test` 27/27 y `build` en verde.

```mermaid
flowchart TD
    A[Visita /] --> B{¿Token en el store?}
    B -- No --> C[Botones Iniciar sesión / Crear cuenta]
    C --> D[AuthDialogs]
    B -- Sí --> E[DashboardUserMenu]
    A --> F[Formulario de contacto]
    F --> G[POST /api/landing/comments]
    G -- 201 --> H[setSent true + limpiar campos + notify.success]
    G -- 400/429/503 --> K[notifyFromError + conservar valores]
    A --> I[Botón de tema]
    I --> J[trustlink-theme]
```

---

## W-B02 — Registro de cuenta y visualización del Parent ID

**Estado:** Implementado
**Objetivo:** crear una cuenta de tutor en el servidor y mostrar el Parent ID para vincular teléfonos.
**Actores:** visitante.
**Precondiciones:** email no registrado.

**Disparador:** formulario de registro en `/register` o en el diálogo de la landing.

**Pasos:**
1. El formulario valida nombre (opcional), email y contraseña (mínimo 8) y confirmación local.
2. Envía `POST /api/auth/register` con `{ email, password, display_name }` mediante `authService.register`.
3. El servidor responde `201` con `parent_id` y `user`.
4. La UI muestra el Parent ID con botón de copia y un aviso de que ya puede vincularse desde la APK.
5. **No se guardan tokens ni se inicia sesión**; el usuario debe ir a `/login`.

**Interno (código):**
- `src/pages/auth/Register.tsx` — página de registro.
- `src/pages/auth/components/RegisterForm.tsx` — validación, `register(...)`, estado de éxito.
- `src/services/auth/authService.ts` — `register`.
- `src/lib/endpoints.ts` — `API_ENDPOINTS.auth.register`.
- `src/types/api/auth.ts` — `RegisterResponse`.

**Datos y estado:**
- Fila nueva en `users` del servidor (fuera de este repositorio).
- No se escribe `trustlink-auth-v1`; no hay sesión local.

**Mensajes, endpoints o eventos:**
- `POST /api/auth/register` → `201 { message, parent_id, user }`.

**Resultado:** cuenta creada; el Parent ID queda visible y copiable.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Datos inválidos | `400` con `details` | Mensaje de error; no se crea cuenta |
| Email ya registrado | `409` | «El email ya está registrado» |
| Rate limit | `429` | Mensaje de espera |
| Red caída o timeout (30 s) | Error de axios | Mensaje genérico; el formulario conserva datos |
| Contraseñas distintas | Validación local | No se envía |

**Límites y casos borde:** no hay verificación por correo, captcha ni recuperación de contraseña desde la web. El Parent ID se muestra una sola vez en esta pantalla; después se consulta en el perfil (W-B19).

**Evidencia / pruebas:** lectura de `RegisterForm.tsx` y `authService.ts`; registro probado contra el servidor de desarrollo.

```mermaid
sequenceDiagram
    participant U as Visitante
    participant W as Panel
    participant S as Servidor
    U->>W: Completa registro
    W->>W: Valida email y contraseñas
    W->>S: POST /api/auth/register
    alt email libre
        S-->>W: 201 { parent_id, user }
        W-->>U: Muestra Parent ID + copiar
    else duplicado o inválido
        S-->>W: 409 / 400
        W-->>U: Mensaje de error
    end
```

---

## W-B03 — Login, logout y sesión persistente

**Estado:** Implementado
**Objetivo:** autenticar al tutor, mantener la sesión entre recargas y cerrarla de forma explícita.
**Actores:** tutor y administrador.
**Precondiciones:** cuenta existente y activa.

**Disparador:** formulario de `/login`, diálogo de la landing o «Cerrar sesión» del menú.

**Pasos:**
1. `LoginForm` valida email/contraseña y llama a `POST /api/auth/login`.
2. Recibe `{ access_token, refresh_token, user }` y ejecuta `login(user, token, refreshToken)` en el store.
3. El store persiste `user`, `token` y `refreshToken` en `localStorage.trustlink-auth-v1`.
4. Navega a `/dashboard`; `ProtectedRoute` solo comprueba la presencia de `token`.
5. `useSessionSync()` renueva el access proactivamente (`SESSION_REFRESH_SKEW_MS` = 5 min, programado desde `expiresAt - skew`, reforzado en foco/visibilidad/pageshow) y refresca perfil/rol/plan desde `/api/auth/me`. Si el access caducó pero hay `refreshToken`, `ProtectedRoute` muestra el `Spinner` y `ensureFreshToken()` renueva sin redirigir.
6. Ante un `401`, el cliente HTTP comparte un único refresh (single-flight) con hasta 3 intentos ante fallos transitorios; si el servidor rechaza el refresh de forma definitiva, `terminateSession()` limpia la sesión y redirige a `/login`. Si el servidor está caído (`502/503/504`, sin red, timeout), `markSessionDegraded()` notifica y **conserva la sesión**, reintentando automáticamente (`ADR-007`).
7. «Cerrar sesión» y «Renovar sesión» están en `DashboardUserMenu.tsx`: el primero llama a `terminateSession({ reason: 'logout' })` (limpia store, cierra WS, borra `trustlink-session-*` y revoca en `/api/auth/logout` best-effort); el segundo llama a `sessionKeepAlive()` (`ensureFreshToken()` + `/api/auth/me`).

**Interno (código):**
- `src/pages/auth/Login.tsx`, `src/pages/auth/components/LoginForm.tsx`.
- `src/store/auth.ts` — `useAuthStore.login`, `logout`, `isAuthed`, `persist`.
- `src/app/guards/ProtectedRoute.tsx` — espera hidratación y conserva la ruta si hay `refreshToken`.
- `src/services/http/client.ts` — `refreshAccessToken`, `ensureFreshToken`, interceptores de `Bearer` y refresh.
- `src/services/auth/session.ts` — `terminateSession`; `src/services/auth/sessionStatus.ts` — `markSessionDegraded`/`markSessionVerified`; `src/services/auth/keepAlive.ts` — `sessionKeepAlive`.
- `src/hooks/useSessionSync.ts`, `src/hooks/useSessionStatus.ts`, `src/components/auth/SessionStatusBanner.tsx`, `src/components/dashboard/DashboardUserMenu.tsx`.

**Datos y estado:**
- `localStorage.trustlink-auth-v1` (Zustand persist).
- El token de acceso viaja en `Authorization: Bearer`; el refresh solo al endpoint de refresh.

**Mensajes, endpoints o eventos:**
- `POST /api/auth/login` → `{ access_token, refresh_token, expires_in, user }`.
- `POST /api/auth/refresh` → `{ access_token, expires_in, user }`.
- `POST /api/auth/logout` → `{ ok: true }`; la web lo llama de forma best-effort desde `terminateSession({ revoke: true })` al cerrar sesión voluntariamente.
- `GET /api/auth/me` → `User` (verificación manual y sincronización de perfil/rol).

**Resultado:** sesión persistente mientras el refresh sea válido y la cuenta esté activa; ante caída del servidor se notifica sin desconectar.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Credenciales incorrectas | `401` | Mensaje; no se guarda sesión |
| Cuenta bloqueada | `403` | Mensaje; no se guarda sesión |
| Rate limit | `429` | Mensaje de espera |
| Refresh revocado/expirado | `401` en refresh | `terminateSession()` → `/login` |
| Sin red / timeout / `502/503/504` | Error de axios | Aviso `degraded`, sesión local intacta, reintentos automáticos; sin logout |

**Límites y casos borde:** el refresh **no rota**; el token vive en `localStorage` (expuesto a XSS). `ProtectedRoute` no valida el rol ni la firma del token; el servidor es quien rechaza. Un logout con access caducado puede no revocar en servidor porque `/api/auth/logout` exige `requireUser`. Si el servidor sigue caído hasta la expiración real del refresh, el siguiente refresh `401` cierra la sesión.

**Evidencia / pruebas:** `src/test/httpClientSession.test.ts`, `src/test/sessionResilience.test.tsx`, `src/test/authSession.test.ts`; login/refresh probados contra el servidor.

```mermaid
sequenceDiagram
    participant U as Usuario
    participant W as Panel
    participant S as Servidor
    U->>W: Email + contraseña
    W->>S: POST /api/auth/login
    S-->>W: access + refresh + user
    W->>W: persist trustlink-auth-v1
    W-->>U: /dashboard
    Note over W,S: Cada petición añade Bearer
    S-->>W: 401 (token caducado)
    W->>S: POST /api/auth/refresh
    alt refresh válido
        S-->>W: access nuevo
        W->>S: reintenta petición original
    else servidor inalcanzable
        W-->>U: Aviso "Servidor no disponible" + reintentos (sesión intacta)
    else refresh revocado/expirado
        W->>W: terminateSession + /login
    end
```

---

## W-B04 — Panel principal: resumen del ecosistema

**Estado:** Implementado (analítica de almacenamiento real en `OverviewStoragePanel` con tolerancia legacy; datos familiares locales/preview)
**Objetivo:** ofrecer una vista agregada del dispositivo seleccionado, sus datos reales de uso y almacenamiento (`storage.stats`) y el estado de la familia.
**Actores:** tutor.
**Precondiciones:** sesión iniciada; opcionalmente un dispositivo vinculado.

**Disparador:** `/dashboard` o «Ir al panel».

**Pasos:**
1. `Dashboard` renderiza `OverviewSection` dentro de `DashboardLayout`.
2. Se toman los dispositivos del `deviceStore` y el seleccionado; `OverviewSection` invoca `useDeviceFacts(selectedDevice?.id, selectedDevice?.online)` y `useStorageAnalytics(selectedDevice?.id, selectedDevice?.online)`.
3. `useDeviceFacts` (sin cambios en este cambio) mantiene la suscripción WS del dispositivo (`deviceSocket.subscribe`), consulta al montar/cambiar de dispositivo y ante cada `event`/`presence`: `storage.stats` (timeout 15 s), `usage.stats` (timeout 20 s) e `internal.list` sobre varias rutas multimedia (timeout 15 s por ruta), en paralelo; no tiene temporizador periódico ni dedupe real. `OverviewSection` sigue usando `facts.usage`, `facts.canSend` y `facts.openUsageSettings`, pero `OverviewStats` y `OverviewStoragePanel` ya no leen `facts.storage`. `Storage.tsx` y `Time.tsx` siguen consumiendo `useDeviceFacts` con el esquema legacy; por eso el resumen lanza `storage.stats` dos veces (deuda registrada en `ingenieria/09-deuda-tecnica.md`).
4. `useStorageAnalytics`:
   - `canSend = !!deviceId && online && connected`, con `useSocketConnected()` (`src/pages/dashboard/hooks/useDevicePresence.ts`). No crea suscripción propia `presence`/`event`: reutiliza la suscripción que `useDeviceFacts` mantiene para el dispositivo seleccionado y solo envía comandos si `canSend`.
   - En `useEffect` por `[deviceId, canSend]`: aborta la petición anterior e invalida su generación; resetea `stats`/`error` solo al cambiar de `deviceId`; limpia `loading`/`refreshing`; si `canSend`, consulta al montar/cambiar de dispositivo o al recuperar socket con `deviceCommands.storageStats(deviceId, { forceRefresh:false, timeoutMs: STORAGE_REQUEST_TIMEOUT_MS })` (14 s). Repite cada 60 s (`STORAGE_POLL_INTERVAL_MS`) únicamente con `document.visibilityState === 'visible'` y al volver a visible por `visibilitychange`.
   - Las respuestas automáticas llevan la época (`manualEpochRef`): una respuesta antigua se descarta si hubo un «Actualizar» posterior; los `AbortError` se ignoran sin mostrarse como error; el desmontaje o cambio de conexión/dispositivo aborta también la petición manual y limpia su estado.
   - Botón «Actualizar almacenamiento» (`refresh()`): deshabilitado sin dispositivo, sin `canSend` o mientras `refreshing`; envía `force_refresh:true` y, si la respuesta trae `refreshing === true`, sondea cada 2,5 s (`STORAGE_REFRESH_POLL_MS`) con `force_refresh:false` mientras `refreshing === true` o hasta observar `computed_at` nuevo con `stale === false`, con tope de 40 s (`STORAGE_REFRESH_MAX_WAIT_MS`). No existe evento `storage.updated`; si la APK no trae `refreshing` (legacy), no se sondea.
5. Presentación en `OverviewStoragePanel` (`analytics: StorageAnalyticsState`):
   - `stats === null`: empty state de selección de dispositivo, «Consultando almacenamiento…», error de transporte o «El dispositivo está desconectado.» / «Sin conexión en tiempo real para consultar el almacenamiento.» según `selectedDevice.online`.
   - `stats.available !== true`: muestra `stats.error` o `stats.warning` o el genérico «La APK no pudo leer el almacenamiento.»; nunca pinta barra ni `0 B`; `StorageNotices` añade error de actualización, aviso sin conexión o avisos de cobertura/permiso sin duplicar el mensaje principal; «Desactualizado» es un indicador de estado.
   - `available === true` con `breakdown` (APK `11`/`3.4.0`): `used` / `total`, `Progress` con `percent`, «Libre: free», indicadores «En caché» (`from_cache`), «Desactualizado» (`stale`) y «Actualizando…» (`refreshing`), antigüedad «Calculado …» a partir de `computed_at`; filas Imágenes, Vídeos, Audio, Documentos, APKs y Otros con bytes y conteo cuando está disponible. `breakdown.other` no trae `count` y no se inventa. Una categoría con `available:false` nunca se pinta como `0 B`: imágenes/vídeos con `partial_media_access === true` muestran «Acceso parcial»; el resto, «Sin permiso» o `—`. Con `query_available:false` se muestran `used`/`free` de `StatFs`, el `warning` de MediaStore y las categorías como `—`. Avisos visibles siempre con `coverage === 'partial'`, `partial_media_access`, `stats.warning`, error de refresco o `canSend === false` conservando los últimos datos.
   - `available === true` sin `breakdown` (APK ≤ `10`/`3.3.0`): filas Fotos, Vídeos, Audio y Otros con `images_bytes`, `videos_bytes`, `audio_bytes` y `other_bytes`; con `media_available === false` los medios muestran «Sin permiso» (no `0 B`) y `other_bytes:-1` muestra `—`. Se muestra «Actualiza la APK en el teléfono para ver documentos y APKs» y, si alguna fila vale `0 B`, el aviso de que en una APK antigua puede deberse a falta de permiso.
   - `OverviewStats` usa el nuevo `stats` solo para la tarjeta «Almacenamiento usado» (`available` + `percent`/`used`/`total`); sin datos reales muestra `-` y «Sin datos reales». `MockDataBadge` no se aplica a almacenamiento real ni a esta tarjeta; permanece en reglas/rutinas locales.
6. El gráfico semanal usa `usage.daily`; sin datos explica si falta permiso y ofrece `usage.settings`.
7. Los paneles de dispositivos, rutinas y almacenamiento navegan a sus secciones.
8. Si no hay datos reales se muestra un estado vacío explícito.

**Interno (código):**
- `src/pages/dashboard/pages/Dashboard.tsx` — entrada.
- `src/pages/dashboard/pages/OverviewSection.tsx` — `OverviewSection`, `OverviewStats`, `WeeklyUsagePanel`, `RoutinesPanel`, `OverviewStoragePanel` y auxiliares `storageBytesLabel`, `breakdownStorageRows`, `legacyStorageRows`, `storageNotices`, `StorageNotices`.
- `src/hooks/useStorageAnalytics.ts` — `useStorageAnalytics`, `storageErrorMessage`, `StorageAnalyticsState`.
- `src/types/device/storage.ts` — `StorageStatsResponse`, `StorageBreakdown`, `StorageBreakdownCategory`, `StorageBreakdownOther`, `hasStorageBreakdown`.
- `src/services/device/commands.ts` — `deviceCommands.storageStats`, `StorageStatsOptions` (wrapper de `deviceSocket.request`).
- `src/lib/endpoints.ts` — `DEVICE_COMMANDS.storageStats = 'storage.stats'`.
- `src/config/constants.ts` — `STORAGE_POLL_INTERVAL_MS`, `STORAGE_REQUEST_TIMEOUT_MS`, `STORAGE_REFRESH_POLL_MS`, `STORAGE_REFRESH_MAX_WAIT_MS`.
- `src/hooks/useDeviceFacts.ts` — consultas reales de uso/medios (no modificado) y suscripción WS; `refresh`, `openUsageSettings`.
- `src/store/devices.ts` — `useSelectedDevice`.

**Datos y estado:**
- `deviceStore` persistido (`trustlink-devices-v1`) para lista y selección.
- `familyStore` persistido (`trustlink-family-v1`) para límites/rutinas (local/preview).
- `stats`, `loading`, `refreshing`, `error` y refs (`generationRef`, `manualEpochRef`, controladores y `autoInFlightRef`) viven solo en memoria de `useStorageAnalytics`; no se persiste almacenamiento en `localStorage`.
- La caché de 30 min y el snapshot `storage_stats_snapshot.json` viven únicamente en la APK; la web no cachea entre recargas.

**Mensajes, endpoints o eventos:**
- Comandos: `storage.stats` (con `payload.force_refresh` booleano directo), `usage.stats`, `internal.list` (varias rutas), `usage.settings`.
- WS: `event` y `presence` refrescan `useDeviceFacts`; `useStorageAnalytics` solo usa el estado de conexión y su propio temporizador/visibilidad. No hay `storage.updated`.
- Errores correlacionados del servidor (`not_subscribed`, `device_offline`, `access_expired`, `admin_access_required`, `forbidden`): `deviceSocket.request` rechaza con `Error(payload.message)` (ignora `payload.code`).

**Resultado:** resumen comprensible con datos reales del dispositivo; el almacenamiento se presenta con desglose real cuando la APK lo envía, degradado de forma explícita si faltan permisos/consulta o si la APK es legacy, sin convertir nunca `available:false` en `0 B`.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| APK no responde | Timeout de `storage.stats` (14 s en el hook) | Error «Tiempo de espera agotado al consultar el almacenamiento»; sin `stats` no hay `0 B`; con datos previos se conservan y se avisa «No se pudo actualizar: …» |
| Dispositivo offline / WS cerrado | `canSend=false` | No se envían comandos; botón deshabilitado; empty «El dispositivo está desconectado.» o aviso si ya había datos |
| Sin suscripción / acceso denegado | `Error(payload.message)` del servidor | «No estás suscrito a ese dispositivo» o mensaje literal; nunca `0 B` |
| APK responde `payload.error` | `deviceSocket.request` rechaza aunque sea `type:'response'` | `error` visible; si es la primera carga no hay estadísticas; si había datos se muestran con aviso |
| `StatFs` falla | `available:false` sin `error` (con o sin `warning`) | Empty con `warning`/genérico «La APK no pudo leer el almacenamiento.»; sin barra ni `0 B` |
| MediaStore falla con `StatFs` OK | `available:true`, `query_available:false`, `warning` | Se pintan `used`/`free`/`percent` y aviso; categorías `—` |
| Categoría sin permiso / acceso parcial | `breakdown.*.available:false`, `partial_media_access` | «Acceso parcial» en imágenes/vídeos si aplica; «Sin permiso»/`—`; nunca `0 B` |
| Cobertura parcial | `coverage:'partial'` | Aviso visible siempre (documentos/APKs/otros pueden estar incompletos) |
| APK legacy ≤ 10/3.3.0 | Sin `breakdown`; `other_bytes:-1` si `!media_available` | Filas legacy, «Actualiza la APK en el teléfono para ver documentos y APKs» y aviso de falsos `0 B`; sin documentos/APKs |
| Sin permiso de uso | `usage.permission === false` | CTA «Abrir permiso en el teléfono» |
| Sin dispositivos | Lista vacía | Texto «No hay dispositivos vinculados» |

**Límites y casos borde:** «Reglas en vista previa» se calcula con el **estado familiar local**, no con reglas aplicadas por el servidor; el panel de rutinas añade «solo en el panel». El «Límite local» y «Sin datos reales» se muestran como tales, sin presentarlos como valores aplicados al teléfono. La selección de dispositivo se conserva entre sesiones; los datos de almacenamiento se refrescan solo con la página montada y se pierden al recargar (la caché real está en la APK). Con `coverage === 'partial'` (sin acceso total de archivos) documentos/APKs/otros solo reflejan lo indexado por MediaStore (ST-01). Con APK legacy puede haber falsos `0 B` sin permiso (ST-07) y `force_refresh` se ignora. `useDeviceFacts` sigue lanzando `storage.stats` en paralelo en el resumen y `Storage.tsx`/`Time.tsx` aún leen solo campos legacy (fuera de alcance). `deviceSocket.request` no expone `payload.code` (solo el mensaje) y no rechaza `waiters` al hacer `unsubscribe`. La tarjeta superior «Almacenamiento usado» puede mostrar `percent` de `StatFs` con `query_available:false`; el aviso de desglose no disponible está en el panel.

**Evidencia / pruebas:** lectura de `OverviewSection.tsx`, `useStorageAnalytics.ts`, `commands.ts`, `endpoints.ts`, `types/device/storage.ts`, `useDeviceFacts.ts` y `deviceSocket.ts`; `src/test/storageAnalytics.test.tsx` (10 tests) y `src/test/overviewStoragePanel.test.tsx` (10 tests); `npm.cmd run test` 10 archivos/56 tests en verde (2027-01-01); `npm.cmd run typecheck` con exactamente los 6 `TS6133` preexistentes y 0 nuevos; `npm.cmd run lint` 0 errores/22 warnings preexistentes; `npx.cmd vite build` OK (el script `build` se detiene en `tsc` por los `TS6133` ajenos). Sin E2E real con APK/servidor en esta sesión (sin dispositivo físico y PostgreSQL local caído).

```mermaid
flowchart TD
    A[/dashboard/] --> B[OverviewSection]
    B --> C[deviceStore: seleccionado]
    C --> D[useDeviceFacts]
    C --> E[useStorageAnalytics]
    D -->|timeout 15 s / 20 s / 15 s por ruta; al montar y en event/presence| F[storage.stats · usage.stats · internal.list]
    D -.->|uso heredado en Storage.tsx y Time.tsx| F
    E -->|montar, cada 60 s visible, visibilitychange; timeout 14 s| G[storage.stats force_refresh:false]
    E -->|botón Actualizar: force_refresh:true + sondeo 2,5 s hasta 40 s| G
    G --> H[deviceCommands.storageStats → deviceSocket.request]
    F --> H
    H --> I[Panel: OverviewStats + OverviewStoragePanel]
    F -->|usage.daily| J[WeeklyUsagePanel]
    B --> K[familyStore: rutinas y reglas locales]
```

---

## W-B05 — Lista, selección y renombrado de dispositivos

**Estado:** Implementado
**Objetivo:** ver los teléfonos vinculados, elegir el activo, renombrarlo y acceder a su ficha.
**Actores:** tutor.
**Precondiciones:** sesión iniciada.

**Disparador:** `/dashboard/devices` o el selector de dispositivo.

**Pasos:**
1. La lista se ordena con el dispositivo seleccionado primero.
2. Cada tarjeta muestra nombre/modelo, online/última conexión, batería, uso local y versión de Android.
3. «Seleccionar» actualiza `selectedId`; «Ver detalle» selecciona y navega a `/dashboard/device/:id`.
4. «Renombrar» abre un campo en línea; valida 1–80 caracteres y llama `PATCH /api/devices/:id` con `{ name }`.
5. Si el PATCH falla, el nombre no cambia y se muestra error.
6. «Pausar/Reanudar» y «Compartir/Ocultar ubicación» actualizan **solo** el store familiar local.
7. «Revocar acceso» se documenta en W-B21.

**Interno (código):**
- `src/pages/dashboard/pages/devices.tsx` — `DevicesSection`, `saveName`, `revoke`.
- `src/store/devices.ts` — `renameDevice`, `selectDevice`, `upsert`.
- `src/services/devices/devicesService.ts` — `renameDevice`.
- `src/pages/dashboard/layout/DashboardLayout.tsx` — botón «Vincular dispositivo».

**Datos y estado:**
- `trustlink-devices-v1`: lista, selección y nombre.
- `trustlink-family-v1`: pausa, ubicación y uso local por dispositivo.

**Mensajes, endpoints o eventos:**
- `PATCH /api/devices/:id` `{ name }` → `{ device }`.
- Sin comandos WS para pausa ni ubicación.

**Resultado:** el tutor identifica y renombra sus dispositivos y entra a la ficha.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Nombre vacío o >80 | Validación local | No se envía |
| `403`/`404` al renombrar | Error del servidor | Mensaje; nombre anterior |
| Red caída | Error de axios | Mensaje; nombre anterior |
| Lista vacía | Estado vacío | Invita a usar el Parent ID en la APK |

**Límites y casos borde:** pausa y compartición de ubicación **no** se aplican en el dispositivo (brecha, ver W-B18 y deuda). El renombrado no refleja cambios hechos por otro panel hasta recargar la lista. El ID mostrado en la URL es el UUID interno `devices.id`, no el `device_id` `AND-…`.

**Evidencia / pruebas:** lectura de `devices.tsx`, `store/devices.ts` y `devicesService.ts`.

```mermaid
sequenceDiagram
    participant U as Tutor
    participant W as Panel
    participant S as Servidor
    U->>W: Selecciona dispositivo
    W->>W: selectedId en deviceStore
    U->>W: Renombrar + Guardar
    W->>W: Valida 1–80 caracteres
    W->>S: PATCH /api/devices/:id { name }
    alt éxito
        S-->>W: { device }
        W-->>U: Nombre actualizado + actividad local
    else error
        S-->>W: 4xx/5xx
        W-->>U: Mensaje y nombre anterior
    end
```

---

## W-B06 — Vinculación de un dispositivo (`PairingDialog`)

**Estado:** Parcial
**Objetivo:** guiar al tutor para vincular un teléfono con su Parent ID.
**Actores:** tutor.
**Precondiciones:** sesión iniciada y APK instalada en el teléfono.

**Disparador:** botón «Vincular dispositivo» del layout, resumen, dispositivos o almacenamiento.

**Pasos:**
1. `DashboardLayout` abre `PairingDialog` mediante `openPairing`.
2. El diálogo explica tres pasos: instalar la APK, introducir el Parent ID y conceder permisos.
3. «Ver mi Parent ID» navega a `/dashboard/profile`.
4. Al cerrar no se crea nada; la vinculación real ocurre en la APK (`POST /api/devices/link`, flujo A-B02).

**Interno (código):**
- `src/pages/dashboard/layout/DashboardLayout.tsx` — estado `pairingOpen`, contexto `useDashboardUI`.
- `src/pages/dashboard/layout/PairingDialog.tsx` — `PairingDialog`, pasos y navegación al perfil.
- `src/pages/dashboard/pages/Profile.tsx` — Parent ID y copia.

**Datos y estado:**
- Ninguno propio. El Parent ID proviene de `authStore.user.parent_id`.

**Mensajes, endpoints o eventos:**
- Ninguno desde la web. El alta la ejecuta la APK contra el servidor.

**Resultado:** el tutor conoce el procedimiento y localiza su Parent ID; el dispositivo aparece en la lista cuando la APK se vincula.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Parent ID no visible | `user.parent_id` nulo | Se muestra vacío; requiere re-login |
| Usuario cierra el diálogo | — | Sin cambios |

**Límites y casos borde:** el diálogo **no** valida, registra ni consulta dispositivos; no hay QR ni vinculación desde el navegador. Si la APK nunca se vincula, la lista permanece vacía.

**Evidencia / pruebas:** lectura de `PairingDialog.tsx` y `DashboardLayout.tsx`; contraste con A-B02 del APK.

```mermaid
flowchart TD
    A[Botón Vincular dispositivo] --> B[PairingDialog]
    B --> C[Paso 1: instalar APK]
    B --> D[Paso 2: introducir Parent ID]
    B --> E[Paso 3: conceder permisos]
    B --> F[Ver mi Parent ID]
    F --> G[/dashboard/profile/]
    C --> H[Fuera del panel: APK llama /api/devices/link]
    H --> I[Dispositivo aparece en la lista]
```

---

## W-B07 — Ficha del dispositivo: escritorio, ventanas, favoritos y responsive

**Estado:** Implementado
**Objetivo:** ofrecer un espacio de trabajo por dispositivo con aplicaciones en ventanas, estado de conexión y acceso administrativo auditado.
**Actores:** tutor, administrador con sesión de acceso.
**Precondiciones:** dispositivo en la lista; sesión iniciada.

**Disparador:** `/dashboard/device/:id` (también `/device/:id`, que redirige).

**Pasos:**
1. `Device` resuelve el `id`, la presencia (`useDevicePresence`, refresco cada 10 s y en `presence`) y la sesión remota.
2. `DeviceDesktop` dibuja ventanas; la inicial es `overview`. Las apps `camera`, `streaming` y `mic` son exclusivas entre sí.
3. La geometría, el orden y los favoritos se guardan por dispositivo en `localStorage`.
4. En ancho menor de 620 px se muestra una sola ventana; el mínimo de ventana es 320×220.
5. Si el dispositivo lleva más de 2 minutos sin señal (`useStaleDevice`), se cubre el escritorio con `OfflinePanel`.
6. Si la URL trae `?access_session=...`, se muestra `AdminAccessBanner` con caducidad y motivo; un `access_expired` o `admin_access_required` expulsa al administrador.
7. El botón de sesión remota inicia/finaliza el registro en el servidor (W-B20).

**Interno (código):**
- `src/pages/dashboard/Device.tsx` — orquestación, `getAdminAccessSessionIdFromLocation`, `endAccess`.
- `src/pages/dashboard/components/device/DeviceDesktop.tsx` — ventanas y persistencia.
- `src/pages/dashboard/components/device/DeviceTabContent.tsx` — qué panel renderiza cada app.
- `src/pages/dashboard/hooks/useDevicePresence.ts` — presencia HTTP + WS.
- `src/pages/dashboard/hooks/useStaleDevice.ts` — `isStaleOffline`, `STALE_OFFLINE_MS`.
- `src/pages/dashboard/components/shared/AdminAccessBanner.tsx`.

**Datos y estado:**
- `trustlink-desktop-{deviceId}`, `trustlink-desktop-favorites-{deviceId}`.
- `trustlink-session-{deviceId}[-{accessSessionId}]`.
- `deviceStore` actualizado por presencia; `familyStore` para actividad.

**Mensajes, endpoints o eventos:**
- `GET /api/devices/:id` (con `access_session_id` si aplica).
- WS `presence`, `event`, `access_expired`, `admin_access_required`.
- `POST /api/admin/devices/:id/access/:sessionId/end` al cerrar el acceso.

**Resultado:** escritorio operativo por dispositivo, con estado y aviso de acceso administrativo.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Dispositivo inexistente | `404` | Panel sin datos; error de presencia |
| Offline >2 min | `isStaleOffline` | `OfflinePanel`; comandos deshabilitados |
| Acceso admin caducado | `access_expired` | Banner rojo; salida al panel |
| Acceso revocado | `admin_access_required` | Salida al panel |
| Geometría corrupta | JSON inválido | Se usan valores por defecto |

**Límites y casos borde:** el escritorio es una metáfora visual; no hay ventanas del sistema operativo. El parámetro `access_session` es informativo en cliente: el servidor revalida cada petición. La expulsión depende de que llegue un mensaje o falle una petición; no hay temporizador local de caducidad.

**Evidencia / pruebas:** lectura de `Device.tsx`, `DeviceDesktop.tsx`, `useStaleDevice.ts`; prueba `src/test/stale-device.test.ts`.

```mermaid
flowchart TD
    A[/dashboard/device/:id/] --> B[Device]
    B --> C[useDevicePresence cada 10 s]
    B --> D[useStaleDevice cada 10 s]
    C --> E{¿Online?}
    D -->|>2 min sin señal| F[OfflinePanel]
    E -->|Sí| G[DeviceDesktop]
    G --> H[Ventana overview por defecto]
    G --> I[camera / streaming / mic exclusivas]
    B --> J{¿?access_session?}
    J -->|Sí| K[AdminAccessBanner + revalidación servidor]
    K -->|access_expired| L[Salir al panel]
```

---

## W-B08 — Resumen del dispositivo: estado, batería, permisos y sesiones

**Estado:** Parcial
**Objetivo:** mostrar la ficha técnica del teléfono, actualizar batería bajo demanda y revisar permisos y sesiones.
**Actores:** tutor o administrador con acceso.
**Precondiciones:** dispositivo abierto.

**Disparador:** ventana `overview` del escritorio.

**Pasos:**
1. Muestra fabricante, modelo, Android/SDK y batería del `deviceStore`.
2. «Actualizar batería» envía `battery.get`; si la APK devuelve `level`, actualiza el store; si no, muestra error.
3. Los interruptores de cámara, micrófono, notificaciones y mensajes escriben en `familyStore`.
4. Lista hasta cuatro sesiones remotas del dispositivo con duración o «En curso».
5. Los permisos reales se comprueban en la APK al ejecutar cada comando; la UI advierte que se envían por WebSocket.

**Interno (código):**
- `src/pages/dashboard/components/device/overview/OverviewPanel.tsx` — `OverviewPanel`, `refreshBattery`.
- `src/pages/dashboard/hooks/useRemoteSession.ts` — sesiones.
- `src/store/family.ts` — `updateSettings` de permisos.

**Datos y estado:**
- `deviceStore`: `battery_level`, `charging`.
- `familyStore.permissions`: `camera`, `microphone`, `notifications`, `messages`.
- Sesiones desde `GET /api/remote/sessions?limit=20`.

**Mensajes, endpoints o eventos:**
- Comando WS `battery.get` → `{ level, charging }`.
- `GET /api/remote/sessions?limit=20`.

**Resultado:** estado técnico visible y batería actualizable; las sesiones reflejan el historial del servidor.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| APK sin batería | `level` ausente | «La APK no devolvió el nivel de batería» |
| Timeout | 30 s | Error visible; sin cambio |
| Offline | `canSend` falso | Botón deshabilitado |
| Sin sesiones | Lista vacía | «No hay sesiones registradas» |

**Límites y casos borde:** los interruptores de permisos son **estado familiar local**: no revocan ni conceden permisos Android ni bloquean comandos. La lista de sesiones se limita a 20 y depende del refresco de `useRemoteSessions`.

**Evidencia / pruebas:** lectura de `OverviewPanel.tsx`; contraste con A-B03 (permisos reales en la APK).

```mermaid
sequenceDiagram
    participant U as Tutor
    participant W as Panel
    participant S as Servidor
    participant A as APK
    U->>W: Actualizar batería
    W->>S: WS command battery.get
    S->>A: reenvía command
    alt APK responde
        A-->>S: response { level, charging }
        S-->>W: response correlacionada
        W->>W: deviceStore.upsert
        W-->>U: Batería actualizada
    else timeout o error
        W-->>U: Mensaje de error
    end
    U->>W: Cambia permiso (switch)
    W->>W: familyStore local (no APK)
```

---

## W-B09 — Archivos: navegación, miniaturas, reproducción, descarga y borrado

**Estado:** Implementado
**Objetivo:** explorar el almacenamiento interno y las carpetas SAF del teléfono, previsualizar, reproducir, descargar y borrar archivos.
**Actores:** tutor o administrador con acceso.
**Precondiciones:** dispositivo online y permisos de archivos concedidos en la APK.

**Disparador:** ventana `files` del escritorio.

**Pasos:**
1. `FileBrowser` pide `internal.list` con la ruta actual; si no hay acceso interno, pide `file.list` (SAF). Combina ambas fuentes y, en modo galería, filtra imagen/vídeo.
2. Navega por carpetas actualizando la ruta y las migas; la lista se ordena por nombre, tamaño o fecha y se pagina de 60 en 60 con `IntersectionObserver`.
3. Las miniaturas se piden bajo demanda (`internal.thumbnail` o `file.thumbnail`, 320 px por defecto, 30 s para vídeo) y se convierten de Base64 a `blob:`.
4. Abrir una imagen usa una miniatura según calidad; vídeo/audio se reproducen por `Range` con `?token=`; otros archivos se leen con `internal.read`/`file.read`.
5. La descarga usa `fileRangeHref` contra `/api/devices/:id/files/range`; si el archivo llega incompleto se avisa y se sugiere la descarga por rangos.
6. La selección múltiple permite borrar con confirmación; el panel reenvía `file.delete` por cada elemento y recarga.

**Interno (código):**
- `src/pages/dashboard/components/device/files/FileBrowser.tsx` — `FileBrowser`, `load`, `open`, `bulkDelete`, `rangeHref`.
- `src/services/device/commands.ts` — `internalList`, `fileList`, `internalRead`, `fileRead`, `internalThumbnail`, `fileThumbnail`, `rangeUrl`.
- `src/services/devices/filesService.ts` — `fileRangeHref`.
- `src/lib/endpoints.ts` — `fileRangeUrl`.

**Datos y estado:**
- Preferencias locales: `trustlink.ui.files.view`, `trustlink.ui.files.quality`, `trustlink.ui.files.sortBy`.
- Miniaturas y `blob:` en memoria; se revocan al desmontar.
- No se guarda el contenido de los archivos.

**Mensajes, endpoints o eventos:**
- Comandos: `internal.list`, `file.list`, `internal.read`, `file.read`, `internal.thumbnail`, `file.thumbnail`, `file.delete`.
- `GET /api/devices/:id/files/range?path|uri&name&size&token&access_session_id` con `Range`.

**Resultado:** el tutor consulta y descarga archivos del teléfono sin cargar vídeos completos en memoria.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Sin acceso interno ni SAF | `access:false` y listas vacías | Mensaje para conceder permisos |
| Archivo grande leído completo | `size < expected` | Aviso de archivo incompleto |
| Timeout de miniatura | 15 s imagen / 30 s vídeo | Se omite la miniatura |
| `Range` inválido | `416` del servidor | El reproductor falla; se puede descargar completo |
| Borrado fallido | Error del comando | El elemento permanece; se recarga |

**Límites y casos borde:** `bulkDelete` envía `file.delete` **también** para entradas internas (`entry.source === 'internal'`), cuando lo esperable sería `internal.delete`; es una brecha registrada. No hay creación de carpetas, renombrado ni subida. La ruta inicial siempre es la raíz; no se recuerda la última carpeta. Los tipos MIME se deducen por extensión.

**Evidencia / pruebas:** lectura de `FileBrowser.tsx` y `commands.ts`; contraste con A-B07/A-B08 y S-S10.

```mermaid
sequenceDiagram
    participant W as Panel
    participant S as Servidor
    participant A as APK
    W->>S: command internal.list { path }
    S->>A: reenvía command
    A-->>S: response { access, path, files }
    S-->>W: response
    alt sin acceso interno
        W->>S: command file.list
        S->>A: reenvía
        A-->>W: archivos SAF
    end
    W->>S: internal.thumbnail / file.thumbnail
    S->>A: reenvía
    A-->>W: response Base64
    W->>W: Base64 → blob URL
    W->>S: GET files/range (Range) con token
    S->>A: file-chunk / lectura
    S-->>W: 206 parcial
```

---

## W-B10 — Cámara: foto, stream, calidad, grabación local y respaldo JPEG

**Estado:** Implementado
**Objetivo:** ver la cámara del teléfono en vivo, tomar fotos, grabar localmente y descargar capturas.
**Actores:** tutor o administrador con acceso.
**Precondiciones:** dispositivo online; permiso de cámara en la APK.

**Disparador:** ventana `camera` del escritorio.

**Pasos:**
1. El panel crea un `useRemoteStream` con `source:'camera'`, orientación delantera/trasera y calidad baja/media/alta/máxima.
2. Si WebRTC falla, `useCameraFrames` solicita fotogramas JPEG periódicos como respaldo.
3. «Tomar foto» envía `camera.photo { facing }` (timeout 40 s); el panel cierra el track WebRTC para liberar el sensor.
4. «Ver cámara» inicia el stream; «Detener cámara» lo cierra.
5. «Grabar» usa `MediaRecorder` sobre el stream o el fotograma visible y guarda el vídeo **solo en el navegador**; se puede descargar o eliminar de la lista local.
6. La ganancia de vídeo se aplica con un canvas; el audio del stream puede silenciarse.
7. La foto y la captura se descargan como `image/jpeg`.

**Interno (código):**
- `src/pages/dashboard/components/device/camera/CameraPanel.tsx` — `CameraPanel`, `takePhoto`, `startRecording`, `stopRecording`.
- `src/hooks/useRemoteStream.ts` — oferta, answer, ICE y watchdog.
- `src/pages/dashboard/hooks/useCameraFrames.ts` — respaldo JPEG.
- `src/services/device/commands.ts` — `cameraPhoto`, `cameraStop`.

**Datos y estado:**
- `trustlink.ui.camera.facing`, `trustlink.ui.camera.quality`, `trustlink.ui.camera.gain`.
- Fotos, capturas y grabaciones en memoria/`blob:`; no se suben al servidor.

**Mensajes, endpoints o eventos:**
- Comandos: `camera.photo`, `camera.stop`, `stream.start` (`source:'camera'`), `stream.stop`, `stream.candidate`.
- WS: `webrtc` (answer), `webrtc-ice`, `stream.failed`, `stream.consent_required`.

**Resultado:** cámara visible y foto descargable; la grabación queda en el equipo del tutor.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Permiso denegado | `stream.failed` / `consent_required` | Mensaje; se intenta el respaldo JPEG |
| Sin pista WebRTC | Timeout de answer (15 s) | Respaldo JPEG |
| Foto sin datos | `error` de la APK | Mensaje; no se descarga |
| `MediaRecorder` no disponible | Excepción local | Aviso; no se graba |

**Límites y casos borde:** la grabación **no** ocurre en el teléfono ni se guarda en el servidor. El respaldo JPEG consume comandos frecuentes y no tiene audio. Cambiar de cámara o de calidad reinicia el stream. La foto requiere cerrar el track, por lo que la vista se detiene un instante.

**Evidencia / pruebas:** lectura de `CameraPanel.tsx`, `useRemoteStream.ts` y `useCameraFrames.ts`; contraste con A-B09/A-B10.

```mermaid
sequenceDiagram
    participant W as Panel
    participant S as Servidor
    participant A as APK
    W->>S: command stream.start { sdp, source:camera, quality }
    S->>A: reenvía command
    A-->>S: webrtc { answer }
    S-->>W: webrtc
    W->>S: stream.candidate (ICE)
    S->>A: reenvía
    A-->>W: RTP de cámara
    alt WebRTC falla
        loop cada intervalo
            W->>S: camera.photo { facing }
            S->>A: reenvía
            A-->>W: response Base64 JPEG
        end
    end
    W->>W: MediaRecorder local (grabación)
```

---

## W-B11 — Transmisión de pantalla

**Estado:** Implementado
**Objetivo:** duplicar la pantalla del teléfono en el navegador mediante WebRTC.
**Actores:** tutor o administrador con acceso.
**Precondiciones:** dispositivo online; consentimiento de captura de pantalla en la APK.

**Disparador:** ventana `streaming` del escritorio.

**Pasos:**
1. «Iniciar transmisión» llama a `useRemoteStream(deviceId)` con `source:'screen'`.
2. El panel crea la oferta SDP, envía `stream.start` y espera `webrtc` con la respuesta.
3. Intercambia candidatos ICE con `stream.candidate` y muestra el vídeo en un `<video>`.
4. El botón de sonido activa o silencia la pista de audio; el estado se muestra como «En directo» o error.
5. «Detener transmisión» cierra el stream y envía `stream.stop`.
6. Un watchdog reintenta una vez si no llegan fotogramas y corta tras 10 s sin imagen.

**Interno (código):**
- `src/pages/dashboard/components/device/streaming/StreamingPanel.tsx` — `StreamingPanel`.
- `src/hooks/useRemoteStream.ts` — `start`, `stop`, `state`, watchdog.
- `src/services/device/commands.ts` — `streamStartSend`, `streamCandidate`, `streamStop`.

**Datos y estado:**
- Estado del stream en memoria (`idle`, `starting`, `streaming`, `error`).
- Evento `trustlink-ice-state` en `window` para diagnóstico.

**Mensajes, endpoints o eventos:**
- Comandos: `stream.start` (`source:'screen'`), `stream.candidate`, `stream.stop`.
- WS: `webrtc`, `webrtc-answer`, `webrtc-ice`, `stream.started`, `stream.stopped`, `stream.failed`.

**Resultado:** la pantalla del teléfono se ve en el navegador con audio opcional.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Sin consentimiento | `stream.consent_required` | Mensaje; hay que aceptar en la APK |
| Answer ausente | Timeout 15 s | Error y cierre |
| Sin fotogramas >12 s | Watchdog | Reintento único a los 900 ms |
| Sin fotogramas tras reintento | Corte a los 10 s | Estado de error |

**Nota de contrato (2026-12-20):** desde la APK `9`/`3.2.0` la pantalla sí existe:
`MediaProjection` se pide en `ScreenCaptureActivity` (ADR-005). El panel ya
declaraba `stream.consent_required`; debe aceptar también el `error` textual de
la APK y el evento `stream.failed` cuando se cancela el diálogo.

**Nota de contrato (2026-12-20):** desde la APK `9`/`3.2.0` la pantalla sí existe:
`MediaProjection` se pide en `ScreenCaptureActivity` (ADR-005). El panel ya
declaraba `stream.consent_required`; debe aceptar también el `error` textual de
la APK y el evento `stream.failed` cuando se cancela el diálogo.

**Límites y casos borde:** no se fuerza `iceTransportPolicy:'relay'`; se usan los servidores ICE del servidor. La calidad depende del `stream.start` por defecto (`medium`) y no se elige en esta pantalla. Si el móvil bloquea la captura, el flujo no se puede completar.

**Evidencia / pruebas:** lectura de `StreamingPanel.tsx` y `useRemoteStream.ts`; contraste con A-B12.

```mermaid
sequenceDiagram
    participant W as Panel
    participant S as Servidor
    participant A as APK
    W->>W: RTCPeerConnection.createOffer
    W->>S: stream.start { sdp, source:screen }
    S->>A: reenvía
    A-->>S: webrtc { answer }
    S-->>W: webrtc
    W->>S: stream.candidate
    S->>A: reenvía
    A-->>W: pista de vídeo/audio
    W->>W: watchdog de fotogramas
    W->>S: stream.stop al cerrar
```

---

## W-B12 — Micrófono: escucha y grabación local

**Estado:** Implementado
**Objetivo:** escuchar el micrófono del teléfono en vivo, grabar audio en el navegador y programar/listar/descargar grabaciones locales one-shot en el teléfono.
**Actores:** tutor o administrador con acceso.
**Precondiciones:** dispositivo online para configurar y descargar; `RECORD_AUDIO` en la APK (y `SCHEDULE_EXACT_ALARM`/exclusión de batería para alarmas exactas).

**Disparador:** ventana `mic` del escritorio.

**Pasos:**
1. Activar «Escucha en vivo» inicia `useRemoteStream(deviceId, { source:'mic' })`.
2. El track de audio se reproduce en un `<audio>` y alimenta un medidor de nivel con `AnalyserNode`.
3. La ganancia se ajusta con `useGainedStream` (Web Audio) y se persiste en `trustlink.ui.mic.gain`.
4. «Grabar» usa `MediaRecorder` sobre el track recibido; el resultado queda como `blob:` local con duración y tamaño y nombre `record-DD_MM_YYYY_-_HH_MM_-_XhYm.<ext>` (extensión derivada del MIME, colisiones `_2`).
5. Las grabaciones del navegador se pueden descargar o eliminar de la lista; no se envían al servidor.
6. Desactivar la escucha o desconectar el dispositivo detiene el stream.
7. El bloque «Grabación programada (una sola vez)» envía `audio.schedule.set` con `date`, `start_hhmm`, `end_hhmm`; muestra el estado (`scheduled`/`recording`/`completed`/`failed`/`cancelled`), cancela con `audio.schedule.clear` y avisa de que la captura funciona offline, no se repite y usa AAC 192 kbps / 44,1 kHz estéreo con notificación FGS obligatoria.
8. El bloque «Grabaciones en el teléfono» carga `audio.recordings.list` (con respaldo `internal.status` + `internal.list` sobre `Android/media/com.androidaccessgame/records`), filtra `record-*.m4a`, descarga por `rangeUrl` siempre con `source=recordings&name=` (`/api/devices/:id/files/range` -> `audio.recordings.read`, chunks de 4 MiB, sin `MANAGE_EXTERNAL_STORAGE`) y elimina con `audio.recordings.delete`. Se refresca al abrir, al reconectar y al recibir `audio.schedule.started/completed/failed`. Indica retención de 30 días o borrado al desvincular.

**Interno (código):**
- `src/pages/dashboard/components/device/mic/MicPanel.tsx` — `MicPanel`, `startLive`, `stopLive`, `stopRecording`, `saveSchedule`, `clearSchedule`, `refreshSchedule`, `refreshRemote`, `downloadRemote`, `deleteRemote`.
- `src/pages/dashboard/lib/device-utils.ts` — `recordFileName`, `formatRecordDuration`, `recordFileExtension`, `downloadUrl`.
- `src/services/device/commands.ts`, `src/lib/endpoints.ts` — `DEVICE_COMMANDS` y wrappers `audioSchedule*`/`audioRecordings*`.
- `src/hooks/useRemoteStream.ts` — `source:'mic'`.
- `src/pages/dashboard/hooks/useGainedStream.ts` — ganancia y desbloqueo de audio.

**Datos y estado:**
- `trustlink.ui.mic.gain`.
- Grabaciones en memoria (`LocalRecording[]`); `blob:` revocados al desmontar.
- Estado de programación y lista de grabaciones del teléfono en memoria del panel; se recargan al abrir/reconectar/evento.

**Mensajes, endpoints o eventos:**
- Comandos: `stream.start` (`source:'mic'`), `stream.stop`, `stream.candidate`, `audio.schedule.set/status/clear`, `audio.recordings.list/delete` (y `internal.status/list` como respaldo).
- HTTP: `GET /api/devices/:id/files/range?source=recordings&name=<record-*.m4a>` (preferida, `audio.recordings.read`, 4 MiB/chunk); `?path=...` usa `internal.read` y exige `MANAGE_EXTERNAL_STORAGE`.
- WS: `webrtc`, `webrtc-ice`, `stream.failed`, `audio.schedule.started/completed/failed`.

**Resultado:** audio en vivo y grabaciones locales descargables.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Sin pista de audio | `live.stream` sin tracks | No se puede grabar |
| `MediaRecorder` ausente | Excepción | Aviso |
| Permiso denegado | `stream.failed` | Mensaje; se detiene |
| Autoplay bloqueado | `play()` rechazado | El usuario pulsa para desbloquear |

**Límites y casos borde:** no se envía `audio.record` desde este panel; la escucha en vivo y su grabación son del flujo WebRTC en el navegador. Si el stream se corta, esa grabación termina. El medidor y la ganancia son locales. La grabación programada se ejecuta en el teléfono (A-B25/A-S20), por lo que la configuración y la descarga requieren conexión, pero la captura no. Doze/OEM puede retrasar alarmas (F-16).

**Evidencia / pruebas:** lectura de `MicPanel.tsx`, `useRemoteStream.ts` y `src/test/recordFileName.test.ts`; contraste con A-B11/A-B13/A-B25 y S-S20.

```mermaid
flowchart TD
    A[Activar escucha] --> B[stream.start source:mic]
    B --> C[Answer + ICE]
    C --> D[<audio> + AnalyserNode]
    D --> E[Ganancia local]
    E --> F[MediaRecorder]
    F --> G[Grabación blob local]
    G --> H[Descargar o eliminar]
    A -->|Desactivar| I[stream.stop]
```

---

## W-B13 — Mensajes SMS

**Estado:** Implementado
**Objetivo:** listar los SMS del teléfono, agruparlos por conversación y enviar un mensaje.
**Actores:** tutor o administrador con acceso.
**Precondiciones:** dispositivo online; permisos de SMS en la APK.

**Disparador:** ventana `sms` del escritorio.

**Pasos:**
1. Al abrir, envía `sms.list` y agrupa los mensajes por número.
2. La lista muestra la conversación seleccionada y el historial con fecha.
3. El formulario permite escribir un número y un texto; «Enviar» llama `sms.send { phone, body }`.
4. El panel refresca la lista tras el envío y muestra error si la APK lo devuelve.

**Interno (código):**
- `src/pages/dashboard/components/device/sms/SmsPanel.tsx` — `SmsPanel`, `threads`, envío.
- `src/services/device/commands.ts` — `smsList`, `smsSend`.

**Datos y estado:**
- Estado local de mensajes, hilo seleccionado y borrador; no se persiste.
- Nada se guarda en `localStorage`.

**Mensajes, endpoints o eventos:**
- Comandos: `sms.list` → `{ messages }`; `sms.send { phone, body }` → `{ sent }`.

**Resultado:** conversaciones visibles y SMS enviado desde el teléfono.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Sin permiso | `error` de la APK | Mensaje; lista vacía |
| Número o texto vacío | Validación local | No se envía |
| Envío rechazado | `error` | Mensaje; no se actualiza |
| Timeout (30 s) | Error del comando | Mensaje |

**Límites y casos borde:** no hay adjuntos, MMS ni plantillas. El envío depende de la SIM y del permiso `SEND_SMS`. La lista no se actualiza sola si llega un SMS nuevo; hay que refrescar. El historial visible depende de lo que devuelva la APK.

**Evidencia / pruebas:** lectura de `SmsPanel.tsx` y `commands.ts`; contraste con A-B14.

```mermaid
sequenceDiagram
    participant U as Tutor
    participant W as Panel
    participant A as APK
    W->>A: sms.list (vía servidor)
    A-->>W: messages[]
    U->>W: Escribe y envía
    W->>A: sms.send { phone, body }
    alt éxito
        A-->>W: sent:true
        W->>A: sms.list (refresco)
        W-->>U: Conversación actualizada
    else error
        A-->>W: error
        W-->>U: Mensaje de error
    end
```

---

## W-B14 — Llamadas y contactos

**Estado:** Implementado
**Objetivo:** consultar el historial de llamadas y la agenda del teléfono.
**Actores:** tutor o administrador con acceso.
**Precondiciones:** dispositivo online; permisos de llamadas/contactos en la APK.

**Disparador:** ventana `calls` del escritorio.

**Pasos:**
1. Al abrir, el panel solicita `calls.list` y `contacts.list`.
2. Cruza el número de cada llamada con la agenda para mostrar el nombre cuando existe.
3. Permite filtrar/seleccionar un número y ver sus llamadas.
4. Refrescar vuelve a pedir ambas listas.

**Interno (código):**
- `src/pages/dashboard/components/device/calls/CallsPanel.tsx` — `CallsPanel`, `contactName`.
- `src/services/device/commands.ts` — `callsList`, `contactsList`.

**Datos y estado:**
- Listas en memoria; sin persistencia.

**Mensajes, endpoints o eventos:**
- Comandos: `calls.list` → `{ calls }`; `contacts.list` → `{ contacts }`.

**Resultado:** historial y agenda visibles; no se realizan llamadas desde la web.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Sin permiso | `error` | Mensaje; lista vacía |
| Timeout (30 s) | Error | Mensaje |
| Dispositivo offline | `canSend` falso | Botón deshabilitado |

**Límites y casos borde:** solo lectura: no hay marcador, llamada ni edición de contactos. La agenda puede venir vacía aunque haya llamadas. No se guarda historial local.

**Evidencia / pruebas:** lectura de `CallsPanel.tsx`; contraste con A-B15.

```mermaid
flowchart TD
    A[Abrir Llamadas] --> B[calls.list]
    A --> C[contacts.list]
    B --> D[Cruzar número con agenda]
    C --> D
    D --> E[Historial con nombre o número]
    E --> F[Seleccionar número]
    F --> G[Ver sus llamadas]
```

---

## W-B15 — Ubicación: estado, obtención, activación, mapa y capas

**Estado:** Implementado
**Objetivo:** consultar y seguir la ubicación del teléfono, activar el GPS y dibujar geocercas.
**Actores:** tutor o administrador con acceso.
**Precondiciones:** dispositivo online; permiso de ubicación en la APK.

**Disparador:** ventana `location` del escritorio.

**Pasos:**
1. Al abrir se consulta `location.status` para conocer permiso, GPS y proveedor.
2. «Obtener ubicación» envía `location.get { timeout_ms }` y muestra latitud, longitud, precisión, proveedor y antigüedad.
3. «Activar ubicación» envía `location.enable` para que la APK abra los ajustes necesarios.
4. El seguimiento automático repite `location.get` según el intervalo (10/30/60/300 s).
5. El mapa dibuja la posición y la precisión con MapLibre; las capas son calles, satélite y oscuro.
6. La última posición se cachea por dispositivo; las geocercas se crean en la posición actual y se guardan localmente.
7. Se avisa si la posición es aproximada, antigua o proviene de red.

**Interno (código):**
- `src/pages/dashboard/components/device/location/LocationPanel.tsx` — `LocationPanel`, `load`, `getLocation`, `addGeofence`.
- `src/pages/dashboard/components/device/location/LocationMap.tsx` — mapa y capas.
- `src/services/device/commands.ts` — `locationStatus`, `locationGet`, `locationEnable`.

**Datos y estado:**
- `trustlink-location-{deviceId}` (última posición).
- `trustlink-geofences-{deviceId}` (geocercas).
- `trustlink.ui.location.layer`, `trustlink.ui.location.interval`.

**Mensajes, endpoints o eventos:**
- Comandos: `location.status`, `location.get`, `location.enable`.

**Resultado:** posición visible en el mapa y seguimiento configurable.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| GPS desactivado | `status` sin proveedor / `error` | Aviso y botón para activar |
| Sin permiso | `error` de la APK | Mensaje; sin posición |
| Timeout | 35 s de comando | Error |
| Posición antigua | `stale` | Aviso; se muestra la última |
| Solo red | `provider:'network'` o precisión >50 m | Aviso de posición aproximada |

**Límites y casos borde:** las geocercas y sus alertas son **locales**; no se envían a la APK ni generan notificaciones push. El intervalo se limita a 5–20 s en el `timeout_ms` del comando aunque la UI ofrezca 300 s. El mapa requiere red para las teselas. No hay historial de recorridos.

**Evidencia / pruebas:** lectura de `LocationPanel.tsx` y `LocationMap.tsx`; contraste con A-B16/A-S12.

```mermaid
sequenceDiagram
    participant U as Tutor
    participant W as Panel
    participant A as APK
    W->>A: location.status
    A-->>W: { permission, gps, provider }
    U->>W: Obtener ubicación
    W->>A: location.get { timeout_ms }
    alt éxito
        A-->>W: { lat, lon, accuracy, provider }
        W->>W: cache local + geocercas
        W-->>U: Mapa actualizado
    else sin permiso o GPS
        A-->>W: { error }
        W-->>U: Aviso + Activar ubicación
        W->>A: location.enable
    end
```

---

## W-B16 — Notificaciones

**Estado:** Implementado
**Objetivo:** ver las notificaciones y eventos que la APK reenvía, filtrarlos y marcar leídos.
**Actores:** tutor o administrador con acceso.
**Precondiciones:** dispositivo abierto; listener de notificaciones activo en la APK.

**Disparador:** ventana `notifications` del escritorio.

**Pasos:**
1. El panel se suscribe a `deviceSocket.on` y acumula mensajes `type:'event'` del dispositivo.
2. Clasifica por tipo (notificación, evento, aplicación, etc.) y permite filtrar por todos/notificaciones/eventos/no leídos y buscar texto.
3. Marcar leído guarda el ID en `trustlink-notifications-read-{deviceId}`.
4. El filtro y la expansión se conservan con `usePersistentState`.
5. Los eventos nuevos se añaden en vivo mientras la ventana está montada.

**Interno (código):**
- `src/pages/dashboard/components/device/notifications/NotificationsPanel.tsx` — `NotificationsPanel`, suscripción WS, `readIds`.
- `src/services/realtime/deviceSocket.ts` — `on`.
- `src/hooks/usePersistentState.ts`.

**Datos y estado:**
- `trustlink-notifications-read-{deviceId}` (IDs leídos).
- `trustlink.ui.notifications.filter`.
- Lista de eventos en memoria; se pierde al recargar.

**Mensajes, endpoints o eventos:**
- WS `event` con `device_id` y detalle de la notificación/evento.

**Resultado:** el tutor revisa avisos recientes y distingue leídos.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Evento de otro dispositivo | `device_id` distinto | Se ignora |
| `localStorage` no disponible | Excepción al leer/escribir | Filtro y leídos en memoria |
| Sin eventos | Lista vacía | Estado vacío |

**Límites y casos borde:** no hay comando para pedir el historial: solo se ve lo que llega por WS desde que se monta el panel. «Marcar leído» es local y no afecta al teléfono. No se pueden responder ni descartar notificaciones. Los eventos no se deduplican por ID más allá de la clave de lista.

**Evidencia / pruebas:** lectura de `NotificationsPanel.tsx`; contraste con A-B17/A-S13.

```mermaid
flowchart TD
    A[APK listener] --> B[event por WS]
    B --> C[Servidor reenvía]
    C --> D[NotificationsPanel.on]
    D --> E[Clasificar y filtrar]
    E --> F[Marcar leído local]
    F --> G[trustlink-notifications-read-deviceId]
    E --> H[Buscar por texto]
```

---

## W-B17 — Actividad e historial

**Estado:** Implementado
**Objetivo:** reunir los eventos reales del teléfono y los cambios hechos desde el panel en una línea de tiempo.
**Actores:** tutor o administrador con acceso.
**Precondiciones:** dispositivo seleccionado.

**Disparador:** `/dashboard/activity`.

**Pasos:**
1. `useDeviceEvents` consulta `GET /api/devices/:id/events?limit=50`.
2. `useDeviceActivity` lee la actividad sintetizada del `familyStore` (cambios de límites, renombrado, revocación, sesiones, etc.).
3. Ambas fuentes se normalizan, se etiquetan con tono/icono según el tipo y se ordenan por fecha descendente.
4. La UI distingue «Evento del teléfono» de «Cambio desde el panel».
5. «Gestionar» navega a la lista de dispositivos.

**Interno (código):**
- `src/pages/dashboard/pages/activity.tsx` — `ActivitySection`, `eventPresentation`.
- `src/hooks/useDeviceData.ts` — `useDeviceEvents`.
- `src/store/family.ts` — `useDeviceActivity`, `addActivity`.
- `src/services/devices/devicesService.ts` — `fetchDeviceEvents`.

**Datos y estado:**
- Eventos del servidor (`device_events`), límite 50.
- Actividad local en `trustlink-family-v1`.

**Mensajes, endpoints o eventos:**
- `GET /api/devices/:id/events?limit=50`.

**Resultado:** historial combinado y ordenado; útil para explicar qué pasó y desde dónde.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| `403`/`404` | Error del servidor | Lista local visible; sin eventos |
| Sin eventos | Listas vacías | Estado vacío |
| Acceso admin caducado | `access_expired` | El panel expulsa (W-B07) |

**Límites y casos borde:** la actividad local **no** está en el servidor y se pierde si se limpia `localStorage`. Los eventos del teléfono no se paginan ni se filtran por tipo en esta pantalla. Las fechas se muestran relativas y se recalculan solo al renderizar.

**Evidencia / pruebas:** lectura de `activity.tsx`; contraste con S-B13.

```mermaid
flowchart TD
    A[/dashboard/activity/] --> B[useDeviceEvents]
    A --> C[useDeviceActivity]
    B --> D[Eventos del servidor]
    C --> E[Cambios locales del familyStore]
    D --> F[Normalizar + ordenar por fecha]
    E --> F
    F --> G[Línea de tiempo]
```

---

## W-B18 — Tiempo, rutinas y filtros web (local)

**Estado:** Local
**Objetivo aparente:** limitar el tiempo de pantalla y filtrar internet/aplicaciones del dispositivo.
**Realidad:** la UI guarda límites y filtros en el navegador; **no se aplican** en el teléfono ni en el servidor.
**Actores:** tutor.
**Precondiciones:** dispositivo seleccionado.

**Disparador:** `/dashboard/time` y `/dashboard/web`.

**Pasos:**
1. «Tiempo» muestra el uso real de `usage.stats` (hoy y semana) y permite ajustar el límite diario de 60 a 360 min.
2. «Rutinas» alterna modo deberes, hora de descanso y acceso pausado.
3. «Web» alterna búsqueda segura, aviso de apps nuevas, solicitudes y límites por categoría.
4. Las solicitudes se detectan a partir de eventos del dispositivo y se añaden al store local; aprobar/rechazar cambia solo el estado local.
5. Cada cambio genera una entrada de actividad local y persiste en `trustlink-family-v1`.
6. **Ningún comando WS ni endpoint envía estos ajustes al teléfono.**

**Interno (código):**
- `src/pages/dashboard/pages/time.tsx` — `TimeSection`.
- `src/pages/dashboard/pages/web.tsx` — `WebSection`, `detectedRequests`.
- `src/store/family.ts` — `defaults`, `updateSettings`, `addRequests`, `resolveRequest`.
- `src/hooks/useDeviceFacts.ts` — uso real (`usage.stats`).

**Datos y estado:**
- `trustlink-family-v1`: `dailyLimitMinutes`, `usageMinutes`, `homeworkMode`, `bedtimeMode`, `paused`, `safeSearch`, `newApps`, `webRequests`, `categoryLimits`, `requestsByDevice`.

**Mensajes, endpoints o eventos:**
- Solo lectura real: `usage.stats` (W-B04).
- Las solicitudes web se derivan de eventos `event`; no hay endpoint de aprobación.

**Resultado:** el tutor configura una vista previa coherente, pero el dispositivo no recibe ninguna regla.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Sin datos de uso | `usage.available:false` | «sin datos reales» |
| Sin permiso de uso | `permission:false` | Enlace a ajustes del teléfono |
| `localStorage` lleno | Excepción de persist | Cambio en memoria; se pierde al recargar |

**Límites y casos borde:** **brecha de negocio**: la interfaz sugiere control parental efectivo, pero el código no lo aplica. Los textos «30 min al día», «después de deberes» y «siempre permitido» son etiquetas, no reglas ejecutadas. Aprobar una solicitud no desbloquea el sitio en la APK. Debe presentarse como configuración local/preview mientras no exista contrato con la APK. Los datos locales/preview de `/dashboard` y sus variantes se marcan visualmente con `MockDataBadge` («Datos de prueba»); las métricas reales de `usage.stats`, `storage.stats`, dispositivos, eventos del servidor y cuenta no se marcan.

**Evidencia / pruebas:** lectura de `time.tsx`, `web.tsx` y `store/family.ts`; `src/components/dashboard/MockDataBadge.tsx` y su uso en `OverviewSection.tsx`, `Time.tsx`, `Web.tsx`, `Storage.tsx`, `Activity.tsx`, `Devices.tsx` y `Profile.tsx`; búsqueda de comandos confirma que no se envía nada.

```mermaid
flowchart TD
    A[Tutor ajusta límite o filtro] --> B[familyStore.updateSettings]
    B --> C[trustlink-family-v1]
    B --> D[addActivity local]
    C --> E[Se muestra en Resumen y Actividad]
    B -.->|NO| F[APK]
    F -.-> G[El teléfono no recibe la regla]
```

---

## W-B19 — Perfil: Parent ID, nombre, contraseña y plan

**Estado:** Parcial
**Objetivo:** consultar el Parent ID, actualizar el nombre, cambiar la contraseña y ver el plan.
**Actores:** tutor.
**Precondiciones:** sesión iniciada.

**Disparador:** `/dashboard/profile` o «Perfil» del menú.

**Pasos:**
1. La tarjeta de identidad muestra nombre, email, rol, plan y fecha de alta.
2. El Parent ID se muestra en monoespaciado y se copia al portapapeles con confirmación temporal.
3. «Editar datos» valida nombre 1–60 y envía `PATCH /api/auth/profile { display_name }`; actualiza el usuario del store.
4. «Cambiar contraseña» valida actual/nueva/confirmación (8–128, distintas) y envía `POST /api/auth/password`; guarda los tokens devueltos con `setSession`.
5. La tarjeta «Plan familiar» muestra miembros locales; sin `is_pro` aparece bloqueada.
6. «Comprar Plan Pro» abre un diálogo informativo; al continuar avisa de que **la pasarela no está conectada**.
7. Crear/añadir miembros solo altera el estado local y lo advierte como vista previa.

**Interno (código):**
- `src/pages/dashboard/pages/Profile.tsx` — `Profile`, `copy`, `submitEditProfile`, `submitPassword`, `submitMember`.
- `src/services/auth/authService.ts` — `updateProfile`, `changePassword`.
- `src/store/auth.ts` — `setUser`, `setSession`.

**Datos y estado:**
- `trustlink-auth-v1`: usuario actualizado y tokens tras cambiar contraseña.
- Miembros del plan: estado React local, no persistido.

**Mensajes, endpoints o eventos:**
- `PATCH /api/auth/profile` `{ display_name }` → `{ user }`.
- `POST /api/auth/password` `{ current_password, new_password }` → `{ user, access_token, refresh_token }`.

**Resultado:** identidad y contraseña reales; plan y miembros son una vista previa.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Nombre vacío o >60 | Validación local | No se envía |
| Contraseña actual incorrecta | `401`/`400` | Mensaje; no cambia |
| Nueva igual a la actual | Validación local | No se envía |
| Confirmación distinta | Validación local | No se envía |
| Copia bloqueada | `navigator.clipboard` rechaza | Sin confirmación visual |

**Límites y casos borde:** no se puede cambiar el email desde la web. El cambio de contraseña cierra otras sesiones en el servidor, pero la web mantiene la suya con los tokens nuevos. El plan Pro **no** se puede comprar ni activar aquí; los miembros no se guardan. El Parent ID no se puede regenerar.

**Evidencia / pruebas:** lectura de `Profile.tsx` y `authService.ts`; contraste con S-B03 y S-B10.

```mermaid
sequenceDiagram
    participant U as Tutor
    participant W as Panel
    participant S as Servidor
    U->>W: Editar nombre
    W->>S: PATCH /api/auth/profile
    S-->>W: { user }
    W-->>U: Perfil actualizado
    U->>W: Cambiar contraseña
    W->>W: Valida 8–128 y coincidencia
    W->>S: POST /api/auth/password
    alt éxito
        S-->>W: { user, access, refresh }
        W->>W: setSession
        W-->>U: Contraseña actualizada
    else error
        S-->>W: 4xx
        W-->>U: Mensaje
    end
    U->>W: Plan Pro / miembros
    W-->>U: Vista previa local (sin pasarela)
```

---

## W-B20 — Sesión remota desde el panel

**Estado:** Implementado
**Objetivo:** registrar en el servidor el inicio y el fin de una sesión de supervisión remota.
**Actores:** tutor o administrador con acceso.
**Precondiciones:** dispositivo abierto.

**Disparador:** botón de sesión del encabezado del dispositivo.

**Pasos:**
1. Al montar, `useRemoteSession` busca una sesión activa del dispositivo en `GET /api/remote/sessions?limit=20` y reutiliza su ID.
2. «Iniciar sesión» envía `POST /api/remote/session/start` con `{ device_id, client_type:'web' }` (y `access_session_id` si es admin).
3. Guarda el ID en `trustlink-session-{deviceId}[-{accessSessionId}]` y añade actividad local.
4. «Finalizar» envía `POST /api/remote/session/:id/end`; aunque falle, limpia la sesión local y deja actividad.
5. Con acceso administrativo se omite la lista y se usa la sesión de acceso como contexto.

**Interno (código):**
- `src/pages/dashboard/hooks/useRemoteSession.ts` — `start`, `end`, reutilización.
- `src/services/devices/remoteService.ts` — `startRemoteSession`, `endRemoteSession`, `fetchRemoteSessions`.
- `src/pages/dashboard/Device.tsx` — botones y paso de `accessSessionId`.

**Datos y estado:**
- `trustlink-session-{deviceId}` / `trustlink-session-{deviceId}-{accessSessionId}`.
- Actividad local de inicio/fin.

**Mensajes, endpoints o eventos:**
- `POST /api/remote/session/start` → `{ session_id, started_at }`.
- `POST /api/remote/session/:id/end` → `{ duration_sec }`.
- `GET /api/remote/sessions?limit=20`.

**Resultado:** la sesión queda registrada y visible en el historial y en el panel admin.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Error al iniciar | 4xx/5xx | Actividad «No se pudo iniciar»; sin ID |
| Error al finalizar | 4xx/5xx | Se limpia igualmente la sesión local |
| Sesión ya cerrada | Lista sin sesión activa | Se borra la clave local |
| Admin sin sesión de acceso | `admin_access_required` | Expulsión (W-B07) |

**Límites y casos borde:** la sesión es un **registro**, no un túnel: no habilita por sí misma comandos ni stream. Abrir el dispositivo no inicia sesión automáticamente; requiere pulsar el botón. Si se cierra la pestaña sin finalizar, la sesión queda activa en el servidor hasta que expire o se cierre desde admin.

**Evidencia / pruebas:** lectura de `useRemoteSession.ts` y `remoteService.ts`; contraste con S-B06.

```mermaid
sequenceDiagram
    participant U as Tutor
    participant W as Panel
    participant S as Servidor
    W->>S: GET /api/remote/sessions?limit=20
    S-->>W: sesiones
    alt hay sesión activa
        W->>W: reutiliza ID y clave local
    end
    U->>W: Iniciar sesión
    W->>S: POST /api/remote/session/start
    S-->>W: { session_id }
    W->>W: trustlink-session-deviceId
    U->>W: Finalizar
    W->>S: POST /api/remote/session/:id/end
    W->>W: limpia clave + actividad
```

---

## W-B21 — Revocación de dispositivo

**Estado:** Parcial
**Objetivo:** retirar el acceso de un teléfono desde el panel familiar.
**Actores:** tutor.
**Precondiciones:** dispositivo vinculado.

**Disparador:** «Revocar acceso» en la lista de dispositivos.

**Pasos:**
1. Se pide confirmación con el nombre del dispositivo.
2. Se llama `POST /api/devices/:id/revoke`.
3. **Tanto si la llamada funciona como si falla**, el `finally` marca el dispositivo como `status:'revoked'` y `online:false` en el store local.
4. Se añade actividad local «Dispositivo revocado».
5. El servidor cierra la conexión del dispositivo y el flujo real queda del lado de S-B07/A-B20.

**Interno (código):**
- `src/pages/dashboard/pages/devices.tsx` — `revoke`.
- `src/services/devices/devicesService.ts` — `revokeDevice`.
- `src/store/devices.ts` — `upsert`.

**Datos y estado:**
- `trustlink-devices-v1`: `status`, `online`.
- `trustlink-family-v1`: actividad.

**Mensajes, endpoints o eventos:**
- `POST /api/devices/:id/revoke`.
- WS de cierre en el dispositivo (servidor → APK).

**Resultado:** el dispositivo desaparece como activo del panel; el servidor debe haber revocado el acceso.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Confirmación cancelada | — | Nada |
| `403`/`404` | Error del servidor | **Se marca revocado igualmente** (brecha) |
| Red caída | Error de axios | **Se marca revocado igualmente** |
| Dispositivo ya revocado | Acción oculta | Nada |

**Límites y casos borde:** el estado local puede afirmar «revocado» aunque el servidor no lo haya hecho. No se puede deshacer desde la web. La lista no se recarga desde el servidor tras la acción. Debe corregirse para no ocultar el error o hacer la operación idempotente y confirmar con el servidor.

**Evidencia / pruebas:** lectura de `devices.tsx` y `devicesService.ts`; contraste con S-B07.

```mermaid
sequenceDiagram
    participant U as Tutor
    participant W as Panel
    participant S as Servidor
    U->>W: Revocar (confirma)
    W->>S: POST /api/devices/:id/revoke
    alt éxito
        S-->>W: ok
    else error
        S-->>W: 4xx/5xx
    end
    W->>W: finally: upsert status revoked
    W-->>U: Tarjeta revocada + actividad
```

---

## W-B22 — Admin: resumen

**Estado:** Implementado
**Objetivo:** dar al administrador una vista del estado de la plataforma, la APK y las métricas globales.
**Actores:** administrador (`role === 'admin'`).
**Precondiciones:** sesión con rol admin; `AdminGuard`.

**Disparador:** `/admin` o «Resumen».

**Pasos:**
1. `AdminOverview` solicita `GET /api/admin/overview` mediante `useAdminResource`.
2. Muestra contadores de usuarios, planes, dispositivos online/revocados y sesiones activas.
3. Muestra estado del servidor, versión, uptime, conexiones de dispositivos/paneles, URL pública y límite de peticiones.
4. Muestra el estado de la APK (disponible, tamaño, fecha, ruta) y el enlace de descarga.
5. «Actualizar» vuelve a consultar.

**Interno (código):**
- `src/pages/admin/pages/AdminOverview.tsx` — `AdminOverview`.
- `src/hooks/useAdminResource.ts` — carga y error.
- `src/pages/admin/layout/AdminLayout.tsx` — navegación.

**Datos y estado:**
- Respuesta en memoria; no se persiste.
- `adminService.fetchOverview` disponible aunque la página use la URL directa.

**Mensajes, endpoints o eventos:**
- `GET /api/admin/overview`.

**Resultado:** métricas y salud de la plataforma en una pantalla.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| No admin | `AdminGuard` redirige | `/dashboard` |
| `401` | Refresh/logout | `/login` |
| `403` | Error | Mensaje de permisos |
| APK ausente | `apk.available:false` | Aviso de copiar a `public/Downloads` |

**Límites y casos borde:** el resumen no se auto-refresca; los datos cambian hasta pulsar «Actualizar». La ruta local de la APK se muestra tal cual la devuelve el servidor. Las métricas dependen de lo que exponga el servidor.

**Evidencia / pruebas:** lectura de `AdminOverview.tsx`; contraste con S-B14/S-B17.

```mermaid
flowchart TD
    A[/admin/] --> B[AdminGuard role=admin]
    B --> C[GET /api/admin/overview]
    C --> D[Contadores de usuarios/planes]
    C --> E[Dispositivos y sesiones]
    C --> F[Salud, uptime, conexiones]
    C --> G[APK y descarga]
```

---

## W-B23 — Admin: usuarios

**Estado:** Implementado
**Objetivo:** crear usuarios, buscarlos y cambiar plan, bloqueo o rol con confirmación.
**Actores:** administrador.
**Precondiciones:** sesión admin.

**Disparador:** `/admin/users`.

**Pasos:**
1. La tabla se carga con `GET /api/admin/users?limit=25&offset=&search=`, con `parent_id` renderizado mediante `CodeDisplay` (ocultar/copiar).
2. Buscar por email o Parent ID reinicia el offset.
3. El botón `+` («Crear usuario») a la derecha de «Buscar» abre `AdminCreateUserDialog` (`Dialog` de Base UI): email, nombre visible opcional, contraseña + confirmación (8–128), rol admin y plan Pro; validación local antes de enviar.
4. El alta envía `POST /api/admin/users`; el servidor genera el `parent_id` único y devuelve `201 { user, parent_id }`. El panel muestra el `parent_id` **una sola vez** en un `AdminNotice` + `CodeDisplay`, toast de éxito y recarga la tabla desde el offset 0.
5. «Hacer/Quitar Pro» envía `PATCH /api/admin/users/:id { is_pro }`.
6. «Bloquear/Desbloquear» envía `{ is_active }`; está deshabilitado para la propia cuenta.
7. «Rol» alterna `admin`/`usuario`; también deshabilitado para uno mismo.
8. Cada acción pide confirmación con `confirmAction` (`AlertDialog` global) y actualiza la fila con la respuesta; éxito y error emiten `notify.*`.
9. La paginación avanza de 25 en 25.

**Interno (código):**
- `src/pages/admin/pages/AdminUsers.tsx` — `AdminUsers`, `change`, `createdParentId`.
- `src/pages/admin/components/AdminCreateUserDialog.tsx` — `AdminCreateUserDialog` (`submit`, validación y alta).
- `src/pages/admin/components/CodeDisplay.tsx` — `CodeDisplay` (columna Parent ID y aviso de alta).
- `src/pages/admin/components/AdminUI.tsx` — `AdminNotice`, `AdminError`, `IconActionButton`.
- `src/store/auth.ts` — `user.id` para bloquear la autoedición.
- `src/hooks/useAdminResource.ts`, `src/lib/endpoints.ts` (`admin.createUser`), `src/lib/notifications.ts`, `src/store/confirm.ts`.
- `src/pages/admin/lib/adminResponse.ts` — `isValidUsersResponse`, `normalizeUsersResponse`, `normalizeAdminUser`, `isAdminUser`.

**Datos y estado:**
- Filas en memoria; sin persistencia local. El `parent_id` recién generado vive solo en `createdParentId` hasta el siguiente alta o recarga.
- PostgreSQL devuelve `is_pro`/`is_active` como `0|1`; `normalizeAdminUser` los convierte a booleanos antes de pintar la tabla.
- El `parent_id` **nunca** se calcula en el panel: lo genera `generateUniqueParentId` en el servidor (contrato S-B10).

**Mensajes, endpoints o eventos:**
- `GET /api/admin/users?limit&offset&search`.
- `POST /api/admin/users` con `{ email, password, display_name?, role, is_pro }` → `{ user, parent_id }`.
- `PATCH /api/admin/users/:id` con `{ is_pro }`, `{ is_active }` o `{ role }`.

**Resultado:** cuenta creada o cambios aplicados en PostgreSQL, visibles al instante en la tabla y notificados globalmente.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Email duplicado | `409` | `Alert` en el modal + `notify.error`; sin alta |
| Contraseña corta / campos inválidos | Validación local / `400` | `Alert` en el modal; no se envía o no se crea |
| Auto-bloqueo o auto-cambio de rol | Botón deshabilitado | No se envía |
| Último admin | `400`/`409` del servidor | `notify.error` + `AdminError`; sin cambio |
| `403` | Error | `notify.error` + mensaje de permisos |
| Confirma cancelado | — | Nada |

**Límites y casos borde:** el bloqueo surte efecto en la siguiente petición del usuario, aunque su token siga vigente. No hay edición de email, Parent ID ni contraseña desde aquí. La tabla no se auto-refresca; el modal no conserva el `parent_id` tras cerrarse, por lo que debe copiarse del aviso único.

**Evidencia / pruebas:** lectura de `AdminUsers.tsx`, `AdminCreateUserDialog.tsx` y `admin.ts` del servidor; `src/test/adminResponse.test.ts` (flags `0|1` de PostgreSQL); contraste con S-B10; verificación en navegador con mocks de `/api/admin/users`.

```mermaid
sequenceDiagram
    participant A as Admin
    participant W as Panel
    participant S as Servidor
    W->>S: GET /api/admin/users?search
    S-->>W: users + total
    A->>W: Botón + (Crear usuario)
    W->>S: POST /api/admin/users
    alt éxito
        S-->>W: 201 { user, parent_id }
        W-->>A: notify.success + Parent ID único + reload
    else 409 / 400
        S-->>W: error
        W-->>A: Alert en modal + notify.error
    end
    A->>W: Hacer Pro / Bloquear / Rol
    W->>W: AlertDialog global + self-check
    W->>S: PATCH /api/admin/users/:id
    alt éxito
        S-->>W: { user }
        W-->>A: Fila actualizada + notify.success
    else error
        S-->>W: 4xx
        W-->>A: notify.error + AdminError + reload
    end
```

---

## W-B24 — Admin: dispositivos y acceso auditado

**Estado:** Implementado
**Objetivo:** supervisar dispositivos, revocarlos/eliminarlos y abrir una sesión temporal de acceso auditado a un dispositivo de menor.
**Actores:** administrador.
**Precondiciones:** sesión admin; para acceso, `is_minor=1` y dispositivo activo.

**Disparador:** `/admin/devices`.

**Pasos:**
1. La tabla se carga con `GET /api/admin/devices?limit=25&offset&search&status` y filtros por estado.
2. "Habilitar/Quitar acceso" envía `PATCH /api/admin/devices/:id/access-enabled { is_minor }`; es el interruptor de `is_minor`.
3. «Acceso» (solo si `is_minor` y activo) abre un diálogo con motivo (`verificacion_menor`, `incidente_seguridad`, `soporte_tecnico`) y nota opcional de hasta 500 caracteres.
4. Al confirmar, `POST /api/admin/devices/:id/access` devuelve `access_session_id` y `expires_at`.
5. El panel navega a `/dashboard/device/:id?access_session=...&expires=...&reason=...` y muestra `AdminAccessBanner`.
6. Dentro del dispositivo, cada petición y comando revalida la sesión; al caducar o revocarse, el panel expulsa.
7. «Revocar» cierra la conexión; «Eliminar» borra dispositivo, sesiones y eventos con confirmación destructiva.

**Interno (código):**
- `src/pages/admin/pages/AdminDevices.tsx` — `AdminDevices`, `toggleAccessEnabled`, `submitAccess`.
- `src/services/admin/adminService.ts` — `startAdminDeviceAccess`, `setAdminDeviceAccessEnabled`, `endAdminDeviceAccess`.
- `src/pages/dashboard/Device.tsx` — consumo de `access_session`, `endAccess`.

**Datos y estado:**
- `device_access_sessions` en el servidor (motivo, caducidad, auditoría).
- En cliente: parámetros de URL y banner; no se persiste el acceso.

**Mensajes, endpoints o eventos:**
- `GET /api/admin/devices` (lista).
- `PATCH /api/admin/devices/:id/access-enabled { is_minor }`.
- `POST /api/admin/devices/:id/access` → `{ access_session_id, expires_at }`.
- `POST /api/admin/devices/:id/access/:sessionId/end`.
- `POST /api/admin/devices/:id/revoke`, `DELETE /api/admin/devices/:id`.

**Resultado:** el administrador supervisa con trazabilidad y el acceso temporal queda auditado.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Dispositivo no menor | Botón «Acceso» oculto; API rechaza | No se crea sesión |
| Sin motivo válido | `400` | Diálogo muestra error |
| Sesión caducada | `access_expired` | Banner + expulsión |
| Acceso revocado | `admin_access_required` | Expulsión |
| Eliminar | Confirmación destructiva | Borra dispositivo y dependencias |

**Límites y casos borde:** habilitar el acceso no lo inicia: son dos pasos distintos. El administrador no ve el panel «como el dueño» de forma indistinguible: la URL y el banner lo identifican y el servidor revalida. La caducidad es de 30 minutos y el barrido del servidor cada 30 s; el cliente no tiene temporizador propio. Los parámetros `expires` y `reason` son informativos.

**Evidencia / pruebas:** lectura de `AdminDevices.tsx`, `adminService.ts` y `Device.tsx`; contraste con S-B08/S-B09/S-S11.

```mermaid
sequenceDiagram
    participant A as Admin
    participant W as Panel
    participant S as Servidor
    participant D as Dashboard
    W->>S: GET /api/admin/devices
    A->>W: Habilitar acceso (is_minor)
    W->>S: PATCH access-enabled { is_minor:true }
    A->>W: Acceso + motivo + nota
    W->>S: POST /devices/:id/access
    alt permitido
        S-->>W: { access_session_id, expires_at }
        W->>D: /dashboard/device/:id?access_session=...
        D->>S: GET detalle + comandos con access_session_id
        S-->>D: datos (revalidando sesión y caducidad)
    else rechazado
        S-->>W: 400/403
        W-->>A: Error en el diálogo
    end
```

---

## W-B25 — Admin: sesiones remotas

**Estado:** Implementado
**Objetivo:** revisar las sesiones de supervisión remota y cerrar las que sigan activas.
**Actores:** administrador.
**Precondiciones:** sesión admin.

**Disparador:** `/admin/sessions`.

**Pasos:**
1. La tabla carga `GET /api/admin/sessions?limit=25&offset=&active=true` (por defecto solo activas).
2. El interruptor «Solo activas» añade o quita `active=true` y reinicia la página.
3. Cada fila muestra usuario, dispositivo, tipo de cliente, inicio, duración y estado.
4. «Finalizar» pide confirmación y envía `POST /api/admin/sessions/:id/end`.
5. La fila se actualiza o se recarga la lista; se navega de 25 en 25.

**Interno (código):**
- `src/pages/admin/pages/AdminSessions.tsx` — `AdminSessions`, `endSession`.
- `src/hooks/useAdminResource.ts`.
- `src/services/admin/adminService.ts` — `fetchSessions`, `endSession` disponibles.

**Datos y estado:**
- Filas en memoria; sin persistencia.
- La sesión cerrada conserva su registro histórico en el servidor (`ended_at`, duración).

**Mensajes, endpoints o eventos:**
- `GET /api/admin/sessions?limit&offset&active`.
- `POST /api/admin/sessions/:id/end`.

**Resultado:** el administrador ve y cierra sesiones abiertas, incluidas las que quedaron huérfanas al cerrar el navegador sin finalizar.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Sesión ya cerrada | `404`/`409` | Mensaje; se recarga la lista |
| `403` | Error de permisos | Mensaje |
| Confirmación cancelada | — | Nada |

**Límites y casos borde:** cerrar una sesión **no** desconecta el WebSocket ni expulsa al tutor en tiempo real; solo marca el registro. No hay filtros por usuario/dispositivo ni edición de fechas. El límite es 25 por página.

**Evidencia / pruebas:** lectura de `AdminSessions.tsx`; contraste con S-B06 y W-B20.

```mermaid
sequenceDiagram
    participant A as Admin
    participant W as Panel
    participant S as Servidor
    W->>S: GET /api/admin/sessions?active=true
    S-->>W: sessions + total
    A->>W: Finalizar (confirma)
    W->>S: POST /api/admin/sessions/:id/end
    alt éxito
        S-->>W: sesión cerrada
        W-->>A: Lista actualizada
    else error
        S-->>W: 4xx
        W-->>A: Mensaje + reload
    end
```

---

## W-B26 — Admin: auditoría

**Estado:** Implementado
**Objetivo:** consultar el registro de acciones administrativas para trazabilidad.
**Actores:** administrador.
**Precondiciones:** sesión admin.

**Disparador:** `/admin/audit`.

**Pasos:**
1. `AdminAudit` solicita `GET /api/admin/audit?limit=100`.
2. Muestra fecha, acción, actor, objetivo y detalle en una tabla desplazable.
3. Sin acciones registradas muestra un estado vacío.

**Interno (código):**
- `src/pages/admin/pages/AdminAudit.tsx` — `AdminAudit`.
- `src/hooks/useAdminResource.ts`.
- `src/lib/format.ts` — `formatDate`.

**Datos y estado:**
- Solo lectura; no hay estado persistido ni edición.

**Mensajes, endpoints o eventos:**
- `GET /api/admin/audit?limit=100`.

**Resultado:** el administrador puede justificar accesos, bloqueos, cambios de rol y operaciones de base de datos.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| `403` | Error de permisos | Mensaje |
| Lista vacía | `entries: []` | «Todavía no hay acciones registradas» |
| Error de red | Error de axios | Mensaje de error |

**Límites y casos borde:** la pantalla no pagina, filtra ni exporta; solo muestra las últimas 100 entradas. Los detalles dependen de lo que registre cada endpoint del servidor. No se puede borrar ni modificar la auditoría desde la web.

**Evidencia / pruebas:** lectura de `AdminAudit.tsx`; `src/test/adminResponse.test.ts` (id BIGSERIAL como texto); contraste con S-B14 y S-S11.

```mermaid
flowchart TD
    A[/admin/audit/] --> B[GET /api/admin/audit?limit=100]
    B --> C{¿Entradas?}
    C -- No --> D[Estado vacío]
    C -- Sí --> E[Tabla fecha / acción / actor / objetivo]
    E --> F[Solo lectura]
```

---

## W-B27 — Admin: configuración

**Estado:** Implementado
**Objetivo:** mostrar la configuración no sensible del servidor y el estado del archivo APK.
**Actores:** administrador.
**Precondiciones:** sesión admin.

**Disparador:** `/admin/config`.

**Pasos:**
1. `AdminConfig` solicita `GET /api/admin/config`.
2. Muestra URL pública, orígenes CORS, intervalo de heartbeat, timeout de presencia y límite de peticiones.
3. Muestra los servidores ICE (STUN/TURN) y los metadatos de la APK: disponibilidad, tamaño, fecha y enlace a `/api/download/apk`.
4. «Actualizar» vuelve a consultar.
5. Un aviso recuerda que los secretos JWT, la ruta de la base de datos y las credenciales TURN no se envían.

**Interno (código):**
- `src/pages/admin/pages/AdminConfig.tsx` — `AdminConfig`, `Row`.
- `src/hooks/useAdminResource.ts`.
- `src/lib/format.ts` — `formatBytes`, `formatDate`.

**Datos y estado:**
- Solo lectura; sin persistencia local.

**Mensajes, endpoints o eventos:**
- `GET /api/admin/config`.
- Enlace de descarga `data.apk.url` → `/api/download/apk`.

**Resultado:** el administrador verifica la configuración efectiva sin exponer secretos.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| APK ausente | `apk.available:false` | Se muestra «No» y sin descarga útil |
| Sin servidores ICE | `ice_servers: []` | «Sin servidores» |
| `403` | Error de permisos | Mensaje |

**Límites y casos borde:** la configuración **no se edita** desde la web; se cambia por variables de entorno del servidor. Las credenciales TURN se ocultan deliberadamente, por lo que la pantalla no sirve para diagnosticar un TURN mal configurado. El enlace de descarga apunta al servidor configurado, no a una copia local del repositorio.

**Evidencia / pruebas:** lectura de `AdminConfig.tsx`; contraste con S-B16.

```mermaid
flowchart TD
    A[/admin/config/] --> B[GET /api/admin/config]
    B --> C[URL, CORS, heartbeat, presencia, rate limit]
    B --> D[ICE STUN/TURN]
    B --> E[APK: disponible, tamaño, fecha, URL]
    E --> F[/api/download/apk]
    B --> G[Secretos excluidos]
```

---

## W-B28 — Admin: base de datos (explorador, CRUD, SQL, backup e importación)

**Estado:** Implementado
**Objetivo:** inspeccionar y mantener la base PostgreSQL real del servidor con confirmaciones para operaciones destructivas.
**Actores:** administrador.
**Precondiciones:** sesión admin; servidor con base accesible.

**Disparador:** `/admin/database`.

**Pasos:**
1. `GET /api/admin/db/tables` lista las tablas; se selecciona una y se cargan sus columnas y filas con `GET /api/admin/db/table/:table?limit=50&offset=&search=`.
2. Buscar filtra por texto y reinicia la página; la paginación avanza de 50 en 50.
3. "Nueva fila" abre un editor con los campos de la tabla; "Editar" usa `_rowid` como identificador. `_rowid` es la clave primaria `id` como cadena: se muestra acortada (`id.slice(0, 8)`) y completa en `title`; `ctid` se descartó porque cambia al actualizar.
4. Guardar inserta (`POST /api/admin/db/table/:table`) o actualiza (`PATCH /api/admin/db/table/:table/:rowid`); eliminar pide confirmación y usa `DELETE`.
5. La consola SQL envía `POST /api/admin/db/query { sql, confirm }`; por defecto acepta `SELECT`/`WITH`/`EXPLAIN`/`SHOW`, y las mutaciones requieren marcar confirmación. El editor bloquea `device_access_sessions` y las columnas protegidas de `devices` (`user_parent_id`, `device_secret_hash`, `is_minor`).
6. "Descargar volcado" pide `GET /api/admin/db/backup` como `blob` (timeout 120 s) y guarda `trustlink-<fecha>.sql`: DDL, `INSERT` y `setval` de secuencias, sin dependencia de `pg_dump`.
7. "Importar volcado" lee un `.sql` como texto, exige confirmación y envía `POST /api/admin/db/import { sql, confirm, filename }` (timeout 120 s). El servidor valida cabecera, sentencias y tablas, crea un snapshot previo en `admin_db_snapshots`, trunca las tablas dentro de una transacción y restaura las filas.
8. "Ver snapshots previos" consulta `GET /api/admin/db/snapshots`; cada snapshot se descarga con `GET /api/admin/db/snapshots/:id` como `.sql` para poder restaurarlo manualmente.
9. Tras cualquier cambio se recargan tablas, filas y snapshots; los mensajes muestran el resultado o el error.

**Interno (código):**
- `src/pages/admin/pages/AdminDatabase.tsx` - `AdminDatabase`, `loadTable`, `saveRow`, `deleteRow`, `runSql`, `downloadBackup`, `importDatabase`, `downloadSnapshot`.
- `src/pages/admin/lib/adminDatabase.ts` - `DbRow._rowid?: string`, `Editor.rowid: string | null`, `shortRowid`, `Snapshot`.
- `src/pages/admin/lib/adminResponse.ts` - validadores de forma de respuestas.
- `src/hooks/useAdminResource.ts` - `useAdminResource(url, validate?)`, `adminError`.
- `src/lib/endpoints.ts` - `API_ENDPOINTS.admin.db.*`, `adminDbSnapshotUrl`.
- `src/services/admin/adminService.ts` — `downloadBackup`, `importDatabase(sql, confirm, filename?)`, `fetchSnapshots`, `downloadSnapshot` para uso programático.

**Datos y estado:**
- Filas en memoria; editor, mensajes y lista de snapshots son locales.
- La base y los snapshots viven en PostgreSQL; la web no guarda copias.
- `admin_db_snapshots` es tabla interna: no aparece en el explorador ni en el volcado.

**Mensajes, endpoints o eventos:**
- `GET /api/admin/db/tables`.
- `GET|POST|PATCH|DELETE /api/admin/db/table/:table[/:rowid]`.
- `POST /api/admin/db/query`.
- `GET /api/admin/db/backup`, `POST /api/admin/db/import`.
- `GET /api/admin/db/snapshots`, `GET /api/admin/db/snapshots/:id`.

**Resultado:** el administrador explora y corrige datos con trazabilidad de auditoría, snapshot previo y volcado restaurable desde el propio panel.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| SQL de escritura sin `confirm` | `400` | Mensaje; no se ejecuta |
| Tabla o fila inexistente | `404` | Mensaje; se recarga |
| Restricción de integridad | `409`/`400` | Mensaje con el error del servidor |
| Volcado sin cabecera o con sentencias no permitidas | `400` | No se trunca ni se importa |
| Importación sin confirmar | `400` | No se envía desde la UI |
| Volcado grande | Hasta 120 s; límite 128 MB | Puede expirar |
| Copia lenta | Hasta 120 s | Error de timeout |

**Límites y casos borde:** la edición usa la PK `id` como `_rowid`, no `ctid`; manipular tablas del sistema o usuarios puede romper la sesión. La consola SQL es potente y peligrosa: la confirmación es solo una casilla, no un análisis semántico completo. La importación reemplaza todas las tablas expuestas y deja un snapshot descargable; la tabla de snapshots nunca se trunca ni se acepta en el volcado. La búsqueda de tabla es textual y depende del endpoint.

**Evidencia / pruebas:** `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run test` (12 pruebas), `npm.cmd run build`; servidor `npm.cmd run typecheck`, `npm.cmd run build`, `npm.cmd run test:password`.

```mermaid
sequenceDiagram
    participant A as Admin
    participant W as Panel
    participant S as Servidor
    W->>S: GET /api/admin/db/tables
    W->>S: GET /api/admin/db/table/users?limit=50
    A->>W: Editar fila (_rowid = PK id)
    W->>S: PATCH /api/admin/db/table/users/:rowid
    S-->>W: ok + auditoría
    A->>W: SQL + confirmar
    W->>S: POST /api/admin/db/query
    S-->>W: filas o cambios
    A->>W: Descargar volcado
    W->>S: GET /api/admin/db/backup (blob .sql)
    A->>W: Importar volcado + confirmar
    W->>S: POST /api/admin/db/import
    S-->>W: snapshot_id + filas restauradas
```

---

## W-B29 — Tema claro/oscuro y preferencias de interfaz

**Estado:** Implementado
**Objetivo:** recordar el tema y las preferencias de paneles entre recargas y sesiones.
**Actores:** cualquier visitante o usuario.

**Disparador:** botón de tema, cambio de vista/calidad/intervalo/capa/ganancia o geometría de ventanas.

**Pasos:**
1. Al cargar, `storage-migration.ts` copia claves `airdroid*` a `trustlink*` si la nueva no existe.
2. `index.html` aplica un tema inicial desde el script en línea y `initTheme()` sincroniza el DOM antes del primer render.
3. `useThemeStore` lee `trustlink-theme` (o `airdroid-theme`) y por defecto usa `dark`; `setTheme`/`toggleTheme` alternan y persisten. `ThemeToggle` se usa **controlado** (`value={theme}`, `onValueChange` → `setTheme` solo para `light`/`dark`), de modo que el store sigue siendo la única fuente de verdad y el componente no escribe `localStorage` ni manipula la clase de `<html>` por su cuenta.
4. `usePersistentState` guarda los selects de los paneles en claves `trustlink.ui.*` y lee el equivalente `airdroid.*` si aún no migró.
5. La geometría y los favoritos del escritorio se guardan por dispositivo (`trustlink-desktop-{id}`, `trustlink-desktop-favorites-{id}`); el menú lateral usa `trustlink-sidebar-collapsed`.
6. Si `localStorage` falla, la app sigue funcionando en memoria.

**Interno (código):**
- `src/store/theme.ts` — `useThemeStore`, `applyTheme`, `initTheme`.
- `src/components/theme-toggle.tsx` — `ThemeToggle` (variantes `icon`, `pill`, `segmented`; controlado por `useThemeStore`).
- `src/components/text-morph.tsx` — `TextMorph` (etiqueta animada del `pill`, respeta `prefers-reduced-motion`).
- `src/components/ui/panel-styles.ts` — escala compartida de tarjetas y `adminCardGradientClass`.
- `src/lib/storage-migration.ts` — `migrateLegacyStorage`.
- `src/hooks/usePersistentState.ts` — lectura con clave heredada y escritura.
- `src/pages/dashboard/components/device/DeviceDesktop.tsx` — geometría/favoritos.
- `src/pages/dashboard/layout/DashboardSidebar.tsx` — colapso.

**Datos y estado:**
- `trustlink-theme`, `trustlink.ui.*`, `trustlink-sidebar-collapsed`, `trustlink-desktop-*`.
- Claves heredadas `airdroid*` solo como fuente de migración.

**Mensajes, endpoints o eventos:**
- Ninguno; todo es local.

**Resultado:** la interfaz conserva aspecto y disposición sin consultar al servidor.

**Errores y códigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| `localStorage` bloqueado | Excepción capturada | Preferencia solo en memoria |
| JSON corrupto | `JSON.parse` falla | Se usa el valor inicial |
| Tema inválido | Distinto de `light` | Se aplica `dark` |
| Clave nueva ya existe | Migración omite | Gana la nueva |

**Límites y casos borde:** las preferencias son **por navegador y equipo**, no por cuenta: no se sincronizan entre dispositivos. Limpiar el almacenamiento las restablece. El tema inicial puede parpadear si el script de `index.html` y el store discrepan; el script mitiga el destello. La migración solo ocurre al importar el módulo, no en caliente.

**Evidencia / pruebas:** lectura de `theme.ts`, `storage-migration.ts` y `usePersistentState.ts`; comprobación en navegador. `src/index.css` aplica un anillo `:focus-visible` global y `prefers-reduced-motion`; los tokens `--primary-ink` mantienen el texto AA sobre fondos teñidos del panel y la landing. La paleta light separa capas (`--background`, `--card`, `--border`, `--sidebar` y sombra de `[data-slot='card']` en `src/styles/light-theme.css`) y `panel-styles.ts` unifica la escala de dashboard/admin con gradiente sutil en las cards de admin. `axe` reporta 0 violaciones en claro y oscuro (2026-12-21); `ThemeToggle` + `TextMorph` integrados y verificados con typecheck/lint/test/build (2026-12-22).

```mermaid
flowchart TD
    A[Carga de la app] --> B[storage-migration airdroid* → trustlink*]
    B --> C[initTheme aplica dataset.theme]
    C --> D[useThemeStore lee trustlink-theme]
    D --> E[Botón de tema]
    E --> F[toggleTheme + localStorage]
    G[Selects de paneles] --> H[usePersistentState trustlink.ui.*]
    H --> I[Geometría y favoritos por dispositivo]
```

---

## W-B30 - Descarga y actualizacion de APK + pagina de reapertura

**Estado:** Implementado (actualizacion depende de token GitHub configurado en servidor)
**Objetivo:** facilitar instalacion de la APK, abrirla desde el navegador y permitir al admin actualizar el archivo servido por el backend desde la ultima release privada de GitHub.
**Actores:** administrador, tutor.

**Disparador:** `/admin/config` (descarga/actualizacion) o "Abrir APK en el movil" del menu de usuario.

**Pasos:**
1. `AdminConfig` muestra estado de la APK (`available/size/modified_at`, origen GitHub configurado) y enlaza `/api/download/apk`.
2. Boton "Actualizar desde GitHub" llama `POST /api/admin/apk/update` (admin). El servidor descarga la ultima release del repo privado y reemplaza el archivo en `APK_DIR`; la UI recarga config y muestra toast.
3. "Abrir APK en el movil": en Android navega a `trustlink://open`; en escritorio copia y abre `${apiBase}/openkids`.
4. La landing no ofrece descarga de APK.

**Interno (codigo):**
- `src/pages/admin/pages/AdminConfig.tsx` - estado APK, descarga y accion de actualizacion.
- `src/components/dashboard/dahsboard-usermenu.tsx` - `openApkInBrowser`.
- `src/services/devices/filesService.ts` - `apkDownloadUrl`.
- `src/lib/endpoints.ts` - `API_ENDPOINTS.download.apk`, `API_ENDPOINTS.admin.apkUpdate`.
- `src/types/admin.ts` - `ApkInfo`, `ApkUpdateResponse`.

**Datos y estado:** sin persistencia local; metadatos desde `GET /api/admin/config`.

**Mensajes, endpoints o eventos:**
- `GET /api/admin/config` (metadatos APK).
- `POST /api/admin/apk/update` (sincroniza desde GitHub; admin).
- `GET /api/download/apk` (descarga publica del archivo servido por backend).

**Errores y codigos:**
| Caso | Respuesta | Efecto |
|---|---|---|
| Token GitHub no configurado | 400 | boton deshabilitado/mensaje; no cambia APK |
| GitHub/release falla | 502/4xx | `notifyFromError`, conserva APK actual |
| APK ausente | 404 al descargar | enlace descarga falla |

**Limites y casos borde:** la descarga real la sirve el backend (archivo local en `APK_DIR`), no GitHub directo. El token de GitHub vive solo en el servidor; la web solo ve `github_sync_configured`. Requiere que el server tenga permisos de escritura en `APK_DIR` y token con acceso al repo privado.

**Evidencia / pruebas:** `npm.cmd run typecheck`, `npm.cmd run lint` (0 errores), `npm.cmd run build` (2026-12-26). E2E real requiere backend con token configurado.

```mermaid
flowchart TD
    A[Admin abre /admin/config] --> B[GET /api/admin/config]
    B --> C[Mostrar APK + Descargar]
    C --> D[POST /api/admin/apk/update]
    D --> E[Server descarga release GitHub]
    E --> B
    C --> F[GET /api/download/apk]
```

## W-B31 — Controles parentales reales (brecha, no implementada)

**Estado:** Brecha
**Objetivo:** ofrecer UI para `policy.sync`, `device.lock`, geofences y SOS.
**Situación real:** el estado familiar de `src/store/family.ts` sigue siendo
local/preview; el panel **no** envía estos comandos todavía. La APK `10`/`3.3.0` ya los
acepta. No documentar como control real hasta que existan wrappers en
`src/services/device/commands.ts` y prueba contra dispositivo.
