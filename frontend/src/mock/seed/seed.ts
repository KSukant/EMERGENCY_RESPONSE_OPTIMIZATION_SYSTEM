/** Made-up city data: 8 hospitals, 20 ambulances, one demo user per role, 3 past cases. */
import type { Speciality, Ward } from '@/shared/api/contract';
import { toPosition, type Point } from '@/shared/lib/city-plan';
import { badgeFor } from '../engine/badge';
import { makeBeds } from '../engine/beds';
import { say } from '../engine/strings';
import {
  STATE_VERSION,
  type AmbulanceRec,
  type CaseRec,
  type DemoState,
  type HospitalRec,
  type UserRec,
} from '../engine/types';

export const DEMO_PASSWORD = 'demo1234';
export const DEMO_PHONES = {
  patient: '9000000001',
  driver: '9000000002',
  hospital: '9000000003',
  control: '9000000004',
};
/** Staff of a second hospital; they log in with the phone and the same password. */
export const SECOND_HOSPITAL_PHONE = '9000000005';

type Row = [
  id: string,
  name: string,
  at: Point,
  specialists: Speciality[],
  free: [icu: number, emergency: number, general: number, labour: number],
];

const HOSPITALS: Row[] = [
  ['h1', 'Coastline Hospital', [25.2, -27.6], ['heart', 'crash', 'birth', 'general'], [3, 3, 5, 1]],
  ['h2', 'Harbour Clinic', [-10, -3], ['general', 'birth'], [1, 2, 4, 2]],
  ['h3', 'Riverside Hospital', [3, -14], ['heart', 'breathing', 'general'], [0, 3, 6, 0]],
  ['h4', 'Hilltop Medical', [-46, -29], ['heart', 'crash', 'breathing', 'general'], [2, 4, 8, 0]],
  ['h5', 'Sunrise General', [-34, 18], ['crash', 'general'], [1, 3, 9, 0]],
  ['h6', 'Lakeview Hospital', [14, 18], ['breathing', 'birth', 'general'], [2, 2, 3, 2]],
  ['h7', 'Greenfield Medical', [-58, -6], ['birth', 'general'], [0, 2, 7, 2]],
  ['h8', 'Marina Care', [30, 6], ['crash', 'breathing', 'general'], [1, 1, 4, 0]],
];
const hospital = ([id, name, at, specialists, free]: Row, i: number, now: number): HospitalRec => {
  const has = (s: Speciality) => specialists.includes(s);
  const doctor = (s: Speciality) => (i === 0 ? say.doctor[s] : `Dr. ${say.otherDoctors[i - 1]}`);
  const wards: Record<Ward, number> = { icu: free[0], emergency: free[1], general: free[2], labour: free[3] };
  return {
    id,
    name,
    position: toPosition(at),
    gate: '2',
    beds: makeBeds(id, wards, now),
    checks: (Object.keys(wards) as Ward[]).map((ward) => ({ ward, confirmedAt: now })),
    humanSeenAt: 0,
    accepting: true,
    acceptingAgainAt: null,
    stopReason: '',
    specialists: {
      heart: has('heart'),
      crash: has('crash'),
      breathing: has('breathing'),
      birth: has('birth'),
      general: has('general'),
    },
    doctors: {
      heart: doctor('heart'),
      crash: doctor('crash'),
      breathing: doctor('breathing'),
      birth: doctor('birth'),
      general: doctor('general'),
    },
  };
};

const DRIVERS = [
  'Selvam',
  'Imran',
  'Joseph',
  'Kavitha',
  'Murugan',
  'Farook',
  'Ravi',
  'Stella',
  'Karthik',
  'Anand',
  'Bala',
  'Devi',
  'Ganesh',
  'Hari',
  'Latha',
  'Mani',
  'Nisha',
  'Peter',
  'Rahim',
  'Suresh',
];

const PARKED: Point[] = [
  [-88, -46],
  [-76, 12],
  [-64, -23],
  [-52, -34],
  [-40, 35],
  [-28, -57],
  [-52, 11.4],
  [31, 35],
  [-64, 46],
  [8, 46],
  [31, -46],
  [-88, 24],
  [19, 24],
  [-100, -11],
  [-15, 46],
  [-40, -46],
  [-76, -34],
  [19, -46],
  [-28, 35],
  [31, -11],
];

const ambulance = (i: number, now: number): AmbulanceRec => {
  const number = String(i + 1).padStart(2, '0');
  return {
    id: `a${number}`,
    number,
    type: i % 2 === 0 ? 'advanced' : 'basic',
    driverName: DRIVERS[i],
    driverPhone: `98400000${number}`,
    // 07 belongs to the demo driver, who starts off duty. 12 and 18 are off duty, 09 has old GPS.
    onDuty: !['07', '12', '18'].includes(number),
    position: toPosition(PARKED[i]),
    heading: 90,
    lastSeenAt: number === '09' ? now - 10 * 60_000 : now,
    stale: number === '09',
    humanSeenAt: 0,
    source: 'sim',
  };
};

function user(role: UserRec['role'], id: string, name: string, extra: Partial<UserRec> = {}): UserRec {
  const u: UserRec = {
    id,
    name,
    phone: DEMO_PHONES[role],
    role,
    isAdmin: false,
    active: true,
    ambulanceId: null,
    password: DEMO_PASSWORD,
    badge: 'new',
    fakeCount: 0,
    trueCount: 0,
    trueSinceFake: 0,
    lockedUntil: null,
    savedPeople: [],
    hospitalId: null,
    fakeReports: [],
    ...extra,
  };
  u.badge = badgeFor(u);
  return u;
}

function pastCase(
  n: number,
  type: CaseRec['type'],
  daysAgo: number,
  hospitalId: string,
  now: number,
): CaseRec {
  // the hours differ too, so past cases do not all share one clock time
  const start = now - daysAgo * 86_400_000 - (daysAgo % 9) * 3_700_000;
  const min = (m: number) => start + m * 60_000;
  return {
    id: `p${n}`,
    type,
    critical: type === 'heart',
    verified: true,
    patient: { name: 'Arjun Kumar', age: 54, sex: 'male' },
    callerPhone: DEMO_PHONES.patient,
    note: '',
    photo: '',
    landmark: '',
    position: toPosition([-4.9, -6.4]),
    address: '4th Cross, near 14th Street',
    state: 'closed',
    hospitalState: 'confirmed',
    ambulanceId: 'a07',
    hospitalId,
    times: {
      new: min(0),
      offered: min(0),
      to_patient: min(1),
      with_patient: min(8),
      to_hospital: min(12),
      handed_over: min(24),
      closed: min(26),
    },
    prep: { bed: true, doctor: true, trolley: true },
    bedName: 'ICU bed 3',
    doctorName: 'Dr. Meera',
    crewReport: null,
    reason: { ambulance: '', hospital: '' },
    legToPatient: null,
    legToHospital: null,
    noAmbulance: false,
    hospitalChange: null,
    reporter: { badge: 'trusted', trueCount: 4 },
    ownerId: 'u-patient',
    clientRequestId: `seed-${n}`,
    excludedAmbulances: [],
    excludedHospitals: [],
    simAcceptAt: 0,
    askedAt: min(0),
    stepDueAt: 0,
    shareToken: null,
    actionIds: [],
    alertAt: min(0),
    readyAt: min(11),
    partialHospital: false,
    redCleared: false,
    wrongPlace: false,
    scale: 1,
    undo: null,
  };
}

export function seed(now: number, speed = 10): DemoState {
  const cases = [
    pastCase(1, 'breathing', 96, 'h6', now),
    pastCase(2, 'crash', 41, 'h8', now),
    pastCase(3, 'heart', 12, 'h1', now),
  ];
  const events = cases.flatMap((c) =>
    (
      [
        ['new', 'SOS sent'],
        ['to_patient', 'Ambulance 07 accepts'],
        ['to_hospital', 'On the way to hospital'],
        ['closed', 'Patient received'],
      ] as const
    ).map(([state, text]) => ({
      id: `${c.id}-${state}`,
      caseId: c.id,
      at: c.times[state]!,
      kind: state,
      by: 'EROS',
      text,
    })),
  );
  return {
    version: STATE_VERSION,
    users: [
      user('patient', 'u-patient', 'Arjun Kumar', {
        trueCount: 4,
        savedPeople: [
          { id: 'self', relation: 'self', name: 'Arjun Kumar', age: 54, sex: 'male' },
          { id: 'mother', relation: 'mother', name: 'Lakshmi', age: 78, sex: 'female' },
          { id: 'father', relation: 'father', name: 'Kumar', age: 81, sex: 'male' },
        ],
      }),
      user('driver', 'u-driver', 'Ravi', { ambulanceId: 'a07' }),
      user('hospital', 'u-hospital', 'Priya', { hospitalId: 'h1' }),
      user('hospital', 'u-hospital2', 'Joseph', { hospitalId: 'h4', phone: SECOND_HOSPITAL_PHONE }),
      user('control', 'u-control', 'Control desk', { isAdmin: true }),
    ],
    ambulances: DRIVERS.map((_, i) => ambulance(i, now)),
    hospitals: HOSPITALS.map((r, i) => hospital(r, i, now)),
    requests: [],
    alerts: [],
    reviews: [],
    audit: [],
    cases,
    offers: [],
    events,
    flags: {
      noAmbulance: false,
      driverRejects: false,
      hospitalDeclines: false,
      offlineAmbulanceId: null,
      offlineSince: 0,
      slow: false,
      serverError: false,
    },
    attempts: {},
    pending: {},
    seq: 100,
    speed,
  };
}
