import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useAppeal, useLogout, useRefreshMe, useSession } from '@/shared/api/hooks/use-session';
import { clock, day } from '@/shared/lib/time';
import { useNow } from '@/shared/lib/use-now';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { Call108 } from '@/shared/ui/Call108';
import { PageShell } from '@/shared/ui/PageShell';
import { SavedPeople } from '../components/SavedPeople';
import { patient as t } from '../strings';

export default function ProfilePage() {
  const user = useSession((s) => s.user)!;
  const { mutate: refresh } = useRefreshMe();
  const appeal = useAppeal();
  const logout = useLogout();
  const navigate = useNavigate();
  const now = useNow(30_000);
  useEffect(() => refresh(), [refresh]);
  const locked = user.lockedUntil && user.lockedUntil > now ? user.lockedUntil : 0;

  return (
    <PageShell back="/patient" title={t.profile.title}>
      <div>
        <p className="wide text-lg font-semibold break-words">{user.name}</p>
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
      <section className="grid justify-items-start gap-2 border-t-[1.5px] border-line pt-4">
        <h2 className="title text-[1.375rem]">{t.profile.standing}</h2>
        <Badge kind={user.badge} />
        <p>{t.profile.explain[user.badge]}</p>
        <p className="text-soft">{t.profile.counts(user.trueCount, user.fakeCount)}</p>
      </section>
      {user.fakeReports.length > 0 && (
        <section className="grid gap-2 border-t-[1.5px] border-line pt-4">
          <h2 className="title text-[1.375rem]">{t.profile.fakes}</h2>
          {user.fakeReports.map((r) => (
            <div key={r.caseId} className="grid gap-1">
              <p>{t.profile.fakeOn(day(r.at))}</p>
              {r.appealed ? (
                <p className="text-sm text-soft">{t.profile.appealed}</p>
              ) : (
                <Button
                  loading={appeal.isPending}
                  error={appeal.error?.message}
                  onClick={() => appeal.mutate(r.caseId)}
                >
                  {t.profile.appeal}
                </Button>
              )}
            </div>
          ))}
        </section>
      )}
      <SavedPeople saved={user.savedPeople} />
      <Button onClick={() => void logout().then(() => navigate('/'))}>{t.profile.logout}</Button>
    </PageShell>
  );
}
