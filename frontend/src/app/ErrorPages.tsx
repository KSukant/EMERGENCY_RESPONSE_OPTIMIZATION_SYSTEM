import { Link } from 'react-router';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageShell } from '@/shared/ui/PageShell';
import { app } from './strings';

const HomeLink = () => (
  <Link to="/" viewTransition className="inline-flex min-h-11 items-center underline">
    {app.home}
  </Link>
);

export const NotFoundPage = () => (
  <PageShell>
    <div className="grid flex-1 content-center justify-items-start gap-4 rounded-[14px] bg-wash p-6 min-[900px]:p-16">
      <p className="big text-[7rem] min-[900px]:text-[14rem]">{app.code}</p>
      <h1 className="title text-[1.75rem] min-[900px]:text-[3rem]">{app.notFound}</h1>
      <HomeLink />
    </div>
  </PageShell>
);

/** A screen that failed to load or render. Reloading also picks up a new version of the app. */
export const RouteError = () => (
  <PageShell>
    <ErrorState message={app.crashed} onRetry={() => location.reload()} />
    <HomeLink />
  </PageShell>
);
