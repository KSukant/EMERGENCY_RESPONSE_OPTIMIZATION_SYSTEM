import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { useSession } from '@/shared/api/hooks/use-session';
import { useAuditLog, useFakeReviews, useUsers } from '@/shared/api/hooks/use-admin';
import { useNight } from '@/shared/lib/use-night';
import { Chip } from '@/shared/ui/Chip';
import { DeskShell } from '@/shared/ui/DeskShell';
import { ActivityLog } from '../components/ActivityLog';
import { Reviews } from '../components/Reviews';
import { Users } from '../components/Users';
import { admin as t } from '../admin-strings';

const views = { users: Users, reviews: Reviews, log: ActivityLog };
type View = keyof typeof views;

export default function AdminPage() {
  useNight();
  const isAdmin = useSession((s) => s.user?.isAdmin);
  const [view, setView] = useState<View>('users');
  const counts: Record<View, number | undefined> = {
    users: useUsers('').data?.length,
    reviews: useFakeReviews().data?.length,
    log: useAuditLog({ person: '', case: '', action: '' }).data?.length,
  };
  if (!isAdmin) return <Navigate to="/control" replace />;
  const Panel = views[view];
  return (
    <DeskShell
      tone="band-navy"
      title={t.title}
      action={
        <Link to="/control" viewTransition className="inline-flex min-h-11 items-center font-semibold underline">
          {t.back}
        </Link>
      }
    >
      <div className="flex flex-wrap gap-2">
        {(Object.keys(views) as View[]).map((v) => (
          <Chip key={v} pressed={view === v} onClick={() => setView(v)}>
            {t.tabs[v]} {counts[v]}
          </Chip>
        ))}
      </div>
      <h2 className="title text-[2.5rem] min-[900px]:text-[4rem]">
        {t.count[view](counts[view] ?? 0)}
      </h2>
      <div className="admin-rows">
        <Panel />
      </div>
    </DeskShell>
  );
}
