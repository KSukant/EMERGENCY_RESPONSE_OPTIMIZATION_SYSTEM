import { Pause, Play } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router';
import type { Role } from '@/shared/api/contract';
import { useSession } from '@/shared/api/hooks/use-session';
import { takeReturn } from '@/shared/lib/routes';
import { EmergencyFooter } from '@/shared/ui/EmergencyFooter';
import { IconButton } from '@/shared/ui/IconButton';
import { EmergencyButton } from '../components/EmergencyButton';
import { RolePicker } from '../components/RolePicker';
import { useCity } from '../hooks/use-city';
import '../login.css';
import { auth } from '../strings';

const Poster = lazy(() => import('../components/Poster'));

export default function LoginPage() {
  const { user, restored } = useSession();
  const [role, setRole] = useState<Role | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const city = useCity(stage, panel, role);
  // Someone who was already logged in goes straight home; a fresh login is routed by the form.
  const [before] = useState(user);
  const arrived = before ?? (restored ? user : null);

  useEffect(() => {
    document.documentElement.classList.toggle('night', role === 'control');
    return () => document.documentElement.classList.remove('night');
  }, [role]);

  useEffect(() => {
    if (!role || !matchMedia('(pointer: fine)').matches) return;
    const id = setTimeout(() => document.getElementById(`phone-${role}`)?.focus({ preventScroll: true }), 60);
    return () => clearTimeout(id);
  }, [role]);

  if (arrived) return <Navigate to={takeReturn(arrived.role)} replace />;

  return (
    <div className="login">
      <aside aria-label={auth.city}>
        <div ref={stage} className="login-stage" role="img" aria-label={auth.sceneLabel}>
          {city.failed && (
            <Suspense>
              <Poster />
            </Suspense>
          )}
        </div>
        <div className="login-under">
          {!city.failed && (
            <IconButton label={city.playing ? auth.pause : auth.play} onClick={city.toggle}>
              {city.playing ? (
                <Pause size={16} fill="currentColor" strokeWidth={1} aria-hidden />
              ) : (
                <Play size={16} fill="currentColor" strokeWidth={1} aria-hidden />
              )}
            </IconButton>
          )}
          <span>{auth.city}</span>
        </div>
      </aside>
      <main ref={panel} className="login-panel">
        <div className="login-mark">{auth.mark}</div>
        <h1>{auth.headline}</h1>
        <EmergencyButton />
        <h2>{auth.loginAs}</h2>
        <RolePicker role={role} onPick={setRole} />
        <EmergencyFooter className="mt-auto pt-3.5" />
      </main>
    </div>
  );
}
