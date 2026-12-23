import { useState } from 'react';
import { useAuditLog, type LogFilter } from '@/shared/api/hooks/use-admin';
import { clock, day } from '@/shared/lib/time';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Select } from '@/shared/ui/Select';
import { Skeleton } from '@/shared/ui/Skeleton';
import { TextField } from '@/shared/ui/TextField';
import { admin } from '../admin-strings';

const t = admin.log;

/** Who, what, when, why, before and after. Read only. */
export function ActivityLog() {
  const [filter, setFilter] = useState<LogFilter>({ person: '', case: '', action: '' });
  const { data, error, refetch } = useAuditLog(filter);
  const set = (key: keyof LogFilter) => (e: { target: { value: string } }) =>
    setFilter({ ...filter, [key]: e.target.value });
  return (
    <div className="max-w-3xl">
      <div className="grid gap-3 sm:grid-cols-3">
        <TextField label={t.person} value={filter.person} onChange={set('person')} />
        <TextField label={t.case} value={filter.case} onChange={set('case')} />
        <Select
          label={t.action}
          value={filter.action}
          onChange={set('action')}
          options={[
            { value: '', label: t.all },
            ...Object.entries(t.actions).map(([value, label]) => ({ value, label })),
          ]}
        />
      </div>
      {error && <ErrorState message={error.message} onRetry={() => void refetch()} />}
      {!data && !error && <Skeleton lines={5} />}
      {data?.length === 0 && <EmptyState title={t.none} />}
      <ul className="m-0 mt-3 list-none p-0">
        {data?.map((e) => (
          <li key={e.id} className="grid gap-x-4 border-t-[1.5px] border-line py-2.5 sm:grid-cols-[9rem_1fr]">
            <time className="text-sm text-soft" dateTime={new Date(e.at).toISOString()}>
              {clock(e.at)}, {day(e.at)}
            </time>
            <div className="min-w-0 break-words">
              <p className="font-semibold">
                {e.by}: {t.actions[e.action] ?? e.action}
              </p>
              <p>{t.change(e.before, e.after)}</p>
              {e.reason && <p className="text-soft">{t.reason(e.reason)}</p>}
              <p className="text-sm text-soft">{e.caseId ? t.caseRef(e.caseId) : e.entityId}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
