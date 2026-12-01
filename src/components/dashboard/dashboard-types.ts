import { DASHBOARD_SECTION_PATHS, ROUTES } from '@/app/route-paths';
import type { DashboardRouteId, DashboardSection, SectionDetail } from '@/types/dashboard';

export type { DashboardRouteId, DashboardSection, SectionDetail } from '@/types/dashboard';

/** Single source of truth for the dashboard template: topbar, sidebar and page headers. */
export const sectionDetails: Record<DashboardRouteId, SectionDetail> = {
  home: {
    title: '',
    subtitle: '',
    eyebrow: '',
    description: '',
    path: ROUTES.home,
  },
  overview: {
    title: 'Resumen familiar',
    subtitle: 'Vista general del bienestar digital',
    eyebrow: 'PANEL FAMILIAR',
    description: 'Así va el bienestar digital de tu familia hoy.',
    path: DASHBOARD_SECTION_PATHS.overview,
  },
  devices: {
    title: 'Dispositivos',
    subtitle: 'Estado y controles de los teléfonos vinculados',
    eyebrow: 'DISPOSITIVOS',
    description: 'Estado, permisos y controles disponibles para cada dispositivo.',
    path: DASHBOARD_SECTION_PATHS.devices,
  },
  time: {
    title: 'Tiempo y rutinas',
    subtitle: 'Límites y horarios para un uso equilibrado',
    eyebrow: 'BIENESTAR DIGITAL',
    description: 'Crea hábitos equilibrados con límites claros y pausas programadas.',
    path: DASHBOARD_SECTION_PATHS.time,
  },
  web: {
    title: 'Internet y apps',
    subtitle: 'Filtros y reglas de contenido',
    eyebrow: 'PROTECCIÓN DIGITAL',
    description: 'Filtros apropiados para la edad, límites por categoría y solicitudes transparentes.',
    path: DASHBOARD_SECTION_PATHS.web,
  },
  storage: {
    title: 'Almacenamiento',
    subtitle: 'Archivos multimedia compartidos',
    eyebrow: 'ARCHIVOS DEL TELÉFONO',
    description: 'Explora el resumen de imágenes, vídeos y audio compartidos con la familia.',
    path: DASHBOARD_SECTION_PATHS.storage,
  },
  activity: {
    title: 'Actividad reciente',
    subtitle: 'Un registro claro de cambios y permisos',
    eyebrow: 'TRANSPARENCIA',
    description: 'Cambios de reglas y eventos visibles para la familia.',
    path: DASHBOARD_SECTION_PATHS.activity,
  },
  profile: {
    title: 'Perfil',
    subtitle: 'Cuenta maestra y Parent ID',
    eyebrow: 'CUENTA MAESTRA',
    description: 'Datos asociados a tu cuenta padre y clave de vinculación.',
    path: DASHBOARD_SECTION_PATHS.profile,
  },
  device: {
    title: 'Dispositivo',
    subtitle: 'Detalle, control y permisos del teléfono',
    eyebrow: 'DISPOSITIVO VINCULADO',
    description: 'Información y módulos disponibles para este teléfono.',
    path: '/dashboard/device/:id',
  },
};

export const navigationSections: DashboardSection[] = [
  'overview',
  'devices',
  'time',
  'web',
  'storage',
  'activity',
];

export function routeToSection(pathname: string): DashboardRouteId {
  if (pathname.startsWith('/dashboard/device/')) return 'device';
  if (pathname.startsWith('/dashboard/profile')) return 'profile';
  const match = navigationSections.find((section) => pathname.startsWith(sectionDetails[section].path));
  return match ?? 'overview';
}
