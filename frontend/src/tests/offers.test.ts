import { describe, expect, it } from 'vitest';
import { acceptOffer } from '@/mock/engine/actions';
import { OFFER_MS } from '@/mock/engine/core';
import { Fail } from '@/mock/engine/types';
import { T0, withCase } from './setup-state';

describe('2. offers', () => {
  it('passes on after 30 seconds, and if two accept only one wins', () => {
    const { s, c, run } = withCase();
    // A real driver is present, so nobody answers for them.
    s.ambulances.forEach((a) => (a.humanSeenAt = T0 + OFFER_MS));
    run(T0);
    const first = s.offers[0];
    expect(c.state).toBe('offered');

    run(T0 + OFFER_MS - 1);
    expect(first.answer).toBe('pending');
    run(T0 + OFFER_MS);
    const second = s.offers[1];
    expect(first.answer).toBe('expired');
    expect(second.target).not.toBe(first.target);

    const at = T0 + OFFER_MS + 1000;
    acceptOffer(s, second.id, second.target, at);
    expect(() => acceptOffer(s, first.id, first.target, at)).toThrow(Fail);
    expect(c.ambulanceId).toBe(second.target);
    expect(s.offers.filter((o) => o.answer === 'accepted')).toHaveLength(1);
  });
});
