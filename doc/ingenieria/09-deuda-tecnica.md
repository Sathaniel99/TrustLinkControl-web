# Deuda técnica del panel web

> **Última verificación:** 2026-12-15
> Prioridad: **P0** seguridad/despliegue; **P1** correctitud/contrato; **P2** mantenibilidad; **P3** mejora.

## 1. Crítica (P0)

| # | Brecha | Evidencia | Impacto | Acción |
|---|---|---|---|---|
| 1 | Tokens en `localStorage` y token en URL de WS/Range. | `store/auth.ts`, `deviceSocket.ts`, `endpoints.ts fileRangeUrl` | Robo de sesión ante XSS o fuga por logs/historial. | Mover a cookies HttpOnly/BFF o reducir exposición; al menos evitar token en query cuando sea viable. |
| 2 | Refresh token no rota y no se revoca al cerrar sesión. | `client.ts` interceptor | Reutilización hasta caducidad. | Rotación/revocación en servidor y cliente. |
| 3 | `pnpm.cmd` falla en este entorno por estado de `node_modules`/TTY (`ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY`), aunque existen dependencias. | ejecución 2026-12-15 | Fricción de CI/dev en Windows. | Documentar uso de `npm.cmd`/`CI=true` o normalizar instalación pnpm. |

## 2. Correctitud y contrato (P1)

| # | Brecha | Evidencia | Impacto |
|---|---|---|---|
| 4 | Estado familiar (tiempo/web/rutinas/permisos/solicitudes) es **local**. | `store/family.ts`, páginas Time/Web/Overview/Activity | La UI parece control real pero no afecta al dispositivo. |
| 5 | `storageAccess` y varios toggles no disparan comandos/APIs. | `OverviewPanel`, `family.ts` | Expectativa falsa. |
| 6 | `devices.tsx` marca revocado local en `finally` aunque falle la API. | `pages/dashboard/pages/devices.tsx` `void revokeDevice(...).finally(...)` | Estado inconsistente. |
| 7 | `api.apkDownloadUrl()` no se usa; landing no descarga APK; admin config usa `data.apk.url`. | `filesService.ts`, `AdminConfig.tsx`, `LandingPage` | Contrato de descarga confuso. |
| 8 | Hay dos `AdminGuard` (app y pages/admin/layout). | `app/guards/AdminGuard.tsx`, `pages/admin/layout/AdminGuard.tsx` | Duplicación/deriva. |
| 9 | `endpoints.ts` no incluye `/openkids` ni `trustlink://open`. | `DashboardUserMenu.tsx` usa string/`apiBase` | URLs fuera del catálogo. |
| 10 | `AppErrorBoundary` nombrado pero clase exportada como `ErrorBoundary`; naming menor. | `ErrorBoundary.tsx` | Confusión de mantenimiento. |
| 11 | Web espera respuestas `error` por WS, pero server doc indica que no reenvía errores de dispositivo al panel. | `deviceSocket.ts`, server `S-S09` | Posibles timeouts opacos. |
| 12 | `usePersistentState` solo mapea legacy para prefijo `trustlink.`. | `usePersistentState.ts` | Claves no prefijadas dependen de fallback manual. |
| 13 | `README_WEB.md` desactualizado (rutas `src/lib/ws.ts`, `src/lib/device-commands.ts`, política relay forzada). | `README_WEB.md` | Onboarding erróneo. |
| 14 | `README.md` raíz corto y no apunta claramente a `doc/` como canónico. | `README.md` | Duplicidad. |
| 15 | El plan proponía `iceTransportPolicy: relay`; el código no lo fuerza. | `useRemoteStream.ts` | Diferencia plan/código a vigilar. |
| 31 | La APK `9`/`3.2.0` ofrece `policy.*`, `geofence.*`, `device.lock` y `sos.trigger`; el panel no los envía. | `services/device/commands.ts`, `store/family.ts` | Brecha X-02 de trazabilidad; la UI familiar sigue siendo preview. |

## 3. Mantenibilidad (P2)

| # | Brecha | Evidencia |
|---|---|---|
| 16 | Cobertura de tests mínima (2 archivos). | `src/test/*` |
| 17 | Warnings de lint preexistentes en UI (`react-refresh/only-export-components`). | `components/ui/*` |
| 18 | Bundle grande (`index` ~531 kB, `maps` ~1.1 MB). | build 2026-12-15 |
| 19 | `background-runtime.ts` muy grande y complejo para el valor de producto. | `lib/background-runtime.ts` |
| 20 | Estados globales/singletons WS dificultan pruebas. | `deviceSocket.ts` |
| 21 | Muchas cadenas literales de rutas fuera de `endpoints.ts` en UI (ej. `/openkids`). | `DashboardUserMenu.tsx` |
| 22 | `services/http/errors.ts` no se usa de forma uniforme. | `errors.ts` |
| 23 | No hay CI definida en repo. | ausencia de workflow |

## 4. Mejoras (P3)

| # | Mejora |
|---|---|
| 24 | Añadir tests de rutas/guardas y de `deviceSocket.request`. |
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