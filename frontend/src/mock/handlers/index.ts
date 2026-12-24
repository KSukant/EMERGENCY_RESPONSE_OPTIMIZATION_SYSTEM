import { authRoutes } from './auth';
import { caseRoutes } from './cases';
import { devRoutes } from './dev';
import { controlRoutes } from './control';
import { driverRoutes } from './driver';
import { hospitalRoutes } from './hospital';
import { cityRoutes } from './city';

export const routes = [
  ...authRoutes,
  ...caseRoutes,
  ...driverRoutes,
  // before the case routes: the staff list paths are more exact
  ...hospitalRoutes,
  ...controlRoutes,
  ...cityRoutes,
  ...(import.meta.env.DEV ? devRoutes : []),
];
