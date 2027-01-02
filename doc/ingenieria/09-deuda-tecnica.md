# Deuda técnica del panel web

> **Última verificación:** 2027-01-01
> Prioridad: **P0** seguridad/despliegue; **P1** correctitud/contrato; **P2** mantenibilidad; **P3** mejora.

## 1. Crítica (P0)

| # | Brecha | Evidencia | Impacto | Acción |
|---|---|---|---|---|
| 1 | Tokens en `localStorage` y token en URL de WS/Range. | `store/auth.ts`, `deviceSocket.ts`, `endpoints.ts fileRangeUrl` | Robo de sesión ante XSS o fuga por logs/historial. | Mover a cookies HttpOnly/BFF o reducir exposición; pospuesto en `ADR-005-gestion-de-sesion.md` (requiere servidor). |
| 2 | Refresh token no rota; la revocación al cerrar sesión es best-effort, se omite si no hay red y `/api/auth/logout` exige `requireUser` (con access caducado no revoca). | `client.ts` (`setTokens`), `services/auth/session.ts` (`terminateSession`), `../TrustLinkControl-server/src/routes/auth.ts` (`logout`, solo lectura) | Reutilización hasta caducidad si falla `POST /api/auth/logout`; un logout voluntario con access expirado deja la sesión viva en servidor. | Rotación en servidor y revocación consistente en logout forzado (cambio de contrato fuera del alcance de `ADR-007`). |
| 33 | `ADR-005` exigía logout ante servidor caído; `ADR-007` lo revierte en la web, pero la sesión sigue expirando en el servidor tras 30 días / revocación / rotación de `JWT_*_SECRET`. | `ADR-007`, `../TrustLinkControl-server/src/config.ts` | Tras una caída prolongada o un despliegue que rote secretos, el siguiente refresh `401` cierra sesión; no hay renovación deslizante del refresh (solo lectura del servidor). | Comprobar historial de despliegues ante desconexiones masivas; evaluar sesión deslizante en servidor si se necesita. |
| 3 | `pnpm.cmd` falla en este entorno por estado de `node_modules`/TTY (`ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY`), aunque existen dependencias. | ejecución 2026-12-15 | Fricción de CI/dev en Windows. | Documentar uso de `npm.cmd`/`CI=true` o normalizar instalación pnpm. |

## 2. Correctitud y contrato (P1)

| # | Brecha | Evidencia | Impacto |
|---|---|---|---|
| 4 | Estado familiar (tiempo/web/rutinas/permisos/solicitudes) es **local**. | `store/family.ts`, páginas Time/Web/Overview/Activity | La UI parece control real pero no afecta al dispositivo. |
| 5 | `storageAccess` y varios toggles no disparan comandos/APIs. | `OverviewPanel`, `family.ts` | Expectativa falsa. |
| 6 | `devices.tsx` marca revocado local en `finally` aunque falle la API. | `pages/dashboard/pages/devices.tsx` `void revokeDevice(...).finally(...)` | Estado inconsistente. |
| 7 | `api.apkDownloadUrl()` no se usa; landing no descarga APK; admin config usa `data.apk.url`. | `filesService.ts`, `AdminConfig.tsx`, `LandingPage` | Contrato de descarga confuso. |
| 8 | Hay dos archivos `AdminGuard` (app y pages/admin/layout). | `app/guards/AdminGuard.tsx` (canónico), `pages/admin/layout/AdminGuard.tsx` (re-export de compatibilidad) | Duplicación de archivo, sin deriva de lógica; se conserva por fase 2 (`ADR-006`). |
| 9 | ~~`endpoints.ts` no incluye `/openkids` ni `trustlink://open`.~~ | `lib/endpoints.ts` (`publicLinks`), `DashboardUserMenu.tsx` | Resuelto: catálogo centralizado (el texto de ayuda del menú sigue mencionando `/openkids` como literal informativo). |
| 10 | `AppErrorBoundary` nombrado pero clase exportada como `ErrorBoundary`; naming menor. | `ErrorBoundary.tsx` | Confusión de mantenimiento. |
| 11 | Web espera respuestas `error` por WS, pero el servidor no reenvía `type:'error'` del dispositivo al panel (sí `response` con `payload.error`). `deviceSocket.request` rechaza ambos con `Error(payload.error \|\| payload.message \|\| 'Error del dispositivo')`, **ignora `payload.code`** y lanza síncrono si el WS no está abierto; `unsubscribe` no limpia `waiters` en vuelo. En `storage.stats`, un `payload.error` de la APK aunque sea `type:'response'` llega al hook como error de promesa; `useStorageAnalytics` no llama a `useDeviceMessages` (sin toast global `access_expired`/`admin_access_required`). | `deviceSocket.ts`, `useStorageAnalytics.ts`, server `S-S09`/`ADR-008` | Posibles timeouts opacos y diagnóstico limitado al mensaje; el servidor ya correlaciona `request_id` en sus errores (C-06 servidor). |
| 12 | `usePersistentState` solo mapea legacy para prefijo `trustlink.`. | `usePersistentState.ts` | Claves no prefijadas dependen de fallback manual. |
| 13 | `README_WEB.md` desactualizado (rutas `src/lib/ws.ts`, `src/lib/device-commands.ts`, política relay forzada). | `README_WEB.md` | Onboarding erróneo. |
| 14 | `README.md` raíz corto y no apunta claramente a `doc/` como canónico. | `README.md` | Duplicidad. |
| 15 | El plan proponía `iceTransportPolicy: relay`; el código no lo fuerza. | `useRemoteStream.ts` | Diferencia plan/código a vigilar. |
| 31 | La APK `10`/`3.3.0` ofrece `policy.*`, `geofence.*`, `device.lock` y `sos.trigger`; el panel no los envía. | `services/device/commands.ts`, `store/family.ts` | Brecha X-02 de trazabilidad; la UI familiar sigue siendo preview. |
| 34 | **Cobertura parcial de almacenamiento (`ST-01` APK):** sin `MANAGE_EXTERNAL_STORAGE`, `coverage` es `"partial"` y documentos/APKs/otros solo reflejan lo indexado por MediaStore; la web muestra aviso visible siempre, pero no puede corregir los datos. | `OverviewSection.tsx` (`storageNotices`), APK `StorageAnalyticsRepository.kt` (`summarize`), `coverage` en §4.9 | El usuario ve la advertencia, pero el desglose de documentos/APKs/otros puede ser inferior al disco real. Acción: mantener el aviso y revisar cuando la APK cambie la política de permisos. |
| 35 | **Compatibilidad legacy APK ≤ `10`/`3.3.0` (`ST-07`):** sin `breakdown` ni `*_available`/`query_available`/`coverage`; `other_bytes:-1` si `!media_available`; `mediaTotals` legacy podía devolver `0 B` falsos con permiso denegado; ignora `force_refresh`. La web tolera el esquema y advierte, pero falta E2E real con una APK antigua y retirar la rama cuando el mínimo soportado sea `11`/`3.4.0`. | `OverviewSection.tsx` (`legacyStorageRows`, `storageNotices`), `useStorageAnalytics.ts`, `types/device/storage.ts` (`hasStorageBreakdown`), servidor §4.9 | Falsos `0 B` solo mitigados con aviso; documentos/APKs no visibles en legacy; sin validación en dispositivo físico. Acción: E2E con APK legacy o declarar versión mínima y retirar la rama legacy. |
| 36 | **Duplicidad y acoplamiento de `storage.stats`:** `useDeviceFacts` (sin tocar) sigue consultando `storage.stats` al montar y en cada `event`/`presence` aunque `OverviewSection` ya no use `facts.storage`, y `Storage.tsx`/`Time.tsx` solo leen campos legacy; además `useStorageAnalytics` no crea suscripción propia y depende de que `useDeviceFacts` mantenga la suscripción del dispositivo seleccionado. No existe `storage.updated`; la web sondea cada 60 s visibles y tras `force_refresh`. | `hooks/useDeviceFacts.ts`, `hooks/useStorageAnalytics.ts`, `OverviewSection.tsx`, `Storage.tsx`, `Time.tsx` | Comandos duplicados y más carga en APK/WS; si se retira `useDeviceFacts` del resumen, los comandos de almacenamiento fallarían con `not_subscribed`. Acción: en fase posterior, hacer opcional la consulta de storage en `useDeviceFacts`, reutilizar la suscripción explícitamente o consolidar un contexto; valorar evento `storage.updated` en contrato futuro. |

## 1bis. Decisiones y límites de la fase 2 (2026-12-24)

| # | Brecha | Evidencia | Acción |
|---|---|---|---|
| A | Cookies HttpOnly/BFF y token fuera de query no implementados: la sesión sigue en cliente. | `ADR-005-gestion-de-sesion.md`, `store/auth.ts` | Requiere acuerdo contrato con servidor; no se aplicó sin cambio en `TrustLinkControl-server`. |
| B | MCP `shadcn` declarado en `opencode.json` pero no conectado al harness; se consultó vía puente stdio local a `shadcn@latest mcp`, sin componente `@shadcn/data-table` en el registry (`NOT_FOUND`). | `opencode.json`, `components.json`, `src/pages/admin/components/AdminDataTable.tsx` | Conectar MCP de forma nativa cuando esté disponible; el patrón data-table usa `@tanstack/react-table` v9 + `Table` (`ADR-006`), no `@hairline/data-table` (requeriría dependencias extra). |
| C | Componentes conservados aunque algunos queden sin uso, por requisito de fase 2. | `ADR-006-ui-shadcn-base-ui.md` | Revisar eliminación solo cuando el proyecto deje de estar en desarrollo activo. |

## 3. Mantenibilidad (P2)

| # | Brecha | Evidencia |
|---|---|---|
| 16 | Cobertura de tests acotada (10 archivos, 56 tests): hay guarda, WS simulado y analítica de almacenamiento v2/legacy simulada, pero falta `useSessionSync` montado con React y E2E de red/WS/APK real. | `src/test/*` |
| 17 | 22 warnings de lint preexistentes: `react-refresh/only-export-components` en UI/`FooterParts.tsx`/`LandingPage.tsx` y 6 `no-unused-vars` (`Eye`/`EyeOff` en `LoginForm.tsx`, `familyName`/`isProfile` en `DashboardSidebar.tsx`, `MapPin`/`locationSharing` en `OverviewSection.tsx`). | `components/ui/*`, `FooterParts.tsx`, `LandingPage.tsx`, `LoginForm.tsx`, `DashboardSidebar.tsx`, `OverviewSection.tsx` |
| 18 | Bundle grande (`index` 1,082.51 kB tras integrar primitivas Base UI y data tables, `maps` 1,125.77 kB, chunk lazy `AdminDataTable` 54.48 kB). | `npx vite build` 2027-01-01 |
| 37 | **6 errores `TS6133` preexistentes bloquean `npm.cmd run typecheck` y `npm.cmd run build`** (`tsc` falla antes de `vite build`; `npx vite build` sí compila). Ajenos al cambio de almacenamiento y no corregidos por alcance. | `pages/auth/components/LoginForm.tsx(3)` (`Eye`, `EyeOff`), `DashboardSidebar.tsx(52,59)` (`familyName`, `isProfile`), `OverviewSection.tsx(2,236)` (`MapPin`, `locationSharing`) |
| 32 | Desbordamiento horizontal de 6 px en la landing a 768 px (`document.documentElement.scrollWidth = 774`). | `src/pages/landing/components/Header.tsx` (`nav` con anclas `md:flex`, `ThemeToggle` y botones «Iniciar sesión»/«Crear cuenta»); medición 2026-12-25 | Ajustar el hueco de la barra en `md` sin ocultar acciones. |
| 19 | `background-runtime.ts` muy grande y complejo para el valor de producto. | `lib/background-runtime.ts` |
| 20 | Estados globales/singletons WS dificultan pruebas. | `deviceSocket.ts` |
| 21 | Algunas cadenas literales de rutas/ayuda fuera de `endpoints.ts` en UI (texto `/openkids` en el menú). | `DashboardUserMenu.tsx` |
| 22 | `services/http/errors.ts` no se usa de forma uniforme. | `errors.ts` |
| 23 | No hay CI definida en repo. | ausencia de workflow |

## 4. Mejoras (P3)

| # | Mejora |
|---|---|
| 24 | Añadir tests de rutas, `useSessionSync` montado y `deviceSocket.request` (ya se añadieron `authSession.test.ts`, `httpClientSession.test.ts`, `sessionResilience.test.tsx` y `deviceSocketSession.test.ts`). |
| 25 | Añadir pruebas E2E con backend simulado. |
| 26 | Unificar guards y catálogo de enlaces públicos. |
| 27 | Limpiar `localStorage` por dispositivo al revocar/borrar. |
| 28 | Añadir modo de diagnóstico (copiar estado ICE/WS). |
| 29 | Separar UI local-preview de control real con etiquetas visibles. |
| 30 | Revisar chunks y carga diferida de paneles pesados. |

## 5. Brechas de documentación detectadas

| Documento | Problema | Estado |
|---|---|---|
| `README_WEB.md` | Rutas antiguas, claims de relay forzado y detalles históricos mezclados. | Requiere banner/enlace a `doc/`. |
| `README.md` | Resume stack pero no es canónico. | Requiere banner. |
| `doc/negocio/*` previos a esta sesión | Typos (`ylogout`, `when existe`). | Corregidos. |
| Plan §4.3 / ADR web | Pedía relay forzado; código no lo fuerza. | Documentado como brecha/realidad en docs. |
| `doc/README.md` web | Citas falsas: `W-B32` inexistente, `Login y sesión` con `ADR-007`/`S-S06`, `Comando remoto` con `S-B06`, filas faltantes de Perfil/Batería/Sesión remota/Administración y almacenamiento ausente. | **Corregido 2027-01-01:** tabla alineada con servidor (`W-B01`…`W-B31`), fila común de `storage.stats` y nota editorial de `AdminComments.tsx` sin ficha `W-B` propia (brecha editorial vigente). |
| `ingenieria/03-api-y-protocolo.md` web | Mojibake en flechas/fences (`Cliente ? servidor`, ````json`) y contrato `storage.stats`/errores WS sin sección propia; numeración duplicada `## 6`. | **Corregido 2027-01-01:** flechas/fences UTF-8, §4.9 y §4.10 añadidos, eventos de grabación renumerados a §7. |