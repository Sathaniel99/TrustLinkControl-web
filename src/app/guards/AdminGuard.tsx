import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/store/auth';

/** El panel de administración solo se abre con una cuenta con role=admin. */
export default function AdminGuard() {
  const user = useAuthStore((state) => state.user);
  if (!user || user.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}
