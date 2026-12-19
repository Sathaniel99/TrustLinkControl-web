# Configuraci�n y despliegue del panel web

> **�ltima verificaci�n:** 2026-12-15

## 1. Variables de entorno

Archivo de ejemplo: `.env.example`. El `.env` real no se versiona.

| Variable | Requerida | Uso | Valor por defecto/ejemplo |
|---|---|---|---|
| `VITE_API_BASE` | Recomendado | Base HTTP del servidor. | `https://wzdv3qk0-express-trustlink-control.apps-2.websson.cloud` |
| `VITE_WS_BASE` | Recomendado | Base WS del servidor. | `wss://wzdv3qk0-express-trustlink-control.apps-2.websson.cloud` |
| `VITE_TURN_URL` | No (no usada) | Declarada en `vite-env.d.ts`. | vac�o |
| `VITE_TURN_USERNAME` | No (no usada) | Declarada en `vite-env.d.ts`. | vac�o |
| `VITE_TURN_CREDENTIAL` | No (no usada) | Declarada en `vite-env.d.ts`. | vac�o |

Notas:
- `src/config/env.ts` solo lee `VITE_API_BASE` y `VITE_WS_BASE`.
- Las credenciales TURN reales las entrega `GET /api/webrtc/ice`; las `VITE_TURN_*` est�n tipadas pero no se consumen.
- En producci�n, si `VITE_API_BASE/WS_BASE` apuntan a localhost/127.0.0.1/::1, se ignoran y se usa el origen actual.

## 2. Desarrollo local

```powershell
cd TrustLinkControl-web
Copy-Item .env.example .env
pnpm.cmd install
pnpm.cmd run dev
```

- Dev server: `http://localhost:5173` (`vite.config.ts`: port 5173, host true).
- Proxy dev: `/api` ? `https://wzdv3qk0-express-trustlink-control.apps-2.websson.cloud`, `/ws` ? mismo host con `ws:true`.
- Para backend local: poner `VITE_API_BASE=http://127.0.0.1:8080` y `VITE_WS_BASE=ws://127.0.0.1:8080`.

## 3. Build y preview

```powershell
pnpm.cmd run typecheck
pnpm.cmd run lint
pnpm.cmd run test
pnpm.cmd run build
pnpm.cmd run preview
```

- `build` = `tsc && vite build`.
- Salida: `dist/`.
- `manualChunks`: `react`, `maps` (`maplibre-gl`), `icons` (`lucide-react`).

## 4. Despliegue

- La app es una SPA est�tica. Se puede servir `dist/` detr�s de cualquier servidor est�tico.
- En producci�n integrada, el servidor TrustLink sirve el panel desde `public/`/`client_web/dist` (ver deuda de rutas en servidor). El build del panel debe copiarse al destino esperado por el servidor.
- Rutas SPA: el servidor debe hacer fallback a `index.html` para rutas de cliente (`/dashboard/*`, `/admin/*`, etc.).
- WebSocket y API deben estar en el mismo origen o configurados por `VITE_*` y CORS.

## 5. PWA / m�vil

- No hay `manifest.webmanifest`, service worker ni instalaci�n PWA en el c�digo.
- `index.html` define `theme-color`, `viewport` y meta b�sicos.
- El men� de usuario abre `trustlink://open` en Android o `${apiBase}/openkids` como fallback.

## 6. Archivos relevantes

| Archivo | Rol |
|---|---|
| `.env.example` | Plantilla de entorno. |
| `vite.config.ts` | Alias `@`, proxy, chunks. |
| `vitest.config.ts` | jsdom, setup, include tests. |
| `tsconfig.json` | TypeScript estricto del proyecto. |
| `package.json` | Scripts y dependencias. |
| `index.html` | Shell HTML y tema inicial. |
| `public/brand/*` | Assets de marca. |

## 7. Checklist antes de publicar

- [ ] `VITE_API_BASE` y `VITE_WS_BASE` apuntan al servidor correcto (HTTPS/WSS en producci�n).
- [ ] No quedan valores localhost en el build de producci�n.
- [ ] `pnpm.cmd run check` en verde.
- [ ] El backend sirve fallback SPA.
- [ ] `/api/webrtc/ice` responde en el entorno destino.
- [ ] El proxy/host permite WebSocket upgrade a `/ws/signal`.
- [ ] No se publica `.env`.