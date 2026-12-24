import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { routes } from '@/app/routes';
import { setTransport } from '@/shared/api/client';
import { Role, type User } from '@/shared/api/contract';
import { useSession } from '@/shared/api/hooks/use-session';
import { homeFor } from '@/shared/lib/routes';

// This is the login mode (VITE_LOGIN=on), as it will run against a real backend.
vi.mock('@/shared/lib/login-mode', () => ({ OPEN_PORTALS: false }));
vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
HTMLCanvasElement.prototype.getContext = () => null;
setTransport(
  Promise.resolve({
    request: async () => ({ status: 404, body: { error: { code: 'not_found', message: 'Not found.' } } }),
    subscribe: () => () => {},
  }),
);
afterEach(cleanup);

const user = (role: Role): User => ({
  id: role,
  name: role,
  phone: '9000000000',
  role,
  badge: 'new',
  fakeCount: 0,
  trueCount: 0,
  lockedUntil: null,
  savedPeople: [],
  hospitalId: null,
  fakeReports: [],
  isAdmin: false,
  active: true,
});

async function landsOn(path: string, expected: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  // Screens load on demand, so wait for the page to settle where it should.
  await waitFor(() => expect(router.state.location.pathname).toBe(expected), { timeout: 5000 });
  cleanup();
}

describe('4. roles', () => {
  it('lands each role on its own home and blocks other roles’ pages', async () => {
    for (const role of Role.options) {
      useSession.setState({ status: 'in', user: user(role) });
      await landsOn('/', homeFor[role]);
      for (const other of Role.options.filter((r) => r !== role)) {
        await landsOn(homeFor[other], homeFor[role]);
      }
    }
    useSession.setState({ status: 'out', user: null });
    await landsOn('/driver', '/');
  }, 30_000);
});
