import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store';
import { LoadingState } from '@/components/common/LoadingState';

export function PrivateRoute() {
  const { user, initialised } = useAuthStore();
  const location = useLocation();

  if (!initialised) return <LoadingState label="Restoring session…" />;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  return <Outlet />;
}
