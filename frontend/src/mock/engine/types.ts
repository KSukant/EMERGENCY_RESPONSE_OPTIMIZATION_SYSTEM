import type { Ambulance, Case, CaseEvent, Hospital, Offer, User } from '@/shared/api/contract';

export type UserRec = User & { password: string; trueSinceFake: number };

export type AmbulanceRec = Ambulance & {
  /** last time a real driver tab reported in; 0 means simulated */
  humanSeenAt: number;
  source: 'sim' | 'gps';
  /** kept old on purpose in the seed, to show the 60 second rule */
  stale: boolean;
};

export type CaseRec = Omit<Case, 'etaToPatient' | 'etaToHospital' | 'hospitalName'> & {
  ownerId: string | null;
  clientRequestId: string;
  excludedAmbulances: string[];
  excludedHospitals: string[];
  simAcceptAt: number;
  askedAt: number;
  stepDueAt: number;
  shareToken: string | null;
  actionIds: string[];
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

export type DemoState = {
  users: UserRec[];
  ambulances: AmbulanceRec[];
  hospitals: Hospital[];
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
