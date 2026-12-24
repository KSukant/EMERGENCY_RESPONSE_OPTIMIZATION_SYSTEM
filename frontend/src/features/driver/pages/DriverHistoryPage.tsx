import type { Case } from '@/shared/api/contract';
import { useMyCases } from '@/shared/api/hooks/use-cases';
import { clock, day, isToday } from '@/shared/lib/time';
import { ErrorState } from '@/shared/ui/ErrorState';
import { OpenRow } from '@/shared/ui/OpenRow';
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
  const took = [
    c.took?.drive && t.toPatient(c.took.drive),
    c.took?.hospital && t.toHospital(c.took.hospital),
  ].filter(Boolean);
  return (
    <OpenRow
      head={
        <>
          <b className="block text-lg">{ui.caseType[c.type]}</b>
          <span className="block text-soft">
            {day(c.times.new!)}, {clock(c.times.new!)}
          </span>
          <span className="block">{took.join(', ') || ui.state[c.state]}</span>
        </>
      }
    >
      <p className="mb-2 break-words text-soft">{c.address}</p>
      <Timeline items={items} />
    </OpenRow>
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
    <PageShell back="/driver" title={t.title} tone="band-move">
      {cases.isLoading && <Skeleton lines={8} />}
      {cases.error && <ErrorState message={cases.error.message} onRetry={() => void cases.refetch()} />}
      {cases.data && (
        <div className="grid content-start gap-8 min-[900px]:grid-cols-2">
        {groups.map((g) => (
          <section key={g.title} className="list-field">
            <h2 className="title mb-2 text-[2.5rem]">
              {g.title} <span className="text-soft">{g.list.length}</span>
            </h2>
            {g.list.length === 0 ? (
              <p className="text-lg">{g.none}. {t.noneNext}</p>
            ) : (
              <ul className="m-0 list-none p-0">
                {g.list.map((c) => (
                  <Trip key={c.id} c={c} />
                ))}
              </ul>
            )}
          </section>
        ))}
        </div>
      )}
    </PageShell>
  );
}
