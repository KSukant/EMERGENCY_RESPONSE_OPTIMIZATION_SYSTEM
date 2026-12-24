import { Check, X } from 'lucide-react';
import { useState } from 'react';
import type { FakeReviewCard } from '@/shared/api/contract-desk';
import { useDecide, useFakeReviews } from '@/shared/api/hooks/use-admin';
import { cx } from '@/shared/lib/cx';
import { clock, day } from '@/shared/lib/time';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { OpenRow } from '@/shared/ui/OpenRow';
import { Skeleton } from '@/shared/ui/Skeleton';
import { TextField } from '@/shared/ui/TextField';
import { ui } from '@/shared/ui/strings';
import { admin } from '../admin-strings';

const t = admin.reviews;

function Review({ r }: { r: FakeReviewCard }) {
  const decide = useDecide();
  const [note, setNote] = useState('');
  const appealing = r.appealDecision === 'pending';
  // all four must be green before a report can be called fake
  const proofs = [
    [t.proofs.gps, r.gpsOk],
    [t.proofs.empty, true],
    [t.proofs.called, r.callAttempted],
    [t.proofs.silent, r.callAttempted && !r.callAnswered],
  ] as const;
  const provable = proofs.every(([, ok]) => ok);
  const act = (decision: string) => decide.mutate({ id: r.id, appeal: appealing, decision, note });
  const short = note.trim().length < 3;
  const rows = [
    [t.note, r.driverNote || t.noNote],
    [
      t.history,
      r.caller
        ? `${r.caller.name}, ${r.caller.phone}. ${t.counts(r.caller.trueCount, r.caller.fakeCount)}`
        : t.guest,
    ],
  ];
  const state = r.decision ? t.decided(r.decision, r.decidedBy ?? r.caller?.name ?? '') : t.waiting;
  return (
    <OpenRow
      head={
        <>
          <b className="block">
            {ui.caseType[r.type]}, {r.address}
          </b>
          <span className="block text-sm text-soft">{t.reported(`${clock(r.at)}, ${day(r.at)}`)}</span>
          <span className="block font-semibold">{appealing ? t.appeal : state}</span>
        </>
      }
    >
      <div className="grid gap-3">
        <ul className="m-0 grid list-none gap-2 p-0">
          {proofs.map(([label, ok]) => (
            <li key={label} className="flex items-center gap-3">
              <span
                className={cx(
                  'grid size-7 shrink-0 place-items-center rounded-full',
                  ok ? 'bg-ready text-on' : 'bg-wash text-soft',
                )}
                aria-hidden
              >
                {ok ? <Check size={16} strokeWidth={3} /> : <X size={16} />}
              </span>
              {label}
              <span className="sr-only">, {ok ? t.proofs.yes : t.proofs.no}</span>
            </li>
          ))}
        </ul>
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          {rows.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-soft">{label}</dt>
              <dd className="m-0 break-words">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="font-semibold">
          {state}
          {r.note && <span className="block font-normal break-words text-soft">{r.note}</span>}
        </p>
        {r.appealText && (
          <p className="rounded-[10px] bg-wash p-3 break-words">
            <b className="block">{t.appeal}</b>
            {r.appealText}
          </p>
        )}
        {r.appealDecision && r.appealDecision !== 'pending' && <p>{t.appealDone[r.appealDecision]}</p>}
        {(!r.decision || appealing) && (
          <div className="grid max-w-xl gap-2">
            <TextField
              label={t.yourNote}
              hint={t.noteRule}
              value={note}
              maxLength={200}
              onChange={(e) => setNote(e.target.value)}
            />
            {!appealing && !provable && <p className="text-sm font-semibold">{t.cannot}</p>}
            <div className="flex flex-wrap gap-2">
              {appealing ? (
                <>
                  <Button disabled={short || decide.isPending} onClick={() => act('keep')}>
                    {t.keep}
                  </Button>
                  <Button disabled={short || decide.isPending} onClick={() => act('remove')}>
                    {t.remove}
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    look="ink"
                    disabled={!provable || short || decide.isPending}
                    onClick={() => act('fake')}
                  >
                    {t.fake}
                  </Button>
                  <Button disabled={short || decide.isPending} onClick={() => act('not_fake')}>
                    {t.notFake}
                  </Button>
                </>
              )}
            </div>
            {decide.error && <p role="alert">{decide.error.message}</p>}
          </div>
        )}
      </div>
    </OpenRow>
  );
}

export function Reviews() {
  const { data, error, refetch } = useFakeReviews();
  if (error) return <ErrorState message={error.message} onRetry={() => void refetch()} />;
  if (!data) return <Skeleton lines={5} />;
  if (!data.length) return <EmptyState title={t.none}>{t.noneNext}</EmptyState>;
  return (
    <ul className="list-field m-0 list-none">
      {data.map((r) => (
        <Review key={r.id} r={r} />
      ))}
    </ul>
  );
}
