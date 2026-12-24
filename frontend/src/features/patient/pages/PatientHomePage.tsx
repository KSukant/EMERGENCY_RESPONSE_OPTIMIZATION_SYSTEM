import { ChevronRight, CircleUserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { useMyCases } from '@/shared/api/hooks/use-cases';
import { useRefreshMe, useSession } from '@/shared/api/hooks/use-session';
import { day } from '@/shared/lib/time';
import { Badge } from '@/shared/ui/Badge';
import { ErrorState } from '@/shared/ui/ErrorState';
import { AmbulanceIcon } from '@/shared/ui/icons';
import { PageShell } from '@/shared/ui/PageShell';
import { ui } from '@/shared/ui/strings';
import { PersonChoice } from '../components/PersonChoice';
import { patient as t } from '../strings';
import '../patient.css';

const OPEN = [
  'new',
  'finding_ambulance',
  'offered',
  'to_patient',
  'with_patient',
  'to_hospital',
  'handed_over',
];

const row = 'flex min-h-16 items-center gap-3 border-t-[1.5px] border-line py-3';

export default function PatientHomePage() {
  const user = useSession((s) => s.user)!;
  const cases = useMyCases();
  const navigate = useNavigate();
  const { mutate: refresh } = useRefreshMe();
  const [personId, setPersonId] = useState(user.savedPeople[0]?.id);
  useEffect(() => refresh(), [refresh]);

  const open = cases.data?.find((c) => OPEN.includes(c.state));
  if (open) return <Navigate to={`/patient/case/${open.id}`} replace />;
  const last = cases.data?.[0];
  const person = user.savedPeople.find((p) => p.id === personId);
  const forOther = person && person.relation !== 'self';

  return (
    <PageShell flush split>
      <h1 className="sr-only">{t.home.title(user.name)}</h1>
      <button
        type="button"
        className="sos-field vt-need door-land"
        onClick={() => navigate('/sos', { state: { personId }, viewTransition: true })}
      >
        <AmbulanceIcon />
        <b>{t.home.sos}</b>
        <span>{forOther ? t.home.sosFor(person.name) : t.home.sosHint}</span>
      </button>
      <div className="home-side">
        {user.savedPeople.length > 1 && (
          <PersonChoice people={user.savedPeople} chosen={personId} onChoose={setPersonId} />
        )}
        <div className="mt-auto grid">
          {cases.error && <ErrorState message={cases.error.message} onRetry={() => void cases.refetch()} />}
          {last && (
            <Link to="/patient/history" viewTransition className={row}>
              <span className="flex-1 leading-snug">
                <b className="block font-semibold">{t.home.last}</b>
                <span className="text-soft">
                  {ui.caseType[last.type]}, {day(last.times.new!)}
                </span>
              </span>
              <ChevronRight size={20} aria-hidden />
            </Link>
          )}
          {cases.data && !last && <p className={row}>{t.home.noneBody}</p>}
          <Link to="/patient/profile" viewTransition className={row}>
            <CircleUserRound size={32} strokeWidth={1.6} aria-hidden />
            <span className="flex-1 leading-snug">
              <b className="block font-semibold">{user.name}</b>
              <span className="text-soft">{t.home.profile}</span>
            </span>
            <Badge kind={user.badge} />
            <ChevronRight size={20} aria-hidden />
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
