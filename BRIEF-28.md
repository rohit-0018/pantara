# BRIEF-28 — THE THREE THINGS THAT WRITE NOTHING, AND THE BELL THAT NEEDS THEM

> **LIFT:** *He asked for a notification bell and a trust score designed from scratch. Both are
> surfaces over events — and this product cannot record that a member joined anything, that their
> standing moved, or that a brick pays in anything but cash. Build the three write paths, then the
> two surfaces they make honest.*

⛔ **RECOMMENDED SOCIETIES SHIPS AS A BELL NOTICE AND NOTHING ELSE IN THIS ROUND.** *His ask —
"a notification in the top right to show what recommended societies you should join" — is satisfied by
`L5`'s notice over `L2`'s roster. **No recommendation surface is built on `/societies`**, and that is
a decision rather than an omission.*

⛔ **DRIVEN BY THE DESK, 2026-09-24, IN THIS TREE — and two premises died on contact, which is why
they are not rows:**

| what the desk believed | what the tree says today |
|---|---|
| `@electric-sql/pglite` sits in `devDependencies`, so a deploy has no database | ✅ **ALREADY FIXED** — `^0.5.8`, in `dependencies`. Round 25 closed it. **Not a row** |
| `seed.ts` deals real-looking `SRA 8241173 / FCA 913442` numbers | ✅ **ALREADY FIXED** — `src/lib/seed.ts:138` reads `SRA SPECIMEN-0001`. **Not a row** |
| A posted brick can declare what it pays in | ⛔ `postBrick()` takes `{domain, typeCode, title, price, timing?, upfront?, days?}` — **no kind** — and `src/lib/db/jobs.ts:92` stamps `kind: "cash"` on every **member-posted** row |
| A society is a thing with a roster, a bar and a cap | ⛔ `db/migrations/0001_identity.sql:47` — the `societies` table is `id uuid primary key, label text not null unique`. **Two columns.** Every other property lives in the fixture |
| A member can join a society | ⛔ `src/app/society/[id]/page.tsx:219` is an `ActBtn` with `records=` and **no `act` prop** — it declares what it would record and records nothing |
| Delivering work moves your standing | ⛔ **`grep -rn "standing" src/server/acts/` exits 1 with zero output.** `src/lib/standing.ts:1` imports `STANDING_LOG` from the fixture; `src/lib/seed.ts:1395` declares it empty and `:1407` fills it from the generator |

> ⚑ **HIS OWN SENTENCE IS WHAT MAKES THE THIRD ONE URGENT, and he said it as reassurance:** *"if their
> trust score is 0 and they have not done any kyc that is normal, **as they use their account things
> will fall into place**."* **Today that is false.** A real member can deliver a real brick and every
> figure about them stays exactly where the fixture left it. **A fresh account looking fresh is
> normal; a fresh account that can never stop looking fresh is a defect.**

---

## ⛔ THE REFERENCE BASE — NOTHING IS DESIGNED COLD, AND IT COMES FIRST

**Two rows here are DRAWN and one of them MOVES. The base is assembled BEFORE the design act, and this
round's notes file `notes/bell-and-score.md` shows it — the base, not a description of it.**

| what is being drawn | the source, and what to take from it |
|---|---|
| **L5 · the bell, its count, its dropdown** | ⛔ **`refero` — all three layers, not styles alone.** *Styles explicitly do not cover a tray.* **Open the images.** Take **decomposed numbers**: tray width, row height, where the count sits, how an unread row differs from a read one, what an empty tray says |
| **L5 · the bell's animation** | ⛔ **`motion.dev` / Motion+ for the mechanism, and `motion.theme.ts` (repo root, not `src/`) for the values.** ⚑ *It already holds seven named transitions — `snap · ui · gentle · lively · ambient · page · signature` — six of them on `[0.16, 1, 0.3, 1]`.* **That is the curve family his "just like with the rest of the plaform" names. Use one of the seven; do not add an eighth without saying why** |
| **L4 · the trust score surface** | ⛔ **`refero` for how a composite figure opens into its parts** — a score that cannot be taken apart on screen is the Uber failure wearing our colours |

> ⛔ **THE GROUND IS PAPER, AND THE DESK GOT THIS WRONG ONCE, SO IT IS STATED RATHER THAN ASSUMED:**
> `globals.css:18` `--color-paper: #fbf9f7` · `:21` `--color-ink: #1b1420` · `:10` `--color-brand:
> #ff4d2e`. ⚑ **`#0B0C0E` and `#54C794` have ZERO hits in `src/`.** *Anything measured for contrast is
> measured on paper. A fix derived on the wrong ground is a regression on the right one.*

> ⚑ **AND THE TRAP THIS BUILD HAS FALLEN INTO BEFORE: a mechanism rendered below perception is shipped
> dead.** *A bell whose unread state is a 1px ring at low opacity is the same defect class as a
> selector that matches nothing.* **Declare the smallest value at which each state is still perceivable
> on `#fbf9f7`, and measure against it.**

---

## THE ROWS — top to bottom

> # ⛔ **HOW TO READ THESE SIX: EACH ONE STATES WHAT MUST BE TRUE WHEN IT CLOSES, AND ALMOST NOTHING ABOUT HOW.**
> **The evidence above is driven and exact — spend it.** ⚑ **The construction is yours.** *Three cold
> reads of this brief found eleven faults and SIX of them were the desk prescribing a column, an index
> or a line number and getting the seams wrong. You can drive the product; the desk cannot. Where a
> trap is known it is NAMED below rather than solved.*

- [x] **L1 · A POSTED BRICK CARRIES WHAT IT PAYS IN**

> ✅ **CLOSED — `npm run kind` is 5 assertions, driven to fail twice, and it is link 45 of `npm run
> walk`.** *`0020_kind.sql`, `lib/db/accepts.ts`, `server/acts/acceptKind.ts`, the Workshop's control,
> and `postBrick` taking a kind.*
>
> ⛔ **THE ASSERTION IS A ROUND TRIP THROUGH STORAGE, NOT A CLICK.** *Post in equity; read the job in a
> SECOND browser as a different member.* **A control that sets state and a record that keeps it are
> two different claims, and this row exists because the first was passing for the second.**
>
> ⛑ **AND THE DECLARATION IS NOW A ROW THE SERVER CAN READ.** *`accepts`, keyed to the member — the
> old one was `localStorage` under one browser-global key, so two members on one device shared it, and
> its fallback derived the kinds from FIXTURE bricks the member holds.* **A brand-new member held
> none, so their only accepted kind was cash, for ever, whatever they clicked.** ⚑ *All eight are
> offered; the declared ones carry a dot — `BRIEF-14`'s rule, a ground on every member of a set
> distinguishes nothing.*
>
> ⛔ **THE ROW'S NAMED TRAP, OBEYED:** *`held` already means a `BrickState` AND an escrow figure.* **The
> third word is "nothing is committed", and the drive fails if "nothing is held" ever appears.**
>
> ⛑ **THREE INSTRUMENT FAULTS, EACH FOUND BY THE NEXT ONE:** *the lens probe searched `innerText` for
> the code, then asked for `a[href="/brick/…"]` — and `lenses.tsx:213` draws `g.rows.slice(0, 8)` per
> asset group, so whether one job is on the page is a question about sort order.* **The lens's own
> COUNT is the claim, and it must move by exactly one.**
> ⛔ **AND THE THIRD WAS A PRODUCT FAULT THE INJURY EXPOSED:** *`db/jobs.ts` read `r.kind` TWICE —
> once into the field, once into the sentence — so stamping `cash` back into the field left the page
> saying "in equity" and one assertion still passed.* **A value and the sentence describing it are one
> read or they are two facts.**
>
> ⛔ **AND `27 K5`'S LOCK CLAIMED ITS FIRST CASUALTY: EVERY GATE IN THE SUITE.** *The join cap is 10
> per SOURCE per hour and every gate joins from one machine with no forwarded-for, so the eleventh
> account of the hour was refused and `npm run kind` died inside `signIn` with a 429 about
> invitations.* **`_base.mjs` gives each account a source of its own — which is what a per-source cap
> models, and the per-ADDRESS cap, the one a gate cannot forge, still bites.**

**THE END:** *a member posts a brick that offers equity, and the record knows it is not cash.*

⛔ **THE SELECTOR MATCHES NOTHING, AND THE THING THAT LOOKS LIKE A DECLARATION IS NOT ONE.** There are
eight asset kinds (`src/lib/types.ts:32`). A member appears to declare which they accept — **and that
declaration is `localStorage`**: `src/lib/accept.ts:25` `ACCEPT_KEY = "pantara.accept.v1"`, **one
browser-global key, not keyed by member**, so two members on one device share one. Its own comment says
it: *"a preference, not a record."* ⚑ **`grep -rn "readAcceptance\|defaultAcceptance" src/server/acts/`
returns ZERO — no server act can read it, and `postBrick` is a server act.** ⛔ **And the fallback is
worst for exactly the member this round is about:** `src/lib/accept.ts:29` derives accepted kinds from
`BRICKS.filter(b => b.holder === handle)` — **fixture** bricks — falling back at `:44` to `["cash"]`.
**A brand-new member holds zero fixture bricks, so their only accepted kind is cash.**

**TRUE WHEN THIS CLOSES:**
- ⛔ **ONE KIND PER POSTED BRICK THIS ROUND.** *`postBrick` takes a single `price` and `jobs.ts:91` builds a one-part consideration; a multi-kind brick has nowhere to put the second figure. **The control is single-choice.** Several kinds on one brick is the Studio's round*
- the kind is **stored at post time and read back from storage**, replacing `src/lib/db/jobs.ts:92`'s `kind: "cash"` literal ⚑ *which sits below `:78`'s `continue`, so it is the member-posted path only — the fixture path keeps its own consideration*
- **the acceptance is a record the SERVER can read, keyed to the member** — not a browser key shared by everyone on one device. *`src/components/MakeDesk.tsx:531` is the only caller of `postBrick`; `Accept.tsx` is a client component writing `window.localStorage` at `accept.ts:65`*
- ⛔ **the post form offers ALL EIGHT**, the member's declared kinds merely pre-selected. *The declaration is a DEFAULT, not a gate — `accept.ts` already says so, and it is the only way a brand-new member posts anything but cash*
- ⛔ **NOTHING IS LOCKED THIS ROUND, FOR ANY KIND INCLUDING CASH**, and a posted brick **says so on its own page**. *Escrow is the money round. **The `/money` surfaces and their wording belong to that round and are not touched here***
- **no figure sums money across kinds — ON THE SURFACES THIS ROUND TOUCHES: the Market and the brick page.** ⚑ *`src/lib/fmt.ts:17 totalGbp` is the accumulator that reaches them — 41 files, 35 imports, 77 call lines — and `market/page.tsx:255`'s "Paid in" filter and `money.ts:15 byAsset` already pass and are not to be rebuilt*

> ⛔ **AND `/money`'s OWN TOP LINE IS DELIBERATELY OUT OF SCOPE, WHICH IS WHY `L6` PINS IT.** *`money.ts:20`'s `positionOf` and `:167`'s `linesFor` each sum across kinds by construction, and **`grep -rn "positionOf(\|linesFor(" src/ | grep -v money.ts` returns four lines, all under `src/app/money/`.*** ⚑ **The record deliberately makes this bite — `seed.ts:474` emits mixed-kind considerations on one brick and `:1326` selects the protagonist's bricks on `consideration.length >= 2`.** **Splitting those figures is the money round's, and changing them here would turn `L6`'s unchanged-figures check red on a CORRECT build.**

> ⛔ **ONE TRAP, NAMED NOT SOLVED: "HELD" ALREADY MEANS TWO DIFFERENT THINGS.** `types.ts:18` has a
> `BrickState` `"held"` = *claimed, delivery clock running*; `money.ts:13` has an escrow FIGURE called
> `held`. ⚑ **And a member-posted job reaches that state** — `takeJob.ts:27` writes `state = 'held'`,
> `jobs.ts:102` pushes member-posted rows into `BRICKS`, and `money.ts:36` bumps the escrow figure off
> the state. **So a third meaning on the same table is one typo from a silent wrong figure, and any
> "nothing is held" wording must not collide with `/money/[view]`'s existing "Held in escrow — out of
> everybody's reach".** *Name whatever you introduce so the three cannot be confused.*

- [x] **L2 · A SOCIETY IS A ROW, AND A MEMBER CAN JOIN ONE**

> ✅ **CLOSED — `npm run room:join` is 9 assertions, driven to fail, and it is link 46 of `npm run
> walk`.** *`0021_societies.sql` (14 columns and a roster table), `lib/db/societies.ts`, `lib/bar.ts`,
> `joinSociety`, `openARoom`, `components/OpenARoom.tsx`, `/api/join-room`.*
>
> ⛔ **THE ROW'S NAMED TRAP, ANSWERED: THE MIGRATION ADDS THE COLUMNS AND THE **SEEDER** FILLS THEM.**
> *A migration runs once; `npm run db:seed` is re-runnable, and `L4`'s later re-derivation of the bars
> reaches the nine the same way — change the fixture, re-run it.* **It does not touch a room a member
> made: `owner_id` is the discriminator, and a seeder that overwrote one would be the fixture eating
> the record.**
> ⛑ **AND IT COST AN HOUR TO LEARN WHY, WHICH IS WORTH MORE THAN THE ROW:** *the seeder wrote the nine
> correctly and `/society/assurance` went on saying **"By application"** — its column's DEFAULT —
> because a running server's `hydrateSocieties` had already cached for a version nothing bumped.*
> **A seeder writing behind the server's back cannot call `refreshSocieties()`.** *Stop the server,
> seed, restart; the seeder's header says so now, and it prints what it wrote rather than how many
> times it tried.*
>
> ⛔ **A CAP OF NONE IS `null`, AND IT IS HIS RULING** — *"some societies should not have a cap on
> members."* **`0` reads as "nobody may join" and a sentinel is a number pretending to be a word; the
> `where` simply has no comparison to make.** ⚑ *`Society.cap` is a `number` in the type, so the
> boundary turns `null` into `Infinity` — which every `<` this product already writes compares
> correctly, while the database holds the honest absence.*
>
> ⛔ **`hideMembers` IS A LIVE READ GUARD AND ITS DEFAULT IS THIS ROW'S DECISION: `false`.** *A room
> that hides its roster is a stronger claim than one that does not, and the stronger claim is the one
> somebody should have to make on purpose.* **Opening a room does not quietly make a secret one.**
>
> ⛑ **AND THE GATE WAS TESTING THE SURFACE AND CALLING IT THE SERVER.** *Removing the bar check from
> `joinSociety` changed **nothing** the drive could see — because the page hides the control when the
> bar is not met.* **`/api/join-room` exists so the claim "checks the bar server-side" is testable at
> all**, which is `27 K5`'s `/api/invite` for the same reason. *With it, the injury fires.*
>
> ⚑ *`house` is true on five of nine, so `"A Pantara room"` became **"Pantara curated"** — his word —
> and the drive asserts a room a member opened does NOT claim it. `npm run me` still reads 0.*

**THE END:** *a member joins a society and is on the roster when they come back tomorrow — and a
society Pantara curated says so in its own words.*

⛔ **THE SOCIETY IS TWO COLUMNS AND A FICTION.** `db/migrations/0001_identity.sql:47` — `id`, `label`.
Route, bar, cap, hidden members, content wall, directory: **every one is a property of a fixture
object, so no act could check a bar even if a join act existed.** And the join control at
`src/app/society/[id]/page.tsx:219` is the shape this build has a name for — an `ActBtn` with
`records=` and **no `act`**: it declares what it would record and records nothing.

**TRUE WHEN THIS CLOSES:**
- the society's **whole shape is stored** — route, bar, content wall, directory, cap, `house`, and ⛔ **`hideMembers`, which is a LIVE READ GUARD** (`society/[id]/page.tsx:55` `canSeeMembers`, also `:114`, `societies/page.tsx:42`, `record/[handle]/page.tsx:93, 826`) **true on three of nine.** *A society a member CREATES must have a value for it, and the default is a decision this row makes and writes down*
- ⛔ **a cap of NONE is a real value**, because he ruled *"some socities should not have a cap on members, there can be unlimited members in each society"* — and a `cap` that is a plain number cannot express it
- joining is an act that **writes a roster row and checks the bar server-side**, refusing in the member's own language
- a member can **create** a society and is its first member
- ⛔ **THE CURATED FLAG EXISTS — DO NOT ADD A SECOND.** `types.ts:384 house: boolean`, ⚑ **`true` on FIVE of nine** (`seed.ts:252, 259, 265, 272, 279`) **and false on four, so migrating all nine labels four rooms curated that are not.** `society/[id]/page.tsx:117` already renders *"A Pantara room"* — **relabel it to his words, *Pantara curated***
- ⛔ **the society page reads the VIEWER, not the protagonist** — `ME` (`= "ines"`) imported at `society/[id]/page.tsx:14` and read four times at `:45, 57, 71, 72`. ⚑ *`npm run me` reports 46 files at ceiling 46 and **it only goes down**; the ceiling is a constant at `scripts/me.mjs:45` and comes down in the same act*
- **driven: two brand-new members, one clears a bar and one does not.** ⛔ **The drive CREATES its own society with its own bar** — the four seeded `route: "bar"` societies (`route` at `seed.ts:250, 257, 270, 277`, their `bar` blocks at `:251, 258, 271, 278`) need `minDelivered` 6 / 3 / **0** / 12 and `minStanding` 62 / 55 / **0** / 70, and even the 0/0 one gates on domain `CP` plus capital band `1m-10m|over-10m`. **None is clearable by anyone this round can make**

> ⛔ **A TRAP, NAMED NOT SOLVED: ONCE THE SHAPE IS STORED, EDITING A FIXTURE CONSTANT NO LONGER CHANGES
> A STORED ROW.** *Migrations run once, in order (`db/pg.ts:103`), and this build has already paid for
> that lesson once — a column appended to a migration that had already run.* **How the nine existing
> societies get their stored values, and how `L4`'s later re-derivation of the bars reaches them, is
> yours to decide and to write down in the round ledger.**

- [x] **L3 · WORK MOVES YOUR STANDING**

> ✅ **CLOSED — `npm run standing` is 6 assertions, driven to fail, and it is link 47 of `npm run
> walk`.** *`0022_standing.sql`, `lib/db/standing.ts`, and three acts that had never touched a score.*
>
> ⛔ **VERIFICATION IS WHAT COUNTS, AND THE DRIVE ASSERTS THE NEGATIVE FIRST.** *`types.ts:19` defines
> `delivered` as "holder says done, awaiting verification" — an event on that is a member moving their
> own score by asserting they finished.* **So the holder takes it, declares it done, and NOTHING moves;
> the issuer ticks, and it does.**
>
> ⛔ **THE RECORD'S OWN RULE IS THE ONE MATCHED — `seed.ts:1406` — so `disputeJob` and `returnJob` write
> failures.** ⚑ **AND A FAILURE'S WEIGHT IS 1, NOT 1/k, WHICH IS A DECISION:** *the 1/k discount exists
> so eleven deliveries to one counterparty are not eleven independent pieces of evidence that you
> deliver. A failure is not evidence that accumulates — and discounting the second would mean failing
> the same buyer twice costs less than failing two buyers once.*
> ⛑ *Expiry moves nothing and the issuer side moves nothing — both are the row's own decisions and
> both are unchanged.*
>
> ⛔ **THE KEY IS `(handle_id, job, kind)`, NOT `(handle_id, job)`, AND THE ROW EXPLAINS WHY:**
> *`returnJob` reopens a job and `takeJob` lets any non-issuer retake it — **so the same member can
> fail a job and later complete it**.* **One failure and one completion on one job is a real history;
> two completions is the double count the rule forbids.**
>
> ⛑ **THE TRAP THE BRIEF NAMED COST NOTHING BECAUSE IT WAS NAMED.** *`standing.ts` cached per handle
> and nothing cleared it — worse than a stale read, because `standingOf` is called during render, so a
> figure read once was frozen for the life of the process.* **`forgetStanding()` exists and the overlay
> calls it in the same breath as the top-up.**
>
> ⛔ **AND TWO PRODUCT FAULTS THE DRIVE FOUND THAT THE ROW DID NOT ASK ABOUT.** *`components/Arrived.tsx`
> said **"Nobody has ticked anything of yours"** unconditionally — so a member who had just had real
> work verified read that their record held nothing.* **And when it was fixed, the 1440 render said
> "1 delivery accepted by 0 counterparties"** — `acceptedBy` counted `APPROVALS`, the generated array,
> and a real tick writes the `ticks` table. *A figure and the figure beside it are one read or they are
> two facts, which is `L1`'s lesson one surface over.*

**THE END:** *a real member delivers a real brick, it is verified, and a real number changes — in a row
that names which brick moved it.*

⛔ **NO ACT WRITES STANDING. NOT ONE.** `grep -rn "standing" src/server/acts/` exits 1 with zero output.
The model is good — an append-only log, a Beta posterior with `PRIOR_A = 2, PRIOR_B = 2`, the k-th
delivery to the same counterparty worth 1/k — **and it is aimed at an array the fixture fills**
(`standing.ts:1` imports `STANDING_LOG`; `seed.ts:1395` declares it empty, `:1407` fills it).

**TRUE WHEN THIS CLOSES:**
- the standing event log is a **table**, append-only **in the database, not by convention**
- ⛔ **EVERY WAY A JOB'S LIFE ENDS EITHER MOVES THE HOLDER'S STANDING OR IS WRITTEN DOWN AS DELIBERATELY NOT MOVING IT — none is left unmentioned.** ⚑ **THE RECORD ALREADY DEFINES THE RULE AND IT IS THE ONE TO MATCH: `seed.ts:1406` — `const isFailure = b.state === "disputed" || b.state === "returned";`** *So `disputeJob` and `returnJob` are failures, verification is a completion, and if any real act is to differ from the fixture's own rule, the divergence is argued in the ledger rather than left to happen*
- ⛔ **THE HOLDER'S OWN SAY-SO IS NOT EVIDENCE.** `types.ts:19` defines `delivered` as *"holder says done, awaiting verification"*. **An event on that is a member moving their own score by asserting they finished** — which contradicts this row's anti-gaming argument and `L4`'s *"no component may be an opinion"*. **Verification is what counts** (`tickJob.ts:68` writes `state = 'verified'`)
- ⛔ **NO MEMBER ACCUMULATES MORE THAN ONE COMPLETION FOR THE SAME JOB.** ⚑ *And the path that makes this real, so the rule is not written against an imaginary scenario: `returnJob.ts:27` sets `state='open', holder=null`, and `takeJob.ts:28` lets any non-issuer retake an open job — **so the same member can fail a job and later complete it.** Whatever enforces the rule must permit that and still refuse a double count*
- ⛔ **EXPIRY MOVES NOTHING, AND IT IS A DECISION:** `types.ts:23` defines `expired` as *"deadline passed unclaimed"* — **no holder, so nobody's standing can move** — there is no scheduler in `src/server`, `src/lib/db` or `package.json`, and `seed.ts:1399` already filters it out
- ⛔ **THE ISSUER SIDE MOVES NOTHING THIS ROUND, AND IT IS A DECISION:** `StandingEvent` carries **one `handle`** (`types.ts:404`) and `standing.ts:94` filters on it. *Scoring a buyer needs a payment record and nothing writes one — see `L4`'s dark-component box*
- ⛔ **the fixture's events are MARKED, never deleted** — the simulated world stays until the last moment, and **no consequence is ever written between a real member and an invented one**
- **driven: a brand-new member's figure before and after one real delivery THAT IS THEN VERIFIED**

> ⛔ **THE TRAP THAT WILL COST YOU AN HOUR IF NOBODY SAYS IT: `standing.ts:88` CACHES PER HANDLE AND
> NOTHING EVER CLEARS IT.** *`:91` returns the hit, `:135` sets it, and `grep -n "cache"
> src/lib/standing.ts` returns only those three lines — while every other overlay in this build has an
> explicit refresh (`db/jobs.ts:113 refreshJobs`, called by every act).* ⚑ **A drive that reads the
> figure BEFORE the delivery poisons the process and the second read returns the first value — a false
> red with nothing wrong underneath.**

- [x] **L4 · THE TRUST SCORE, DESIGNED FROM SCRATCH, AND PUBLIC**

**THE END:** *a stranger can look at any member's trust score, understand in one sentence what it is
made of, and open it into the rows that made it.*

⛔ **HIS BRIEF, VERBATIM, BECAUSE IT IS THE SPECIFICATION:** *"The trust score is available to everyone
and you need to think very carefully for how to design it from scratch, think about how is it other
subjective scores have failed like in uber and the like and how linked in failed. Think about the
advantage the entire ecosystem of Pantara has and design it."*

⚑ **HE NAMED THE STUDY TARGETS HIMSELF, AND THE STUDY COMES FIRST.** What Uber's rating actually is and
why nearly everyone sits above 4.6 · what LinkedIn's endorsements became and why nobody reads them ·
and the one thing neither had — ⛔ **Pantara sees the WHOLE transaction: what was asked, what was
agreed, what was delivered, whether it was paid, who else was in the room, and what happened next.**
*A rating is an opinion about a stranger. This is a record of a completed deal.*

**THE SHAPE HE RULED:** ⚑ **`0` at the door · rising toward `50` on identity checks and a filled
profile · and above that it moves on COMPLETING bricks and on PAYING for them.**

> # ⛔ **TWO THINGS THAT SHAPE LEAVES OPEN, RULED HERE, BECAUSE A COLD READ SHOWED BOTH MAKE THE ROUND UNBUILDABLE.**
> **ONE — WHAT THE DOOR ALONE IS WORTH, AND WHETHER A COMPLETION COUNTS BELOW 50.** *A member who came
> through round 25's front door has email, a password and a verified address and **no identity check** —
> his own words are "if their trust score is 0 and they have not done any kyc that is normal".*
> ⛔ **A COMPLETION MOVES THE FIGURE FROM WHEREVER IT STANDS. The 50 is a CEILING on what identity and
> profile alone can reach, never a FLOOR that work has to clear first** — otherwise a real member's
> first delivered brick moves nothing, which is the exact sentence of his this round exists to make
> true. **What the door alone is worth is stated on screen in the member's own language.**
>
> **TWO — THE DARK HALF RESERVES NO HEADROOM.** *Nothing in this product records that anyone paid
> anybody: `grep -rn "settled" src/server/acts/` finds one comment, there is no settlements or payments
> table in `db/migrations/`, and `SETTLEMENTS` is a fixture array at `seed.ts:1334`.* ⛔ **So the paying
> component is NAMED, reads *not yet measured*, and the scale does not change when the money round
> fills it — no score falls the day it arrives.** ⚑ **It is the one component excepted from "opens into
> its rows", because it has none, and the screen says that rather than showing a zero.**

> # ⛔ **TWO SCALES EXIST AND THE RELATIONSHIP IS RULED, NOT LEFT OPEN.**
> **`standing.ts:125` returns `delivered + failed === 0 ? 0 : Math.round(mean * 100)` on a Beta(2,2)
> prior — ONE delivery reads `60`.** **THE RULING: ONE PUBLIC NUMBER.** `standingOf()` **survives as the
> delivery-reliability component** — its 1/k repeat-counterparty discipline is the best thing in the
> model and killing it loses the anti-gaming argument. **`Society.bar.minStanding` reads the trust
> score, and the seeded bars are re-derived onto the new scale in the same act** — a bar of `62` must
> not silently mean two things before and after. ⚑ *Which artefact carries that re-derivation is yours;
> see `L2`'s migration trap.*
>
> ⛔ **AND THERE IS A SECOND POPULATION ON THE SAME SCALE — NAMED HERE BECAUSE THE FIRST ONE WAS.**
> `src/lib/seed.ts:77` seeds `minStanding: pick(rr, [0, 0, 0, 40, 55, 65, 72])` on **every member's**
> `personal.bars`, compared against `standingOf(...).score` at `src/app/life/[handle]/page.tsx:194` and
> rendered at `src/components/Attachments.tsx:170`. **It moves with the society bars or says which
> number it shows.**
>
> ⛔ **AND THE CALLER POPULATION IS DERIVED, NOT LISTED — the first draft named four and understated it
> threefold:**
> ```
> grep -rn "standingOf([^)]*)[?]*\.score" src --include='*.ts' --include='*.tsx'   # 11 sites, 8 files
> grep -rln "\.score" src --include='*.ts' --include='*.tsx'                        # 22 files
> ```
> **Every site either moves in the same act or says on screen which number it shows.** ⚑ *Readers the
> first draft missed: `lib/viewbar.ts:49` · `lib/network.ts:226,270` · `lib/offers.ts:155,234` ·
> `lib/social.ts:61,135` · `lib/demand.ts:70` · `lib/appeal.ts:176` · `app/race/page.tsx:451` ·
> `app/record/[handle]/[list]/page.tsx:79,97`.*

> ⛔ **THE ROUTE NAME IS TAKEN. `/trust` IS NOT TOUCHED.** `src/app/trust/page.tsx` is **519 lines** —
> reports, disputes, blocked pairs, rate limits, sanctions, appeals — with its own `SCREENS.md:214` row.
> ⚑ **The trust score is a COMPONENT on `/record/[handle]`.** *`grep -rni "trust score" src/` exits 1,
> so nothing is replaced — and this row creates no new surface.*

**ALSO TRUE WHEN THIS CLOSES:** the score is computed from stored rows and nothing else · **every
component except the dark one is nameable and opens into the rows behind it** · it is visible on any
member's record to any viewer · a fresh member reads `0` with a sentence saying what would move it · ⛔
**the design names, in writing, the three ways it could be gamed and what stops each** · ⛔ **no
component may be an opinion typed by another member** — the whole departure from Uber and LinkedIn, and
a constraint rather than a preference · **driven by `L6`'s script.**
> ⚑ **THE COLD READ IS THE DESK'S GATE AFTER THE ROUND REPORTS, NOT A LINE THE BUILDER ARRANGES.** *A
> reader who has never seen this file is commissioned by the desk; it does not block this close.*

> ⚑ **IT SITS ON `L3`.** *A score over an event log nobody writes is a fixture with a formula on top.*

- [ ] **L5 · THE BELL**

**THE END:** *a small bell beside the prompt button; press it and see what actually happened to you;
press one of those and arrive where it happened.*

⛔ **HIS WORDS, VERBATIM:** *"Next to the prompt button in the top right iw ant there to be a bell,
whith its own aniamtion jsut like with the rest of the plaform, which is the notifications bell tells
you all things, someone liked your wire post or you got a message in inbox or recommedations like join
a society, etc and all othe rnotification possbilities, just a small bell and a dro pdown menu for the
notificaitons so you can see what they are and then click on them and it takes you to the respective
lcoation."*

⚑ **THE ADDRESS IS EXACT AND NOTHING IS DISPLACED.** The prompt button is `PaletteHandle`, rendered at
`src/components/Shell.tsx:74`. **The bell sits NEXT TO it — his own correction when the desk asked
whether anything should move.** The round-18 palette handle is untouched.

⛔ **THE LAW THAT SHAPES IT, IN FULL, BECAUSE IT IS THE PRODUCT'S WHOLE MOAT:** *the moment a
notification exists to bring someone back rather than because something happened, the record it is
attached to becomes suspect.* **Every notice names the row with an id that caused it · what it changed
for THIS member · and then stops.** ⚑ **One question: *if nobody opened the product for a week, would
this still have happened, at this moment, in this order?* A notice that cannot name its causing row is
REFUSED.**

**THE FOUR SOURCES, AND THE THIRD ONE'S CAUSE IS RULED BECAUSE IT NEARLY BROKE THE LAW ABOVE:**

| notice | its causing row |
|---|---|
| **someone liked your post** | the `post_likes` row (`db/migrations/0005_likes.sql:13`, unique per pair) |
| **a message in a room you are in** | the `messages` row (`db/migrations/0010_rooms.sql`) |
| ⛔ **you now clear a society's bar** | ⚑ **the STANDING EVENT that took you over it — the society is the DESTINATION, not the cause.** *"You clear a bar" is a comparison, not a row, and `L2` writes a roster row only when you JOIN — which is precisely what you have not done yet.* **So: no standing event, no notice.** *A member who always cleared the bar is never told, and that is the law working rather than a gap* |
| **your standing moved** | the standing event itself (`L3`) |

**ALSO TRUE WHEN THIS CLOSES:** the bell renders beside the prompt button **on every route that mounts
`Shell` — 36 of 38** ⚑ *`/welcome` is the signed-out door and `src/app/record/page.tsx` is a redirect;
both correct exclusions* · the count is readable without hovering · **it animates on one of
`motion.theme.ts`'s seven named transitions and stays legible with `prefers-reduced-motion`** · the
dropdown lists notices newest first, each naming what happened and to what · **clicking one navigates to
the thing itself, not to a list of things** · read state is stored, so a notice read on one device is
read on the other · ⛔ **an empty bell says something honest and is not hidden** · **and if the dropdown
needs a surface row, it gets one.**

- [ ] **L6 · THE DRIVE — NOTHING ON THIS SCREEN WAS MANUFACTURED**

**THE END:** *the whole round is proved by two real members using the product, and the proof is a script
anyone can re-run.*

⛔ **THIS BUILD'S OWN RULE, AND IT HAS CAUGHT FOUR FALSE GREENS: a reader that draws a verdict without
checking the key exists reports an absence as a pass.** *Every check below is driven to FAIL once,
deliberately, before its pass is believed.*

**TRUE WHEN THIS CLOSES, wired into `npm run walk`** *(it exists, and already runs `me.mjs`)*:
- two brand-new members join through the real front door
- one posts a brick **in a non-cash kind** and it appears in the Market under that kind ⚑ *possible only because `L1` offers all eight regardless of the declaration*
- ⛔ **the `/money` figures read exactly what they read before the round — AND THE CHECK IS CAPABLE OF FAILING.** ⚑ *`money/[view]/page.tsx:71` reads the viewer, and `positionOf` sums only bricks where the viewer is holder or issuer — **so a brand-new member reads 0 before and 0 after whatever happens, and a check that cannot fail is the exact false-green class named above.*** **Record the figures as an EXISTING member with holdings, before the round opens, and compare against those**
- one **creates a society with its own bar**, the other joins it and is on the roster after a reload
- one delivers a brick, **it is then VERIFIED**, and ⛔ **the DELIVERER's standing figure moves — from whatever it stood at, including below 50.** ⚑ *The issuer's does not, and that is `L3`'s stated decision, not a gap*
- the other's bell shows each notice **naming its causing row**, and ⚑ **the society notice appears only if a standing event caused it** — per `L5`'s table
- ⛔ **`npm run me` passes at a LOWER ceiling than 46** — *it is a constant at `scripts/me.mjs:45` and passes at `<=`, so it must come down in the same act or the ratchet has not moved*
- ⛔ **one deliberate fault is introduced — a notice with no causing row — and the check NAMES it rather than passing**

> ⛔ **AND THE SECTION THAT MAKES THIS ROUND HONEST: run every notice type against the question above and
> write the answer down.** *If any of them would not have happened with nobody looking, it is engagement
> machinery and it does not ship.*

---

## § AUDIT

*Late findings land here as `- [ ] ` lines. An open audit line blocks the close.*

---

## WHAT THIS BRIEF DELIBERATELY DOES NOT HOLD

**Named so their absence is a decision rather than an oversight, and each has its own round behind
this one:**

- ⛔ **THE STUDIO** — his *"why cant we have both views and more"*, the blended team trust score, and bricks **blocks and batches** · his ruling that **how a block is posted is the member's choice** (all at once and front the money, or one at a time in order) · and **time frames on bricks, managed in the Studio**. *Three of his rulings, one coherent round, and it needs `L1` and `L4` landed first.*
- ⛔ **THE ONBOARDING HE ASKED FOR** — live, animated, conversational, connecting socials, asking once from whoever is cheapest. *It is the door, not the desk, and it sits behind the credential work.*
- ⛔ **THE MONEY ARITHMETIC** — the rate that provably clears the card cost at every job size, the equity fee, the rails he has to organise. *The desk owes him a list of what to organise before any of it can be built.*
- ⛔ **A RECOMMENDATION SURFACE ON `/societies`** — see the head of this brief. *The bell carries it this round.*
