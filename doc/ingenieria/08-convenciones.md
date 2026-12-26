# Convenciones del panel web

> **Última verificación:** 2026-12-24

## 1. Estructura y nombres

- Código en `src/`; documentación canónica en `doc/`.
- Alias de importación: `@/*` → `src/*`.
- **PascalCase para archivos de aplicación** (componentes, páginas, hooks de dominio, layouts, lib): `DashboardUserMenu.tsx`, `FileBrowser.tsx`, `useSessionSync.ts`, `AdminGuard.tsx`.
- Excepciones deliberadas: `src/components/ui/*` conserva lowercase por ser registro shadcn (`base-luma`), y `src/main.tsx` es la entrada lowercase de Vite.
- Hooks: `useX.ts`. Servicios: `*Service.ts` o `commands.ts`.
- Stores Zustand: `useXStore` + archivo corto en `src/store/`.
- Tipos: `src/types/` por dominio (`api/`, `device/`, `admin.ts`, etc.).
- Rutas: constantes en `app/route-paths.ts`; endpoints en `lib/endpoints.ts`.

## 2. UI y estado

- Tailwind 4 para estilos; primitivas shadcn/Base UI (`base-luma`) en `components/ui/`, con la prop `render` de `@base-ui/react` (no `asChild` de Radix). Iconos de `@remixicon/react`; si el registry trae `IconPlaceholder`, se adapta al icono local.
- **Fase 2: no eliminar componentes** aunque queden sin uso; integrarlos donde aporten o registrarlos como deuda (`ADR-006`).
- Los componentes usados como `render` de primitivas Base UI (`DropdownMenuTrigger`,
  `TooltipTrigger`, etc.) deben reenviar la referencia (`forwardRef` en `button.tsx`);
  sin `ref`, el `Positioner` queda en `top:0 left:0 opacity:0` y el popup no aparece anclado.
- Menús y tooltips anidados: `TooltipTrigger` envuelve al `DropdownMenuTrigger` en un
  `<span className="inline-flex" />`; el contenido de `DropdownMenu` agrupa
  `DropdownMenuLabel`/`DropdownMenuCheckboxItem` dentro de `<DropdownMenuGroup>`.
- **Tablas de `/admin`:** usar `AdminDataTable` + `createAdminColumnHelper` +
  `AdminColumnHeader` + `AdminColumnOptions` (`AdminDataTable.tsx`, `AdminTableConfig.ts`),
  sobre `@tanstack/react-table` v9 y `components/ui/table.tsx`; paginación y búsqueda de
  servidor siguen en cada página.
- **Tooltips en tablas:** `IconActionButton` y `CellTooltip` (`AdminUI.tsx`) muestran
  **solo la etiqueta** en el tooltip; los botones conservan únicamente el icono más
  `aria-label` para lectores de pantalla. Si el botón está deshabilitado, el trigger se
  ancla a un `span` para que la razón siga visible al pasar el cursor.
- Guarda canónica: `app/guards/AdminGuard.tsx`; `pages/admin/layout/AdminGuard.tsx` es re-export de compatibilidad.
- Texto visible en español; identificadores técnicos en inglés cuando ya existen.
- Accesibilidad: imágenes con `alt` (o `alt=""` si son decorativas dentro de `aria-hidden`), `--muted-foreground` con contraste AA sobre fondos teñidos y opacidad de estados inactivos ≥0.88 en `ScrollStory.tsx` para no romper el contraste; verificar con `agent-browser a11y` en claro y oscuro.
- Estado servidor/remoto: hooks + servicios; no fetch directo en componentes grandes si ya existe servicio.
- Estado local persistente de UI: `usePersistentState` con clave `trustlink.ui.*`.
- Stores persistidos: nombre `trustlink-*-v1` salvo claves ya definidas.
- No introducir claves `airdroid-*` nuevas; solo compatibilidad hacia atrás.

## 3. Red y contratos

- Toda URL HTTP/WS nueva pasa por `lib/endpoints.ts`.
- Todo comando nuevo pasa por `DEVICE_COMMANDS` y por wrapper en `services/device/commands.ts`.
- No hardcodear `/api/...` en componentes salvo casos ya existentes; al tocarlo, migrar a `endpoints.ts`.
- No asumir que un comando tiene respuesta normal: documentar si usa `send()` o `request()`.

## 4. Errores y UX

- Errores de acción: toast o mensaje local claro; no silenciar.
- `AbortError` de comandos cancelados no se muestra como fallo.
- Loading states: deshabilitar botón/mostrar ocupado cuando haya operación remota.
- No usar `alert()` salvo confirmaciones destructivas ya existentes; preferir UI del proyecto.

## 5. Documentación

- Cambio de flujo/contrato/clave/timeout => actualizar `doc/` en el mismo cambio.
- Citar archivo y símbolo (`src/services/realtime/deviceSocket.ts`, `request()`).
- Marcar estado real: Implementado/Parcial/Local/Planificado/No soportado/Brecha.
- No copiar contratos de server/APK sin verificar en código web.

## 6. Seguridad

- Nunca registrar tokens, contraseñas, mensajes, ubicación, archivos ni PII en logs.
- No poner secretos en `VITE_*`.
- Revisar `git diff` antes de cerrar: sin `.env`, sin datos reales.