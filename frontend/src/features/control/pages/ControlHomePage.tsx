import { useMyCases } from '@/shared/api/hooks/use-cases';
import { useAmbulances } from '@/shared/api/hooks/use-fleet';
import { minutes } from '@/shared/lib/time';
import { useNight } from '@/shared/lib/use-night';
import { useNow } from '@/shared/lib/use-now';
import { DeskShell } from '@/shared/ui/DeskShell';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Skeleton } from '@/shared/ui/Skeleton';
import { ui } from '@/shared/ui/strings';
import { control as t } from '../strings';

export default function ControlHomePage() {
  useNight();
  const cases = useMyCases();
  const ambulances = useAmbulances();
  const now = useNow(5000);
  const busy = new Set(cases.data?.map((c) => c.ambulanceId));
  // Most urgent first, then the longest waiting.
  const queue = [...(cases.data ?? [])].sort(
    (a, b) => Number(b.critical) - Number(a.critical) || a.times.new! - b.times.new!,
  );

  return (
    <DeskShell title={t.title}>
      <section>
        <h2 className="font-semibold text-soft">{t.cases}</h2>
        {cases.isLoading && <Skeleton />}
        {cases.error && <ErrorState message={cases.error.message} onRetry={() => void cases.refetch()} />}
        {cases.data?.length === 0 && <EmptyState title={t.none}>{t.noneBody}</EmptyState>}
        <ul className="m-0 list-none p-0">
          {queue.map((c) => {
            const eta = c.etaToPatient ?? c.etaToHospital;
            return (
              <li key={c.id} className="grid grid-cols-[1fr_auto] gap-x-3 border-t-[1.5px] border-line py-3">
                <b className="break-words">
                  {ui.caseType[c.type]}
                  {c.critical && `, ${t.critical}`}
                  {!c.verified && `, ${t.unverified}`}
                </b>
                <span className="wide font-bold">{eta === null ? '' : `${minutes(eta)} min`}</span>
                <small className="col-span-2 text-sm break-words text-soft">
                  {ui.state[c.state]}. {c.address}
                </small>
              </li>
            );
          })}
        </ul>
      </section>
      <section>
        <h2 className="font-semibold text-soft">{t.ambulances}</h2>
        {ambulances.isLoading && <Skeleton />}
        {ambulances.error && (
          <ErrorState message={ambulances.error.message} onRetry={() => void ambulances.refetch()} />
        )}
        <ul className="m-0 list-none p-0">
          {ambulances.data?.map((a) => (
            <li key={a.id} className="flex justify-between gap-3 border-t-[1.5px] border-line py-2.5">
              <span className="break-words">{t.ambulance(a.number, a.driverName, a.type)}</span>
              <span className="shrink-0 text-soft">
                {!a.onDuty
                  ? t.status.off
                  : now - a.lastSeenAt > 60_000
                    ? t.status.old
                    : busy.has(a.id)
                      ? t.status.busy
                      : t.status.free}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </DeskShell>
  );
}
