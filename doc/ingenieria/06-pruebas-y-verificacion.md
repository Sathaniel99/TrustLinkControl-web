# Pruebas y verificación del panel web

> **Última verificación:** 2026-12-21 (typecheck/lint/test/build ejecutados localmente; axe y sondas de layout en navegador)

## 1. Scripts reales (`package.json`)

| Script | Comando | Estado verificado |
|---|---|---|
| `dev` | `vite` | No ejecutado en esta sesión (servidor largo). |
| `build` | `tsc && vite build` | ✅ Ejecutado 2026-12-20. |
| `preview` | `vite preview` | No ejecutado. |
| `typecheck` | `tsc --noEmit` | ✅ 2026-12-20. |
| `lint` | `eslint .` | ✅ 2026-12-20 (0 errores, 8 warnings preexistentes `react-refresh/only-export-components` en `components/ui/*`). |
| `format` | `prettier --write .` | No ejecutado (modificaría archivos). |
| `test` | `vitest run` | ✅ 2026-12-20 (3 archivos, 12 tests). |
| `check` | typecheck + lint + test + build | Parcialmente ejecutado por pasos; build validado aparte. |

## 2. Pruebas automatizadas existentes

| Archivo | Qué cubre | Qué no cubre |
|---|---|---|
| `src/test/smoke.test.ts` | `formatBytes`; `fileRangeUrl` con token/path. | UI, red, WS, stores. |
| `src/test/stale-device.test.ts` | `isStaleOffline` (umbrales, fechas inválidas/futuras, cache online). | Polling real, presencia WS. |
| `src/test/setup.ts` | Carga `@testing-library/jest-dom/vitest`. | — |

Cobertura real: **baja** (utilidades y validadores puntuales). No hay pruebas de componentes, rutas, auth, sockets, WebRTC ni servicios HTTP.

## 3. Verificación manual recomendada (cuando haya backend)

1. Login/registro/refresh/logout.
2. Listado de dispositivos, renombrado, revocación.
3. Apertura de `/dashboard/device/:id` con dispositivo online/offline.
4. Comando simple (`status.get`) y manejo de timeout/error.
5. Archivos: listado, miniatura, descarga Range, vídeo grande.
6. Cámara/micrófono/pantalla: inicio, consentimiento, ICE, parada.
7. Admin: usuarios/dispositivos/sesiones/auditoría/config/BD.
8. Acceso admin con `?access_session=`.
9. `/openkids` y enlace `trustlink://open`.

## 4. Evidencia de esta sesión

- `npm.cmd run typecheck` (workdir `TrustLinkControl-web`): OK.
- `npm.cmd run lint`: OK con 8 warnings preexistentes (no errores).
- `npm.cmd run test`: OK, 12 tests passed (3 archivos).
- `npm.cmd run build`: OK (`tsc && vite build`, 11.81 s; warnings de chunk size preexistentes de `index/maps`).
- `pnpm.cmd` falló inicialmente por `ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY` al intentar reinstalar; se usó `npm.cmd` porque `node_modules` ya existía.
- Pasada de UI 2026-12-21: `axe` (vía `agent-browser a11y`) devuelve **0 violaciones** en landing, `/login`, `/dashboard` y `/admin`, en tema claro y oscuro; `src/index.css` expone `--primary-ink` para texto sobre fondos teñidos y un `:focus-visible` global.
- Sin desbordamiento horizontal (`document.documentElement.scrollWidth === innerWidth`) en 320, 375, 560, 640, 768, 800, 1024, 1280 y 1920 px; 640 px se usa como equivalente de zoom 200 % sobre 1280 px (`style.zoom` no respeta media queries y se descartó como prueba).
- `node <skill>/detect.js src --platform web`: 104 hallazgos (135 antes de la pasada), residuales en primitivas `components/ui/*` y reglas de estilo; `record.js --check`: wiring conservado (7 enlaces, 0 campos, 61 handlers, 0 test ids, 7 ids, 0 rutas, 14 archivos).

## 5. Riesgos no cubiertos

- Regresiones en WebRTC (timings reales, TURN, permisos).
- Flujos admin destructivos (DB import/delete).
- Migración de `localStorage` en navegadores con cuotas/privacidad estricta.
- Compatibilidad móvil real de escritorio de ventanas.
- Contrato de comandos con versiones antiguas de APK.