import { Navigate, Outlet } from 'react-router-dom';
import { Spinner } from '@/components/ui/spinner';
import { useAuthHydrated } from '@/hooks/useSessionSync';
import { useAuthStore } from '@/store/auth';
import { ROUTES } from '../route-paths';

export default function ProtectedRoute() {
  const hydrated = useAuthHydrated();
  const isAuthed = useAuthStore((state) => state.isAuthed());
  const user = useAuthStore((state) => state.user);
  const userSyncing = useAuthStore((state) => state.userSyncing);

  if (!hydrated || (userSyncing && !user)) {
    return (
      <div className="grid min-h-svh place-items-center bg-background text-foreground" role="status" aria-label="Comprobando sesión">
        <Spinner className="size-6" />
      </div>
    );
  }
  if (!isAuthed) return <Navigate to={ROUTES.login} replace />;
  return <Outlet />;
}
