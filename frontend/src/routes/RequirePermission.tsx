import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/store';
import { Alert, Box } from '@mui/material';

interface Props { permissions: string[]; mode?: 'all' | 'any'; fallback?: 'redirect' | 'alert' }

export function RequirePermission({ permissions, mode = 'any', fallback = 'alert' }: Props) {
  const owned = useAuthStore((s) => s.user?.permissions ?? []);
  const ok = mode === 'all'
    ? permissions.every((p) => owned.includes(p))
    : permissions.some((p)  => owned.includes(p));

  if (ok) return <Outlet />;
  if (fallback === 'redirect') return <Navigate to="/" replace />;
  return (
    <Box sx={{ p: 3 }}>
      <Alert severity="warning">You do not have permission to view this page.</Alert>
    </Box>
  );
}
