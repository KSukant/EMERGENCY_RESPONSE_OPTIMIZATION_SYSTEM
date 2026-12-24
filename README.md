# EROS: Emergency Response Optimization System

**The bed is ready before the ambulance arrives.**

EROS sends the right ambulance and gets the right hospital ready at the same time. While the ambulance drives to the patient, the hospital holds a bed, calls the right doctor and sees a live countdown to arrival.

> **Student project.** All people, hospitals and cases are made up. EROS is not connected to any real ambulance service. **For a real emergency in India, call [108](tel:108).**

## Open a portal

Start the app ([two commands](#run-it-on-your-computer)) and open http://localhost:5173. The front page has five doors: patient, driver, hospital, control room and admin. One click opens a portal, with no username and no password. Each browser tab keeps its own role, so several portals can be open side by side. If nobody is on the driver's or the hospital's portal, the built-in engine answers for them after 4 to 8 seconds, so a case never gets stuck.

## Contents

- [Why EROS](#why-eros)
- [How one emergency runs](#how-one-emergency-runs)
- [Features and status](#features-and-status)
- [Screens](#screens)
- [Run it on your computer](#run-it-on-your-computer)
- [Try a full case in two tabs](#try-a-full-case-in-two-tabs)
- [The matching engine](#the-matching-engine)
- [When things go wrong](#when-things-go-wrong)
- [Fake report rule](#fake-report-rule)
- [Tech stack](#tech-stack)
- [High level design](#high-level-design)
- [Low level design](#low-level-design)
- [Project structure](#project-structure)
- [Quality checks](#quality-checks)
- [Security and privacy](#security-and-privacy)
- [Known limits](#known-limits)
- [Roadmap](#roadmap)
- [Sources](#sources)

## Why EROS

Live ambulance tracking is not a new idea. Tamil Nadu's 108 service has already piloted a tracking link for callers and tested automatic assignment of the nearest ambulance [[3]](#sources). The gap EROS works on is the hospital side.

| Finding | Source |
| --- | --- |
| In Maharashtra, the drive to the hospital was the longest part of an emergency trip: 39 of about 89 minutes. Handover took 11 of them. | Study, November 2022 [[1]](#sources) |
| An audit of Karnataka's 108 service found no mechanism to alert hospitals before an ambulance arrived. | Audit, 2014-15 to 2018-19 [[2]](#sources) |
| In the same audit, 18% of handovers took more than 15 minutes, which cost 1.75 lakh ambulance hours. | Audit, 2014-15 to 2018-19 [[2]](#sources) |

These figures come from different states and years. They show the problem, and they do not measure what EROS achieves.

## How one emergency runs

```mermaid
flowchart TD
    A[Patient taps SOS] --> B[Engine picks ambulance and hospital]
    B --> C[Driver accepts within 30 seconds]
    B --> D[Hospital gets an early alert]
    C --> E[Ambulance reaches the patient]
    D --> F[Bed is held and doctor is called]
    E --> G[Crew sends a live report and drives to hospital]
    F --> H[Bed, doctor and trolley are ready]
    G --> I[Patient received, case closes]
    H --> I
```

One colour rule runs through the whole app. **Red** means help is needed, **blue** means help is moving and **green** means the hospital is ready. Red is never used for anything else.

## Features and status

| Part | Status |
| --- | --- |
| Front page with five portals and live counts | Built |
| Login and patient sign up with a 6 digit code | Built, used when `VITE_LOGIN=on` |
| SOS in two taps, also without an account | Built |
| Patient app: live case, tips while waiting, history, profile, family link | Built |
| Driver app: duty switch, new case, turn by turn view, crew report, problems, history | Built |
| Built-in engine: runs a live case across browser tabs with no backend | Built |
| Hospital app: requests, arrivals, bed board, doctors on duty, past arrivals | Built |
| Control room: live map, alerts, reasons, override with a written reason | Built |
| Admin: accounts, fake report review and appeals, activity log | Built |
| Matching many patients at once, with a "nearest first" comparison | Built in the browser, backend version planned |
| Google Maps with real roads | Planned |
| FastAPI backend with database and live channels | Folder structure and health check only |

The app currently runs on made-up data inside the browser. No server is needed to try it.

## Screens

These pictures were taken before the current laptop layout.

| SOS | Patient, live case | Driver, new case | Driver, on the way |
| --- | --- | --- | --- |
| ![SOS screen](docs/images/sos.png) | ![Patient live case](docs/images/patient-live.png) | ![Driver new case](docs/images/driver-new-case.png) | ![Driver on the way](docs/images/driver-driving.png) |

| Hospital, patient on the way | Control room, one case open |
| --- | --- |
| ![Hospital screen](docs/images/hospital.png) | ![Control room](docs/images/control.png) |

| Matching two patients | Admin |
| --- | --- |
| ![Nearest first compared with EROS match](docs/images/compare.png) | ![Admin users screen](docs/images/admin.png) |

## Run it on your computer

You need a current LTS version of [Node.js](https://nodejs.org). Python 3.12 or newer is needed only for the backend.

**Frontend (this is enough to try the app)**

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

**Backend (optional for now)**

```bash
cd backend
python -m pip install uv
python -m uv sync
python -m uv run uvicorn app.main:app --port 8000
```

Open http://localhost:8000/health to see that it runs.

**Settings**

| Name | Values | Meaning |
| --- | --- | --- |
| `VITE_API_MODE` | `demo` or `real` | `demo` runs everything in the browser. `real` will use the backend once it is built |
| `VITE_LOGIN` | `off` or `on` | `off` (the default) opens portals with one click. `on` brings back login, sign up and the code step. With `real` there is always a login |

Copy `.env.example` to `.env` if you want to change it. Never commit a `.env` file.

## Try a full case in two tabs

1. Open the app and click the **Patient** door.
2. Open a **new** tab with the same address. Click the **Driver** door, then **Go on duty**.
3. In the patient tab, tap **SOS**, place the pin on the map and choose **Heart**.
4. In the driver tab, tap **Accept case** within 30 seconds.
5. Follow the driver's main button: reached the patient, patient is in, reached the hospital.
6. Watch the patient tab. The ambulance moves along the blue road while bed, doctor and trolley turn green, until both end at the same gate.

During development, open `/dev/demo` to cause problems on purpose, such as a lost bed or an offline driver.

## The matching engine

The engine is a set of clear rules plus an optimisation step. It is not a trained AI model, so every choice can be explained to the user.

**1. Choose the ambulance.** It must be on duty, seen on GPS in the last 60 seconds, the right type and free. Among those, the shortest road time wins.

**2. Choose the hospital.** It must have the right specialist on duty and the right bed free. Among those, the shortest time from the patient wins. Hospitals that cannot treat the patient are removed first, so a very near hospital without the right doctor can never win.

**3. Match many patients together.** "Nearest first" can be good for one patient and bad for the next:

| Travel time | To patient 1 | To patient 2 |
| --- | --- | --- |
| Ambulance A | 3 min | 4 min |
| Ambulance B | 5 min | 15 min |

| Method | Patient 1 waits | Patient 2 waits | Longest wait |
| --- | --- | --- | --- |
| Nearest first | 3 min | 15 min | **15 min** |
| EROS match | 5 min | 4 min | **5 min** |

This is the assignment problem, and critical patients carry more weight. The demo solves it in the browser. The backend will use SciPy's `linear_sum_assignment`. The code is in [Low level design](#low-level-design), part 7.

## When things go wrong

| Problem | What EROS does |
| --- | --- |
| Driver says no, or is silent for 30 seconds | Asks the next best ambulance |
| Driver loses internet | Tells the patient, keeps the driver's taps and sends them later in order |
| Hospital declines, or the bed is lost on the way | Finds the next hospital and asks the driver to confirm |
| No ambulance is free | Says so plainly, shows Call 108 and keeps the patient's place in line |
| Location is blocked | Asks for a pin or an address. It never guesses a place |
| Patient goes offline during SOS | Shows Call 108 first and sends the request only after the user confirms |
| Two drivers accept the same case | Only one wins |
| Page is refreshed in the middle of a case | The case continues at the right point |

## Fake report rule

**Send help first, judge after.** A report counts as fake only when the driver reached the place by GPS, there was no patient, the caller did not answer and an admin confirmed it. Cancelling early, a wrong pin or an honest mistake never counts.

| Proven fakes | Result |
| --- | --- |
| 1 | Warning |
| 2 | Second warning badge. The control room calls before the next ambulance goes |
| 3 and each one after | SOS in the app is locked for 24 hours. Call 108 always stays visible |

Three true reports remove one fake, and every decision can be appealed. An admin reviews each report and each appeal in the control room.

## Tech stack

**Frontend**

| Tool | Used for |
| --- | --- |
| React, TypeScript (strict), Vite | Screens and build |
| Tailwind CSS, Motion | Styling and animation |
| TanStack Query, Zustand | Server data and small shared state |
| React Hook Form, Zod | Forms and checking all data |
| IndexedDB, BroadcastChannel, Web Locks | Demo server that works across tabs |
| Vite PWA plugin | Install as an app, offline page |
| Vitest, Testing Library, ESLint, Prettier | Quality |

**Backend**

| Tool | Used for | Status |
| --- | --- | --- |
| Python, FastAPI, Pydantic, uv, Ruff | API | Skeleton |
| PostgreSQL with PostGIS, SQLAlchemy, Alembic | Data and "who is near" searches | Planned |
| Redis | Live events and jobs | Planned |
| SciPy | Matching many patients | Planned |
| Docker Compose, GitHub Actions | Running and checking everything | Planned |

## High level design

The frontend described here is built, except where the status table says otherwise. The backend is the agreed design and is not built yet.

### Goals

| Type | Goal |
| --- | --- |
| Functional | Send an SOS in two taps, with or without an account |
| Functional | Choose an ambulance and a hospital together, with a reason for each choice |
| Functional | Hold a bed and alert the right doctor while the ambulance drives |
| Functional | Show the same live case to patient, driver, hospital and control room |
| Functional | Let the control room change any choice, with a written reason |
| Reliability | No case gets stuck. Every waiting step has a time limit and a next step |
| Consistency | One ambulance and one bed can never be given to two cases |
| Recovery | A refresh, a new tab or a server restart continues the case at the right point |
| Security | Role and ownership are checked on the server for every request |
| Usability | Works with keyboard, screen reader, a 360px phone and reduced motion |

**Design targets, not measured results:** SOS saved in under 1 second, a live update on other screens in under 2 seconds, one GPS update per ambulance every 4 seconds. With 20 ambulances that is about 5 position writes per second.

**Not a goal:** replacing 108, giving medical advice, or handling fire and police.

### System context

```mermaid
flowchart LR
    P([Patient or family]) --> E[EROS]
    D([Ambulance driver]) --> E
    H([Hospital staff]) --> E
    C([Control room and admin]) --> E
    F([Family with a link]) --> E
    E --> G[Google Maps: map and road times]
    E --> S[SMS service: login codes, later]
```

### Containers

```mermaid
flowchart TD
    subgraph Client
        WEB[React web app, installable]
    end
    subgraph Server
        API[FastAPI: REST and WebSocket]
        WRK[Worker: time limits, matching, simulated drivers]
    end
    subgraph Data
        PG[(PostgreSQL and PostGIS)]
        RD[(Redis)]
        FS[(Private photo storage)]
    end
    WEB -->|HTTPS| API
    WEB <-->|WebSocket| API
    API --> PG
    API --> RD
    API --> FS
    WRK --> PG
    WRK --> RD
    WRK --> GM[Google Maps Routes API]
```

| Container | Responsibility | Why it is separate |
| --- | --- | --- |
| Web app | All screens for four roles, offline queue, demo mode | Can be hosted as static files |
| API | Login, rules, reading and writing cases, live channels | Can run as several copies |
| Worker | Offer time limits, matching, hospital requests | A slow job must never block an SOS |
| PostgreSQL | The only source of truth | Transactions protect ambulances and beds |
| Redis | Passes live events between API copies, holds short locks and rate limits | Losing it must not lose a case |

### Main flow

```mermaid
sequenceDiagram
    actor P as Patient
    participant A as API
    participant W as Worker
    actor D as Driver
    actor H as Hospital
    P->>A: SOS with location and type
    A-->>P: Case created
    A->>W: Find ambulance and hospital
    par Ambulance
        W->>D: Offer, 30 seconds
        D->>A: Accept
        A-->>P: Ambulance and minutes
    and Hospital
        W->>H: Bed request, 30 seconds
        H->>A: Accept
        A-->>P: Bed held
        H->>A: Doctor ready
    end
    D->>A: Reached patient, crew report
    A-->>H: Awake, breathing, on oxygen
    D->>A: On the way, reached hospital
    H->>A: Patient received
    A-->>P: Case closed
    A-->>D: Free for the next case
```

### Key decisions

| Decision | Reason | Cost |
| --- | --- | --- |
| Ambulance and hospital are searched in parallel | The hospital gets the whole driving time to prepare | A bed is held even if the case is cancelled, so holds must be released quickly |
| Remove impossible choices first, then compare time | A near hospital without the right doctor can never win | Needs fresh bed and duty data |
| State is worked out from saved times | Refresh, second tab and restart all show the same moment | Clocks must come from the server |
| PostgreSQL decides who wins | A database rule cannot be skipped by a coding mistake | Slightly more work per write |
| WebSocket for live updates, REST for actions | Actions can be retried safely, updates arrive at once | Two channels to secure |
| Events are saved before they are sent | A live message can be lost, a saved event cannot | Needs a small sender job |
| One map interface | The canvas map and Google Maps can be swapped | Only shared map features can be used |
| Built-in server in the browser | Anyone can try EROS without an account or a server | Its access rules are not real security |

### Failure plan

| If this fails | Then |
| --- | --- |
| Live channel | The app asks again every few seconds and shows that it is reconnecting |
| Worker | Time limits are saved in the database, so a restarted worker continues them |
| Redis | Live updates slow down to polling. Cases and choices stay safe |
| Google Maps | The engine uses its own travel time estimate, and the app shows a list view |
| API copy | Another copy takes over, because no case is kept only in memory |

### Deployment plan

```mermaid
flowchart LR
    GH[GitHub] --> CI[GitHub Actions: lint, types, tests, build]
    CI --> ST[Static hosting: web app]
    CI --> IMG[Docker image: API and worker]
    IMG --> SRV[Server]
    SRV --> PG[(PostgreSQL)]
    SRV --> RD[(Redis)]
```

Locally, one Docker Compose file will start the database, Redis, API and worker.

The API contract used by the app is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Low level design

Open the part you need.

<details>
<summary><b>1. Frontend modules and routes</b></summary>

| Layer | Folder | Rule |
| --- | --- | --- |
| App | `app/` | Router, guards, providers. Knows every feature |
| Features | `features/*` | Pages, parts and hooks for one area. Never imports another feature |
| Shared | `shared/*` | Design parts, map, API client. Never imports a feature |
| Demo | `mock/` | Same paths and types as the real API |

| Route | Who | Purpose |
| --- | --- | --- |
| `/` | Everyone | Front page: five portals and the SOS button |
| `/signup` | Patients, only with `VITE_LOGIN=on` | Account and code |
| `/sos` | Everyone, also guests | Send a request |
| `/sos/case/:id` | The guest who sent it | Live case without an account |
| `/patient`, `/patient/case/:id` | Patient | Home and live case |
| `/patient/history`, `/patient/profile` | Patient | Past cases, badge, appeals |
| `/driver`, `/driver/history` | Driver | Duty, new case, driving, trips |
| `/hospital`, `/hospital/history` | Hospital staff | Requests, arrivals, beds, doctors, past arrivals |
| `/control` | Control room | Map, cases, alerts, override, comparison |
| `/control/admin` | Admin | Accounts, fake reports, activity log |
| `/live/:token` | Anyone with the link | Read-only family view |

| State | Lives in |
| --- | --- |
| Cases, beds, ambulances | TanStack Query, refreshed by live events |
| Actions waiting for internet | Small Zustand store, sent in order |
| Forms | React Hook Form with Zod |
| Login token | Memory only |
| Moving map position | Plain TypeScript. React does not re-render per frame |

</details>

<details>
<summary><b>2. Demo server across tabs</b></summary>

```mermaid
sequenceDiagram
    participant T1 as Tab 1, runs the engine
    participant DB as IndexedDB
    participant BC as BroadcastChannel
    participant T2 as Tab 2, follows
    T1->>T1: Holds the Web Lock
    T2->>BC: Accept offer
    BC->>T1: Accept offer
    T1->>DB: Save new state and time
    T1->>BC: case.updated
    BC->>T2: case.updated
    Note over T1,T2: If tab 1 closes, tab 2 gets the lock and continues from IndexedDB
```

Position and minutes are calculated as `f(current time - saved time)`. Nothing depends on a timer that must keep running.

</details>

<details>
<summary><b>3. Case, hospital and offer states</b></summary>

```mermaid
stateDiagram-v2
    [*] --> new
    new --> finding_ambulance
    finding_ambulance --> offered
    offered --> finding_ambulance: rejected or 30 s passed
    offered --> to_patient: accepted
    to_patient --> finding_ambulance: breakdown
    to_patient --> with_patient: reached
    with_patient --> to_hospital: patient is in
    to_hospital --> finding_ambulance: breakdown
    to_hospital --> handed_over: patient received
    handed_over --> closed
    new --> cancelled
    finding_ambulance --> cancelled
    offered --> cancelled
    to_patient --> cancelled: cancelled or no patient found
    cancelled --> proven_fake: admin confirms
    closed --> [*]
```

```mermaid
stateDiagram-v2
    [*] --> idle
    idle --> asking: hospital chosen
    asking --> held: hospital accepts, bed held
    asking --> released: declined or 30 s passed
    held --> confirmed: bed and doctor ready
    held --> released: bed lost or case cancelled
    confirmed --> released: bed lost or case cancelled
    released --> asking: next hospital
```

An offer has one answer: `accepted`, `rejected` or `expired`. An answer never changes.

</details>

<details>
<summary><b>4. Database design</b></summary>

```mermaid
erDiagram
    USERS ||--o{ CASES : reports
    USERS ||--o{ REFRESH_TOKENS : has
    USERS |o--o{ AMBULANCES : drives
    HOSPITALS ||--o{ USERS : employs
    HOSPITALS ||--o{ WARDS : has
    WARDS ||--o{ BEDS : contains
    HOSPITALS ||--o{ SPECIALISTS : has
    CASES ||--o{ OFFERS : sends
    CASES ||--o{ CASE_EVENTS : records
    CASES ||--o{ BED_HOLDS : holds
    BEDS ||--o{ BED_HOLDS : is_held_by
    AMBULANCES |o--o{ CASES : serves
    HOSPITALS |o--o{ CASES : receives
    AMBULANCES ||--o{ POSITIONS : sends
    CASES ||--o| FAKE_REVIEWS : may_have
    USERS ||--o{ AUDIT_LOG : causes
```

| Table | Main columns |
| --- | --- |
| `users` | id, name, phone (unique), password_hash, role, hospital_id, fake_count, true_count, locked_until, active |
| `refresh_tokens` | id, user_id, token_hash, family_id, expires_at, used_at, revoked_at |
| `ambulances` | id, number (unique), type, driver_id, on_duty, position, heading, last_seen_at |
| `hospitals` | id, name, position, gate, accepting, accepting_again_at |
| `wards` | id, hospital_id, kind, confirmed_at |
| `beds` | id, ward_id, number, in_use, updated_at |
| `specialists` | id, hospital_id, speciality, name, on_duty |
| `cases` | id, reporter_id, type, critical, verified, patient_name, patient_age, note, position, address, state, hospital_state, ambulance_id, hospital_id, one time column per state, ambulance_reason, hospital_reason, share_token_hash, version |
| `offers` | id, case_id, target_kind, target_id, expires_at, answer, answered_at, reject_reason |
| `bed_holds` | id, case_id, bed_id, created_at, released_at, release_reason |
| `case_events` | id, case_id, at, kind, actor_id, data, published_at |
| `positions` | ambulance_id, at, position, heading |
| `fake_reviews` | id, case_id, gps_ok, call_attempted, driver_note, decision, decided_by, note, appeal_text, appeal_decision |
| `audit_log` | id, at, actor_id, action, entity, entity_id, before, after, reason |
| `sim_runs` | id, seed, method, average_wait, longest_wait, wrong_hospital_count, created_at |

Rules the database enforces by itself:

```sql
-- An ambulance can serve only one case at a time
CREATE UNIQUE INDEX one_live_case_per_ambulance
  ON cases (ambulance_id)
  WHERE state IN ('to_patient', 'with_patient', 'to_hospital');

-- An ambulance can have only one open offer
CREATE UNIQUE INDEX one_open_offer_per_ambulance
  ON offers (target_id)
  WHERE target_kind = 'ambulance' AND answer IS NULL;

-- A bed can be held for only one case
CREATE UNIQUE INDEX one_live_hold_per_bed
  ON bed_holds (bed_id)
  WHERE released_at IS NULL;

-- Fast "who is near" search
CREATE INDEX ambulances_position ON ambulances USING gist (position);

-- The sender job finds events that were not sent yet
CREATE INDEX events_to_send ON case_events (id) WHERE published_at IS NULL;
```

</details>

<details>
<summary><b>5. API</b></summary>

Used by the current app:

| Method and path | Who | Purpose |
| --- | --- | --- |
| `POST /auth/signup`, `/auth/verify` | Guest | Create a patient account and check the code |
| `POST /auth/login`, `/auth/refresh`, `/auth/logout` | All | Session |
| `POST /auth/demo/:role`, `/auth/leave` | Built-in engine only | Open and leave a portal |
| `GET /city/now` | Anyone | Counts for the front page |
| `GET /me`, `PATCH /me` | Logged in | Own account |
| `POST /cases` | Patient, guest | Send an SOS |
| `GET /cases`, `GET /cases/:id` | People on that case | Read |
| `PATCH /cases/:id` | Reporter | Add note, photo, age or landmark |
| `POST /cases/:id/cancel` | Reporter | Cancel before arrival |
| `POST /cases/:id/share` | Reporter | Make a family link |
| `POST /cases/:id/status` | Its driver | Reached, picked up, arrived |
| `POST /cases/:id/crew-report` | Its driver | Awake, breathing, oxygen, note |
| `POST /cases/:id/problem` | Its driver | Breakdown, wrong place, no patient, second ambulance |
| `POST /offers/:id/accept`, `/reject` | The one who was asked | Answer an offer |
| `GET /ambulances`, `GET /hospitals` | Staff | Lists |
| `GET /ambulances/me`, `POST /ambulances/me/duty`, `/position` | Driver | Own ambulance |
| `GET /live/:token` | Anyone with the link | Family view |
| `POST /reports/:id/appeal` | Reporter | Appeal a fake mark |
| `GET /hospitals/me`, `/hospitals/me/history` | Its staff | Requests, arrivals, beds, past arrivals |
| `POST /hospital-requests/:id/accept`, `/reject` | Its staff | Answer a bed request |
| `POST /cases/:id/prep` | Its staff | Bed, doctor or trolley is ready |
| `POST /cases/:id/received` | Its hospital, control room | Close the case and free the ambulance |
| `PATCH /beds/:id`, `POST /wards/:ward/confirm` | Its staff | Update and confirm beds |
| `PATCH /specialists/:speciality`, `POST /hospitals/me/accepting` | Its staff | Doctor duty, stop or start new patients |
| `GET /control/board`, `POST /alerts/:id/done` | Control room | Map, cases, alerts |
| `GET /cases/:id/options`, `POST /cases/:id/override` | Control room | Why each choice, and change it with a reason |
| `GET /match/compare` | Control room | Nearest first against EROS match |
| `GET /users`, `POST /users`, `/users/:id/active` | Admin | Staff accounts |
| `GET /fake-reviews`, `POST /fake-reviews/:id/decide`, `/appeal` | Admin | Fake or not fake, keep or remove a mark |
| `GET /audit-log` | Admin | Who did what |

Planned with the backend: `POST /simulations`, to run the 100 case comparison.

Every error has the same shape:

```json
{ "error": { "code": "offer_gone", "message": "This case went to the next ambulance." } }
```

| Status | Example codes | Meaning |
| --- | --- | --- |
| 401 | `not_logged_in`, `expired`, `wrong_login` | Log in again |
| 403 | `wrong_role`, `not_yours`, `not_admin`, `account_off` | Not allowed |
| 404 | `not_found` | Does not exist, or must stay hidden |
| 409 | `offer_gone`, `wrong_step`, `bed_taken`, `too_late` | Someone was faster, or it is no longer possible |
| 410 | `link_closed` | The family link has ended |
| 422 | `invalid_request`, `location_required`, `outside_area`, `reason_required` | Fix the request |
| 423 | `locked` | Locked for proven fakes, Call 108 is shown |
| 429 | `too_many`, `too_soon` | Wait |

`POST /cases` takes a `clientRequestId`, so a double tap or a retry creates one case only.

</details>

<details>
<summary><b>6. Live events</b></summary>

| Event | Sent to | Main data |
| --- | --- | --- |
| `case.updated` | Everyone on the case, control room | The changed case |
| `offer.created`, `offer.expired` | The driver or hospital that was asked | Offer and end time |
| `ambulance.moved` | Case members, control room | Position, heading, time |
| `hospital.updated` | Its staff, control room | Beds and doctors on duty |
| `alert.raised` | Control room | Kind, case, next action |

- The server decides the channels from the login. A client cannot ask for another case.
- Each case has a `version`. The client ignores an older version that arrives late.
- After a reconnect, the client reads the case again by REST, then follows events.

</details>

<details>
<summary><b>7. Algorithms</b></summary>

**Choose for one case**

```text
ambulances = on duty AND seen within 60 s AND right type AND no other case
hospitals  = accepting AND right specialist on duty AND right bed free
             (a bed count older than 30 min raises an alert to confirm it)
take the 8 nearest by straight distance, then get road times
ambulance  = shortest time to the patient
hospital   = shortest time from the patient
save one reason line for each option that was removed or chosen
```

**Match many cases**

```python
import numpy as np
from scipy.optimize import linear_sum_assignment

CRITICAL_WEIGHT = 3
UNSERVED = 1_000      # minutes, far above any real drive
BLOCKED = 1_000_000   # this ambulance cannot take this case


def match(cases, ambulances, minutes):
    """Return {case id: ambulance id, or None if it must wait}."""
    n, m = len(cases), len(ambulances)
    if n == 0:
        return {}
    cost = np.full((n, m + n), BLOCKED, dtype=float)
    for i, case in enumerate(cases):
        weight = CRITICAL_WEIGHT if case["critical"] else 1
        for j, ambulance in enumerate(ambulances):
            time = minutes.get((case["id"], ambulance["id"]))
            if time is not None:
                cost[i, j] = weight * time
        cost[i, m + i] = weight * (UNSERVED + case["waited"])
    rows, columns = linear_sum_assignment(cost)
    return {
        cases[i]["id"]: ambulances[j]["id"] if j < m else None
        for i, j in zip(rows, columns)
    }
```

The extra columns are "stay in the queue" places. They matter when there are fewer ambulances than cases. Without them, the solver would save cost by leaving out the critical patients, because their cost is higher. With them, leaving a critical patient waiting is the most expensive choice.

**Accept an offer safely**

```sql
BEGIN;

UPDATE offers
   SET answer = 'accepted', answered_at = now()
 WHERE id = :offer_id AND target_id = :ambulance_id
   AND answer IS NULL AND expires_at > now()
RETURNING case_id;                          -- no row: 409 offer_gone

UPDATE cases
   SET ambulance_id = :ambulance_id, state = 'to_patient',
       accepted_at = now(), version = version + 1
 WHERE id = :case_id AND state = 'offered'
RETURNING id;                               -- no row: roll back, 409 wrong_state

INSERT INTO case_events (case_id, at, kind, actor_id)
VALUES (:case_id, now(), 'accepted', :user_id);

COMMIT;
```

**Travel time without Google**

```text
minutes = straight distance in km x road factor / speed for this hour x 60
```

The road factor and speeds are settings. The 100 case simulation always uses this estimate, so both methods get the same traffic and the result can be repeated.

</details>

<details>
<summary><b>8. Login and access</b></summary>

```mermaid
sequenceDiagram
    participant W as Web app
    participant A as API
    participant DB as PostgreSQL
    W->>A: Phone and password
    A->>DB: Check Argon2 hash
    A-->>W: Access token (15 min) and refresh cookie
    W->>A: Request with access token
    Note over W,A: Later, the access token ends
    W->>A: Refresh with cookie
    A->>DB: Mark old token used, save new one
    A-->>W: New access token and new cookie
    Note over A,DB: An old refresh token used twice ends the whole login
```

| Action | Patient | Driver | Hospital | Control room | Admin |
| --- | --- | --- | --- | --- | --- |
| Send SOS | Yes | No | No | No | No |
| See a case | Own | Assigned | Coming to it | All | All |
| Move an ambulance | No | Own | No | No | No |
| Change beds and duty | No | No | Own hospital | No | No |
| Override a choice | No | No | No | Yes | Yes |
| Decide a fake report | No | No | No | No | Yes |
| Create staff accounts | No | No | No | No | Yes |

Guests can send an SOS and see only that case.

</details>

<details>
<summary><b>9. Fake report decision</b></summary>

```mermaid
flowchart TD
    A[Driver marks: no patient found] --> B{GPS shows driver at the place?}
    B -->|No| N[Not a fake]
    B -->|Yes| C{Caller answered a call?}
    C -->|Yes| N
    C -->|No| D{Admin confirms?}
    D -->|No| N
    D -->|Yes| E[Fake count goes up by 1]
    E --> F{Count}
    F -->|1| G[Warning]
    F -->|2| H[Second warning badge]
    F -->|3 or more| I[SOS locked for 24 hours, Call 108 stays]
    E --> J[User can appeal]
```

</details>

<details>
<summary><b>10. Simulation of 100 cases (planned)</b></summary>

| | Simple way | EROS |
| --- | --- | --- |
| Ambulance | Nearest by distance, one case at a time | Best match across waiting cases |
| Hospital | Nearest by distance | Right doctor and bed, then fastest |
| Same for both | Cases, ambulances, traffic and random seed | Cases, ambulances, traffic and random seed |

Measured: average wait, longest wait, time to the right hospital, and patients taken to a hospital that could not treat them. It runs on 20 different sets of cases, and the README will show the average and the range. Minutes saved by the early alert are an assumption of the test, so they will be reported separately.

</details>

## Project structure

```
EROS/
├── design/          approved HTML designs
├── docs/            spec, architecture, progress, check report
├── frontend/
│   └── src/
│       ├── app/         router, guards, error pages
│       ├── features/    auth, sos, patient, driver, hospital, control, live-share
│       ├── shared/      ui, map, api, lib
│       ├── mock/        demo server, engine, seed data
│       ├── styles/      design tokens
│       └── tests/
└── backend/
    ├── app/
    │   ├── api/         web routes
    │   ├── core/        settings, errors
    │   ├── engine/      choosing and matching
    │   ├── services/    business rules
    │   ├── live/        live channels
    │   ├── models/  schemas/  db/
    │   └── main.py
    └── tests/
```

## Quality checks

```bash
cd frontend
npm run typecheck
npm run lint
npm test
npm run build
```

- **Automated tests:** a small set that covers the risky parts, 13 tests: choosing the ambulance and hospital, matching many patients, two drivers accepting at once, offline actions, restoring a case after refresh, page access by role, one hospital not reaching another, override with a logged reason, the fake report rule, the SOS lock, a case with nobody on any portal running by itself, the driver's undo and the open portals.
- **Browser check:** every door, a full case across the portals and the layouts at five window sizes were run in Microsoft Edge on 24 December 2026, reading numbers and errors only.
- **Speed:** the main script is 144 KB compressed.

Results and open problems are listed in [docs/CHECK_REPORT.md](docs/CHECK_REPORT.md).

## Security and privacy

- Location is shared only during an active case.
- The family link shows no names or phone numbers. When the case closes it shows only that the patient arrived, with no positions.
- Phone numbers, tokens and locations are kept out of logs and web addresses.
- A build made for the real backend does not include the demo server.
- The demo server only imitates access rules. Real protection must come from the backend, which is still to be built. **Do not enter real personal details.**

## Known limits

- The map is a model city with made-up streets. Real roads come with Google Maps.
- The first aid tips have not been reviewed by a doctor.
- Medical matching rules are simple. Real use would need rules set by doctors.
- Real phones, Safari, Firefox and real GPS have not been tested yet.
- No patient has used EROS. Any time savings reported later will come from simulation only.

## Roadmap

- [x] Design system, login, SOS, patient app and driver app
- [x] Browser check of a full case and failure scenarios
- [x] Full hospital app, control room and admin
- [x] Matching many patients at once, with a "nearest first" comparison (demo)
- [ ] Google Maps with real roads
- [ ] FastAPI backend, database and live channels
- [ ] Simulation of 100 cases: nearest first against EROS
- [ ] Public demo link and short video

## Sources

1. [Examining district-level disparity and determinants of timeliness of emergency medical services in Maharashtra, India](https://www.nature.com/articles/s41598-023-48713-1), *Scientific Reports* 13, 21239 (2023). Average times for 16,197 emergency calls. The 89 minutes are the sum of the five steps from getting the ambulance ready to handover.
2. [Performance audit of the Arogya Kavacha 108 project, Karnataka](https://cag.gov.in/uploads/icisa_it_reports/f081103b45fccc4748d202e6c6ea7fbe-06245a65d635d22-75261345.pdf), Report No. 3 of 2020, section 2.1.
3. [Tamil Nadu to introduce real-time ambulance tracking app](https://www.digitalhealthnews.com/tamil-nadu-to-introduce-real-time-ambulance-tracking-app), Digital Health News.
