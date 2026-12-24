import { describe, expect, it } from 'vitest';
import { Case } from '@/shared/api/contract';
import { toPosition } from '@/shared/lib/city-plan';
import { tick } from '@/mock/engine/tick';
import { handle } from '@/mock/handlers/router';
import { routes } from '@/mock/handlers';
import { seed } from '@/mock/seed/seed';
import { T0 } from './setup-state';

describe('11. a case with nobody on any portal', () => {
  it('runs by itself until it is closed, the hospital ready first', () => {
    const s = seed(T0);
    const body = { type: 'heart', position: toPosition([-4.9, -6.4]), clientRequestId: 'alone' };
    const req = { method: 'POST', path: '/cases', body, cookie: { userId: null, guestCases: [] } };
    const sent = handle(s, routes, req, T0);
    expect(sent.status).toBe(200);
    const c = s.cases.find((x) => x.id === Case.pick({ id: true }).parse(sent.body).id)!;
    for (let t = T0; t < T0 + 10 * 60_000 && c.state !== 'closed'; t += 500) tick(s, t);
    expect(c.state).toBe('closed');
    expect(c.readyAt).not.toBeNull();
    expect(c.readyAt!).toBeLessThanOrEqual(c.times.handed_over!);
  });
});
