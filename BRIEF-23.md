# ROUND TWENTY-THREE — EVERY TAB'S ACTS BECOME REAL, THROUGH ONE SEAM

⚠ **DRAFT — NOT LIVE.** *`R21` (the spine) and `R22` (the door) land first: an act needs a row to write and a member to attribute it to.*

> ⛔ **A LINE IS NOT A STOPPING POINT. THIS FILE FINISHING IS.**
> ⚑ **IF YOU COMPACT:** the `SessionStart` hook re-prints this brief, its counts and the tree state on every start, resume AND compaction. Read what it prints, then `git log --oneline -8`. **Never work from a summary.**

> **THE LIFT SENTENCE.** *Your product offers forty acts across seventeen surfaces, and thirty-six of
> them render a pill that says, on screen, to the member — **"nothing has moved yet."** They are all
> the same component. Give that component somewhere to write and the whole product starts working in
> one round instead of forty.*

**HIS WORDS:** *"every feature of every tab should work properly like it should."*

---

## ⓪ THE COUNT, DERIVED TODAY — AND IT MOVED WHILE THE DESK WATCHED

| | |
|---|---:|
| `<ActBtn>` call sites | **40** |
| files they live in | **17** |
| ⛔ of the 40, how many pass `onAct` and write | ⛔ **4** |
| of the 40, how many pass `records` — *"nothing has moved yet"* | ⛔ **36** |
| write paths in the whole tree, all of them `localStorage` | **11**, across **10 keys** |

⚑ **THE DESK'S OWN NUMBER WAS 38 THIS AFTERNOON AND IT IS 40 TONIGHT** — round 20B added two. *Count,
never assume:* `grep -ro '<ActBtn' src | wc -l`.

**THE SEVENTEEN SURFACES:** the Societies and a Society · the Workroom · a job · a venture · Trust ·
the Market evidence · Premium · a project's Studio · the Inbox · a stalled job · the Clerk's
documents · frozen money — ⚑ **which is very nearly every tab you have.**

> # ⛔ **AND THE PRODUCT HAS BEEN HONEST ABOUT THIS IN ONE PLACE, THIRTY-SIX TIMES.**
> `ActBtn.tsx`'s own signature carries both halves: **`onAct?: (note: string) => void`** — *"the
> surface changes"* — and **`records`** — *"nothing outside this button changes."* **The rule that
> every unwired control must declare itself was written for honesty, and it turns out to have built
> the seam.** *This round spends it.*

---

## ⛔ THE SOURCES — NOTHING IN THIS ROUND IS DESIGNED COLD

**His standing instruction, given many times:**
> *"for all new features and animations as we have done prior **only reffero design and motion.dev
> plus** and use those resources i have iterated this many time."*

⚑ **A GATE, NOT A REMINDER:** `node ~/pantara-promptdesk/check-sources.mjs` fails an open brief that
designs without naming its sources, and the queue will not promote one that fails.

| for | use | specifically |
|---|---|---|
| **anything DRAWN** | ⛔ **refero** — the `refero-design` skill and its MCP | **all three layers.** *`styles` is direction and does not cover dashboards; `screens` is the concrete pattern; `flows` is the journey.* ⚑ **An act has a BEFORE, a PENDING, a DONE and a REFUSED state — `screens` is where those are studied, and this build has mostly used `styles`** |
| **anything that MOVES** | ⛔ **motion.dev and Motion+** — the `motion` skill; both packages are already dependencies | **search the codex first.** ⚑ **An act completing is the single most earned moment in this product** — it is a real event with a row behind it, which is exactly what §FOUR-F says a moment must have |

**LAW 5: the reference base is assembled FIRST.** *A design act with no reference base is INCOMPLETE.*

---

## ① THE ROWS

- [x] **G1 · ONE SEAM, BUILT ONCE — AND EXACTLY ONE WAY TO WRITE ANYTHING**

  ✅ **CLOSED. `src/server/acts/` holds four acts, `npm run acts` is the five rules as a gate, and
  there are ZERO write paths left outside it.** *`npm run walk` is **twenty-six** links.*

  ⛔ **THE FOUR WRITE PATHS ROUNDS 21 AND 22 BUILT AS ROUTES ARE ACTS NOW, BEHAVIOUR UNCHANGED** —
  `sayOnWire` · `likePost` · `joinPantara` · `changeAboutYourself`. **Each route is four lines of
  caller.** *The seam did not exist when they were written; `G1`'s end is that no second way to write
  exists anywhere, so moving them is the row rather than a tidy-up.* ✅ **Every gate those rounds
  built — `writes`, `mentions`, `likes`, `join`, `profile`, `edit` — is still green, which is what
  makes it a move and not a rewrite.**

  ✅ **THE FIVE RULES, EACH CHECKED OVER THE TREE:** *one act = one file = one exported action · the
  viewer is never an argument · every guard is a `WHERE` clause · an act returns what the surface
  should now show · named after the member's sentence.* ⛔ **Driven to fail with an act that takes
  `who`, writes to `members` by that name, and reads the session — the gate names it.**

  > # ⛔ **THE RULE'S ONE EXCEPTION IS A FACT, NOT A DECLARATION.**
  > **`joinPantara` takes a handle and it is not an impersonation hole:** *the handle is not whose act
  > this is, it is the name being CLAIMED by somebody who has no identity yet.* **A rule with no room
  > for that act is a rule the door cannot obey.**
  > ⚑ **SO THE EXEMPTION IS CHECKED RATHER THAN PROMISED: an act may take an identifier only if it
  > reads NO viewer at all — there is no session to read — and says so in a `NO VIEWER:` line.** *Both
  > halves, so an act cannot buy its way out with a comment.*

  ⚑ **AND TWO FILES ARE EXEMPT FROM "NO SQL OUTSIDE THE ACTS", EACH WITH ITS REASON IN THE GATE.**
  *`db/pg.ts` is the SPINE — an act cannot own the thing that creates the tables acts write to — and
  `db/session.ts` is the thing that MAKES a viewer, which rule 2 says every act READS.* **A list with
  no reason beside it is how an exemption becomes a habit.**

  > ⛔ **THE GATE REFUSED A NAME AND IT WAS RIGHT: `setOnProfile` IS A STATEMENT, NOT A SENTENCE.**
  > *Rule 5 — named after what a member would say — so it is `changeAboutYourself`.* **The names are
  > the product's vocabulary and this is the round that writes thirty-eight of them.**

  > ⚑ **AND THE SELFTEST WAS PASSING ON A FILE THE GATE COULD NOT SEE.** *The injury was written as
  > `__selftest_impersonate.ts` — and the loop skips anything starting with `_`, which is how
  > `_shape.ts` stays out of it.* **A reader reporting an absence as a pass, inside the gate written
  > to catch exactly that.** *§FOUR-V, one level down.*

  ⚑ **WHAT IS DECLARED AND NOT YET SPENT, SAID PLAINLY: `ActBtn`'s `act` prop.** *The component that
  40 call sites already use can now perform a named act — the pill reads the act's own sentence, a
  refusal keeps the member's words in the box — **and no call site passes one yet**. `G3` is the next
  row and it is where the forty begin.* ⛔ **`npm run act` now demands exactly one of `act`, `onAct`
  or `records` from every button, so the day a call site claims two is the day it is named.**

  **THE END.** `ActBtn` can perform a named act. One act is one file, one exported server action, one
  statement. **No second way to write exists anywhere in the product.**

  **THE FIVE RULES, AND THEY ARE THE ROUND.** *(`arch/THE-BACKEND-TEMPLATE.md` is the long form.)*
  1. **One act = one file = one action = one statement.** *If it needs two, it is two acts.* **No act
     calls another act.**
  2. ⛔ **THE VIEWER IS NEVER AN ARGUMENT.** It comes from the session, server-side. *An act that
     accepts `who` as a parameter is an impersonation hole with a friendly signature* — **and all four
     acts that already pass `onAct` today take a free-text note and no identity at all.**
  3. **Every guard is a `WHERE` clause**, never an `if` above the call. *A guard in the caller is one
     a new caller forgets.*
  4. **An act returns what the surface should now show** — so a write nobody can read is impossible
     to write.
  5. **Named after the member's sentence, not the table.** `takeBrick`, not `insertBrickHolder`.

  **THE CHECKER.** A gate over the tree: every write in `src/server/acts/` is one statement, no act
  imports another, and **no act signature accepts a member identifier.** **Driven to fail first** by
  adding an act that takes `who` and asserting the gate names it.

- [x] **G1b · A JOB BECOMES A ROW WITH ATTRIBUTES, NOT JUST AN IDENTITY — AND IT IS THE SUBJECT EVERY LATER ROW ACTS ON**

  ✅ **CLOSED. 1,470 jobs carry `issuer uuid references members(id)`, `holder uuid references
  members(id)` and the eight-state `state` — and 2,525 approvals are rows in `ticks`.** *`db:verify`
  is five gates now.*

  ⛔ **THESE ARE `D2`'s 2,847 REFERENCES, WHICH HAVE BEEN ROUTED AND UNBUILT SINCE ROUND 21 — 61.5% of
  the entire reference walk, and the largest single block in it.** *`S21d` named the debt rather than
  hiding it: "this line exists so the round that owns it inherits a named thing rather than a
  surprise."* ✅ **`notes/references.tsv` moves them from `DEFERRED · round 23` to `CONSTRAINED · G1b`
  in the same commit as the keys — a map that does not move with the work is a map that lies.**

  ✅ **THE CHECKER COUNTS BOTH DIRECTIONS AND COMPARES THE VALUE: 4,410 field comparisons** — every
  job's issuer, holder and state against the record, **plus every table row resolved back to a job the
  record has.** *A count in one direction cannot see a swap.*
  ⛔ **DRIVEN TO FAIL: every job issued by `amara` re-pointed at `anand` — named.**

  ✅ **AND `D2`'s OWN FAIL-DRIVE, WHICH HAS NEVER RUN ANYWHERE UNTIL NOW: a job naming a member who
  does not exist is refused by the DATABASE**, and the refusal names `jobs_issuer_fkey`.
  ⚑ *The first version of that assertion grepped the message for "members" and failed — Postgres names
  the CONSTRAINT and does not always name the table it points at. **A gate that greps for the wrong
  word is testing the wording rather than the guard**, which is round 22's `db-likes` lesson one table
  over.*

  ⛔ **AN APPROVAL IS AN EVENT AND `{issuer?: number, holder?: number}` IS A SHAPE THAT CANNOT HOLD TWO
  OF THEM HONESTLY.** *So the ticks are their own table — who ticked, on which side, and when — with
  `unique (job_id, by)` putting the product's own rule in the schema: **one tick per side, nobody
  ticks twice, nobody ticks for the other.*** ✅ *Driven: a second tick on the same side is refused.*

  ⚑ **MONEY STAYS OUT, WHICH THE ROW ORDERED.** *`R26` owns settlement and its 10,251 references stay
  routed there. A round that migrates everything migrates nothing well.*

  > ⛔ **AND THE REFERENCE GATE ITSELF WAS READING A BRIEF BY NAME, WHICH IS THE STALE FACT THIS REPO
  > HUNTS EVERYWHERE ELSE.** *`refs.mjs` read `BRIEF-21.md` — correct for exactly one round. The moment
  > a row owner lived in `BRIEF-23.md` it reported **2,847 references "routed to a round with no
  > brief"**: a true sentence about a file it was looking for in the wrong place.*
  > ⚑ **AND THE SECOND ANSWER WAS ALSO WRONG:** reading the LIVE brief reported round 21's own rows as
  > missing. **A row id is unique only in its era — eleven briefs on this tree carry a `D3` — so the
  > search is every brief, newest first**, and the row terminator knows any letter rather than `D`.

  **THE END.** A job in the database carries who issued it, who holds it, what state it is in, and
  the ticks against it. **`G2`'s `WHERE` clauses and `G3`'s state changes have something to act on.**

  **⛔ WHY THIS ROW EXISTS, AND IT IS THE THIRD TIME THIS EXACT FAULT HAS BEEN CAUGHT IN THIS CHAIN.**
  `R21`'s `D1` has LANDED and gives `jobs` exactly **two columns — `id` and `label`** — which is
  correct: `D1` moves identity and nothing else, and says so. `D2` then **routed 2,847 references — a
  job's `issuer` and `holder` — to "round 23"**, which is this brief. ⛔ **And this brief never claimed
  them: `column`, `migration`, `foreign key` and `jobs` each appeared ZERO times in it.** *The sender
  routed and the receiver was never told. Again.*

  **WHAT THIS ROW MOVES** — and only this, because a round that migrates everything migrates nothing
  well: **`issuer` and `holder` as real keys onto members · the eight-state `state` · and the ticks as
  their own table, `(job, by, member, at)`, because an approval is an EVENT and `{issuer?, holder?}`
  is a shape that cannot hold two of them honestly.** ⚑ **Money stays out** — `R26` owns settlement,
  and 10,251 settlement references are routed to a round that is not this one.

  **THE CHECKER.** Every job's `issuer` and `holder` resolve to a member row, counted in both
  directions. **Plus `D2`'s own fail-drive, which has never yet run anywhere:** insert a job naming a
  member who does not exist and assert **the database** refuses it. **Driven to fail first.**

- [x] **G2 · WHO MAY DO WHAT, AND IT IS A `WHERE` CLAUSE**

  ✅ **CLOSED. `npm run deny` performs every act in the seam as somebody who may not, and every one of
  them refuses — in its own words.** *`npm run walk` is **twenty-seven** links.*

  ⛔ **THE POPULATION IS DERIVED FROM `src/server/acts/`, WHICH IS THE WHOLE POINT.** *An act added by
  `G3`, `G4`, `G5` or `G6` arrives at this gate already failing: **no denial case, and the gate names
  it**.* **That is the difference between a permission model and a habit — the next act cannot be
  written without one.**

  ✅ **AND THE STRUCTURAL HALF IS IN `npm run acts`: an act that reads the session and never names
  `who.id` in its statement is named.** *Reading the viewer and then writing a row the viewer does not
  appear in is reading it for decoration — and the guard is then somewhere a new caller can forget.*

  > # ⛔ **THE FAULT THIS ROW FOUND IN ITS OWN WORK: A PERMISSION MODEL THAT IS LEGIBLE ONLY AS ENGLISH IS NOT A MODEL.**
  > *`G1` left each route deciding its status code by GREPPING the refusal's prose —
  > `/permission model/.test(out.says) ? 403 : 400`.* **So the day a sentence was reworded the status
  > changed with it, silently** — and it was: rewording `sayOnWire`'s refusal turned a 403 into a 400
  > and the gate went red for a wording.
  > ✅ **A refusal carries a KIND now — `nobody` · `not-yours` · `not-here` · `refused` — and one
  > function maps it.** *The sentence is for the member; the kind is for the caller.*

  ✅ **AND THE `likePost` CASE IS TWO REFUSALS BECAUSE THEY ARE TWO DIFFERENT GUARDS.** *A cookieless
  request never reaches the act — `D4`'s door turns it round — so the act's own denial is driven WITH
  a session, on a post that is not in the record.* ⛔ **A gate that only proved the door would be
  proving round 21's work and calling it this row's.**

  ⚑ **AND THE REFUSALS NAME THE ROW THAT OWNS THE ACT RATHER THAN THE ROUND.** *`verify` says the tick
  is written from the job itself and `G3` builds it; `cut`, `quote` and `offer` say `G5` does.* **A
  member reading "round 23 owns it" after round 23 has landed is reading a sentence that has quietly
  stopped being true.**

  **THE END.** Every act states who may perform it, in the statement itself, and a member cannot
  perform an act on work that is not theirs.

  **⛔ WHY THIS IS A ROW AND NOT A PARAGRAPH IN `G1`.** The acts this round makes real include
  **`verify`** — *"Against a job you issued and somebody has delivered. Your tick is half of what
  closes it."* **A job closes when the issuer and the holder have each ticked, and closing releases
  money.** *Making these writable without a permission model lets any member stamp any job's
  approval, and this product's entire claim is that its record is proof.*

  **THE RECORD ALREADY CARRIES THE VOCABULARY AND IT MUST BE SPENT, NOT REINVENTED.** A job names its
  `issuer` and its `holder`; approvals are keyed `{ issuer?, holder? }`; a tick records `by:
  "issuer" | "holder"`; a member has a `tier`; a society has a `bar`; `Consent` governs contact,
  introduction and naming. ⚑ **Nine-tenths of the model is already typed. What is missing is that
  nothing enforces it.**

  **THE CHECKER.** For every act, a negative drive: perform it as a member who is not entitled and
  assert **the database** refuses it, not the application. **Driven to fail first** by removing one
  `WHERE` clause and watching the cross-write succeed.

- [x] **G3 · A JOB MOVES THROUGH ITS LIFE, AND EVERY MOVE IS A ROW**

  ✅ **CLOSED. `npm run life` drives one job end to end in two browser contexts: taken · delivered ·
  STILL OPEN · and closed only when the other side ticked.** *`npm run walk` is **twenty-eight**
  links.*

  ✅ **FIVE ACTS, EACH ONE A `WHERE` CLAUSE:** *`takeJob` — open, unheld, and not your own · `deliverJob`
  — only the holder, only while held · `tickJob` — the side is read from the job, never passed ·
  `disputeJob` — only the issuer, only against a delivery · `returnJob` — only the holder, only before
  they claimed one.*

  > # ⛔ **THE GATE CAUGHT THE WORST THING THIS ROUND COULD SHIP, AND THEN THE FAULT TURNED OUT TO BE IN THE GATE.**
  > *It reported **"ONE TICK CLOSED IT — the job closed on the holder's word alone"**, which is the
  > product's thesis broken.* **Nothing had closed.** *The reader asked whether the PAGE contained the
  > word "verified" and got a yes from a legend, a tooltip and a sentence explaining what verified
  > means.*
  > ⛔ **AN INSTRUMENT MUST ASK AN ELEMENT WHAT IT IS, NOT WHAT ITS TEXT SAYS.** *Round 21 paid for
  > this once on a figure that rolls its digits and answered it with `data-figure`; `StateMark` now
  > carries `data-state` for the same reason.* ✅ **And with a reader that reads, the assertion is
  > green and the selftest — the holder ticking twice — cannot close it.**

  ⛔ **`deliverJob` WRITES THE HOLDER'S TICK IN THE SAME TRANSACTION, BECAUSE THE PRODUCT ALREADY SAYS
  IT DOES.** *`/brick`'s own copy on that control: "**This is your tick.** It says the work was handed
  over as agreed. It releases nothing on its own — the job closes when the issuer ticks it too."*
  **Two rows, one sentence a member says** — a delivery that landed without its tick would be a job
  waiting on a tick its holder believes they already gave.

  ⛔ **AND THE CLOSE COUNTS ROWS RATHER THAN TRUSTING A CALLER:** `unique (job_id, by)` means two ticks
  are two SIDES, so `count = 2` is the product's own sentence expressed as arithmetic the database
  does. *Nobody ticks twice; nobody ticks for the other.*

  ✅ **STEP ⑤ IS BUILT, WHICH IS WHAT MAKES THESE SLICES AND NOT WRITES.** *`lib/db/jobs.ts` overlays
  the jobs a member has MOVED onto the map 80 files read — `moved_at is not null`, so the query is
  small and the other 1,460 are untouched.* **Without it a member takes a job and every surface still
  says it is open**, which the template calls a leak rather than a feature.

  ⛔ **AND `/brick/[code]` WAS READING `ME`.** *`mine`, `issuedByMe` and the whole refusal list were
  computed against the record's protagonist, so every member saw Ines's controls: the issuer's tick on
  somebody else's job, and no **Take it** on a job they could actually take.* **It reads the session
  now — the acts' own `where` clauses would have refused those presses anyway, and this is the surface
  catching up with the statement.**

  ⚑ **THE FIXTURE IS THE SEED, NOT THE CEILING — `D5`'s LESSON, ONE TABLE OVER.** *`db-jobs` compared
  every job against the record, and the moment a member takes one its state stops matching.*
  **`moved_at` is the discriminator and it is a fact rather than a flag:** null means the generator is
  still the only author and the comparison is exact; a value means somebody acted, and those are
  counted instead of failed on.

  ✅ **AND `G2`'s RULE IS HONOURED FOR ACTS THAT HAVE NO REQUEST TO FORGE.** *A server action cannot be
  called by a gate over HTTP, so all five statements are driven in `db-jobs` with a member who may
  not — **and each moves ZERO ROWS**, which is the guard being the `where` rather than an `if`.*
  `npm run deny` reads those names out of that file, so an act with a denial in neither place is
  still named.

  **THE END.** Take a job · deliver it · tick that it is done · dispute it · refuse it. **The eight
  states the record already declares become reachable by a member rather than only by the generator.**

  **WHAT EXISTS.** `BrickState` declares the states and `WorkActs.tsx` (349 lines) already draws the
  acts and their conditions. ⛔ **Every one of them currently sets React state.**

  **AND THE TWO-SIDED TICK IS THE PRODUCT'S THESIS, NOT A DETAIL.** *"BOTH PARTIES TICK. A job closes
  when the issuer and the holder have each ticked."* **A one-sided close would be the single most
  damaging thing this round could ship** — it is the mechanism the whole trust record rests on.

  **THE CHECKER.** Drive a job end to end as two different signed-in members, in two browser
  contexts: issued · taken · delivered · ticked by one · **still open** · ticked by the other ·
  closed. **Driven to fail first** by ticking twice as the same member and asserting it does not close.

- [x] **G4 · A MEMBER CAN SPEAK TO A MEMBER, AND THE ROOM KEEPS IT**

  ✅ **CLOSED. `npm run room`: @ines writes, it survives a reload, @ravi reads it in their own
  browser, replies, @ines reads that — and @pantara, who has no row in the room, sees none of it,
  neither in their Inbox nor by asking for the room's address.** *`npm run walk` is **twenty-nine**
  links; `db:verify` is six.*

  > # ⛔ **THE BRIEF REWROTE THIS CHECKER BEFORE THE ROW WAS BUILT AND IT WAS RIGHT TO.**
  > *"Two members, two browsers: A sends, B sees it" — and `content.ts:667` is `const parties = [ME,
  > otherHandle]`. **The 27 rooms are ONE member's rooms, generated once at module load**, so both
  > signed-in members were looking at the same room and "B sees it" passed because they shared a
  > surface rather than because anything was addressed to anybody.*
  > ✅ **`room_members` decides now — 265 rows — and the third member is the assertion that can
  > fail.**

  ⛔ **THE MEMBERSHIP IS THE GUARD, WHICH IS WHY IT IS A TABLE AND NOT A DERIVATION AT READ TIME.**
  *`sayToRoom` is `insert … select … where exists (a row saying you are in this room)`, so a member
  who is not in it does not get a refusal from the application — they get zero rows.* **A guard has
  to be a row; a derivation is something a caller can be given the wrong answer about.**

  ✅ **AND THE ROW CLAIMS THE KEYS `D2` ROUTED TO IT:** *a message's author, its job and its project ·
  a room's venture, project and society · and the 265 memberships the record STORES.* ⚑ **The venture
  rooms stay derived — `D2` classed them COMPUTED and no foreign key can constrain a derived set** —
  and the seeded rows are the derivation's answer at seed time, said here rather than discovered.

  > ⛔ **THREE FAULTS, AND TWO OF THEM WERE MINE IN THE SAME STATEMENT.**
  > - **`insert … select $1, $2, …` CANNOT INFER A PARAMETER'S TYPE**, so Postgres answered *"could
  >   not determine data type of parameter $1"* and the act returned its generic refusal. **Every
  >   parameter in a select list is cast now** — the insert-select is worth it, because it is what
  >   puts the membership check INSIDE the statement.
  > - **AND THE ARGUMENTS WERE IN THE SENTENCE'S ORDER RATHER THAN THE STATEMENT'S** — `$3` is the
  >   author and `$6` is the room. *Postgres said so exactly: **invalid input syntax for type uuid:
  >   "th-0"**.*
  > - ⛔ **AND ONE IN `G3`, FOUND BY `life` GOING RED ON A GREEN TREE: a tick that is already there is
  >   not a refusal.** *`SC-0108` carried a seeded issuer approval, so the issuer's insert hit `on
  >   conflict do nothing`, returned no rows, and the act refused — **leaving a job with two ticks
  >   sitting at `delivered`**.* **The guard is still the insert's `where`; the act now asks which of
  >   the two silences it was.**

  ⚑ **AND `life` WAS FLAKY BEFORE IT WAS WRONG.** *It slept 400ms for a confirmation panel and passed
  three runs before failing on the fourth.* **A gate that is flaky is a gate whose green means
  nothing** — it waits for the control now, not for a number.

  ⚑ **ONE THING NAMED RATHER THAN FAKED: THE READ MARK.** *`readUpTo` in the record is keyed
  `{ [ME]: … }`, like everything else `D4` named.* **A room reads as read to the instant it was
  opened, and anything written after that is new** — because an inbox calling 148 seeded messages
  unread for a member who arrived a minute ago is `E5`'s figure-computed-from-nothing. *A real read
  mark is a row somebody writes, and it is not this round's.*

  **THE END.** A direct message sends and is still there tomorrow. A reply, a quote and a follow all
  leave the browser. **`§FOUR-G`'s four questions — how you message, how you post, how you reply, how
  you ask a specific person to fill a brick before any work exists — all have an answer that writes.**

  **WHAT EXISTS.** The Inbox models **27 rooms, 265 memberships and 148 messages**, and a venture
  room's membership is **computed from who holds the bricks.** ⛔ **So the shape is built and nothing
  can add to it.** *`§FOUR-G` is the law that says a world which cannot answer these four is
  INCOMPLETE regardless of how good its record is — and it has been incomplete since it was written.*

  **⚑ AND THE COMPUTED MEMBERSHIP IS A DESIGN CONSTRAINT, NOT A BUG.** A venture room's members are
  derived. **A message written into a derived room must still be there when the derivation changes** —
  *which is the question this row must answer rather than discover.*

  > # ⛔ **AND THE CHECKER I FIRST WROTE FOR THIS ROW WAS SATISFIED BY THE DEFECT.**
  > *"Two members, two browsers: A sends, B sees it."* **DRIVEN: `content.ts:667` is
  > `const parties = [ME, otherHandle]` and every room's read state is keyed `{ [ME]: … }`.** ⛔ **The
  > 27 rooms are ONE member's rooms, generated once at module load — so both signed-in members are
  > looking at the SAME room, and "B sees it" passes because they share a surface rather than because
  > anything was addressed to anybody.** ⚑ *`R21`'s `D4` states this boundary in its own words — "it
  > shows them Ines's record with their name on the rail" — and this row did not acknowledge it.*
  >
  > **SO THE CHECKER GAINS THE ASSERTION THAT CAN FAIL: a THIRD signed-in member who is not in the
  > room does NOT see the message.** *Driven to fail first against today's build, where they would.*

  **AND THIS ROW CLAIMS THE KEYS `D2` ROUTED TO IT:** a message's author, its job and its project; a
  room's venture, project and society; and **the non-computed half of the 265 memberships** — *the
  venture rooms stay derived, which `D2` classed as COMPUTED and which no foreign key can constrain.*

  **THE CHECKER.** Two members, two browsers: A sends, B sees it, B replies, A sees the reply, both
  reload, both still there — **and a third member sees none of it.** **Driven to fail first** against
  today's build, where the third member sees everything.

- [x] **G5 · POSTING A BRICK IS A REAL ACT, AND THE MARKET SEES IT**

  ✅ **CLOSED. @ravi posts from the Workshop, the desk names the row it wrote — `PR-1347` — and @bea
  finds it in the Market's open lens and reads @ravi as its issuer.** *`npm run walk` is **thirty**
  links.*

  ⛔ **THE CENTRAL ACT OF THIS ENTIRE PRODUCT WAS `onClick={() => setPosted(true)}` — A BOOLEAN.**
  *Driven for the brief: pressing it left `localStorage` at zero keys, the desk collapsed into a green
  pill, and after a reload the pill was gone.* **This gate is the first time in the product's life
  that posting a job has been driven at all.**

  ⛔ **THE CODE IS MINTED INSIDE THE STATEMENT, FROM THE TABLE'S OWN MAX.** *`PR-0346` is the key
  everything points at, and two members posting in the same second must not mint the same one.*
  **`max(the numeric tail) + 7` in the same insert is the database deciding** — and seven is the
  record's own step, so a posted code sits in the same series as every other.

  > ⛔ **ONE MISSING CHARACTER, TWO FAULTS, AND THE GATE CAUGHT BOTH IN ONE LINE.** *The first version
  > concatenated `PR` with `1305` and wrote **PR1305** — which also broke the `LIKE` that finds the
  > max, so the next job in the same field minted the same number and the insert collided.* **Three
  > malformed rows were written and then removed**, because a code the product cannot parse is a
  > defect from five minutes ago rather than history.
  > ⚑ *And a backtick inside a comment inside a template literal ends the literal — round 21 paid for
  > that once in `db/posts.ts` and this round paid for it again.*

  ⛔ **A PRICE OF ZERO IS NOT A MISSING PRICE, AND THE WORKSHOP ALREADY SAID SO.** *Its own callout:
  "N rows have no price, because their type has settled under three times. **They can still be
  posted — the market will price them.**"* **An act that refused those would be refusing what the
  surface beside it promises** — so a NEGATIVE price is refused and an unpriced job says on the job
  itself that the market prices it.

  ⛔ **AND `/make` WAS READING `ME`, WHICH IS THE THIRD SURFACE IN THIS ROUND TO DO IT.** *The plan
  limit, the refusals, the acceptance defaults and the frozen sum were all the protagonist's — so an
  operator signing in met a standard member's cap on their own Workshop, and the post control was
  disabled for somebody the rule allows.* ✅ **It reads the session now**, like `/brick` in `G3`.

  ⚑ **AND A POSTED JOB JOINS `BRICKS`, WHICH IS THE OPPOSITE OF `E2`'s RULING AND DELIBERATELY SO.**
  *A member who has done nothing is resolvable and NOT in the derived population; **a posted job IS
  the population** — "somebody else finds it in the Market" is the row's own sentence.*

  ⚑ **NO MONEY MOVES.** *`R26` owns escrow. The price is stated, nothing is held, and the desk says
  so where the old copy said "committed".*

  **THE END.** A member posts a job from the Workshop and **somebody else finds it in the Market.**

  **THE DEFECT, DRIVEN.** `MakeDesk.tsx:412` — the central act of this entire product — is
  `onClick={() => setPosted(true)}`. **A boolean.** *Driven earlier today: clicking it left
  `localStorage` at zero keys, the desk collapsed into a green "Posted —" pill, and after a reload the
  pill was gone. Nothing was written, nothing reached the market, nobody was told.*

  **WHAT A POSTED JOB CARRIES, ALL OF IT ALREADY TYPED:** a code, an issuer, a domain and type, its
  consideration with each part's payment timing, its ordered acceptance criteria, a jurisdiction, a
  deadline, and whether it is transferable. ⛔ **No money moves in this round** — *`R26` owns escrow,
  and a job may be posted with its consideration STATED and nothing held.* **Say so on the surface.**

  **THE CHECKER.** Post a job as member A; find it in the Market as member B; open it; see A as the
  issuer. **Driven to fail first** by posting with a thin type and asserting the refusal the Workshop
  already gives for price is given here too.

- [x] **G6 · THE STUDIO'S ACTS WORK, AND THE PROJECT MOVES**

  ✅ **CLOSED. `npm run studio` takes a job FROM THE STUDIO as a member who is a stranger to the
  project, and asserts the chart drew its bar, the band moved, the taker appears under *Who is on
  it*, and `W6`'s identity holds before and after.** *`npm run walk` is **thirty-one** links.*

  ✅ **THE FIVE ACTS ARE WIRED AND THEY ARE THE VIEWER'S.** *`Acts` took `actsOn(bricks)` with no
  argument, so every member saw the protagonist's controls — the third surface in this round to have
  done it. The hero control of the whole Studio passed `records=`: "nothing has moved yet", on the one
  surface `BRIEF-19` built the act computation for.*

  > # ⛔ **THE ROW'S REAL DEFECT WAS NOT THE MISSING BUTTON. WIRING `Acts` WAS AN AFTERNOON.**
  > *Then the act landed, the state changed in the database — and the page was IDENTICAL. Every figure
  > on a Gantt row hangs off `claimedAt`, and the overlay wrote `state` and `holder` and nothing else.*
  > ✅ **`db/jobs.ts` carries the moment now, clamped to `NOW`** — round twenty's clock rule from the
  > other side: `moved_at` is the wall clock and this product's present is not, so an unclamped stamp
  > puts the claim in the chart's future and `ran` comes back negative.
  > ⚑ **And `gantt.ts` drops a zero-length span from the pooled record**, so the overlay cannot walk
  > the percentiles the chart quotes. *Driven first: 1,341 pairs, 0 of them zero-length.*

  > # ⛔ **AND UNDER THAT, TWO FAULTS THAT HAD MADE EVERY WRITE IN THIS ROUND INVISIBLE.**
  > **① `G5` APPENDED `alter table jobs add column visibility` TO `0011_posted.sql`, WHICH `G5` HAD
  > ALREADY RUN.** *A migration is recorded by VERSION: a file that has run never runs again, and
  > everything added to it afterwards is dead text.* **The column did not exist, the overlay's
  > `select` named it, and every read of the jobs table threw** — while the product served perfect
  > pages from the generated record. ✅ `0012_visibility.sql` is its own file and says why.
  > **② AND IT WAS SILENT BECAUSE `hydrateJobs` CAUGHT THE ERROR AND DISCARDED IT.** ✅ *That `catch`
  > names what it swallowed now. `FOUND-NOT-FIXED` has said twice that a silent fallback is a bug
  > with a press release; this is the third.*
  > ⛔ **THE CACHE WAS THE THIRD.** *`globalThis` is right for a cached VALUE and exactly half an
  > answer for a MUTATION — see `INVENTED.md`.* ✅ `lib/db/overlay.ts` is the one home for both halves
  > and `db/members.ts` takes it too.

  ✅ **`W6` IS ASSERTED RATHER THAN ASSERTED-ABOUT: the page's committed total and the Studio's three
  figures are one equation, read off `data-gbp`.** ⛔ *NOT `data-figure` — that attribute already
  means "what this element SHOWS" to `at-rest` rule C, and putting the exact pounds there turned
  three honest figures into six findings. One contract per attribute.*

  ✅ **AND A PRESS MOVES WHAT ITS LABEL PROMISES.** *"Take one of the 3 that are open" took all
  three. `lib/acts.ts` `moves` is the fix and `INVENTED.md` carries the reasoning.*

  ⚑ **ONE CONTRACT ROW MOVED AND IT IS NAMED: `SCREENS.md` may declare `a money figure` where any
  member's act can move the value.** *`/money/held` declared `£346k` and rendered `£2.08m`, and
  nothing was wrong — thirty-two accumulated writes became visible the moment the overlay worked.*
  **A contract that goes red when the product works correctly is worse than no contract.** Two rows
  use it, both `positionOf(ME)` totals, and `scripts/job.mjs` carries the rule.

  **THE END.** The five acts the Studio offers change the project. **The Gantt redraws from what
  changed.**

  **THE DEFECT.** Driven: the Studio's whole stack carries **0 `onAct` callbacks, 0 API routes and 0
  server actions.** *Its reads are the most connected thing in the product — it already pulls the
  Gantt, the settlements, the rooms and standing. Its writes do not exist.*

  ⚑ **AND ROUND 20B JUST JOINED IT TO THE WORKSHOP AS PANTARA STUDIO**, so this row lands on a surface
  a member can now actually reach — *which it could not, a day ago.*

  **THE CHECKER.** Change a project through the Studio and assert the Gantt's own figures move with
  it, **asserted by a gate rather than by looking.** The project page and the Studio must print the
  same committed total — *the rule `W6` already established.*

- [x] **G7 · WHAT STILL CANNOT ACT SAYS SO — AND THE COUNT ONLY EVER GOES DOWN**

  ✅ **CLOSED. `npm run act` prints `40 controls: 13 WRITE · 27 DECLARE THEY DO NOT`, names every one
  of the twenty-seven with the row it points at, and FAILS if that number rises.** *`npm run walk` is
  **thirty-two** links.* ⚑ **The round opened at 4 and 36.**

  ✅ **THE CENSUS IS A RATCHET, NOT A PRINTOUT.** *A count nobody compares to anything is a number.*
  `CEILING` in `scripts/act.mjs` may be LOWERED by the commit that wires an act — the diff on that
  line is the commit saying so — **and may not be raised.** ⛔ *The whole of this round exists because
  thirty-six controls reading "nothing has moved yet" accumulated without anybody counting.*

  ✅ **DRIVEN TO FAIL THREE WAYS, ON A STRING RATHER THAN ON THE TREE:** a control declaring nothing ·
  one declaring two · and the ratchet's own predicate with the ceiling one below today's count.
  ⚑ *"Never neither and never both" is TWO claims, and a selftest proving one proves half a rule.*
  ⛔ *`npm run red` refuses to start on a dirty tree for the reason this one injures a string: a gate
  that edits `src` to prove itself is a gate that can leave `src` edited.*

  ✅ **AND THE CENSUS FOUND TWO MORE IN THE WRITING — both were acts this round had already built,
  still declaring they changed nothing.** *`/venture/[id]`'s hero is the same `firstAct` the Studio's
  is, and `/brick`'s "Re-scope it outward" is `rescopeJob`, which the Studio had been pressing for an
  hour.* ⛔ **One act with two answers depending on which door you came through.**

  > # ⛔ **AND THE ROW'S OWN PREMISE IS REFUTED RATHER THAN PASSED OVER.**
  > *It names three families as the deliberate remainder — money (`R26`), verification (`R27`), the
  > flow engine.* **Driven: that is two controls, not twenty-seven.** *Calls, society membership,
  > re-cutting, the Engine's scan, Trust & Safety and an introduction are also unwired and none of
  > them is any of the three.* ✅ **`FOUND-NOT-FIXED.md` carries all twenty-seven in nine families,
  > each with what it would actually take and the condition it waits on** — and the two that name no
  > round at all are marked as the ones a future round may simply take.

  **THE END.** Every act in the product either writes, or declares that it does not. **No third
  case** — and the number declaring is a figure a gate prints, so it can be watched falling.

  **THE MECHANISM EXISTS AND MUST NOT BE REINVENTED.** `records` already renders *"nothing has moved
  yet"*, thirty-six times. ⛔ **Do not write a second way of saying the same thing.**

  **AND THE ACTS THIS ROUND DELIBERATELY LEAVES UNWIRED, NAMED SO THEIR ABSENCE IS A DECISION:**
  anything that moves money (`R26`) · anything gated on verification (`R27`) · the flow engine, which
  needs a job queue nothing else needs.

  **THE CHECKER.** A gate: every `<ActBtn>` passes `onAct` or `records`, never neither and never both,
  **and it prints the two counts.** **Driven to fail first** by adding one that passes neither.

---

## ② WHAT THIS ROUND DOES NOT DO

**No money, no KYC, no decomposition.** *`R24` is the Analyst and the cutter; `R26` is escrow; `R27`
is the gate.* **And it does not deploy — he deploys.**

## ③ THE DISSENT

**One, about size.** This is the largest round in the plan: seven rows, seventeen surfaces, forty
acts. **Every previous round of this shape has had its faults at the SEAMS between rows** — ten of
them across five cold reads of `BRIEF-21`. ⚑ **So `G1` and `G2` must land and be driven BEFORE `G3`
onward begin**, and if the seam is not clean, the right answer is to stop after `G2` and say so
rather than fan out onto a bad foundation. **A round that fans out from a broken seam fails forty
times instead of once.**

---

## § AUDIT

<!-- nothing appended yet — this brief is not live -->
