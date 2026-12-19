# TrustLink_Control - Cliente Web

> **Documentación canónica:** [doc/README.md](doc/README.md). Este README es un resumen rápido; si hay diferencia, manda src/ y doc/.

Panel web para padre/administrador. Login con cuenta maestra, dispositivos vinculados por Parent ID, control remoto por WebRTC y gestión familiar por dispositivo.

## Stack
- Vite + React 18 + TypeScript (strict)
- TailwindCSS 4 (plugin `@tailwindcss/vite`, tema en `src/index.css`) y componentes estilo shadcn sobre Base UI
- Mapcn (MapLibre GL) para el mapa de Ubicación
- Zustand con persistencia en `localStorage`
- React Router
- WebSocket (`/ws/signal`) y sesiones remotas WebRTC

## Páginas
- `/login`
- `/register`
- `/dashboard` (resumen general)
- `/dashboard/devices` (teléfonos vinculados)
- `/dashboard/time` (tiempo y rutinas)
- `/dashboard/web` (internet y aplicaciones)
- `/dashboard/storage` (archivos del teléfono)
- `/dashboard/activity` (actividad reciente)
- `/dashboard/profile` (cuenta maestra y Parent ID)
- `/dashboard/device/:id` (detalle y control remoto)

Todas las vistas autenticadas comparten la misma plantilla (`DashboardLayout`): barra lateral, barra superior y contenido. Las rutas antiguas `/profile` y `/device/:id` redirigen a su equivalente dentro de `/dashboard`.

## Selección de dispositivo
- El selector de la barra superior elige el dispositivo activo; al abrir `/dashboard/device/:id` ese dispositivo se selecciona automáticamente.
- La selección y la lista se guardan en `trustlink-devices-v1`, de modo que sobreviven a recargas y navegación entre vistas.
- Resumen, tiempo, filtros web, almacenamiento, actividad, notificaciones y detalle remoto reaccionan al dispositivo seleccionado.

## Gestión familiar (solo frontend)
- Cada dispositivo tiene su propio estado en `trustlink-family-v1`: límites y rutinas, filtros web, solicitudes de acceso, favoritos multimedia, permisos remotos, actividad local e historial de sesiones.
- Las operaciones con endpoint disponible usan la API real: listado/detalle de dispositivos, renombrado, revocación, eventos del teléfono y sesiones remotas (`/api/devices`, `/api/remote`).
- Las funciones sin endpoint en el servidor (tiempos, filtros, favoritos, solicitudes, permisos y registro de actividad) se gestionan localmente y se persisten por dispositivo; el resumen multimedia es ilustrativo.
- Los comandos remotos (archivos, galería, mensajes, llamadas, notificaciones, cámara y micrófono) se envían por WebSocket cuando el teléfono está en línea; las respuestas se muestran en la consola remota. La visualización de medios reales depende de la app Android.

## Estilos
Todo el frontend usa utilidades de TailwindCSS; no hay clases CSS artesanales en `index.css` (solo directivas, variables de tema y estilos base). La tipografía es Geist (y Geist Mono para identificadores), con una escala base de 16 px y tamaños de la paleta de Tailwind para mantener jerarquía y legibilidad.

## Variables de entorno
La plantilla `.env.example` ya apunta al servidor compartido. Para empezar:

```powershell
copy .env.example .env
pnpm.cmd install
pnpm.cmd run dev
```

```dotenv
VITE_API_BASE=https://wzdv3qk0-express-trustlink-control.apps-2.websson.cloud
VITE_WS_BASE=wss://wzdv3qk0-express-trustlink-control.apps-2.websson.cloud
VITE_TURN_URL=
VITE_TURN_USERNAME=
VITE_TURN_CREDENTIAL=
```

Abre `http://localhost:5173` (el servidor permite ese origen por CORS). Para trabajar contra un servidor local, cambia las dos primeras variables por `http://127.0.0.1:8080` y `ws://127.0.0.1:8080`.

## Comandos
- `pnpm.cmd run dev` — servidor de desarrollo
- `pnpm.cmd run build` — comprobación de tipos y compilación de producción
- `pnpm.cmd run preview` — vista previa de la compilación
