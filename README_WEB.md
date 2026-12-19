# Panel web ↔ APK

> **Documentación canónica:** [doc/README.md](doc/README.md). Este documento es histórico/operativo y puede contener rutas o detalles antiguos; si hay diferencia, manda src/ y doc/.

El panel consume el canal WebSocket verificado en `server/`. Cada módulo envía
comandos reales y muestra la respuesta de la APK.

## Arranque

El panel apunta por defecto al servidor compartido, así que no hace falta
levantar `server/` en local:

```powershell
# Desde TrustLinkControl-web/
copy .env.example .env
pnpm.cmd install
pnpm.cmd run dev
```

Abre **http://localhost:5173** (no `127.0.0.1`: el servidor autoriza ese origen
en `CORS_ORIGINS`). El `.env` copiado de la plantilla contiene:

```dotenv
VITE_API_BASE=https://wzdv3qk0-express-trustlink-control.apps-2.websson.cloud
VITE_WS_BASE=wss://wzdv3qk0-express-trustlink-control.apps-2.websson.cloud
```

Si levantas `server/` en local, cambia esas dos líneas por
`VITE_API_BASE=http://127.0.0.1:8080` y `VITE_WS_BASE=ws://127.0.0.1:8080`.

## Vista interior del dispositivo (escritorio)

La ficha del dispositivo ya no usa pestañas: `DeviceDesktop` es el padre de toda
la vista y ocupa el alto disponible. La barra superior estilo macOS contiene
«Volver a dispositivos» y el `DeviceHeader` real (estado, renombrar, sesión);
debajo queda una sidebar de aplicaciones, el área de ventanas y la barra de
tareas abajo. Las ventanas se pueden mover, redimensionar desde el borde derecho,
inferior y esquina inferior derecha, maximizar/restaurar (botón o doble clic en la
barra de título) y minimizar; siempre quedan confinadas al área central. Se abre
con «Resumen» y cada icono añade una ventana (Cámara, Transmisión y Micrófono son
exclusivas para no liberar capturadores mientras otra las usa). La navegación
principal del panel (navbar global) se mantiene igual. El botón «Contraer/Expandir
menú lateral» de la navbar reduce la sidebar global a 72 px (solo iconos con
tooltip) o la devuelve a 250 px; el estado se guarda en `localStorage`
(`trustlink-sidebar-collapsed`). En móvil la sidebar sigue siendo un cajón de
270 px y el toggle de escritorio no se muestra.

| Aplicación | Funcionalidad |
| --- | --- |
| Resumen | Datos del dispositivo, batería en vivo, permisos y sesiones remotas. |
| Archivos | Navegación por almacenamiento interno/SAF. Imágenes, vídeos y audio se visualizan; el resto se descarga tras confirmación. Las vistas Lista/Miniatura/Compacta muestran nombre, tamaño y origen (fecha y MIME en el tooltip). La galería está incluida aquí, no hay pestaña separada. |
| Cámara | Selector Delantera/Trasera, selector de calidad del stream (320×240 a 1920×1080), foto, stream WebRTC real, respaldo JPEG si ICE falla, captura y grabación con temporizador. Cada vídeo se conserva en una lista local con descarga y borrado individual. |
| Transmisión | Duplicación de pantalla por WebRTC (`stream.start` / answer / ICE), con aviso para conceder MediaProjection. |
| Micrófono | `Iniciar micrófono` reproduce un track WebRTC continuo (sin reinicios de fragmento cada segundo). Cada grabación se añade a una lista local con descarga y borrado individual; al recargar la página se borra. |
| Mensajes | `sms.list` y `sms.send`. |
| Llamadas | `calls.list` y `contacts.list`. |
| Ubicación | Mapa Mapcn/MapLibre con capas Calles y Oscuro (Carto) y Satélite (ArcGIS), badges de permiso/GPS/red y última posición compacta. |
| Notificaciones | Tarjetas legibles con `package`, `title` y `text`. |

La sesión remota activa se detecta al cargar la página desde
`/api/remote/sessions`, así que no hay que pulsar «Iniciar sesión remota» tras
recargar; solo se usa al vincular un dispositivo nuevo o tras finalizarla.

## Implementación

- `src/services/realtime/deviceSocket.ts`: `request()` correlaciona `request_id` y espera `response`,
  `file-chunk`, `webrtc` o `error`. Expone `onConnection()` para el badge WS.
- `src/services/device/commands.ts`: wrappers de los comandos de `CommandRouter.kt`,
  presets de calidad de `stream.start` (`low`/`medium`/`high`/`ultra` →
  `width`/`height`/`fps`) y conversión Base64 → Blob con MIME mejorado.
- `src/hooks/useRemoteStream.ts`: offer SDP → `stream.start` → answer SDP → ICE.
  Si `/api/webrtc/ice` devuelve un servidor TURN, aplica
  `iceTransportPolicy: 'relay'`: los pares host/srflx son inalcanzables cuando
  la tablet está tras el firewall VPN y solo se conecta por USB. Un watchdog de
  20 s cambia a `error` si no llega ningún fotograma para activar el respaldo
  JPEG. La parada cancela el stream, cierra el `RTCPeerConnection` y avisa a la
  APK para que libere el capturador. Publica el estado ICE real
  (`checking`/`connecting`/`connected`/`completed`/`failed`/`closed`) con el
  evento `trustlink-ice-state`; `DesktopStatusIndicators` lo muestra en la barra
  superior junto a WS, batería y última sincronización.
- `src/hooks/useDeviceCommand.ts`: envoltorio único de comandos con timeout,
  cancelación, estado `busy` y error. Todos los paneles del escritorio lo usan.
- `src/hooks/useDeviceFacts.ts`: `storage.stats`, `usage.stats` e
  `internal.list` reales, con refresco y apertura de ajustes de uso.
- `src/hooks/useDeviceData.ts`: sesiones y eventos.
- `src/store/family.ts`: actividad y solicitudes detectadas desde eventos WS
  reales, sin datos sembrados por hash.
- `src/pages/dashboard/Device.tsx`: escritorio y todos los paneles anteriores.
  El workspace sigue el tema global (`trustlink-theme`); solo los favoritos y
  la posición de ventanas se guardan por dispositivo. La barra superior del
  escritorio ya no repite el nombre mostrado en la navbar.
- `src/components/dashboard/DeviceSelector.tsx`: `Select` de shadcn (Base UI). En
  el navbar cambia el dispositivo activo y navega a su ficha; en el resto de
  secciones solo cambia la selección.
- `PATCH /api/devices/:id`: renombrado desde el listado y desde la ficha. La
  acción `renameDevice` del store solo actualiza la UI si el servidor responde OK.

## Batería

La APK parcheada v3 lee el intent sticky `ACTION_BATTERY_CHANGED` y añade
`battery_level` y `charging` a cada heartbeat (30 s). El servidor los guarda en
la BD y los include en el mensaje `presence`, por lo que la tarjeta «Batería» del
Resumen se actualiza sola. El botón «Actualizar» envía `battery.get` para consultar el estado al instante sin esperar al siguiente heartbeat.

## WebRTC sobre USB (TURN local)

La señalización (SDP e ICE) viaja por `/ws/signal`, pero los medios necesitan un
relay porque la tablet está detrás de `tun0` del firewall Greyshirts (no se
desactiva). El servidor incluye un TURN TCP con credenciales locales:

```powershell
# El relay TURN arranca automáticamente con el servidor (server/src/turn.ts).
# Solo hace falta reenviar su puerto al dispositivo:
adb -s R83X10DHSEY reverse tcp:3478 tcp:3478
```

El `.env` del servidor publica las mismas credenciales en `GET /api/webrtc/ice`, y la APK v3
parcheada usa `turn:127.0.0.1:3478?transport=tcp` con
`iceTransportsType = RELAY`. `node scripts/turn-test.mjs` comprueba el relay
entre dos clientes TCP.

## Calidad del stream de cámara

El selector «Calidad» de la pestaña Cámara envía el preset dentro de
`stream.start`. La APK parcheada lee `width`, `height` y `fps` y los pasa a
`Camera2Capturer.startCapture(...)`; cambiar el valor reinicia el stream con la
nueva resolución.

| Preset | Resolución | FPS |
| --- | --- | --- |
| `low` | 320×240 | 10 |
| `medium` (por defecto) | 640×480 | 15 |
| `high` | 1280×720 | 24 |
| `ultra` | 1920×1080 | 30 |

Verificado en la tablet: los cuatro presets entregaron vídeo con fotogramas
reales y `videoWidth/videoHeight` iguales a la resolución seleccionada.

## Límites conocidos

- «Ver cámara» usa WebRTC real (`Camera2Capturer` → track de vídeo y track de
  audio del micrófono; «Activar sonido» solo destapa el `<video>`). El respaldo
  JPEG de ~2 fps solo se activa si no hay fotogramas en 20 s. «Grabar» usa el
  `<video>` del panel y cada vídeo se guarda como un Blob independiente.
- «Iniciar micrófono» usa `stream.start` con `source:"mic"` (answer solo con
  `m=audio`) y un único `AudioTrack` continuo. El antiguo bucle de
  `audio.record` de 1 s reiniciaba `audio.src` y provocaba subidas/bajadas de
  volumen; ya no se usa para la escucha en vivo. La grabación usa
  `MediaRecorder(stream)` y cada archivo se guarda por separado.
- `internal.read` / `file.read` aceptan `offset`/`length` (hasta 3 GB) y el WS
  admite 32 MB. Los vídeos grandes se sirven por
  `GET /api/devices/:id/files/range` con `Range:` → 206 y `Content-Range`.
- El streaming real de pantalla requiere aceptar el diálogo de MediaProjection
  en la tablet: **Permisos y acceso → Permitir captura de pantalla**.

## Verificación realizada

Con la tablet vinculada (`AND-5A7CEB12DFE14037`) se comprobó en el navegador:

- Badge **WS conectado** y sesión remota persistente tras recargar.
- Archivos: imagen de 4,19 MB leída completa tras el parche DEX.
- Vídeo: `<video>` renderizado correctamente con `Range` HTTP 206 para archivos grandes.
- Cámara: fotos delantera (1920×1080) y trasera (1600×1200) con la APK v3.
- Cámara WebRTC: vídeo con fotogramas reales en los cuatro presets
  (320×240/85, 640×480/58, 1280×720/99 y 1920×1080/101), delantera y trasera,
  `connectionState=connected` vía TURN y parada que libera
  `CameraCapturer`/`dispose` y cierra el track en el panel (`WebRTC: idle`,
  0 elementos `<video>`); justo después, `v3-test.mjs` volvió a obtener fotos
  JPEG de ambas cámaras.
- Micrófono: stream continuo `m=audio` por TURN, `inbound-rtp` con 308–431
  paquetes y 21–30 kB recibidos, `<audio>` con track `live` y sin `src` que se
  reinicie. Dos
  grabaciones seguidas produjeron dos archivos (49,3 KB/00:03 y 33,3 KB/00:02),
  con descarga y borrado individual; tras recargar la lista queda vacía.
- Cámara: dos grabaciones seguidas produjeron dos WebM separados
  (246,9 KB/00:03 y 160,7 KB/00:02), sin sobrescribir el primero.
- Cámara con audio: la APK v3 publica track de audio; SDP answer con `m=audio`,
  ICE `connected` por TURN, 879 paquetes/60 kB recibidos en el panel y
  `video.muted=false` tras «Activar sonido». Tras «Detener cámara» se libera el
  capturador y `v3-test.mjs` vuelve a obtener fotos de ambas cámaras.
- Mapa Mapcn sobre MapLibre GL: Calles y Oscuro con estilos vectoriales Carto,
  Satélite con teselas raster de ArcGIS, con badges de estado.
- Notificación de prueba con `package` / `title` / `text` en tarjeta.
- Archivos: `Range` HTTP 206 sobre un vídeo de 1,67 GB y lectura por offsets.
- WebRTC `stream.consent_required` y parada de stream sin fugas de capturador.
- Sidebar global contraída/expandida (72/250 px) y persistencia tras recargar.
- Ubicación: el mapa crece con la ventana (máx. 1006×451 px en ventana
  maximizada); `ResizeObserver` llama a `map.resize()` al redimensionar, con
  teselas cubriendo todo el lienzo.
- Archivos: en miniaturas cada tarjeta mide 183 px y muestra nombre, tamaño y
  origen; en compacta hay 10 columnas a 1006 px y 5 columnas a 586 px sin
  desbordamiento horizontal. La lista mantiene 451 px visibles con 2388 px de
  contenido y scroll interno.
- Panel familiar: resumen, tiempo y almacenamiento muestran datos reales de la
  APK (`usage.stats` → 11 h 28 min hoy / 57 h 29 min en 7 días;
  `storage.stats` → 96 % usado), galería desde `internal.list` y actividad desde
  eventos WS. Ya no hay valores sembrados con hash.
- Escritorio: favoritos, búsqueda de apps, colapso de sidebar (150↔52 px),
  tema global claro/oscuro aplicado desde la navbar y modo móvil de una sola
  app comprobados en Edge.
- Listado de dispositivos: tarjetas compactas de una fila (66 px de alto),
  grilla de 1/2/3 columnas según ancho y menú de acciones; 7 dispositivos
  caben sin el bloque de cuatro métricas y cinco botones de antes.
- Resumen: las tres minicards de Fabricante/Modelo/Android y la de Batería
  comparten la misma grilla responsiva de 1/2/4 columnas.
- Indicador ICE: durante una transmisión de cámara pasó de `inactivo` a
  `ICE conectado` con `iceConnectionState=connected`, y volvió a `inactivo` al
  detenerla. Sin errores en consola.

`tsc --noEmit` y `vite build` pasan sin errores.
