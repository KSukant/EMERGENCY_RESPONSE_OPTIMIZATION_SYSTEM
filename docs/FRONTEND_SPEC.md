# EROS frontend spec, PART 1

Order of truth: the owner's prompt, `design/eros-login.html`, `design/eros-home.html`, existing files. Copy the designs' colours, type, spacing, wording, motion and behaviour. In eros-home.html the top tabs, bottom timeline and phone frames are preview only.

## C. What EROS is
EROS sends the right ambulance AND gets the right hospital ready at the same time. Medical emergencies only. Demo with made-up data. Every page shows "Demo project. For a real emergency, call 108" (108 as a phone link and readable text).
Roles: patient or family (phone), ambulance driver (phone), hospital staff (laptop), control room (laptop, night). PART 1 covers login, SOS, patient, driver. Hospital and control get a simple real home page.
Colour = where a case is: red help needed, blue help moving, green hospital ready. Red is never used for anything else. Form errors: dark text, icon, clear sentence.

## D. Stack and structure
React, TypeScript strict, Vite, React Router, Tailwind (one tokens file), Motion, three 0.187.0 (login only), TanStack Query, Zustand (small client state), React Hook Form + Zod, idb, vite-plugin-pwa, lucide-react, self-hosted Archivo variable (width axis), ESLint, Prettier, Vitest, Testing Library. npm. No CDN.
Backend skeleton only: Python 3.12+, FastAPI, Uvicorn, Pydantic, pydantic-settings, uv, Ruff. Settings, clean errors, CORS from settings, GET /health. Other folders only `__init__.py` with one line.
Structure: README.md, CLAUDE.md, design/, docs/, frontend/src/{app, features/{auth,sos,patient,driver,hospital,control,live-share}/{pages,components,hooks,strings.ts}, shared/{ui,map,scene,api/{contract.ts,client.ts,hooks},lib,types}, mock/{server.ts,engine,seed,handlers}, styles/{tokens.css,base.css}, tests}, backend/app/{main.py,core,api/routes,schemas,models,services,engine,live,db}, backend/tests.
Rules: see CLAUDE.md.

## E. Design system
Day: page #fff, wash #f1f3f4, ink #10161d, soft #55616e, line #d9dee3, field #7d8995, need #d7263d, move #1f5be0, ready #0b7a53, ready bg #e2f3ec. Night (control only): page #0b1420, wash #132033, ink #eef3f8, soft #9fb0c2, line #26364a, field #6f8299, need #ff5a6a, move #7ba6ff, ready #46d39a, ready bg #12362e; text on move/ready buttons #0b1420. Design files win.
Archivo only. Titles width 112 weight 700, tight. Big time numbers width 118 weight 800, ~84px on phone. Body 16px, never below 13px. Tabular figures. Sentence case.
4px grid. Buttons/fields radius 8-10px, big driver buttons 14px. Touch ≥44px, main driver button 72px. Separate with thin lines and space.
Avoid gradients, glass, glow, purple, emoji, stock photos, all-caps labels, scroll fade-ins, hover on everything.
Motion: 120ms press, 200-300ms panels, 450ms new case sliding away; transform/opacity. Only for map movement, new case, countdown, progress bars, hospital filling green, panel open, map camera. Not forms, lists, menus, page entrances. Never delays an action. Reduced motion shows the end state.
shared/ui parts with states normal, hover, focus, pressed, disabled with reason, loading, error: Button, BigActionButton, IconButton, TextField, PasswordField, PhoneField, CodeField, Select, Toggle, Chip, Sheet, Dialog, Toast, StatusStrip, ProgressLane, TimeNumber, CountdownRing, EmptyState, ErrorState, Skeleton, OfflineBanner, EmergencyFooter, Badge, Timeline. /dev/ui (dev only) shows all.

## F. Data contract
See ARCHITECTURE.md. Every response checked with Zod. UI uses typed hooks (useCase, useMyCases, useSendSos, useOffer, useDuty). VITE_API_MODE=demo|real.

## G. Demo server (src/mock)
1. Same paths/types, 150-500ms delay, real error codes.
2. One case engine, timestamped state in IndexedDB; positions and timers computed from timestamps, never ticks.
3. Across tabs: one tab runs the engine (Web Lock), others use BroadcastChannel; takeover if it closes.
4. Seed: city Chennai (setting), 8 hospitals with made-up names, 20 ambulances, demo users for every role, 3 past cases for the demo patient. Coastline Hospital, ambulance 07, driver Ravi, Dr. Meera, Harbour Clinic, Riverside Hospital, Hilltop Medical.
5. Ambulance: on duty, seen <60s, right type, no other case, then shortest road time. Hospital: right specialist on duty, right bed free, then shortest time. Save a short reason.
6. Driver offer 30s; rejected/silent goes to next. If a demo driver tab is open and on duty, offer to it first; else a simulated driver accepts after 4-8s.
7. Hospital simulated: asks at once, bed held, doctor called, doctor ready, trolley at gate, spread over drive time.
8. Vehicles move along roads at believable speed; demo time 10x (one setting).
9. /dev/demo (dev only): driver rejects, driver offline, hospital declines, bed lost on the way, no ambulance free, location blocked, slow network, server error, reset.
10. Demo server not in a VITE_API_MODE=real build.

## H. Map (shared/map)
CityMap: camera (centre, zoom, rotation, follow), route with remaining part, ambulance with heading, patient pin, hospital with fill 0-1, tap to place pin, night flag, labels. First version: canvas map from eros-home.html in plain TS; Google Maps replaces the inside later. No screen touches canvas. Ambulances glide and turn smoothly; no React re-render per frame; stop drawing when hidden/off screen. Text list view for screen readers and map failure.

## I. Screens
**I1 Login `/`**: port eros-login.html exactly (3D city, story, camera per role, night for control, role list, form, "Get an ambulance now", phone layout, pause, reduced motion, slow-laptop fallback, still picture if 3D fails). Form works before 3D loads. LoginPage, RolePicker, LoginForm, EmergencyButton, cityScene with look(role), push(on), dispose(). 3D lazy, memory freed on leave. Server decides role; if different: "This is a driver account, so we opened the driver screen." One general wrong-login message; after 5 wrong tries wait 30s with time left. "Try demo" only in demo mode.
**I2 Sign up `/signup`** (patients only): name, phone, password with rules shown as met; then 6 digit code (shown on screen in demo); resend after 30s; one phone one account (offer login). No staff accounts.
**I3 SOS `/sos`** (logged out, in, guest): two taps. Step 1 asks location, map with pin; blocked/weak: one line, tap map or type address; never a default place. Step 2: heart, crash, breathing, baby birth, other (icon+word); choosing sends at once; 10s after "Send now" with no choice sends as critical. Then live case; optional photo, note, age, floor/landmark, never blocking. Guest tagged "not verified", asked for phone after. No double send. Offline: large Call 108 first, keep request, send when online only after confirm. Locked: end time, large Call 108, appeal link.
**I4 `/patient`**: no open case: large SOS, saved people (self, mother, father), last case, badge. Open case: go to live case.
**I5 `/patient/case/:id`**: match design patient phone: map, large time, two lanes (ambulance blue, hospital green), tip box, Call driver, Share live map. States: finding, offered, to patient, with patient, to hospital, arrived, received, cancelled, no ambulance free, driver offline, hospital changed; each own text, map view, actions. "Why this ambulance and hospital?" sheet. Cancel until arrival, confirm + reason; cancelling never counts as fake. No ambulance: say plainly, large Call 108, keep place in queue, keep checking. Tips (mark "demo text, to be checked by a doctor"):
 heart: Help them sit down and rest. Loosen tight clothes. If they stop responding, call 108 at once.
 crash: Keep away from traffic. Do not move them unless there is danger. Press a clean cloth on heavy bleeding.
 breathing: Help them sit upright. Loosen tight clothes. Keep the crowd back.
 birth: Help her lie on her left side. Keep clean towels ready. Do not pull the baby.
 other: Stay with them. Keep them warm and calm. Do not give food or drink.
**I6 History/Profile** `/patient/history`, `/patient/profile`: past cases (date, type, hospital, times, event timeline); name, phone, badge explained, true/fake counts, appeal, saved people, log out. Badge: 1 proven fake warning, 2 red, 3 and each after locks SOS 24h. 3 true reports remove 1 fake.
**I7 `/live/:token`** (no login): read-only map, time, two lanes, hospital name. No phones, no patient name. Stops kindly when closed.
**I8 `/driver`**: off duty: large "Go on duty" + today's summary. On duty free: map, "You are free", last GPS time, Go off duty. Keep screen awake if allowed, say if not. Real GPS or simulated route with a clear switch.
**I9 New case**: full blue screen from design: type, age, distance, time, needs, reporter badge, 30s ring, Accept, "I can't take it" with reasons, sound+vibration with mute. Expired: "Passed to the next ambulance". Accept safe against double taps and offer gone.
**I10 Driving**: match design: forward map, turn box, time, address, hospital strip turning green, one large button (I reached the patient, Patient is in, I reached the hospital). Warn (don't block) if GPS far. With patient: Awake, Breathing, On oxygen, note, sent at once. Problem: breakdown, wrong place, no patient found (needs GPS near and a call attempt), need second ambulance. Offline: banner, keep working, queue in order, show count. Hospital changed: full-width notice with name, reason, time; driver confirms.
**I11 `/driver/history`**: today and past trips with times.
**I12** `/hospital` (day): real incoming list and bed counts. `/control` (night): real cases and ambulances.

## J. Must work everywhere
Loading, empty, error+retry, offline, slow network, expired session (return after login), wrong role (own home), not found, refresh mid case, back, two tabs, very long names, 360px, 200% text zoom.

## K. Quality
Keyboard, visible focus, labels, status announced once, contrast ≥4.5:1. Login first load without 3D < 200 KB gz script; code split per role; 3D and maps lazy. Installable: manifest, wordmark icons, offline page with Call 108; never cache live case data. Phones, tokens, locations never in console, URL, analytics. Tokens in memory; demo login session flag only.

## L. The only 6 tests
1. Engine skips off-duty/old-GPS ambulances and hospitals with no bed or specialist.
2. Offer passes on after 30s; if two accept, one wins.
3. Refresh restores a live case at the right point.
4. Each role lands on its home and is blocked from others.
5. SOS needs a location; a third proven fake locks it.
6. Offline driver actions are sent later in order.

## M. Milestones
M1 setup (done: frontend builds, /health answers, docs exist). M2 design system (every part, all states). M3 contract + demo server (full case runs without screens; tests 1-3). M4 map (day, night, follow, rotation, pin). M5 login, sign up, guards. M6 SOS (guest and patient, two taps). M7 patient app (all I5 states reachable from /dev/demo). M8 driver app (patient + driver tab complete a case; all tests). M9 hospital/control home, install, offline (files in build). M10 review of B, D, I, J, K.

## N. Final report
Milestones; folder tree 3 deep; Windows run commands; 5 minute check; results (typecheck, lint, tests, build, sizes); choices and packages; known gaps; PART 2 needs; "Nothing has been committed or pushed."
