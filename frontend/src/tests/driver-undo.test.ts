import { describe, expect, it } from 'vitest';
import { driverStep } from '@/mock/engine/actions';
import { T0, withCase } from './setup-state';

describe('12. driver undo', () => {
  it('takes a step back within 6 seconds, logs it, and refuses after that', () => {
    const { s, c, run } = withCase();
    let t = T0;
    while (c.state !== 'to_patient' && t < T0 + 60_000) run((t += 500));
    expect(c.state).toBe('to_patient');

    driverStep(s, c, 'reached', 'a1', t);
    driverStep(s, c, 'undo', 'a2', t + 5000);
    expect(c.state).toBe('to_patient');
    expect(s.events.some((e) => e.caseId === c.id && e.kind === 'undo')).toBe(true);

    driverStep(s, c, 'reached', 'a3', t + 6000);
    expect(() => driverStep(s, c, 'undo', 'a4', t + 12_001)).toThrow(/too late/i);
    expect(c.state).toBe('with_patient');
  });
});
