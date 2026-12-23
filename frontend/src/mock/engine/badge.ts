import type { BadgeKind } from '@/shared/api/contract';
import type { UserRec } from './types';

const DAY = 24 * 60 * 60 * 1000;

export const badgeFor = (u: Pick<UserRec, 'fakeCount' | 'trueCount'>): BadgeKind =>
  u.fakeCount >= 2 ? 'red' : u.fakeCount === 1 ? 'warning' : u.trueCount >= 3 ? 'trusted' : 'new';

export const isLocked = (u: UserRec, now: number) => (u.lockedUntil ?? 0) > now;

/** 1 proven fake warns, 2 is red, the third and each one after locks SOS for 24 hours. */
export function addFake(u: UserRec, caseId: string, now: number) {
  u.fakeCount += 1;
  u.trueSinceFake = 0;
  u.fakeReports.push({ caseId, at: now, appealed: false });
  if (u.fakeCount >= 3) u.lockedUntil = now + DAY;
  u.badge = badgeFor(u);
}

/** Three true reports remove one fake. */
export function addTrue(u: UserRec) {
  u.trueCount += 1;
  u.trueSinceFake += 1;
  if (u.fakeCount > 0 && u.trueSinceFake >= 3) {
    u.fakeCount -= 1;
    u.trueSinceFake = 0;
    u.fakeReports.shift();
  }
  u.badge = badgeFor(u);
}
