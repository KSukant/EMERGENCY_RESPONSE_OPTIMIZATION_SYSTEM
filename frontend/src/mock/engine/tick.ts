/** Moves every open case to where it should be at time `now`. Driven by timestamps, never by counting. */
import { legPosition } from '@/shared/lib/path';
import { acceptOffer, closeCase, driverStep, rejectOffer } from './actions';
import { syncAlerts } from './alerts';
import { isHuman, isOpen, isStaffed, log, nextId, setState } from './core';
import { byUrgency, dispatch } from './dispatch';
import { acceptRequest, hospitalOf, pendingRequest, tickHospital } from './hospital';
import { say } from './strings';
import type { AmbulanceRec, CaseRec, DemoState } from './types';

const ambulance = (s: DemoState, id: string | null) => s.ambulances.find((a) => a.id === id);
const offline = (s: DemoState, a: AmbulanceRec | undefined) => !!a && s.flags.offlineAmbulanceId === a.id;

export function moveAmbulances(s: DemoState, now: number) {
  for (const a of s.ambulances) {
    if (a.stale || offline(s, a)) continue;
    if (!isHuman(a, now)) a.lastSeenAt = now;
    if (a.source === 'gps' && isHuman(a, now)) continue;
    const c = s.cases.find((x) => isOpen(x) && x.ambulanceId === a.id);
    const leg = c?.state === 'to_patient' || c?.state === 'with_patient' ? c.legToPatient : c?.legToHospital;
    if (!c || !leg || c.state === 'offered') continue;
    const at = legPosition(leg, now);
    a.position = at.position;
    a.heading = at.heading;
  }
}

function answerOffer(s: DemoState, c: CaseRec, now: number): boolean {
  const offer = s.offers.find((o) => o.caseId === c.id && o.answer === 'pending');
  const a = ambulance(s, c.ambulanceId);
  if (!offer || !a) {
    c.ambulanceId = null;
    setState(c, 'finding_ambulance', now);
    return true;
  }
  if (s.flags.driverRejects) {
    s.flags.driverRejects = false;
    rejectOffer(s, offer.id, a.id, now);
    return true;
  }
  if (offer.expiresAt <= now) {
    offer.answer = 'expired';
    c.excludedAmbulances.push(a.id);
    c.ambulanceId = null;
    setState(c, 'finding_ambulance', now);
    log(s, c, 'silent', 'EROS', say.silent(a.number), now);
    return true;
  }
  if (!isHuman(a, now) && !offline(s, a) && now >= c.simAcceptAt) {
    acceptOffer(s, offer.id, a.id, now);
    return true;
  }
  return false;
}

/** A simulated crew presses the buttons a real driver would. */
function simulateCrew(s: DemoState, c: CaseRec, now: number): boolean {
  const a = ambulance(s, c.ambulanceId);
  if (!a || isHuman(a, now) || offline(s, a)) return false;
  const arrived = (leg: CaseRec['legToPatient']) => !!leg && now >= leg.startedAt + leg.duration;
  const due = (wait: number) => {
    if (!c.stepDueAt) c.stepDueAt = now + wait;
    if (now < c.stepDueAt) return false;
    c.stepDueAt = 0;
    return true;
  };
  if (c.hospitalChange && !c.hospitalChange.confirmed) c.hospitalChange.confirmed = true;
  if (c.state === 'to_patient' && arrived(c.legToPatient) && due(1500)) {
    driverStep(s, c, 'reached', nextId(s, 'sim'), now);
  } else if (c.state === 'with_patient' && due(8000)) {
    c.crewReport ??= { awake: true, breathing: true, oxygen: false, note: '' };
    driverStep(s, c, 'picked', nextId(s, 'sim'), now);
  } else if (c.state === 'to_hospital' && arrived(c.legToHospital) && due(1500)) {
    driverStep(s, c, 'arrived', nextId(s, 'sim'), now);
  } else return false;
  return true;
}

/** Stopping new patients ends by itself; simulated wards keep their own checks fresh. */
function tickWards(s: DemoState, now: number) {
  let changed = false;
  for (const h of s.hospitals) {
    if (!h.accepting && h.acceptingAgainAt && now >= h.acceptingAgainAt) {
      h.accepting = true;
      h.acceptingAgainAt = null;
      h.stopReason = '';
      changed = true;
    }
    if (isStaffed(h, now)) continue;
    for (const w of h.checks) if (!w.forced && now - w.confirmedAt > 25 * 60_000) w.confirmedAt = now;
  }
  return changed;
}

export function tick(s: DemoState, now: number): boolean {
  moveAmbulances(s, now);
  let changed = tickWards(s, now);
  for (const c of s.cases.filter(isOpen).sort(byUrgency)) {
    if (c.state === 'new') {
      setState(c, 'finding_ambulance', now);
      changed = true;
    }
    if (c.state !== 'handed_over' || pendingRequest(s, c)) changed = tickHospital(s, c, now) || changed;
    // An offer that ran out goes to the next ambulance at once.
    if (c.state === 'offered') changed = answerOffer(s, c, now) || changed;
    else if (c.state === 'handed_over') {
      const h = hospitalOf(s, c);
      // Signed-in staff close the case themselves with "Patient received".
      if (h && !isStaffed(h, now) && now >= c.stepDueAt) {
        acceptRequest(s, c, h.name, now);
        closeCase(s, c, now);
        changed = true;
      }
    } else if (c.state !== 'finding_ambulance') changed = simulateCrew(s, c, now) || changed;
  }
  changed = dispatch(s, now) || changed;
  return syncAlerts(s, now) || changed;
}
