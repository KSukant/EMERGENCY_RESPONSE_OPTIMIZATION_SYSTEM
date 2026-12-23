import { authRoutes } from './auth';
import { caseRoutes } from './cases';
import { devRoutes } from './dev';
import { driverRoutes } from './driver';

export const routes = [
  ...authRoutes,
  ...caseRoutes,
  ...driverRoutes,
  ...(import.meta.env.DEV ? devRoutes : []),
];
