import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { leavePortal, useDemoLogin, useSession } from '@/shared/api/hooks/use-session';
import { OPEN_PORTALS } from '@/shared/lib/login-mode';
import { rememberReturn, takeReturn } from '@/shared/lib/routes';
import { AmbulanceIcon } from '@/shared/ui/icons';
import { EmergencyFooter } from '@/shared/ui/EmergencyFooter';
import { Sheet } from '@/shared/ui/Sheet';
import { toast } from '@/shared/ui/toast-store';
import { Doors, type Door } from '../components/Doors';
import { LoginForm } from '../components/LoginForm';
import '../front.css';
import { auth } from '../strings';

/** The front page: five doors and one red button. */
export default function LoginPage() {
  const { user, restored } = useSession();
  const navigate = useNavigate();
  const { mutate: signIn } = useDemoLogin();
  const [door, setDoor] = useState<Door | null>(null);
  const [waitUntil, setWaitUntil] = useState(0);
  const entering = useRef(false);
  // With a login, someone already signed in goes straight home; a fresh login is routed by the form.
  const [before] = useState(user);
  const arrived = OPEN_PORTALS ? null : (before ?? (restored ? user : null));

  // Open portals: being here means the tab has left its portal.
  useEffect(() => {
    if (OPEN_PORTALS && user && !entering.current) leavePortal();
  }, [user]);

  const open = (next: Door) => {
    setDoor(next);
    if (!OPEN_PORTALS) {
      if (next.id === 'admin') rememberReturn(next.path);
      return;
    }
    entering.current = true;
    document.documentElement.dataset.door = next.colour;
    signIn(next.role, {
      onSuccess: () => void navigate(next.path, { viewTransition: true }),
      onError: (e) => {
        entering.current = false;
        setDoor(null);
        toast(e.message);
      },
    });
  };

  if (arrived) return <Navigate to={takeReturn(arrived.role)} replace />;

  return (
    <main className="front">
      <div className="front-intro">
        <b className="text-[1.375rem] font-extrabold [font-stretch:125%]">{auth.mark}</b>
        <h1>{auth.headline}</h1>
        <EmergencyFooter className="mt-auto pb-3" />
        <button type="button" className="front-sos vt-need" onClick={() => navigate('/sos', { viewTransition: true })}>
          <AmbulanceIcon />
          <span>
            <b>{auth.sos}</b>
            <small>{auth.sosNote}</small>
          </span>
        </button>
      </div>
      <Doors opening={door?.id ?? null} onOpen={open} />
      {!OPEN_PORTALS && (
        <Sheet
          open={!!door}
          title={door ? auth.loginTitle(auth.doors[door.id].name) : ''}
          onClose={() => setDoor(null)}
        >
          {door && <LoginForm key={door.id} role={door.role} waitUntil={waitUntil} onWait={setWaitUntil} />}
        </Sheet>
      )}
    </main>
  );
}
