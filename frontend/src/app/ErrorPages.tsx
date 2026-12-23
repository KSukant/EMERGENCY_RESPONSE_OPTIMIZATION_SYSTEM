import { Link } from 'react-router';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageShell } from '@/shared/ui/PageShell';
import { app } from './strings';

const HomeLink = () => (
  <Link to="/" className="inline-flex min-h-11 items-center underline">
    {app.home}
  </Link>
);

export const NotFoundPage = () => (
  <PageShell title={app.notFound}>
    <HomeLink />
  </PageShell>
);

/** A screen that failed to load or render. Reloading also picks up a new version of the app. */
export const RouteError = () => (
  <PageShell>
    <ErrorState message={app.crashed} onRetry={() => location.reload()} />
    <HomeLink />
  </PageShell>
);
