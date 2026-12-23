import { Outlet, ScrollRestoration, useLocation } from 'react-router';
import { useLiveEvents } from '@/shared/api/hooks/use-events';
import { OfflineBanner } from '@/shared/ui/OfflineBanner';
import { Toast } from '@/shared/ui/Toast';

export function RootLayout() {
  useLiveEvents();
  const { pathname } = useLocation();
  return (
    <>
      {/* the driver screen shows its own banner, with the number of updates waiting */}
      {!pathname.startsWith('/driver') && <OfflineBanner />}
      <Outlet />
      <Toast />
      <ScrollRestoration />
    </>
  );
}
