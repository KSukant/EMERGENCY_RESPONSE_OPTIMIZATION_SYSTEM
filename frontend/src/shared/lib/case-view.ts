/** Reading a case for the live screens: which stage, how far along, what the map shows. */
import type { Case, CaseState, Leg, Position } from '@/shared/api/contract';
import type { Camera, MapScene } from '@/shared/map/city-map';
import { legProgress } from './path';

export type Stage =
  | 'finding'
  | 'offered'
  | 'to_patient'
  | 'with_patient'
  | 'to_hospital'
  | 'arrived'
  | 'received'
  | 'cancelled'
  | 'no_ambulance';

export const stageOf = (c: { state: CaseState; noAmbulance: boolean }): Stage => {
  if (c.noAmbulance && (c.state === 'finding_ambulance' || c.state === 'new')) return 'no_ambulance';
  const map: Record<CaseState, Stage> = {
    new: 'finding',
    finding_ambulance: 'finding',
    offered: 'offered',
    to_patient: 'to_patient',
    with_patient: 'with_patient',
    to_hospital: 'to_hospital',
    handed_over: 'arrived',
    closed: 'received',
    cancelled: 'cancelled',
    proven_fake: 'cancelled',
  };
  return map[c.state];
};

export const prepShare = (prep: Case['prep']) =>
  (Number(prep.bed) + Number(prep.doctor) + Number(prep.trolley)) / 3;

/** The blue lane: a little over half is the drive to the patient, the rest the drive in. */
export function ambulanceShare(
  c: { state: CaseState; legToPatient: Leg | null; legToHospital: Leg | null },
  now: number,
) {
  if (c.state === 'to_patient' && c.legToPatient) return 0.03 + legProgress(c.legToPatient, now) * 0.52;
  if (c.state === 'with_patient') return 0.55;
  if (c.state === 'to_hospital' && c.legToHospital) return 0.55 + legProgress(c.legToHospital, now) * 0.45;
  return c.state === 'handed_over' || c.state === 'closed' ? 1 : 0.03;
}

type MapInput = Pick<Case, 'state' | 'position' | 'legToPatient' | 'legToHospital' | 'prep'> & {
  ambulance: {
    id: string;
    number: string;
    position: Position;
    heading: number;
    source?: 'sim' | 'gps';
  } | null;
  hospital: { id: string; position: Position; name?: string } | null;
  driverOffline?: boolean;
};

export function caseMap(c: MapInput): { scene: Partial<MapScene>; camera: Camera } {
  const toward = c.state === 'to_patient';
  const inward = c.state === 'to_hospital' || c.state === 'with_patient';
  const stopped = c.state === 'cancelled' || c.state === 'proven_fake';
  const done = stopped || c.state === 'closed';
  const leg = c.state === 'to_patient' ? c.legToPatient : c.state === 'to_hospital' ? c.legToHospital : null;
  const assigned = !done && !['new', 'finding_ambulance', 'offered'].includes(c.state) ? c.ambulance : null;
  const waiting = !done && !inward && c.state !== 'handed_over';
  const fit = [
    waiting || c.state === 'with_patient' ? c.position : c.hospital?.position,
    assigned?.position,
    inward ? c.hospital?.position : undefined,
  ].filter((p): p is Position => !!p);
  return {
    scene: {
      ambulances: assigned
        ? [
            {
              id: assigned.id,
              label: assigned.number,
              position: assigned.position,
              heading: assigned.heading,
              leg: c.driverOffline || assigned.source === 'gps' ? null : leg,
            },
          ]
        : [],
      route: c.driverOffline ? null : leg,
      pin: toward || waiting ? c.position : null,
      hospitals:
        c.hospital && !stopped
          ? [{ id: c.hospital.id, position: c.hospital.position, name: c.hospital.name, fill: prepShare(c.prep) }]
          : [],
    },
    camera: { fit: fit.length ? fit : [c.position], zoom: 13, pad: { top: 92, bottom: 44 } },
  };
}
