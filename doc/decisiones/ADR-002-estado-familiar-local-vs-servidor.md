# ADR-002 — Estado familiar local vs servidor

- **Estado:** Aceptada (con brecha reconocida)
- **Fecha:** 2026-12-15
- **Ámbito:** `TrustLinkControl-web`

## Contexto

Las pantallas de Tiempo, Web, Resumen, Actividad y Perfil muestran controles parentales (límites, rutinas, permisos, solicitudes). El backend/APK actual no expone un modelo completo para aplicar estas políticas.

## Decisión

Mantener el estado familiar en `useFamilyStore` persistido en `localStorage` como **vista previa/local**. Las acciones reales de control remoto se ejecutan por comandos/REST existentes; las políticas familiares no se envían al servidor.

## Consecuencias

**Positivas**
- Permite diseñar y probar UX de control parental.
- No bloquea funciones reales ya implementadas (comandos, archivos, sesiones).

**Negativas / riesgos**
- Brecha funcional: el usuario puede interpretar que la política se aplicó al teléfono.
- Los datos no se comparten entre navegadores/cuentas.
- Requiere etiquetado documental y en UI futuro.

## Alternativas consideradas

- Persistir en servidor: requeriría modelo y endpoints nuevos.
- Ocultar la UI: perdería visibilidad del producto objetivo.
- Mezclar local y remoto por campo: más confuso sin contrato claro.