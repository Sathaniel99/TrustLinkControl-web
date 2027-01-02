# Visión general del panel web

> **Última verificación:** 2027-01-01

## Qué es

`TrustLinkControl-web` es la interfaz del tutor y del administrador. Muestra el
estado de los dispositivos vinculados, envía comandos a la APK mediante
`/ws/signal`, reproduce los medios WebRTC, sirve de escaparate de la APK y
expone el panel de administración del servidor. No posee lógica de dispositivo:
todo lo sensible lo ejecuta la APK y todo lo autoriza el servidor.

## Stack real

| Componente | Versión / elección (`package.json`) |
|---|---|
| Build | Vite 5.4 + TypeScript 5.6 (`tsc && vite build`) |
| UI | React 18.3, React Router 6.26, componentes estilo shadcn sobre Base UI/Radix; data tables con `@tanstack/react-table` 9.3.7 |
| Estilos | Tailwind CSS 4.3 (`@tailwindcss/vite`), Geist/Outfit/Space Grotesk |
| Estado | Zustand 5 (rc) con `persist` en `localStorage` |
| HTTP | axios 1.7 con interceptores de `Authorization` y refresh |
| Tiempo real | `WebSocket` nativa en `src/services/realtime/deviceSocket.ts` |
| Mapas | MapLibre GL 6.20 (estilos Carto y teselas ArcGIS) |
| Iconos | `lucide-react` y `@remixicon/react` |
| Pruebas | Vitest 2 + jsdom + Testing Library; 10 archivos, 56 tests (2027-01-01) |
| Lint/format | ESLint 10, Prettier 3 |

Alias `@` → `./src`. Puerto de desarrollo 5173 con `host: true`.

## Diagrama de contenedores

```mermaid
flowchart LR
    USER["Tutor / administrador"] --> BROWSER["Panel web React<br/>TrustLinkControl-web"]
    BROWSER -- "HTTPS /api/*" --> SRV["Servidor Fastify<br/>TrustLinkControl-server"]
    BROWSER <-- "WSS /ws/signal?token=" --> SRV
    SRV <-- "WSS /ws/device" --> APK["APK Android<br/>com.androidaccessgame"]
    BROWSER -. "medios WebRTC" .-> APK
    BROWSER -- "GET /api/devices/:id/files/range" --> SRV
    BROWSER -- "GET /api/download/apk" --> SRV
    BROWSER --> LS[("localStorage<br/>trustlink-*")]
```

El panel **no** se conecta a `/ws/device` y no interpreta comandos Android: su
canal es `/ws/signal`, donde envía `command` y recibe `response`, `event`,
`webrtc`, `file-chunk` y `error`.

## Qué hace

- Landing pública, registro con Parent ID, login y sesión persistente; envío de comentarios/recomendaciones desde `#contacto` (`POST /api/landing/comments`, sin token, para revisión del administrador).
- Panel familiar: resumen, dispositivos, tiempo, filtros web, almacenamiento real
  (`storage.stats` con desglose `StatFs`/MediaStore en APK `11`/`3.4.0`, tolerancia
  legacy y avisos de cobertura parcial) y actividad.
- Escritorio del dispositivo con ventanas movibles: archivos, cámara, pantalla,
  micrófono, SMS, llamadas, ubicación y notificaciones.
- Descarga de archivos por HTTP `Range` con `?token=`.
- Señalización WebRTC: oferta, answer, ICE, indicador de estado y respaldo JPEG.
- Sesiones remotas: inicio, reutilización tras recarga y fin.
- Administración: resumen, usuarios, comentarios del landing, dispositivos, acceso auditado, sesiones,
  auditoría, configuración y base de datos; alta de usuarios desde `/admin/users`
  (`AdminCreateUserDialog.tsx`) con `parent_id` generado por el servidor y
  mostrado una sola vez; tablas de datos con ordenación, filtrado y visibilidad
  de columnas (`AdminDataTable.tsx`), y tooltips con las etiquetas de acciones y
  celdas truncadas.
- Notificaciones globales (`notify.*` / `notifyFromError`) y confirmaciones
  accesibles (`confirmAction` → `AlertDialog`) en todo el panel.
- Tema claro/oscuro y preferencias persistidas en el navegador.

## Qué NO hace

- No ejecuta comandos en el teléfono: solo los envía y muestra la respuesta.
- No aplica límites de tiempo ni filtros web en el dispositivo: W-B18 es local.
- No gestiona miembros familiares ni cobra planes: W-B19 tiene partes locales y
  la compra Pro es un toast informativo.
- No almacena contraseñas ni tokens en variables globales: usa el store
  persistido y el interceptor de axios.
- No incluye el shell Tauri (`client_pc/`), `Cloud_server/` ni ideas pendientes.
- No es un servidor de medios: los tracks WebRTC van entre navegador y APK.

## Relación con las otras apps

| App | Rol | Contrato que intercambia |
|---|---|---|
| Servidor | Autoridad | `/api/auth/*`, `/api/devices/*`, `/api/remote/*`, `/api/admin/*`, `/ws/signal`, `/api/webrtc/ice`, `/api/download/apk` |
| APK | Ejecutor | Comandos `storage.stats`, `file.*`, `internal.*`, `camera.*`, `stream.*`, `sms.*`, `contacts.*`, `calls.*`, `location.*`, `battery.get`, `usage.*` |
| Web | Cliente | Envía `command` con `request_id`; consume `response`, `event`, `webrtc`, `file-chunk`, `error` |

## Principios verificables

1. Las rutas y comandos se construyen en `src/lib/endpoints.ts`; no se escriben
   literales en componentes.
2. El ID público de un dispositivo es `devices.id` (UUID), no `device_id`
   (`AND-…`) de la APK.
3. Toda orden del escritorio pasa por `useDeviceCommand` →
   `deviceSocket.request`, con timeout y cancelación.
4. La GUI distingue **datos reales** de la APK de **estado local** del panel;
   los controles familiares locales se documentan como tales.
5. El acceso admin solo se abre con `user.role === 'admin'` y las acciones
   sobre dispositivos de menor usan `?access_session=` en la URL.
