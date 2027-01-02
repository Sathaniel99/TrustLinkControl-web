# Datos y estado del panel web

> **Última verificación:** 2027-01-01
> El panel no tiene base de datos propia. Su estado vive en memoria, Zustand
> persistido y `localStorage` puntual.

## 1. Mapa de estado

```mermaid
flowchart LR
    UI["UI / Hooks"] --> AUTH["Zustand: trustlink-auth-v1"]
    UI --> DEV["Zustand: trustlink-devices-v1"]
    UI --> FAM["Zustand: trustlink-family-v1"]
    UI --> THEME["Zustand + trustlink-theme"]
    UI --> LS["localStorage directo"]
    AUTH --> API["Servidor /api"]
    AUTH <--> SYNC["useSessionSync + storage events"]
    SYNC <--> STATUS["sessionStatus (memoria: online/degraded/restoring)"]
    STATUS --> BANNER["SessionStatusBanner + useSessionStatus"]
    SYNC --> API
    DEV --> API
    UI --> WS["WS /ws/signal (memoria)"]
    FAM -. no sincroniza .-> API
```

## 2. Stores Zustand

| Store | Clave | Persiste | Contenido |
|---|---|---|---|
| `useAuthStore` (`src/store/auth.ts`) | `trustlink-auth-v1` | `user`, `token`, `refreshToken`, `expiresAt` | Sesión. `merge` deriva `expiresAt` de `expires_in` o claim `exp`; `isAuthed()` describe solo vigencia del access (con `refreshToken` presente se renueva en lugar de cerrar); `userSyncing` no se persiste; `setTokens` no rota refresh; `logout` limpia. |
| `sessionStatus` (`src/services/auth/sessionStatus.ts`) | En memoria (sin clave) | No | `connectivity` (`online`/`degraded`/`restoring`), `lastVerifiedAt`, `lastErrorAt`; expuesto con `useSyncExternalStore` (`useSessionStatus`); solo `terminateSession()` lo reinicia. |
| `useDeviceStore` (`src/store/devices.ts`) | `trustlink-devices-v1` | `devices`, `selectedId` | Lista y selección. `upsert` reemplaza objetos; `renameDevice`/`setMinor` solo actualizan si el servidor responde. |
| `useFamilyStore` (`src/store/family.ts`) | `trustlink-family-v1` | `settingsByDevice`, `activityByDevice`, `requestsByDevice` | **Local/preview**. `sessions` existe en memoria pero no se persiste. |
| `useThemeStore` (`src/store/theme.ts`) | `trustlink-theme` (legado `airdroid-theme`) | tema | `dark` por defecto; aplica `data-theme` y clase `dark`. |

## 3. Claves `localStorage`

| Clave | Tipo | Uso | Código |
|---|---|---|---|
| `trustlink-auth-v1` | JSON | Sesión (`user`, `token`, `refreshToken`, `expiresAt`); sincronizada entre pestañas por `storage`. | `store/auth.ts`, `hooks/useSessionSync.ts` |
| `trustlink-devices-v1` | JSON | Dispositivos y selección. | `store/devices.ts` |
| `trustlink-family-v1` | JSON | Ajustes/actividad/solicitudes locales. | `store/family.ts` |
| `trustlink-theme` | string | Tema. | `store/theme.ts`, `index.html` |
| `airdroid-*` | legado | Se copia a `trustlink-*` y se elimina. | `lib/storage-migration.ts` |
| `trustlink-sidebar-collapsed` | `'1'/'0'` | Sidebar colapsada. | `DashboardLayout.tsx` |
| `trustlink-session-{deviceId}[-{accessSessionId}]` | string | Sesión remota abierta; `terminateSession` borra todas las claves `trustlink-session-*` al cerrar sesión. | `hooks/useRemoteSession.ts`, `services/auth/session.ts` |
| `trustlink-desktop-{deviceId}` | JSON | Ventanas del escritorio. | `DeviceDesktop.tsx` |
| `trustlink-desktop-favorites-{deviceId}` | JSON | Favoritos del escritorio. | `DeviceDesktop.tsx` |
| `trustlink-location-{deviceId}` | JSON | Última ubicación conocida. | `LocationPanel.tsx` |
| `trustlink-geofences-{deviceId}` | JSON | Geocercas locales. | `LocationPanel.tsx` |
| `trustlink-notifications-read-{deviceId}` | JSON | IDs leídos. | `NotificationsPanel.tsx` |
| `trustlink.ui.camera.facing/quality/gain/muted` | JSON/string/number/bool | Preferencias de cámara. | `CameraPanel.tsx` |
| `trustlink.ui.mic.gain` | number | Ganancia micrófono. | `MicPanel.tsx` |
| `trustlink.ui.files.view/quality/sortBy` | JSON | Preferencias de archivos. | `FileBrowser.tsx` |
| `trustlink.ui.location.layer/interval` | JSON | Preferencias de mapa. | `LocationPanel.tsx` |
| `trustlink.ui.notifications.filter` | JSON | Filtro de notificaciones. | `NotificationsPanel.tsx` |
| `trustlink-favorite-media` | JSON | Clave definida en constantes; favoritos reales viven en `family`. | `config/constants.ts`, `store/family.ts` |
| `trustlink-geofences` | JSON | Clave global definida; el panel usa la variante por dispositivo. | `config/constants.ts` |

## 4. Estado en memoria (no persistido)

| Estado | Dónde | Vida |
|---|---|---|
| Conexión WS, `subscribed`, `subscribeRefs`, `waiters` | `services/realtime/deviceSocket.ts` | Singleton mientras la pestaña vive. |
| `busy`, `error` de comandos | `hooks/useDeviceCommand.ts` | Por instancia del hook. |
| `stream`, `state`, ICE, candidatos pendientes | `hooks/useRemoteStream.ts` | Mientras el panel de stream está montado. |
| Miniaturas `blob:` | `FileBrowser.tsx` | Se revocan al desmontar/cambiar. |
| Grabaciones locales de cámara/mic | paneles | Memoria/Blob URL de la sesión. |
| Datos admin cargados | `useAdminResource` | Por montaje/cambio de URL. |
| `sessions` de `family` | `store/family.ts` | Se refrescan desde servidor, no se guardan. |
| `userSyncing`, `refreshing` | `store/auth.ts`, `services/http/client.ts` | Indicador de refresco de perfil y promesa single-flight de renovación. |
| Cola de toasts y `confirmAction` | `components/ui/toast.tsx`, `store/confirm.ts`, `app/GlobalConfirmDialog.tsx` | Notificaciones y petición de confirmación durante la sesión; sin persistencia. |
| `createdParentId` | `pages/admin/pages/AdminUsers.tsx` | `parent_id` devuelto por `POST /api/admin/users`, visible una sola vez hasta el siguiente alta o recarga. |
| `stats`, `loading`, `refreshing`, `error`, refs de generación/época/controladores | `hooks/useStorageAnalytics.ts` | Por instancia de `OverviewSection`; se resetea al cambiar de dispositivo y se pierde al desmontar/recargar. No usa `localStorage`; el snapshot de 30 min es local de la APK (`storage_stats_snapshot.json`). |

## 5. Migración y compatibilidad

- `lib/storage-migration.ts` se importa en `main.tsx` **antes** de crear stores.
- Copia `airdroid*` → `trustlink*` solo si la clave nueva no existe.
- `merge` de `useAuthStore` calcula `expiresAt` desde `expires_in` o el claim `exp` del JWT si una sesión previa no lo tenía; no cambia la clave `trustlink-auth-v1`.
- `usePersistentState` también lee la clave legacy `airdroid.*` cuando falta la nueva.
- `index.html` y `store/theme.ts` leen `airdroid-theme` como respaldo.

## 6. Modelo local de familia (`family.ts`)

Defaults relevantes:
- `paused:false`, `usageMinutes:0`, `dailyLimitMinutes:180`.
- `homeworkMode/bedtimeMode/safeSearch/newApps/webRequests:true`.
- `locationSharing/storageAccess:false`.
- `categoryLimits {social,games,education}: true`.
- `permissions {camera:false,microphone:false,notifications:true,messages:false}`.
- `favoriteMediaIds:[]`.

`seedActivity` y `seedRequests` devuelven vacío: no se fabrican datos falsos. La actividad se añade por acciones locales (`updateSettings`, sesión remota, solicitud resuelta).

## 7. Límites y riesgos

- No hay cifrado de `localStorage`: tokens y datos quedan en el perfil del navegador.
- La reconciliación multi-pestaña se limita a `trustlink-auth-v1` (`storage` → `persist.rehydrate()`); el resto de stores no se sincronizan entre pestañas.
- El store de dispositivos puede conservar `online/battery` obsoletos hasta refrescar.
- Las claves por dispositivo no se limpian al revocar o borrar un dispositivo.
- `family` es una **brecha de producto**: parece configuración real pero no se aplica al servidor/APK.
- El uso de `?token=` en URLs de Range expone el token al historial/logs del servidor.

## 8. Contratos consumidos (resumen)

- REST: rutas en `lib/endpoints.ts` (`/api/auth/*` incluyendo `me` y `logout`, `/api/devices/*`, `/api/remote/*`, `/api/webrtc/ice`, `/api/admin/*`, `/api/download/apk*`, `/openkids` y `trustlink://open`).
- WS: `/ws/signal` con mensajes `subscribe`, `unsubscribe`, `command` y respuestas/eventos. `storage.stats` (wrapper `deviceCommands.storageStats`, `payload.force_refresh`) y su tolerancia legacy/v2 están en `ingenieria/03-api-y-protocolo.md` §4.9.
- El backend canónico de estos contratos está en `TrustLinkControl-server/doc/ingenieria/03-api-y-protocolo.md`.