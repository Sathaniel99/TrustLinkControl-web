# Deuda técnica del panel web

> **Última verificación:** 2026-12-28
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
| 11 | Web espera respuestas `error` por WS, pero server doc indica que no reenvía errores de dispositivo al panel. | `deviceSocket.ts`, server `S-S09` | Posibles timeouts opacos. |
| 12 | `usePersistentState` solo mapea legacy para prefijo `trustlink.`. | `usePersistentState.ts` | Claves no prefijadas dependen de fallback manual. |
| 13 | `README_WEB.md` desactualizado (rutas `src/lib/ws.ts`, `src/lib/device-commands.ts`, política relay forzada). | `README_WEB.md` | Onboarding erróneo. |
| 14 | `README.md` raíz corto y no apunta claramente a `doc/` como canónico. | `README.md` | Duplicidad. |
| 15 | El plan proponía `iceTransportPolicy: relay`; el código no lo fuerza. | `useRemoteStream.ts` | Diferencia plan/código a vigilar. |
| 31 | La APK `10`/`3.3.0` ofrece `policy.*`, `geofence.*`, `device.lock` y `sos.trigger`; el panel no los envía. | `services/device/commands.ts`, `store/family.ts` | Brecha X-02 de trazabilidad; la UI familiar sigue siendo preview. |

## 1bis. Decisiones y límites de la fase 2 (2026-12-24)

| # | Brecha | Evidencia | Acción |
|---|---|---|---|
| A | Cookies HttpOnly/BFF y token fuera de query no implementados: la sesión sigue en cliente. | `ADR-005-gestion-de-sesion.md`, `store/auth.ts` | Requiere acuerdo contrato con servidor; no se aplicó sin cambio en `TrustLinkControl-server`. |
| B | MCP `shadcn` declarado en `opencode.json` pero no conectado al harness; se consultó vía puente stdio local a `shadcn@latest mcp`, sin componente `@shadcn/data-table` en el registry (`NOT_FOUND`). | `opencode.json`, `components.json`, `src/pages/admin/components/AdminDataTable.tsx` | Conectar MCP de forma nativa cuando esté disponible; el patrón data-table usa `@tanstack/react-table` v9 + `Table` (`ADR-006`), no `@hairline/data-table` (requeriría dependencias extra). |
| C | Componentes conservados aunque algunos queden sin uso, por requisito de fase 2. | `ADR-006-ui-shadcn-base-ui.md` | Revisar eliminación solo cuando el proyecto deje de estar en desarrollo activo. |

## 3. Mantenibilidad (P2)

| # | Brecha | Evidencia |
|---|---|---|
| 16 | Cobertura de tests acotada (8 archivos, 36 tests): hay guarda y WS simulado, pero falta `useSessionSync` montado con React y E2E de red/WS real. | `src/test/*` |
| 17 | Warnings de lint `react-refresh/only-export-components` en UI y `FooterParts.tsx`. | `components/ui/*`, `FooterParts.tsx` |
| 18 | Bundle grande (`index` 767.06 kB tras integrar primitivas Base UI y data tables, `maps` 1,125.77 kB, chunk lazy `AdminDataTable` 54.48 kB). | build 2026-12-25 |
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