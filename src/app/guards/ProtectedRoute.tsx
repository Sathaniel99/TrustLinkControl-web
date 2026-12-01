import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/store/auth';
import { ROUTES } from '../route-paths';

export default function ProtectedRoute() {
  const token = useAuthStore((state) => state.token);
  if (!token) return <Navigate to={ROUTES.login} replace />;
  return <Outlet />;
}
