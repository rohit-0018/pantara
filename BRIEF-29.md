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

**`N1`, `N2`, `N3`, `N4` and `N5` all change what a member reads or presses — a door appearing, a refusal
reworded, a name becoming pressable — and every one is a repair to an existing surface rather than a new
one.** *Where a repair changes a layout, the base is **`refero`, all three layers with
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
- ⛔ **`/enter` has exactly ONE inbound link in the entire tree** — `app/forgot/page.tsx:83` — and `/forgot`'s only public inbound link is on `/enter` itself. **The two sign-in surfaces reference only each other.** Nothing sends a signed-out visitor there — the only redirects to `/enter` are after a password reset and from the sign-in route itself, both reached only by someone already at the door.
- ⛔ **The signed-out front page renders links to 37 distinct routes and only TWO of them answer — `/welcome` and `/onboarding`. The other 35 send the visitor back to the page they are on.** *Only `/welcome`, its two side variants, and `/onboarding` answer 200 — and `/onboarding` makes a NEW account rather than opening an existing one.*
- **The destination is preserved and then discarded.** `middleware.ts:44-46` keeps where the visitor was going as `?to=`; `/welcome` never reads it. *Only `/enter` and the sign-in route do.*
- `server/logOut.ts:22-29` redirects to `/welcome` — **the one page whose sign-in link loops.**
- **A signed-out visitor is shown a "Log out" button.** `layout.tsx:90` mounts the rail on public routes and the log-out form at `Rail.tsx:125` is not gated on a viewer. *The rail also shows them `/work`, `/wire`, `/inbox`, `/make` and `/market` — all 307.*
- **A signed-in member who reaches `/enter` is shown the sign-in form again.**
- ⚑ **WHEN IT BROKE, AND IT EXPLAINS WHY NOBODY NOTICED:** the link was written 2026-09-18 when every route was open and *Sign in* honestly meant *go to the app*. The rule that made routes private landed 2026-09-23. **The link never changed; the ground under it did, and nothing re-read the front door.**

> ⛔ **TWO TRAPS, NAMED NOT SOLVED.**
> **ONE — THE INSTRUMENT DOES NOT COVER THIS AND ITS OWN COMMENT SAYS IT DOES.** `scripts/_base.mjs:185`
> states every gate *"opens the sign-in door"*; the code at `:247` posts `/api/join` and keeps the
> cookie the JOIN set. **the SHARED HELPER does not** — though FIVE gates drive `/enter` directly (`join.mjs:111`, `reset.mjs:85`, `profile.mjs:86`, `promises.mjs:57`, `lock.mjs:105`), so the door is covered and the helper every OTHER gate uses is not. And `scripts/out.mjs:53` accepts `/welcome` **or**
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
- **No migration writes a tier: the word appears ZERO times under `db/`.** ⚑ *It appears 27 times under `scripts/`, including one gate that posts `{field:"tier",value:"house"}` — so the gates assume a column the database has never had.*
- ⛔ **AND THE GATE GOES GREEN ON THE FAULT.** `scripts/lock.mjs:140` treats any non-ok answer as proof the guard held, **so a 500 prints a tick.** *It has never driven the success path, and says so in its own words.*

> ⚑ **THIS ROW AND `N5` SHARE THE MISSING COLUMN. Whichever lands first settles what a tier IS and where
> it lives; the other reads it.** *They are separable and must not be merged.* ⛔ **AND `N5` NAMES THIS
> GATE AS `HOUSE` AND LEAVES IT STANDING** — *so nothing here is built to be deleted by the row after it.*

- [ ] **N3 · ONE PLACE HAS ONE NAME**

**THE END:** *every sentence, label and confirmation a member can reach names each place by the one name
the product uses for it today, and no second name for the same thing survives anywhere a member can read.*

⛔ **THE FOUNDER: *"we had the studio replace the workshop but the workshop is still onthe front page."***
**He is right that it survives, and there are SIX user-facing sites rather than the two the desk found.** ⚑ *Driven: `/welcome` itself contains zero "Workshop" and six "Studio" — the rename reached the rail and the front page and stopped there, so every surviving site is BEHIND the door where a member meets it in use.*
- `app/projects/page.tsx:104` — *"make one in the Workshop"*, in the empty state a new member meets
- `app/work/page.tsx:322` — *"The Workshop cuts one for you from a sentence"*
- `components/AnalystChat.tsx:289` — a button reading *"Open it in the workshop"*
- `components/Stalled.tsx:75` — *"this job's record, and the Workshop"*
- `lib/house.ts:380` — `SURFACE_NAME` maps the route to *"the Workshop"*, read as visible text in `FlowCanvas.tsx:427`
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
⚑ **A NAME is a door by default** (`prim.tsx:148`), used at **53 sites across 25 files**, 15 of which
deliberately pass `noLink`. ⛔ **THE FACE COMPONENT ITSELF IMPORTS NO LINK** — *it is a door only when a name wraps it, which `prim.tsx:134` does at the 38 non-`noLink` sites* — **and 33 of its 53 uses sit inside no anchor at all** — so a member's picture is, almost everywhere, not
pressable.

**THE PLACES A MEMBER WOULD MOST EXPECT TO PRESS AND CANNOT:**
- **the avatar stacks** — the people in the thread you have open, the ten holders on a venture, the faces on a project: *a group of faces standing for a group of people, and not one of them opens*
- ⛔ **the home page names a person and links nobody** — *"Waiting on {name} to tick it"*, with no name component on the page at all
- **the Workroom names the counterparty six times and links them once** — including the headline of *Next thing to happen*

> ⛔ **THREE TRAPS, AND THE THIRD IS THE ONE THAT MATTERS.** **NESTED ANCHORS:** six `noLink` sites exist
> only because they already sit inside another link. **STRETCHED CARDS:** three sites in two components paint an
> invisible link over a whole card, so a name inside is unreachable however it is marked up. ⛔ **AND THE
> WHOLE-ROW DOOR IS OFTEN CORRECT:** on a project row the faces sit inside a link to the project, and
> that is right. **This row must not turn every card into a name-door.**

> # ⛔ **N5 WAS CUT FROM THIS ROUND ON ITS SECOND COLD READ, AND THE REASON IS A QUESTION ONLY HE CAN ANSWER.**
> **The row asked every tier lock to say whether it exists for PAYMENT or for LAW. His ruling names those
> two.** ⚑ **But issuing invitations is gated on the `house` tier — and `house` is the TOP PAID PLAN, sold
> at £320 a month, whose own gate screen quotes the price and links to the upgrade page.**
>
> **So the desk ruled a third reason, HOUSE, for Pantara's own controls — and the test it wrote to stop
> that becoming a loophole (*a gate may claim HOUSE only if buying the top plan would not open it*)
> answers against it: buying the top plan DOES open it.** ⛔ **The category was incoherent, and it was the
> desk's invention rather than his ruling.**
>
> **THE QUESTION THAT HAS TO REACH HIM, and it is one sentence:** *does the ability to issue invitations
> stay something a member can BUY at £320 a month, or does it become Pantara's own control that no money
> opens?* ⚑ **It is on the queue as `M-LOCK`, BLOCKED.** *The answer changes the paid ladder, the upgrade
> page and the tier the gate reads, so it is not a detail.*
>
> ⚑ **AND THE POPULATION WAS NOT CLOSED EITHER** — three further tier refusals sit outside the list the
> row named: `consensus/page.tsx:176`, `ClerkDoor.tsx:114` at three call sites, and a ninth tier-keyed cap
> at `places.ts:41`. *Recorded here so the round that does this work starts from seven, not four.*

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
- ⛔ **EVERY GATE WRITTEN IN ROUNDS 27 AND 28 WAS APPENDED BEHIND THE STOP** — **nine of them**, which have therefore never run in the chain
- ⚑ **AND THE CHAIN ERASED A DISTINCTION THE REPO BUILT ON PURPOSE:** `_base.mjs:78` exports a third exit code meaning *could not measure*, **and `&&` collapses it into the same silence as a fault.**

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
