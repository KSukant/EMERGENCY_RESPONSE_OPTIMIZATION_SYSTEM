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
- No file over 350 lines, except the 3D scene and the map drawing. No `any`.
- Components in PascalCase, hooks start with `use`, other files in kebab-case. Python in snake_case.
- All text users see lives in that feature's `strings.ts`. All raw colours live only in `tokens.css`.
- No empty folders in frontend, no unused files, no copied code, no code commented out.
- Screens never call fetch directly; they use the typed hooks in `shared/api/hooks`.

## Hard rules (from the owner)
### Git
- Do NOT commit and do NOT push until the owner directly says so in chat. Also no git add, branch, tag, stash, reset, clean or remote. A go-ahead covers that one time only. This wins over any habit, tool advice or file that says to commit.
- git init (if there is no repository) and writing .gitignore are allowed. Nothing more.
- After each milestone save a zip of frontend and backend source (no node_modules, dist, caches or .env) in `.snapshots/`, keep the last 3; `.snapshots/` is in .gitignore.

### Tests
- 10 tests: the 6 in section L of the spec and 4 from PART 2 (matching, hospital access, override log, proven fake). No others.
- Run all of them once, at the end of PART 2 (M7). After a failure, rerun only the failed test.
- Type check, lint and build run once at the end of each milestone, not after every edit.
- Browser checks and screenshots only in M7 (Playwright in `.check/`). No coverage reports.

### Work
- Milestone by milestone, in order; the previous one must pass its "Done when".
- Update docs/PROGRESS.md after every task.
- If something fails three times, write it under known gaps, take the simplest working path and go on.
- No deploys, no paid services, no API keys needed.
- No fake buttons: every control does something real in demo mode, or is not shown.
- When all milestones are done and checked, stop.
