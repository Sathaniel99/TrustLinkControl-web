# Descripción de negocio del panel web

> **Última verificación:** 2026-12-26

## Problema

Un tutor necesita un único lugar desde el que explicar a la familia cómo se usa
el teléfono, ver el estado de los dispositivos vinculados y acceder a lo que el
dispositivo informa (archivos, cámara, ubicación…). El operador del servicio
necesita, además, administrar cuentas y dispositivos sin perder trazabilidad
cuando revisa un dispositivo marcado como de menor.

## Propuesta de valor específica de esta app

- **Transparencia:** el emparejamiento se explica en `PairingDialog` con tres
  pasos y la televisión de que «no hay acceso oculto; los permisos pueden
  revisarse o revocarse».
- **Una sola experiencia responsive:** la misma barra lateral y cabecera para
  resumen, dispositivos, tiempo, internet, almacenamiento, actividad y perfil.
- **Escritorio familiar:** ventanas movibles y redimensionables que agrupan
  cada capacidad del dispositivo; cámara, transmisión y micrófono son
  exclusivas para no liberar capturadores mientras otra las usa.
- **Datos distinguibles:** lo que viene de la APK se muestra como real; lo que
  solo decide el panel se muestra como vista previa o se guarda en local.
- **Supervisión auditada:** el administrador entra al escritorio con un banner
  de motivo/caducidad y una acción explícita de finalización.

## Actores

| Actor | Qué hace en la web |
|---|---|
| Visitante | Ve la landing, abre diálogos de login/registro, descarga la APK. |
| Tutor (`role: usuario`) | Gestiona sus dispositivos, sesiones, archivos y actividad familiar. |
| Administrador (`role: admin`) | Accede a `/admin` y, con sesión auditada, a dispositivos de menores. |
| Menor (indirecto) | Es el titular del dispositivo; no inicia sesión en el panel. |
| APK (no humana) | Ejecuta los comandos y emite eventos; el panel es su interfaz. |

## Alcance

- Landing, registro/login y logout, perfil y Parent ID.
- Panel familiar y escritorio del dispositivo con nueve aplicaciones.
- HTTP y WebSocket contra el servidor; reproducir medios WebRTC y archivos.
- Panel de administración completo (siete secciones).
- Persistencia local de sesión, selección, preferencias y estado familiar.

## Fuera de alcance

- Ejecutar comandos Android o decidir permisos en el teléfono (es de la APK).
- Autorizar accesos o emitir JWT (es del servidor).
- Aplicar límites de tiempo, filtros web o solicitudes al dispositivo.
- Facturación o pasarela de pago del Plan Pro.
- Gestión multiplayer de miembros con backend.
- Cliente de escritorio Tauri (`client_pc/`) y nube (`Cloud_server/`).

## Relación con los mockups y la visión de ecosistema

La visión de negocio común está en [DOCUMENTACION](../../../DOCUMENTACION/00_indice.md).
Los mockups de diseño viven en la APK (`../../TrustLinkControl-APK/doc/mockups/`);
el panel web no tiene imágenes binarias de arquitectura en esta documentación.

## Capacidades por superficie

| Superficie | Estado real | Detalle |
|---|---|---|
| Landing y auth | Implementado | Login/registro reales; formulario de contacto guarda comentarios en el servidor (`POST /api/landing/comments`, S-B18), sin publicarlos ni enviar correos. |
| Panel familiar | Implementado/Parcial | Datos reales de uso y almacenamiento; reglas familiares locales. |
| Escritorio | Implementado | Nueve aplicaciones, ventanas y preferencias persistentes. |
| WebRTC | Implementado | Cámara, pantalla y micro con ICE del servidor y watchdog. |
| Administración | Implementado | Siete páginas con CRUD y base de datos. |
| Plan Pro / miembros | Planificado | UI y toasts; sin backend. |
| Tiempo/Web efectivos | Brecha | Controles guardados en `localStorage`, no aplicados al teléfono. |
