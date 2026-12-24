# Browser check of PART 1 (23 Dec 2026)

Edge (headless, Playwright from `.check/`), demo mode on the dev server.

## Results
| Check | Result | What was wrong |
| --- | --- | --- |
| Console errors, failed requests | fixed | Three.js errors with 3D off. Other aborted requests were the script leaving a page mid-load |
| Login compared with design | fixed | Gaps around "108"; outlined pause icon |
| 3D appears, moves, camera per role, night, labels | pass | |
| Empty form, wrong phone, wrong password | fixed | Wrong-password message had no icon |
| Pause, reduced motion | fixed | Camera kept drifting while paused |
| 3D switched off | fixed | Still picture covered the headline and roles |
| Return 5 times, one canvas | pass | |
| Login at 390 and 360 | pass | |
| Full case in two tabs, refresh, histories | fixed | Hospital vanished from the map after "received"; past cases all had one clock time; "waiting to be sent" flashed on every tap |
| SOS soon after opening `/sos` | fixed | A logged-in patient was treated as a guest |
| SOS from the red button when logged in | fixed | No age or sex on the case |
| Typing an address | fixed | Text was rewritten mid-word; wrong street could be sent |
| Driver rejects, driver silent, double tap, engine tab closed, wrong role, guest | pass | Guest's saved number now confirms |
| Driver offline | fixed | Firm "4 min" shown; name squashed to one letter per line |
| Hospital declines, bed lost | fixed | Same doctor at every hospital |
| No ambulance free | fixed, one flaw open | Caption crushed; see open 1 |
| Location blocked or outside city | fixed | Unknown street gave no message on Enter |
| Slow network | pass | |
| Server error | fixed | Refresh logged the user out; screens showed nothing |
| Offline during SOS | fixed | "Place the pin first" with the pin placed |
| Offline while driving | fixed | "You are at gate 2" before leaving; toast covered the main button |
| Cancel | fixed | A reason was preselected |
| Family link | fixed | A mistyped link said the case had closed |
| Driver's far-away warning | fixed | Stayed up for the whole drive; now shows on the first tap, second tap goes on |
| 108 on the new-case screen | fixed | Unreadable on blue |
| Layout at all sizes, axe contrast and labels | fixed | Small targets ("108", "Trips"), login landmark, photo picker, centred history links |
| Keyboard: login, SOS, accept | fixed | Focus did not move to the new case |
| Type check, lint, build, 6 tests | pass | |

## Changed from the design or earlier behaviour
- Pause also stops the camera drift (the design keeps drifting).
- Toasts sit near the top, so they never cover the main button.
- Far-away warning needs a second tap.

## Open
1. "Waiting": the tail of the g touches the line below. Fix: more line height for words in `TimeNumber.tsx`.
2. After Pause the camera takes about 6 seconds to be completely still.
3. Once, minutes stayed at "5" after the ambulance arrived, during long background-tab pauses in the test browser. Not reproduced. Minutes can lag up to 3 seconds.
4. Hospital and control pages are plain lists (PART 2).
5. The patient map is shorter than in the design.

## Not checked
Production build in a browser (so install and the offline page), real phones, Safari, Firefox, real GPS, sound, vibration, keep-awake, screen reader, 200% zoom, a long-hidden engine tab.

Pictures: `.check/final/`. 18 image files were viewed, most joining several screens, about 55 screens in all: over the limit of 40 if each screen counts.

# Browser check of PART 2 (23 Dec 2026)

Edge (headless), demo mode. Dev server, then a production build with `vite preview`.

| Check | Result | What was wrong |
| --- | --- | --- |
| One case across four roles, refresh each | pass | |
| Two SOS at once, patient and guest | pass | Guest was labelled "Not given" |
| Hospital: accept, decline, no answer, tiles, beds, held bed, doctor off, stop, received | fixed | In-use beds looked free (missing colour tokens); doctor warning sat below the fold |
| Control: override both, alerts, keyboard, example | fixed | Panels hid the case on the map; alerts pushed the case list away; panels overlapped |
| Admin: create, switch off, fake, third fake, appeal, log, non-admin | pass | |
| Slow, server error, offline, expired session, wrong role, long names, reduced motion | pass | Empty state not re-checked screen by screen |
| Layout and axe at 1440x900, 1280x720, 820x1180, 390 | fixed | Two buttons overlapped in the control room |
| Production build: full case, install files, offline page | pass | |
| Part 1: address typing, two-tab case, login pause | fixed | Camera still moved just after 1 s of pause |
| Type check, lint, build, 10 tests | pass | |

## Open
1. Hospital minutes are to the gate; patient and control minutes are to the patient. Screens can lag by one poll.
2. The control details panel stays open on a case after it closes.
3. The city-scene and index bundles are large (594 kB and 461 kB before compression).

## Not checked
Real phones, Safari, Firefox, real GPS, sound, vibration, screen reader, 200% zoom, a long-hidden engine tab, a full side by side of every desk screen with the design. About 22 screens were viewed.

# Check of PART 3 (23 Dec 2026)

One scripted run in Edge (headless, `.check/p3.cjs`) against the production build in demo mode. Numbers and errors only, no pictures.

| Check | Result | What was wrong |
| --- | --- | --- |
| /demo reaches "At the gate" (61 s) and closes (67 s), no console error | pass | |
| Patient home, SOS and live case fit 390x844; SOS fits 360x640 | fixed | The guest's live case was 182 px too tall: the phone form is now in a sheet |
| No sideways scroll at 360, 390, 820, 1280, 1440 | pass | |
| Guest SOS from the login page in 2 taps | pass | |
| Keys in hospital (A, D, 1, 2, 3, ?) and control (/, arrows, Enter, Esc, ?) | pass | |
| axe-core, serious and critical, on the screens visited | pass | |
| Hospital page height equals the window at 1440x900, before and after accepting | fixed | 1 px too tall from the tap area of "108" |
| Console errors and failed requests | pass | |
| Type check, lint, build, 12 tests | pass | |

Compressed script: main 143.3 kB, hospital 4.8 kB, control 8.5 kB.

## Open
1. A second request arriving while a patient is already on the way was not measured; the hospital's left column may then scroll.
2. The city-scene bundle is still large (593 kB before compression).

## Not checked
How anything looks (no pictures were taken), including the map changes (centring at 1024x768, hidden labels, the cross on the hospital mark), movement, night colours, landscape driver screen, undo toast, tab title and icon on hospital and control. Also real phones, Safari, Firefox, real GPS, sound, vibration, screen reader, 200% zoom, a long-hidden engine tab.

# Check of PART 4 (24 Dec 2026)

Edge (headless, `.check/p4.cjs` and `.check/a4.cjs`) against the production build. Numbers and errors only, no pictures. Sizes: 1536x730, 1440x900, 1366x650, 820x1180, 390x844.

| Check | Result | What was wrong |
| --- | --- | --- |
| Each door opens its portal in one click; 9 typed addresses | pass | |
| No password field on any page | fixed | The admin's new account form had one |
| A case from the patient portal reaches "closed" (36 s) | pass | |
| Driver: new case, accept, drive | fixed | The new case map covered the whole window, so Accept could not be clicked |
| No sideways scroll; named pages do not scroll at the laptop sizes; main button in view | pass | |
| Second request while a patient is on the way, 1440x900 | pass | |
| Under 45% empty points at 1440x900 | fixed | Not found, profile, past arrivals, trips and the admin lists were too empty |
| No cut or overlapping text | pass | Animations are finished before each reading |
| "demo" in visible text | pass | |
| axe-core serious and critical (contrast included), 12 pages | pass | |
| Touch targets of 44 px, 12 pages | fixed | "Keys" was 35 px wide |
| Door hover colour and door movement | pass | |
| Console errors and failed requests | pass | One icon request was cancelled by the next page load |
| Type check, lint, build, 13 tests | pass | |

## Open
1. A closed driver or hospital tab still counts as present for up to 75 seconds; an offer made then waits its 30 seconds and moves on.
2. A typed portal address takes about 3.5 seconds to show its data.
3. The pictures in the README are from before this layout.

## Not checked
How anything looks (no pictures were taken), including the map changes, the door movement, night colours and the landscape driver screen. Also the login mode (`VITE_LOGIN=on`) in a browser, real phones, Safari, Firefox, real GPS, sound, vibration, screen reader, 200% zoom, a long-hidden engine tab.
