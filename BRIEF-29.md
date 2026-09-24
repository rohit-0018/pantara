# BRIEF-29 — THE DOOR, AND THE THINGS A STRANGER TRIPS OVER

> **LIFT:** *A person with an account cannot get back into it, no invitation can be issued, and the
> product calls one place by two names. None of this is new work — it is work that was finished and
> then quietly broken by something else.*

⛔ **DRIVEN BY THE DESK, 2026-09-24, AND THE REFUTATION PASS CORRECTED 37 OF ITS OWN CLAIMS.** *Where
the desk's premise was wrong, the corrected fact is below and the wrong one is not repeated.*

> # ⛔ **ONE CAUSE SITS UNDER THREE OF THESE ROWS: `members` HAS NO `tier` COLUMN.**
> **Driven: any SQL reading `members.tier` throws Postgres `42703` and answers HTTP 500. Two acts
> already do.** *So a guard written as a tier check does not refuse — it crashes, and the sentence it
> would have refused with is unreachable code.*

---

## ⛔ THE REFERENCE BASE — NOTHING IS DESIGNED COLD

**Only `N3` and `N4` change what a member reads or presses, and they are repairs to existing surfaces
rather than new ones.** *Where a repair changes a layout, the base is **`refero`, all three layers with
the images opened**, and this round's notes file shows it.*

⛔ **AND ANYTHING THAT MOVES NAMES `motion.dev` / Motion+ FOR ITS MECHANISM AND `motion.theme.ts` FOR ITS
VALUES.** *The theme already holds seven named transitions, six of them on one curve. **Use one of the
seven; do not add an eighth without saying why.*** ⚑ *`N1` and `N4` change what a press does, so any
state change they introduce — a link becoming pressable, a door appearing — takes its timing from there
rather than from a default.*

> **THE GROUND IS PAPER:** `globals.css:18` `--color-paper: #fbf9f7` · `:21` ink `#1b1420` · `:10`
> `--color-brand: #ff4d2e`. *Anything measured for contrast is measured there.*

---

## THE ROWS — top to bottom

> ⛔ **EACH ROW STATES WHAT MUST BE TRUE WHEN IT CLOSES, AND ALMOST NOTHING ABOUT HOW.** *Three cold
> reads of the last brief found six faults that were the desk prescribing construction. The evidence
> below is driven and exact — spend it. The construction is yours. Known traps are NAMED, not solved.*

- [ ] **N1 · A PERSON WHO HAS AN ACCOUNT CAN GET BACK INTO IT**

**THE END:** *someone with an account and no session reaches the sign-in door from the places they
actually land on — the public front page, and wherever signing out leaves them — gives their email and
password, and arrives where they were going rather than back where they started.*

⛔ **THE FOUNDER IS LIVING THIS: *"evry time i click log out i must make a new accoutn."***

⚑ **THE DOOR IS NOT BROKEN. DRIVEN: `GET /enter` cookieless answers 200, and `POST /api/signin` with a
real credential answers 303 with a session cookie that then opens `/`, `/market`, `/record` and
`/work`.** **Nothing about the credential path needs building. Nothing links to it.**

**WHAT IS TRUE, ALL DRIVEN:**
- `app/welcome/page.tsx:211` renders the only *Sign in* on the public front page as `href="/"`. **`/` is not public** (`lib/public.ts:30-62` lists eleven entries) — so it answers **307 back to `/welcome`**. *The one sign-in control on the front door is a round trip to the page you are standing on.*
- ⛔ **`/enter` has exactly ONE inbound link in the entire tree** — `app/forgot/page.tsx:83` — and `/forgot`'s only public inbound link is on `/enter` itself. **The two sign-in surfaces reference only each other.** No `redirect("/enter")` exists anywhere.
- ⛔ **47 of the 51 in-app links the signed-out front page renders answer 307 back to itself.** *Only `/welcome`, its two side variants, and `/onboarding` answer 200 — and `/onboarding` makes a NEW account rather than opening an existing one.*
- **The destination is preserved and then discarded.** `middleware.ts:44-46` keeps where the visitor was going as `?to=`; `/welcome` never reads it. *Only `/enter` and the sign-in route do.*
- `server/logOut.ts:22-29` redirects to `/welcome` — **the one page whose sign-in link loops.**
- **A signed-out visitor is shown a "Log out" button.** `layout.tsx:90` mounts the rail on public routes and the log-out form at `Rail.tsx:125` is not gated on a viewer. *The rail also shows them `/work`, `/wire`, `/inbox`, `/make` and `/market` — all 307.*
- **A signed-in member who reaches `/enter` is shown the sign-in form again.**
- ⚑ **WHEN IT BROKE, AND IT EXPLAINS WHY NOBODY NOTICED:** the link was written 2026-09-18 when every route was open and *Sign in* honestly meant *go to the app*. The rule that made routes private landed 2026-09-23. **The link never changed; the ground under it did, and nothing re-read the front door.**

> ⛔ **TWO TRAPS, NAMED NOT SOLVED.**
> **ONE — THE INSTRUMENT DOES NOT COVER THIS AND ITS OWN COMMENT SAYS IT DOES.** `scripts/_base.mjs:185`
> states every gate *"opens the sign-in door"*; the code at `:247` posts `/api/join` and keeps the
> cookie the JOIN set. **No gate drives `/enter`.** And `scripts/out.mjs:53` accepts `/welcome` **or**
> `/enter`, so the sign-out gate is green whichever happens.
> **TWO — THE JOIN CAP WILL BITE WHOEVER DRIVES THIS BY HAND.** A browser-side join carries no
> `x-forwarded-for`, so `limit.ts:128` buckets every such request under the literal `"unknown-source"`,
> capped at 10 an hour. **Driven: `POST /api/join` with no forwarded header answers 429.** ⚑ *Whether
> that also bites a real visitor in production is a DIFFERENT POPULATION and is NOT established — behind
> a proxy that sets the header it is per-visitor. **Do not "fix" it without establishing which.***

- [ ] **N2 · AN INVITATION CAN BE ISSUED, AND THE DOOR IT OPENS CAN BE SHUT AGAIN**

**THE END:** *a real person can be handed a link this product issued and make an account with it, a
visitor without one is turned away in words that tell them what to do, and whoever runs Pantara can
make a token, withdraw a token, and see how many accounts each one has made.*

⛔ **THE DESK'S PREMISE WAS WRONG AND THE TRUTH IS WORSE. The guard does not fail closed — it CRASHES.**
`server/acts/makeInvite.ts:42` filters on `m.tier = 'house'` and **the `members` table has no `tier`
column**. *Driven: Postgres `42703`, HTTP 500.* ⛔ **So its refusal sentence at `:46` — *"Only the house
makes invitations"* — is unreachable code**, and `revokeInvite.ts:26` carries the identical defect, so a
token could not be withdrawn either.

**WHAT IS TRUE, ALL DRIVEN:**
- ⛔ **ZERO TOKENS HAVE EVER EXISTED.** `invites` holds 0 rows and `invite_used` holds 0 rows. *The counter the invites page was built around has never had anything to count.*
- ⚑ **TWO GATES, TWO DIFFERENT FACTS, ONE WORD.** `app/invites/page.tsx:40` gates the PAGE on the in-memory fixture map; the two acts gate on a database column that does not exist. **A member can therefore be shown the page and be unable to use it.**
- **No migration, seed or script anywhere writes a tier.** The word appears zero times under `db/` and zero times in the product scripts.
- ⛔ **AND THE GATE GOES GREEN ON THE FAULT.** `scripts/lock.mjs:140` treats any non-ok answer as proof the guard held, **so a 500 prints a tick.** *It has never driven the success path, and says so in its own words.*

> ⚑ **THIS ROW AND `N5` SHARE THE MISSING COLUMN. Whichever lands first settles what a tier IS and where
> it lives; the other reads it.** *They are separable and must not be merged.*

- [ ] **N3 · ONE PLACE HAS ONE NAME**

**THE END:** *every sentence, label and confirmation a member can reach names each place by the one name
the product uses for it today, and no second name for the same thing survives anywhere a member can read.*

⛔ **THE FOUNDER: *"we had the studio replace the workshop but the workshop is still onthe front page."***
**He is right, and there are SIX user-facing sites, not the two the desk found:**
- `app/projects/page.tsx:104` — *"make one in the Workshop"*, in the empty state a new member meets
- `app/work/page.tsx:322` — *"The Workshop cuts one for you from a sentence"*
- `components/AnalystChat.tsx:289` — a button reading *"Open it in the workshop"*
- `components/Stalled.tsx:75` — *"this job's record, and the Workshop"*
- `lib/house.ts:380` — `SURFACE_NAME` maps the route to *"the Workshop"*, read as visible text in two components
- ⛔ **`server/acts/postBrick.ts:93` — AND THIS ONE ENTERS THE STORED RECORD**, written into a column on every job posted

> ⛔ **TWO TRAPS.** **ONE — CHANGING THE LITERAL DOES NOT CHANGE HISTORY:** every job already posted keeps
> the old name in its stored text. *What happens to those is part of this row.* **TWO — "STUDIO" ALREADY
> NAMES TWO DIFFERENT THINGS IN CODE:** `components/Studio.tsx` is the project view, a different object
> from Pantara Studio. *Renaming without settling that makes the confusion worse.*

- [ ] **N4 · A PERSON IS REACHABLE FROM WHERE YOU SEE THEM**

**THE END:** *a member who sees a person named or pictured anywhere can reach that person's record from
where they saw them — and where a row deliberately opens something else, the person is still reachable
without leaving it.*

⛔ **THE DESK SAID THE FAULT WAS SURFACE-SPECIFIC. IT IS NOT — IT IS ONE COMPONENT.**
⚑ **A NAME is a door by default** (`prim.tsx:147`), used at **53 sites across 25 files**, 15 of which
deliberately pass `noLink`. ⛔ **A FACE IS NEVER A DOOR: `components/Picture.tsx` imports no link at
all**, and **33 of its 53 uses sit inside no anchor** — so a member's picture is, almost everywhere, not
pressable.

**THE PLACES A MEMBER WOULD MOST EXPECT TO PRESS AND CANNOT:**
- **the avatar stacks** — the people in the thread you have open, the ten holders on a venture, the faces on a project: *a group of faces standing for a group of people, and not one of them opens*
- ⛔ **the home page names a person and links nobody** — *"Waiting on {name} to tick it"*, with no name component on the page at all
- **the Workroom names the counterparty six times and links them once** — including the headline of *Next thing to happen*

> ⛔ **THREE TRAPS, AND THE THIRD IS THE ONE THAT MATTERS.** **NESTED ANCHORS:** six `noLink` sites exist
> only because they already sit inside another link. **STRETCHED CARDS:** three components paint an
> invisible link over a whole card, so a name inside is unreachable however it is marked up. ⛔ **AND THE
> WHOLE-ROW DOOR IS OFTEN CORRECT:** on a project row the faces sit inside a link to the project, and
> that is right. **This row must not turn every card into a name-door.**

- [ ] **N5 · A LOCK STATES WHY IT IS THERE**

**THE END:** *every place and every act that refuses a member states which of the product's own named
reasons it refuses for, that reason is one the founder has ruled on, and the refusal is produced by the
same code that would have stopped the write — so no surface can draw a lock the record does not hold.*

⛔ **HIS RULING IS THE SPECIFICATION:** *"premium is premium but the others need to be done where legally
it is necesary to do kyc etc"* — **two kinds of lock, PAYMENT and LAW, and nothing else.**

⚑ **THE DESK EXPECTED TO FIND LOCKS THAT WERE NEITHER. THE REAL FINDING IS DIFFERENT AND SHARPER:**
- ⛔ **`?preview=1` IS A FULL BYPASS** on the Clerk, the market figures and the flows — *the paid surface renders live below the gate that was supposed to stop it*
- ⛔ **THE TIER THE LOCKS TEST DOES NOT EXIST IN THE DATABASE** (see `N2`), so a lock written as a tier check answers 500 rather than refusing
- ⚑ **TWO SOURCES DISAGREE ABOUT WHAT TIER A MEMBER IS** — the seeded map and the database overlay — *so the same member can be one tier to a page and another to an act*
- **Eight quantities are capped per tier and only some are enforced**

> **This row does not invent a gate. It makes every existing one say which of his two reasons it is, and
> removes the ones that can say neither.**

- [ ] **N6 · THE GATE CHAIN REPORTS ALL 48 LINKS**

**THE END:** *one invocation produces a verdict for all 48 links; each verdict says which of
measured-clean, measured-faulty or could-not-measure it is; every link behind the old stop has a
recorded result on a tree whose state is known; and no file states a number about the chain that
disagrees with `package.json`.*

⛔ **THE BUILDER FOUND THIS ITSELF AND THE DESK'S RESTATEMENT WAS WRONG IN TWO PLACES.**
- **The chain is 48 links joined by `&&`, and link 18 halts it** — confirmed
- ⛔ **THIRTY links sit behind the stop, not twenty-nine** — *and the round record's tally does not reconcile with its own population*
- ⛔ **ANY finding on ANY rule halts the chain**, not only the composition rule
- ⛔ **NOTHING AUTOMATED RUNS IT.** No git hook, no CI, nothing under `scripts/` invokes it. *It runs when a person types it.*
- ⛔ **EVERY GATE WRITTEN IN ROUNDS 27 AND 28 WAS APPENDED BEHIND THE STOP** — six of them, which have therefore never run in the chain
- ⚑ **AND THE CHAIN ERASED A DISTINCTION THE REPO BUILT ON PURPOSE:** `_base.mjs:60` exports a third exit code meaning *could not measure*, **and `&&` collapses it into the same silence as a fault.**

> ⛔ **THE TRAP, AND IT IS THE WHOLE DESIGN QUESTION: THE OBVIOUS FIX DEMOTES THE CHAIN.** *Anything that
> lets the run continue past a failure turns 48 gates that must PASS into 48 gates that REPORT.*
> **Whatever runs end to end must still be able to fail the round.** ⚑ *And the per-source join cap will
> manufacture false reds during the work itself — six funnel joins per run land on one bucket capped at
> ten an hour.*

---

## § AUDIT

*Late findings land here as `- [ ] ` lines. An open audit line blocks the close.*

---

## WHAT THIS BRIEF DELIBERATELY DOES NOT HOLD

- ⛔ **THE CONSENSUS AS A DATA ROOM** (`R-DATAROOM`) and **outside news** (`R-NEWS`) — *his, tonight, and a round of their own. The news source is a decision and a cost that is his.*
- ⛔ **THE ANALYST'S TWO ASK-BOXES** (`R-ANALYST-LOOK`) and **a society's face** (`R-SOCIETY-FACE`) — *composition work needing references opened first; putting them in a repair round is how they come back generated.*
- ⛔ **THE SIX ROUTES FAILING THE COMPOSITION RULE** (`R-VISUAL`) — *the builder named them itself and said they need a sourced design pass.*
- ⛔ **THE BACKEND, TAB BY TAB** — *a separate audit is running; the Studio's engine is already known to decompose five prepared subjects and refuse everything else.*
