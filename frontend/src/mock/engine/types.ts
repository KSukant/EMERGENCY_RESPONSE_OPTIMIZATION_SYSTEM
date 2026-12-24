import type {
  Ambulance,
  Case,
  CaseEvent,
  CaseState,
  Hospital,
  Leg,
  Offer,
  User,
} from '@/shared/api/contract';
import type {
  Alert,
  AuditEntry,
  Bed,
  FakeReview,
  HospitalRequest,
  WardCheck,
} from '@/shared/api/contract-desk';

export type UserRec = User & { password: string; trueSinceFake: number; ambulanceId: string | null };

/** Ward counts are never stored: they are counted from the beds. */
export type HospitalRec = Omit<Hospital, 'beds'> & {
  beds: Bed[];
  /** forced: left old on purpose by the demo tools, so staff are asked about it */
  checks: (WardCheck & { forced?: boolean })[];
  /** last time signed-in staff reported in; 0 means simulated */
  humanSeenAt: number;
};

export type AlertRec = Alert & { key: string; cleared: boolean };

export type AmbulanceRec = Ambulance & {
  /** last time a real driver tab reported in; 0 means simulated */
  humanSeenAt: number;
  source: 'sim' | 'gps';
  /** kept old on purpose in the seed, to show the 60 second rule */
  stale: boolean;
};

export type CaseRec = Omit<Case, 'etaToPatient' | 'etaToHospital' | 'hospitalName' | 'took'> & {
  /** road minutes per real minute: the demo runs faster than the road, seeded history does not */
  scale: number;
  /** the driver's last step, which can be taken back for a few seconds */
  undo: {
    from: CaseState;
    to: CaseState;
    at: number;
    legToPatient: Leg | null;
    legToHospital: Leg | null;
  } | null;
  ownerId: string | null;
  clientRequestId: string;
  excludedAmbulances: string[];
  excludedHospitals: string[];
  simAcceptAt: number;
  askedAt: number;
  stepDueAt: number;
  shareToken: string | null;
  actionIds: string[];
  /** when this hospital was first asked, and when bed and doctor were both ready */
  alertAt: number | null;
  readyAt: number | null;
  partialHospital: boolean;
  redCleared: boolean;
  wrongPlace: boolean;
};

export type Flags = {
  noAmbulance: boolean;
  driverRejects: boolean;
  hospitalDeclines: boolean;
  offlineAmbulanceId: string | null;
  offlineSince: number;
  slow: boolean;
  serverError: boolean;
};

/** Raise when the saved shape changes: older saved data is then thrown away. */
export const STATE_VERSION = 4;

export type DemoState = {
  version: number;
  users: UserRec[];
  ambulances: AmbulanceRec[];
  hospitals: HospitalRec[];
  requests: HospitalRequest[];
  alerts: AlertRec[];
  reviews: FakeReview[];
  audit: AuditEntry[];
  cases: CaseRec[];
  offers: Offer[];
  events: CaseEvent[];
  flags: Flags;
  /** login failures and pending sign ups, by phone */
  attempts: Record<string, { count: number; until: number }>;
  pending: Record<string, { name: string; password: string; code: string; resendAt: number }>;
  seq: number;
  speed: number;
};

/** An error the demo server turns into an HTTP status. */
export class Fail extends Error {
  status: number;
  code: string;
  extra: { retryAfter?: number; until?: number };
  constructor(
    status: number,
    code: string,
    message: string,
    extra: { retryAfter?: number; until?: number } = {},
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}
