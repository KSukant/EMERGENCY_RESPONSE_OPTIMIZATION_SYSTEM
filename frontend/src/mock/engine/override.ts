/** The control room changes a choice. Always with a written reason, always logged. */
import { audit } from './audit';
import { ambulanceReason } from './choose';
import { isOpen, log, roadSeconds } from './core';
import { makeOffer, withdrawOffer } from './dispatch';
import { announceHospital, hospitalOf, releaseBed, requestHospital } from './hospital';
import { ambulanceBlock, hospitalBlock } from './options';
import { say } from './strings';
import { Fail, type CaseRec, type DemoState, type UserRec } from './types';

export function override(
  s: DemoState,
  c: CaseRec,
  change: { ambulanceId?: string; hospitalId?: string; reason?: string },
  by: UserRec,
  now: number,
) {
  const reason = (change.reason ?? '').trim().slice(0, 200);
  if (reason.length < 5) throw new Fail(422, 'reason_required', 'Write why you are changing this.');
  if (!isOpen(c)) throw new Fail(409, 'case_over', 'This case is over, so it cannot be changed.');
  const entry = { by: by.name, entity: 'case', entityId: c.id, caseId: c.id, reason };

  if (change.ambulanceId) {
    if (!['new', 'finding_ambulance', 'offered', 'to_patient'].includes(c.state))
      throw new Fail(409, 'too_late', 'The patient is already with a crew.');
    const a = s.ambulances.find((x) => x.id === change.ambulanceId);
    c.excludedAmbulances = c.excludedAmbulances.filter((id) => id !== change.ambulanceId);
    const block = a ? ambulanceBlock(s, c, a, now) : say.why.offDuty;
    if (!a || block) throw new Fail(409, 'cannot_take', block);
    const before = s.ambulances.find((x) => x.id === c.ambulanceId);
    withdrawOffer(s, c, now);
    c.legToPatient = null;
    makeOffer(s, c, a, ambulanceReason(a, roadSeconds(a.position, c.position)), now);
    log(s, c, 'override', by.name, say.overrideAmbulance(a.number, reason), now);
    audit(s, now, {
      ...entry,
      action: 'override_ambulance',
      before: before ? say.ambulanceName(before.number) : '-',
      after: say.ambulanceName(a.number),
    });
  }

  if (change.hospitalId) {
    const h = s.hospitals.find((x) => x.id === change.hospitalId);
    c.excludedHospitals = c.excludedHospitals.filter((id) => id !== change.hospitalId);
    const block = h ? hospitalBlock(c, h) : say.why.declined;
    if (!h || block) throw new Fail(409, 'cannot_take', block);
    const before = hospitalOf(s, c);
    releaseBed(s, c, now);
    requestHospital(s, c, h, now, true);
    c.reason.hospital = say.overrideHospital(h.name, reason);
    log(s, c, 'override', by.name, c.reason.hospital, now);
    announceHospital(s, c, h, reason, now);
    audit(s, now, { ...entry, action: 'override_hospital', before: before?.name ?? '-', after: h.name });
  }
}
