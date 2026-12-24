import { useState } from 'react';
import type { Case } from '@/shared/api/contract';
import { useMyCases } from '@/shared/api/hooks/use-cases';
import { cx } from '@/shared/lib/cx';
import { clock, day } from '@/shared/lib/time';
import { useMedia } from '@/shared/lib/use-media';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { OpenRow } from '@/shared/ui/OpenRow';
import { PageShell } from '@/shared/ui/PageShell';
import { Skeleton } from '@/shared/ui/Skeleton';
import { ui } from '@/shared/ui/strings';
import { CaseRoad, CaseStory } from '../components/CaseStory';
import { patient as t } from '../strings';

function Summary({ c }: { c: Case }) {
  const reached = c.took?.reached;
  return (
    <>
      <b className="block text-lg">{ui.caseType[c.type]}</b>
      <span className="block text-soft">
        {day(c.times.new!)}, {clock(c.times.new!)}, {c.hospitalName ?? t.history.noHospital}
      </span>
      <span className="block">{reached ? t.history.reached(reached) : ui.state[c.state]}</span>
    </>
  );
}

/** A laptop shows the chosen case beside the list; a phone opens it under its row. */
export default function HistoryPage() {
  const cases = useMyCases();
  const wide = useMedia('(min-width: 900px)');
  const [chosen, setChosen] = useState('');
  const all = cases.data ?? [];
  const current = all.find((c) => c.id === chosen) ?? all[0];
  const state = (
    <>
      {cases.isLoading && <Skeleton lines={8} />}
      {cases.error && <ErrorState message={cases.error.message} onRetry={() => void cases.refetch()} />}
      {cases.data?.length === 0 && <EmptyState title={t.home.none}>{t.home.noneBody}</EmptyState>}
    </>
  );

  if (!wide) {
    return (
      <PageShell back="/patient" title={t.history.title}>
        {state}
        <ul className="m-0 list-none p-0">
          {all.map((c) => (
            <OpenRow key={c.id} head={<Summary c={c} />}>
              <CaseStory id={c.id} />
            </OpenRow>
          ))}
        </ul>
      </PageShell>
    );
  }

  return (
    <PageShell back="/patient" flush split>
      <section className="flex w-[420px] flex-none flex-col gap-2 overflow-auto border-r-[1.5px] border-line p-6">
        <h1 className="title text-[2.5rem]">{t.history.title}</h1>
        {state}
        <ul className="m-0 grid list-none gap-1 p-0">
          {all.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                aria-current={c === current || undefined}
                onClick={() => setChosen(c.id)}
                className={cx(
                  'w-full rounded-[10px] px-4 py-3 text-left transition-transform active:scale-[.99]',
                  c === current ? 'bg-wash' : 'hover:bg-wash',
                )}
              >
                <Summary c={c} />
              </button>
            </li>
          ))}
        </ul>
      </section>
      {current && (
        <section className="flex min-w-0 flex-1 flex-col">
          <CaseRoad key={current.id} c={current} />
          <div className="max-h-[45%] overflow-auto border-t-[1.5px] border-line px-6 py-4">
            <CaseStory id={current.id} />
          </div>
        </section>
      )}
    </PageShell>
  );
}
