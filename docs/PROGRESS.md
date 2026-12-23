# Progress

## Milestones
- [x] M1 Setup
- [x] M2 Design system
- [x] M3 Contract and demo server
- [x] M4 Map
- [x] M5 Login, sign up, guards
- [x] M6 SOS
- [x] M7 Patient app
- [x] M8 Driver app
- [x] M9 Hospital, control, install, offline
- [x] M10 Review

## Choices
- Design files were in the root; canonical copies are in `design/`. The root copies are left as they were.
- TypeScript pinned to 6.0.x (typescript-eslint does not support 7). uv installed with `pip --user`, run as `python -m uv`.
- Packages added beyond the list: @hookform/resolvers (Zod with React Hook Form); jsdom, @testing-library/dom and fake-indexeddb (tests); workbox-build and workbox-window (vite-plugin-pwa needs them); @types packages.
- The "red" badge is shown as a dark chip reading "Second warning": red is kept for help needed.
- Heart cases are always critical; a case sent with no type is critical.
- A case closed as "no patient found" is stored as cancelled with a `no_patient` event, for admin review in PART 2.
- "Need a second ambulance" opens a linked critical case.
- Made-up street names; typed addresses match those only.
- Raw colours also appear in index.html, the PWA manifest (theme colour) and the generated icons, which cannot read CSS tokens.
- shared/types was not created: types live next to the contract, and empty folders are not allowed.
- The one ambulance a demo driver can drive is 07; it starts off duty.

## Review (sections B, D, I, J, K)
- B done: nothing committed; 6 tests only; full runs at end of M3, M8 and M10; snapshots kept (3).
- D done: boundaries enforced by lint; only the 3D scene is over 350 lines; no `any`.
- I done: I1 to I12, with the gaps below.
- J done in code: loading, empty, error, offline, slow, expired session, wrong role, not found, refresh, back, two tabs, long names, 360px, text zoom. None seen in a browser.
- K done in code: labels, focus, announcements, 44px targets, code splitting, install files, offline page. Contrast and layout not measured in a browser.

## Browser check (after M10)
Done in Edge; results in CHECK_REPORT.md. Scripts and pictures are in `.check/` (not in git).

## Known gaps
- Open items and unchecked areas from the browser check: see CHECK_REPORT.md.
- docs/ARCHITECTURE.md was written during M10, not M1 as planned.
- The driver's GPS switch is only on the "You are free" screen.
- Address typing only matches made-up street names.
- The demo server's access rules mimic a server but are not security.
- Tips are demo text, to be checked by a doctor.
- Live events offer.expired and alert.raised are in the contract but the demo does not send them.
- npm audit reports moderate issues in development tools only.

## Next step
PART 1 is checked. Wait for the owner before PART 2.

## PART 2
- [x] M1 open flaws from PART 1
- [x] M2 contract and demo server (contract.ts and contract-desk.ts)
- [x] M3 hospital app
- [x] M4 control room
- [x] M5 many patients at once (mock/engine/match.ts, dispatch.ts)
- [x] M6 admin
- [x] M7 browser check and fix; type check, lint, build and 10 tests pass
- [x] M8 docs and report
Next step: none. PART 2 is finished. Nothing is committed or pushed.
