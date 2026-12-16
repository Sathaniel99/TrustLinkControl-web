# ADR-001 — Zustand con persistencia en `localStorage`

- **Estado:** Aceptada
- **Fecha:** 2026-12-15
- **Ámbito:** `TrustLinkControl-web`

## Contexto

El panel necesita estado de sesión, dispositivo seleccionado, preferencias y un estado familiar de vista previa sin backend propio. El proyecto ya usa React + Vite y no tiene SSR.

## Decisión

Usar **Zustand** (`create` + `persist`) para stores pequeños (`auth`, `devices`, `family`, `theme`) y `localStorage` para preferencias puntuales (`usePersistentState`, layout de escritorio).

## Consecuencias

**Positivas**
- Código simple, sin boilerplate de Redux.
- Persistencia automática por store.
- Fácil lectura desde hooks y servicios.

**Negativas / riesgos**
- Tokens y datos sensibles quedan en `localStorage`.
- No hay sincronización entre pestañas.
- Lógica de migración/limpieza queda repartida.

## Alternativas consideradas

- React Context puro: suficiente para estado pequeño, pero peor para persistencia/selectores.
- Redux Toolkit: más estructura, excesivo para este tamaño.
- IndexedDB: mejor para blobs, innecesario para el estado actual.