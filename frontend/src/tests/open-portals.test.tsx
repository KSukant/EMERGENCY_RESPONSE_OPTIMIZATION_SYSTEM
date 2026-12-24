import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { routes } from '@/app/routes';
import { setTransport } from '@/shared/api/client';
import { useSession } from '@/shared/api/hooks/use-session';
import { openPortals } from '@/shared/lib/login-mode';
import { handle } from '@/mock/handlers/router';
import { routes as server } from '@/mock/handlers';
import { seed } from '@/mock/seed/seed';

vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
HTMLCanvasElement.prototype.getContext = () => null;

const state = seed(Date.now());
const cookie = { userId: null as string | null, guestCases: [] as string[] };
setTransport(
  Promise.resolve({
    request: async (req) => {
      const res = handle(state, server, { ...req, cookie: { ...cookie } });
      Object.assign(cookie, res.setCookie);
      return res;
    },
    subscribe: () => () => {},
  }),
);

describe('13. open portals', () => {
  it('opens each door with its role, and never against a real backend', async () => {
    expect(openPortals('demo', 'off')).toBe(true);
    expect(openPortals('real', 'off')).toBe(false);
    expect(openPortals('demo', 'on')).toBe(false);

    const doors = [
      ['patient', 'patient', '/patient'],
      ['driver', 'driver', '/driver'],
      ['hospital', 'hospital', '/hospital'],
      ['control', 'control', '/control'],
      ['admin', 'control', '/control/admin'],
    ] as const;
    for (const [door, role, path] of doors) {
      useSession.setState({ status: 'out', user: null });
      const router = createMemoryRouter(routes, { initialEntries: ['/'] });
      render(
        <QueryClientProvider client={new QueryClient()}>
          <RouterProvider router={router} />
        </QueryClientProvider>,
      );
      await waitFor(() => expect(document.querySelector(`[data-door="${door}"]`)).not.toBeNull(), {
        timeout: 5000,
      });
      fireEvent.click(document.querySelector(`[data-door="${door}"]`)!);
      await waitFor(() => expect(router.state.location.pathname).toBe(path), { timeout: 5000 });
      expect(useSession.getState().user?.role).toBe(role);
      expect(screen.queryByLabelText('Password')).toBeNull();
      cleanup();
    }
  }, 30_000);
});
