import { ROUTES } from '@/app/route-paths';

/** Navegación dura a /login, respetando el BASE_URL del despliegue (p. ej. GitHub Pages). */
export function goToLogin(): void {
  if (window.location.pathname.endsWith(ROUTES.login)) return;
  const base = import.meta.env.BASE_URL || '/';
  window.location.assign(`${base.replace(/\/$/, '')}${ROUTES.login}`);
}
