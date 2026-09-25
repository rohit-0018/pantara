# ROUND 31 — THE RECORD SURVIVES BEING DEPLOYED

**CLOSED 2026-09-25 · 6 of 6 · eleven commits.** *`BRIEF-31.md` — the blocker `BRIEF-30` parked as "a
round of its own", because a deploy would have served an empty database that looked identical to a
healthy one.*

---

## ① THE ROUND'S LESSON, AND IT COST FOUR CYCLES OF BLAMING THE WRONG THING

> # ⛔ **A GUARD THAT CANNOT DISTINGUISH TWO MEANINGS OF ONE VALUE IS NOT A GUARD. IT IS A COIN TOSS WITH A MESSAGE ATTACHED.**

*`P1` added one line to `tx()`: `if (out === undefined) throw`. It was meant to catch a rollback that
did not throw.* ⛔ **`undefined` is also the correct return of a callback that returns nothing — and
most write-only units return nothing. `joinPantara.ts:99` is `await tx(async (q) => { await q(…) ×3 })`.**

**So joining broke on BOTH stores, and I spent four cycles rewriting the wire.**
⛑ *The wire log said `/tx/begin` → three `/tx/q` → `/tx/end -> {"ok":true}` the entire time. **The
evidence was in front of me and I kept re-reading it as the wire's fault, because I had just written
the wire.*** **A box tells the two apart: a rollback never reaches the `return`, so the box is
missing; a void callback gives `{ v: undefined }`.**

### ⚑ AND THE SHAPE REPEATED ONE LAYER DOWN, TWICE
*`unseedIfFresh()` called `isFresh()` → `sql()` → `pg()`, **the promise it was running inside**. The
server hung for ever and the gate reported "never came up", which reads exactly like a build fault.*
**Round 20's lesson: `tsc` passes clean on an initialisation order.**

---

## ② THE SIX ROWS

| row | what it was | what it is |
|---|---|---|
| **P1** | one folder, one process, one writer — and `mkdirSync` is where a deploy dies | `PANTARA_DATABASE_URL` decides; `scripts/store.mjs` is a store two processes hold |
| **P2** | nothing pinned the migrations to the build | `output: "standalone"` + a declared tracing include; `npm run travel` |
| **P3** | **15 of 43 routes showed people the store had never heard of** | the fixture is cut off where it ENTERS; `npm run fresh` walks all 43 |
| **P4** | **nothing.** No dump, no export, no schedule, nowhere | the store serves its own copy while running; `npm run putback` restores and signs in |
| **P5** | no `instrumentation.ts`, no observability package, no status route | a fault is a ROW; `/api/health` answers three things and refuses 200 on one |
| **P6** | the deploy gate asserted a fault as if it were the fix | the driver name is derived from `pg.ts`; and it joins an account |

---

## ③ ⛔ WHAT THE BRIEF GOT WRONG, FOUND BY DRIVING ITS OWN PREMISE

**`P2` says Next's tracer follows imports, that nothing imports a `.sql`, and therefore "every file in
that directory, and zero of them traced".**
⛔ **Driven with no include at all and `.next/standalone` moved aside so nothing was stale: ALL 27
TRAVELLED.**
⛑ *And this version's own docs say why, in a sentence I had already read and read past: `@vercel/nft`
analyses `import`, `require`, **and `fs` usage** — and `pg.ts` does `readdirSync(join(process.cwd(),
"db/migrations"))`.*

**Round 17's rule binds a brief's premise exactly as it binds a blocker.** *The include stays anyway,
and that is a decision: what a tracer picks up by reading an `fs` call on a computed path is
incidental, and incidental is what stops being true when somebody refactors the path.*

---

## ④ ⛔ THE INJURY THAT PROVED NOTHING, AND WHY

*`P2`'s first injury removed the tracing include and left 27 files in `.next/standalone`. I read that
as "the include does nothing".* ⛔ **`next build` does not CLEAN `standalone` — I was reading the
previous build's files.**

> # **AN INJURY ON A DIRECTORY A BUILD APPENDS TO IS NOT AN INJURY.**

*Moved aside, the answer was immediate. And the honest injury turned out to be an `outputFileTracingExcludes`:
**0 of 27 ship and the gate goes red on every one**.*

---

## ⑤ ⛔ THE RE-ROLL LANDMINE, IN A FORM §① DOES NOT LIST

**`P3`'s last route was `/seo`, naming the fixture. The obvious fix was to rename the worked example —
one string, cosmetic.**
⛔ **`npm run seed` caught it on the commit that made it: 2,566 rows moved. 2,483 GEO observations and
78 control readings, because the DISPLAY NAME feeds a stream key.**

*§① names a shifted draw, a shifted pool, a shifted position and a removed draw.* **This is a stream
keyed to a VALUE a person would reasonably change — the same fault, and the same rule: key it to what
it is, not to what it is called.**

⛑ **The rename was reverted and `/seo` fixed the correct way — a fresh account is not told it owns the
example.** *The landmine is in `FOUND-NOT-FIXED.md` with what it would take.*

---

## ⑥ THE GATES THIS ROUND ADDED

| gate | asks |
|---|---|
| `npm run twostore` | two `next start`s against one store: made on one, signed in on the other, and a full restart |
| `npm run travel` | the standalone output copied elsewhere and started there, against an empty store |
| `npm run fresh` | **all 43 routes** on a store holding one real member and nothing else |
| `npm run putback` | a copy taken while serving, opened into a fresh store, and the member signs in |
| `npm run alarm` | one request, three answers; a real throw, recorded as a ROW with its digest |

⛔ **NONE OF THEM IS IN `npm run walk`, AND THAT IS DELIBERATE** — *every one needs a production build,
and the walk is the thing run between every two lines of work.* ⚑ *They are `ships`'s neighbours.*

---

## ⑦ WHAT IS HIS, NAMED AND NOT SIGNED UP FOR

- **`PANTARA_DATABASE_URL`** — *the store. The connection string and the account are his; nothing in
  this tree creates either.*
- **`PANTARA_ERRORS_URL`** — *where a fault goes besides the store. Unset, the row IS the mechanism.*
- **Where a copy lives, who pays for it, and how often one is taken.** *`npm run putback` proves the
  mechanism and opens no account.*
- ⛔ **AND THE FOURTH CLAIM `ships` CANNOT MAKE: whether the host installs what the lock file says.**
  *It prints that now, in its output rather than its header — three claims, never four, and never
  permission to deploy.*

⛑ **NOTHING WAS DEPLOYED, PUSHED OR PUBLISHED. He deploys.**

---

## ⑧ THE WALK AT THE CLOSE, READ FROM THE RUN

**It runs to the END and stops on ONE finding, and it is not this round's:**

    WALK — 1 findings
    11 · too many routes share one design  (1)
      /call/call-15 /clerk /inbox /invites /pair/lucia /promises @1440

⛑ **Red on rule 11 since round 27, recorded in `FOUND-NOT-FIXED.md` with what it would take.** *Every
other link green — `seed` included, which matters here more than usual: this round emptied every
generated population on a fresh store and moved not one row of the fixture.*

⚑ **And unlike rounds 30 and 32, the walk found nothing this round had added.** *The five new gates all
need a production build and are deliberately outside it.*

---

## ⑨ WHAT THE NEXT ROUND INHERITS

- ⛑ **A DISPLAY NAME IS A GEO STREAM KEY** — *`FOUND-NOT-FIXED.md`, with what it would take.*
- **`npm run fresh` says 17 of 43 routes speak the empty state in the product's own words.** *The other
  26 are correct — they show what is actually there, which on a fresh store is nothing — but the
  sentence is the better answer and `components/Fresh.tsx` exists for it.*
- **`instrumentation.ts` records every server throw. Nothing yet READS the `faults` table** — *a
  surface for it is a row of its own.*
- ⛔ **`BRIEF-30`'s other three parked things still stand:** *money actually moving · the 1,470-job
  generated population · the other 89 blockers.*
