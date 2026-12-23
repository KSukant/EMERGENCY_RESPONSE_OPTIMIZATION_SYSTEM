/** Moves every open case to where it should be at time `now`. Driven by timestamps, never by counting. */
import type { Offer } from '@/shared/api/contract';
import { legPosition } from '@/shared/lib/path';
import { acceptOffer, closeCase, driverStep, rejectOffer } from './actions';
import { chooseAmbulance } from './choose';
import { isHuman, isOpen, log, nextId, OFFER_MS, setState } from './core';
import { tickHospital } from './hospital';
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

function dispatch(s: DemoState, c: CaseRec, now: number): boolean {
  const pick = s.flags.noAmbulance ? null : chooseAmbulance(s, c, now);
  if (!pick) {
    // Everyone has said no: ask them again rather than leave the case stuck.
    if (c.excludedAmbulances.length && !s.flags.noAmbulance) c.excludedAmbulances = [];
    if (c.noAmbulance) return false;
    c.noAmbulance = true;
    log(s, c, 'alert', 'EROS', say.noAmbulance, now);
    return true;
  }
  c.noAmbulance = false;
  c.ambulanceId = pick.ambulance.id;
  c.reason.ambulance = pick.reason;
  c.simAcceptAt = now + 4000 + ((s.seq * 1733) % 4000);
  const offer: Offer = {
    id: nextId(s, 'o'),
    caseId: c.id,
    target: pick.ambulance.id,
    expiresAt: now + OFFER_MS,
    answer: 'pending',
  };
  s.offers.push(offer);
  setState(c, 'offered', now);
  log(s, c, 'offered', 'EROS', say.offered(pick.ambulance.number), now);
  return true;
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

export function tick(s: DemoState, now: number): boolean {
  moveAmbulances(s, now);
  let changed = false;
  const open = s.cases
    .filter(isOpen)
    .sort((a, b) => Number(b.critical) - Number(a.critical) || a.times.new! - b.times.new!);
  for (const c of open) {
    if (c.state === 'new') {
      setState(c, 'finding_ambulance', now);
      changed = true;
    }
    if (c.state !== 'handed_over') changed = tickHospital(s, c, now) || changed;
    // An offer that ran out goes to the next ambulance at once.
    if (c.state === 'offered') changed = answerOffer(s, c, now) || changed;
    if (c.state === 'finding_ambulance') changed = dispatch(s, c, now) || changed;
    else if (c.state === 'offered') continue;
    else if (c.state === 'handed_over') {
      if (now >= c.stepDueAt) {
        closeCase(s, c, now);
        changed = true;
      }
    } else changed = simulateCrew(s, c, now) || changed;
  }
  return changed;
}
