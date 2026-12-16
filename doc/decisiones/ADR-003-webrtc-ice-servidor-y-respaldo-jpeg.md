# ADR-003 — WebRTC con ICE del servidor y respaldo JPEG

- **Estado:** Aceptada (implementación actual)
- **Fecha:** 2026-12-15
- **Ámbito:** `TrustLinkControl-web`

## Contexto

La cámara/pantalla/micrófono deben verse en tiempo casi real. Las redes móviles/VPN pueden impedir conectividad P2P directa. El servidor expone ICE (`/api/webrtc/ice`) y la APK puede responder por señalización WS.

## Decisión

Usar WebRTC para medios: el panel crea oferta, envía `stream.start` por `/ws/signal`, recibe answer/candidatos y reproduce tracks. El `RTCPeerConnection` usa ICE servers del servidor **sin forzar `iceTransportPolicy: 'relay'`**. Si no llegan fotogramas/ICE falla, hay watchdog y un reintento automático; la cámara conserva respaldo por foto JPEG.

## Consecuencias

**Positivas**
- Funciona en LAN/WAN cuando ICE encuentra ruta.
- TURN sigue disponible como respaldo si el servidor lo entrega.
- El watchdog evita quedarse en "conectando" infinito.

**Negativas / riesgos**
- No fuerza privacidad de red vía relay; puede usar host/srflx.
- La calidad depende de red, permisos Android y capturador.
- Señalización y diagnóstico son complejos.

## Alternativas consideradas

- Forzar `relay` siempre: más predecible en VPN, pero falla cuando TURN no está disponible.
- Solo JPEG por polling: simple, pero pobre para vídeo/audio continuo.
- WebSocket binario propio: requeriría protocolo de medios nuevo.