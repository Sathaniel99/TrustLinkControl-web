# Dr. Unslopovich's diagnosis

Verdict: El tema claro ya no funde un panel con el siguiente, y el alternador deja de ser un botón genérico para volverse parte del producto; la landing, eso sí, sigue siendo sobria hasta la timidez.

Stack: React 18.3 + Vite 5.4 + TypeScript 5.6, Tailwind 4.3, Base UI/Radix; web (escritorio y móvil), claro y oscuro.

Reviewed: landing, `/login` y `/dashboard` en tema claro y oscuro a 320/375/768/820/1024/1120/1280/1920 px (Vite + Edge local); sondas de axe, `scrollWidth` y estilos calculados. Capturas guardadas fuera del repositorio. Modelo sin entrada de imágenes: la apariencia pixel a pixel no está verificada.

Case: light, con bloque de sistema (separación de superficies) e integración de componentes.

Direction: «panel familiar nítido» — misma marca azul/marino, capas diferenciadas en claro (fondo frío, card blanca con borde y sombra suave, sidebar y cabecera propios), jerarquía Outfit/Geist, menos cajas iguales en landing, y `ThemeToggle` + `TextMorph` controlados por `useThemeStore` sin segunda fuente de tema.

## Critical

Ninguno.

## Noticeable

- `src/index.css` y `src/styles/light-theme.css`: `--background` `#f3f7fb` → `#edf3f9`, `--border` → `#cfdce9`, `--sidebar` → `#f7fbff`; `[data-slot='card']` gana sombra suave y el sidebar una regla lateral. En landing `.landing-page` pasa a `#eef5fb` con borde `#ccdaea`. Antes todo era blanco casi sobre blanco con `shadow-none`.
- `src/pages/dashboard/layout/DashboardLayout.tsx:151` + `src/components/dashboard/dahsboard-usermenu.tsx:53`: a 768 px el cabecero desbordaba 30 px (`scrollWidth` 798); la etiqueta del menú de usuario se contrae a ≤1120 px y se estrecha el hueco del grupo derecho. Ahora `scrollWidth === innerWidth` en todos los anchos medidos.
- `src/components/theme-toggle.tsx` + `src/components/text-morph.tsx`: integrados como componentes compartidos en modo **controlado** (`value={theme}`, `onValueChange` → `setTheme` solo `light`/`dark`), con etiquetas en español y `TextMorph` en el `pill` de la landing. Sin `system`, sin escritura propia de `localStorage` ni de la clase `<html>`: `useThemeStore` y la migración `airdroid-*` siguen mandando.

## Minor

- `src/components/ui/panel-styles.ts`: `panelCardClass` usa `rounded-xl border-border bg-card shadow-sm dark:shadow-none` y `adminCardGradientClass` sube a 8 % (10 % en oscuro), unificando la escala dashboard/admin sin gradientes decorativos.
- Landing: la lista de tres viñetas del hero se sustituye por un esquema ilustrativo con filas y estados (sin nombres ni métricas inventadas, marcado como «Esquema ilustrativo»); los beneficios pasan de cuatro cajas iguales a una lista de dos columnas con iconos de acción.
- `src/components/theme-toggle.tsx:203`: bloque `catch` vacío → comentario explicativo (lint limpio).

## Waived

- 105 hallazgos del detector (104 en la pasada anterior): el añadido es `status-dot` en «En línea» del esquema de la landing, cubierto por la excepción aceptada en `chart.md` (punto con texto de estado real). Resto: primitivas `components/ui/*` y reglas de estilo compensadas por `:focus-visible` global y `prefers-reduced-motion` en `src/index.css`.
- Paleta azul/marino y logos: identidad existente, no se reinventan.

## Worth keeping

- Verdades locales intactas: «vista previa local. No envía ni guarda mensajes», «Esquema ilustrativo», «Solo en el panel, no en el teléfono».
- Rutas, guards, contratos REST/WS, claves `trustlink-*` y handlers: `record.js --check` conserva 18 enlaces, 347 handlers, 38 ids, 22 rutas y 175 archivos.

## Not checked

- Rendimiento: Not profiled (sin LCP/INP/CLS).
- Inspección visual por píxel y mirada fresca con modelo de visión: no disponible (el modelo no admite entrada de imágenes); el intento de revisión independiente se abortó por esa limitación.
- Flujos reales con backend/APK: se usó una sesión local ficticia y `/api/**` simulado para la sonda visual del dashboard, sin credenciales ni datos reales.

## Treatment

- **Componentes:** `ThemeToggle` (controlado, variantes `icon`/`pill`) y `TextMorph` en landing/dashboard/admin, con `aria-label` y `aria-pressed` en español; `TextMorph` conserva `<span class="sr-only">` con el texto real y la representación visual en `aria-hidden`.
- **Superficies light:** tokens y regla de tarjeta en `src/index.css` + `src/styles/light-theme.css`, escala única en `src/components/ui/panel-styles.ts` reexportada por `src/pages/dashboard/components/sections/shared.tsx`.
- **Landing:** hero con esquema ilustrativo, beneficios en lista de dos columnas, contacto y avisos de vista previa intactos.
- **Dashboard:** cabecera responsive sin desbordamiento, toggle compacto `icon`, mismas tarjetas que admin.

## Self-check

1. **Cover the logo:** wordmark, azul de marca y vocabulario «familia/dispositivos» siguen identificando el producto.
2. **Neighbor test:** el esquema se declara ilustrativo y el formulario dice que no envía; no hay cifras prestadas ni promesas falsas.
3. **Containers:** menos cajas iguales en landing; las capas light ahora se distinguen por fondo/borde/sombra y no por bordes pálidos.
4. **Colors:** azul para acción y estado de marca, verde/ámbar para estado real, rojo para error; sin degradados decorativos nuevos.
5. **Dots:** el punto «En línea» va acompañado de texto; excepción registrada.
6. **Task:** CTA, selector de dispositivo y navegación conservan su sitio y sus handlers.
7. **Detector:** 104 → 105 (1 `status-dot` aceptado); `record.js --check` en verde.
8. **Fresh look:** no realizado por limitación de visión del modelo; verificado con axe (0 violaciones en landing, `/login` y `/dashboard`, claro/oscuro), estilos calculados y sondas de ancho.
9. **Not checked:** rendimiento, flujos reales con backend/APK e inspección de píxeles, ya listados.

## Rewritten

- Landing hero: «Lo que verás en el panel» → «Lo importante, a la vista» (esquema ilustrativo con filas, sin datos inventados).
- Landing beneficios: mismos títulos y descripciones, ahora en lista de dos columnas (texto sin cambios de fondo).
- Alternador: etiquetas «Light/Dark/System/Theme» → «Claro/Oscuro/Sistema/Tema» y `aria-label` «Cambiar a tema claro/oscuro» / «Tema claro, cambiar a oscuro».
