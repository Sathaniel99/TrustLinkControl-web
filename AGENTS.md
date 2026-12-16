# AGENTS.md — TrustLinkControl-web

## 0. Regla de oro

Antes de leer código, interpretar o modificar nada: lee `doc/README.md`, `doc/00-vision-general.md` y la ficha del flujo afectado en `doc/flujos/`.

El **código es la verdad**. Si el código y `doc/` discrepan, corrige ambos en el mismo cambio. Un flujo sin documentar o desactualizado es un defecto, no una tarea pendiente.

## 1. Lectura obligatoria

Siempre:

1. `doc/README.md` — índice, estados y trazabilidad.
2. `doc/00-vision-general.md` — alcance y límites.
3. `doc/ingenieria/01-arquitectura.md` — módulos y arranque.

Según la tarea:

| Si vas a tocar… | Lee además |
|---|---|
| Auth, sesión, tokens, guards | `doc/negocio/02-reglas.md`, `doc/ingenieria/04-seguridad-y-permisos.md`, `doc/flujos/NEGOCIO.md` (W-B03/W-B04), `doc/flujos/SISTEMA.md` (W-S03/W-S04) |
| Rutas o navegación | `src/app/AppRoutes.tsx`, `src/app/route-paths.ts`, `doc/flujos/SISTEMA.md` (W-S02) |
| API REST o endpoints | `src/lib/endpoints.ts`, `doc/ingenieria/03-api-y-protocolo.md` |
| WebSocket, comandos o presencia | `src/services/realtime/deviceSocket.ts`, `src/services/device/commands.ts`, `doc/flujos/SISTEMA.md` (W-S06/W-S07/W-S08) |
| WebRTC, cámara, pantalla, micrófono | `src/hooks/useRemoteStream.ts`, `doc/flujos/NEGOCIO.md` (W-B10..W-B12), `doc/decisiones/ADR-003-webrtc-ice-servidor-y-respaldo-jpeg.md` |
| Archivos/Range/miniaturas | `doc/flujos/NEGOCIO.md` (W-B09), `doc/flujos/SISTEMA.md` (W-S10/W-S11), `doc/ingenieria/03-api-y-protocolo.md` |
| Stores, localStorage, migración | `doc/ingenieria/02-datos-y-estado.md`, `src/lib/storage-migration.ts` |
| Estado familiar / reglas parentales | `doc/negocio/02-reglas.md`, `doc/decisiones/ADR-002-estado-familiar-local-vs-servidor.md` (es local/preview) |
| Admin | `src/services/admin/adminService.ts`, `doc/flujos/NEGOCIO.md` (W-B22..W-B29), `doc/flujos/SISTEMA.md` (W-S12) |
| Configuración, build, env | `doc/ingenieria/05-configuracion-y-despliegue.md`, `.env.example`, `vite.config.ts` |
| Tests | `doc/ingenieria/06-pruebas-y-verificacion.md` |
| Errores, timeouts, reconexión | `doc/ingenieria/07-observabilidad-y-errores.md` |
| Deuda o limitación | `doc/ingenieria/09-deuda-tecnica.md` |

Contratos cruzados: revisa la trazabilidad de `doc/README.md` y consulta `../TrustLinkControl-server/doc/` y `../TrustLinkControl-APK/doc/` cuando el cambio afecte a API, WS, comandos o eventos.

## 2. Actualización obligatoria de la documentación

| Si cambias… | Actualiza obligatoriamente |
|---|---|
| Un flujo de negocio | `doc/flujos/NEGOCIO.md` + `doc/negocio/02-reglas.md` si aplica |
| Una ruta, guarda o navegación | `doc/flujos/SISTEMA.md` (W-S02) + `doc/ingenieria/01-arquitectura.md` |
| Un endpoint REST consumido | `src/lib/endpoints.ts` + `doc/ingenieria/03-api-y-protocolo.md` + flujo afectado |
| Un mensaje WS/comando/evento | `src/lib/endpoints.ts`/`services/device/commands.ts` + `doc/ingenieria/03-api-y-protocolo.md` + `doc/flujos/SISTEMA.md` |
| Un store, clave de `localStorage` o migración | `doc/ingenieria/02-datos-y-estado.md` + flujo afectado |
| Un permiso, rol o manejo de tokens | `doc/ingenieria/04-seguridad-y-permisos.md` + `doc/negocio/02-reglas.md` |
| Una variable, proxy, build o despliegue | `doc/ingenieria/05-configuracion-y-despliegue.md` |
| Un test o script | `doc/ingenieria/06-pruebas-y-verificacion.md` |
| Un log, timeout, error o reintento | `doc/ingenieria/07-observabilidad-y-errores.md` + flujo afectado |
| Una decisión de arquitectura | Nuevo `doc/decisiones/ADR-*.md` |
| Una brecha o limitación | `doc/ingenieria/09-deuda-tecnica.md` |
| Un contrato que usa server o APK | Los tres `doc/` o una brecha explícita |

Reglas:

- Mismo cambio, misma sesión.
- Actualiza `Última verificación` del documento tocado.
- No dejes docs obsoletas; corrige o elimina lo que ya no exista.
- Cita archivo y símbolo, no solo línea.

## 3. Comandos verificados

Windows/PowerShell. En este entorno `pnpm.cmd` puede fallar con `ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY` si intenta reinstalar; si `node_modules` ya existe, usar `npm.cmd`.

```powershell
npm.cmd run typecheck      # ✅ 2026-12-15
npm.cmd run lint           # ✅ 2026-12-15 (0 errores, 8 warnings preexistentes react-refresh/only-export-components)
npm.cmd run test           # ✅ 2026-12-15 (2 archivos, 7 tests)
npm.cmd run build          # ✅ 2026-12-15
npm.cmd run dev            # servidor Vite (manual)
npm.cmd run preview        # preview build (manual)
```

## 4. Reglas de código y arquitectura

- El panel **no ejecuta** control del dispositivo: llama a la API y envía comandos por `/ws/signal`.
- No hardcodear rutas/comandos literales; usar `src/lib/endpoints.ts` y wrappers en `src/services/device/commands.ts`.
- No asumir que la familia/tiempo/web/rutinas son control real: `src/store/family.ts` es **local/preview** salvo lo explícitamente conectado al servidor.
- El ID público de dispositivo es el UUID `devices.id`; no confundir con `device_id` hardware (`AND-…`).
- Mantén la correlación por `request_id` en WS; no mezcles respuestas.
- `useRemoteStream` no fuerza relay por defecto (usa ICE del servidor y watchdog/reintento). No cambies la política sin ADR y prueba real.
- Los stores persistidos usan claves `trustlink-*`; toda clave nueva debe documentarse.
- No metas lógica de negocio sensible en componentes UI; usa servicios/hooks/stores.
- Reutiliza `useDeviceCommand`/servicios antes de crear otro cliente HTTP/WS.
- Cambios de auth deben preservar el refresh compartido y la limpieza de sesión en 401 irrecuperable.

## 5. Seguridad y secretos

- Nunca commitees `.env`, tokens, dumps, capturas con datos reales ni PII.
- No pongas secretos en `VITE_*`: van al bundle.
- No registres tokens, refresh tokens, mensajes, SMS, ubicación, archivos ni datos personales en consola.
- Recuerda que el token viaja en `Authorization` y también en query (`files/range`, WS); no amplíes esa superficie.
- No confíes en guards del cliente para seguridad: el servidor es la autoridad.
- Revisa cambios antes de cerrar: sin secretos ni rutas personales.

## 6. Definition of Done

- [ ] `npm.cmd run typecheck` en verde.
- [ ] `npm.cmd run lint` sin errores nuevos.
- [ ] `npm.cmd run test` en verde.
- [ ] `npm.cmd run build` en verde (o limitación registrada).
- [ ] Contrato actualizado en `doc/ingenieria/03-api-y-protocolo.md` si cambió.
- [ ] Flujo actualizado en `doc/flujos/` y estado correcto.
- [ ] Claves de estado/`localStorage` documentadas si cambiaron.
- [ ] Trazabilidad revisada si el cambio es cruzado con server/APK.
- [ ] Deuda técnica actualizada si se añadió una limitación.
- [ ] Sin secretos ni datos personales en el cambio.
- [ ] `Última verificación` actualizada.

## 7. Qué NO hacer

- No documentes como implementado algo no verificado en `src/` o ejecución.
- No inventes endpoints, comandos ni campos.
- No presentes la familia local como control real aplicado al teléfono.
- No fuerces `iceTransportPolicy: 'relay'` sin evidencia/ADR.
- No uses rutas viejas (`src/lib/ws.ts`, `src/lib/device-commands.ts`); usa `services/realtime/deviceSocket.ts` y `services/device/commands.ts`.
- No borres compatibilidad de migración `airdroid-*` sin plan.
- No ignores discrepancias con server/APK: registra la brecha y actualiza trazabilidad.