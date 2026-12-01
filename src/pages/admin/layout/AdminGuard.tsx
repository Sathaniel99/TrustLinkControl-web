import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/store/auth';
import { DASHBOARD_SECTION_PATHS } from '@/app/route-paths';

/** El panel de administración solo se abre con una cuenta con role=admin. */
export default function AdminGuard() {
  const user = useAuthStore((state) => state.user);
  if (!user || user.role !== 'admin') return <Navigate to={DASHBOARD_SECTION_PATHS.overview} replace />;
  return <Outlet />;
}
