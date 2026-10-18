# Pantara

Start every session by reading `design/00-README.md` (then the files it lists, in order)
and `GUIDELINES.md`. Both are binding. `design/12-plan.md` says what is being built this
week; `design/DEVIATIONS.md` says what differs from the client documents and why.

Sources of truth, in order: `docs/Pantara_Scope_and_Timelinefinal.pdf` (what is in the
month) → `docs/Spec Document Demo.pdf` (how it behaves) → the prototype in `legacy/` (how it
looks; Race, SEO & GEO, Premium behaviour). The copies of the PDFs live in the handover
package; `design/01-sources.md` has their section and bullet counts.

Running: `source ~/.nvm/nvm.sh && nvm use 24`; Docker Postgres 16 (`docker compose up db`);
`npm run migrate up`; `npm run seed:system`; `npm run dev` → http://localhost:3000.
The prototype: `cd legacy && npm run dev` → http://localhost:3300.

Rules that are easy to forget:
- A member-initiated write goes through an act (`src/modules/*/acts/**`, `defineAct`); background jobs
  (`modules/*/jobs.ts`), event listeners (`events.ts`) and core infrastructure (`src/core`) may write in their
  own `tx()` (GUIDELINES §2; the contract test enforces exactly this, 26 Q-28). No `process.env` outside
  `src/core/env.ts`, no import from `legacy/` into `src/`.
- Every act calls `may()`; every list query applies visibility in SQL.
- Nothing generated in a query; demo rows carry `demo=true`.
- A change is done when its tests exist and `design/` is current.
- Never pin Cloud Run traffic by revision name; never use `px0` (global rules).
