/** Things people do: send, cancel, accept, step, report. */
import type { CaseExtras, CrewReport, DriverStep, ProblemKind, SosRequest } from '@/shared/api/contract';
import { inArea } from '@/shared/lib/city-plan';
import { addressFor } from '@/shared/lib/places';
import { metresBetween, NEAR_METRES } from '@/shared/lib/path';
import { addFake, addTrue, isLocked } from './badge';
import { audit } from './audit';
import { freeHeld, heldFor, setBed } from './beds';
import { needs } from './choose';
import { isOpen, log, makeLeg, nextId, setState } from './core';
import { hospitalOf, releaseBed } from './hospital';
import { openReview } from './review';
import { say } from './strings';
import { Fail, type AmbulanceRec, type CaseRec, type DemoState, type UserRec } from './types';

export function createCase(
  s: DemoState,
  req: Partial<SosRequest>,
  user: UserRec | null,
  now: number,
): CaseRec {
  const repeat = s.cases.find(
    (c) => c.clientRequestId === req.clientRequestId || (user && c.ownerId === user.id && isOpen(c)),
  );
  if (repeat) return repeat;
  if (!req.position) throw new Fail(422, 'location_required', 'Place the pin so we know where to come.');
  if (!inArea(req.position)) throw new Fail(422, 'outside_area', 'That place is outside the city we cover.');
  if (user && isLocked(user, now)) {
    throw new Fail(423, 'locked', 'SOS in the app is locked. Call 108.', { until: user.lockedUntil! });
  }
  const person = user?.savedPeople.find((p) => p.id === (req.personId ?? 'self'));
  const type = req.type ?? 'other';
  const c: CaseRec = {
    id: nextId(s, 'c'),
    type,
    critical: !req.type || type === 'heart',
    verified: !!user,
    patient: {
      name: person?.name ?? user?.name ?? 'Name not given',
      age: person?.age ?? null,
      sex: person?.sex ?? null,
    },
    callerPhone: user?.phone ?? null,
    note: '',
    photo: '',
    landmark: '',
    position: req.position,
    address: req.address?.trim() || addressFor(req.position),
    state: 'new',
    hospitalState: 'idle',
    ambulanceId: null,
    hospitalId: null,
    times: { new: now },
    prep: { bed: false, doctor: false, trolley: false },
    bedName: '',
    doctorName: '',
    crewReport: null,
    reason: { ambulance: '', hospital: '' },
    legToPatient: null,
    legToHospital: null,
    noAmbulance: false,
    hospitalChange: null,
    reporter: { badge: user?.badge ?? 'new', trueCount: user?.trueCount ?? 0 },
    ownerId: user?.id ?? null,
    clientRequestId: req.clientRequestId ?? nextId(s, 'r'),
    excludedAmbulances: [],
    excludedHospitals: [],
    simAcceptAt: 0,
    askedAt: now,
    stepDueAt: 0,
    shareToken: null,
    actionIds: [],
    alertAt: null,
    readyAt: null,
    partialHospital: false,
    redCleared: false,
    wrongPlace: false,
    scale: s.speed,
    undo: null,
  };
  s.cases.push(c);
  log(s, c, 'sos', user?.name ?? 'Guest', say.sos, now);
  return c;
}

export function updateCase(c: CaseRec, extras: CaseExtras) {
  if (extras.note !== undefined) c.note = extras.note;
  if (extras.photo !== undefined) c.photo = extras.photo;
  if (extras.age !== undefined) c.patient.age = extras.age;
  if (extras.landmark !== undefined) c.landmark = extras.landmark;
  if (extras.phone !== undefined) c.callerPhone = extras.phone;
}

export function finish(s: DemoState, c: CaseRec) {
  for (const o of s.offers) if (o.caseId === c.id && o.answer === 'pending') o.answer = 'expired';
  c.noAmbulance = false;
  c.stepDueAt = 0;
}

export function cancelCase(s: DemoState, c: CaseRec, reason: string, now: number) {
  if (!['new', 'finding_ambulance', 'offered', 'to_patient'].includes(c.state)) {
    throw new Fail(409, 'too_late', 'The ambulance has arrived, so it cannot be cancelled here.');
  }
  releaseBed(s, c, now);
  c.hospitalState = 'released';
  setState(c, 'cancelled', now);
  finish(s, c);
  log(s, c, 'cancelled', 'Caller', say.cancelled(reason), now);
}

/** The patient is inside: the bed is in use and the ambulance is free. */
export function closeCase(s: DemoState, c: CaseRec, now: number) {
  const h = hospitalOf(s, c);
  if (h) {
    const bed = heldFor(h, c.id) ?? h.beds.find((b) => b.ward === needs[c.type].ward && b.state === 'free');
    if (bed) setBed(bed, 'in_use', c.id, now);
    freeHeld(h, c.id, now);
  }
  setState(c, 'closed', now);
  finish(s, c);
  log(s, c, 'received', hospitalOf(s, c)?.name ?? 'Hospital', say.received, now);
  const owner = s.users.find((u) => u.id === c.ownerId);
  if (owner) addTrue(owner);
}

export function acceptOffer(s: DemoState, offerId: string, ambulanceId: string, now: number) {
  const offer = s.offers.find((o) => o.id === offerId && o.target === ambulanceId);
  const c = s.cases.find((x) => x.id === offer?.caseId);
  if (offer?.answer === 'accepted' && c?.ambulanceId === ambulanceId) return c;
  if (!offer || !c || offer.answer !== 'pending' || offer.expiresAt <= now || c.state !== 'offered') {
    throw new Fail(409, 'offer_gone', 'This case has already moved on.');
  }
  const a = s.ambulances.find((x) => x.id === ambulanceId)!;
  offer.answer = 'accepted';
  c.ambulanceId = a.id;
  c.legToPatient = makeLeg(s, a.position, c.position, now);
  setState(c, 'to_patient', now);
  log(s, c, 'accepted', a.driverName, say.accepted(a.number), now);
  return c;
}

export function rejectOffer(s: DemoState, offerId: string, ambulanceId: string, now: number) {
  const offer = s.offers.find((o) => o.id === offerId && o.target === ambulanceId);
  const c = s.cases.find((x) => x.id === offer?.caseId);
  if (!offer || !c || offer.answer !== 'pending')
    throw new Fail(409, 'offer_gone', 'This case has already moved on.');
  offer.answer = 'rejected';
  c.excludedAmbulances.push(ambulanceId);
  c.ambulanceId = null;
  setState(c, 'finding_ambulance', now);
  const a = s.ambulances.find((x) => x.id === ambulanceId)!;
  log(s, c, 'rejected', a.driverName, say.rejected(a.number), now);
}

const order: Record<
  Exclude<DriverStep, 'confirm_hospital' | 'undo'>,
  { from: CaseRec['state']; to: CaseRec['state'] }
> = {
  reached: { from: 'to_patient', to: 'with_patient' },
  picked: { from: 'with_patient', to: 'to_hospital' },
  arrived: { from: 'to_hospital', to: 'handed_over' },
};

export function driverStep(s: DemoState, c: CaseRec, step: DriverStep, actionId: string, now: number) {
  if (c.actionIds.includes(actionId)) return;
  if (step === 'undo') {
    undoStep(s, c, now);
  } else if (step === 'confirm_hospital') {
    if (c.hospitalChange) c.hospitalChange.confirmed = true;
  } else {
    const { from, to } = order[step];
    if (c.state !== from) throw new Fail(409, 'wrong_step', 'That step does not fit where this case is now.');
    const a = s.ambulances.find((x) => x.id === c.ambulanceId)!;
    c.undo = { from, to, at: now, legToPatient: c.legToPatient, legToHospital: c.legToHospital };
    if (step === 'reached')
      c.legToPatient = c.legToPatient && { ...c.legToPatient, startedAt: now - c.legToPatient.duration };
    if (step === 'picked') {
      const h = hospitalOf(s, c);
      if (h) c.legToHospital = makeLeg(s, c.position, h.position, now);
    }
    if (step === 'arrived') {
      c.legToHospital = c.legToHospital && { ...c.legToHospital, startedAt: now - c.legToHospital.duration };
      c.stepDueAt = now + 6000;
    }
    setState(c, to, now);
    log(s, c, step, a.driverName, say[step], now);
  }
  c.actionIds.push(actionId);
}

/** A wrong tap is taken back at once, never after the hospital has the patient. */
export const UNDO_MS = 6000;

function undoStep(s: DemoState, c: CaseRec, now: number) {
  const u = c.undo;
  if (!u || c.state !== u.to || now - u.at > UNDO_MS)
    throw new Fail(409, 'undo_over', 'It is too late to undo that step.');
  const a = s.ambulances.find((x) => x.id === c.ambulanceId)!;
  // the ambulance carries on from where it was when the button was pressed
  const later = (leg: CaseRec['legToPatient']) => leg && { ...leg, startedAt: leg.startedAt + now - u.at };
  c.legToPatient = later(u.legToPatient);
  c.legToHospital = later(u.legToHospital);
  delete c.times[u.to];
  c.state = u.from;
  c.stepDueAt = 0;
  c.undo = null;
  log(s, c, 'undo', a.driverName, say.undone(a.number), now);
  audit(s, now, {
    by: a.driverName,
    action: 'undo_step',
    entity: 'case',
    entityId: c.id,
    caseId: c.id,
    before: say.step[u.to as keyof typeof say.step],
    after: say.step[u.from as keyof typeof say.step],
    reason: '',
  });
}

export function crewReport(s: DemoState, c: CaseRec, report: CrewReport, actionId: string, now: number) {
  if (c.actionIds.includes(actionId)) return;
  c.crewReport = report;
  c.actionIds.push(actionId);
  log(s, c, 'crew', 'Crew', say.crew, now);
}

export function problem(
  s: DemoState,
  c: CaseRec,
  a: AmbulanceRec,
  input: {
    kind: ProblemKind;
    callAttempted: boolean;
    callAnswered: boolean;
    note: string;
    actionId: string;
  },
  now: number,
) {
  if (c.actionIds.includes(input.actionId)) return;
  if (input.kind === 'breakdown') {
    a.onDuty = false;
    c.excludedAmbulances.push(a.id);
    if (c.state === 'with_patient' || c.state === 'to_hospital') {
      c.position = a.position;
      c.address = 'Where the ambulance stopped';
    }
    c.ambulanceId = null;
    c.legToPatient = c.legToHospital = null;
    setState(c, 'finding_ambulance', now);
    log(s, c, 'breakdown', a.driverName, say.breakdown(a.number), now);
  } else if (input.kind === 'wrong_place') {
    c.wrongPlace = true;
    log(s, c, 'alert', a.driverName, say.wrongPlace, now);
  } else if (input.kind === 'no_patient') {
    if (metresBetween(a.position, c.position) > NEAR_METRES)
      throw new Fail(409, 'not_there', 'GPS does not show you at the place yet.');
    if (!input.callAttempted) throw new Fail(409, 'call_first', 'Call the caller first.');
    releaseBed(s, c, now);
    c.hospitalState = 'released';
    setState(c, 'cancelled', now);
    finish(s, c);
    log(s, c, 'no_patient', a.driverName, say.noPatient, now);
    openReview(s, c, {
      gpsOk: true,
      callAttempted: input.callAttempted,
      callAnswered: input.callAnswered,
      driverNote: input.note.slice(0, 300),
    });
  } else if (!s.events.some((e) => e.caseId === c.id && e.kind === 'second')) {
    log(s, c, 'second', a.driverName, say.second, now);
    const extra = createCase(
      s,
      { type: c.type, position: c.position, address: c.address, clientRequestId: `${c.id}-second` },
      null,
      now,
    );
    extra.critical = true;
    extra.verified = c.verified;
    extra.callerPhone = c.callerPhone;
  }
  c.actionIds.push(input.actionId);
}

export function setDuty(s: DemoState, a: AmbulanceRec, onDuty: boolean, by: string, now: number) {
  if (a.onDuty === onDuty) return;
  const word = (on: boolean) => (on ? 'on duty' : 'off duty');
  audit(s, now, {
    by,
    action: 'duty',
    entity: 'ambulance',
    entityId: a.id,
    caseId: null,
    before: word(a.onDuty),
    after: word(onDuty),
    reason: '',
  });
  a.onDuty = onDuty;
}

/** Only after an admin's decision, or the demo tool. */
export function markFake(s: DemoState, c: CaseRec, now: number) {
  const owner = s.users.find((u) => u.id === c.ownerId);
  if (!owner || c.state === 'proven_fake') return;
  releaseBed(s, c, now);
  setState(c, 'proven_fake', now);
  finish(s, c);
  log(s, c, 'fake', 'Admin', say.fake, now);
  addFake(owner, c.id, now);
}
