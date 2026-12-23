# Chart

Stack: React 18.3 + Vite 5.4 + TypeScript 5.6, Tailwind 4.3, Base UI/Radix; backend Fastify 4 + PostgreSQL.
Platforms: web (escritorio y móvil), tema claro y oscuro.
Visits: on

## Top tasks
1. Revisar estado, actividad y dispositivos vinculados en `/dashboard`.
2. Administrar usuarios, dispositivos, sesiones y base de datos en `/admin`.
3. Crear cuenta o iniciar sesión desde la landing pública.

## Brand
- Paleta azul `#3b82c4` / marino `#1f3b5c` es la marca; se conserva el hue.
- En claro se usa `#2f70ad` para texto/accent sobre fondo claro: el original tenía 4.06:1 sobre blanco y fallaba WCAG AA.
- Logotipo y wordmark de `public/brand/` no se tocan.
- Tipografía Geist (cuerpo), Outfit (encabezados), Geist Mono (código).

## Accepted
- Puntos de color con texto acompañante como “En línea”, “Grabando” o “Sin leer” son estado real, no decoración.
- Encabezados de tabla en mayúsculas pequeñas: convención de tablas densas de admin, no eyebrow decorativo.
- El formulario de contacto de la landing es vista previa explícita; debe decir que no envía.
- El texto azul sobre fondos teñidos usa `--primary-ink` para cumplir AA sin cambiar el hue de marca.
- En claro, capas diferenciadas: `--background` frío (`#edf3f9`, landing `#eef5fb`), `--card` blanco, `--border` `#cfdce9`, `--sidebar` propio y sombra suave en `[data-slot='card']` (`src/styles/light-theme.css`); `src/components/ui/panel-styles.ts` es la escala única de dashboard/admin, con gradiente sutil en las cards de admin.
- `ThemeToggle` (`src/components/theme-toggle.tsx`) + `TextMorph` (`src/components/text-morph.tsx`) se usan **controlados** por `useThemeStore` (sin modo `system`, sin escritura propia de `localStorage`/clase `<html>`): `pill` en landing, `icon` en dashboard y admin.
- Configuración, build y despliegue quedan fuera de este pase de UI.

## Off limits
- Rutas, guards, contratos REST/WS y lógica de permisos no se cambian.
- No se añaden dependencias ni fuentes nuevas.
