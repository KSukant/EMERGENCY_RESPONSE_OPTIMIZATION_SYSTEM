/** Every ambulance and hospital that was looked at, and why each passes or fails. */
import type { OptionCheck } from '@/shared/api/contract-desk';
import { freeBeds, heldFor } from './beds';
import { busyWith, needs, wantedType } from './choose';
import { FRESH_MS, roadSeconds } from './core';
import { say } from './strings';
import type { AmbulanceRec, CaseRec, DemoState, HospitalRec } from './types';

const minutes = (seconds: number) => Math.max(1, Math.ceil(seconds / 60));

/** Empty when the ambulance can take the case. Busy with a case in `ignore` does not count. */
export function ambulanceBlock(
  s: DemoState,
  c: CaseRec,
  a: AmbulanceRec,
  now: number,
  ignore = new Set([c.id]),
) {
  if (!a.onDuty) return say.why.offDuty;
  if (now - a.lastSeenAt >= FRESH_MS) return say.why.oldGps;
  if (wantedType(c) === 'advanced' && a.type !== 'advanced') return say.why.basic;
  const busy = busyWith(s, a.id);
  if (busy && !ignore.has(busy.id)) return say.why.busy;
  if (c.excludedAmbulances.includes(a.id)) return say.why.saidNo;
  return '';
}

export function hospitalBlock(c: CaseRec, h: HospitalRec) {
  const { speciality, ward } = needs[c.type];
  if (!h.accepting) return say.why.stopped(h.stopReason);
  if (!h.specialists[speciality]) return say.noSpecialist(say.specialist[speciality]);
  if (!freeBeds(h, ward) && !heldFor(h, c.id)) return say.noBed(say.ward[ward]);
  if (c.excludedHospitals.includes(h.id)) return say.why.declined;
  return '';
}

export const ambulanceOptions = (s: DemoState, c: CaseRec, now: number): OptionCheck[] =>
  s.ambulances
    .map((a) => {
      const chosen = a.id === c.ambulanceId;
      const block = chosen ? '' : ambulanceBlock(s, c, a, now);
      return {
        id: a.id,
        name: say.ambulanceName(a.number),
        minutes: minutes(roadSeconds(a.position, c.position)),
        passes: !block,
        reason: chosen ? say.why.chosen : block || say.why.free(say.ambulanceType[a.type]),
      };
    })
    .sort((x, y) => x.minutes - y.minutes);

export const hospitalOptions = (s: DemoState, c: CaseRec): OptionCheck[] =>
  s.hospitals
    .map((h) => {
      const chosen = h.id === c.hospitalId && c.hospitalState !== 'released';
      const block = chosen ? '' : hospitalBlock(c, h);
      const { speciality, ward } = needs[c.type];
      return {
        id: h.id,
        name: h.name,
        minutes: minutes(roadSeconds(c.position, h.position)),
        passes: !block,
        reason: chosen
          ? say.why.chosen
          : block || say.why.ready(say.specialist[speciality], say.ward[ward], freeBeds(h, ward)),
      };
    })
    .sort((x, y) => x.minutes - y.minutes);
