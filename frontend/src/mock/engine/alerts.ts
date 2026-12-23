/** Things the control room should act on, raised and cleared from what is true now. */
import type { AlertKind } from '@/shared/api/contract-desk';
import { needs } from './choose';
import { isOpen, nextId } from './core';
import { say } from './strings';
import type { DemoState } from './types';

const OFFLINE_MS = 120_000;
export const OLD_CHECK_MS = 30 * 60_000;

type Wanted = { kind: AlertKind; caseId: string | null; hospitalId: string | null };

function wanted(s: DemoState, now: number): Wanted[] {
  const list: Wanted[] = [];
  for (const c of s.cases.filter(isOpen)) {
    const add = (kind: AlertKind, when: unknown) =>
      when && list.push({ kind, caseId: c.id, hospitalId: c.hospitalId });
    const a = s.ambulances.find((x) => x.id === c.ambulanceId);
    const h = s.hospitals.find((x) => x.id === c.hospitalId);
    add('no_ambulance', c.noAmbulance);
    add('driver_offline', a && c.state !== 'offered' && now - a.lastSeenAt > OFFLINE_MS);
    add('all_declined', c.hospitalState === 'released' || c.partialHospital);
    add(
      'doctor_off',
      h && c.state !== 'handed_over' && !h.specialists[needs[c.type].speciality] && !c.partialHospital,
    );
    add('guest_unverified', !c.verified);
    add('second_warning', c.reporter.badge === 'red');
    add('wrong_place', c.wrongPlace);
  }
  for (const h of s.hospitals) {
    if (h.checks.some((w) => now - w.confirmedAt > OLD_CHECK_MS))
      list.push({ kind: 'old_bed_check', caseId: null, hospitalId: h.id });
  }
  return list;
}

export function syncAlerts(s: DemoState, now: number): boolean {
  const keyOf = (w: Wanted) => `${w.kind}|${w.caseId ?? w.hospitalId}`;
  const list = wanted(s, now);
  const live = new Set(list.map(keyOf));
  let changed = false;
  for (const a of s.alerts) {
    if (a.cleared || live.has(a.key)) continue;
    a.cleared = true;
    a.doneAt ??= now;
    changed = true;
  }
  for (const w of list) {
    const key = keyOf(w);
    if (s.alerts.some((a) => a.key === key && !a.cleared)) continue;
    s.alerts.push({
      id: nextId(s, 'n'),
      key,
      cleared: false,
      ...w,
      at: now,
      nextAction: say.next[w.kind],
      doneAt: null,
    });
    changed = true;
  }
  return changed;
}
