import { Navigate, useParams } from 'react-router-dom';
import { DASHBOARD_SECTION_PATHS } from '../route-paths';

/** Compatibilidad con las URLs antiguas `/device/:id`. */
export default function LegacyDeviceRedirect() {
  const { id } = useParams<{ id: string }>();
  return <Navigate to={DASHBOARD_SECTION_PATHS.device(id as string)} replace />;
}