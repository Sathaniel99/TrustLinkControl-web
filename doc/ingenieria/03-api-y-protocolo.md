# API y protocolo consumidos por el panel web

> **Última verificación:** 2026-12-28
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
| GET | `/api/admin/db/backup` | Volcado l?gico `.sql` (120 s). |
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
- Conexión: `deviceSocket.connect()`; no duplica `OPEN/CONNECTING`; reconexión fija 2 s.
- Suscripción: `{type:"subscribe", device_id, access_session_id?}` / `{type:"unsubscribe", device_id}`. Ref-count por dispositivo.
- Al abrir/reconectar reenvía suscripciones activas.

### Cliente ? servidor
``json
{ "type":"command", "device_id":"<uuid>", "request_id":"status-...", "payload": { "command":"status.get" } }
``
`request_id` lo genera el cliente (`${command}-${Date.now()}-${random}`) o lo recibe (stream).

### Servidor ? cliente (consumidos)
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
| `stream.status` | — | Estado stream. |
| `stream.start` | `sdp`, `source`, `facing`, `quality`, `width/height/fps` | Inicia WebRTC (send con requestId). |
| `stream.candidate` | `candidate`, `sdpMid`, `sdpMLineIndex` | ICE candidato. |
| `stream.stop` | — | Detiene stream. |
| `subscribe` / `unsubscribe` | `device_id` | Control interno WS. |

Notas:
- `camera.stop`, `audio.stop`, `stream.*candidate/stop/startSend` usan `send()` (sin esperar respuesta normal).
- `useDeviceFacts` también usa `storage.stats`, `usage.stats`, `usage.settings` (fuera de `DEVICE_COMMANDS` pero enviados por `useDeviceCommand`).

## 5. WebRTC / streaming

- ICE: `GET /api/webrtc/ice` ? `ice_servers`.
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

## 6. Eventos de grabación programada

- La APK emite `audio.schedule.started` / `audio.schedule.completed` / `audio.schedule.failed` (solo metadatos, nunca audio ni PII). MicPanel.tsx escucha `deviceSocket.on` para refrescar el estado y la lista de grabaciones del teléfono; también refresca al abrir y al reconectar.
- Descarga preferida: `GET /api/devices/:id/files/range?source=recordings&name=<record-*.m4a>` -> `audio.recordings.read` (4 MiB por chunk, sin `MANAGE_EXTERNAL_STORAGE`); `path` (almacenamiento interno) usa `internal.read` y exige `MANAGE_EXTERNAL_STORAGE`. Requiere dispositivo online y permiso `control`; la captura en sí es offline.
