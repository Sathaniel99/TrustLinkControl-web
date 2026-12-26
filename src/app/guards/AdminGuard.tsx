import { Navigate, Outlet } from 'react-router-dom';
import { Spinner } from '@/components/ui/spinner';
import { useAuthHydrated } from '@/hooks/useSessionSync';
import { useAuthStore } from '@/store/auth';
import { DASHBOARD_SECTION_PATHS } from '../route-paths';

/** El panel de administración solo se abre con una cuenta con role=admin. */
export default function AdminGuard() {
  const hydrated = useAuthHydrated();
  const user = useAuthStore((state) => state.user);
  const userSyncing = useAuthStore((state) => state.userSyncing);

  if (!hydrated || (userSyncing && !user)) {
    return (
      <div className="grid min-h-svh place-items-center bg-background text-foreground" role="status" aria-label="Comprobando permisos">
        <Spinner className="size-6" />
      </div>
    );
  }
  if (!user || user.role !== 'admin') return <Navigate to={DASHBOARD_SECTION_PATHS.overview} replace />;
  return <Outlet />;
}
