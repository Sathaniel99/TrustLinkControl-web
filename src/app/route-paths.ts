export const ROUTES = {
  home: '/',
  login: '/login',
  register: '/register',
  termsConditions: '/terms-conditions',
} as const;

export const DASHBOARD_SECTION_PATHS = {
  overview: '/dashboard',
  devices: '/dashboard/devices',
  time: '/dashboard/time',
  web: '/dashboard/web',
  profile: '/dashboard/profile',
  storage: '/dashboard/storage',
  activity: '/dashboard/activity',
  device: (id: string) => `/dashboard/device/${id}`,
} as const;

export const ADMIN_ROUTES = {
  admin: '/admin',
  adminUsers: '/admin/users',
  adminDevices: '/admin/devices',
  adminSessions: '/admin/sessions',
  adminAudit: '/admin/audit',
  adminConfig: '/admin/config',
  adminDatabase: '/admin/database',
} as const;