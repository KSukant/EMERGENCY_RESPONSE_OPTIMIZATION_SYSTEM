import type { CaseState, Position } from '@/shared/api/contract';
import { pathOf } from '@/shared/lib/path';
import { METRES_PER_UNIT } from '@/shared/lib/city-plan';
import { roadRoute } from '@/shared/lib/roads';
import type { AmbulanceRec, CaseRec, DemoState } from './types';

export const OFFER_MS = 30_000;
/** GPS older than this is not trusted. */
export const FRESH_MS = 60_000;
/** A driver tab in the background may report only once a minute. */
export const HUMAN_MS = 75_000;
const METRES_PER_SECOND = 30 / 3.6;

export const OPEN: CaseState[] = [
  'new',
  'finding_ambulance',
  'offered',
  'to_patient',
  'with_patient',
  'to_hospital',
  'handed_over',
];
export const isOpen = (c: CaseRec) => OPEN.includes(c.state);

export const nextId = (s: DemoState, prefix: string) => `${prefix}${++s.seq}`;

export function log(s: DemoState, c: CaseRec, kind: string, by: string, text: string, now: number) {
  s.events.push({ id: nextId(s, 'e'), caseId: c.id, at: now, kind, by, text });
}

export function setState(c: CaseRec, state: CaseState, now: number) {
  c.state = state;
  c.times[state] = now;
}

/** A road leg from a to b, starting now. `duration` is real milliseconds in this demo's sped-up time. */
export function makeLeg(s: DemoState, from: Position, to: Position, now: number) {
  const points = roadRoute(from, to);
  const metres = pathOf(points).total * METRES_PER_UNIT;
  return { points, startedAt: now, duration: Math.max(1000, (metres / METRES_PER_SECOND / s.speed) * 1000) };
}

/** Road time in real-world seconds, for choosing and for showing minutes. */
export const roadSeconds = (from: Position, to: Position) =>
  (pathOf(roadRoute(from, to)).total * METRES_PER_UNIT) / METRES_PER_SECOND;

export const roadMetres = (from: Position, to: Position) =>
  pathOf(roadRoute(from, to)).total * METRES_PER_UNIT;

export const isHuman = (a: AmbulanceRec, now: number) => a.humanSeenAt > 0 && now - a.humanSeenAt < HUMAN_MS;
