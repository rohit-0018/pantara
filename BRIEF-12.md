# ROUND TWELVE — THE GEO MODULE. A GAP BECOMES A BRICK, AND THE WORLD TICKS IT.

⛔ **QUEUED. Opens when `BRIEF-17.md` closes.** *Written now so it is on disk and does not depend on
anyone remembering it.*

> # ⛔ **HIS RULING, 20 SEPTEMBER: DRAFT FOR SIGNATURE. NEVER AUTO-POST. NO TIER BUYS AUTONOMY.**
> *If a scan is wrong and the brick posts itself, the cost lands on the stranger who spent two hours
> reading it and pricing a bid.* ⚑ **"On your behalf" is a spam cannon. "For your signature" is the
> product.** *Same mechanism, opposite trust outcome.*

> ⛔ **A LINE IS NOT A STOPPING POINT. THIS FILE FINISHING IS.**

---

## ⛔ ① THE FIRST LINE, BECAUSE EVERYTHING ELSE RESTS ON IT

- [x] **G1 · ⛔ `visibility = mentions ÷ eligible observations`, COMPUTED — AND `house.ts:94` IS DELETED
  IN THE SAME COMMIT THAT ADDS THE OBSERVATIONS.**
  *Today: `const vis = m.id === "in" ? 0.04 : m.id === "br" ? 0.11 : 0.22 + r() * 0.5` — a seeded
  random wearing the word "visibility".*
  > ⛔ **THE TRAP, AND IT IS WHY THIS IS LINE ONE: this module's headline promise is that every figure
  > walks back to the observations that produced it. An observation table added BESIDE that line ships
  > the walk-back AND PASSES IT ON INVENTED EVIDENCE. That is worse than not building it, because it
  > looks honest.**
  **Every figure shows its numerator, its denominator and its sample size.** *`BRIEF-16` J4 already
  gates the form; this gates the source.*
  ✅ **DONE, AND `house.ts:94` WENT IN THE SAME COMMIT AS THE ROWS.** *`src/lib/geo/model.ts` and
  `src/lib/geo/observe.ts`: a footprint the holder CONTROLS → one stated weighting `PRESENCE_WEIGHT`
  → 40 governed prompts × 4 consumer surfaces = 160 observations a market → a count.* **India still
  reads 4%, and it reads 4% because 6 of 151 answers that came back named the business.**
  ⛔ **AND THE SAME FAULT ONE TABLE COLUMN ALONG: `trend` was `(r() - 0.45) * 0.3` — a seeded random
  wearing the words "Change this month", which `/seo` then ran arithmetic on to recover a month that
  never happened.** *The record holds TWO runs now, thirty days apart, against the footprint as it
  stood each time.* ⛑ **Seven of eight markets read `flat` and that is the finding: 160 answers can
  only see a move of about 11 points, so a column that painted every wobble green was lying quietly
  every month in the place nobody doubts.*** **The one that moved is the one where the schema, ten
  comparison pages and two distributor pages went up.**
  ⚑ **`house.ts`'s flow trace carried a third: the literal `"India read at 4% of 1,980k searches.
  Down 1 point."`, eighteen lines under a model that opens NOTHING HERE INVENTS A FIGURE IT CANNOT
  POINT AT.** *Computed now.*
  ⛔ **AND `npm run seed` PROVED THE CLAIM G0b MAKES: 3,043 GEO rows landed and exactly 14 rows of the
  existing record moved — the 8 markets, the 4 gaps and the 2 flow traces that were meant to.**

---

## ⛔ ①b THE SEED IS ORDER-DEPENDENT — AND THIS ROUND WILL TRIP IT ON ITS FIRST COMMIT

> ⛔ **`ROUND-17` FOUND IT BY ACCIDENT AND IT IS A LANDMINE, NOT AN INCIDENT.** *Deleting
> `consentToRecord` deleted its two `chance()` draws, **shifting every later pick**. A named call
> changed subject, a door's figure went 11 → 17, and two `SCREENS.md` rows silently stopped being
> true — **with a green build, green types and a green `walk`.*** ⚑ **`npm run job`, one round old,
> was the only thing that saw it.**
>
> # ⛔ **ADDING DRAWS DOES EXACTLY WHAT DELETING THEM DID. THIS ROUND ADDS A WHOLE DATA MODEL —
> # OBSERVATIONS, ENGINE SURFACES, PROMPT VERSIONS — SO IT RE-ROLLS THE PRODUCT UNLESS IT IS BUILT
> # NOT TO.**

- [x] **G0 · ⛔ BEFORE ANY GEO FIELD EXISTS: A GATE THAT CATCHES A RE-ROLL.** *`npm run seed`: hash the
  seeded record — every member, job, settlement, call and figure a surface reads — and FAIL when the
  hash moves without a commit saying it should.* ⛔ **Driven to fail first: add one throwaway
  `chance()` draw and make the gate name what moved.**
  ⚑ **Nothing in thirty-eight instruments looks at this. Build it, and it protects every round after
  this one, not just this one.**
  ✅ **`npm run seed`, and it is `walk`'s FIRST gate now — 10,632 rows across 14 chapters, 0.25s, no
  browser.** *`notes/seed.lock.json` is the one a human reads; `notes/seed.rows.json` is the forensic
  index that lets a failure say `PR-0416 changed subject` instead of `the hash moved`.* **Driven to
  fail, 3 of 3: one extra draw on the archive's trunk stream reported 6,212 rows changed, 1,398 added
  and 1,371 gone, each named by key — and a new file drawing from a stream no chapter covers fails
  the census.**
  ⛔ **AND ITS FIRST RUN FOUND ONE: `seed.ts`'s assumed trunk — `const r = mulberry(0x7a11e5)`, there
  since the first commit — was DECLARED AND NEVER DRAWN FROM.** *Its only reader was
  `r === undefined ? 0 : rr()`, a branch that cannot fire because a generator is never `undefined`.
  Both are gone, and the removal is **proven** inert rather than assumed: the record hash reads
  `6d931e7e7d3c4cfe` on either side of it.*
- [x] **G0b · ⛔ AND THE GEO MODEL DRAWS FROM ITS OWN STREAM, NEVER THE SHARED ONE.** *A separate
  seeded generator for observations and prompts.* **Then this module cannot move a single figure on
  any existing surface, and the gate above proves it rather than assuming it.**
  ✅ **`src/lib/geo/stream.ts` — `geoStream(kind, key)`, and it is KEYED, not merely separate.**
  ⛔ *A second shared trunk at the top of the GEO module would keep every existing surface safe and
  **rebuild the landmine one directory along** — add an observation for a ninth market and every
  later row in that table re-rolls. A stream keyed by what it is FOR has no sequence to shift:
  adding a row cannot move a row, deleting one cannot move a row, reordering the table cannot move a
  row.* **`GeoKind` is a union of eight, so a typo cannot open a ninth namespace; a duplicate
  `(kind, key)` warns in development, because two facts off one sequence agree because they are the
  same numbers rather than because the record agrees.**
  ⛔ **TWO RULES, BOTH MACHINE-CHECKED BY `npm run seed`, BOTH DRIVEN TO FAIL:** *nothing under
  `src/lib/geo/` may call `mulberry` · nothing outside it may call `geoStream`.* **`--selftest` is 5
  of 5 now.** ✅ **And the proof, not the assurance: the record hash reads `6d931e7e7d3c4cfe` with
  the GEO stream landed — identical to before it existed.**

---

## ⛔ ② THE MEASUREMENT UNIT, AND WHAT IS SEEDED VERSUS WHAT COSTS MONEY

- [x] **G2 · THE OBSERVATION IS THE ATOM.** *One execution of one exact prompt version against one
  engine/surface in one market at one timestamp.* **Immutable. Never overwritten.**
  **It carries: `prompt_version_id · engine_surface_id · market · language · run_date · repeat_index ·
  status · raw response · sources · citations · detected brands · recommendation rank · sentiment ·
  classifier version.**
  ✅ **All fourteen, on 2,560 rows.** ⛔ *Immutable is ENFORCED, not asserted: every field `readonly`
  so the compiler refuses an assignment, every row and the table `Object.freeze`d so the runtime
  refuses one too — and `npm run geo --selftest` proves it by trying.* ⚑ **It matters because the
  retest is the whole argument: if a row could be edited after it was written, the second reading
  could be made to agree with the first by touching the first.**
- [x] **G3 · ⛔ EVERY DATAPOINT CARRIES A `measurement_type`: `measured · derived · estimated ·
  inferred · unknown · not_tested · failed`.** **An estimate never renders in the styling of a
  measurement.**
  ✅ **Both halves, and the second one is the hard one.** *The field is on every figure and `npm run
  geo` G3 checks it.* ⛔ **The RENDERING rule is a table — `REGISTER` in `geo/model.ts`, seven types
  into three registers — which `GeoFig` reads to choose a styling and the gate reads to check the
  rule.** *The move `house.ts` makes with `MEDIAN`: stated once, read by the model and the surface
  alike, so the two cannot disagree.* ⚑ **An `absent` figure carries NO VALUE AT ALL, so a surface
  cannot print a digit for it even by accident — and no other file in the view layer may import that
  table.**
- [x] **G4 · ⛔ A FAILURE IS NEVER A ZERO.** *A 503 is not "schema missing". A timeout is not absent.
  A surface that exposes no citations is not a 0% citation rate.* ⚑ **This is this build's own law —
  *an empty result is a hypothesis, never a finding* — arriving from outside, which is why it is
  right.** **In code and in a test.**
  ✅ **In code and in two laws.** *`G4a`: the denominator is exactly the answers that came back — 77
  failures across sixteen scans, every one of them outside a denominator and counted beside it.
  `G4b` is the sharpest case and it is driven by handing the law a market where no surface exposes a
  citation: the figure must come back `not_tested` with no value, never 0%.*
- [x] **G5 · ⛔ API AND CONSUMER SURFACES ARE NEVER MERGED.** *An API response is not ChatGPT's
  interface.* **`provider · model · surface_type · surface_name · collection_method` on every row.**
  ✅ **Six surfaces in the registry, four read and two deliberately not — and `not_tested` is a real
  measurement type, so this is a real use of it rather than an omission nobody would notice.** *The
  two API surfaces render on `/seo` wearing their reason: "An API answer is not what a person sees.
  It never joins these figures."* ⚑ **A ground on the two that were NOT read and none on the four
  that were — the reader scanning that line is looking for what was left out** (`ROUND-14` §②).
- [x] **G6 · ⛔ THE WHOLE CHAIN RUNS ON SEEDED OBSERVATIONS AND SAYS SO ON ITS FACE.** *No external API
  call is made. **The scan and the retest are the only parts that need his wallet — roughly 160 calls
  per market per round — and they stay dark until he says otherwise.*** **The tab already has the
  sentence for it: "These are a worked example, not your figures."**
  ✅ **160 calls a market is exactly 40 governed prompts × 4 consumer surfaces, and `npm run geo` G6
  fails any `fetch` anywhere under `src/lib/geo`.** ⛔ **AND THE CONTROL WAS LYING: `/seo` offered
  "Read every market now · 12 credits" and said `Queued` — priced in CREDITS, for an act that is
  1,280 calls to four engines on his own accounts, £38.40 of HIS money spent outside Pantara.**
  *`ROUND-15`'s rule — the consequence is the label, in figures, before the press — so the ask now
  names both currencies and the page says "These answers are seeded. No engine has been called."*
  ⚑ **AND A BRANCH THAT HAS SAID THE WRONG THING SINCE ROUND NINE: `cr.left < PRICE.seoScan` fired
  the sentence "A read is not run on part of the markets" — true, and about a different subject.
  Measured on the page, `creditsOf()` reads `allowance 360, spent 379, left 0`, so that is the branch
  that actually renders. It says how short you are now.**

---

## ⛔ ③ `COUNTERSIGN` — TWO STAGES, TWO VETOES, AND THEY NEVER TALK

> ⛔ **THE ANALYST PROPOSES. THE CLERK COUNTERSIGNS. THEY DO NOT CONFER.** *Two machines reading the
> same rows and agreeing together is a verdict with no address, in a product where every figure names
> the row it came from.* **Two different questions: *is it worth doing* · *can it be written down*.**

- [x] **G7 · THE ANALYST'S PASS.** *A gap becomes a block with ordered bricks.* **Priced from the
  registry's SETTLED MEDIANS, never from a literal.** ⚑ *`BRIEF-15 §M5` built `ConsiderationPart.
  onCriterion` — payment timing joined to ordered criteria — so the payment shape already exists.*
  ✅ **`src/lib/geo/analyst.ts`, and it replaced six literals** — `gbp: 46_000` and five more, typed
  into the file whose opening comment reads NOTHING HERE INVENTS A FIGURE IT CANNOT POINT AT, with a
  refusal three sections down computing cost-per-search off them. **Every price is now
  `typePrice(domain, typeCode)`: the median of what that registry type has actually settled at, with
  the row count beside it.**
  ⛔ **IT WRITES AGAINST THE FOOTPRINT, NEVER AGAINST THE PERCENTAGE — so `G9` is not a rule bolted
  on top of it, it is the only thing the function can produce.**
  ⚑ **And the target is the MEDIAN, not total coverage.** *Driving every field to full would cost the
  same in every market and be a template wearing a reading's clothes. India gets four lines, the
  United States one.* ⛔ **AND ONE THING IT WILL NOT DO: mint a registry row for product schema.**
  *I checked — `seed.ts` picks a type with `inDomain[(i * 7 + 3) % inDomain.length]`, so one new row
  re-rolls every archived brick in that domain. `npm run seed` would have named it. `typeCode: null`
  instead, and the Clerk deals with it.*
- [x] **G8 · ⛔ THE CLERK'S PASS, AND ITS FOUR CHECKS ARE ARITHMETIC, NOT A MODEL.** *Enough distinct
  observations · enough settled comparables · worth per search recovered against the ceiling ·
  **and the criterion is an ACT THE HOLDER CONTROLS.*** **Verdict: `signed · narrowed · refused`.**
  ✅ **`src/lib/geo/clerk.ts`. Four checks, four figures, no model.** *Across the four gaps: 7 signed,
  2 narrowed, 2 refused — and `npm run geo` G9 FAILS if any verdict has no data behind it, because a
  verdict nothing has ever tested is a verdict nobody has tested.*
- [x] **G9 · ⛔ THE CRITERION IS THE ACT, NEVER THE NUMBER — AND THIS IS THE WHOLE INSIGHT.**
  > *"Ostium is cited in at least one of these 40 India prompts by 12 November"* **asks a stranger to
  > guarantee what four models decide to say. Nobody controls that.**
  > ✅ *"The twelve comparison pages and the product schema are published and crawlable on
  > ostium.com/in by 12 November."*
  **THE MEASUREMENT STAYS. IT JUST STOPS DECIDING WHETHER SOMEONE GETS PAID.**
  ✅ **BUILT AS A LINTER, NOT A RULE — a list of things nobody controls, each row naming WHO DECIDES
  IT.** ⛑ **It caught one on its first run, one level below your own example: the Analyst wrote
  *"2,310 third-party reviews in en-IN are live and independently retrievable"*, which reads exactly
  like an act and is not.** *The holder controls asking. Strangers decide whether to write. Narrowed
  to the send, with the count kept as a measurement that no longer decides whether anybody is paid.*
  ⛔ **AND IT CAUGHT ITSELF: the first pattern had no window and refused the rewrite it had just
  produced.** *A blunt linter that refuses its own answer makes the narrowing look impossible.*
- [x] **G10 · THE TWO-COLUMN CARD.** *Left: what the Analyst proposed. Right: what the Clerk will sign,
  with the changed line marked.* **Underneath, one sentence in `VOICE.md`'s voice.** **He can override
  either, and the override is written on the brick forever.**
  ✅ **`src/components/Countersign.tsx`, drawn from refero with the images opened** — GitHub's PR
  files view for the two columns locked to one row and the change marked AT THE LINE, Cursor's
  review workspace for a stack of small objects rather than one split pane (the version that survives
  390px), Understory's reports for a failed row living in the same list as a finished one.
  ⛔ **A LINE WITH NOTHING ON ITS RIGHT IS NOT A DIFF — a signed row is one line.** *Red and green are
  refused: green here means both sides ticked.*
  ⚑ **And it found a fault J1 cannot see: the India card carried FOUR equally loud `Post it at £X`
  fills — four primaries in one object, which is none.** *One block-level control now, at the foot.*
  ⛔ **The override fires the round's own motion: `arc()` as an animation path with an impact velocity
  handed to the spring that receives it** (`motion://examples/react/add-to-basket`, neither anywhere
  else in this product). *It fires on the one press that changes what the record says — an entrance
  would have been decoration.*
- [x] **G11 · ⛔ THE REFUSALS ARE READABLE TOO**, each with what would make it pass. *A refusal nobody
  can read is the `ROUND-15` fault — a stale refusal is found by nothing, because everything about it
  reads as rigour.*
  ✅ **Every failed check carries `says` AND `toPass`, and `npm run geo` G11 fails any that does not.**
  ⛔ **Nothing is in a drawer** — `ROUND-17` §② found notice-in-a-drawer once already, and a refusal
  you have to press to read is the same fault. ⚑ *Except where the fix is already on screen: on a
  narrowed row the right-hand column IS `toPass`, and printing the instruction under the thing it
  describes is the same sentence twice.*

---

## ⛔ ④ HE SIGNS. THEN IT IS AN ORDINARY JOB.

- [ ] **G12 · ⛔ DRAFT ONLY. THE POST CONTROL IS HIS AND NO TIER BUYS IT.** *A flow may not wire "post
  a job" downstream of a scan without a hold-for-you step between them — **a graph rule, gated by
  `walk`**, not a promise.*
- [ ] **G13 · THE BRICK ENTERS THE MARKET WEARING ITS ORIGIN AND A DOOR BACK TO THE EVIDENCE.**
  ⛔ **THE TEST OF WHETHER THIS SHIPPED: open the brick and walk backwards to the answers that did not
  mention you. If that walk breaks anywhere, it did not ship.**
- [ ] **G14 · ⛔ MACHINE-ORIGINATED BRICKS ARE EXCLUDED FROM HOUSE'S REACH PERK** *(`BRIEF-17` Q8)*,
  **or that tier becomes a flooding licence.**
- [ ] **G15 · IT IS CLAIMED, DELIVERED, TICKED BY BOTH SIDES, AND PAID — IDENTICALLY TO EVERY OTHER
  JOB.** ⚑ **No special path is the entire safety argument.**

---

## ⛔ ⑤ THE RETEST — AND THIS IS WHY THE WHOLE THING IS WORTH BUILDING

> # ⛔ **PANTARA'S CLAIM IS "LINKEDIN IS CLAIMS, THIS IS PROOF" — AND PROOF HAS MEANT TWO PEOPLE
> # TICKING A BOX. TWO PEOPLE CAN AGREE ABOUT ANYTHING. HERE THE SECOND TICK IS THE WORLD.**

- [ ] **G16 · AT THE RETEST DATE, THE SAME FROZEN PROMPT SET PLUS A CONTROL SET IS READ AGAIN.**
  **One of four marks: `moved · flat · moved-with-control · unreadable`.**
- [ ] **G17 · ⛔ THE MARK LANDS ON THE BRICK AND THE ISSUER. NEVER ON THE HOLDER.** *They controlled the
  pages they published. They did not control the model.* **Their record gets the act and the two ticks
  like every other job.**
- [ ] **G18 · ⛔ THREE CUTS THAT STOP IT BEING GAMEABLE, AND THEY ARE NOT OPTIONAL.** *Prompt sets come
  from a governed list nobody writes per-brand · **the retest reads a HELD-OUT set drawn at retest time
  and disclosed only after settlement** · and **retest marks are TERMINAL — they never feed a price, a
  ranking or standing.*** ⚑ *Without these it is a number worth gaming; with them it is a useful fact.*
- [ ] **G19 · IT AGGREGATES TO THE CONSENSUS.** *"Which kinds of GEO work actually move a number" is a
  fact only Pantara can see.* ⚑ **And `BRIEF-17` Q7 just settled what that room is for.**

---

## ⛔ ⑤b EVERY SURFACE THIS ROUND CREATES IS DESIGNED, NOT TYPED

> ⛔ **THIS FILE WAS WRITTEN AS A MECHANISM BRIEF AND NAMED REFERO ZERO TIMES. HIS CORRECTION, AND HE
> IS RIGHT: it creates SIX new surfaces and none of them was told where its design comes from.**
> ⚑ *Every flat surface in this product's history came from the same cause — typed from the data
> shape instead of drawn.*

**THE SIX, AND EACH ONE IS A SURFACE CLASS SOMEBODY HAS SOLVED BEFORE:**

| the surface | the class to search refero for |
|---|---|
| **the two-column card** — proposed against will-sign, the changed line marked | **a diff, a review, a side-by-side approval** |
| **the refusal register** — every refusal readable, with what would make it pass | **an audit log, a rejected-items queue** |
| **the draft queue on `/seo`** | **an inbox, a review backlog, an approvals list** |
| **the evidence drill-down** — a figure opens the observations under it | **an analytics drill-down, a query-results panel** |
| **the retest state machine** — `moved · flat · moved-with-control · unreadable` | **a pipeline, an experiment result, a status ladder** |
| **the Consensus aggregate** — which kinds of work moved a number | **a cross-sectional dashboard** |

- [ ] **G20 · ⛔ REFERO DECIDES THE COMPOSITION, AND YOU OPEN THE IMAGES.** *`refero_search_screens`
  and `refero_search_flows` **both require `platform: "web"`** or they return only "Missing required
  arguments: platform".* **Take how the reference ORDERS the screen and where it puts the primary
  action. Refero holds NO motion — do not look for it there.**
  ⚑ **AND ITS FLOWS LAYER IS THE RIGHT TOOL FOR THIS ROUND SPECIFICALLY:** *the whole module IS a
  flow — gap → draft → countersign → sign → post → retest — and a flow ends where it started, changed
  and visible.*

- [ ] **G21 · ⛔ MOTION+ DECIDES THE MOVEMENT, AND THE SOURCE IS RESOLVED, NOT REMEMBERED.**
  *`readMcpResource "motion://examples/react/<name>"` returns real source. **Take the code.***
  ⛔ **`MECHANISMS.md` still binds — no mechanism counts twice — so each of the six earns a DISTINCT
  one, because each does a different job.** *The countersign is a verdict landing. The drill-down is a
  figure opening into its rows. The retest is a state changing. Those are three different movements.*
  **Every animation names its source in a comment; `walk` rule 14 fails any that does not.**

- [ ] **G22 · AND EVERY FLOOR ALREADY BUILT APPLIES TO ALL SIX.** *`npm run job` — one primary action
  above the fold, first-second-third against what the surface is for, zero objects that name a place
  and do not go there, every fact in its right form · `SCREENS.md` row written BEFORE the surface ·
  `VOICE.md` on every line · `SUBTRACT BEFORE YOU ADD` · a ground is a distinction · `npm run reach`
  from the signed-in account.*
  ⛔ **A surface built before its `SCREENS.md` row is a surface typed from the data shape again.**

---

## ⛔ ⑥ WHAT THIS REFUSES FROM THE RESEARCH IT CAME FROM

*Named so nobody re-imports them. Each was measured against this product.*
⛔ **"Purely additive — never modify business logic"** *(under it we would have animated a market with
no buy button)* · **"3–6 signature moments platform-wide"** *(a ceiling on a build whose disease is
ceilings)* · **"No animation on dense work surfaces"** *(Pantara is almost entirely dense work
surfaces)* · **a fresh branch, CI, Vercel, GitHub Actions** *(nothing deploys — that is his law)* ·
**`npx motion-ai` pre-flight** *(Motion+ is installed and verified)*.

---

**Every floor already built still binds: `job` · `walk` · `contrast` · `measure` · `mechanisms` ·
`voice` · `reach` · `spec`. A `SCREENS.md` row before any surface is touched.**

---

## ⛔ ⑦ HOW THIS FILE SURVIVES A COMPACTION — AND IT IS THE SAME WAY EVERY OTHER ONE HAS

⛔ **COMMIT EVERY STEP THE MOMENT IT FINISHES, NAMED FOR THE STEP, NEVER BATCHED ACROSS TWO.**
*`git log` is then the resume state at every single point of this round.* ⚑ **This is the rule that
makes compaction cost nothing, and it is the one that was missing from this file until it was
checked.**

**Tick each line in this file in the same commit as its work.** *A ticked line is never re-derived.*

⛔ **IF A CONTEXT BOUNDARY FORCES A TURN TO END, END IT INSIDE A LINE, NEVER BETWEEN TWO.** *Mid-line
is one reading of `git status`. Between lines looks like a decision point and invites a report.*

**AFTER A COMPACTION, ORIENT FROM THE REPO AND NOT FROM THE SUMMARY:**

    git status --short           # what you were mid-way through
    git log --oneline -8         # what actually landed
    cat BRIEF-12.md              # which lines are ticked
    npm run job && npm run walk  # what is broken right now

**Read the rendered page at 1440 and 390, and read `innerText`. Keep 3300 up.**

> # ⛔ **DO NOT STOP. AND NO FIGURE SHIPS THAT CANNOT NAME THE ROWS UNDER IT.**
