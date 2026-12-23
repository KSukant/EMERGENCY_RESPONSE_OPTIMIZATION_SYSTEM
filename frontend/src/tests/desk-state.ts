import { handle, tokenFor } from '@/mock/handlers/router';
import { routes } from '@/mock/handlers';
import type { DemoState } from '@/mock/engine/types';
import { T0 } from './setup-state';

/** One request to the demo server as a signed-in user. */
export const as = (s: DemoState, userId: string, method: string, path: string, body?: unknown) =>
  handle(
    s,
    routes,
    { method, path, body, token: tokenFor(userId, T0), cookie: { userId, guestCases: [] } },
    T0,
  );
