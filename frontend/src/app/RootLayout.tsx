import { useEffect } from 'react';
import { Outlet, ScrollRestoration, useLocation } from 'react-router';
import { useLiveEvents } from '@/shared/api/hooks/use-events';
import { OfflineBanner } from '@/shared/ui/OfflineBanner';
import { Toast } from '@/shared/ui/Toast';

export function RootLayout() {
  useLiveEvents();
  const { pathname } = useLocation();
  // The front page marks the colour of the door being opened; the mark ends with the movement.
  useEffect(() => {
    if (pathname === '/') return;
    const id = setTimeout(() => delete document.documentElement.dataset.door, 700);
    return () => clearTimeout(id);
  }, [pathname]);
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
