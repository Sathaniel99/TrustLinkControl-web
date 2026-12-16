# ADR-004 — Guardas de ruta y separación admin/usuario

- **Estado:** Aceptada
- **Fecha:** 2026-12-15
- **Ámbito:** `TrustLinkControl-web`

## Contexto

El panel tiene vistas de usuario/tutor y vistas administrativas. El backend aplica la autorización real, pero la UI debe evitar navegación confusa y ocultar rutas sensibles.

## Decisión

Separar rutas con React Router:
- `ProtectedRoute`: exige `token` para `/dashboard/*` y `/admin/*`.
- `AdminGuard`: exige `user.role === 'admin'`.
- Layouts distintos (`DashboardLayout`, `AdminLayout`) y lazy loading de páginas.

## Consecuencias

**Positivas**
- Separación clara de experiencia y navegación.
- Menor carga inicial por `lazy`.
- El backend sigue siendo la autoridad final.

**Negativas / riesgos**
- Las guardas dependen del estado local; un rol cambiado se detecta al llegar `403`.
- Hay duplicado de `AdminGuard` (deuda).
- No existe control por capacidad granular.

## Alternativas consideradas

- Una sola UI con render condicional: más simple pero mezcla dominios.
- Comprobar rol por endpoint en cada navegación: más coste y complejidad.
- RBAC granular en cliente: innecesario sin modelo completo en backend.