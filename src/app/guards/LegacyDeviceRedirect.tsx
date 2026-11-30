import { Navigate, useParams } from 'react-router-dom';

/** Compatibilidad con las URLs antiguas `/device/:id`. */
export default function LegacyDeviceRedirect() {
  const { id } = useParams<{ id: string }>();
  return <Navigate to={`/dashboard/device/${id}`} replace />;
}
