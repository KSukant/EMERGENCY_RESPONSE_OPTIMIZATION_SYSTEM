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
