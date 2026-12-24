/** The one way to work out how long until an ambulance reaches a hospital gate. */
import type { CaseDetail, Position } from '@/shared/api/contract';
import { etaSeconds } from './path';
import { roadSeconds } from './roads';

/** Seconds still to drive to the patient, or null once the crew is there. */
export function secondsToPatient(c: CaseDetail, now: number) {
  // With no signal from the driver, the estimate stays where it was when we last heard.
  const at = c.driverOffline ? (c.ambulance?.lastSeenAt ?? now) : now;
  if (c.state === 'to_patient' && c.legToPatient) return etaSeconds(c.legToPatient, at);
  if (['new', 'finding_ambulance', 'offered'].includes(c.state))
    return c.ambulance ? roadSeconds(c.ambulance.position, c.position) : 600;
  return null;
}

/** Seconds until the ambulance reaches this gate, including the part still to the patient. */
export function secondsToGate(c: CaseDetail, gate: Position, now: number) {
  if (c.state === 'handed_over') return 0;
  const at = c.driverOffline ? (c.ambulance?.lastSeenAt ?? now) : now;
  if (c.state === 'to_hospital' && c.legToHospital) return etaSeconds(c.legToHospital, at);
  return (secondsToPatient(c, now) ?? 0) + roadSeconds(c.position, gate);
}
