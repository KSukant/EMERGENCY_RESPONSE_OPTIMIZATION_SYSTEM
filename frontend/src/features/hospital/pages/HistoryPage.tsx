import { Link } from 'react-router';
import { useArrivalHistory } from '@/shared/api/hooks/use-hospital';
import { clock, day } from '@/shared/lib/time';
import { DeskShell } from '@/shared/ui/DeskShell';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { OpenRow } from '@/shared/ui/OpenRow';
import { Skeleton } from '@/shared/ui/Skeleton';
import { ui } from '@/shared/ui/strings';
import { hospital as t } from '../strings';

const at = (ms: number | null) => (ms === null ? t.past.missing : clock(ms));

export default function HistoryPage() {
  const { data, error, refetch } = useArrivalHistory();
  return (
    <DeskShell
      tone="band-ready"
      title={t.past.title}
      action={
        <Link to="/hospital" viewTransition className="inline-flex min-h-11 items-center font-semibold underline">
          {t.past.back}
        </Link>
      }
    >
      {error && <ErrorState message={error.message} onRetry={() => void refetch()} />}
      {!data && !error && <Skeleton lines={5} />}
      {data?.length === 0 && <EmptyState title={t.past.none}>{t.past.noneNext}</EmptyState>}
      {!!data?.length && <p className="title text-[4rem]">{t.past.count(data.length)}</p>}
      <ul className="list-field m-0 w-full list-none">
        {data?.map((p) => (
          <OpenRow
            key={p.caseId}
            head={
              <>
                <b className="block">{ui.patientLine(ui.caseType[p.type], p.sex, p.age)}</b>
                {p.arrivedAt && <span className="text-soft">{day(p.arrivedAt)}</span>}
              </>
            }
          >
            <dl className="m-0 grid grid-cols-3 gap-3">
              {(
                [
                  [t.past.alert, p.alertAt],
                  [t.past.ready, p.readyAt],
                  [t.past.arrival, p.arrivedAt],
                ] as const
              ).map(([label, ms]) => (
                <div key={label}>
                  <dt className="text-sm text-soft">{label}</dt>
                  <dd className="wide m-0 font-semibold">{at(ms)}</dd>
                </div>
              ))}
            </dl>
          </OpenRow>
        ))}
      </ul>
    </DeskShell>
  );
}
