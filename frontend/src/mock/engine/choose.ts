/** Who to send and where to take the patient: first remove what cannot work, then take the fastest. */
import type { CaseType, Hospital, Speciality, Ward } from '@/shared/api/contract';
import { FRESH_MS, isHuman, isOpen, roadSeconds } from './core';
import { say } from './strings';
import type { AmbulanceRec, CaseRec, DemoState } from './types';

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

export function eligibleAmbulances(s: DemoState, c: CaseRec, now: number): AmbulanceRec[] {
  const want = c.critical ? 'advanced' : needs[c.type].ambulance;
  return s.ambulances.filter(
    (a) =>
      a.onDuty &&
      now - a.lastSeenAt < FRESH_MS &&
      (want === 'basic' || a.type === 'advanced') &&
      !busyWith(s, a.id) &&
      !c.excludedAmbulances.includes(a.id),
  );
}

export function chooseAmbulance(s: DemoState, c: CaseRec, now: number) {
  const ranked = eligibleAmbulances(s, c, now)
    .map((a) => ({ a, seconds: roadSeconds(a.position, c.position) }))
    .sort((x, y) => x.seconds - y.seconds);
  // A real driver who is on duty is asked first, so the demo can be driven by hand.
  const pick = ranked.find((r) => isHuman(r.a, now)) ?? ranked[0];
  if (!pick) return null;
  const minutes = Math.max(1, Math.ceil(pick.seconds / 60));
  return {
    ambulance: pick.a,
    reason: say.ambulanceWhy(pick.a.number, say.ambulanceType[pick.a.type], minutes),
  };
}

export function eligibleHospitals(s: DemoState, c: CaseRec): Hospital[] {
  const { speciality, ward } = needs[c.type];
  return s.hospitals.filter(
    (h) => h.specialists[speciality] && h.beds[ward].free > 0 && !c.excludedHospitals.includes(h.id),
  );
}

export function chooseHospital(s: DemoState, c: CaseRec) {
  const { speciality, ward } = needs[c.type];
  const rank = (list: Hospital[]) =>
    list
      .map((h) => ({ h, seconds: roadSeconds(c.position, h.position) }))
      .sort((x, y) => x.seconds - y.seconds);
  const min = (seconds: number) => Math.max(1, Math.ceil(seconds / 60));
  const best = rank(eligibleHospitals(s, c))[0];
  if (best) {
    const nearer = rank(s.hospitals).find(
      (r) => r.seconds < best.seconds && !c.excludedHospitals.includes(r.h.id),
    );
    const why = nearer
      ? say.skipped(
          nearer.h.name,
          min(nearer.seconds),
          nearer.h.specialists[speciality]
            ? say.noBed(say.ward[ward])
            : say.noSpecialist(say.specialist[speciality]),
        )
      : '';
    const reason = say.hospitalWhy(
      best.h.name,
      say.specialist[speciality],
      say.ward[ward],
      best.h.beds[ward].free,
      min(best.seconds),
      why,
    );
    return { hospital: best.h, ward, reason: reason.trim(), complete: true };
  }
  const fallback = rank(
    s.hospitals.filter((h) => h.beds.emergency.free > 0 && !c.excludedHospitals.includes(h.id)),
  )[0];
  if (!fallback) return null;
  return {
    hospital: fallback.h,
    ward: 'emergency' as Ward,
    reason: say.noHospital(fallback.h.name),
    complete: false,
  };
}
