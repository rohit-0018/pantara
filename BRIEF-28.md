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

- [ ] **L1 · A POSTED BRICK CARRIES WHAT IT PAYS IN**

**THE END:** *a member posts a brick that offers equity, and the record knows it is not cash.*

⛔ **THE SELECTOR MATCHES NOTHING, AND THE THING THAT LOOKS LIKE A DECLARATION IS NOT ONE.** There are
eight asset kinds (`src/lib/types.ts:32`). A member appears to declare which they accept — **and that
declaration is `localStorage`**: `src/lib/accept.ts:25` `ACCEPT_KEY = "pantara.accept.v1"`, **one
browser-global key, not keyed by member**, so two members on one device share one. Its own comment says
it: *"a preference, not a record."* ⚑ **`grep -rn "readAcceptance\|defaultAcceptance" src/server/acts/`
returns ZERO — no server act can read it, and `postBrick` is a server act.**

⛔ **AND THE DEFAULT IS WORSE THAN ABSENT FOR EXACTLY THE MEMBER THIS ROUND IS ABOUT.**
`src/lib/accept.ts:44` derives accepted kinds from `BRICKS.filter(b => b.holder === handle)` —
**fixture** bricks — falling back to `["cash"]`. **A brand-new member through the real front door holds
zero fixture bricks, so their only accepted kind is cash.**

**DONE WHEN:**
- the kind is a **column on `jobs`**, written at post time, and `src/lib/db/jobs.ts:92`'s literal is replaced by the stored value ⚑ *only on the member-posted path — rows matching `BRICK_BY_CODE` `continue` at `:78` with their fixture consideration intact, and that path is not touched*
- ⛔ **the acceptance becomes a record keyed to the member.** *A table whose primary key is the member and whose columns are the `Acceptance` interface's own fields (`types.ts`), written by a new act, read by `postBrick`. `Accept.tsx` is a client component and `accept.ts:65` writes `window.localStorage` then dispatches a window event — **that write becomes a call to the act**, and any value already in `localStorage` is migrated on first read and then cleared*
- ⛔ **the post form offers ALL EIGHT KINDS**, with the member's declared kinds pre-selected. *The declaration is a DEFAULT, not a gate — which is what `accept.ts` already says it is, and it is the only way a brand-new member can post anything but cash*

> # ⛔ **THE LOCK FIELD, DEFINED HERE, WITH ITS TWO COLLISIONS NAMED BECAUSE THEY WOULD OTHERWISE BE ONE TYPO FROM A SILENT WRONG FIGURE.**
> **A `lock_state` column on `jobs`, with values `promise | escrowed`.** ⚑ **The value is `escrowed`, NOT
> `held`, and that is deliberate:** `types.ts:18` already has a `BrickState` called `"held"` meaning
> *claimed, delivery clock running*, and `money.ts:13` already has an escrow FIGURE called `held`.
> **A third `held` on the same table would make `where state='held'` and `where lock_state='held'` both
> valid and opposite.**
>
> ⛔ **AND IT FEEDS NO EXISTING FIGURE. `/money/held` MUST READ EXACTLY AS IT DOES TODAY.**
> *`src/lib/money.ts:36–42` computes `Position.held` from **`BrickState`** — `b.state === "held"` or
> `"disputed"` — and **not from any lock.*** **`lock_state` is a new column on member-posted rows, it
> does not enter `money.ts`, and the fixture-matched path is untouched.** ⚑ *The first draft of this
> row said every job is `promise` and `promise` is refused entry to any held figure — which, read
> literally, zeroes `/money/[view]`, `/money`, `/brick/[code]`'s "in escrow now" and `Studio.tsx`'s link
> across the whole fixture. **That contradiction is why this box exists.***
>
> **Every MEMBER-POSTED job in this round is `promise`, cash included, because escrow is a later round
> and nothing is locked for any kind yet — and a `promise` job SAYS ON SCREEN that nothing is held.**

- the money figures split by kind and never sum across them — ⛔ **the target is `src/lib/fmt.ts:17 totalGbp`, which does `parts.reduce((s, p) => s + p.gbp, 0)` across kinds.** ⚑ **Scope, counted: 41 files, 35 import lines, 76 call sites.** **The Market's "Paid in" filter (`src/app/market/page.tsx:255`) and `src/lib/money.ts:15 byAsset` ALREADY PASS — do not rebuild them**
- **driven: post one cash brick and one equity brick as a real member; read both back from the served page with their kinds and their `promise` state**

> ⚑ **THIS ROW BUILDS NO ESCROW AND MOVES NO MONEY.** *It builds the one thing every later money row
> needs and none of them can add for itself: a record that can tell a pound from a share.*

- [ ] **L2 · A SOCIETY IS A ROW, AND A MEMBER CAN JOIN ONE**

**THE END:** *a member joins a society and is on the roster when they come back tomorrow — and a
society Pantara curated says so in its own words.*

⛔ **THE SOCIETY IS TWO COLUMNS AND A FICTION.** Route, bar, cap, hidden members, content wall,
directory — **every one is a property of a fixture object, so no act could check a bar even if a join
act existed.** And the join control is the shape this build has a name for: it declares what it would
record, and records nothing.

⛔ **THE CURATED FLAG ALREADY EXISTS UNDER ANOTHER NAME — DO NOT ADD A SECOND ONE.** `src/lib/types.ts:384`
`house: boolean`. ⚑ **It is `true` on FIVE of the nine societies** — `src/lib/seed.ts:252, 259, 265, 272,
279` — **and false on the other four, so migrating all nine would label four rooms as curated that are
not.** `src/app/society/[id]/page.tsx:117` already renders *"A Pantara room"*, and `grep -rni "curated"
src/` returns one unrelated comment. **Carry `house` into the table and relabel it to his words:
*Pantara curated*.**

**DONE WHEN:**
- a society's shape is **stored** — route, bar, content wall, directory, cap, `house`
- ⛔ **a cap of NONE is a real value**, because he ruled *"some socities should not have a cap on members, there can be unlimited members in each society"*, and a `cap` that is a plain number cannot express it
- joining is an act that writes a roster row and **checks the bar server-side**, refusing in the member's own language. ⚑ *`bar.minStanding` reads whatever `standingOf()` returns today; **`L4` then rewires it to the trust score and re-derives the seeded bars, so this row's own thresholds are re-tuned in `L4` and not before***
- a member can **create** a society and is its first member
- ⛔ **the society page reads the VIEWER, not the protagonist.** *Five reads of `ME` at `src/app/society/[id]/page.tsx:14, 45, 57, 71, 72` — `ME = "ines"`. `npm run me` reports 46 files at a ceiling of 46 and **it only goes down**, so this round moves it*
- **driven: two brand-new members, one clears a bar and one does not.** ⛔ **The drive CREATES its own society with its own bar.** *The four seeded `route: "bar"` societies are at `src/lib/seed.ts:251, 258, 271, 278` with `minDelivered` 6 / 3 / **0** / 12 and `minStanding` 62 / 55 / **0** / 70 — and even the 0/0 one at `:271` gates on domain `CP` plus capital band `1m-10m|over-10m`, which a brand-new member cannot have. **None of them is clearable by anyone this round can make.***

> ⛔ **THE ROSTER IS THE READ GUARD TOO.** *Round 26 is closing a leak where society rooms bypass the
> membership check on the read path. A roster nobody writes is why that guard had nothing to check.*

- [ ] **L3 · WORK MOVES YOUR STANDING**

**THE END:** *a real member delivers a real brick, it is verified, and a real number changes — in a row
that names which brick moved it.*

⛔ **NO ACT WRITES STANDING. NOT ONE.** The model is good — an append-only event log, a Beta posterior
with `PRIOR_A = 2, PRIOR_B = 2`, the k-th delivery to the same counterparty worth 1/k, and its own
comment saying *"completions and failures are the only inputs."* **That discipline is exactly right and
it is aimed at an array the fixture fills.**

> # ⛔ **THE TRIGGERS ARE NAMED ONE BY ONE, BECAUSE `StandingEvent.kind` IS ONLY `completion | failure` AND "DELIVERED" IS THE HOLDER'S OWN OPINION.**
> `src/lib/types.ts:19` defines `delivered` as **"holder says done, awaiting verification"**. ⚑ **An
> event on that would be a member moving their own score by asserting they finished — which contradicts
> this row's whole anti-gaming argument and `L4`'s *"no component may be an opinion".***
>
> | trigger | appends | to whom |
> |---|---|---|
> | **`deliverJob`** | ⛔ **NOTHING.** *The holder's own say-so is not evidence* | — |
> | **`tickJob` writing `state='verified'`** (`src/server/acts/tickJob.ts:68`) | **one `completion`** | the **holder** |
> | **`returnJob`** | **one `failure`** | the **holder** |
> | **`expired`** | ⛔ **NOTHING, and here is why:** `types.ts:23` defines it as *"deadline passed unclaimed"* — **no holder, so nobody's standing can move** — there is no scheduler anywhere in `src/server`, `src/lib/db` or `package.json`, and `seed.ts:1399` already filters it out | — |
> | ⛔ **the ISSUER side** | ⛔ **NOTHING THIS ROUND, and it is a decision.** `StandingEvent` carries **one `handle`** (`types.ts:404`) and `standing.ts:94` filters on it. *Scoring a buyer needs a payment record, and no act writes one — see `L4`'s dark-component box* | — |
>
> ⛔ **ONE EVENT PER JOB PER MEMBER, ENFORCED BY A UNIQUE INDEX, NOT BY CONVENTION.** *`deliverJob` then
> `tickJob` on the same brick must not be able to append twice.*

**DONE WHEN:**
- the standing event log is a **table**, append-only **in the database, not by convention**
- **each trigger above appends exactly what the table says, naming the job that caused it**, with `weight` carrying the existing 1/k repeat-counterparty rule
- the posterior is computed from the **stored** log
- ⛔ **the fixture's events are MARKED, never deleted** — per his beta ruling the simulated world stays until the last moment. An event carries whether it came from the record or the fixture, and **no consequence is ever written between a real member and an invented one**
- **driven: a brand-new member's figure before and after one real delivery THAT IS THEN VERIFIED, read off the served page both times**

> ⚑ **ONE THING HERE IS ALREADY TRUE AND IS NOT WORK:** `src/lib/standing.ts:125` already returns `0`
> for a member with no events. *It is listed so nobody rebuilds it.*

- [ ] **L4 · THE TRUST SCORE, DESIGNED FROM SCRATCH, AND PUBLIC**

**THE END:** *a stranger can look at any member's trust score, understand in one sentence what it is
made of, and open it into the rows that made it.*

⛔ **HIS BRIEF, VERBATIM, BECAUSE IT IS THE SPECIFICATION:** *"The trust score is available to everyone
and you need to think very carefully for how to design it from scratch, think about how is it other
subjective scores have failed like in uber and the like and how linked in failed. Think about the
advantage the entire ecosystem of Pantara has and design it."*

⚑ **HE NAMED THE STUDY TARGETS HIMSELF, AND THE STUDY IS THE PRECONDITION OF THE DESIGN.** **Before a
line is written:** what Uber's rating actually is and why nearly everyone sits above 4.6 · what
LinkedIn's endorsements became and why nobody reads them · and the one thing neither had — ⛔ **Pantara
sees the WHOLE transaction: what was asked, what was agreed, what was delivered, whether it was paid,
who else was in the room, and what happened next.** *A rating is an opinion about a stranger. This is a
record of a completed deal.*

**THE SHAPE HE RULED, and it is not open:** ⚑ **`0` at the door · rising toward `50` on identity checks
and a filled profile · and above that it moves on COMPLETING bricks and on PAYING for them.**

> # ⛔ **THE PAYING HALF IS DECLARED AND DARK THIS ROUND, AND SAYS SO ON SCREEN.**
> **Driven:** `grep -rn "settled" src/server/acts/` finds **one comment** and no write · there is **no
> settlements or payments table** in `db/migrations/` · `SETTLEMENTS` is a fixture array at
> `src/lib/seed.ts:1334`. ⚑ **Nothing in this product records that anyone paid anybody**, and `L1`
> states in its own words that it builds no escrow and moves no money.
>
> **SO: the paying component EXISTS in the design, is named on screen, and reads as *not yet measured*
> — never as zero, and never silently absent.** ⛔ **Its enabling row is the money round (`R26` on the
> queue), and that row is what turns it on.** *Shipping half the ruled shape while pretending it is
> whole is the failure this build calls shipped dead; shipping it named and dark is honest.*

> # ⛔ **TWO SCALES EXIST AND THIS BRIEF RULES THE RELATIONSHIP, BECAUSE LEAVING IT OPEN WOULD SHIP TWO NUMBERS THAT DISAGREE BY FIFTY POINTS.**
> **`src/lib/standing.ts:125` returns `delivered + failed === 0 ? 0 : Math.round(mean * 100)` on a
> Beta(2,2) prior — so ONE delivery reads `60`, while under his shape a member with checks and a profile
> and no deliveries reads `50`.**
>
> **THE RULING: ONE PUBLIC NUMBER.** `standingOf()` **survives as the delivery-reliability component
> that drives the part ABOVE 50** — its 1/k repeat-counterparty discipline is the best thing in the
> model and killing it would lose the anti-gaming argument. **`Society.bar.minStanding` reads the trust
> score, and the four seeded bars (`src/lib/seed.ts:251, 258, 271, 278`) are re-derived onto the new
> scale IN THE SAME ACT** — a bar of `62` must not silently mean two different things before and after.
>
> ⛔ **AND THE CALLER POPULATION IS DERIVED, NOT LISTED, BECAUSE THE FIRST DRAFT NAMED FOUR AND
> UNDERSTATED IT THREEFOLD:**
> ```
> grep -rn "standingOf([^)]*)[?]*\.score" src --include='*.ts' --include='*.tsx'   # 11 sites, 8 files
> grep -rln "\.score" src --include='*.ts' --include='*.tsx'                        # 22 files
> ```
> **Run both. Every site either moves in the same act or says on screen which number it shows.**
> ⚑ *Readers the first draft missed entirely: `lib/viewbar.ts:49` · `lib/network.ts:226,270` ·
> `lib/offers.ts:155,234` · `lib/social.ts:61,135` · `lib/demand.ts:70` · `lib/appeal.ts:176` ·
> `app/race/page.tsx:451` · `app/record/[handle]/[list]/page.tsx:79,97`.*

> ⛔ **AND THE ROUTE NAME IS ALREADY TAKEN. `/trust` IS NOT TOUCHED.** `src/app/trust/page.tsx` is
> **519 lines** — reports, disputes, blocked pairs, rate limits, sanctions, appeals — with its own
> surface hue and a `SCREENS.md:214` row. ⚑ **The trust score is a COMPONENT on `/record/[handle]`.**
> *`grep -rni "trust score" src/` returns zero, so nothing is being replaced — but a new surface without
> a row is a finding, and this row does not create one.*

**DONE WHEN:** the score is computed from stored rows and nothing else · **every component is nameable
and every figure opens into the rows behind it** · **the dark paying component is named and says it is
not yet measured** · it is visible on any member's record to any viewer · a fresh member reads `0` with a
sentence saying what would move it · ⛔ **the design names, in writing, the three ways it could be gamed
and what stops each** · ⛔ **no component of it may be an opinion typed by another member** — this is the
whole departure from Uber and LinkedIn, and it is a constraint, not a preference · **driven by `L6`'s
script at two members' different stages, and additionally read cold by a person who has not seen this
file.**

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

⛔ **AND THE LAW THAT SHAPES IT, STATED IN FULL BECAUSE IT IS THE PRODUCT'S WHOLE MOAT:** *the moment a
notification exists to bring someone back rather than because something happened, the record it is
attached to becomes suspect.* **Every notice names three things: the row with an id that caused it ·
what it changed for THIS member · and then it stops.** ⚑ **The test is one question: *if nobody opened
the product for a week, would this still have happened, at this moment, in this order?* A notice that
cannot name its causing row is REFUSED.**

**THE SOURCES THAT EXIST TODAY AND NEED NO INVENTION:** a like on your post (`post_likes`, unique per
pair, `db/migrations/0005_likes.sql:13`) · a message in a room you are in (`messages`, `room_members`,
`db/migrations/0010_rooms.sql`) · ⚑ **plus the two this brief creates: a society you now clear the bar
for (`L2`), and your standing moving (`L3`).**

**DONE WHEN:** the bell renders beside the prompt button **on every route that mounts `Shell` — 36 of
38** ⚑ *`/welcome` is the signed-out door and `src/app/record/page.tsx` is a redirect; both are correct
exclusions* · the count is readable without hovering · **it animates on one of `motion.theme.ts`'s seven
named transitions, and is still legible with `prefers-reduced-motion`** · the dropdown lists notices
newest first, each naming what happened and to what · **clicking one navigates to the thing itself, not
to a list of things** · read state is stored, so a notice read on one device is read on the other · ⛔
**an empty bell says something honest and is not hidden** · **driven: two members, one acts, the other's
bell fills, and the click lands on the right row.**

- [ ] **L6 · THE DRIVE — NOTHING ON THIS SCREEN WAS MANUFACTURED**

**THE END:** *the whole round is proved by two real members using the product, and the proof is a script
anyone can re-run.*

⛔ **THIS BUILD'S OWN RULE, AND IT HAS CAUGHT FOUR FALSE GREENS: a reader that draws a verdict without
checking the key exists reports an absence as a pass.** *Every check below is driven to FAIL once,
deliberately, before its pass is believed.*

**DONE WHEN, wired into `npm run walk`** *(it exists, and already runs `me.mjs`)*:
- two brand-new members join through the real front door
- one posts a brick **in a non-cash kind** and it appears in the Market under that kind ⚑ *possible only because `L1` offers all eight regardless of the declaration*
- ⛔ **`/money/held` reads exactly what it read before the round** — *the regression `L1`'s box exists to prevent*
- one **creates a society with its own bar**, the other joins it and is on the roster after a reload
- one delivers a brick, **it is then VERIFIED**, and ⛔ **the DELIVERER's standing figure moves.** ⚑ *The issuer's does not, and that is `L3`'s stated decision rather than a gap — scoring a buyer needs a payment record nothing writes*
- the other's bell shows the like, the message, the society and the standing change, **each naming its causing row**
- ⛔ **`npm run me` falls below 46**, because `L2` moved the society page off the protagonist
- ⛔ **one deliberate fault is introduced — a notice with no causing row — and the check NAMES it rather than passing**

> ⛔ **AND THE SECTION THAT MAKES THIS ROUND HONEST: run every notice type against the question above
> and write the answer down.** *If any of them would not have happened with nobody looking, it is
> engagement machinery and it does not ship.*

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
