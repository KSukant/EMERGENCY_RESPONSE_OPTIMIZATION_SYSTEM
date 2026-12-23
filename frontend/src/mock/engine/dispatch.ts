/** Finds ambulances for everyone who is waiting: one at a time, or matched together. */
import type { Offer } from '@/shared/api/contract';
import { ambulanceReason, chooseAmbulance } from './choose';
import { isHuman, isOpen, log, nextId, OFFER_MS, roadSeconds, setState } from './core';
import { match, pairKey } from './match';
import { ambulanceBlock } from './options';
import { say } from './strings';
import type { AmbulanceRec, CaseRec, DemoState } from './types';

/** A second-warning caller is called first; after this long the ambulance goes anyway. */
const CALL_FIRST_MS = 30_000;

export const waitedMinutes = (s: DemoState, c: CaseRec, now: number) =>
  ((now - c.times.new!) * s.speed) / 60_000;

export const byUrgency = (a: CaseRec, b: CaseRec) =>
  Number(b.critical) - Number(a.critical) || a.times.new! - b.times.new!;

export function makeOffer(s: DemoState, c: CaseRec, a: AmbulanceRec, reason: string, now: number) {
  c.noAmbulance = false;
  c.ambulanceId = a.id;
  c.reason.ambulance = reason;
  c.simAcceptAt = now + 4000 + ((s.seq * 1733) % 4000);
  const offer: Offer = {
    id: nextId(s, 'o'),
    caseId: c.id,
    target: a.id,
    expiresAt: now + OFFER_MS,
    answer: 'pending',
  };
  s.offers.push(offer);
  setState(c, 'offered', now);
  log(s, c, 'offered', 'EROS', say.offered(a.number), now);
}

export function withdrawOffer(s: DemoState, c: CaseRec, now: number) {
  for (const o of s.offers) if (o.caseId === c.id && o.answer === 'pending') o.answer = 'expired';
  c.ambulanceId = null;
  setState(c, 'finding_ambulance', now);
}

function none(s: DemoState, c: CaseRec, now: number) {
  // Everyone has said no: ask them again rather than leave the case stuck.
  if (c.excludedAmbulances.length && !s.flags.noAmbulance) c.excludedAmbulances = [];
  if (c.noAmbulance) return false;
  c.noAmbulance = true;
  log(s, c, 'alert', 'EROS', say.noAmbulance, now);
  return true;
}

function single(s: DemoState, c: CaseRec, now: number) {
  const pick = s.flags.noAmbulance ? null : chooseAmbulance(s, c, now);
  if (!pick) return none(s, c, now);
  makeOffer(s, c, pick.ambulance, pick.reason, now);
  return true;
}

/**
 * Two or more waiting: match them together. Offers nobody has accepted may be moved,
 * except one already on a real driver's screen.
 */
function together(s: DemoState, finding: CaseRec[], offered: CaseRec[], now: number) {
  const queue = [...finding];
  // A real driver on duty is asked first, for the first case.
  const first = chooseAmbulance(s, queue[0], now);
  if (first && isHuman(first.ambulance, now))
    makeOffer(s, queue.shift()!, first.ambulance, first.reason, now);
  const cases = [...queue, ...offered].sort(byUrgency);
  const ignore = new Set(offered.map((c) => c.id));
  const minutes: Record<string, number> = {};
  const usable = new Set<string>();
  for (const c of cases) {
    for (const a of s.ambulances) {
      if (ambulanceBlock(s, c, a, now, ignore)) continue;
      minutes[pairKey(c.id, a.id)] = roadSeconds(a.position, c.position) / 60;
      usable.add(a.id);
    }
  }
  const pairs = match(
    cases.map((c) => ({ id: c.id, critical: c.critical, waited: waitedMinutes(s, c, now) })),
    [...usable],
    minutes,
  );
  for (const c of offered) if (c.ambulanceId !== pairs[c.id]) withdrawOffer(s, c, now);
  for (const c of cases) {
    if (c.state !== 'finding_ambulance') continue;
    const a = s.ambulances.find((x) => x.id === pairs[c.id]);
    if (!a) {
      none(s, c, now);
      continue;
    }
    makeOffer(s, c, a, ambulanceReason(a, minutes[pairKey(c.id, a.id)] * 60), now);
    log(s, c, 'matched', 'EROS', say.matched(a.number), now);
  }
  return true;
}

export function dispatch(s: DemoState, now: number): boolean {
  const open = s.cases.filter(isOpen).sort(byUrgency);
  const finding = open.filter(
    (c) =>
      c.state === 'finding_ambulance' &&
      !(c.reporter.badge === 'red' && !c.redCleared && now - c.times.new! < CALL_FIRST_MS),
  );
  if (!finding.length) return false;
  const offered = open.filter((c) => {
    const a = s.ambulances.find((x) => x.id === c.ambulanceId);
    return c.state === 'offered' && a && !isHuman(a, now);
  });
  // With none to give there is nothing to match; each case is told on its own.
  if (finding.length + offered.length < 2 || s.flags.noAmbulance) {
    return finding.map((c) => single(s, c, now)).some(Boolean);
  }
  return together(s, finding, offered, now);
}
