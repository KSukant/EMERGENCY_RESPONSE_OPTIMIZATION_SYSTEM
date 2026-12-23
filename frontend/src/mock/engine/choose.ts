/** Who to send and where to take the patient: first remove what cannot work, then take the fastest. */
import type { CaseType, Speciality, Ward } from '@/shared/api/contract';
import { freeBeds } from './beds';
import { isHuman, isOpen, roadSeconds } from './core';
import { ambulanceBlock, hospitalBlock } from './options';
import { say } from './strings';
import type { AmbulanceRec, CaseRec, DemoState, HospitalRec } from './types';

export const needs: Record<
  CaseType,
  { speciality: Speciality; ward: Ward; ambulance: 'basic' | 'advanced' }
> = {
  heart: { speciality: 'heart', ward: 'icu', ambulance: 'advanced' },
  crash: { speciality: 'crash', ward: 'emergency', ambulance: 'advanced' },
  breathing: { speciality: 'breathing', ward: 'emergency', ambulance: 'advanced' },
  birth: { speciality: 'birth', ward: 'labour', ambulance: 'basic' },
  other: { speciality: 'general', ward: 'emergency', ambulance: 'basic' },
};

export const busyWith = (s: DemoState, ambulanceId: string) =>
  s.cases.find((c) => isOpen(c) && c.ambulanceId === ambulanceId);

export const wantedType = (c: CaseRec) => (c.critical ? 'advanced' : needs[c.type].ambulance);

export const eligibleAmbulances = (s: DemoState, c: CaseRec, now: number): AmbulanceRec[] =>
  s.ambulances.filter((a) => !ambulanceBlock(s, c, a, now, new Set()));

export const ambulanceReason = (a: AmbulanceRec, seconds: number) =>
  say.ambulanceWhy(a.number, say.ambulanceType[a.type], Math.max(1, Math.ceil(seconds / 60)));

export function chooseAmbulance(s: DemoState, c: CaseRec, now: number) {
  const ranked = eligibleAmbulances(s, c, now)
    .map((a) => ({ a, seconds: roadSeconds(a.position, c.position) }))
    .sort((x, y) => x.seconds - y.seconds);
  // A real driver who is on duty is asked first, so the demo can be driven by hand.
  const pick = ranked.find((r) => isHuman(r.a, now)) ?? ranked[0];
  return pick ? { ambulance: pick.a, reason: ambulanceReason(pick.a, pick.seconds) } : null;
}

export const eligibleHospitals = (s: DemoState, c: CaseRec): HospitalRec[] =>
  s.hospitals.filter((h) => !hospitalBlock(c, h));

export function chooseHospital(s: DemoState, c: CaseRec) {
  const { speciality, ward } = needs[c.type];
  const rank = (list: HospitalRec[]) =>
    list
      .map((h) => ({ h, seconds: roadSeconds(c.position, h.position) }))
      .sort((x, y) => x.seconds - y.seconds);
  const min = (seconds: number) => Math.max(1, Math.ceil(seconds / 60));
  const best = rank(eligibleHospitals(s, c))[0];
  if (best) {
    const nearer = rank(s.hospitals).find(
      (r) => r.seconds < best.seconds && !c.excludedHospitals.includes(r.h.id),
    );
    const why = nearer ? say.skipped(nearer.h.name, min(nearer.seconds), hospitalBlock(c, nearer.h)) : '';
    const reason = say.hospitalWhy(
      best.h.name,
      say.specialist[speciality],
      say.ward[ward],
      freeBeds(best.h, ward),
      min(best.seconds),
      why,
    );
    return { hospital: best.h, ward, reason: reason.trim(), complete: true };
  }
  const fallback = rank(
    s.hospitals.filter(
      (h) => h.accepting && freeBeds(h, 'emergency') > 0 && !c.excludedHospitals.includes(h.id),
    ),
  )[0];
  if (!fallback) return null;
  return {
    hospital: fallback.h,
    ward: 'emergency' as Ward,
    reason: say.noHospital(fallback.h.name),
    complete: false,
  };
}
