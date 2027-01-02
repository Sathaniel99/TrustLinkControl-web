# TrustLinkControl-web — Documentación canónica

> **Última verificación:** 2027-01-01
> **Fuente de verdad:** el código de `src/` en esta carpeta. Si este documento y el
> código discrepan, el código gana y hay que corregir el documento en el mismo cambio.

Panel web de TrustLink Control: landing, cuentas de tutor, panel familiar,
escritorio de control remoto del dispositivo y panel de administración. Es el
consumidor de la API y del canal `/ws/signal` del servidor; no ejecuta comandos
por sí mismo: los envía a la APK a través del servidor.

## Índice

| Documento | Contenido |
|---|---|
| [00-vision-general.md](00-vision-general.md) | Qué es, stack, límites y relación con las otras apps |
| [negocio/01-descripcion.md](negocio/01-descripcion.md) | Problema, propuesta de valor, actores y alcance |
| [negocio/02-reglas.md](negocio/02-reglas.md) | Reglas verificables de negocio, permisos y estados |
| [negocio/03-glosario.md](negocio/03-glosario.md) | Términos con la semántica real del código |
| [flujos/NEGOCIO.md](flujos/NEGOCIO.md) | Flujos de negocio `W-B01`…`W-B31` |
| [flujos/SISTEMA.md](flujos/SISTEMA.md) | Flujos técnicos `W-S01`…`W-S18` |
| [ingenieria/01-arquitectura.md](ingenieria/01-arquitectura.md) | Módulos, capas, arranque y enrutado |
| [ingenieria/02-datos-y-estado.md](ingenieria/02-datos-y-estado.md) | Stores, `localStorage`, claves y migración |
| [ingenieria/03-api-y-protocolo.md](ingenieria/03-api-y-protocolo.md) | REST, `/ws/signal`, comandos y eventos consumidos |
| [ingenieria/04-seguridad-y-permisos.md](ingenieria/04-seguridad-y-permisos.md) | JWT, guardas, acceso admin y secretos |
| [ingenieria/05-configuracion-y-despliegue.md](ingenieria/05-configuracion-y-despliegue.md) | `VITE_*`, proxy, build y hosting |
| [ingenieria/06-pruebas-y-verificacion.md](ingenieria/06-pruebas-y-verificacion.md) | Scripts, tests y evidencia |
| [ingenieria/07-observabilidad-y-errores.md](ingenieria/07-observabilidad-y-errores.md) | Toasts, consola, timeouts, reintentos y diagnóstico |
| [ingenieria/08-convenciones.md](ingenieria/08-convenciones.md) | Estructura, nombres, imports y reglas de cambio |
| [ingenieria/09-deuda-tecnica.md](ingenieria/09-deuda-tecnica.md) | Brechas, docs obsoletas y funciones locales |
| [decisiones/](decisiones/) | ADR-001…ADR-007 |

Apps hermanas:

- [Servidor](../../TrustLinkControl-server/doc/README.md)
- [APK](../../TrustLinkControl-APK/doc/README.md)
- [Visión de ecosistema](../../DOCUMENTACION/00_indice.md)

## Leyenda de estados

| Estado | Significado |
|---|---|
| **Implementado** | Hay código ejecutable y el flujo puede completarse. |
| **Parcial** | Hay una parte real; falta una pieza para cerrar el ciclo. |
| **Local** | Vive solo en el navegador, sin efecto en servidor o dispositivo. |
| **Planificado** | Existe en UI o campos, pero no tiene lógica funcional. |
| **No soportado** | No existe y no está previsto. |
| **Brecha** | El negocio o un documento previo espera algo distinto de lo que hace el código. |

## Trazabilidad extremo a extremo

| Flujo | Server | APK | Web |
|---|---|---|---|
| Registro y Parent ID | S-B01 | — | W-B02 |
| Login y sesión | S-B02, S-S03 | — | W-B03, W-S03, W-S04, W-S18 |
| Perfil y cambio de contraseña | S-B03 | — | W-B19 |
| Vinculación | S-B04, S-S04 | A-B02, A-S03 | W-B06 |
| Presencia | S-B05, S-S08 | A-B06, A-S06 | W-S08 |
| Batería | S-B05, S-S08 | A-B19 | W-B08 |
| Comando remoto | S-S06, S-S07 | A-S07 | W-S06, W-S07 |
| Sesión remota (REST) | S-B06, S-B12 | A-S03 | W-B20, W-B25 |
| Archivos y Range | S-S07, S-S10 | A-B07, A-B08, A-S08, A-S09 | W-B09, W-S10 |
| Cámara | S-S07, S-S09 | A-B09, A-B10, A-S11 | W-B10, W-S09 |
| Micrófono (stream, puntual y programado) | S-S07, S-S20 | A-B11, A-B13, A-B25 | W-B12 |
| Pantalla (consentida desde APK `3.2.0`) | S-S07 | A-B12, A-S19 | W-B11 |
| SMS | S-S07 | A-B14 | W-B13 |
| Llamadas/contactos | S-S07 | A-B15 | W-B14 |
| Ubicación | S-S07 | A-B16, A-S12 | W-B15 |
| Notificaciones | S-S07, S-S09 | A-B17, A-S13 | W-B16 |
| Almacenamiento (storage.stats) | S-S06, S-S07 | A-B18, A-S22 | W-B04, W-S06, W-S07 |
| Actividad del dispositivo | S-B13 | — | W-B17 |
| Auditoría admin | S-B13 | — | W-B26 |
| Revocación | S-B07, S-B11 | A-B20 | W-B21 |
| Acceso admin auditado | S-B08, S-B09, S-S11 | A-B06 | W-B24 |
| Administración (usuarios, dispositivos, sesiones, auditoría, config, BD, operación) | S-B10…S-B15, S-B17 | — | W-B22, W-B23, W-B24, W-B25, W-B26, W-B27, W-B28 |
| APK y reapertura | S-B16 | A-B05, A-B21, A-S14 | W-B30 |
| Comentarios del landing | S-B18 | — | W-B01 |
| ICE/TURN | S-S15 | A-S03, A-S16 | W-S09 |
| Tiempo/Web local | — | — | W-B18 (local) |
| Controles parentales / políticas (brecha) | S-S21, S-B19 | A-B23, A-B24 | W-B31 (brecha) |

Regla: si cambia un contrato compartido, se revisan las tres columnas de la fila
correspondiente y se actualizan los documentos de servidor y APK.

Notas de la tabla (verificadas el 2027-01-01 contra `src/` y las fichas de `doc/flujos/`):

- **Almacenamiento (`storage.stats`):** la fila es común e idéntica en los tres `doc/README.md`. En web la tarjeta `OverviewStoragePanel` (`OverviewSection.tsx`) vive dentro del panel principal `W-B04` (`OverviewSection` → `Dashboard.tsx`, **no** en `W-B08`, que es `OverviewPanel.tsx` de batería/estado), y usa el WS `/ws/signal` (`W-S06`) y el cliente de comandos con `request_id` (`W-S07`). El consumo está encapsulado en `useStorageAnalytics` (`src/hooks/useStorageAnalytics.ts`) a través de `deviceCommands.storageStats` (`src/services/device/commands.ts`) y `DEVICE_COMMANDS.storageStats` (`src/lib/endpoints.ts`), con tipos en `src/types/device/storage.ts`. Contrato exacto en `ingenieria/03-api-y-protocolo.md` §4.9: `force_refresh` directo en `payload`; en el cable el estado de `StatFs` viaja como `available` (no `stat_available`, que solo existe en el snapshot en disco de la APK); `breakdown` con 6 claves (`other` sin `count`); cuerpos de error `available:false` sin `breakdown` ni `total`. No existe evento `storage.updated`: la web sondea mientras `refreshing === true`. Con APK ≤ `10`/`3.3.0` la respuesta legacy no trae `breakdown` (`*_bytes`, `other_bytes:-1` si `!media_available`, posibles falsos `0 B` sin permiso) y la UI muestra aviso de actualización y de fiabilidad; deuda documentada en `ingenieria/09-deuda-tecnica.md` (`ST-01`, `ST-07`).
- **Comentarios del landing:** `W-B32` **no existe** en web (se citaba por error en esta tabla); el envío público desde la landing/contacto es `W-B01` y la pantalla admin `AdminComments.tsx` (`/admin/comments`) aún no tiene ficha `W-B` propia en `doc/flujos/NEGOCIO.md` (brecha editorial, no se inventa identificador).
- **Sesión remota (REST):** `W-B20` es «Sesión remota desde el panel» y `W-B25` la vista admin de sesiones; el servidor separa inicio/fin/historial (`S-B06`) y la vista/cierre admin (`S-B12`).
- **Controles parentales / políticas:** `W-B31` documenta la **brecha** de que la UI local no aplica control real; los comandos `policy.*`, `geofence.*`, `device.lock` y `sos.trigger` llegan por el WS genérico (`S-S21`, `S-B19`; brecha X-01/X-02).

## Cómo mantener esta documentación

1. Leer [AGENTS.md](../AGENTS.md) antes de tocar código.
2. Cualquier cambio de ruta, comando, store o regla actualiza la ficha de flujo
   **y** el documento de ingeniería afectado en el mismo cambio.
3. No se documenta como implementado lo que no se haya verificado en `src/`.
4. Cada flujo cita archivos y símbolos, no solo números de línea.
5. `README.md` y `README_WEB.md` en la raíz son accesos rápidos; `doc/` es la
   fuente canónica. Los documentos históricos apuntan aquí.
