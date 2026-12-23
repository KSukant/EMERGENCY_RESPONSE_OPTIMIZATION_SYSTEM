import { describe, expect, it } from 'vitest';
import { as } from './desk-state';
import { T0, withCase } from './setup-state';

describe('9. override', () => {
  it('needs a reason and is written to the activity log', () => {
    const { s, c, run } = withCase();
    run(T0);
    const before = c.hospitalId;
    const change = { hospitalId: 'h4' };

    expect(as(s, 'u-control', 'POST', `/cases/${c.id}/override`, change).status).toBe(422);
    expect(c.hospitalId).toBe(before);
    expect(s.audit).toHaveLength(0);

    const reason = 'Family asked for Hilltop';
    expect(as(s, 'u-control', 'POST', `/cases/${c.id}/override`, { ...change, reason }).status).toBe(200);
    expect(c.hospitalId).toBe('h4');
    expect(s.audit).toMatchObject([{ action: 'override_hospital', caseId: c.id, reason }]);
  });
});
