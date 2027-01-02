# Glosario del panel web

> **Última verificación:** 2027-01-01

Los términos describen lo que el código hace, no lo que sería deseable.

| Término | Semántica real |
|---|---|
| **Parent ID** | Identificador de la cuenta maestra (`user.parent_id`). Se muestra en Perfil y se pega en la APK para vincular. |
| **Tutor / cuenta maestra** | Usuario dueño de los dispositivos; `role` por defecto `usuario`. |
| **Administrador** | Usuario con `role === 'admin'`; abre `/admin` y puede pedir acceso auditado a dispositivos de menores. |
| **Dispositivo** | Fila devuelta por `/api/devices`. El ID público es `devices.id` (UUID). |
| **`device_id`** | Identificador interno de la APK (`AND-…`). Aparece en listados admin y en mensajes WS, pero no es el ID de la URL. |
| **`is_minor`** | Marca del dispositivo que habilita el acceso administrativo auditado. La alterna el dueño desde la ficha. |
| **Sesión remota** | Registro en `/api/remote/session/start`. Se reutiliza tras recargar leyendo `trustlink-session-<deviceId>`. |
| **`access_session_id`** | ID de la sesión de acceso admin. Viaja por query (`?access_session=`) y se añade a peticiones HTTP, WS y URLs de archivos. |
| **`request_id`** | Correlación de una orden enviada por `/ws/signal`. El servidor y la APK lo conservan en `response`, `webrtc`, `file-chunk` o `error`. |
| **`command`** | Mensaje WS enviado a la APK con `payload: { command, ...params }`. Ejemplos: `sms.list`, `stream.start`, `location.get`. |
| **`event`** | Mensaje WS emitido por la APK (`stream.started`, `notification`, etc.). Alimenta actividad y detección de solicitudes web. |
| **`webrtc`** | Mensaje WS de señalización con `payload.command = 'answer' | 'candidate'`. |
| **ICE / TURN** | Servidores obtenidos de `GET /api/webrtc/ice`. El panel usa la política por defecto (host/srflx/relay); no fuerza `relay`. |
| **Watchdog** | Comprobación cada 2 s de fotogramas decodificados. Sin frames en 12 s reintenta una vez; corte >10 s tras frames también reintenta. |
| **Respaldo JPEG** | Fotogramas `camera.photo` periódicos usados cuando WebRTC no entrega vídeo. |
| **Presencia** | `online` de la BD + `online_ws` del detalle + estado de conexión del WS. |
| **Dispositivo obsoleto** | `isStaleOffline`: más de 2 min sin `lastSeenAt` fresco; bloquea comandos. |
| **`canSend`** | `online && connected`; condición para habilitar órdenes en la ficha y en `useStorageAnalytics`. |
| **`storage.stats`** | Comando WS que pide el resumen de almacenamiento a la APK (`StatFs` + `MediaStore`). APK `11`/`3.4.0` responde esquema v2 con `breakdown` de 6 categorías, `coverage`, `from_cache`/`stale`/`refreshing`/`computed_at`; la web tolera el esquema legacy sin `breakdown`. `force_refresh` viaja directo en `payload`. |
| **`available:false` / `coverage:'partial'`** | Estados de degradación de `storage.stats`: `available:false` invalida el total (nunca se pinta como `0 B`); `coverage:'partial'` indica que faltan permisos de archivos y documentos/APKs/otros solo reflejan lo indexado por MediaStore (la UI avisa siempre). |
| **SAF** | Storage Access Framework. La APK lista documentos compartidos con `file.*`; el interno usa `internal.*`. |
| **Range** | Descarga HTTP parcial de archivos grandes por `/api/devices/:id/files/range`, con `?token=`. |
| **Store familiar** | `useFamilyStore`: ajustes, actividad, solicitudes y sesiones en memoria, persistidos en `trustlink-family-v1`. |
| **Actividad** | Unión de eventos del servidor y entradas añadidas por el panel, ordenadas por fecha. |
| **Vista previa** | UI que existe pero no persiste en servidor (miembros, compra Pro y reglas del resumen). El formulario de contacto ya persiste en `landing_comments` (`W-B01`/`S-B18`). |
| **Preset de calidad** | `low`/`medium`/`high`/`ultra` → 320×240@10, 640×480@15, 1280×720@24, 1920×1080@30. |
| **Ventana exclusiva** | Cámara, transmisión y micrófono: solo una puede estar abierta en el escritorio. |
| **`trustlink-*`** | Prefijo de las claves de `localStorage`; la migración copia las antiguas `airdroid-*`. |
| **`admin_audit`** | Tabla del servidor donde se registran las acciones del panel de administración; se consulta en `/admin/audit`. |
