import { useEffect } from 'react';
import { useRefreshMe, useSession } from '@/shared/api/hooks/use-session';
import { clock, day } from '@/shared/lib/time';
import { useNow } from '@/shared/lib/use-now';
import { Badge } from '@/shared/ui/Badge';
import { Call108 } from '@/shared/ui/Call108';
import { PageShell } from '@/shared/ui/PageShell';
import { Roll } from '@/shared/ui/Roll';
import { FakeMark } from '../components/FakeMark';
import { SavedPeople } from '../components/SavedPeople';
import { patient as t } from '../strings';

export default function ProfilePage() {
  const user = useSession((s) => s.user)!;
  const { mutate: refresh } = useRefreshMe();
  const now = useNow(30_000);
  useEffect(() => refresh(), [refresh]);
  const locked = user.lockedUntil && user.lockedUntil > now ? user.lockedUntil : 0;

  return (
    <PageShell back="/patient" flush>
      <div className="grid flex-1 content-start min-[900px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] min-[900px]:content-stretch">
        <div className="grid content-start gap-5 p-5 min-[900px]:bg-wash min-[900px]:p-12">
          <div>
            <h1 className="title text-[2.5rem] break-words min-[900px]:text-[4rem]">{user.name}</h1>
            <p className="text-soft">
              {t.profile.phone}: {user.phone}
            </p>
          </div>
          {locked > 0 && (
            <>
              <p className="font-semibold">{t.profile.locked(`${clock(locked)}, ${day(locked)}`)}</p>
              <Call108 />
            </>
          )}
          <section className="grid justify-items-start gap-2">
            <h2 className="title text-[1.375rem]">{t.profile.standing}</h2>
            <Badge kind={user.badge} />
            <p>{t.profile.explain[user.badge]}</p>
          </section>
          <dl className="m-0 grid grid-cols-2 gap-4">
            {(
              [
                [user.trueCount, t.profile.trueReports],
                [user.fakeCount, t.profile.fakeReports],
              ] as const
            ).map(([value, label]) => (
              <div key={label} className="flex flex-col-reverse justify-end">
                <dt className="text-soft">{label}</dt>
                <dd className="big m-0 text-[5rem]">
                  <Roll>{value}</Roll>
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="grid content-start gap-5 p-5 min-[900px]:p-12">
          <SavedPeople saved={user.savedPeople} />
          {user.fakeReports.length > 0 && (
            <section className="grid gap-2 border-t-[1.5px] border-line pt-4">
              <h2 className="title text-[1.375rem]">{t.profile.fakes}</h2>
              {user.fakeReports.map((r) => (
                <FakeMark key={r.caseId} report={r} />
              ))}
            </section>
          )}
        </div>
      </div>
    </PageShell>
  );
}
