# EROS architecture

`frontend/` and `backend/` never import from each other. They meet only through this contract.
The frontend's source of truth is `frontend/src/shared/api/contract.ts` and `contract-desk.ts` (Zod). The backend must match it.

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
- User: id, name, phone, role, badge, fakeCount, trueCount, lockedUntil, savedPeople[], hospitalId, isAdmin, active, fakeReports[] {caseId, at, appealed, result: kept, removed or null}
- Ambulance: id, number, type (basic, advanced), driverName, driverPhone, onDuty, position, heading, lastSeenAt, source (sim, gps)
- Hospital: id, name, position, gate, beds per ward (total, free, updatedAt; always counted from the beds), specialists on duty, doctors, accepting, acceptingAgainAt, stopReason
- Case: id, type, critical, verified, patient {name, age, sex}, callerPhone, note, photo, landmark, position, address, state, hospitalState, ambulanceId, hospitalId, hospitalName, times per state, etaToPatient, etaToHospital (road seconds), prep {bed, doctor, trolley}, bedName, doctorName, crewReport {awake, breathing, oxygen, note}, reason {ambulance, hospital}, legToPatient, legToHospital, noAmbulance, hospitalChange {name, reason, at, confirmed}, reporter {badge, trueCount}, took {reached, drive, hospital} (whole road minutes, optional)
- CaseDetail: Case + ambulance, hospital, driverOffline, events[]
- Leg: `{points: Position[], startedAt, duration}`: a road path and when it is driven
- Offer: id, caseId, target, expiresAt, answer (pending, accepted, rejected, expired). OfferCard adds what the driver needs to decide, including the patient's position.
- DriverState: ambulance, offer, caseId, passedOfferId, today {trips, patients}
- LiveView: the family link. No names and no phone numbers. `hospital` carries its gate.
- CaseEvent: id, caseId, at, kind, by, text
- Bed: id, ward, number, state (free, in_use, held), caseId, updatedAt. WardCheck: ward, confirmedAt.
- HospitalRequest: id, caseId, hospitalId, expiresAt, answer, rejectReason (no_bed, no_doctor, equipment). RequestCard adds what staff need to decide, with etaSeconds to the gate, toPatientSeconds, and the bed and doctor that Accept will use.
- HospitalBoard: hospital, beds, checks, request, arrivals, passedRequestId. PastArrival: caseId, type, age, sex, alertAt, readyAt, arrivedAt.
- OptionCheck: id, name, minutes, passes, reason. CaseOptions: ambulances[], hospitals[]
- Alert: id, kind (no_ambulance, driver_offline, all_declined, old_bed_check, doctor_off, guest_unverified, second_warning, wrong_place), caseId, hospitalId, at, nextAction, doneAt
- ControlBoard: cases, ambulances, hospitals, alerts, totals. Compare: example, patients, ambulances, nearest[], eros[]
- FakeReview: id, caseId, gpsOk, callAttempted, callAnswered, driverNote, decision, decidedBy, note, appealText, appealDecision
- AuditEntry: id, at, by, action, entity, entityId, caseId, before, after, reason
- Session: {accessToken, user}. Errors: `{error: {code, message, retryAfter?, until?}}`

## REST
| Method and path | Who | Answers |
| --- | --- | --- |
| POST /auth/signup {name, phone, password} | anyone | {phone, demoCode, resendAt} |
| POST /auth/verify {phone, code} | anyone | Session |
| POST /auth/login {phone, password} | anyone | Session; 429 with retryAfter after 5 wrong tries |
| POST /auth/refresh, /auth/logout | cookie | Session, ok |
| POST /auth/demo/:role | built-in engine only | Session |
| POST /auth/leave | built-in engine only | the tab left its portal: the engine takes that part over. Duty and cases stay |
| GET /city/now | anyone | CityNow: {freeAmbulances, freeBeds, openCases, reportsToCheck}. Counts only, no personal data |
| GET /me, PATCH /me {savedPeople} | logged in | User |
| POST /cases {clientRequestId, type?, position, address, personId?} | patient, guest | CaseDetail; 422 location_required or outside_area; 423 locked. Same id returns the same case. |
| GET /cases | logged in | Case[] (own, own ambulance, own hospital, or all open) |
| GET /cases/:id, PATCH /cases/:id {note, photo, age, landmark, phone} | people on the case | CaseDetail |
| POST /cases/:id/cancel {reason} | caller | CaseDetail; 409 once the ambulance has arrived |
| POST /cases/:id/share | people on the case | {token} |
| GET /live/:token | anyone | LiveView. After a received case: state closed and no ambulance or route. 410 if cancelled |
| GET /ambulances/me | driver | DriverState (also a presence heartbeat) |
| POST /ambulances/me/duty {onDuty} | driver | DriverState |
| POST /ambulances/me/position {source, position?, heading?} | driver | ok |
| POST /offers/:id/accept, /reject | driver | DriverState; 409 offer_gone |
| POST /cases/:id/status {step: reached, picked, arrived, confirm_hospital, undo; actionId, at} | driver | CaseDetail |
| POST /cases/:id/crew-report, /cases/:id/problem {kind, callAttempted; actionId} | driver | CaseDetail |
| POST /reports/:id/appeal | patient | User |
| GET /ambulances, /hospitals | control, hospital | lists (staff see only their own hospital) |
| GET /hospitals/me | hospital | HospitalBoard |
| GET /hospitals/me/history | hospital | PastArrival[] |
| POST /hospitals/me/accepting {accepting, reason?, until?} | hospital | stop or start new patients |
| POST /hospital-requests/:id/accept, /reject {reason} | asked hospital | HospitalBoard; 409 request_gone. A request lasts 30 s. Accept holds the bed, calls the doctor and sends the trolley |
| POST /cases/:id/prep {item} | its hospital | bed, doctor or trolley ready |
| POST /cases/:id/received | its hospital, control | closes the case, bed becomes in_use |
| PATCH /beds/:id {state}, POST /wards/:ward/confirm | its hospital | HospitalBoard |
| PATCH /specialists/:speciality {onDuty} | its hospital | HospitalBoard |
| GET /control/board | control | ControlBoard |
| POST /alerts/:id/done | control | marks an alert done |
| GET /cases/:id/options | control | CaseOptions |
| POST /cases/:id/override {kind, targetId, reason} | control | CaseDetail; a reason is required |
| GET /match/compare?example | control | Compare |
| GET /users?q, POST /users, POST /users/:id/active | admin | accounts; not your own |
| GET /fake-reviews | admin | FakeReviewCard[] |
| POST /fake-reviews/:id/decide {fake, note}, /appeal {remove, note} | admin | 409 not_proven without the proof |
| GET /audit-log | admin | AuditEntry[], filtered by person, case, action |

Every override, bed change, duty change, account change and fake decision writes an AuditEntry. Every path checks role and ownership.
If hospital staff are logged in, only they answer for that hospital and only Patient received closes its cases.

`actionId` makes repeats harmless, so offline actions can be resent.
`undo` takes back the driver's last step within 6 seconds (409 undo_over after that, and never after the hospital has received the patient), and is logged.
Open portals (`shared/lib/login-mode.ts`): in demo mode, unless `VITE_LOGIN=on`, a door or a typed address signs in with the built-in account of that role. A real backend always has a login. With nobody on the driver's or hospital's portal the engine answers after 4 to 8 seconds.
Additions to the planned list: PATCH /cases/:id, PATCH /me, GET /ambulances, GET /hospitals.
Guests are recognised by a cookie set when they send an SOS.

## Live events
case.updated {caseId, case?} (with `case`, the screen shows it at once and fetches again behind), offer.created, offer.expired, ambulance.moved {ambulanceId, position, heading}, hospital.updated, alert.raised.
The demo sends all six. Each user must only receive events for their own cases.

## Backend plan (not installed yet)
PostgreSQL with PostGIS, SQLAlchemy 2 async, asyncpg, Alembic, GeoAlchemy2, Redis, SciPy, PyJWT, Argon2, pytest, Docker Compose, GitHub Actions.
Folders in `backend/app`: `api/routes` web only, `schemas`, `models`, `services` business rules, `engine` choosing and matching, `live` WebSocket, `db`.
