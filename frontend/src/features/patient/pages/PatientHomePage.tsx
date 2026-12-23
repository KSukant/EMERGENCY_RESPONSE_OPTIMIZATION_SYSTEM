import { useEffect } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { useMyCases } from '@/shared/api/hooks/use-cases';
import { useRefreshMe, useSession } from '@/shared/api/hooks/use-session';
import { day } from '@/shared/lib/time';
import { Badge } from '@/shared/ui/Badge';
import { BigActionButton } from '@/shared/ui/BigActionButton';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { AmbulanceIcon } from '@/shared/ui/icons';
import { PageShell } from '@/shared/ui/PageShell';
import { Skeleton } from '@/shared/ui/Skeleton';
import { ui } from '@/shared/ui/strings';
import { patient as t } from '../strings';

const OPEN = [
  'new',
  'finding_ambulance',
  'offered',
  'to_patient',
  'with_patient',
  'to_hospital',
  'handed_over',
];

export default function PatientHomePage() {
  const user = useSession((s) => s.user)!;
  const cases = useMyCases();
  const navigate = useNavigate();
  const { mutate: refresh } = useRefreshMe();
  useEffect(() => refresh(), [refresh]);

  const open = cases.data?.find((c) => OPEN.includes(c.state));
  if (open) return <Navigate to={`/patient/case/${open.id}`} replace />;
  const last = cases.data?.[0];

  return (
    <PageShell
      title={t.home.title(user.name)}
      action={
        <Link to="/patient/profile" className="inline-flex min-h-11 items-center font-semibold underline">
          {t.home.profile}
        </Link>
      }
    >
      <Badge kind={user.badge} />
      <BigActionButton
        look="need"
        icon={<AmbulanceIcon />}
        hint={t.home.sosHint}
        className="min-h-32"
        onClick={() => navigate('/sos', { state: { personId: 'self' } })}
      >
        {t.home.sos}
      </BigActionButton>
      {user.savedPeople.length > 0 && (
        <section className="grid gap-2">
          <h2 className="font-semibold">{t.home.forWho}</h2>
          <div className="grid gap-2">
            {user.savedPeople.map((p) => (
              <Button
                key={p.id}
                onClick={() => navigate('/sos', { state: { personId: p.id } })}
                className="justify-between"
              >
                <span className="break-all">{p.name}</span>
                <span className="font-normal text-soft">{t.profile.relation[p.relation]}</span>
              </Button>
            ))}
          </div>
        </section>
      )}
      {cases.error && <ErrorState message={cases.error.message} onRetry={() => void cases.refetch()} />}
      {cases.isLoading && <Skeleton />}
      {cases.data && !last && <EmptyState title={t.home.none}>{t.home.noneBody}</EmptyState>}
      {last && (
        <section className="border-t-[1.5px] border-line pt-3">
          <h2 className="font-semibold">{t.home.last}</h2>
          <p>
            {ui.caseType[last.type]}, {day(last.times.new!)}: {ui.state[last.state]}
          </p>
          <Link to="/patient/history" className="inline-flex min-h-11 items-center font-semibold underline">
            {t.home.history}
          </Link>
        </section>
      )}
    </PageShell>
  );
}
