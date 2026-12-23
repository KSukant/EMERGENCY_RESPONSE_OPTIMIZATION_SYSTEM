import { seed } from '@/mock/seed/seed';
import { createCase } from '@/mock/engine/actions';
import { tick } from '@/mock/engine/tick';
import { toPosition } from '@/shared/lib/city-plan';

export const T0 = Date.UTC(2026, 11, 23, 15, 10);
export const PIN = toPosition([-4.9, -6.4]);

export function withCase(type: 'heart' | 'other' = 'heart') {
  const s = seed(T0);
  const c = createCase(s, { clientRequestId: 'r1', type, position: PIN }, null, T0);
  return { s, c, run: (now: number) => tick(s, now) };
}
