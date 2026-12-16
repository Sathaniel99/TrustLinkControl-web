# Convenciones del panel web

> **Última verificación:** 2026-12-15

## 1. Estructura y nombres

- Código en `src/`; documentación canónica en `doc/`.
- Alias de importación: `@/*` ? `src/*`.
- Componentes React: PascalCase (`DeviceDesktop.tsx`). Hooks: `useX.ts`. Servicios: `*Service.ts` o `commands.ts`.
- Stores Zustand: `useXStore` + archivo corto en `src/store/`.
- Tipos: `src/types/` por dominio (`api/`, `device/`, `admin.ts`, etc.).
- Rutas: constantes en `app/route-paths.ts`; endpoints en `lib/endpoints.ts`.

## 2. UI y estado

- Tailwind 4 para estilos; componentes base en `components/ui/`.
- Texto visible en español; identificadores técnicos en inglés cuando ya existen.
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