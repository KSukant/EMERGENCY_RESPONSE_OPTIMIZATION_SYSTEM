/** "Nearest first" beside "EROS match": the people waiting now, or a made-up example. */
import type { Position } from '@/shared/api/contract';
import type { Compare, Pairing } from '@/shared/api/contract-desk';
import { toPosition, type Point } from '@/shared/lib/city-plan';
import { isOpen, roadSeconds } from './core';
import { match, nearestFirst, pairKey, type MatchCase } from './match';
import { ambulanceBlock } from './options';
import { say } from './strings';
import type { DemoState } from './types';

type Spot = { id: string; label: string; position: Position; critical: boolean };

function result(
  example: boolean,
  patients: Spot[],
  ambulances: { id: string; label: string; position: Position }[],
  cases: MatchCase[],
  minutes: Record<string, number>,
): Compare {
  const ids = ambulances.map((a) => a.id);
  const pairs = (picked: Record<string, string | null>): Pairing[] =>
    patients.map((p) => {
      const ambulanceId = picked[p.id] ?? null;
      const time = ambulanceId ? minutes[pairKey(p.id, ambulanceId)] : undefined;
      return { patientId: p.id, ambulanceId, minutes: time === undefined ? null : Math.ceil(time) };
    });
  const near = pairs(nearestFirst(cases, ids, minutes));
  const eros = pairs(match(cases, ids, minutes));
  const used = new Set([...near, ...eros].map((p) => p.ambulanceId));
  return { example, patients, ambulances: ambulances.filter((a) => used.has(a.id)), nearest: near, eros };
}

/** Kept apart from the live data: it never touches a case. */
export function exampleCompare(): Compare {
  const at = (x: number, z: number) => toPosition([x, z] as Point);
  const patients = [
    { id: 'p1', label: say.examplePatient(1), position: at(3, 12), critical: false },
    { id: 'p2', label: say.examplePatient(2), position: at(-19, 12), critical: false },
  ];
  const ambulances = [
    { id: 'A', label: 'A', position: at(-7, 12) },
    { id: 'B', label: 'B', position: at(16, 12) },
  ];
  const minutes = {
    [pairKey('p1', 'A')]: 3,
    [pairKey('p2', 'A')]: 4,
    [pairKey('p1', 'B')]: 5,
    [pairKey('p2', 'B')]: 15,
  };
  const cases = patients.map((p) => ({ id: p.id, critical: p.critical, waited: 0 }));
  return result(true, patients, ambulances, cases, minutes);
}

/** Everyone still waiting for an ambulance to reach them, as if they were decided now. */
export function liveCompare(s: DemoState, now: number): Compare {
  const waiting = s.cases
    .filter((c) => isOpen(c) && ['new', 'finding_ambulance', 'offered', 'to_patient'].includes(c.state))
    .sort((a, b) => a.times.new! - b.times.new!)
    .slice(0, 10);
  const ignore = new Set(waiting.map((c) => c.id));
  const minutes: Record<string, number> = {};
  for (const c of waiting)
    for (const a of s.ambulances)
      if (!ambulanceBlock(s, c, a, now, ignore))
        minutes[pairKey(c.id, a.id)] = roadSeconds(a.position, c.position) / 60;
  const usable = s.ambulances.filter((a) => waiting.some((c) => pairKey(c.id, a.id) in minutes));
  return result(
    false,
    waiting.map((c) => ({
      id: c.id,
      label: c.ownerId ? c.patient.name : say.guest,
      position: c.position,
      critical: c.critical,
    })),
    usable.map((a) => ({ id: a.id, label: a.number, position: a.position })),
    waiting.map((c) => ({
      id: c.id,
      critical: c.critical,
      waited: ((now - c.times.new!) * s.speed) / 60_000,
    })),
    minutes,
  );
}
