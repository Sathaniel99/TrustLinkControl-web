# TrustLinkControl-web — Documentación canónica

> **Última verificación:** 2026-12-28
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
| [flujos/NEGOCIO.md](flujos/NEGOCIO.md) | Flujos de negocio `W-B01`…`W-B32` |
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
| Login y sesión | S-B02, S-S03 | — | W-B03, W-S03, W-S04, W-S06, W-S18 (`ADR-007`) |
| Vinculación | S-B04, S-S04 | A-B02, A-S03 | W-B06 |
| Presencia | S-B05, S-S08 | A-B06, A-S06 | W-S08 |
| Comando remoto | S-B06, S-S06, S-S07 | A-S07 | W-S06, W-S07 |
| Archivos y Range | S-S10 | A-B07, A-B08, A-S08, A-S09 | W-B09, W-S10 |
| Cámara | S-S07 | A-B09, A-B10, A-S11 | W-B10, W-S09 |
| Micrófono | S-S07, S-S20 | A-B11, A-B13, A-B25, A-S20 | W-B12 |
| Pantalla | S-S07 | A-B12 | W-B11 |
| SMS | S-S07 | A-B14 | W-B13 |
| Llamadas/contactos | S-S07 | A-B15 | W-B14 |
| Ubicación | S-S07 | A-B16, A-S12 | W-B15 |
| Notificaciones | S-S09 | A-B17, A-S13 | W-B16 |
| Actividad/auditoría | S-B13 | — | W-B17, W-B26 |
| Revocación | S-B07 | A-B20 | W-B21 |
| Acceso admin auditado | S-B08, S-B09, S-S11 | — | W-B24 |
| Administración | S-B10…S-B15 | — | W-B22…W-B28 |
| APK y reapertura | S-B16 | A-B05, A-S14, A-S17 | W-B30 |
| Comentarios del landing | S-B18 | — | W-B01, W-B32 |
| ICE/TURN | S-S15 | A-S16 | W-S09 |
| Tiempo/Web local | — | — | W-B18 (brecha) |
| Controles parentales reales | — (genérico) | A-B23/A-B24 | W-B31 (brecha) |

Regla: si cambia un contrato compartido, se revisan las tres columnas de la fila
correspondiente y se actualizan los documentos de servidor y APK.

## Cómo mantener esta documentación

1. Leer [AGENTS.md](../AGENTS.md) antes de tocar código.
2. Cualquier cambio de ruta, comando, store o regla actualiza la ficha de flujo
   **y** el documento de ingeniería afectado en el mismo cambio.
3. No se documenta como implementado lo que no se haya verificado en `src/`.
4. Cada flujo cita archivos y símbolos, no solo números de línea.
5. `README.md` y `README_WEB.md` en la raíz son accesos rápidos; `doc/` es la
   fuente canónica. Los documentos históricos apuntan aquí.
