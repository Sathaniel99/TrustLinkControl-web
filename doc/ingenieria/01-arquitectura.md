# Arquitectura del panel web

> **Última verificación:** 2027-01-01
> Este documento describe la estructura **real** de `src/`.

## 1. Vista de módulos

```mermaid
flowchart TD
    HTML["index.html"] --> MAIN["src/main.tsx"]
    MAIN --> MIG["lib/storage-migration.ts"]
    MAIN --> THEME["store/theme.ts initTheme()"]
    MAIN --> APP["app/App.tsx"]
    APP --> ROUTES["app/AppRoutes.tsx"]
    APP --> PROV["app/Providers.tsx"]
    PROV --> SYNC["hooks/useSessionSync.ts"]
    PROV --> BANNER["components/auth/SessionStatusBanner.tsx"]
    PROV --> ERR["app/ErrorBoundary.tsx"]
    ROUTES --> GUARDS["app/guards/*"]
    ROUTES --> PAGES["pages/*"]
    PAGES --> COMP["components/* + components/ui/*"]
    PAGES --> HOOKS["hooks/*"]
    HOOKS --> STORE["store/*"]
    HOOKS --> SVC["services/*"]
    SYNC --> HTTP["services/http/client.ts"]
    SYNC --> AUTH["services/auth/session.ts"]
    SVC --> HTTP
    SVC --> WS["services/realtime/deviceSocket.ts"]
    HTTP --> API["Servidor REST /api"]
    WS --> SIGNAL["Servidor /ws/signal"]
```

| Módulo | Responsabilidad | No debe hacer |
|---|---|---|
| `config/env.ts` | Normalizar `VITE_*` y calcular `apiBase/wsBase`. | Llamar a la API. |
| `lib/endpoints.ts` | Catálogo único de rutas REST/WS y nombres de comando. | Ejecutar peticiones. |
| `services/http/client.ts` | Axios con `Bearer`, refresh proactivo/single-flight con reintentos acotados y aviso `degraded` sin logout ante servidor caído (`ADR-007`). | Conocer reglas de UI. |
| `services/auth/session.ts` + `services/auth/redirect.ts` | Fachada única de cierre de sesión definitivo y redirección a `/login`. | Duplicar limpieza en componentes. |
| `services/auth/sessionStatus.ts` + `hooks/useSessionStatus.ts` | Estado de conectividad en memoria (`online`/`degraded`/`restoring`), aviso limitado y verificación manual. | Persistir estado en `localStorage` ni cerrar sesión por indisponibilidad. |
| `services/auth/keepAlive.ts` | Acción manual «Renovar sesión» (`ensureFreshToken()` + `/api/auth/me`). | Ampliar TTL del servidor ni contener lógica de UI. |
| `services/realtime/deviceSocket.ts` | Conexión WS, `reopen`/`close`, suscripción conservada en renovación, `onAuthRequired`, correlación por `request_id`. | Interpretar comandos ni cerrar sesión. |
| `services/device/commands.ts` | Wrappers de comandos (incl. `deviceCommands.storageStats`, timeout 14 s), conversiones Base64/Range. | Acceder a stores de UI. |
| `hooks/useStorageAnalytics.ts` | Analítica real de almacenamiento (`storage.stats`): consulta al montar, polling 60 s visible, `force_refresh` + sondeo de `refreshing`, errores legibles y descarte de respuestas fuera de orden. | Persistir datos, abrir otra suscripción WS o interpretar el comando en UI. |
| `types/device/storage.ts` | Contrato `StorageStatsResponse` v2/legacy, `StorageBreakdown` y guard `hasStorageBreakdown`. | Contener lógica de presentación. |
| `hooks/useSessionSync.ts` | Hidratación, renovación programada, refresco de perfil/rol, sync multi-pestaña, sonda `degraded` y eventos de red. | Autorizar rutas por sí mismo. |
| `store/auth.ts` | Sesión persistida con `expiresAt` y `isAuthed()`/`isTokenExpiringSoon()`. | Validar JWT contra el servidor. |
| `store/devices.ts` | Lista/selección de dispositivos. | Decidir permisos. |
| `store/family.ts` | Ajustes familiares locales de vista previa. | Aplicar control en el teléfono. |
| `lib/notifications.ts` + `store/confirm.ts` + `app/GlobalConfirmDialog.tsx` | Fachada global `notify.*`/`notifyFromError` sobre `toast.add` y cola de confirmación sobre `AlertDialog`. | Lanzar toasts duplicados desde el interceptor HTTP ni usar `window.confirm`. |
| `components/ui/*` | Primitivas shadcn (`base-luma`, Base UI; `render`, no `asChild`), incl. `toast.tsx`, `alert.tsx`, `alert-dialog.tsx`. | Ser borradas en fase 2; mezclar Radix. |
| `hooks/useRemoteStream.ts` | Oferta WebRTC, ICE, watchdog y respaldo. | Reenviar comandos fuera de stream. |
| `pages/admin/*` | UI de administración consumiendo `/api/admin/*`. | Duplicar reglas del servidor. |
| `pages/admin/components/AdminDataTable.tsx` + `AdminTableConfig.ts` | Patrón data-table de shadcn sobre `@tanstack/react-table` v9 y primitivas `Table`/`DropdownMenu`/`Tooltip`. | Duplicar paginación o búsqueda de servidor en cada página. |

## 2. Estructura de directorios

```text
TrustLinkControl-web/
+-- src/
¦   +-- main.tsx                    # entrada: migración + tema + React root
¦   +-- index.css / styles/         # estilos globales y tema claro
¦   +-- app/                        # App, rutas, providers, guardas
¦   +-- config/                     # env y constantes
¦   +-- lib/                        # endpoints, formato, migración, runtime visual
¦   +-- services/                   # HTTP, WS, auth, devices, admin, webrtc
¦   +-- store/                      # Zustand: auth, devices, family, theme
¦   +-- hooks/                      # comandos, presencia, stream, facts, datos
¦   +-- components/                 # UI base, brand, dashboard compartido
¦   +-- pages/                      # landing, auth, dashboard, admin
¦   +-- types/                      # tipos de dominio y API
¦   +-- test/                       # setup y 10 archivos de pruebas (56 tests)
+-- public/brand/                   # logos
+-- index.html                      # script de tema antes de React
+-- vite.config.ts / vitest.config.ts
+-- package.json / pnpm-lock.yaml
+-- doc/                            # documentación canónica
```

## 3. Orden de arranque

1. `index.html` aplica el tema guardado (`trustlink-theme` o legado `airdroid-theme`).
2. `main.tsx` importa `storage-migration.ts` (copia `airdroid*` → `trustlink*`).
3. `initTheme()` sincroniza el DOM con el store.
4. Se monta `App` en `#app`.
5. `Providers` monta `useSessionSync()` e instala `ErrorBoundary`, `TooltipProvider` y `Toaster`.
6. `AppRoutes` resuelve guardas (con espera de hidratación) y carga páginas con `lazy` + `Suspense`.

No hay bootstrap remoto obligatorio para renderizar. Si el usuario tiene sesión y el servidor no responde, `useSessionSync()`/`client.ts` pasan a estado `degraded` con aviso (`SessionStatusBanner`) sin cerrar sesión (`ADR-007`); el cierre definitivo solo ocurre ante un `401` de refresh irrecuperable.

## 4. Ciclo de una vista protegida

```mermaid
sequenceDiagram
    participant U as Usuario
    participant R as Router
    participant G as ProtectedRoute
    participant P as Página
    participant H as Hook/Store
    participant S as Servicio
    U->>R: /dashboard/...
    R->>G: Espera hidratación + comprueba token vigente
    alt sin token o caducado
        G-->>R: /login
    else con token
        G->>P: Renderiza
        P->>H: Lee store / dispara carga
        H->>S: HTTP o WS
        S-->>H: Datos / error
        H-->>P: Estado
    end
```

## 5. Capas y reglas

- **Rutas**: declarativas en `AppRoutes.tsx`; paths en `route-paths.ts`.
- **Páginas**: orquestan UI y llaman hooks/servicios; no construyen URLs a mano.
- **Hooks**: encapsulan carga, polling, suscripciones y estado local (`useSessionSync`, `useDeviceCommand`, `useRemoteStream`, `useDevicePresence`, `useStorageAnalytics`).
- **Servicios**: traducen operaciones a `api`/`deviceSocket` y usan `endpoints.ts`.
- **Stores**: Zustand con `persist` para sesión/dispositivos/familia/tema.
- **Tipos**: `src/types/*` define contratos locales y respuestas esperadas.

Reglas prácticas:
- No escribir rutas/comandos literales fuera de `endpoints.ts`.
- No meter lógica de autorización en la UI más allá de guardas; el servidor manda.
- No tratar el estado `family` como control real del teléfono.

## 6. Dependencias externas reales

| Dependencia | Uso |
|---|---|
| `react` 18 / `react-dom` | UI. |
| `react-router-dom` 6 | Rutas y guardas. |
| `zustand` 5 | Estado persistido/local. |
| `axios` 1.7 | HTTP. |
| `tailwindcss` 4 + `@tailwindcss/vite` | Estilos. |
| `@base-ui/react`, Radix, shadcn | Componentes UI. |
| `@tanstack/react-table` 9.3.7 | Data tables de `/admin` (ordenación, filtros y visibilidad de columnas). |
| `maplibre-gl` 6.20 | Mapa de ubicación. |
| `lucide-react`, `@remixicon/react` | Iconos. |
| `vite` 5.4 | Dev/build. |
| `vitest` 2.1 + jsdom + Testing Library | Pruebas. |
| `typescript` 5.6 / `eslint` 10 | Tipado y lint. |

## 7. Límites de la arquitectura

- No hay SSR ni generación estática: es una SPA.
- No hay caché de servidor (React Query/SWR); cada hook gestiona su carga.
- El WS es un singleton global; no hay multiplexación por pestaña.
- La seguridad real depende del servidor; el cliente solo mejora UX.
- El panel familiar mezcla datos reales y locales en la misma navegación.
- `background-runtime.ts` es un runtime visual grande cargado en la app; no participa en el dominio.