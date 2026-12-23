import { describe, expect, it } from 'vitest';
import { exampleCompare } from '@/mock/engine/compare';
import { match, pairKey } from '@/mock/engine/match';

describe('7. matching', () => {
  it('beats nearest first in the example and never leaves the critical patient for later', () => {
    const { nearest, eros } = exampleCompare();
    expect(nearest.map((p) => p.minutes)).toEqual([3, 15]);
    expect(eros.map((p) => p.minutes)).toEqual([5, 4]);

    const cases = [
      { id: 'normal', critical: false, waited: 0 },
      { id: 'critical', critical: true, waited: 0 },
    ];
    const minutes = { [pairKey('normal', 'a')]: 3, [pairKey('critical', 'a')]: 9 };
    expect(match(cases, ['a'], minutes)).toEqual({ normal: null, critical: 'a' });
  });
});
