import type { CaseDetail, Position } from '@/shared/api/contract';
import { etaSeconds } from '@/shared/lib/path';
import { roadSeconds } from '@/shared/lib/roads';

/** Seconds until the ambulance reaches this gate, including the part still to the patient. */
export function secondsToGate(c: CaseDetail, gate: Position, now: number) {
  if (c.state === 'handed_over') return 0;
  const at = c.driverOffline ? (c.ambulance?.lastSeenAt ?? now) : now;
  if (c.state === 'to_hospital' && c.legToHospital) return etaSeconds(c.legToHospital, at);
  const onward = roadSeconds(c.position, gate);
  if (c.state === 'to_patient' && c.legToPatient) return etaSeconds(c.legToPatient, at) + onward;
  if (c.state === 'with_patient') return onward;
  return (c.ambulance ? roadSeconds(c.ambulance.position, c.position) : 600) + onward;
}
