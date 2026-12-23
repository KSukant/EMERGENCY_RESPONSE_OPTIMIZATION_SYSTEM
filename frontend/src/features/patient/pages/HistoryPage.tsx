import { useState } from 'react';
import type { Case } from '@/shared/api/contract';
import { useCase, useMyCases } from '@/shared/api/hooks/use-cases';
import { clock, day } from '@/shared/lib/time';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageShell } from '@/shared/ui/PageShell';
import { Skeleton } from '@/shared/ui/Skeleton';
import { ui } from '@/shared/ui/strings';
import { Timeline } from '@/shared/ui/Timeline';
import { patient as t } from '../strings';

function Entry({ c }: { c: Case }) {
  const [open, setOpen] = useState(false);
  const detail = useCase(open ? c.id : null);
  const end = c.times.closed ?? c.times.cancelled;
  return (
    <li className="grid gap-1 border-t-[1.5px] border-line py-3">
      <h2 className="wide text-lg font-semibold">
        {ui.caseType[c.type]}, {day(c.times.new!)}
      </h2>
      <p className="text-soft">
        {ui.state[c.state]}. {clock(c.times.new!)}
        {end ? ` to ${clock(end)}` : ''}
      </p>
      <p className="break-words">
        {t.history.hospital}: {c.hospitalName ?? t.history.noHospital}
      </p>
      <Button look="plain" className="justify-self-start" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? t.history.hide : t.history.show}
      </Button>
      {open && detail.isLoading && <Skeleton />}
      {open && detail.error && (
        <ErrorState message={detail.error.message} onRetry={() => void detail.refetch()} />
      )}
      {open && detail.data && <Timeline items={detail.data.events} />}
    </li>
  );
}

export default function HistoryPage() {
  const cases = useMyCases();
  return (
    <PageShell back="/patient" title={t.history.title}>
      {cases.isLoading && <Skeleton />}
      {cases.error && <ErrorState message={cases.error.message} onRetry={() => void cases.refetch()} />}
      {cases.data?.length === 0 && <EmptyState title={t.home.none}>{t.home.noneBody}</EmptyState>}
      <ul className="m-0 list-none p-0">
        {cases.data?.map((c) => (
          <Entry key={c.id} c={c} />
        ))}
      </ul>
    </PageShell>
  );
}
