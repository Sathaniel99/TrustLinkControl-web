# API y protocolo consumidos por el panel web

> **Última verificación:** 2027-01-01
> La fuente canónica de rutas y nombres es `src/lib/endpoints.ts`. El panel no
> define el contrato: lo consume del servidor.

## 1. Base HTTP

- Cliente: `src/services/http/client.ts` (`axios.create`, `baseURL = env.apiBase`, timeout 30 s).
- La APK `10`/`3.3.0` acepta `policy.sync`, `policy.status`, `policy.clear`,
  `device.lock`, `geofence.sync`, `geofence.status` y `sos.trigger` por WS; el panel
  aún no los incluye en su catálogo (brecha X-02).
- Auth: `Authorization: Bearer <access_token>` en cada request excepto las rutas de `PUBLIC_ENDPOINTS` en `src/services/http/client.ts` (`login`, `register`, `refresh`, `logout` y `POST /api/landing/comments`); estas tampoco disparan refresh, aviso de indisponibilidad ni `terminateSession` ante `401`/`403` o `502/503/504`.
- Renovación proactiva si `isTokenExpiringSoon()` o `!isAuthed()` con `refreshToken` (margen `SESSION_REFRESH_SKEW_MS` = 5 min, programación desde `expiresAt - skew` + foco/visibilidad/`pageshow`); `401`: refresh único compartido (`refreshing`, single-flight) con timeout 10 s y hasta 3 intentos ante fallos transitorios sin borrar tokens. Solo un refresh rechazado de forma definitiva (`401` revocado/expirado) llama a `terminateSession()` y `goToLogin()` (`/login` respetando `BASE_URL`).
- `403` con `{ error: 'Cuenta bloqueada' }` cierra la sesión (`terminateSession({ reason: 'blocked', revoke: false })`). Errores sin respuesta, timeout o `502/503/504`: `markSessionDegraded()` notifica y conserva la sesión, con sonda automática cada 20 s (`ADR-007`).
- Acción manual «Renovar sesión»: `sessionKeepAlive()` reutiliza `POST /api/auth/refresh` y `GET /api/auth/me` sin endpoints nuevos.
- Errores: `services/http/errors.ts` extrae `message|error|detail`.

## 2. REST consumido

### Landing (público)
| Método | Ruta | Uso en web | Código |
|---|---|---|---|
| POST | `/api/landing/comments` | Guarda `name`, `email`, `message` del formulario `#contacto`; `201 { message, id, created_at }`, `400 { error, details }`, `429` (5/10 min por IP). | `Contact.tsx` (`onSubmit`), `API_ENDPOINTS.landing.comments` |

### Admin landing comments
| Método | Ruta | Uso en web | Código |
|---|---|---|---|
| GET | `/api/admin/landing/comments?status&limit&offset` | Lista por pestaña (`nuevo`/`visto`/`archivado`) con `counts`. | `AdminComments.tsx`, `API_ENDPOINTS.admin.landingComments` |
| PATCH | `/api/admin/landing/comments/:id` | Cambia estado (no visto/visto/archivado). | `AdminComments.tsx` |
| DELETE | `/api/admin/landing/comments/:id` | Elimina comentario (confirmado). | `AdminComments.tsx` |

### Auth
| Método | Ruta | Uso en web | Código |
|---|---|---|---|
| POST | `/api/auth/login` | Login. | `services/auth/authService.ts` |
| POST | `/api/auth/register` | Registro con `display_name`. | `authService.register` |
| POST | `/api/auth/refresh` | Refresh automático/manual; devuelve `access_token` y `expires_in`. | `client.ts`, `authService.refresh` |
| GET | `/api/auth/me` | Refresco de perfil/rol/plan sin recargar la página. | `useSessionSync.ts`, `authService.me` |
| POST | `/api/auth/logout` | Revocación best-effort del refresh token (`sid`) al cerrar sesión. | `services/auth/session.ts` |
| POST | `/api/auth/password` | Cambio de contraseña. | `Profile.tsx`, `authService.changePassword` |
| PATCH | `/api/auth/profile` | Cambiar nombre visible. | `Profile.tsx`, `authService.updateProfile` |

### Dispositivos / remoto
| Método | Ruta | Uso en web | Código |
|---|---|---|---|
| GET | `/api/devices` | Lista. | `devicesService.fetchDevices` |
| GET | `/api/devices/:id?access_session_id=` | Detalle/presencia. | `fetchDevice`, `useDevicePresence` |
| PATCH | `/api/devices/:id` | Renombrar. | `renameDevice` |
| POST | `/api/devices/:id/revoke` | Revocar. | `devices.tsx` |
| GET | `/api/devices/:id/events?limit=&access_session_id=` | Eventos. | `useDeviceEvents` |
| GET | `/api/devices/:id/files/range?...&token=&access_session_id=` | Reproducción/descarga por rangos. | `fileRangeUrl`, `FileBrowser` |
| POST | `/api/remote/session/start` | Inicia sesión remota (`device_id`, `client_type:'web'`, `access_session_id?`). | `remoteService.startRemoteSession` |
| POST | `/api/remote/session/:id/end` | Finaliza sesión. | `remoteService.endRemoteSession` |
| GET | `/api/remote/sessions?limit=20` | Historial. | `remoteService.fetchRemoteSessions` |
| GET | `/api/webrtc/ice` | Servidores ICE. | `webrtcService.fetchIceServers` |

### Admin (solo `role=admin`)
| Método | Ruta | Uso |
|---|---|---|
| GET | `/api/admin/overview` | Resumen global. |
| GET | `/api/admin/users?limit&offset&search` | Usuarios. |
| POST | `/api/admin/users` | Alta (`admin.createUser`): email, password, display_name?, role, is_pro → `201 { user, parent_id }`; `parent_id` lo genera el servidor. |
| PATCH | `/api/admin/users/:id` | Rol/plan/activo. |
| GET | `/api/admin/devices?limit&offset&search&status` | Dispositivos. |
| POST | `/api/admin/devices/:id/revoke` | Revocar. |
| DELETE | `/api/admin/devices/:id` | Borrar. |
| POST | `/api/admin/devices/:id/access` | Iniciar acceso auditado. |
| PATCH | `/api/admin/devices/:id/access-enabled` | Marcar/desmarcar menor. |
| POST | `/api/admin/devices/:id/access/:sessionId/end` | Cerrar acceso. |
| GET | `/api/admin/devices/:id/access` | Sesiones de acceso. |
| GET | `/api/admin/access?active=true` | Accesos activos. |
| GET | `/api/admin/sessions?limit&offset&status` | Sesiones remotas. |
| POST | `/api/admin/sessions/:id/end` | Cerrar sesión. |
| GET | `/api/admin/audit?limit=100` | Auditoría. |
> Nota: en PostgreSQL `is_pro`/`is_active` llegan como `0|1` y `admin_audit.id` (BIGSERIAL) como cadena; el panel valida ambos tipos y normaliza los flags a booleanos.
| GET | `/api/admin/config` | Config visible. |
| GET | `/api/admin/db/tables` | Tablas BD. |
| GET | `/api/admin/db/table/:name?...` | Filas con `_rowid` = PK `id` (cadena). |
| POST/PATCH/DELETE | `/api/admin/db/table/:name(/:rowid)` | CRUD; columnas protegidas en `devices` y `device_access_sessions` bloqueadas. |
| POST | `/api/admin/db/query` | SQL (`confirm` para mutaciones). |
| GET | `/api/admin/db/backup` | Volcado lógico `.sql` (120 s). |
| POST | `/api/admin/db/import` | Importa volcado `{ sql, confirm, filename }`; crea snapshot previo (120 s, 128 MB). |
| GET | `/api/admin/db/snapshots` | Lista snapshots previos. |
| GET | `/api/admin/db/snapshots/:id` | Descarga snapshot `.sql`. |

### Público/auxiliar
| Ruta | Uso |
|---|---|
| `/api/download/apk` | URL de descarga (`apkDownloadUrl`, usada en admin config). |
| `/api/download/apk-admin` | Descarga de APK desde el panel de administración (`API_ENDPOINTS.download.apkAdmin`). |
| `/openkids` | Enlace externo abierto desde el menú de usuario en Android/no Android (`API_ENDPOINTS.publicLinks.openKids`). |
| `trustlink://open` | Esquema de reapertura de la APK desde el menú de usuario (`API_ENDPOINTS.publicLinks.openApkScheme`). |

## 3. WebSocket `/ws/signal`

- URL: `env.wsBase + /ws/signal?token=<access_token>`.
- Conexión: `deviceSocket.connect()`; no duplica `OPEN/CONNECTING`; reconexión con backoff 2 s → 30 s (`RECONNECT_DELAY_MS`, `RECONNECT_MAX_DELAY_MS`).
- Suscripción: `{type:"subscribe", device_id, access_session_id?}` / `{type:"unsubscribe", device_id}`. Ref-count por dispositivo.
- Al abrir/reconectar reenvía suscripciones activas.

### Cliente → servidor
```json
{ "type":"command", "device_id":"<uuid>", "request_id":"status-...", "payload": { "command":"status.get" } }
```
`request_id` lo genera el cliente (`${command}-${Date.now()}-${random}`) o lo recibe (stream).

### Servidor → cliente (consumidos)
| Tipo | Uso |
|---|---|
| `response` | Resuelve comandos correlacionados. |
| `file-chunk` | Respuesta de archivo/Base64 correlacionada. |
| `webrtc` / `webrtc-answer` / `webrtc-ice` | Señalización WebRTC. |
| `error` | Error correlacionado (el servidor no reenvía errores de dispositivo al panel; el cliente lo contempla). |
| `event` | Refresca eventos; stream usa `stream.started/stopped/consent_required/failed`. |
| `presence` | Refresca detalle/presencia. |

## 4. Comandos de dispositivo (`DEVICE_COMMANDS`)

| Nombre | Params clave | Respuesta/uso |
|---|---|---|
| `status.get` | — | Estado/batería. |
| `internal.list` | `path` | Lista interna. |
| `internal.read` | `path`, `max_bytes?` | Archivo Base64. |
| `file.list` | — | Lista SAF. |
| `file.read` | `uri`, `max_bytes?` | Archivo Base64. |
| `internal.thumbnail` / `file.thumbnail` | `path|uri`, `max`, `quality` | Miniatura Base64. |
| `sms.list` | — | SMS. |
| `sms.send` | `phone`, `body` | Envío SMS. |
| `contacts.list` | — | Contactos. |
| `calls.list` | — | Llamadas. |
| `camera.photo` | `facing?` | Foto JPEG Base64. |
| `camera.stop` | — | Detiene cámara (send). |
| `audio.record` | `seconds` | Clip de audio. |
| `audio.schedule.set` | `date` (YYYY-MM-DD), `start_hhmm`, `end_hhmm`, `bitrate_kbps?`, `audio_source?` | `{ ok, schedule, start_at, end_at }` one-shot offline (1 min-12 h). |
| `audio.schedule.status` | — | `{ ok, active, schedule }`. |
| `audio.schedule.clear` | — | `{ ok, schedule }`; cancela. |
| `audio.recordings.list` | — | `{ ok, root, recordings[] }` (`record-*.m4a`). |
| `audio.recordings.read` | `name`, `offset`, `length` | `file-chunk` Base64 (vía `files/range?source=recordings`, max. 4 MiB por chunk). |
| `audio.recordings.delete` | `name` | `{ ok, deleted }`. |
| `audio.stop` | — | Detiene audio (send). |
| `location.status/get` | `timeout_ms?` en get | Estado/ubicación. |
| `location.enable` | — | Solicita activación. |
| `storage.stats` | `force_refresh?` (booleano directo en `payload`) | Estadísticas de almacenamiento; ver §4.9. |
| `stream.status` | — | Estado stream. |
| `stream.start` | `sdp`, `source`, `facing`, `quality`, `width/height/fps` | Inicia WebRTC (send con requestId). |
| `stream.candidate` | `candidate`, `sdpMid`, `sdpMLineIndex` | ICE candidato. |
| `stream.stop` | — | Detiene stream. |
| `subscribe` / `unsubscribe` | `device_id` | Control interno WS. |

Notas:
- `camera.stop`, `audio.stop`, `stream.*candidate/stop/startSend` usan `send()` (sin esperar respuesta normal).
- `storage.stats` está en `DEVICE_COMMANDS` y tiene wrapper `deviceCommands.storageStats(deviceId, { forceRefresh?, timeoutMs?, signal? })`; `useStorageAnalytics` lo usa en `OverviewSection` (§4.9).
- `useDeviceFacts` sigue enviando por `useDeviceCommand` los nombres literales `storage.stats`, `usage.stats`, `usage.settings`, `internal.list` (no todos están en `DEVICE_COMMANDS`), con timeouts 15 s/20 s/15 s; `Storage.tsx` y `Time.tsx` consumen su resultado legacy.

### 4.9 `storage.stats` (APK `11`/`3.4.0` y legacy)

Contrato canónico completo: `TrustLinkControl-server/doc/ingenieria/03-api-y-protocolo.md` §4.9; implementación APK: `TrustLinkControl-APK/doc/ingenieria/03-api-y-protocolo.md` §3 y flujo `A-S22`. En web lo consumen `StorageStatsResponse` y `hasStorageBreakdown` (`src/types/device/storage.ts`), `deviceCommands.storageStats` (`src/services/device/commands.ts`), `DEVICE_COMMANDS.storageStats` (`src/lib/endpoints.ts`) y `useStorageAnalytics` (`src/hooks/useStorageAnalytics.ts`); lo pinta `OverviewStoragePanel` (`src/pages/dashboard/pages/OverviewSection.tsx`).

**Petición:** `{ type:'command', device_id:'<uuid>', request_id:'storage.stats-…', payload:{ command:'storage.stats', force_refresh?: boolean } }`. `force_refresh` va **directo en `payload`** (la APK legacy lo ignora). El servidor reenvía el payload opaco y aplica `canAccessDevice(..., 'control')`.

**Respuesta v2 en el cable (`response`):** `type:'response'`, `request_id`, `payload` con `command:'storage.stats'`, `schema_version:1` y:

- `available` (boolean): estado de `StatFs`; en el cable se llama `available` (no `stat_available`, que solo existe en el snapshot en disco de la APK).
- `total`, `free`, `used` (bytes), `percent` (entero `roundToInt` sobre `total`; `0` si `!statAvailable || total <= 0`).
- `media_available` (legacy: imágenes && vídeos && audio disponibles); `images_bytes`/`images_count`, `videos_bytes`/`videos_count`, `audio_bytes`/`audio_count` (visibles; `0` si la categoría no está disponible); `other_bytes` (legacy `(used - imágenes - vídeos - audio).coerceAtLeast(0)` si `media_available`, `-1` si no).
- `*_available` v2: `images_available`/`videos_available`/`audio_available` = `query_available && permiso`; `documents_available`/`apks_available`/`other_files_available` = `query_available`; `query_available` = consulta MediaStore correcta.
- `documents_bytes`/`documents_count`, `apks_bytes`/`apks_count`, `other_files_bytes`/`other_files_count` (`0` si no disponible), `system_apps_bytes` (`(used - rawFilesTotalBytes).coerceAtLeast(0)` si `query_available && available`), `files_total_bytes`, `files_total_count`.
- `partial_media_access` (`!manage_all && visualUserSelected && !(permImages && permVideo)`), `permissions:{ manage_all, images, video, audio }` (`video` singular), `coverage:'full'|'partial'` (`full` solo si `manage_all`).
- `breakdown`: 6 claves `images`, `videos`, `audio`, `documents`, `apks` con `{ bytes, count, percent, available }` (`percent` con 1 decimal sobre `used`; `0.0` si `!available || !statAvailable || used <= 0`) y `other` con `{ bytes, percent, available, files_bytes, files_count, system_bytes }` **sin `count`**; `other.bytes = files_bytes_de_otros + system_apps_bytes` si `other_files_available`, si no `0`.
- Caché: `from_cache`, `stale`, `refreshing` (boolean), `computed_at` (epoch ms; `0` desconocido), `interval_ms:1800000` (30 min), `warning:'MediaStore no disponible o consulta fallida'` **solo** si `!query_available`.

**Respuestas degradadas:**
- `scanSharedStorage` captura `StatFs` y MediaStore por separado y guarda snapshot igualmente. Si `!statAvailable`: `available:false` **sin `error`** (con `warning` solo si además `!query_available`). Si `statAvailable && !query_available`: `available:true` con `total`/`free`/`used`/`percent` de `StatFs`, `warning`, categorías `available:false` y bytes/count `0`; la UI pinta el espacio real y avisa del desglose no disponible.
- Fallo excepcional fuera del scan: cuerpo mínimo **sin `breakdown` ni `total`**: `{ command, schema_version:1, available:false, error:'No se pudo calcular el almacenamiento', from_cache:false, computed_at:0, stale:true, refreshing, interval_ms:1800000 }`; excepción en `CommandRouter`: `{ command:'storage.stats', available:false, error: e.message ?? 'Error al leer almacenamiento' }`.
- **Ojo con `deviceSocket.request`:** rechaza cualquier respuesta con `payload.error` aunque sea `type:'response'`. En la práctica un `storage.stats` con `error` (cuerpo mínimo o `CommandRouter`) llega al hook como `error` de promesa (no como `stats`), y `useStorageAnalytics` lo muestra sin convertirlo en `0 B`; si había `stats` previos los conserva con «No se pudo actualizar: …». El panel también contempla `available:false` sin `error` (fallo de `StatFs`) y muestra `warning`/genérico sin barra ni `0 B`. `hasStorageBreakdown()` comprueba `breakdown` antes de asumir v2.
- **Caché y sondeo:** la APK cachea en `filesDir/storage_stats_snapshot.json` solo agregados (`SCHEMA_VERSION=1`), auto-refresh 30 min, cooldown de `force_refresh` 30 s, dedupe si `now - computed_at ∈ 0..5000` ms, primer refresco a los 30 s; sin snapshot calcula síncrono (`from_cache:false`) y con snapshot responde `from_cache:true` y lanza refresco en segundo plano si `stale || (forceRefresh && canForceRefresh)`. **No existe evento `storage.updated`:** `useStorageAnalytics` envía `force_refresh:true` con el botón «Actualizar» y sondea `force_refresh:false` cada 2,5 s mientras `refreshing === true` o hasta `computed_at` nuevo y `stale === false`, con tope de 40 s (máx. 40 s) y timeout de 14 s por petición.
- **Presentación:** `*_available:false` nunca se pinta como `0 B`; imágenes/vídeos con `partial_media_access===true` muestran «Acceso parcial»; `coverage==='partial'` muestra aviso visible siempre; `other` no muestra `count` inventado; `available` admite `from_cache`/`stale`/`refreshing`/`computed_at` como indicadores.

**Compatibilidad APK ≤ `10`/`3.3.0` (legacy):** respuesta `{ command:'storage.stats', available, total, free, used, percent, media_available, images_bytes, images_count, videos_bytes, videos_count, audio_bytes, audio_count, other_bytes, error? }`, **sin** `breakdown`, `query_available`, `coverage` ni `*_available` por categoría. `other_bytes` vale `-1` si `!media_available`; ignora `force_refresh`. La UI muestra las filas Fotos/Vídeos/Audio/Otros, «Sin permiso» si `media_available:false`, `—` para `other_bytes:-1`, «Actualiza la APK en el teléfono para ver documentos y APKs» y advierte de que un `0 B` legacy puede deberse a falta de permiso (posibles falsos `0 B` de `mediaTotals`).

### 4.10 Errores WS y correlación `request_id`

- El servidor (`requestIdOf(msg)` en `src/realtime/ws.ts`, ADR-008 del servidor) añade `request_id` (`msg.request_id || msg.id`) y `device_id` cuando existe a todos sus `error` previos al reenvío que responden a un mensaje del panel: revalidación lazy, suscripción denegada, comando sin suscripción previa (`not_subscribed`), acceso expirado/denegado, dispositivo fuera del hub (`device_offline`), `sendToDevice=false` (`device_offline`) y `admin_access_required`. Ver tabla completa en el §4.10 del servidor.
- `deviceSocket.request` correlaciona por `msg.request_id || msg.id` en `RESPONSE_TYPES` y rechaza `type:'error'` o `payload.error` con `Error(String(payload.error || payload.message || 'Error del dispositivo'))`; **ignora `payload.code`** (deuda #48), por lo que la UI muestra el mensaje (`'No estás suscrito a ese dispositivo'`, `'El dispositivo está desconectado'`, `'No se pudo entregar el mensaje al dispositivo'`, `'La sesión de acceso ha expirado'`, etc.).
- Excepciones espontáneas sin `request_id`: `terminateAccessSession` (`{type:'error', device_id, payload:{ code:'access_expired', message }}`), `pong`, `presence`, `subscribed` y `ready`. No existe frame `type:'access_expired'`.
- La APK nunca usa `type:'error'` para `storage.stats`: responde `type:'response'`; si trae `payload.error`, `request` lo rechaza (ver §4.9). Si la APK se desconecta con un comando en vuelo, el servidor no rechaza el `pending` del panel y la promesa vence por timeout (14 s en `storage.stats`) o `AbortError`.
- En web `useStorageAnalytics` mapea: timeout → «Tiempo de espera agotado al consultar el almacenamiento»; `device_offline`/«WebSocket no conectado»/«No se pudo entregar…» → «El dispositivo está desconectado»; «No estás suscrito…» → «No estás suscrito a ese dispositivo»; cualquier otro mensaje (incluido `payload.error` de la APK) se conserva literal. Nunca convierte un error en `0 B`.

## 5. WebRTC / streaming

- ICE: `GET /api/webrtc/ice` → `ice_servers`.
- Oferta: cliente crea `RTCPeerConnection` (sin forzar `relay`), genera offer, envía `stream.start`.
- Answer: espera mensaje `webrtc` con `payload.command === 'answer'` (15 s).
- Candidatos: envía `stream.candidate`; recibe `webrtc` candidate y los encola hasta `remoteDescription`.
- Eventos: `stream.started/stopped/consent_required/failed`.
- Watchdog: 2 s; reintento único a los 900 ms si no hay fotogramas >12 s o se pierden >10 s.

## 6. Contratos y límites

- La web asume que `device_id` en rutas es `devices.id` interno (UUID).
- `files/range` lleva token en query por limitación de `<video>/<audio>`.
- No hay versionado de protocolo en la web; cambios de payload deben coordinarse con servidor/APK.
- El catálogo de comandos es del panel; la APK puede soportar más/menos según versión (ver trazabilidad).

## 7. Eventos de grabación programada

- La APK emite `audio.schedule.started` / `audio.schedule.completed` / `audio.schedule.failed` (solo metadatos, nunca audio ni PII). MicPanel.tsx escucha `deviceSocket.on` para refrescar el estado y la lista de grabaciones del teléfono; también refresca al abrir y al reconectar.
- Descarga preferida: `GET /api/devices/:id/files/range?source=recordings&name=<record-*.m4a>` → `audio.recordings.read` (4 MiB por chunk, sin `MANAGE_EXTERNAL_STORAGE`); `path` (almacenamiento interno) usa `internal.read` y exige `MANAGE_EXTERNAL_STORAGE`. Requiere dispositivo online y permiso `control`; la captura en sí es offline.
