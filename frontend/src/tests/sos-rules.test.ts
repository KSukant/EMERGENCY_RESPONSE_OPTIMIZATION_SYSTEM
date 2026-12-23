import { describe, expect, it } from 'vitest';
import { createCase, markFake } from '@/mock/engine/actions';
import { seed } from '@/mock/seed/seed';
import { PIN, T0 } from './setup-state';

describe('5. SOS rules', () => {
  it('needs a location, and a third proven fake locks it', () => {
    const s = seed(T0);
    const patient = s.users.find((u) => u.role === 'patient')!;
    const send = (id: string, now: number) =>
      createCase(s, { clientRequestId: id, type: 'other', position: PIN }, patient, now);

    expect(() => createCase(s, { clientRequestId: 'none', type: 'heart' }, patient, T0)).toThrowError(
      expect.objectContaining({ code: 'location_required' }),
    );

    markFake(s, send('f1', T0), T0);
    markFake(s, send('f2', T0), T0);
    expect(patient.badge).toBe('red');
    expect(patient.lockedUntil).toBeNull();
    markFake(s, send('f3', T0), T0);
    expect(() => send('f4', T0 + 1000)).toThrowError(expect.objectContaining({ code: 'locked' }));
    expect(send('f5', T0 + 25 * 3_600_000).state).toBe('new');
  });
});
