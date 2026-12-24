/** The hospital side: ask, hold a bed, call the doctor, send a trolley. Staff or simulator. */
import type { Ward } from '@/shared/api/contract';
import type { PrepItem, RejectReason } from '@/shared/api/contract-desk';
import { freeHeld, heldFor, holdBed } from './beds';
import { chooseHospital, needs } from './choose';
import { isStaffed, log, makeLeg, nextId, OFFER_MS, roadSeconds } from './core';
import { say } from './strings';
import { Fail, type CaseRec, type DemoState, type HospitalRec } from './types';

export const hospitalOf = (s: DemoState, c: CaseRec) =>
  s.hospitals.find((h) => h.id === c.hospitalId) ?? null;

export const pendingRequest = (s: DemoState, c: CaseRec) =>
  s.requests.find((r) => r.caseId === c.id && r.answer === 'pending');

const wardFor = (h: HospitalRec, c: CaseRec): Ward =>
  heldFor(h, c.id)?.ward ?? (c.partialHospital ? 'emergency' : needs[c.type].ward);

function clearPrep(c: CaseRec) {
  c.prep = { bed: false, doctor: false, trolley: false };
  c.bedName = '';
  c.readyAt = null;
}

export function releaseBed(s: DemoState, c: CaseRec, now: number) {
  const h = hospitalOf(s, c);
  if (h) freeHeld(h, c.id, now);
  const pending = pendingRequest(s, c);
  if (pending) pending.answer = 'expired';
  clearPrep(c);
}

/** Sends the alert to one hospital; staff or the simulator answer it within 30 seconds. */
export function requestHospital(s: DemoState, c: CaseRec, h: HospitalRec, now: number, complete: boolean) {
  c.hospitalId = h.id;
  c.hospitalState = 'asking';
  c.askedAt = now;
  c.alertAt = now;
  c.partialHospital = !complete;
  c.doctorName = h.doctors[needs[c.type].speciality];
  s.requests.push({
    id: nextId(s, 'q'),
    caseId: c.id,
    hospitalId: h.id,
    expiresAt: now + OFFER_MS,
    answer: 'pending',
    rejectReason: null,
  });
}

export function askHospital(s: DemoState, c: CaseRec, now: number) {
  const pick = chooseHospital(s, c);
  if (!pick) {
    c.hospitalState = 'released';
    return false;
  }
  c.reason.hospital = pick.reason;
  requestHospital(s, c, pick.hospital, now, pick.complete);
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

/** The driver is told of a new hospital; with the patient on board the route changes too. */
export function announceHospital(s: DemoState, c: CaseRec, h: HospitalRec, why: string, now: number) {
  log(s, c, 'hospital_changed', 'EROS', say.changed(h.name), now);
  const aboard = !['new', 'finding_ambulance', 'offered'].includes(c.state);
  c.hospitalChange = { name: h.name, reason: why, at: now, confirmed: !aboard };
  const from = s.ambulances.find((a) => a.id === c.ambulanceId)?.position;
  if ((c.state === 'to_hospital' || c.state === 'handed_over') && from) {
    c.state = 'to_hospital';
    c.legToHospital = makeLeg(s, from, h.position, now);
  }
}

/** Drop this hospital and ask the next one. */
export function changeHospital(s: DemoState, c: CaseRec, now: number, why: string) {
  const old = hospitalOf(s, c);
  if (!old) return;
  releaseBed(s, c, now);
  c.excludedHospitals.push(old.id);
  log(s, c, 'hospital_problem', old.name, why, now);
  if (askHospital(s, c, now)) announceHospital(s, c, hospitalOf(s, c)!, why, now);
}

const markReady = (c: CaseRec, now: number) => {
  c.readyAt = c.prep.bed && c.prep.doctor ? (c.readyAt ?? now) : null;
  c.hospitalState = c.readyAt ? 'confirmed' : 'held';
};

/** One of the three tiles. Holding the bed reserves a real one. */
export function setPrep(s: DemoState, c: CaseRec, item: PrepItem, done: boolean, by: string, now: number) {
  const h = hospitalOf(s, c);
  if (!h) throw new Fail(409, 'no_hospital', 'This case has no hospital now.');
  if (c.prep[item] === done) return;
  if (item === 'bed') {
    if (done) {
      const bed = holdBed(h, wardFor(h, c), c.id, now);
      if (!bed) throw new Fail(409, 'bed_taken', 'No bed is free in that ward. Free one first.');
      c.bedName = `${say.bed[bed.ward]} ${bed.number}`;
      log(s, c, 'bed', by, say.bedHeld(c.bedName), now);
    } else {
      freeHeld(h, c.id, now);
      c.bedName = '';
    }
  }
  if (item === 'doctor' && done) {
    if (!h.specialists[needs[c.type].speciality] && !c.partialHospital)
      throw new Fail(409, 'off_duty', 'That doctor is off duty. Switch them on first.');
    log(s, c, 'doctor', by, say.doctorReady(c.doctorName), now);
  }
  if (item === 'trolley' && done) log(s, c, 'trolley', by, say.trolley(h.gate), now);
  c.prep[item] = done;
  markReady(c, now);
}

export function acceptRequest(s: DemoState, c: CaseRec, by: string, now: number) {
  const req = pendingRequest(s, c);
  const h = hospitalOf(s, c);
  if (!req || !h) return;
  req.answer = 'accepted';
  log(s, c, 'hospital_accepted', by, say.hospitalAccepts(h.name), now);
  if (!holdBed(h, wardFor(h, c), c.id, now)) return changeHospital(s, c, now, say.bedLost(h.name));
  c.hospitalState = 'held';
  setPrep(s, c, 'bed', true, by, now);
}

/** The bed that "Accept" would hold, as staff read it. */
export function nextBed(h: HospitalRec, c: CaseRec) {
  const ward = wardFor(h, c);
  const bed = heldFor(h, c.id) ?? h.beds.find((b) => b.ward === ward && b.state === 'free');
  return bed ? `${say.bed[bed.ward]} ${bed.number}` : '';
}

/** One tap by staff: the bed is held, the doctor called and the trolley sent. */
export function acceptAll(s: DemoState, c: CaseRec, by: string, now: number) {
  const h = hospitalOf(s, c);
  acceptRequest(s, c, by, now);
  // the bed may have gone in the meantime, and the case with it
  if (!h || c.hospitalId !== h.id || !c.prep.bed) return;
  if (h.specialists[needs[c.type].speciality] || c.partialHospital) setPrep(s, c, 'doctor', true, by, now);
  setPrep(s, c, 'trolley', true, by, now);
}

export function rejectRequest(s: DemoState, c: CaseRec, reason: RejectReason, now: number) {
  const req = pendingRequest(s, c);
  const h = hospitalOf(s, c);
  if (!req || !h) return;
  req.answer = 'rejected';
  req.rejectReason = reason;
  changeHospital(s, c, now, say.declinedBecause(h.name, say.reject[reason]));
}

/** Answers for hospitals with nobody signed in, spread over the drive. Passes on a silent one. */
export function tickHospital(s: DemoState, c: CaseRec, now: number): boolean {
  const h = hospitalOf(s, c);
  if (!h || c.hospitalState === 'released') {
    return !c.hospitalId || c.hospitalState === 'released' ? askHospital(s, c, now) : false;
  }
  const staffed = isStaffed(h, now);
  const drive = Math.max(12_000, ((roadSeconds(c.position, h.position) + 240) / s.speed) * 1000);
  const since = now - c.askedAt;
  const req = pendingRequest(s, c);
  if (req) {
    if (!staffed && since >= 5000) {
      if (s.flags.hospitalDeclines) {
        s.flags.hospitalDeclines = false;
        changeHospital(s, c, now, say.declined(h.name));
      } else acceptRequest(s, c, h.name, now);
      return true;
    }
    if (req.expiresAt > now) return false;
    req.answer = 'expired';
    changeHospital(s, c, now, say.silentHospital(h.name));
    return true;
  }
  if (staffed || !c.prep.bed) return false;
  if (
    !c.prep.doctor &&
    since >= drive * 0.45 &&
    (h.specialists[needs[c.type].speciality] || c.partialHospital)
  ) {
    setPrep(s, c, 'doctor', true, h.name, now);
    return true;
  }
  if (c.prep.doctor && !c.prep.trolley && since >= drive * 0.65) {
    setPrep(s, c, 'trolley', true, h.name, now);
    return true;
  }
  return false;
}
