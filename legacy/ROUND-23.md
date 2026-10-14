# ROUND TWENTY-THREE — THE LEDGER. **EVERY TAB'S ACTS BECOME REAL, THROUGH ONE SEAM.**

**Closed 2026-09-23. 8 of 8 rows, seven commits.** *`BRIEF-23.md` carries every row's close; this
file carries what the round FOUND.*

> **HIS WORDS:** *"every feature of every tab should work properly like it should."*
> **The round opened with 4 of 40 controls writing and 36 rendering a pill that said, to the member,
> "nothing has moved yet". It closes at 13 and 27, and the 27 are named.**

---

## ⛔ ① THE ROUND'S LESSON, AND IT IS THE OPPOSITE OF ROUND TWENTY-TWO'S

**Twenty-two's lesson was that a gate prints more than it asserts. Twenty-three's is the other half:**

> # ⛔ **A GATE THAT SWALLOWS AN ERROR IS NOT A QUIET GATE. IT IS A GATE THAT HAS BEEN OFF.**

*For most of this round `hydrateJobs()` ended in `.catch(() => { /* the record stands */ })`. Round
21 wrote that line on purpose and the argument for it is good — **if the database cannot be reached,
the generated record stands, and the product does not go down because a column is missing.** It is
`D3`'s ruling for the Wire and `E1`'s for the door.*

⛔ **And it meant that when `G5` appended a column to a migration that had already run, the column
did not exist, every read of the jobs table threw, and the product served perfect pages from the
fixture while the database it had just written to was unreadable.** *No error, no warning, no
finding. `npm run life` had been green an hour earlier and would have been red the whole time.*

⚑ **THE FIX IS ONE ARGUMENT, NOT ONE LINE.** *The fallback is still right — it just has to say what
it fell back FROM.* **`catch (e) => console.error(...)`** found the fault in one reload after three
dev-server restarts had not.

⛑ *`FOUND-NOT-FIXED.md` has said twice that a silent fallback is a bug with a press release. This is
the third time and it is now in the code rather than in a file about the code.*

---

## ⛔ ② THE THREE FAULTS UNDER ONE MISSING BUTTON

**`G6` reads *"wire the Studio's five acts"* and that part was an afternoon. Then the act landed, the
row was written — and the page was identical. Three layers, each of which alone would have done it.**

| # | the fault | why nothing caught it |
|---:|---|---|
| **①** | **`alter table jobs add column visibility` was APPENDED to `0011_posted.sql`, which had already run.** A migration is recorded by VERSION: a file that has run never runs again, and everything added to it afterwards is dead text. | The file is right there in the diff and reads correctly. **Nothing in this repo compares a migration's text to what it applied**, and nothing needs to — the discipline is one statement, one file. |
| **②** | **`hydrateJobs` caught the resulting error and discarded it.** | §① above. |
| **③** | ⛔ **The overlay's cache lived entirely on `globalThis`, and an overlay is not a cache of a VALUE.** | *Round 21 moved these caches to `globalThis` because a route handler and a page are two bundles — **correct for a value and exactly half an answer for a mutation**. `hydrate()` MUTATES `BRICK_BY_CODE`; a flag on `globalThis` outlives the module it describes, so the second copy is told the work is done and never does it.* **The flag was true and the record it described was gone.** |

✅ **`src/lib/db/overlay.ts` is the one home for the rule now: the version is shared across bundles,
the applied promise is the module's own.** *`db/jobs.ts` and `db/members.ts` both take it, and the
four duplicated lines in each are gone.*

> ⚑ **AND THE FOURTH, WHICH IS A PRODUCT FAULT RATHER THAN A PLUMBING ONE: the chart could not draw
> what had just happened.** *Every figure on a Gantt row hangs off `claimedAt`, and the overlay wrote
> `state` and `holder` and nothing else.* ✅ **It carries the moment now, clamped to `NOW`** — round
> twenty's clock rule from the other side: **`moved_at` is the wall clock and this product's present
> is not**, so an unclamped stamp puts the claim in the chart's FUTURE and `ran` comes back negative.

---

## ⛔ ③ WHAT THE ROUND BUILT

| | |
|---|---|
| **`G1`** | **`src/server/acts/` — one act, one file, one action, one statement.** The viewer is never an argument; every guard is a `WHERE` clause. **Thirteen acts, and zero write paths anywhere else in the tree.** |
| **`G1b`** | a job is a row with an issuer, a holder and a state — and **a tick is a ROW**, `unique (job_id, by)`, which is the product's own thesis in the schema |
| **`G2`** | every act is refused to somebody, **by the database and not by the application** — and a refusal carries a KIND (`nobody` · `not-yours` · `not-here` · `refused`) rather than a sentence a caller greps |
| **`G3`** | a job moves through its life in two browser contexts, and **is STILL OPEN after one tick** |
| **`G4`** | a member speaks to a member and a third sees none of it, by asking for the address as well as by looking at the list |
| **`G5`** | a member posts a job from the Workshop and somebody else finds it in the Market |
| **`G6`** | the Studio's acts perform the acts, **and the Gantt redraws from what changed** |
| **`G7`** | the census is a ratchet: **27 controls declare they change nothing, and the number may not rise** |

**Twelve migrations · thirteen acts · `npm run walk` from twenty-five links to THIRTY-TWO · eleven
new gates, every one driven to fail.**

---

## ⛔ ④ THREE PLACES A CONTRACT DISAGREED WITH A WORKING PRODUCT

1. ⛔ **`SCREENS.md` DECLARED `/money/held` AS `£346k` AND THE PAGE RENDERED `£2.08m`, AND NOTHING WAS
   WRONG.** *`positionOf(ME).held` moves every time anybody takes a job the protagonist issued, and
   thirty-two accumulated writes became visible the moment the overlay worked.* **A contract that goes
   red when the product works correctly is worse than no contract** — so a row may declare `a money
   figure`, a SHAPE, where a member's act can move the value. ⚑ *Two rows use it, both `positionOf`
   totals, and `/money` was converted while still GREEN with the argument written down: the same
   fault, already driven, one line away.*
2. ⛔ **`data-figure` ALREADY MEANT SOMETHING, AND `G6` GAVE IT A SECOND MEANING FOR AN HOUR.** *It is
   what `at-rest` rule C reads as "what this element SHOWS", to catch a figure stopped at its
   animation start value. Putting the exact pounds there turned three honest figures into six
   findings.* **The exact value is `data-gbp`. One contract per attribute.**
3. ⛔ **A CONTROL READING "TAKE ONE OF THE 3 THAT ARE OPEN" TOOK ALL THREE.** *Round nineteen wrote
   two of the five labels as singular on purpose; until this round the panel could not write, so the
   label and the consequence could not disagree.* ✅ `lib/acts.ts` `moves` is what a press changes and
   `bricks` is what it applies to. **Round fifteen: the consequence is the label.**

---

## ⛔ ⑤ WHAT A SELFTEST TAUGHT, AND IT IS ABOUT WHERE THE INJURY GOES

**`npm run act --selftest` injures a STRING, not the tree**, and that is the right shape for any gate
whose rule is a parser. *`npm run red` refuses to start on a dirty tree for the same reason: a gate
that edits `src` to prove itself is a gate that can leave `src` edited.*

⚑ **AND IT PROVES BOTH HALVES OF ITS RULE.** *"Never neither and never both" is two claims, and a
selftest proving one of them proves half a rule.* **Three injuries: a control declaring nothing, one
declaring two, and the ratchet's own predicate with the ceiling one below today's count.**

⛔ **THE CENSUS THEN FOUND TWO MORE IN THE WRITING, both acts this round had already built.**
*`/venture/[id]`'s hero is the same `firstAct` the Studio's is, and `/brick`'s "Re-scope it outward"
is `rescopeJob`, which the Studio had been pressing for an hour.* **One act with two answers
depending on which door you came through** — and a census is what finds that, because neither
surface was broken.

---

## ⛔ ⑥ WHAT WENT WRONG IN THE BOOKKEEPING, SAID RATHER THAN HIDDEN

**`G5`'s work rode into `G6`'s commit.** *The round's rule is one commit per step, named for the step,
so `git log` is the resume state at every point — and `ac9244a…b5070c7` is seven commits for eight
rows.* ⛔ **The commit that says `23 G6` contains `scripts/post.mjs`, `postBrick.ts`, `MakeDesk.tsx`
and `0011_posted.sql`, which are `G5`.** *Nothing is lost and the brief's `G5` row carries its own
close; what is lost is the ability to read the round's history one row at a time.*

---

## ⛔ ⑦ WHAT THE NEXT ROUND INHERITS

| | |
|---|---|
| **twenty-seven controls that still declare they change nothing** | ⛔ **`FOUND-NOT-FIXED.md` carries all of them in nine families with what each would take.** *The brief's three named families — money (`R26`), verification (`R27`), the flow engine — account for **two**. Calls, society membership, re-cutting, the Engine's scan, Trust & Safety and an introduction are the rest.* ⚑ **Two name no round at all — a project watch list and `Hand it on` — and those are the ones a future round may simply take.** |
| **`npm run act`'s ceiling, at 27** | it may be lowered by the commit that wires an act, and the diff on that line is the commit saying so. **It may not be raised.** |
| **the fixture is no longer the product** | *Thirty-two jobs have been moved by gates and by members. `npm run seed` still passes because it reads `seed.ts` with no database — but any CONTRACT that types a figure a member can move is now a stale fact waiting to happen.* **Two were found; there may be more, and the shape to look for is a typed total.** |
| **`transferable`** | a field the record carries, that nothing reads, behind a control that declares it changes nothing. ⚑ *`ROUND-15`'s eleven, one more time.* |
| **`S3`, and it is still HIS** | the Workroom ruling. `notes/workroom-ruling.md` prices both answers; nothing has been deleted, moved or built while it waits. |
