import type { Case } from '@/shared/api/contract';
import { useMyCases } from '@/shared/api/hooks/use-cases';
import { clock, day, isToday } from '@/shared/lib/time';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageShell } from '@/shared/ui/PageShell';
import { Skeleton } from '@/shared/ui/Skeleton';
import { ui } from '@/shared/ui/strings';
import { Timeline } from '@/shared/ui/Timeline';
import { driver } from '../strings';

const t = driver.log;
const STEPS = [
  'new',
  'to_patient',
  'with_patient',
  'to_hospital',
  'handed_over',
  'closed',
  'cancelled',
] as const;

function Trip({ c }: { c: Case }) {
  const items = STEPS.flatMap((s) => (c.times[s] ? [{ id: s, at: c.times[s]!, text: ui.state[s] }] : []));
  return (
    <li className="grid gap-1 border-t-[1.5px] border-line py-3">
      <h3 className="wide text-lg font-semibold">
        {ui.caseType[c.type]}, {day(c.times.new!)} {clock(c.times.new!)}
      </h3>
      <p className="break-words text-soft">{c.address}</p>
      <Timeline items={items} />
    </li>
  );
}

export default function DriverHistoryPage() {
  const cases = useMyCases();
  const all = cases.data ?? [];
  const groups = [
    { title: t.today, list: all.filter((c) => isToday(c.times.new!)), none: t.noneToday },
    { title: t.past, list: all.filter((c) => !isToday(c.times.new!)), none: t.none },
  ];
  return (
    <PageShell back="/driver" title={t.title}>
      {cases.isLoading && <Skeleton />}
      {cases.error && <ErrorState message={cases.error.message} onRetry={() => void cases.refetch()} />}
      {cases.data &&
        groups.map((g) => (
          <section key={g.title}>
            <h2 className="font-semibold">{g.title}</h2>
            {g.list.length === 0 ? (
              <EmptyState title={g.none} />
            ) : (
              <ul className="m-0 list-none p-0">
                {g.list.map((c) => (
                  <Trip key={c.id} c={c} />
                ))}
              </ul>
            )}
          </section>
        ))}
    </PageShell>
  );
}
