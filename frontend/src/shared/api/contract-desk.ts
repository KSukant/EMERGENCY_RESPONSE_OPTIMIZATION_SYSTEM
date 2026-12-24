/** The hospital, control room and admin half of the agreement. */
import { z } from 'zod';
import { CaseType, Ward, Position, Ambulance, Hospital, Case, CaseDetail } from './contract';

export const BedState = z.enum(['free', 'in_use', 'held']);
export const Bed = z.object({
  id: z.string(),
  ward: Ward,
  number: z.number(),
  state: BedState,
  caseId: z.string().nullable(),
  updatedAt: z.number(),
});
export const WardCheck = z.object({ ward: Ward, confirmedAt: z.number() });
export const RejectReason = z.enum(['no_bed', 'no_doctor', 'equipment']);
export const HospitalRequest = z.object({
  id: z.string(),
  caseId: z.string(),
  hospitalId: z.string(),
  expiresAt: z.number(),
  answer: z.enum(['pending', 'accepted', 'rejected', 'expired']),
  rejectReason: RejectReason.nullable(),
});
export const RequestCard = HospitalRequest.extend({
  type: CaseType,
  critical: z.boolean(),
  age: z.number().nullable(),
  sex: z.string().nullable(),
  address: z.string(),
  /** until the ambulance is at this hospital's gate, including the way to the patient */
  etaSeconds: z.number(),
  /** until it is at the patient, or null once the crew is there */
  toPatientSeconds: z.number().nullable(),
  /** what "Accept" will hold and whom it will call; empty when there is none */
  bed: z.string(),
  doctor: z.string(),
});
export const PrepItem = z.enum(['bed', 'doctor', 'trolley']);
export const HospitalBoard = z.object({
  hospital: Hospital,
  beds: z.array(Bed),
  checks: z.array(WardCheck),
  request: RequestCard.nullable(),
  arrivals: z.array(CaseDetail),
  passedRequestId: z.string().nullable(),
});
export const PastArrival = z.object({
  caseId: z.string(),
  type: CaseType,
  age: z.number().nullable(),
  sex: z.string().nullable(),
  alertAt: z.number().nullable(),
  readyAt: z.number().nullable(),
  arrivedAt: z.number().nullable(),
});

export const OptionCheck = z.object({
  id: z.string(),
  name: z.string(),
  minutes: z.number(),
  passes: z.boolean(),
  reason: z.string(),
});
export const CaseOptions = z.object({ ambulances: z.array(OptionCheck), hospitals: z.array(OptionCheck) });
export const AlertKind = z.enum([
  'no_ambulance',
  'driver_offline',
  'all_declined',
  'old_bed_check',
  'doctor_off',
  'guest_unverified',
  'second_warning',
  'wrong_place',
]);
export const Alert = z.object({
  id: z.string(),
  kind: AlertKind,
  caseId: z.string().nullable(),
  hospitalId: z.string().nullable(),
  at: z.number(),
  nextAction: z.string(),
  doneAt: z.number().nullable(),
});
export const ControlBoard = z.object({
  cases: z.array(Case),
  ambulances: z.array(Ambulance.extend({ caseId: z.string().nullable() })),
  hospitals: z.array(Hospital),
  alerts: z.array(Alert),
  totals: z.object({
    freeAmbulances: z.number(),
    freeBeds: z.number(),
    openCases: z.number(),
    longestWait: z.number(),
  }),
});
export const Pairing = z.object({
  patientId: z.string(),
  ambulanceId: z.string().nullable(),
  minutes: z.number().nullable(),
});
const Spot = z.object({ id: z.string(), label: z.string(), position: Position });
export const Compare = z.object({
  example: z.boolean(),
  patients: z.array(Spot.extend({ critical: z.boolean() })),
  ambulances: z.array(Spot),
  nearest: z.array(Pairing),
  eros: z.array(Pairing),
});

export const FakeReview = z.object({
  id: z.string(),
  caseId: z.string(),
  gpsOk: z.boolean(),
  callAttempted: z.boolean(),
  callAnswered: z.boolean(),
  driverNote: z.string(),
  decision: z.enum(['fake', 'not_fake']).nullable(),
  decidedBy: z.string().nullable(),
  note: z.string(),
  appealText: z.string(),
  appealDecision: z.enum(['pending', 'kept', 'removed']).nullable(),
});
export const FakeReviewCard = FakeReview.extend({
  type: CaseType,
  address: z.string(),
  at: z.number(),
  caller: z
    .object({ name: z.string(), phone: z.string(), fakeCount: z.number(), trueCount: z.number() })
    .nullable(),
});
export const AuditEntry = z.object({
  id: z.string(),
  at: z.number(),
  by: z.string(),
  action: z.string(),
  entity: z.string(),
  entityId: z.string(),
  caseId: z.string().nullable(),
  before: z.string(),
  after: z.string(),
  reason: z.string(),
});

export type Bed = z.infer<typeof Bed>;
export type BedState = z.infer<typeof BedState>;
export type WardCheck = z.infer<typeof WardCheck>;
export type RejectReason = z.infer<typeof RejectReason>;
export type HospitalRequest = z.infer<typeof HospitalRequest>;
export type RequestCard = z.infer<typeof RequestCard>;
export type PrepItem = z.infer<typeof PrepItem>;
export type HospitalBoard = z.infer<typeof HospitalBoard>;
export type PastArrival = z.infer<typeof PastArrival>;
export type OptionCheck = z.infer<typeof OptionCheck>;
export type CaseOptions = z.infer<typeof CaseOptions>;
export type AlertKind = z.infer<typeof AlertKind>;
export type Alert = z.infer<typeof Alert>;
export type ControlBoard = z.infer<typeof ControlBoard>;
export type Pairing = z.infer<typeof Pairing>;
export type Compare = z.infer<typeof Compare>;
export type FakeReview = z.infer<typeof FakeReview>;
export type FakeReviewCard = z.infer<typeof FakeReviewCard>;
export type AuditEntry = z.infer<typeof AuditEntry>;
