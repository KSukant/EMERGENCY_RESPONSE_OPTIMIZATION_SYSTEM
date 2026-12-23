/** The simulated hospital side: ask, hold a bed, call the doctor, send a trolley. */
import type { Ward } from '@/shared/api/contract';
import { chooseHospital, needs } from './choose';
import { log, makeLeg, roadSeconds } from './core';
import { say } from './strings';
import type { CaseRec, DemoState } from './types';

export const hospitalOf = (s: DemoState, c: CaseRec) =>
  s.hospitals.find((h) => h.id === c.hospitalId) ?? null;

const wardOf = (c: CaseRec): Ward =>
  (Object.keys(say.bed) as Ward[]).find((w) => c.bedName.startsWith(say.bed[w])) ?? needs[c.type].ward;

export function releaseBed(s: DemoState, c: CaseRec, now: number) {
  const h = hospitalOf(s, c);
  if (h && c.prep.bed) {
    const beds = h.beds[wardOf(c)];
    beds.free = Math.min(beds.total, beds.free + 1);
    beds.updatedAt = now;
  }
  c.prep = { bed: false, doctor: false, trolley: false };
}

export function askHospital(s: DemoState, c: CaseRec, now: number) {
  const pick = chooseHospital(s, c);
  if (!pick) {
    c.hospitalState = 'released';
    return false;
  }
  c.hospitalId = pick.hospital.id;
  c.hospitalState = 'asking';
  c.askedAt = now;
  c.reason.hospital = pick.reason;
  c.bedName = say.bed[pick.ward];
  const other = say.otherDoctors[s.hospitals.indexOf(pick.hospital) - 1];
  c.doctorName = other ? `Dr. ${other}` : say.doctor[needs[c.type].speciality];
  log(
    s,
    c,
    pick.complete ? 'hospital' : 'alert',
    'EROS',
    pick.complete ? say.hospitalAlert(pick.hospital.name) : pick.reason,
    now,
  );
  return true;
}

/** Drop this hospital and ask the next one. With the patient on board the driver must confirm. */
export function changeHospital(s: DemoState, c: CaseRec, now: number, why: string) {
  const old = hospitalOf(s, c);
  if (!old) return;
  releaseBed(s, c, now);
  c.excludedHospitals.push(old.id);
  log(s, c, 'hospital_problem', old.name, why, now);
  if (!askHospital(s, c, now)) return;
  const next = hospitalOf(s, c)!;
  log(s, c, 'hospital_changed', 'EROS', say.changed(next.name), now);
  c.hospitalChange = { name: next.name, reason: why, at: now, confirmed: false };
  const from = s.ambulances.find((a) => a.id === c.ambulanceId)?.position;
  if (c.state === 'to_hospital' && from) c.legToHospital = makeLeg(s, from, next.position, now);
}

/** Preparation is spread over the drive, so the screens fill up while the ambulance moves. */
export function tickHospital(s: DemoState, c: CaseRec, now: number): boolean {
  const h = hospitalOf(s, c);
  if (!h || c.hospitalState === 'released') {
    return !c.hospitalId || c.hospitalState === 'released' ? askHospital(s, c, now) : false;
  }
  const drive = Math.max(12_000, ((roadSeconds(c.position, h.position) + 240) / s.speed) * 1000);
  const since = now - c.askedAt;
  if (!c.prep.bed && since >= Math.min(4000, drive * 0.15)) {
    if (s.flags.hospitalDeclines) {
      s.flags.hospitalDeclines = false;
      changeHospital(s, c, now, say.declined(h.name));
      return true;
    }
    const ward = wardOf(c);
    if (h.beds[ward].free < 1) {
      changeHospital(s, c, now, say.bedLost(h.name));
      return true;
    }
    h.beds[ward].free -= 1;
    h.beds[ward].updatedAt = now;
    c.bedName = `${say.bed[ward]} ${h.beds[ward].total - h.beds[ward].free}`;
    c.prep.bed = true;
    c.hospitalState = 'held';
    log(s, c, 'bed', h.name, say.bedHeld(c.bedName), now);
    return true;
  }
  if (c.prep.bed && !c.prep.doctor && since >= drive * 0.45) {
    c.prep.doctor = true;
    c.hospitalState = 'confirmed';
    log(s, c, 'doctor', h.name, say.doctorReady(c.doctorName), now);
    return true;
  }
  if (c.prep.doctor && !c.prep.trolley && since >= drive * 0.65) {
    c.prep.trolley = true;
    log(s, c, 'trolley', h.name, say.trolley(h.gate), now);
    return true;
  }
  return false;
}
