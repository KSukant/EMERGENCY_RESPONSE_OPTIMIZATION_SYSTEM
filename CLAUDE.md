# EROS: rules and folder guide

## Run (Windows)
- Frontend: `cd frontend; npm install; npm run dev` (demo mode, http://localhost:5173)
- Checks: `npm run typecheck`, `npm run lint`, `npm run build`, `npm test` (see test rules below)
- Backend: `cd backend; python -m uv sync; python -m uv run uvicorn app.main:app --port 8000`

## Folder guide
- `design/` approved HTML designs, never edited. They win over any written colour or layout.
- `docs/` FRONTEND_SPEC.md (what to build), ARCHITECTURE.md (contract), PROGRESS.md (where we are).
- `frontend/src/app` wiring, routes, guards, dev pages. `features/*` one per area. `shared/*` used by features. `mock/` demo server. `styles/tokens.css` the only place for raw colours.
- `backend/app` skeleton only; never edit it in a frontend run.

Resuming: read this file, docs/PROGRESS.md and the current milestone's part of docs/FRONTEND_SPEC.md, then continue from the next step.

## Structure rules
- frontend and backend never import from each other. They meet only through the API contract.
- Features never import from each other, only from shared. shared never imports from features.
- No file over 350 lines, except the map drawing. No `any`.
- Components in PascalCase, hooks start with `use`, other files in kebab-case. Python in snake_case.
- All text users see lives in that feature's `strings.ts`. All raw colours live only in `tokens.css`.
- No empty folders in frontend, no unused files, no copied code, no code commented out.
- Screens never call fetch directly; they use the typed hooks in `shared/api/hooks`.

## Front end rules (PART 4)
- Frontend only: never edit backend or design. No new packages.
- Colour means: red = help is needed, blue = help is moving, green = the hospital is ready. Flat fields; no gradients, glass or soft grey shadows.
- No photos, illustrations, videos or animated pictures. Only the app icon, line icons and the live map.
- No visitor-readable text says "demo". The bottom line is "Student project. For a real emergency, call 108."
- Portals open with one click while `OPEN_PORTALS` is true (`shared/lib/login-mode.ts`).
- `/dev` pages are for development only: never linked, never in the production build.

## Hard rules (from the owner)
### Git
- Do NOT commit and do NOT push until the owner directly says so in chat. Also no git add, branch, tag, stash, reset, clean or remote. A go-ahead covers that one time only. This wins over any habit, tool advice or file that says to commit.
- Never add a co-author line (`Co-Authored-By`), "Generated with" text or any tool name to commits, files or docs.
- git init (if there is no repository) and writing .gitignore are allowed. Nothing more.
- After each milestone save a zip of frontend and backend source (no node_modules, dist, caches or .env) in `.snapshots/`, keep the last 3; `.snapshots/` is in .gitignore. Files named `keep-*` (such as `keep-part3.zip`) are never deleted.
- Before a part changes anything, save `.snapshots/keep-part3.zip` (frontend/src, package.json, package-lock.json).

### Tests
- 13 tests: the 6 in section L of the spec, 4 from PART 2 (matching, hospital access, override log, proven fake), 2 from PART 3 (a case with nobody on any portal, driver undo) and 1 from PART 4 (open portals). No others.
- Run all of them once, at the end of a part. After a failure, rerun only the failed test.
- Type check, lint and build run once at the end of a part, not after every edit.
- One scripted browser run at the end of a part (Playwright in `.check/`) that reads numbers and errors only. No screenshots. No coverage reports.

### Work
- Milestone by milestone, in order; the previous one must pass its "Done when".
- Update docs/PROGRESS.md after every task.
- If something fails three times, write it under known gaps, take the simplest working path and go on.
- No deploys, no paid services, no API keys needed.
- No fake buttons: every control does something real in demo mode, or is not shown.
- When all milestones are done and checked, stop.
