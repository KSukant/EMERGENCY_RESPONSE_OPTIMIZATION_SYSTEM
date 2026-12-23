import { useState } from 'react';
import type { FakeReviewCard } from '@/shared/api/contract-desk';
import { useDecide, useFakeReviews } from '@/shared/api/hooks/use-admin';
import { clock, day } from '@/shared/lib/time';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Skeleton } from '@/shared/ui/Skeleton';
import { TextField } from '@/shared/ui/TextField';
import { ui } from '@/shared/ui/strings';
import { admin } from '../admin-strings';

const t = admin.reviews;

function Review({ r }: { r: FakeReviewCard }) {
  const decide = useDecide();
  const [note, setNote] = useState('');
  const appealing = r.appealDecision === 'pending';
  const provable = r.gpsOk && r.callAttempted && !r.callAnswered;
  const act = (decision: string) => decide.mutate({ id: r.id, appeal: appealing, decision, note });
  const short = note.trim().length < 3;
  const rows = [
    [t.note, r.driverNote || t.noNote],
    [t.gps, r.gpsOk ? t.gpsOk : t.gpsNo],
    [t.call, !r.callAttempted ? t.notTried : r.callAnswered ? t.answered : t.silent],
    [
      t.history,
      r.caller
        ? `${r.caller.name}, ${r.caller.phone}. ${t.counts(r.caller.trueCount, r.caller.fakeCount)}`
        : t.guest,
    ],
  ];
  return (
    <li className="grid gap-2 border-t-[1.5px] border-line py-4">
      <h2 className="title text-xl break-words">
        {ui.caseType[r.type]}, {r.address}
      </h2>
      <p className="text-sm text-soft">{t.reported(`${clock(r.at)}, ${day(r.at)}`)}</p>
      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-soft">{label}</dt>
            <dd className="m-0 break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="font-semibold">
        {r.decision ? t.decided(r.decision, r.decidedBy ?? r.caller?.name ?? '') : t.waiting}
        {r.note && <span className="block font-normal break-words text-soft">{r.note}</span>}
      </p>
      {r.appealText && (
        <p className="rounded-lg bg-wash p-3 break-words">
          <b className="block">{t.appeal}</b>
          {r.appealText}
        </p>
      )}
      {r.appealDecision && r.appealDecision !== 'pending' && <p>{t.appealDone[r.appealDecision]}</p>}
      {(!r.decision || appealing) && (
        <div className="grid max-w-xl gap-2">
          <TextField
            label={t.yourNote}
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
                {provable && (
                  <Button look="ink" disabled={short || decide.isPending} onClick={() => act('fake')}>
                    {t.fake}
                  </Button>
                )}
                <Button disabled={short || decide.isPending} onClick={() => act('not_fake')}>
                  {t.notFake}
                </Button>
              </>
            )}
          </div>
          {decide.error && <p role="alert">{decide.error.message}</p>}
        </div>
      )}
    </li>
  );
}

export function Reviews() {
  const { data, error, refetch } = useFakeReviews();
  if (error) return <ErrorState message={error.message} onRetry={() => void refetch()} />;
  if (!data) return <Skeleton lines={5} />;
  if (!data.length) return <EmptyState title={t.none} />;
  return (
    <ul className="m-0 max-w-3xl list-none p-0">
      {data.map((r) => (
        <Review key={r.id} r={r} />
      ))}
    </ul>
  );
}
