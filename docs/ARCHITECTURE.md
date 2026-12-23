# EROS architecture

`frontend/` and `backend/` never import from each other. They meet only through this contract.
The frontend's source of truth is `frontend/src/shared/api/contract.ts` (Zod). The backend must match it.

## Frontend today
Screens use typed hooks (`shared/api/hooks`), which call `shared/api/client.ts`, which uses one transport:
- demo (`VITE_API_MODE=demo`): `src/mock`, an in-browser server. One tab runs the engine (Web Lock), others reach it over BroadcastChannel, state is in IndexedDB.
- real (`VITE_API_MODE=real`): `fetch` with cookies plus a WebSocket at `<api>/ws`. The demo server is not in this build.

## Types
- Role: patient, driver, hospital, control
- CaseType: heart, crash, breathing, birth, other
- CaseState: new, finding_ambulance, offered, to_patient, with_patient, to_hospital, handed_over, closed, cancelled, proven_fake
- HospitalState: idle, asking, held, confirmed, released (runs beside the case state)
- BadgeKind: new, trusted, warning, red. Ward: icu, emergency, general, labour.
- Position: `{lat, lng}`. Times are epoch milliseconds. Headings are compass degrees.
- User: id, name, phone, role, badge, fakeCount, trueCount, lockedUntil, savedPeople[], hospitalId, fakeReports[]
- Ambulance: id, number, type (basic, advanced), driverName, driverPhone, onDuty, position, heading, lastSeenAt, source (sim, gps)
- Hospital: id, name, position, gate, beds per ward (total, free, updatedAt), specialists on duty
- Case: id, type, critical, verified, patient {name, age, sex}, callerPhone, note, photo, landmark, position, address, state, hospitalState, ambulanceId, hospitalId, hospitalName, times per state, etaToPatient, etaToHospital (road seconds), prep {bed, doctor, trolley}, bedName, doctorName, crewReport {awake, breathing, oxygen, note}, reason {ambulance, hospital}, legToPatient, legToHospital, noAmbulance, hospitalChange {name, reason, at, confirmed}, reporter {badge, trueCount}
- CaseDetail: Case + ambulance, hospital, driverOffline, events[]
- Leg: `{points: Position[], startedAt, duration}`: a road path and when it is driven
- Offer: id, caseId, target, expiresAt, answer (pending, accepted, rejected, expired). OfferCard adds what the driver needs to decide.
- DriverState: ambulance, offer, caseId, passedOfferId, today {trips, patients}
- LiveView: the family link. No names and no phone numbers.
- CaseEvent: id, caseId, at, kind, by, text
- Session: {accessToken, user}. Errors: `{error: {code, message, retryAfter?, until?}}`

## REST
| Method and path | Who | Answers |
| --- | --- | --- |
| POST /auth/signup {name, phone, password} | anyone | {phone, demoCode, resendAt} |
| POST /auth/verify {phone, code} | anyone | Session |
| POST /auth/login {phone, password} | anyone | Session; 429 with retryAfter after 5 wrong tries |
| POST /auth/refresh, /auth/logout | cookie | Session, ok |
| POST /auth/demo/:role | demo only | Session |
| GET /me, PATCH /me {savedPeople} | logged in | User |
| POST /cases {clientRequestId, type?, position, address, personId?} | patient, guest | CaseDetail; 422 location_required or outside_area; 423 locked. Same id returns the same case. |
| GET /cases | logged in | Case[] (own, own ambulance, own hospital, or all open) |
| GET /cases/:id, PATCH /cases/:id {note, photo, age, landmark, phone} | people on the case | CaseDetail |
| POST /cases/:id/cancel {reason} | caller | CaseDetail; 409 once the ambulance has arrived |
| POST /cases/:id/share | people on the case | {token} |
| GET /live/:token | anyone | LiveView; 410 once closed |
| GET /ambulances/me | driver | DriverState (also a presence heartbeat) |
| POST /ambulances/me/duty {onDuty} | driver | DriverState |
| POST /ambulances/me/position {source, position?, heading?} | driver | ok |
| POST /offers/:id/accept, /reject | driver | DriverState; 409 offer_gone |
| POST /cases/:id/status {step: reached, picked, arrived, confirm_hospital; actionId, at} | driver | CaseDetail |
| POST /cases/:id/crew-report, /cases/:id/problem {kind, callAttempted; actionId} | driver | CaseDetail |
| POST /reports/:id/appeal | patient | User |
| GET /ambulances, /hospitals | control, hospital | lists |

`actionId` makes repeats harmless, so offline actions can be resent.
Additions to the planned list: PATCH /cases/:id, PATCH /me, GET /ambulances, GET /hospitals.
Guests are recognised by a cookie set when they send an SOS.

## Live events
case.updated, offer.created, offer.expired, ambulance.moved {ambulanceId, position, heading}, hospital.updated, alert.raised.
The demo sends the first, second, fourth and fifth. Each user must only receive events for their own cases.

## Backend plan (not installed yet)
PostgreSQL with PostGIS, SQLAlchemy 2 async, asyncpg, Alembic, GeoAlchemy2, Redis, SciPy, PyJWT, Argon2, pytest, Docker Compose, GitHub Actions.
Folders in `backend/app`: `api/routes` web only, `schemas`, `models`, `services` business rules, `engine` choosing and matching, `live` WebSocket, `db`.
