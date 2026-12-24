import { Link, useNavigate } from 'react-router';
import { useLogout, useSession } from '@/shared/api/hooks/use-session';
import { OPEN_PORTALS } from '@/shared/lib/login-mode';
import { Button } from './Button';
import { ui } from './strings';

/** "Portals" while portals are open, "Log out" when there is a login. Cases keep running either way. */
export function LeaveButton() {
  const signedIn = useSession((s) => !!s.user);
  const logout = useLogout();
  const navigate = useNavigate();
  if (!signedIn) return null;
  if (OPEN_PORTALS) {
    return (
      <Link
        to="/"
        viewTransition
        className="inline-flex min-h-11 items-center rounded-[10px] border-[1.5px] border-field px-4 font-bold"
      >
        {ui.portals}
      </Link>
    );
  }
  return (
    <Button onClick={() => void logout().then(() => navigate('/', { viewTransition: true }))}>{ui.logout}</Button>
  );
}
