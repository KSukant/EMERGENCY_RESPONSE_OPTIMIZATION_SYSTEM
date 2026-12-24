import type { ComponentType } from 'react';
import type { RouteObject } from 'react-router';
import { Navigate } from 'react-router';
import { OPEN_PORTALS } from '@/shared/lib/login-mode';
import { Skeleton } from '@/shared/ui/Skeleton';
import { NotFoundPage, RouteError } from './ErrorPages';
import { RequireRole } from './guards';
import { RootLayout } from './RootLayout';

/** Each screen is its own download, so a role only fetches its own code. */
const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({
  Component: (await load()).default,
});

const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      { path: '/dev/ui', lazy: page(() => import('./dev/DevUiPage')) },
      { path: '/dev/demo', lazy: page(() => import('./dev/DevDemoPage')) },
    ]
  : [];

const guarded = (role: Parameters<typeof RequireRole>[0]['role'], children: RouteObject[]): RouteObject => ({
  element: <RequireRole role={role} />,
  children,
});

export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    errorElement: <RouteError />,
    hydrateFallbackElement: <Skeleton lines={5} />,
    children: [
      { path: '/', lazy: page(() => import('@/features/auth/pages/LoginPage')) },
      OPEN_PORTALS
        ? { path: '/signup', element: <Navigate to="/" replace /> }
        : { path: '/signup', lazy: page(() => import('@/features/auth/pages/SignupPage')) },
      { path: '/sos', lazy: page(() => import('@/features/sos/pages/SosPage')) },
      { path: '/sos/case/:id', lazy: page(() => import('@/features/patient/pages/LiveCasePage')) },
      { path: '/live/:token', lazy: page(() => import('@/features/live-share/pages/LiveSharePage')) },
      guarded('patient', [
        { path: '/patient', lazy: page(() => import('@/features/patient/pages/PatientHomePage')) },
        { path: '/patient/case/:id', lazy: page(() => import('@/features/patient/pages/LiveCasePage')) },
        { path: '/patient/history', lazy: page(() => import('@/features/patient/pages/HistoryPage')) },
        { path: '/patient/profile', lazy: page(() => import('@/features/patient/pages/ProfilePage')) },
      ]),
      guarded('driver', [
        { path: '/driver', lazy: page(() => import('@/features/driver/pages/DriverHomePage')) },
        { path: '/driver/history', lazy: page(() => import('@/features/driver/pages/DriverHistoryPage')) },
      ]),
      guarded('hospital', [
        { path: '/hospital', lazy: page(() => import('@/features/hospital/pages/HospitalHomePage')) },
        { path: '/hospital/history', lazy: page(() => import('@/features/hospital/pages/HistoryPage')) },
      ]),
      guarded('control', [
        { path: '/control', lazy: page(() => import('@/features/control/pages/ControlHomePage')) },
        { path: '/control/admin', lazy: page(() => import('@/features/control/pages/AdminPage')) },
      ]),
      ...devRoutes,
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
