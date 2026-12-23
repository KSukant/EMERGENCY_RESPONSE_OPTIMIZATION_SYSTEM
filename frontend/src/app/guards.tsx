import { Navigate, Outlet, useLocation } from 'react-router';
import type { Role } from '@/shared/api/contract';
import { restoreSession, useSession } from '@/shared/api/hooks/use-session';
import { ErrorState } from '@/shared/ui/ErrorState';
import { ui } from '@/shared/ui/strings';
import { homeFor, rememberReturn } from '@/shared/lib/routes';
import { Skeleton } from '@/shared/ui/Skeleton';

export function RequireRole({ role }: { role: Role }) {
  const { status, user, left, trouble } = useSession();
  const { pathname } = useLocation();
  if (status === 'unknown') {
    return trouble ? (
      <ErrorState message={ui.unreachable} onRetry={() => void restoreSession()} />
    ) : (
      <Skeleton lines={5} />
    );
  }
  if (!user) {
    if (!left) rememberReturn(pathname);
    return <Navigate to="/" replace />;
  }
  return user.role === role ? <Outlet /> : <Navigate to={homeFor[user.role]} replace />;
}
