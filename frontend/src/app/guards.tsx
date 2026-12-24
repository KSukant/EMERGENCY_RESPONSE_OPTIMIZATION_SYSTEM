import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import type { Role } from '@/shared/api/contract';
import { restoreSession, useDemoLogin, useSession } from '@/shared/api/hooks/use-session';
import { ErrorState } from '@/shared/ui/ErrorState';
import { ui } from '@/shared/ui/strings';
import { OPEN_PORTALS } from '@/shared/lib/login-mode';
import { homeFor, rememberReturn } from '@/shared/lib/routes';
import { Skeleton } from '@/shared/ui/Skeleton';

export function RequireRole({ role }: { role: Role }) {
  const { status, user, left, trouble } = useSession();
  const { pathname } = useLocation();
  const { mutate: enter, isPending, error } = useDemoLogin();
  // With open portals the address is enough: the tab takes that role and stays on the page.
  const switching = OPEN_PORTALS && status !== 'unknown' && user?.role !== role;
  useEffect(() => {
    if (switching && !isPending) enter(role);
    // only a change of role starts it, so a failure does not loop
  }, [switching, role, enter]); // eslint-disable-line react-hooks/exhaustive-deps

  if (status === 'unknown') {
    return trouble ? (
      <ErrorState message={ui.unreachable} onRetry={() => void restoreSession()} />
    ) : (
      <Skeleton lines={5} />
    );
  }
  if (OPEN_PORTALS) {
    if (!switching) return <Outlet />;
    return error ? <ErrorState message={error.message} onRetry={() => enter(role)} /> : <Skeleton lines={5} />;
  }
  if (!user) {
    if (!left) rememberReturn(pathname);
    return <Navigate to="/" replace />;
  }
  return user.role === role ? <Outlet /> : <Navigate to={homeFor[user.role]} replace />;
}
