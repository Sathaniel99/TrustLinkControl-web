import { Navigate, Outlet } from 'react-router-dom';
import { Spinner } from '@/components/ui/spinner';
import { useAuthHydrated } from '@/hooks/useSessionSync';
import { useAuthStore } from '@/store/auth';
import { ROUTES } from '../route-paths';

export default function ProtectedRoute() {
  const hydrated = useAuthHydrated();
  const isAuthed = useAuthStore((state) => state.isAuthed());
  const refreshToken = useAuthStore((state) => state.refreshToken);
  const user = useAuthStore((state) => state.user);
  const userSyncing = useAuthStore((state) => state.userSyncing);

  // Un access caducado con refresh token vigente no es logout: `useSessionSync`
  // lo renueva sin redirigir. Si el refresh falla de forma definitiva,
  // `terminateSession` limpia `refreshToken` y entonces sí se redirige.
  const restoringSession = !isAuthed && !!refreshToken;

  if (!hydrated || (userSyncing && !user) || restoringSession) {
    return (
      <div className="grid min-h-svh place-items-center bg-background text-foreground" role="status" aria-label="Comprobando sesión">
        <Spinner className="size-6" />
      </div>
    );
  }
  if (!isAuthed) return <Navigate to={ROUTES.login} replace />;
  return <Outlet />;
}
