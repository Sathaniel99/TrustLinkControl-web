export const ROUTES = {
  login: '/login',
  register: '/register',
  dashboard: '/dashboard',
  profile: '/dashboard/profile',
  device: (id: string) => `/dashboard/device/${id}`,
  admin: '/admin',
  adminUsers: '/admin/users',
  adminDevices: '/admin/devices',
  adminSessions: '/admin/sessions',
  adminAudit: '/admin/audit',
  adminConfig: '/admin/config',
  adminDatabase: '/admin/database',
} as const;

export const DASHBOARD_SECTION_PATHS = {
  overview: '/dashboard',
  devices: '/dashboard/devices',
  time: '/dashboard/time',
  web: '/dashboard/web',
  storage: '/dashboard/storage',
  activity: '/dashboard/activity',
} as const;
