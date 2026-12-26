# ADR-006 - Primitivas UI shadcn/base-luma y convención de nombres

- **Estado:** Aceptada
- **Fecha:** 2026-12-24
- **Ámbito:** `TrustLinkControl-web`

## Contexto

El proyecto combinaba HTML crudo (`<button>`, `<input>`, `<label>`, `<input type="range">`)
con primitivas ya generadas en `src/components/ui/*` (Base UI / `base-luma`), además de
algunos archivos de aplicación en camelCase y un `AdminGuard` duplicado. `components.json`
declara el estilo `base-luma`, el icon set `remixicon` y el registro `@acme`.
La fase 2 del proyecto sigue en desarrollo: no se deben eliminar componentes existentes.

## Decisión

1. **Conservar y reutilizar, no borrar:** todos los componentes de `src/` se mantienen.
   Las primitivas `ui/*` sin uso se integran donde aportan (`Avatar` en `DashboardUserMenu`,
   `Slider` en `TimeSection`, `Checkbox` en `FileBrowser`, `Table*` en admin,
   `Button`/`Input`/`Label` en el resto de vistas).
2. **Base UI, no Radix en `ui/*`:** las primitivas usan `@base-ui/react` y la prop `render`
   (`<Button render={<a/>} nativeButton={false}>`), no `asChild`. Los registry de
   `base-luma` usan `IconPlaceholder`, inexistente en el proyecto: se adaptan a
   `@remixicon/react` (p. ej. `RiCheckLine` en `src/components/ui/checkbox.tsx`).
   No se regeneran `ui/*` a ciegas.
3. **Convención de nombres:** PascalCase para archivos de aplicación (componentes, páginas,
   hooks, layouts, lib de dominio); `src/components/ui/*` conserva lowercase por ser
   registro shadcn; `src/main.tsx` permanece lowercase como entrada de Vite.
4. **Guarda canónica:** `src/app/guards/AdminGuard.tsx` es la implementación;
   `src/pages/admin/layout/AdminGuard.tsx` queda como re-export de compatibilidad sin borrarse.
5. **Sin eliminación en fase 2:** cualquier componente que deje de usarse se documenta
   como deuda, no se suprime.
6. **Menú de usuario anclado:** `button.tsx` usa `forwardRef<HTMLButtonElement, ButtonProps>`
   para que `DropdownMenuTrigger render={<Button .../>}` reciba el ancla de Base UI;
   `AdminLayout.tsx` reutiliza `DashboardUserMenu` en lugar de un chip estático.
7. **Data tables y tooltips en `/admin`:** el registry no aporta `@shadcn/data-table`
   (`NOT_FOUND`), así que se adopta el patrón canónico de shadcn con
   `@tanstack/react-table` 9.3.7 + primitivas `<Table>` en `AdminDataTable.tsx` y
   `AdminTableConfig.ts` (`adminTableFeatures`, `createAdminColumnHelper`).
   `IconActionButton` y `CellTooltip` ponen solo la etiqueta en `TooltipContent` y
   dejan los botones con icono + `aria-label`. En menús con tooltip o con
   `DropdownMenuLabel`/`DropdownMenuCheckboxItem` se respetan `<DropdownMenuGroup>`
   y el envoltorio `<span className="inline-flex" />` del trigger.

## Consecuencias

**Positivas**
- Interfaz coherente y accesible (foco, semántica de botón/check/label/slider), con la misma
  API en todas las vistas y sin duplicar estilos de HTML crudo.
- Nombres de archivo predecibles y alineados con los conceptos del diseño.
- Cero componentes eliminados durante el desarrollo activo.

**Negativas / riesgos**
- Aumento del bundle principal (`index` de ~531 kB a ~759 kB tras integrar primitivas Base UI).
- El MCP `shadcn` declarado en `opencode.json` no está conectado en este entorno; se usó
  un puente stdio local al CLI `shadcn@latest mcp` para consultar registros/elementos,
  además del registry HTTP de `base-luma` y Context7 como equivalente. `@tanstack/react-table`
  se instaló con `pnpm.cmd add @tanstack/react-table --config.confirmModulesPurge=false`;
  añade un chunk lazy `AdminDataTable` de 54.48 kB (17.47 kB gzip).
- Algunos warnings `react-refresh/only-export-components` preexistentes permanecen.

## Alternativas consideradas

- **Borrar componentes sin uso:** reduce bundle, pero rompe el requisito de conservar
  componentes durante la fase 2.
- **Migrar `ui/*` a Radix:** mezclaría dos sistemas de primitivas incompatibles.
- **Mantener HTML crudo:** evita el coste de bundle, pero deja accesibilidad y estilos dispares.
