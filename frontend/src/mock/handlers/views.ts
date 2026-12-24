/** Turn stored records into the shapes of the contract. */
import type {
  Ambulance,
  Case,
  CaseDetail,
  DriverState,
  Hospital,
  LiveView,
  OfferCard,
  User,
} from '@/shared/api/contract';
import type { HospitalBoard } from '@/shared/api/contract-desk';
import { secondsToGate, secondsToPatient } from '@/shared/lib/eta';
import { legProgress } from '@/shared/lib/path';
import { freeBeds, WARD_SIZE } from '../engine/beds';
import { needs, wantedType } from '../engine/choose';
import { nextBed } from '../engine/hospital';
import { isOpen, roadMetres, roadSeconds } from '../engine/core';
import type { AmbulanceRec, CaseRec, DemoState, HospitalRec, UserRec } from '../engine/types';
import type { Ward } from '@/shared/api/contract';

export function userView(u: UserRec): User {
  const {
    id,
    name,
    phone,
    role,
    badge,
    fakeCount,
    trueCount,
    lockedUntil,
    savedPeople,
    hospitalId,
    fakeReports,
    isAdmin,
    active,
  } = u;
  return {
    id,
    name,
    phone,
    role,
    badge,
    fakeCount,
    trueCount,
    lockedUntil,
    savedPeople,
    hospitalId,
    fakeReports,
    isAdmin,
    active,
  };
}

export function hospitalView(h: HospitalRec): Hospital {
  const { id, name, position, gate, specialists, doctors, accepting, acceptingAgainAt, stopReason } = h;
  const count = (ward: Ward) => ({
    total: WARD_SIZE[ward],
    free: freeBeds(h, ward),
    updatedAt: Math.max(...h.beds.filter((b) => b.ward === ward).map((b) => b.updatedAt)),
  });
  return {
    id,
    name,
    position,
    gate,
    specialists,
    doctors,
    accepting,
    acceptingAgainAt,
    stopReason,
    beds: {
      icu: count('icu'),
      emergency: count('emergency'),
      general: count('general'),
      labour: count('labour'),
    },
  };
}

export function ambulanceView(a: AmbulanceRec): Ambulance {
  const { id, number, type, driverName, driverPhone, onDuty, position, heading, lastSeenAt, source } = a;
  return { id, number, type, driverName, driverPhone, onDuty, position, heading, lastSeenAt, source };
}

export function caseView(s: DemoState, c: CaseRec, now: number): Case {
  const {
    ownerId,
    clientRequestId,
    excludedAmbulances,
    excludedHospitals,
    simAcceptAt,
    askedAt,
    stepDueAt,
    shareToken,
    actionIds,
    alertAt,
    readyAt,
    partialHospital,
    redCleared,
    wrongPlace,
    scale,
    undo,
    ...rest
  } = c;
  void [
    ownerId,
    clientRequestId,
    excludedAmbulances,
    excludedHospitals,
    simAcceptAt,
    askedAt,
    stepDueAt,
    shareToken,
    actionIds,
    alertAt,
    readyAt,
    partialHospital,
    redCleared,
    wrongPlace,
    undo,
  ];
  const span = (from?: number, to?: number) =>
    from && to ? Math.max(1, Math.round(((to - from) * scale) / 60_000)) : null;
  const left = (leg: CaseRec['legToPatient']) =>
    leg ? ((1 - legProgress(leg, now)) * leg.duration * s.speed) / 1000 : null;
  return {
    ...rest,
    hospitalName: s.hospitals.find((h) => h.id === c.hospitalId)?.name ?? null,
    etaToPatient: c.state === 'to_patient' ? left(c.legToPatient) : null,
    etaToHospital: c.state === 'to_hospital' ? left(c.legToHospital) : null,
    took: {
      reached: span(c.times.new, c.times.with_patient),
      drive: span(c.times.to_patient, c.times.with_patient),
      hospital: span(c.times.to_hospital, c.times.handed_over),
    },
  };
}

export function detailView(s: DemoState, c: CaseRec, now: number): CaseDetail {
  const a = s.ambulances.find((x) => x.id === c.ambulanceId);
  const h = s.hospitals.find((x) => x.id === c.hospitalId);
  return {
    ...caseView(s, c, now),
    ambulance: a ? ambulanceView(a) : null,
    hospital: h ? hospitalView(h) : null,
    driverOffline: !!a && isOpen(c) && c.state !== 'offered' && now - a.lastSeenAt > 40_000,
    events: s.events.filter((e) => e.caseId === c.id),
  };
}

export function offerCard(s: DemoState, a: AmbulanceRec, now: number): OfferCard | null {
  const offer = s.offers.find((o) => o.target === a.id && o.answer === 'pending' && o.expiresAt > now);
  const c = s.cases.find((x) => x.id === offer?.caseId);
  if (!offer || !c) return null;
  return {
    ...offer,
    type: c.type,
    critical: c.critical,
    age: c.patient.age,
    sex: c.patient.sex,
    address: c.address,
    position: c.position,
    distanceM: roadMetres(a.position, c.position),
    etaSeconds: roadSeconds(a.position, c.position),
    needs: wantedType(c),
    reporter: c.reporter,
  };
}

export function driverView(s: DemoState, a: AmbulanceRec, now: number): DriverState {
  const current = s.cases.find((c) => isOpen(c) && c.ambulanceId === a.id && c.state !== 'offered');
  const passed = [...s.offers].reverse().find((o) => o.target === a.id);
  const since = new Date(now).setHours(0, 0, 0, 0);
  const today = s.cases.filter((c) => c.ambulanceId === a.id && !isOpen(c) && c.times.new! >= since);
  return {
    ambulance: ambulanceView(a),
    offer: offerCard(s, a, now),
    caseId: current?.id ?? null,
    passedOfferId: passed && passed.answer === 'expired' && now - passed.expiresAt < 8000 ? passed.id : null,
    today: { trips: today.length, patients: today.filter((c) => c.state === 'closed').length },
  };
}

export function liveView(s: DemoState, c: CaseRec, now: number): LiveView {
  const d = detailView(s, c, now);
  return {
    state: d.state,
    hospitalState: d.hospitalState,
    position: d.position,
    ambulance: d.ambulance && {
      number: d.ambulance.number,
      position: d.ambulance.position,
      heading: d.ambulance.heading,
    },
    hospital: d.hospital && { name: d.hospital.name, position: d.hospital.position, gate: d.hospital.gate },
    legToPatient: d.legToPatient,
    legToHospital: d.legToHospital,
    prep: d.prep,
    noAmbulance: d.noAmbulance,
  };
}

export function hospitalBoard(s: DemoState, h: HospitalRec, now: number): HospitalBoard {
  const mine = s.requests.filter((r) => r.hospitalId === h.id);
  const pending = mine.find((r) => r.answer === 'pending');
  const asked = s.cases.find((c) => c.id === pending?.caseId);
  const late = [...mine].reverse().find((r) => r.answer === 'expired' && now - r.expiresAt < 8000);
  const arrivals = s.cases
    .filter((c) => isOpen(c) && c.hospitalId === h.id && c.hospitalState !== 'released')
    .filter((c) => c.hospitalState !== 'asking')
    .map((c) => detailView(s, c, now));
  const eta = (c: CaseDetail) => secondsToGate(c, h.position, now);
  const coming = asked && detailView(s, asked, now);
  const left = coming ? secondsToPatient(coming, now) : null;
  return {
    hospital: hospitalView(h),
    beds: h.beds,
    checks: h.checks.map(({ ward, confirmedAt }) => ({ ward, confirmedAt })),
    request:
      pending && asked && coming
        ? {
            ...pending,
            type: asked.type,
            critical: asked.critical,
            age: asked.patient.age,
            sex: asked.patient.sex,
            address: asked.address,
            etaSeconds: eta(coming),
            toPatientSeconds: left,
            bed: nextBed(h, asked),
            doctor:
              h.specialists[needs[asked.type].speciality] || asked.partialHospital ? asked.doctorName : '',
          }
        : null,
    arrivals: arrivals.sort((a, b) => eta(a) - eta(b)),
    passedRequestId: late?.id ?? null,
  };
}
