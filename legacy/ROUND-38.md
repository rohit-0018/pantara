# ROUND 38 — THE PRODUCT HOLDS A THOUSAND MEMBERS

**CLOSED 2026-09-25 · 5 of 5 · 15 commits.** *`BRIEF-38.md`'s five rows: the Wire's cost stops growing
with the number of posts · no list in the product ends without a way past it · when something breaks it
is written down where a person will look · the product is known to build in the mode that ships · and a
member never reads the machine's own words.*

---

## ① ⛔ THE ROUND'S LESSON, AND IT IS THE THIRD ROUND IN A ROW TO FIND THE SAME SHAPE FROM A NEW ANGLE

> # ⛔ **A TYPE THAT ACCEPTS EVERY KEY IS NOT A TYPE. `Record<string, …>` SERVED THE FRONT DOOR AN EXCEPTION FOR TWO DAYS AND `tsc` HAD NOTHING TO SAY.**
> *`N3` added a surface. It went into `SURFACES` and not into `SURFACE_STATUS`. `src/app/page.tsx:132`
> reads `SURFACE_STATUS[x.slug].status` inside a `.filter` over every surface, so* **`/` threw
> `TypeError: Cannot read properties of undefined (reading 'status')` for every signed-in member, and
> `/enter` with it, because signing in lands there.**

⛑ **ROUND 26 SAID THIS ABOUT A DEFAULT PARAMETER AND ROUND 36 SAID IT ABOUT A DEFAULT ARGUMENT. THIS IS
THE THIRD FORM: AN INDEX SIGNATURE.** *Eleven libraries took `me: string = ME`; an act took
`shape = "parallel"`; a status map took `Record<string, …>`.* **In all three the code was written by
somebody who knew the value mattered, and in all three what made it wrong is that getting it right was
OPTIONAL.** *The fix is the same every time and it is not a check — it is removing the option:*
`SURFACES` is `as const`, `SurfaceSlug` is derived from it, and the status map is keyed on that union.
⛔ **Driven by deleting the row:** `Property 'faults' is missing … but required in type Record<"market" | …>`.

### ⛔ AND ITS SECOND, WHICH IS WHY NOBODY SAW IT: THE GATE THAT WOULD HAVE CAUGHT IT DIED ONE LINE BEFORE MEASURING ANYTHING

*The same commit added `src/app/faults/page.tsx` and no key for it in `scripts/_screens.mjs`.*
**Every gate that calls `requireEveryScreen` — `npm run job` among them, link 21 of the walk — exits 1
on "a route pattern the tree serves and this gate cannot load", before opening a single surface.**

⛑ **THAT IS THE MODULE WORKING AS DESIGNED, AND SAYING SO IS THE POINT.** *Its own header: a new route
must be a MISSING KEY rather than a row nobody notices is absent.* ⛔ **The cost is that a gate which
cannot START is indistinguishable, at the exit code, from a gate that FAILED** — *and a walk that stops
at link 21 hides both the product fault at link 21 and the fifty-four links behind it.*
⚑ *`npm run chain` exists for exactly this and it is the instrument to reach for: clean / faulty /
could-not-measure, per link, on every run.*

### ⛑ THE THIRD, AND IT IS THE ONE THAT MADE `N5` WORTH DOING RATHER THAN TIDYING

**DELETING THE MACHINE'S WORDS AND KEEPING THEM ARE THE SAME EDIT, AND ONLY ONE OF THEM IS THE ROW.**
*The END is two sentences: nothing a member can see carries a Postgres message, a filesystem path, a
column name, a SQL fragment, a stack trace or the name of an environment variable —* ***and the person
who can actually fix it still gets every one of those, somewhere a member is not.***
⛔ **A gate that checked only the first sentence would pass on a product that had thrown the detail
away**, which is `ROUND-23`'s lesson wearing the other sign: a swallowed error is not a quiet error.
**So `npm run plain` asserts the KEEPING in the same run** — every variable declared as a const in
`src` still reaches `/faults`, and `reached.ts` still sends the raw message to the server's own channel.

---

## ② WHERE THE WORK LANDED

| row | what it is now |
|---|---|
| **N1** | `lib/db/posts.ts` is five bounded reads over one shared `COLUMNS`/`FROM`/`shape()`, `applyHouseRules` walks a head pointer instead of re-scanning a queue, and `notices` reads `BRICK_BY_CODE` rather than `BRICKS.find`. ⛔ *The product loaded every post to show 42.* |
| **N2** | `lib/past.ts` — `STEPS = [1,3,10]`, the last rung is always the total, an array is refused — and `PastEnd` renders the refusal itself, because it was forgotten five times when the caller owned it. **The ceiling went 51 → 0 and `npm run grow` holds it there.** |
| **N3** | `/faults` — the operator's log. ⛑ *The row's premise was largely refuted by driving it: `instrumentation.ts` has written a `faults` row on every `onRequestError` since round 31 and the table held four rows naming a fault this builder had fixed hours earlier.* **What was missing was the half in the row's own title: somewhere a person will look.** |
| **N4** | `npm run built` reads `.next/BUILD_ID`, the app-path manifest and the middleware manifest and answers instantly — *it runs nothing, because an answer that costs two minutes is one nobody asks.* **What fails is narrow: a route in the source the last build did not see, while that build is otherwise current.** |
| **N5** | `reached.ts` redacts at the STORE · `lib/settings.ts` is the operator's list, importing all eight names and retyping none · `/faults` renders it behind `isHouse` · `/help`, the money panel and `/analyst` lost their machine words · **`npm run plain` walks 44 surfaces as an ordinary member.** |

---

## ③ ⛔ WHAT THE NEW GATE FOUND, AND WHAT IT PROVES ABOUT GATES

**`npm run plain` found a leak on its FIRST RUN that nobody had named:** *`/analyst` printed
`bricks.depends_on` in its provenance panel, to every member, while its two siblings on the same panel
were already written in words.* ⛑ **Round 24 requires the Analyst to say what its claim is MADE OF. It
never required a column name.**

⛔ **ITS BANNED SET IS DERIVED AND THAT IS THE WHOLE DESIGN** — *15 environment variable names from
`grep` over `src`, 97 underscored column names from the migrations that created them.* **A list typed
into the gate would be a list that goes stale the day somebody adds a ninth variable**, which is the
fault rounds 36, 37 and 38 each found in their own instruments: a typed subject, a typed route, a typed
phrase, a typed filename.

⚑ **AND THE COLUMN TEST IS NARROWED ON PURPOSE, WHICH IS A BOUND AND NOT A HOLE.** *This product's
tables hold columns called `note`, `cap`, `used`, `state` and `at` — ordinary English on half the
surfaces.* **So only column names carrying an underscore count**, which no written sentence contains
and which is exactly the shape a leaked message carries.

⛒ **IT DRIVES AS AN ORDINARY MEMBER, NEVER AS HOUSE** — *`/faults` carries every variable name
deliberately, and read with a House session this gate would fail on its own fix.*

⛑ **AND IT FIRES ON ITS OWN FIXTURE BEFORE IT IS TRUSTED.** *Round 32: a gate that has only ever
printed ✓ is not a gate.* **`--selftest` injects the fixture into the REAL DOM of every page** — a
matcher self-test proves the regexes, only the injection proves the walk is reading the text a member
reads. *Driven: clean exit 0, injured exit 1 on all 44.*

⛔ **AND ITS FIRST DRAFT COMMITTED THE FAULT IT WAS BUILT TO FIND.** *`grep -rho 'PANTARA_[A-Z_]*'`
over `scripts` read the gate's own source and yielded the bare prefix `PANTARA_`, a name nothing sets —
which then matched every real one and reported the prefix instead of the variable.* **`ROUND-19` §③,
the instrument describing itself, caught only because the run printed the name it matched.**

---

## ④ WHAT THE ROUND GOT WRONG BEFORE THE PRODUCT DID

| claimed | driven |
|---|---|
| `N5`: *"`/invites` prints `PANTARA_INVITE_ONLY` at people"* | ⛔ **FALSE.** *`isHouse`-gated at line 41; it never reached a member.* **The fix was kept anyway — the sentence reads better without it and the name is on `/faults` now** — but `ROUND-17`'s rule stands: drive a claim about the product before building against it. |
| `N3`: *"no health address, no structured logging, no error reporting"* | ⛔ **LARGELY FALSE.** *Round 31 built all three.* |
| `job`: *"`/promises?d=held` has no row in `SCREENS.md`"* | ⛔ **THE INSTRUMENT.** *`_screens.mjs` keys the concrete route WITH its query, `SCREENS.md` keys the surface. Two homes for one key, and two rows written in round 27 read as undeclared for that reason alone.* |
| `job`: *"`/enter`'s primary action is not the one declared"* | ⛔ **THE INSTRUMENT, STILL OPEN.** *`/enter` is driven signed in, so it redirects to `/` and is measured against Home's render.* `FOUND-NOT-FIXED.md` carries it. |

---

## ⑤ WHAT THE NEXT ROUND INHERITS

⛔ **`npm run walk` STOPS AT LINK 21 — `npm run job`, 33 findings on 14 surfaces.** *They were invisible
for two commits because the gate could not start, and `FOUND-NOT-FIXED.md` carries every one with what
it would take.* ⛒ **The wrong fix is to edit `SCREENS.md` until it is green: the contract is the thing
being kept, and a contract rewritten to match whatever shipped is not a contract.**

⚑ **The walk is 75 links.** *`npm run plain` is link 22.* **Derive it, never read it:**
`node -e 'console.log(require("./package.json").scripts.walk)'`

⛔ **NOTHING CAN RETIRE A TRADE** — *inherited from round 36 and still true; `FOUND-NOT-FIXED.md` says
what it would take.*

⛔ **`npm run loop` is red at 18 of 219 doors** — *inherited from round 37.*

⛑ **AND THE HOUSE VIEW OF `/faults` IS STILL UNDRIVEN BY ANY GATE.** *A House account is a `tier`
column and no act grants it; promoting one means writing to the store, which PGlite will not allow
while the dev server holds the folder.* **The two-phase procedure, driven by hand this round: sign in,
stop the server, set the tier, start it, reuse the session row.**
