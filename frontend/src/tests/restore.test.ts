import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { createHost } from '@/mock/host';
import type { CaseDetail } from '@/shared/api/contract';
import { PIN, T0 } from './setup-state';

describe('3. refresh', () => {
  it('restores a live case at the right point', async () => {
    let now = T0;
    const cookie = { userId: null, guestCases: [] as string[] };
    const before = await createHost(
      10,
      () => {},
      () => now,
    );
    const sent = await before.request({
      method: 'POST',
      path: '/cases',
      body: { clientRequestId: 'x', type: 'heart', position: PIN },
      cookie,
    });
    const id = (sent.body as CaseDetail).id;
    cookie.guestCases = [id];
    now += 9000; // the simulated driver has accepted
    await before.step();
    now += 2000;
    const a = (await before.request({ method: 'GET', path: `/cases/${id}`, cookie })).body as CaseDetail;
    before.close();

    const after = await createHost(
      10,
      () => {},
      () => now,
    );
    const b = (await after.request({ method: 'GET', path: `/cases/${id}`, cookie })).body as CaseDetail;
    expect(a.state).toBe('to_patient');
    expect(b.state).toBe(a.state);
    expect(b.ambulanceId).toBe(a.ambulanceId);
    expect(b.etaToPatient).toBe(a.etaToPatient);
    expect(b.ambulance?.position).toEqual(a.ambulance?.position);

    now += 10 * 60_000;
    for (let i = 0; i < 12; i++) {
      await after.step();
      now += 20_000;
    }
    const done = (await after.request({ method: 'GET', path: `/cases/${id}`, cookie })).body as CaseDetail;
    expect(done.state).toBe('closed');
    after.close();
  });
});
