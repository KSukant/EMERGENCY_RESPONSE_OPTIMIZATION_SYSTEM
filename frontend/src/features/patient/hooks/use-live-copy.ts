import type { CaseDetail } from '@/shared/api/contract';
import { ambulanceShare, prepShare, stageOf } from '@/shared/lib/case-view';
import { etaSeconds } from '@/shared/lib/path';
import { ago, minutes } from '@/shared/lib/time';
import { patient as t } from '../strings';

/** What the sheet says for this case right now. */
export function liveCopy(c: CaseDetail, now: number) {
  const stage = stageOf(c);
  const copy = t.stage[stage];
  const number = c.ambulance?.number;
  let big: string | number = copy.big;
  let line = copy.line;
  // With no signal from the driver, the estimate stays where it was when we last heard.
  const at = c.driverOffline ? (c.ambulance?.lastSeenAt ?? now) : now;
  const eta = (leg: typeof c.legToPatient, sent: number | null) =>
    minutes(leg ? etaSeconds(leg, at) : (sent ?? 0));
  if (stage === 'to_patient') {
    const left = eta(c.legToPatient, c.etaToPatient);
    big = left || 'Here';
    line = left ? t.until(number ?? '') : t.here;
  } else if (stage === 'to_hospital') {
    const left = eta(c.legToHospital, c.etaToHospital);
    big = left || 'Here';
  }
  const offline = c.driverOffline;
  if (offline && typeof big === 'number') line = t.offline.estimate;
  const changed = !!c.hospitalChange && !['received', 'cancelled', 'arrived'].includes(stage);
  const hospital =
    stage === 'cancelled'
      ? t.hospitalState.released
      : stage === 'received'
        ? t.hospitalState.received
        : !c.hospital
          ? t.hospitalState.choosing
          : !c.prep.bed
            ? t.hospitalState.asking
            : !c.prep.doctor
              ? t.hospitalState.held
              : t.hospitalState.ready;
  return {
    stage,
    offline,
    changed,
    big,
    line,
    pill: offline
      ? t.offline.pill
      : changed
        ? t.changed.pill
        : stage === 'to_patient' && c.ambulance
          ? t.driving(c.ambulance.driverName)
          : copy.pill,
    ambulance: {
      name: t.ambulanceName(number),
      state: offline ? t.offline.body(ago(c.ambulance?.lastSeenAt ?? now, now)) : copy.ambulance,
      share: ambulanceShare(c, now),
    },
    hospital: {
      name: c.hospital?.name ?? t.hospitalName,
      state: hospital,
      share: stage === 'received' ? 1 : prepShare(c.prep),
    },
    tipTitle: copy.tipTitle,
    tip:
      ('tip' in copy && copy.tip) ||
      (stage === 'to_hospital' && c.prep.bed && c.hospital ? t.bedHeld(c.hospital.gate) : t.tips[c.type]),
    callDriver: ['to_patient', 'with_patient', 'to_hospital'].includes(stage)
      ? c.ambulance?.driverPhone
      : undefined,
    canCancel: ['finding', 'offered', 'to_patient', 'no_ambulance'].includes(stage),
    open: !['received', 'cancelled'].includes(stage),
  };
}
