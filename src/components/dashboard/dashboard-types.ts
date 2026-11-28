export type DashboardSection = 'overview' | 'devices' | 'time' | 'web' | 'storage' | 'activity';
export type DashboardRouteId = DashboardSection | 'profile' | 'device';

export type SectionDetail = {
  title: string;
  subtitle: string;
  eyebrow: string;
  description: string;
  path: string;
};

/** Single source of truth for the dashboard template: topbar, sidebar and page headers. */
export const sectionDetails: Record<DashboardRouteId, SectionDetail> = {
  overview: {
    title: 'Resumen familiar',
    subtitle: 'Vista general del bienestar digital',
    eyebrow: 'PANEL FAMILIAR',
    description: 'Así va el bienestar digital de tu familia hoy.',
    path: '/dashboard',
  },
  devices: {
    title: 'Dispositivos',
    subtitle: 'Estado y controles de los teléfonos vinculados',
    eyebrow: 'DISPOSITIVOS',
    description: 'Estado, permisos y controles disponibles para cada dispositivo.',
    path: '/dashboard/devices',
  },
  time: {
    title: 'Tiempo y rutinas',
    subtitle: 'Límites y horarios para un uso equilibrado',
    eyebrow: 'BIENESTAR DIGITAL',
    description: 'Crea hábitos equilibrados con límites claros y pausas programadas.',
    path: '/dashboard/time',
  },
  web: {
    title: 'Internet y apps',
    subtitle: 'Filtros y reglas de contenido',
    eyebrow: 'PROTECCIÓN DIGITAL',
    description: 'Filtros apropiados para la edad, límites por categoría y solicitudes transparentes.',
    path: '/dashboard/web',
  },
  storage: {
    title: 'Almacenamiento',
    subtitle: 'Archivos multimedia compartidos',
    eyebrow: 'ARCHIVOS DEL TELÉFONO',
    description: 'Explora el resumen de imágenes, vídeos y audio compartidos con la familia.',
    path: '/dashboard/storage',
  },
  activity: {
    title: 'Actividad reciente',
    subtitle: 'Un registro claro de cambios y permisos',
    eyebrow: 'TRANSPARENCIA',
    description: 'Cambios de reglas y eventos visibles para la familia.',
    path: '/dashboard/activity',
  },
  profile: {
    title: 'Perfil',
    subtitle: 'Cuenta maestra y Parent ID',
    eyebrow: 'CUENTA MAESTRA',
    description: 'Datos asociados a tu cuenta padre y clave de vinculación.',
    path: '/dashboard/profile',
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
