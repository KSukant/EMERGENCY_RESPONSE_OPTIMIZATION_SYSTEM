import { describe, expect, it } from 'vitest';
import { as } from './desk-state';
import { T0, withCase } from './setup-state';

describe('8. hospital access', () => {
  it('keeps staff out of another hospital', () => {
    const { s, c, run } = withCase();
    run(T0);
    expect(c.hospitalId).toBe('h1');
    const request = s.requests[0];
    const other = (method: string, path: string, body?: unknown) =>
      as(s, 'u-hospital2', method, path, body).status;

    expect(other('GET', `/cases/${c.id}`)).toBe(403);
    expect(other('POST', `/cases/${c.id}/prep`, { item: 'bed', done: true })).toBe(403);
    expect(other('POST', `/hospital-requests/${request.id}/accept`)).toBe(403);
    expect(other('PATCH', '/beds/h1-icu-8', { state: 'in_use' })).toBe(403);
    expect(request.answer).toBe('pending');

    const seen = as(s, 'u-hospital2', 'GET', '/hospitals').body as { id: string }[];
    expect(seen.map((h) => h.id)).toEqual(['h4']);
    expect(as(s, 'u-hospital', 'POST', `/hospital-requests/${request.id}/accept`).status).toBe(200);
  });
});
