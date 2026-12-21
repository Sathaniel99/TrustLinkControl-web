# Dr. Unslopovich's diagnosis

Verdict: Antes la landing prometía envíos inexistentes y el panel desbordaba en móvil; ahora los estados locales se nombran y el azul se lee sobre fondos teñidos.

Stack: React 18.3 + Vite 5.4 + TypeScript 5.6, Tailwind 4.3, Base UI/Radix; web (escritorio y móvil), claro y oscuro.

Reviewed: landing, `/login`, `/dashboard` y `/admin` desde la app en ejecución (Vite/Edge) a 375/768/1280/1920 px y en ambos temas; sondas de axe, `scrollWidth` y estilos calculados. Capturas antes/después guardadas en la carpeta temporal de la sesión (`unslop-after/`). En esta sesión el modelo no pudo ver las imágenes (sin entrada de imagen), así que la apariencia pixel a pixel queda marcada como no verificada; el comportamiento sí se midió en navegador.

Score: 22/24 Discharged · Task path 4 · Truth 4 · Native fit 4 · States 3 · Access 4 · Specificity 3~

Before: 11/24 Admitted · Task path 2 · Truth 2 · Native fit 2 · States 2 · Access 2 · Specificity 1. Evidencia: `scrollWidth` 566 px a 375 y 994 px a 768 en `/dashboard`; axe con 9 fallos de contraste en landing, 2 en login, más uno por pantalla en dashboard/admin; detector con 135 hallazgos.

Performance: Not profiled. No se midieron LCP/INP/CLS; lead estático revisado: mapas WebGL y `animate-layout` siguen en componentes no tocados.

## Critical

Ninguno después del tratamiento.

## Noticeable

- `src/components/ui/alert.tsx:12` el texto `text-destructive/90` sobre `bg-destructive/10` daba 3.61:1 en admin -> se usa `text-destructive` y el rojo admin pasó a `#b91c1c` (5.33:1).
- `src/pages/dashboard/layout/DashboardLayout.tsx:128` el contenedor `flex-1` sin `min-w-0` forzaba 566 px a 375 -> `min-w-0` y cabecera con dos filas hasta 560 px.
- `src/components/ui/sidebar.tsx:210` el menú lateral era un `<div>` sin landmark -> `role="complementary"` con nombre accesible.

## Minor

- `src/index.css:107` el azul de marca sobre fondos teñidos daba 3.86–4.27:1 -> token `--primary-ink` (#1d4f80 claro, #7ec0f2 oscuro).
- `src/index.css:113` `--muted-foreground` daba 4.22:1 sobre fondos claros teñidos -> #56677c.
- `src/index.css:218` los inputs de la landing tenían fondo blanco fijo en tema oscuro -> `var(--input)`/`var(--card)`.
- Landing y dashboard sin `<h1>` -> encabezado `sr-only` con el título real de la sección.

## Waived

- 104 hallazgos residuales del detector (17 `status-dot`, 12 `tracked-caps-label`, 12 `focus-removed`, 11 `off-grid-spacing`, 8 `animate-layout`, 8 `reduced-motion`, …): primitivas `components/ui/*` fuera del alcance y reglas de estilo con contrapeso real; el foco visible global y `prefers-reduced-motion` están en `src/index.css:313-320`. Registrado en `chart.md`.
- Paleta azul/marino: identidad existente, no se reinventa.

## Worth keeping

- El panel no finge control-real de familia: `Límite local`, `Reglas en vista previa`, `Solo en el panel, no en el teléfono`, `Sin datos reales`.
- Admin nombra PostgreSQL y conserva la consola SQL con snapshot previo.
- Navegación, guards, contratos REST/WS y claves `trustlink-*` intactos: `record.js --check` conserva 7 enlaces, 0 campos, 61 handlers, 0 test ids, 7 ids, 0 rutas y 14 archivos.

## Not checked

- Rendimiento (sin perfilado).
- Flujos reales con backend y APK: login/refresh, dispositivos, WebRTC, archivos y admin destructivo; se usó sesión demo y rutas API simuladas en el navegador.
- Inspección visual de las capturas por píxel en esta sesión (modelo sin entrada de imagen); sí se verificaron axe, layout, foco y estilos calculados.
- El HTML nuevo de `401/403/404` del servidor se validó con `app.inject`, no en un navegador apuntando al backend desplegado.

## Treatment

- **Landing:** se quitaron degradados, blur, sparkles y eyebrow en mayúsculas; lista real de tres pasos y beneficios, CTA «Crear cuenta», contacto marcado como vista previa con confirmación que dice que no se envió nada y que conserva el texto escrito.
- **Auth:** fondo plano, una sola tarjeta, logo y título alineados a la izquierda, pie separado por regla; sin orbes decorativos.
- **Dashboard:** espaciado y escala compartidos, tarjetas sin sombra, `--primary-ink` en badges y navegación activa, cabecera que envuelve en móvil, `<h1>` oculto y sidebar con landmark; textos de reglas y límites aclarados.
- **Admin:** cabecera y tarjetas planas, métricas sin iconos decorativos, nota PostgreSQL, `<h1>` oculto, alerta de error legible y botón «Rol» sin cambios de comportamiento.

## Self-check

1. **Cover the logo:** sí se reconoce por el wordmark, el azul de marca y el vocabulario «familia/dispositivos»; no es una pantalla genérica.
2. **Neighbor test:** un competidor no pondría «Reglas en vista previa · Solo en el panel, no en el teléfono» ni avisaría de que el formulario no envía; decisión cambiada: la verdad del estado local por encima del reclamo de marketing.
3. **Containers:** bajaron (se eliminaron envases con blur, iconos multicolor y tarjetas anidadas; las listas sustituyen a cuadrículas de tarjetas). `IconTile` conserva un único fondo teñido neutro con texto `--primary-ink` para que los tamaños y radios de sus ~24 llamadas sigan teniendo sentido.
4. **Colors:** el azul marca selección/enlaces, el verde/ámbar estado real, el rojo error; se retiraron los tonos mint/violeta/ámbar decorativos del resumen.
5. **Dots:** los puntos conservados van acompañados de «En línea», «Grabando» o «Sin leer»; no solo color.
6. **Task:** el CTA principal sigue en la cabecera y en la primera pantalla; el selector de dispositivo y las acciones de admin mantienen su lugar y sus handlers.
7. **Detector:** 135 -> 104; los restantes se explican en Waived. `record.js --check`: wiring conservado.
8. **Fresh look:** revisor independiente encontró tres detalles y se corrigieron: `IconTile` tenía clases de tamaño/radio sin fondo (se restauró un fondo neutro AA), `AdminLayout` había perdido `pb-2` y `[scrollbar-width:none]` (`scrollbar-none` no existe) y el formulario borraba el texto que decía «previsualizar» (ya se conserva). Sin otros hallazgos materiales: handlers, enlaces, ids y rutas intactos.
9. **Not checked:** rendimiento, flujos reales con backend/APK e inspección de píxeles, ya listados arriba.

## Rewritten

- `src/pages/landing/LandingPage.tsx:97,122,244` «Registrarse» / «Crear cuenta gratis» -> «Crear cuenta» (voz coherente).
- `src/pages/landing/LandingPage.tsx:118` «Ir al panel <ArrowRight>» -> «Abrir panel» (una acción, sin flecha decorativa).
- `src/pages/landing/LandingPage.tsx:22` «Todo en un solo lugar» -> «Dispositivos vinculados»; `:18` «Supervisión con calma» -> descripción concretada (claims genéricos).
- `src/pages/landing/LandingPage.tsx:38` «Acompaña rutinas, tiempos y hábitos digitales con equilibrio.» -> «Revisa la actividad…» (no promete hábitos implementados).
- `src/pages/landing/LandingPage.tsx:196` «Nos encanta escuchar a las familias…» -> «Este formulario es una vista previa local. No envía ni guarda mensajes.» (éxito falso).
- `src/pages/landing/LandingPage.tsx:203` «Este formulario es una vista previa para recibir comentarios…» -> «Vista previa del formulario de contacto.» (placeholder marcado).
- `src/pages/landing/LandingPage.tsx:221` «¡Gracias por tu mensaje!» -> «Vista previa completada.» (éxito falso).
- `src/pages/landing/LandingPage.tsx:222` «Recibimos tu recomendación en esta vista previa…» -> «No se envió ningún mensaje: este formulario todavía no está conectado.» (éxito falso).
- `src/pages/landing/LandingPage.tsx:225` «Enviar recomendación» -> «Previsualizar mensaje» (acción falsa).
- `src/pages/landing/LandingPage.tsx:107` «Bienestar digital familiar» (badge Sparkles) -> «Panel familiar TrustLink Control» (eyebrow decorativo).
- `src/pages/landing/LandingPage.tsx:236` «TrustLink Control — cuidado digital familiar.» -> «TrustLink Control. Cuidado digital familiar.» (puntuación de plantilla).
- `src/pages/auth/components/AuthShell.tsx:8` «Espacio familiar seguro» (pill decorativo) -> eliminado (claim sin comprobación).
- `src/pages/dashboard/pages/OverviewSection.tsx:51` «Límite …» -> «Límite local …» (dato no aplicado al teléfono).
- `src/pages/dashboard/pages/OverviewSection.tsx:58` «Reglas activas / Filtros y rutinas» -> «Reglas en vista previa / Solo en el panel, no en el teléfono» (estado local presentado como real).
- `src/pages/dashboard/pages/OverviewSection.tsx:214` «Horarios de …» -> «Horarios de … · solo en el panel» (rutinas no aplicadas).
- `src/pages/admin/pages/AdminOverview.tsx:85` «…se guardan en SQLite…» -> «…se guardan en PostgreSQL…» (dato falso).
