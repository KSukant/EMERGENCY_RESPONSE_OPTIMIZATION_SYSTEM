/** The only agreement between frontend and backend. With contract-desk.ts. docs/ARCHITECTURE.md describes the same thing. */
import { z } from 'zod';

export const Role = z.enum(['patient', 'driver', 'hospital', 'control']);
export const CaseType = z.enum(['heart', 'crash', 'breathing', 'birth', 'other']);
export const CaseState = z.enum([
  'new',
  'finding_ambulance',
  'offered',
  'to_patient',
  'with_patient',
  'to_hospital',
  'handed_over',
  'closed',
  'cancelled',
  'proven_fake',
]);
export const HospitalState = z.enum(['idle', 'asking', 'held', 'confirmed', 'released']);
export const BadgeKind = z.enum(['new', 'trusted', 'warning', 'red']);
export const Ward = z.enum(['icu', 'emergency', 'general', 'labour']);
export const Speciality = z.enum(['heart', 'crash', 'breathing', 'birth', 'general']);

export const Position = z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) });
export const SavedPerson = z.object({
  id: z.string(),
  relation: z.enum(['self', 'mother', 'father']),
  name: z.string().max(80),
  age: z.number().int().min(0).max(120).optional(),
  sex: z.enum(['male', 'female', 'other']).optional(),
});

export const User = z.object({
  id: z.string(),
  name: z.string(),
  phone: z.string(),
  role: Role,
  badge: BadgeKind,
  fakeCount: z.number(),
  trueCount: z.number(),
  lockedUntil: z.number().nullable(),
  savedPeople: z.array(SavedPerson),
  hospitalId: z.string().nullable(),
  fakeReports: z.array(
    z.object({
      caseId: z.string(),
      at: z.number(),
      appealed: z.boolean(),
      result: z.enum(['kept', 'removed']).nullable(),
    }),
  ),
  isAdmin: z.boolean(),
  active: z.boolean(),
});

export const Ambulance = z.object({
  id: z.string(),
  number: z.string(),
  type: z.enum(['basic', 'advanced']),
  driverName: z.string(),
  driverPhone: z.string(),
  onDuty: z.boolean(),
  position: Position,
  heading: z.number(),
  lastSeenAt: z.number(),
  /** gps: a phone reports the position. sim: it is worked out from the road being driven. */
  source: z.enum(['sim', 'gps']),
});

export const Beds = z.object({ total: z.number(), free: z.number(), updatedAt: z.number() });
export const Hospital = z.object({
  id: z.string(),
  name: z.string(),
  position: Position,
  gate: z.string(),
  beds: z.record(Ward, Beds),
  specialists: z.record(Speciality, z.boolean()),
  doctors: z.record(Speciality, z.string()),
  accepting: z.boolean(),
  acceptingAgainAt: z.number().nullable(),
  stopReason: z.string(),
});

/** A road path and the time window in which it is driven. */
export const Leg = z.object({ points: z.array(Position), startedAt: z.number(), duration: z.number() });

export const CrewReport = z.object({
  awake: z.boolean(),
  breathing: z.boolean(),
  oxygen: z.boolean(),
  note: z.string().max(300),
});

export const Case = z.object({
  id: z.string(),
  type: CaseType,
  critical: z.boolean(),
  verified: z.boolean(),
  patient: z.object({ name: z.string(), age: z.number().nullable(), sex: z.string().nullable() }),
  callerPhone: z.string().nullable(),
  note: z.string(),
  photo: z.string(),
  landmark: z.string(),
  position: Position,
  address: z.string(),
  state: CaseState,
  hospitalState: HospitalState,
  ambulanceId: z.string().nullable(),
  hospitalId: z.string().nullable(),
  hospitalName: z.string().nullable(),
  times: z.partialRecord(CaseState, z.number()),
  etaToPatient: z.number().nullable(),
  etaToHospital: z.number().nullable(),
  prep: z.object({ bed: z.boolean(), doctor: z.boolean(), trolley: z.boolean() }),
  bedName: z.string(),
  doctorName: z.string(),
  crewReport: CrewReport.nullable(),
  reason: z.object({ ambulance: z.string(), hospital: z.string() }),
  legToPatient: Leg.nullable(),
  legToHospital: Leg.nullable(),
  noAmbulance: z.boolean(),
  hospitalChange: z
    .object({ name: z.string(), reason: z.string(), at: z.number(), confirmed: z.boolean() })
    .nullable(),
  reporter: z.object({ badge: BadgeKind, trueCount: z.number() }),
  /** whole minutes on the road clock: SOS to crew, crew accepting to arriving, pick up to hospital */
  took: z
    .object({
      reached: z.number().nullable(),
      drive: z.number().nullable(),
      hospital: z.number().nullable(),
    })
    .optional(),
});

export const CaseEvent = z.object({
  id: z.string(),
  caseId: z.string(),
  at: z.number(),
  kind: z.string(),
  by: z.string(),
  text: z.string(),
});

export const CaseDetail = Case.extend({
  ambulance: Ambulance.nullable(),
  hospital: Hospital.nullable(),
  driverOffline: z.boolean(),
  events: z.array(CaseEvent),
});

export const Offer = z.object({
  id: z.string(),
  caseId: z.string(),
  target: z.string(),
  expiresAt: z.number(),
  answer: z.enum(['pending', 'accepted', 'rejected', 'expired']),
});

export const OfferCard = Offer.extend({
  type: CaseType,
  critical: z.boolean(),
  age: z.number().nullable(),
  sex: z.string().nullable(),
  address: z.string(),
  position: Position,
  distanceM: z.number(),
  etaSeconds: z.number(),
  needs: z.enum(['basic', 'advanced']),
  reporter: z.object({ badge: BadgeKind, trueCount: z.number() }),
});

export const DriverState = z.object({
  ambulance: Ambulance,
  offer: OfferCard.nullable(),
  caseId: z.string().nullable(),
  passedOfferId: z.string().nullable(),
  today: z.object({ trips: z.number(), patients: z.number() }),
});

export const LiveView = z.object({
  state: CaseState,
  hospitalState: HospitalState,
  position: Position,
  ambulance: z.object({ number: z.string(), position: Position, heading: z.number() }).nullable(),
  hospital: z.object({ name: z.string(), position: Position, gate: z.string() }).nullable(),
  legToPatient: Leg.nullable(),
  legToHospital: Leg.nullable(),
  prep: Case.shape.prep,
  noAmbulance: z.boolean(),
});

export const Session = z.object({ accessToken: z.string(), user: User });
export const SignupPending = z.object({
  phone: z.string(),
  demoCode: z.string().nullable(),
  resendAt: z.number(),
});
export const Ok = z.object({ ok: z.literal(true) });
export const ShareLink = z.object({ token: z.string() });

export const ApiErrorBody = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    retryAfter: z.number().optional(),
    until: z.number().optional(),
  }),
});

export const LiveEvent = z.object({
  type: z.enum([
    'case.updated',
    'offer.created',
    'offer.expired',
    'ambulance.moved',
    'hospital.updated',
    'alert.raised',
  ]),
  caseId: z.string().optional(),
  ambulanceId: z.string().optional(),
  position: Position.optional(),
  heading: z.number().optional(),
  /** with `case.updated`: the changed case, so screens need not ask before showing it */
  case: CaseDetail.optional(),
});

export const SosRequest = z.object({
  clientRequestId: z.string(),
  type: CaseType.optional(),
  position: Position,
  address: z.string().max(200),
  personId: z.string().optional(),
});

export const CaseExtras = z
  .object({
    note: z.string().max(300),
    photo: z.string().max(600_000),
    age: z.number().int().min(0).max(120),
    landmark: z.string().max(120),
    phone: z.string().regex(/^\d{10}$/),
  })
  .partial();

export const DriverStep = z.enum(['reached', 'picked', 'arrived', 'confirm_hospital', 'undo']);
export const ProblemKind = z.enum(['breakdown', 'wrong_place', 'no_patient', 'second_ambulance']);

export type Role = z.infer<typeof Role>;
export type CaseType = z.infer<typeof CaseType>;
export type CaseState = z.infer<typeof CaseState>;
export type HospitalState = z.infer<typeof HospitalState>;
export type BadgeKind = z.infer<typeof BadgeKind>;
export type Ward = z.infer<typeof Ward>;
export type Speciality = z.infer<typeof Speciality>;
export type Position = z.infer<typeof Position>;
export type SavedPerson = z.infer<typeof SavedPerson>;
export type User = z.infer<typeof User>;
export type Ambulance = z.infer<typeof Ambulance>;
export type Hospital = z.infer<typeof Hospital>;
export type Leg = z.infer<typeof Leg>;
export type CrewReport = z.infer<typeof CrewReport>;
export type Case = z.infer<typeof Case>;
export type CaseEvent = z.infer<typeof CaseEvent>;
export type CaseDetail = z.infer<typeof CaseDetail>;
export type Offer = z.infer<typeof Offer>;
export type OfferCard = z.infer<typeof OfferCard>;
export type DriverState = z.infer<typeof DriverState>;
export type LiveView = z.infer<typeof LiveView>;
export type Session = z.infer<typeof Session>;
export type SignupPending = z.infer<typeof SignupPending>;
export type LiveEvent = z.infer<typeof LiveEvent>;
export type SosRequest = z.infer<typeof SosRequest>;
export type CaseExtras = z.infer<typeof CaseExtras>;
export type DriverStep = z.infer<typeof DriverStep>;
export type ProblemKind = z.infer<typeof ProblemKind>;

/** GET /city/now: what the front page may show to anyone. Counts only. */
export const CityNow = z.object({
  freeAmbulances: z.number(),
  freeBeds: z.number(),
  openCases: z.number(),
  reportsToCheck: z.number(),
});
export type CityNow = z.infer<typeof CityNow>;
