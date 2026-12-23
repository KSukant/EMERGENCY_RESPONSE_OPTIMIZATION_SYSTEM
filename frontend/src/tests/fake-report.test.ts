import { describe, expect, it } from 'vitest';
import { isProvenFake } from '@/mock/engine/review';

describe('10. fake reports', () => {
  it('is a proven fake only when all four conditions hold', () => {
    const proof = { gpsReached: true, noPatient: true, callerAnswered: false, adminConfirms: true };
    expect(isProvenFake(proof)).toBe(true);
    expect(isProvenFake({ ...proof, gpsReached: false })).toBe(false);
    expect(isProvenFake({ ...proof, noPatient: false })).toBe(false);
    expect(isProvenFake({ ...proof, callerAnswered: true })).toBe(false);
    expect(isProvenFake({ ...proof, adminConfirms: false })).toBe(false);
  });
});
