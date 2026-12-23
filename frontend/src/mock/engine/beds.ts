/** Beds are the only truth about space; every count comes from them. */
import type { Ward } from '@/shared/api/contract';
import type { Bed } from '@/shared/api/contract-desk';
import type { HospitalRec } from './types';

export const WARD_SIZE: Record<Ward, number> = { icu: 8, emergency: 10, general: 16, labour: 4 };

export const freeBeds = (h: HospitalRec, ward: Ward) =>
  h.beds.filter((b) => b.ward === ward && b.state === 'free').length;

export const heldFor = (h: HospitalRec, caseId: string) =>
  h.beds.find((b) => b.state === 'held' && b.caseId === caseId);

export function setBed(b: Bed, state: Bed['state'], caseId: string | null, now: number) {
  b.state = state;
  b.caseId = caseId;
  b.updatedAt = now;
}

export function holdBed(h: HospitalRec, ward: Ward, caseId: string, now: number) {
  const bed = heldFor(h, caseId) ?? h.beds.find((b) => b.ward === ward && b.state === 'free');
  if (bed) setBed(bed, 'held', caseId, now);
  return bed ?? null;
}

export function freeHeld(h: HospitalRec, caseId: string, now: number) {
  const bed = heldFor(h, caseId);
  if (bed) setBed(bed, 'free', null, now);
}

export function makeBeds(hospitalId: string, free: Record<Ward, number>, now: number): Bed[] {
  return (Object.keys(WARD_SIZE) as Ward[]).flatMap((ward) =>
    Array.from({ length: WARD_SIZE[ward] }, (_, i) => ({
      id: `${hospitalId}-${ward}-${i + 1}`,
      ward,
      number: i + 1,
      // the first beds of a ward are taken, the rest are free
      state: i < WARD_SIZE[ward] - free[ward] ? ('in_use' as const) : ('free' as const),
      caseId: null,
      updatedAt: now,
    })),
  );
}
