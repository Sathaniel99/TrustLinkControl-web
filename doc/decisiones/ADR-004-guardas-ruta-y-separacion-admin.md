# ADR-004 — Guardas de ruta y separación admin/usuario

- **Estado:** Aceptada
- **Fecha:** 2026-12-15
- **Última verificación:** 2026-12-24
- **Ámbito:** `TrustLinkControl-web`

## Contexto

El panel tiene vistas de usuario/tutor y vistas administrativas. El backend aplica la autorización real, pero la UI debe evitar navegación confusa y ocultar rutas sensibles.

## Decisión

Separar rutas con React Router:
- `ProtectedRoute`: espera la hidratación (`useAuthHydrated`, `Spinner`) y exige `isAuthed()` (token con `expiresAt` vigente) para `/dashboard/*` y `/admin/*`.
- `AdminGuard`: exige `user.role === 'admin'`; `src/app/guards/AdminGuard.tsx` es canónico y `src/pages/admin/layout/AdminGuard.tsx` re-exporta por compatibilidad (ADR-006).
- `useSessionSync()` refresca `user.role` desde `/api/auth/me` sin recargar (`ADR-005`).
- Layouts distintos (`DashboardLayout`, `AdminLayout`) y lazy loading de páginas.

## Consecuencias

**Positivas**
- Separación clara de experiencia y navegación.
- Menor carga inicial por `lazy`.
- El backend sigue siendo la autoridad final.

**Negativas / riesgos**
- Las guardas dependen del estado local; un rol cambiado se detecta en el siguiente refresco de `/api/auth/me` o al llegar `403`.
- Persiste un archivo `AdminGuard` de compatibilidad (re-export, sin lógica duplicada) por conservación en fase 2.
- No existe control por capacidad granular.

## Alternativas consideradas

- Una sola UI con render condicional: más simple pero mezcla dominios.
- Comprobar rol por endpoint en cada navegación: más coste y complejidad.
- RBAC granular en cliente: innecesario sin modelo completo en backend.