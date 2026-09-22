# ROUND TWENTY — THE WORKSHOP, THE STUDIO, AND THE GANTT HE ASKED FOR

✅ **LIVE from 2026-09-22.** *`BRIEF-19` closed 9 of 10; its `S3` — the Workroom — is still his.*

> ⛔ **A LINE IS NOT A STOPPING POINT. THIS FILE FINISHING IS.**
>
> ⚑ **IF YOU COMPACT MID-ROUND: the `SessionStart` hook re-prints this brief, its tick counts and the
> tree state on every start, resume AND compaction — it stores nothing and re-derives all of it. Read
> what it prints, then `git log --oneline -8` and `git status --short`. Never work from a summary.**

> **THE LIFT SENTENCE.** *Your project page says one job lands on 2 October and, a thousand pixels
> above, that the same job cannot start until another one closes on 19 October — both sentences are
> on the screen today, and the reason nobody can see the contradiction is that the page draws ORDER
> in one place and TIME in another and never puts them on one axis; a Gantt is those two sections
> merged, and you were right to ask for it.*

**Round:** THE WORKSHOP AND THE STUDIO — where you post a brick, post a block, or open a studio to
oversee a project you already have. **Now carrying the Gantt and the delay chain as first-class rows.**
**Tree:** derived, never typed — the newest-commit sibling of `~/pantara-promptdesk` that is a
product tree. Driven today at `4bb2e57`.
**Status:** DRAFT, revision 2. **Nothing here is marked live. Nothing was written into the product tree.**

---

## ⓪ THE FOUR THINGS THAT CHANGE THE COMMISSION

**① YOUR WORD NAMES A BUILT PLACE.** The Workshop is not missing. `src/lib/surfaces.ts:30` names
`/make` *"The Workshop"*, and the running product serves `<title>The Workshop · Pantara</title>`.
There is no `/workshop` route and there must not be one: a second slug creates a second Workshop and
orphans the nine links pointing at the first.

**② A STUDIO IS ALSO BUILT, FROM YOUR OWN SENTENCE.** `src/components/Studio.tsx` is 247 lines,
mounted at `src/app/block/[id]/page.tsx:317`, and already renders the money in three kinds, an
expected finish, and the people with their standing. **So "the gant chart could also be here in the
studio" costs no new place.** It lands in a component that exists, in a slot that exists.

**③ SO THE REASON YOU HAVE SEEN NEITHER IS MECHANICAL, NOT A CRAFT FAILURE.**

| | inbound links from the rest of the product | in the rail |
|---|---:|---|
| `/make` — **The Workshop** | **9** href call sites across 7 files | ⛔ **no** |
| `/projects` — the project index | ⛔ **ZERO** | yes, the fourth tile |

**The half you can reach is not in the rail. The half in the rail is reachable from nowhere.** That
is the whole explanation, it is free to fix, and it is row **W1**.

**④ ⛔ AND THE RULING AGAINST THE GANTT IS REVERSED. You overruled it and you were right.**
The previous revision of this brief refused a Gantt because the `deadline` field contradicts the
dependency graph. **That was an argument against drawing a DEADLINE, and I let it become an argument
against drawing TIME.** You did not ask for deadlines. You asked for *approximate*, and the record
carries approximate in a form the deadline field never could — **what actually happened, 1,341 times.**

---

## ① THE GANTT — THE RULING IS REVERSED, AND HERE IS WHAT PAID FOR IT

**The sentence the last revision got wrong, and the one that replaces it:**

> ~~*A calendar Gantt would draw roughly half its arrows running backwards on the day it shipped.*~~
> ⛔ **That is true of a chart drawn from `deadline`, and it is the reason `deadline` is not the
> axis. It says nothing about a chart drawn from `claimedAt` and `deliveredAt` — which is the only
> pair of fields in this record that describes work that actually happened.**

**THE THREE FACTS THAT MAKE IT HONEST, ALL DRIVEN BY ME TODAY:**

| | driven |
|---|---|
| **A real start and a real finish exist** | **1,341 of 1,470** jobs carry BOTH a `claimedAt` and a `deliveredAt` |
| **The spread is real, and it is why a bar must be a BAND** | pooled duration **p25 17 · median 30 · p75 44** days — **the quarter-to-three-quarter spread is 2.6×**, min 3, max 60 |
| **"What is holding up what" is a declared relation, not an invention** | **189** `dependsOn` edges across **164** jobs · **0 dangling, 0 cycles** · **146 of 189 sit inside one project** |

**SO THE LAW, AND IT IS THE ONE THING ABOUT THIS CHART THAT IS NOT NEGOTIABLE:**

> # ⛔ **A BAR DRAWN AS A SINGLE LINE IS A LIE HERE.**
> **It hides a 2.6× spread and converts an estimate into a promise. Every estimated length ships as a
> BRACKET carrying its range AND where the range came from — *"30 days typical, usually 17 to 44,
> from 1,341 finished jobs"* — so you can argue with it. A number you cannot argue with is not a
> measurement, it is a claim.**

**AND THE THING THE CHART CAN SAY THAT NOTHING ELSE ON THE SURFACE CAN.** Your project page prints an
expected finish computed as *the furthest deadline still standing* (`src/components/Studio.tsx:78`).
Driven against the record's own forward pass, on the pooled median plus the record's own 6-day claim
lag and 7-day sign-off lag:

| project | the page prints | the record computes | gap |
|---|---|---|---:|
| `BL-0208` | +37d — 19 Oct 26 | +179d — 10 Mar 27 | **+142d** |
| `BL-0130` | +36d — 18 Oct 26 | +136d — 26 Jan 27 | **+100d** |
| `BL-0299` | +51d — 02 Nov 26 | +136d — 26 Jan 27 | **+85d** |
| `BL-0312` | ⛔ **−140d — 25 Apr 26, a date already 140 days in the past, served as an "expected finish"** | +7d | — |

**21 of the 22 projects with open work land later than the date their own page prints.**

> ⚑ **AND I AM GOING TO TELL YOU WHY THAT NUMBER IS NOT 21.** Four honest passes have now run a
> forward schedule over this record this week and returned **12 of 22 · 18 of 22 · 18 of 20 · 21 of
> 22**, because each made a different defensible choice about returned jobs, thin kinds and sign-off
> lag. **Every pass agrees on the DIRECTION and none agrees on the SIZE.** That disagreement is not
> an embarrassment to hide — **it is the exact reason the finish ships as a band with its method
> named, and never as a date.** A single line through the middle of four passes six weeks apart is a
> multi-week lie wearing the costume of a fact.

---

## ② WHAT AN ATTACK BROKE — AND THEREFORE WHAT DOES NOT SHIP AS DESIGNED

**⛔ Four adversarial passes were run over the Gantt design. Three of its load-bearing arguments did
not survive. Each is named here with what replaced it, because a broken argument that ships quietly
is how a week dies.**

### ⛔ BREAK 1 — THE BAND IS DRAWN FROM THE POOLED RECORD, NOT PER KIND OF WORK. THIS IS THE BIG ONE.

**The design's own central claim was *"the spread is WIDE between kinds of work — roughly 2.2× —
and that is the central design fact."* I ran a permutation test on it and it is not true.**

| what I ran | result |
|---|---|
| Per-kind median duration range, archive population (one generator, n=1,179, 38 kinds at n≥9) | observed **23 days** |
| The same statistic with the kind labels **shuffled**, 4,000 times | null median **23 days**, p95 29.5 |
| | ⛔ **p = 0.533** |

**The kind label carries no information about duration.** `src/lib/seed.ts:727` draws every archive
job's duration as `claimedAt + int(rr, 4, 60) * DAY` and `:530` draws the live loop's as
`+ int(rr, 3, 40) * DAY` — **neither reads `typeCode`.** The apparent significance on the full set
(p = 0.004) is a mixture artifact: it measures **which of the two generators made the job**, not what
kind of work it is.

**WHAT THIS COSTS, AS A NUMBER, SO YOU CAN SEE IT IS SMALL:** across the 31 live held jobs whose kind
has five or more finished examples, a per-kind p75 bar and a single pooled p75 bar **disagree on
exactly one row** (`SC-0171`). The whole apparatus — 44 type pools, two confidence floors, a tick-only
tier and a named refusal voice — **buys one verdict in thirty-one.**

> **SO: the bracket is drawn from the pooled record — 17 / 30 / 44 over n = 1,341 — and the three-tier
> per-kind apparatus is deleted. The reader loses nothing they can see. What they stop being told is
> a thing the record cannot support: *"from 128 finished jobs of this kind"* is a false receipt when
> the kind label is indistinguishable from a coin flip.** ⚑ **The BAND survives untouched. Only its
> POOL changed.** The 2.6× spread that justifies drawing a range is real; it is simply a property of
> the work, not of the kind.

### ⛔ BREAK 2 — THE FIRST-SECOND-THIRD WAS WRITTEN AGAINST THE BEST CASE AND IS FALSE ON THE MEDIAN ONE.

The design promised *"FIRST — one bar is thicker than every other bar and it touches the red line."*
**Driven, per project, across all 24:**

| | driven |
|---|---:|
| Live rows per project | min **0** · median **2.5** · max **5** · 61 in total |
| Live rows that were **never claimed** — so they carry no fact bar at all | ⛔ **37 of 61 (61%)** |
| Projects with **any** marked row | 15 of 24 · ⛔ **9 have none** |
| The **most** marked rows in **any** project in the record | ⛔ **2** |
| Projects with zero live rows — the chart does not render | **BL-0325, BL-0338** |

**On the median project the promised first object does not exist.** The chart there is one dark bar,
a few start ticks, and a rule. **So the first-second-third is re-written for the modal case, and the
modal case is the one that must be rendered before anything is marked.**

### ⛔ BREAK 3 — RANK, NEVER PAINT — BUT THE STATED REASON WAS FALSE AND IS REPLACED.

The design justified never colouring lateness with *"71% of live held jobs are past their own p75, so
a red bar would make two thirds of every board red."* **That is a whole-record figure and the chart is
a per-project surface. The most marked rows in any project is TWO.** Colour would have been
affordable; the reason was measured on the wrong population.

> **The answer is unchanged and the argument is replaced with the product's own ruling:
> `src/lib/bands.ts` — *"this product does not spend colour on time any more than it spends colour on
> up and down — urgency is WEIGHT."* A ruling outranks a population.**

### ⛔ BREAK 4 — THE NOW RULE MAY NOT BE PERSIMMON, AND NO BAR MAY CARRY A DOMAIN HUE.

**Driven in `src/app/globals.css`:**

| | |
|---|---|
| `--color-brand` (line 10) | `#ff4d2e` |
| `--color-held` (line 57) | `#ff4d2e` — ⛔ **byte-identical** |
| `--color-d-tk` | `#f0a020` = `--color-delivered` |
| `--color-d-sc` | `#e02b54` = `--color-disputed` |
| `--color-d-cm` | `#5f7392` = `--color-open` |

**Drawing "today" in brand would draw it in the product's own colour for *a job somebody is holding*,
on a chart whose subject is held jobs running long.** And painting bars by domain would render a
Tokenomics job in exactly the colour this product uses for *delivered*.
**NOW is one full-ink vertical. It is the only full-ink vertical on the surface and it needs no
colour to win. Bars carry no hue at all.**

### THE REST OF THE KILL TABLE, CARRIED FORWARD FROM REVISION 1 AND STILL STANDING

| killed | why, driven | what ships instead |
|---|---|---|
| **A bar drawn `postedAt → deadline`, or any calendar axis built on `deadline`** | 88 of 189 links have the dependent due on or before the job it waits on; **1,336 of 1,470 deadlines are already past** | **W4** — the axis is built from `claimedAt`/`deliveredAt`; the deadline is a mark, never the axis |
| **A single projected finish date** | four passes spread six weeks | **W4** — a band, computed by ONE shared function |
| **"On track" read off the project's target** | 24 of 24 targets are the max of their own jobs' deadlines; 0 of 22 can ever be late | **W4** takes that exact slot. Subtraction first |
| **A notification tray, bell, badge, weekly digest** | the only seen-marker has 7 references and **0 assignments**, and the clock is frozen | **W3 / W12** — standing facts on the object, no tray |
| **A "seen" mark / "new since you were here"** | no read-state is written and this round does not write one | a **date**, never a count |
| **Percent complete, burndown, velocity, momentum** | a job has eight discrete states and nothing partial; there is no field to derive a fraction from | **the position of NOW against the bracket IS the progress**, and it is a reading rather than an invented fraction |
| **A per-person capacity meter** | the cap is 12 and the signed-in member holds **9** — the gauge renders empty on ~55 of 56 rows | **W10** — the refusal at the point of action |
| **A `/workshop` route, a seventh rail tile, any label reading "Studio"** | the slug is already `make`; "Pantara Studio" is already a priced service tier | **W1** — the Workshop takes a slot that exists |
| **Every amplitude floor quoted against `#0B0C0E` or the mint** | ⛔ **both appear ZERO times in this product.** It ships on paper | every floor re-derived on **paper**, in-session, at 1440 |

> ⛔ **AND THE KILL THAT MATTERS MOST IS STILL THE ONE NOBODY COMMITTED: SHIPPING EVERYTHING.** Ten
> lenses have now produced roughly sixty proposals over this surface and nobody summed them. Shipped
> together they put a driven median of ~26 added marks on a page that holds seven jobs and four
> people — and the **worst** page would be the one with the least to say. **Thirteen rows ship. The
> project page's section count does not rise.**

---

## ③ THE ROWS

*Each row names THE END — what must be true when it closes — never the construction. Each names the
checker that proves it, or says plainly that only your eye can.*

### ⛔ THE PREMISE TEST, RUN ON EVERY ROW BEFORE IT WAS WRITTEN

**One question asked of each: *could a builder execute this correctly even if my reasoning about the
mechanism turned out to be wrong?*** A row that fails this names a fix rather than an end, and a fix
decides the answer before the measurement.

| row | the premise it rests on | if that premise is FALSE |
|---|---|---|
| **W1** | the Workshop is unreachable from the rail | ✅ row survives — the end is *"one press from anywhere"*, however it is wired |
| **W2** | making and overseeing belong on one surface | ✅ survives — the end is *"nothing navigates between the two"* |
| **W3** | £178,900 inside projects is frozen behind unpressed signatures | ⛔ **row dies with it.** The figure is the row. **Re-driven today: it holds** |
| **W4** | the record supports an approximate duration | ⛔ **row dies with it.** Re-driven today: 1,341 jobs, pooled 17/30/44. **It holds — but the PER-KIND version did not, and that half is deleted** |
| **W5** | `WEEK_PER_JOB = 2.2` understates the record | ✅ survives — the end is *"the quoted duration equals the record's own"*, whatever the constant was |
| **W6** | two files hold two models of one project's money | ✅ survives — the end is *"one function answers it"*, true even if they currently agree |
| **W7** | ready jobs are mispriced and never repriced | ⛔ **partly dies.** The 9-ready / 0-repriced counts are the row. Re-driven and holding |
| **W8** | 17 of 27 stones have nobody holding the job | ✅ survives — the end is *"it says when the blocker is an empty seat"*, at any ratio |
| **W9** | 59% of holders refuse being tagged in | ✅ survives — the end is *"you can only be shown people you may actually ask"* |
| **W10** | standing intervals span 8 to 65 points | ✅ survives — the end is *"confidence renders as a width"*, at any spread |
| **W11** | 4 of 24 projects have a room | ✅ survives — the end is *"every team can speak"* |
| **W12** | a late job is detectable from the record without the deadline field | ⛔ **row dies with it.** Re-driven today: the bar is derived from 1,341 finished jobs and selects itself |
| **W13** | late work and late approval are different shapes | ✅ survives — and it is the most robust premise here: **work duration has a 60-day tail, approval wait ends at 14 with none** |

- [x] **W1 · THE WORKSHOP IS REACHABLE FROM THE RAIL, AND EVERY ROOM IN IT HAS A NAME**

  ✅ **CLOSED, AND IT WAS TWO FAULTS RATHER THAN ONE.** *`npm run reach --places` 22 of 22 at one
  press, `/make` and `/projects` BOTH · `npm run loop` 140 of 140 · `npm run job` 35 of 35.*

  ⛔ **① THE RAIL SLOT SWAPPED AND THE RAIL STAYED AT SIX.** `DEFAULT_RAIL` is
  `["", "market", "work", "make", "inbox", "wire"]`. *No link rewrites — `/projects` is referenced
  from nowhere outside its own directory. No new tile. And the colour fixed itself: `palette.ts` has
  a `make` hue and **no `projects` key**, so the tile that fell back to the front page's Persimmon now
  takes the Workshop's own Umber.* ⚑ **The index does not die and the old path keeps serving** —
  `readRail()` returns the STORED rail whenever one exists, so anybody who has ever touched the pin
  control still has `projects` in their own browser, and `reach` confirms it is still one press away.

  ⚑ **THE BRIEF SAID `/make` HAS 9 CALL SITES ACROSS 7 FILES. IT IS 20 ACROSS 14** — refuted in
  place, and it makes the row's case stronger:
  `grep -rn '"/make\|'"'"'/make\|\`/make' src --include='*.tsx' --include='*.ts' | grep -v '^src/app/make/'`

  ⛔ **② AND THE BRIEF'S OTHER PREMISE IS STALE — BUT THE FAULT IT POINTS AT IS REAL AND TWELVE TIMES
  BIGGER.** *"The project page serves a bare `<title>Pantara</title>`" is FALSE: `/projects` has
  served `My Projects · Pantara` since round eighteen's `pageMeta`.* ⚑ **WHAT IS TRUE IS THAT EVERY
  DYNAMIC ROUTE IN THE TREE SERVED `<title>Pantara</title>` — twelve of twelve.** *Driven:
  `/block/BL-0104`, `/block/BL-0299` and `/venture/ostium` were three identical browser tabs, and the
  member with the most work in the record is in seventeen projects.* **That IS the row's own sentence
  — *"four open projects are four browser tabs you can tell apart"* — and only `/evidence/[market]`
  had ever been given a name, in round twelve, because that walk ends there and somebody was looking.**

  ✅ **`lib/surfaces.ts` `roomMeta` — and the NAME COMES FIRST, which is the opposite of what a tab
  usually does.** *A strip of seventeen entries reading "Pantara · …" truncates to seventeen copies of
  one word.* **All twelve named:**

      Delivery layer to mainnet · The Workshop · Pantara
      Settlement core with partial-fill accounting · The Market · Pantara
      Bea Whitmore · A record · Pantara
      Lucía Fernández-Ortiz · What is open between you · Pantara
      A call about Quiet Capital · The Workroom · Pantara

  ⛔ **AND TWO OF THEM NEEDED THE PLACE'S NAME OVERRIDDEN, WHICH IS A FAULT A TAB MAKES WORSE THAN NO
  TAB AT ALL:** *`record`'s surface name is **"My Record"**, and that is a lie above somebody else's
  record; a pair page is not the Inbox even though it is reached from one.* **A tab that misnames
  where you are is worse than one that says nothing**, so `roomMeta` takes an explicit `where`.
  ⚑ *And the call's subject is an ID: `A call about pellucid` is a society's key. Resolved by kind —
  `A call about Pellucid`.*

  **THE END.** From any page, the Workshop is one press away, and a member who has never opened a
  project can reach one without knowing a URL. Four open projects are four browser tabs you can tell
  apart.

  **THE DECISION, AND IT IS THE CHEAPEST IN THE PRODUCT.** The Workshop takes the rail slot the
  project index already holds. **The rail stays at six** — no new tile, no new clutter. The index
  does not die; it becomes the Workshop's lower half (row W2).

  **WHAT IT COSTS, STATED RATHER THAN HIDDEN:**
  - **Zero link rewrites.** `grep -rn '/projects' src` outside its own directory returns **nothing**.
  - **No claim thins.** `src/lib/surfaces.ts:60` already declares that row `objectives: 0`.
  - **One redirect is mandatory, not tidy.** `src/lib/rail.ts:20-28` returns the STORED rail when one
    exists, so anyone who has ever touched the pin control still has `projects` in their own browser.
    The old path keeps serving.
  - **One missing colour.** `src/lib/palette.ts` has 23 surface hues and **no `projects` key**, so the
    tile currently falls back to the front page's Persimmon while the page hardcodes the Workshop's
    Umber. The swap ends that split rather than patching it.
  - **The project page serves a bare `<title>Pantara</title>` today.** Fixed in the same act via
    `src/lib/surfaces.ts` page metadata, which exists precisely to stop this.

  **THE CHECKER:** `npm run reach` — its own header is *"can the founder get there by clicking",*
  written after this exact fault happened four times. Plus `npm run loop`, which proves every door out
  returns in one press. **If `reach` passes and you still cannot find it, your eye wins.**

- [x] **W2 · THE WORKSHOP IS ONE SURFACE: A BENCH AND A FLOOR, WITH NO TAB ROW**

  ✅ **CLOSED. The tab row is gone; the bench is the top, the floor is the bottom, and nothing
  navigates between them.** *`npm run job` 35 of 35 · `dead` clean · `vars` clean.*

  ⛔ **THE FLOOR SHOWED 18% OF ITSELF.** *The Workshop rendered `myBlocks().owned` and nothing else.
  Driven for `ines`: **2 owned, 9 holding.*** **A workspace that omits every project somebody else
  runs is a workspace for people who run projects, and the record says most members are in projects
  they do not run.** ✅ `lib/blocks.ts` `floorFor` returns both, sorted by whose move it is.

  ⚑ **AND ALL THREE ARRIVAL FIGURES IN THIS ROW ARE WRONG — driven across all 65 members, and every
  correction makes the SMALL arrivals matter more, not less:**

  | | this row said | driven |
  |---|---|---|
  | in no project | 1 | **8** |
  | in exactly one | 3 | **27 — forty-two per cent** |
  | the rest | 2–17 | **2–11**, and exactly ONE member is in 11 |

  **So "open the only one inline" is the COMMON arrival, not the rare one**, and the empty arrival is
  eight times more of the product than the row thought. *Both are built and both say something rather
  than nothing: one project opens with its acts; no project gets the sentence that the bench above is
  the answer.* ⛔ **Neither could be DRIVEN in a browser — `ME` is a seed constant and the signed-in
  account is `ines`, who is in eleven. The code path is exercised by `floorFor` on `callum` (none) and
  `tomasl` (one); the RENDER is not, and this says so rather than claiming a screenshot.**

  ✅ **THE ONE LINE PER ROW IS WHEN IT LAST MOVED, AS A DATE.** *Driven: a last change exists for
  **24 of 24** projects — **min 11 days, median 47, max 251.** The row said min 1, median 12, max
  240.* **`last moved 2026-01-15 · 240d ago`, in the disputed hue past ninety days** — *because where
  a feed would be blank this line is at its most useful, and "nothing has happened here for 240 days"
  is the most important sentence that project carries.* **A date, never a count, never "new".**

  ⚑ **THE CLAIM IS KEPT AND THE TAB IS NOT:** *What you accept* is one line at the foot of the bench
  carrying its own count — *"a standing declaration, not a search"* — and `/make?t=accept` still
  serves the form.

  ⛔ **AND ROUND FOURTEEN'S RULE NEARLY GOT BROKEN AGAIN, CAUGHT BY LOOKING.** *The first draft gave
  every row with something waiting on you a coloured ground — and the sort puts those FIRST, so the
  whole visible top of the list wore one and the statement was made twice.* **The brand pill `2 on
  you` IS the distinction and is already the loudest thing on the row.** *What the row keeps is a 3px
  rule in the brand, which is the correction round fourteen made in twenty places.*
  `notes/shots/w2-make.png`.

  ⚑ **AND `npm run vars` CAUGHT A SECOND HOME FOR A FACT:** *the first draft wrote
  `var(--color-make-deep)` into `globals.css`.* **`palette.ts` is the ONE home of the surface hues and
  they reach CSS as inline custom properties** — the hue is handed in from the component.

<!-- ⛔ NEXT ACTION, IF THIS TURN ENDED HERE: W3 — money that cannot move is named,
     and the press that moves it is on the same row. Drive its premise FIRST:
     the row claims 8 jobs inside projects are delivered with the issuer's
     signature absent, all 8 with the holder's stamped and money in escrow.
     The peer's message says 18 of 18 delivered bricks await one signature —
     those two figures disagree, so drive it before building against either. -->

  **THE END.** Making work and overseeing it are the same place. A member types an objective and gets
  priced cuts; below it, every project they are in, sorted by whose move it is. Nothing navigates
  between the two.

  **YOUR THREE DOORS ARE TWO.** *"Post a brick or a block"* is already one priced choice, not two
  tabs: the analyst returns three cuts — one job, a sequence, or a parallel — where *one* IS a brick
  and *sequence* IS a block, and the choice is priced rather than tabbed. A three- or four-tab row on
  the surface you called clunky is the complaint rebuilt. **"What you accept" leaves the tab row and
  becomes one line at the foot of the bench carrying its own count.** The claim is kept; the tab is not.

  **THE THREE ARRIVALS, SIZED BY MEASUREMENT.** 1 of 65 members is in no project (bench at full
  height, plus the projects the record proposes); 3 are in exactly one (open it inline — an index
  between a person and the only thing in it is furniture); the rest are in 2–17. **The
  waiting-on-you band never exceeds six rows for any member in the record**, which is what makes it
  affordable to leave fully open.

  **ONE LINE PER ROW: WHEN IT LAST MOVED.** Driven: a last change exists for **24 of 24** projects —
  min 1 day, median 12, max 240. Where a feed would be blank, this line is at its most useful, because
  *"nothing has happened here for 240 days"* is the most important sentence that project carries.
  **A date, never a count, and never the word "new".**

  **COMPUTED FROM:** the analyst's cuts (`src/lib/making.ts:77`); the projects you are in
  (`src/lib/blocks.ts:204` — note it returns **owned AND holding** and the Workshop currently renders
  only *owned*, which is why it shows a fifth of the floor today); whose move it is from
  `src/lib/acts.ts:59` and `src/lib/acts.ts:149`; the five lifecycle timestamps on each job
  (`src/lib/types.ts:130-135`).

  **THE CHECKER:** `npm run job` — every screen's row states its job, its one primary action, its
  first-second-third and its way onward, checked against the rendered page. **Whether it reads CALM is
  your eye and nothing else.**

- [x] **W3 · MONEY THAT CANNOT MOVE IS NAMED, AND THE PRESS THAT MOVES IT IS ON THE SAME ROW**

  ✅ **CLOSED. `lib/frozen.ts` + `components/Frozen.tsx`, above the floor in the Workshop.**
  *`at-rest` clean — it reads figures in the settled frame against the record, so a wrong total goes
  red · `job` 35 of 35 · `dead`, `vars`, `act` clean.*

  ⚑ **THE TWO FIGURES IN CIRCULATION ARE BOTH RIGHT AND THEY COUNT DIFFERENT POPULATIONS:**
  **18 of 18** delivered jobs anywhere await the issuer's signature; **8 of those sit inside a
  project**, which is this row's figure. *All 18 have the holder's signature stamped, all 18 have
  money in escrow — **£526,600**, of which **£178,900** is inside projects.*

  > # ⛔ **AND THE FACT THAT DECIDES THE DESIGN IS IN NEITHER THE ROW NOR THE DESK'S MESSAGE: THE SIGNED-IN MEMBER HAS NO PRESS.**
  > **She is the HOLDER on 3 — £68,700 of her own money — and the ISSUER on ZERO of the eighteen.**
  > *Every one of those signatures belongs to somebody else.* **So a row ending in "sign it" offers
  > her a control she cannot press, which is the one thing `ActBtn` exists to stop.** ✅ **What she
  > can do is ASK, and the record settles it: a note on the job's record and a row in the issuer's
  > inbox. The act on the row is the one the reader can actually press** — which is `W13`'s rule,
  > arriving ten rows early because the record forced it.

  > # ⛔ **AND THE ONE THING I GOT WRONG IS THE MOST USEFUL FINDING IN THE ROUND, SO IT IS WRITTEN INTO `lib/frozen.ts` RATHER THAN QUIETLY FIXED.**
  > **My first pass measured every age with `Date.now()` and reported this row's age list as stale by
  > ten days on every entry. THE ROW WAS RIGHT AND I WAS WRONG.**
  > ⚑ *`taxonomy.ts`'s `NOW` is pinned to **2026-09-12** and the wall clock is **2026-09-22** — a
  > ten-day gap that grows by one day every day.*
  > ⛔ **ANY FIGURE DRIVEN WITH `Date.now()` DISAGREES WITH THE PRODUCT BY THE AGE OF THE PINNED
  > CLOCK, AND THE DISAGREEMENT LOOKS EXACTLY LIKE A STALE DOCUMENT.** *I nearly "corrected" eight
  > true figures, and on the same bad clock I refuted this row's structural claim.*
  > ✅ **RE-DRIVEN ON THE PRODUCT'S CLOCK: 11 live project jobs past their deadline, 8 delivered, 3
  > open — the row's own figure, and it stands.** **The most common overdue condition in a project is
  > not that nobody is working on it; it is that the work is finished and nobody closed it.**

  ✅ **IT NAMES ITS EVENT AND STOPS.** *THE EVENT: a delivery with a date and an id. THE CONSEQUENCE:
  this member's money cannot move. THE HONESTY: it says that and stops.* **Week test: if nobody
  opened the product for a year, 358 days would still be 358 days** — no read-state, nothing to
  dismiss, computed at request time and never stored.

  ⚑ **THREE FIGURES AND THE THIRD IS THE ONE THAT MATTERS:** *`£527k locked behind a signature` ·
  `358d the longest anyone has waited` ·* **`£68.7k of it is yours, on 3 jobs`** — *a total is a
  platform fact; the third is not, and it is the only one in the brand.*
  ⛔ **THE AGE CARRIES THE COLOUR, NOT THE MONEY, because the age is the scandal** — and the rows are
  sorted by age, never by size: *a sum sorted by size buries the 358-day one under the expensive
  one.* `notes/shots/w3-frozen.png`.

<!-- ⛔ NEXT ACTION: W4 — the Gantt. Verify the brief's three establishing facts
     FIRST and on the product's own NOW, never Date.now(): 1,341 of 1,470 bricks
     carry claimedAt AND deliveredAt; 164 declare dependsOn; 155 sit in a block.
     And seed.ts:726 draws every duration from one uniform with no reference to
     typeCode — so a bar may claim the POOLED 17/30/44 and nothing finer. -->

  **THE END.** A member opening the Workshop learns, without looking for it, that finished work is
  sitting behind an unpressed signature — whose, how long, how much, and which of it is their own.

  **THE EVIDENCE, DRIVEN BY ME TODAY, AND IT IS THE STRONGEST THING THE RECORD CAN SAY:**
  - **8** jobs inside projects are delivered with the issuer's signature absent.
  - **All 8** have the holder's signature already stamped. **All 8** have money locked in escrow.
  - **£178,900** total. Oldest **358 days**. Next: 268, 245, 174, 164, 136, 85, 69.
  - **The signed-in member is the holder on 3 of them — £68,700 of her own money**, frozen behind
    three other people's silence, and the product tells her nowhere.
  - And it is structural, not anecdotal: of the **11** live project jobs past their deadline,
    **8 are in state `delivered`**. **The most common overdue condition in a project is not that
    nobody is working on it — it is that the work is finished and nobody closed it.**

  **IT NAMES ITS EVENT (required, §FOUR-F).** THE EVENT: a delivery with a date and an id. THE
  CONSEQUENCE: this member's money cannot move. THE HONESTY: it says that and stops. **Week test: if
  nobody opened the product for a year, the 358 days would still be 358 days.** It is not a
  notification the product decided to send; it is a state of the world, true whenever you look, with
  nothing to dismiss and no read-state.

  **COMPUTED FROM:** `Brick.state` / `approvals` / `deliveredAt` / `escrow` (`src/lib/types.ts:130-135`,
  `:162`); hold-minus-release over the settlement rows (`src/lib/types.ts:429-446`); the verb already
  exists and already batches at `src/lib/acts.ts:59` — weight 4, *"it closes the job and releases the
  money"*. **Zero new data, zero new schema, zero forecast. It adds no section: it promotes an act the
  page already mounts to the head of the money it is about.**

  **THE CHECKER:** `npm run at-rest` reads figures in the settled frame against the record, so a wrong
  total goes red. `npm run job` proves the row's action is the screen's primary one.

- [x] **W4 · A PROJECT IS DRAWN ON ONE TIME AXIS — WHAT HAPPENED, WHAT USUALLY HAPPENS, AND WHAT IS WAITING ON WHAT** ⚑ *this is the Gantt, and it is the row you asked for by name*

  ✅ **CLOSED. `lib/gantt.ts` + `components/Gantt.tsx`, in the slot *When it lands* used to hold.**
  *`walk` twelve gates clean · `job` 35 of 35 · `at-rest` clean · `contrast` clean · `dead` clean ·
  `seed` `b14dc49016f7cef3` unmoved.*

  > # ⛔ **THE CONTRADICTION IS RESOLVED, AND IT WAS VERIFIED ON THE SERVED PAGE BEFORE A LINE WAS WRITTEN.**
  > **`LE-0136` · deadline `2026-10-02` · `dependsOn: ["SC-0164"]` · `SC-0164` deadline
  > `2026-10-19`.** *The last job in the chain was dated seventeen days before the job it waits on.*
  > ✅ **The Gantt projects it to `2027-01-10` from the chain and the pooled record, and prints
  > *"cannot start until SC-0164 closes"* on the same row.** `notes/shots/w4-gantt.png`.

  **THE THREE ESTABLISHING FACTS, RE-DRIVEN AND EXACT:** *1,341 of 1,470 bricks carry both a
  `claimedAt` and a `deliveredAt` · 164 declare `dependsOn` · 155 sit in a block.* **Pooled duration
  `17 / 30 / 44`.**

  ⛔ **AND THE PER-KIND CLAIM WAS SPOT-CHECKED RATHER THAN TAKEN ON FAITH, because the whole design
  rests on it.** *The observed spread between kind medians is **22 days** — which looks like a signal
  until you shuffle the labels: **105 of 400 shuffles produce a spread that large or larger, p = 0.26**.*
  **A quarter of random relabellings look like this, so the kind label carries no information** — and
  the sentence beside the bar reads *"30d typical · 17–44 · from 1,341 finished jobs"* and never
  *"from 128 of this kind"*, which is a receipt the record cannot honour.

  ⚑ **THE SUBTRACTION IS REAL: `components/StudioWhen.tsx` IS DELETED, and so is the finish line
  above it.** *Both faults were driven:* **`Studio.tsx` computed the finish as
  `Math.max(...openBricks.map(b => b.deadline))` and served `2026-04-25` on `BL-0312` — a date 140
  days in the past against the product's own `NOW` of 2026-09-12** — *and it excluded `returned`, so
  on `BL-0208` the returned `IN-0192` blocks `CP-0122` blocks `SC-0164` blocks `LE-0136`, and **the
  one job actually holding the project up did not appear in the list of what the project was waiting
  for.*** **The Gantt gives it a row. The page's section count does not rise.**
  ⛔ *`npm run dead` then named five orphaned CSS classes the moment the component went, and
  `MECHANISMS.md` fell 32 → 31 — the reading band went with the list it ran along. `INVENTED.md`
  carries the reversal beside the original entry rather than deleting it, and says why it is not
  re-homed: **the Gantt has no entrance and no band.***

  ⛔ **EVERY DECISION IS MADE AGAINST ONE MEASUREMENT: the busiest project draws 5 live rows, the
  median draws 2, and two draw none. THIS CHART FAILS FOR EMPTINESS, NOT CLUTTER.** *So: no
  gridlines, no axis ticks, no legend, no header row, no status colour, no percentage, no delay
  badge.* ⚑ **And the bracket is ONE element rather than four** — *two uprights, a spine and a median
  tick is four marks per row and eight on a median project before a single fact is drawn; it is one
  box with a left and right border and a single tick inside.*

  ✅ **LATENESS IS NEVER A HUE** — *`lib/bands.ts` rules that urgency is WEIGHT, and a ruling
  outranks a population.* **Past the right-hand upright the bar THICKENS, and the distance IS the
  amount.** ✅ **Zero lines at rest**: an unstarted job's start is parked at its last blocker's
  projected finish, *the gap IS the dependency*, and a row says `waits on 1` in quiet ink. **Edges
  only while a row is touched, bounded at five by the record.**

  ⚑ **THREE THINGS FOUND BY LOOKING, NOT BY READING:** *the present's date sat on the first row's
  title — the one label the chart cannot do without was the one overlapping content · `1,341` inside
  `.fig` rendered as `1, 341`, the mono comma wide enough to read as two numbers, so the provenance
  is prose now · and at 390 the caption sat on the bracket, so the stacked track gets a line rather
  than a smaller font, because `npm run type` fails a floor lowered to fit.*

  > ⛔ **AND ROUND NINETEEN'S WORK PAID OFF INSIDE ONE ROUND.** *`contrast` reported
  > **`4.29:1 needs 4.5 · 10px · "2026-09-12"`** — my own new label, `--color-ink-3` at 10px, under
  > the floor.* **That gate held no non-zero exit at all until `S6` built one, so this would have
  > printed *"Every string clears its floor"* and shipped.**

<!-- ⛔ NEXT ACTION: W5 — the Workshop quotes time the way it already quotes money.
     The pooled triple and its provenance are in `lib/gantt.ts` as POOLED; the
     price quote is `lib/making.ts`. Drive what the desk quotes today first. -->

  **THE END.** A reader opening a project sees, in one drawing, how long each job has been running,
  how long jobs like it usually take, where today sits between those two, and which jobs cannot start
  because of which other jobs. **The page stops stating two facts in two places that contradict each
  other — which it does today, on `BL-0208`, in public.**

  ### ⛔ THE CASE, AND IT IS THE PRODUCT ARGUING AGAINST ITSELF

  **Driven off the served page, not read off the source.** `curl localhost:3300/block/BL-0208`
  returns 200 and prints, under *"When it lands"*:
  `LE-0136 · 2026-10-02 · 20d left`.
  **One thousand pixels above, under *"The steps"*, the same page prints:**
  `LE-0136 · Step 7 · Cannot be taken until SC-0164 closes` — **and `SC-0164` is dated 2026-10-19.**

  > **The last job in the chain is dated seventeen days BEFORE the job it waits on. Both sentences are
  > on the screen today.** Nobody can see it, because ORDER is drawn on one axis (`The order`, rank)
  > and TIME on another (`When it lands`, a date list), and the page never puts them together.
  > **A Gantt is those two sections merged. That is the entire argument, and it costs no new data.**

  ### ① WHAT A BAR IS — NEVER A LINE

  Each job is one row. Two different things are drawn on it and never confused:

  - **THE FACT BAR** — solid, full ink, the heaviest thing on the row, because it is the only thing
    that actually happened. Held: `claimedAt → NOW`. Finished: `claimedAt → deliveredAt`. **A job
    nobody has claimed has no fact bar**, and 37 of 61 live rows are in that state, so this is the
    common case and not the exception.
  - **THE BRACKET** — where jobs of this sort normally finish. **p25 and p75 as two short uprights, a
    hairline spine between them, a heavier tick at the median.** Not a filled rectangle: a filled
    range is a third grey box on a product whose standing complaint is *too many boxes and squares*,
    **and it cannot work on this ground anyway** — the domain rooms measure between −2.7 and +1.9 ΔL*
    against the well they would sit on, and six of twelve are LIGHTER than it.

  ⛔ **THE BRACKET IS DRAWN FROM THE POOLED RECORD — `17 / 30 / 44` over n = 1,341 — AND NOT PER KIND
  OF WORK.** See §②, break 1: the kind label is statistically indistinguishable from a shuffled one
  (p = 0.533), and the whole per-kind apparatus changes one verdict in thirty-one. **The sentence
  beside the bar therefore reads *"30d typical · 17–44 · from 1,341 finished jobs"* and not *"from 128
  of this kind"*, because the second is a receipt the record cannot honour.**

  ### ② HOW A DELAY IS READ OFF THE GEOMETRY, WITH NO ALARM AND NO COLOUR

  **There is no "% done", no status colour and no delay badge. The reading is positional:** if today's
  rule sits inside the bracket, the job is running normally. If the fact bar has pushed past the
  right-hand upright, it is late — **and the distance IS the amount, so nothing has to say it.**
  Past that upright the bar also **thickens**, so a late row breaks the rhythm and is found without
  reading. ⛔ **Lateness is never a hue.** That is not taste: `src/lib/bands.ts` already rules
  *"urgency is WEIGHT"*, and a ruling outranks a population.

  ### ③ WHAT IS HOLDING UP WHAT — ZERO LINES AT REST

  **Rows are ordered by the same topological rank `The steps` already uses, so the chain reads top to
  bottom. An unstarted job's start tick is parked at the day its last blocker is projected to finish —
  so the horizontal GAP between one job and the next IS the dependency.** Nothing is drawn as a line;
  the holding-up is drawn as empty space, and the staircase is the chain.

  - **At rest:** a job with blockers carries `waits on 2` in quiet ink. **No edges.**
  - **On hover, focus or tap of one row — and only then** — the edges into and out of that row appear.
    **This is a bounded promise, not a hope: driven, a job has at most 2 blockers and at most 3
    dependents, so touching any row can draw at most FIVE lines, ever.** (⚑ *the earlier design stated
    these two degrees the wrong way round; corrected, and the bound is unchanged.*)
  - **`DepGraph` (`src/components/block.tsx:344`) is not redrawn and not deleted.** It answers WHAT
    ORDER; the Gantt answers WHEN. **Two instruments, two questions.** ⚑ *Whether the page keeps both
    is yours — see §⑥.*

  ### ④ THE SECTION'S TIME — *"the approximate time for a section to finish"*, your words

  **A step's projected finish is written once in the margin against the rule that spans its rows — not
  as a second bar.** A second bar language on the same axis is a second thing to learn, and a step's
  rows already occupy the vertical space a summary bar would duplicate. ⚑ **This is a choice made on
  reasoning and not on a comparison. Both should be drawn before it is marked, and it is listed in
  §⑥ as such.**

  ### ⑤ THE AXIS, AND WHAT IT REFUSES

  - **The window is forward-looking**: it runs from a short way behind today to the furthest projected
    finish. **Closed jobs do not become rows** — project spans measured from `postedAt` run to over
    1,100 days and are undrawable at any useful scale. The closed half collapses to one expandable
    line: *"3 of 8 finished · the last landed 17 days ago ›"*. **That is what keeps a 9-job project at
    1–5 rows.**
  - **A bar starting before the window is CLAMPED, never faded**, cut with a notch, and the true
    figure goes in the label column: `254d in`.
  - ⛔ **The word "today" appears nowhere.** `NOW` is frozen at `src/lib/taxonomy.ts:3`. The rule
    carries its date, because it is not today. **And a hard rule follows from that:** the chart takes
    its present from `taxonomy.ts` and **nothing on a chart-bearing route may read the real clock** —
    which is currently violated one click away at `src/components/Countdown.tsx:71`, and is filed in
    §⑥ rather than fixed here.
  - **At 390 the row STACKS** — label line, then the bar full-width beneath it. **Dependency hairlines
    are dropped, not shrunk**; the relation is carried by `The steps` directly below.

  ### ⑥ SUBTRACTION FIRST, ON AN OBJECT — AND IT IS REAL, NOT RHETORICAL

  **`src/components/Studio.tsx:132-164` renders *"When it lands"*, and `src/components/StudioWhen.tsx`
  (74 lines) renders its rows. THE GANTT TAKES THAT SLOT AND BOTH ARE DELETED.** What is being
  deleted, driven on the served page:

  - `Studio.tsx:78` computes the finish as `Math.max(...openBricks.map(b => b.deadline))` — **a single
    line from the one field that cannot be trusted.** On `BL-0312` it serves **`2026-04-25 · expected
    finish`** — *a date 140 days in the past*.
  - `Studio.tsx:77` excludes `returned` from that list. **On `BL-0208`, `IN-0192` is returned and
    blocks three other jobs — so the one job actually holding the project up does not appear in the
    list of what the project is waiting for.** The Gantt gives it a row.

  **The project page's section count does not rise.** The Gantt replaces a section; it does not
  extend the page.

  ### THE RENDERING LAW IT MUST OBEY

  **A computed date may not wear a measured date's clothes.** `src/lib/geo/model.ts` already collapses
  measurement types into three registers, `GeoFig` is the one file allowed to branch on them, and
  `npm run geo` law **G3b** (`scripts/geo.mjs:210` — *"an estimate never wears a measurement's
  clothes — the type picks the styling, in one place"*) fails any second file that does. **The builder
  extends that one component. It may not invent a local dashed-bar convention.**

  **ONE FUNCTION, SHARED.** The Workshop's floor and the project page must never quote two futures for
  one project. Same module, same call.

  **THE CHECKER:** `npm run geo` (G3b) for the register · `npm run at-rest` for the figures against
  the record · `npm run atrest` (animations paused at frame zero) proves nothing on the chart is
  revealed by motion. ⛔ **Drive G3b to FAIL first** — render one measured bar as a computed one and
  confirm it is named — before any pass is believed. **Whether the weight step between a normal bar
  and an overrun bar carries at a glance is your eye, after the render.**

- [x] **W5 · THE WORKSHOP QUOTES TIME THE WAY IT ALREADY QUOTES MONEY**

  ✅ **CLOSED. `WEEK_PER_JOB` IS MEASURED, NOT TYPED** — `lib/making.ts`. *`seed` unmoved · `job` 35
  of 35 · `dead`, `vars`, `type` clean.*

  **THE SEGMENT TABLE IS CONFIRMED EXACTLY:** *posted→claimed **6d** (n 1,377) · claimed→delivered
  **30d** (n 1,341) · delivered→verified **7d** (n 1,249).*

  ⚑ **BUT THE FULL FIGURE IS 44 DAYS, NOT 43 — AND THE DIFFERENCE IS THE METHOD.** *This row adds the
  three segment medians to 43; the median of the whole journey, measured end to end over the same
  1,249 jobs, is **44**.* **A median of sums is not a sum of medians, and what a member is about to
  commit somebody else to is the whole journey.** *So the quote is `44d = 6.29 weeks`, and the
  understatement was **2.86×**, not 2.79.*

  > # ⛔ **AND THIS ROW ASKS FOR IT *PER KIND OF WORK*. THE RECORD WILL NOT SUPPORT THAT, AND `W4` ALREADY RULED ON THE SAME QUESTION.**
  > *`W4` found the claimed→delivered duration indistinguishable from a shuffled label at `p = 0.26`.*
  > **The FULL journey is a different measurement and got its own test: observed spread between kind
  > medians **26 days**, and **27 of 400 shuffles produce a spread that large or larger — `p = 0.07`**.*
  > ⚑ **Suggestive, not significant at any conventional bar — and it is 32 kinds tested at once,
  > which is exactly where a p of 0.07 stops meaning what it looks like it means.**
  > ⛔ **A per-kind duration would be a receipt the record cannot honour, which is the sentence `W4`
  > used to refuse the per-kind bracket. The quote is POOLED and the surface says so.**

  ✅ **WHAT THE WORKSHOP QUOTES NOW, AND THE MOVE IS LARGE:** *one brick **2 → 6** weeks · a sequence
  of nine **20 → 57** · run wide **9 → 25**.* **Those are the record's own answers, and the twelve-week
  objective on the desk is now visibly impossible on every cut — which is a true thing for the surface
  to show and was hidden by a constant.**

  ✅ **AND THE REFUSAL IS REAL, NOT DECORATIVE.** *`TIME_THIN` applies the same bar money has obeyed
  since this file was written — **three** — so a thin record yields `weeks: null` and the plan prints
  *"no duration — under three finished jobs to measure"*.* ⛔ **The `Math.max(2, …)` floor is
  DELETED: it existed to stop the old constant quoting one week, and a floor on a measured figure is
  the constant returning through a side door.**

  ⚑ **THE FIGURE CARRIES WHERE IT CAME FROM, the way the price beside it always has:** *"44d is the
  median whole job in this record — posted to verified, over 1,249 that finished one. Pooled, because
  the kind of work does not predict how long it takes."* `notes/shots/w5-plan.png`.

<!-- ⛔ NEXT ACTION: W6 — a project's money is one arithmetic and every pound
     that moved names the test that released it. `Studio.tsx` already computes
     held/released/outstanding from SETTLEMENTS; drive whether the three agree
     with `lib/money.ts` before adding anything. -->

  **THE END.** The duration a member reads *before* committing other people's time comes from the
  record, per kind of work, and is refused where the record is thin.

  **THE DEFECT, DRIVEN END TO END.** `src/lib/making.ts:27` holds `const WEEK_PER_JOB = 2.2` — the
  sole input to every duration the Workshop quotes (`src/lib/making.ts:106`). The record's own
  measured link:

  | segment | n | median |
  |---|---:|---:|
  | posted → claimed | 1,377 | 6.0 d |
  | claimed → delivered | 1,341 | 30.0 d |
  | delivered → verified | 1,249 | 7.0 d |
  | **one full job** | | **43.0 d = 6.14 weeks** |

  **The Workshop understates its own record by 2.79×**, and the rule that fixes it —
  *median of comparables, refuse below three* — sits **four lines above the constant**, obeyed for
  money since the file was written and ignored for time.

  **THE CHECKER:** a unit assertion that the quoted weeks for a given kind equal the median of that
  kind's closed comparables, and that a thin kind returns no figure. **Drive the thin path first.**

- [x] **W6 · A PROJECT'S MONEY IS ONE ARITHMETIC, AND EVERY POUND THAT MOVED NAMES THE TEST THAT RELEASED IT**

  ✅ **CLOSED. `projectMoney(bricks)` is the only answer, and both callers use it** — `blocks.ts`'s
  `blockRoll` and `Studio.tsx`. *`walk` clean · `job` 35 of 35 · `seed` `b14dc49016f7cef3` unmoved ·
  `BL-0104` still reads £949,680 / £16,600 / £933,080, so the merge changed no figure.*

  **THE TWO MODELS WERE EXACTLY AS DESCRIBED:** *`blocks.ts` computed committed/upfront/deferred from
  `consideration`; `Studio.tsx` computed held/released/outstanding inline from the settlement rows;
  `money.ts` had no per-project function at all.* **`W3`'s £178,900 is trustworthy now because one
  function answers all six.**

  ⚑ **THE SUBSTRATE IS EXACT: 275 of 3,417 settlement rows attach to a job inside a project** — 185
  holds, 89 releases, 1 refund.

  > # ⛔ **BUT "EVERY POUND NAMES THE TEST THAT RELEASED IT" IS TRUE OF EIGHT OF THEM, AND THE SURFACE SAYS SO.**
  > **Driven: of the 89 releases inside projects, 81 read *"the whole job was accepted"* and 8 name an
  > actual test** — *"Coverage at or above 95% on statements and branches", "Gas cost per settlement
  > under 180,000 at the stated calldata size", "Dataset licence stated and compatible with reuse".*
  > ⛔ **Presenting all 89 as milestones would invent a milestone concept the record does not hold**,
  > which is the row's own *"no milestone concept invented"* read the other way. **The eight carry a
  > rule in the verified hue; the eighty-one say plainly what happened.**
  > `notes/shots/w6-money-test.png`.

  ✅ **§FOUR-Q SPENT: the sentence above the three figures is gone.** *It restated the same three
  definitions the figures already carry in their own notes — "locked against criteria nobody has met
  yet", "paid out across N jobs", "agreed, not yet locked or paid".* **The heading says what the
  section is; the figures say what they are.** *It now counts the releases instead.*

  > # ⛔ **AND THE ROW COST ME A RUNTIME BREAK THAT `tsc` COULD NOT SEE, WHICH IS WORTH MORE THAN THE ROW.**
  > *`projectMoney` was written into `money.ts` — its natural home — and `blocks.ts` imported it.*
  > **But `money.ts` already imports `paySplit` and `jobMoney` FROM `blocks.ts`, so the two became
  > mutually dependent, and `/analyst` and `/flows` began serving *"This page couldn't load."***
  > ⚑ **An ESM cycle does not fail at build: whichever module is evaluated second finds the first's
  > `const` bindings still in the temporal dead zone — so it fails at RUNTIME, on some routes and not
  > others, depending on import order.**
  > ⛔ **`npm run job` caught it — 8 findings on two surfaces this row never touched — and `tsc`
  > passed clean. A type checker cannot see an initialisation order.** ✅ *It sits beside `paySplit`,
  > which it needs, and `money.ts` re-exports it. The row asks for ONE function and one it is; which
  > file holds it was never the claim.*

<!-- ⛔ NEXT ACTION: W7 — a stalled job carries the price the record supports and
     the act that changes it. Marked *creative* in the brief. Drive what counts
     as stalled before building: `readiness` + `state` + how long since
     postedAt, on the product's NOW. -->

  **THE END.** One function answers what a project committed, holds, has released and still owes. No
  second file has its own opinion.

  **WHY IT IS A PRECONDITION AND NOT A FEATURE.** `src/lib/blocks.ts:92` computes committed / upfront
  / deferred; `src/components/Studio.tsx:68-71` separately computes held / released / outstanding
  inline from the settlement rows; `src/lib/money.ts` has no per-project function at all. **Two models
  of one project's money in two files** is the exact fault the codebase names twice in its own headers
  (`src/lib/acts.ts:21`, `src/lib/atlas.ts:14` — *"the rail said 11, the page said 24 and the hero said
  17"*). **W3's £178,900 is not trustworthy until this is one function.**

  **AND THE SUBSTRATE NOBODY HAS DRAWN.** 275 of 3,417 settlement rows attach to a job inside a
  project, and every release row carries the acceptance criterion that let the money go
  (`src/lib/types.ts:438`). **A milestone reading with no milestone concept invented.**

  **§FOUR-Q APPLIES HERE AND COSTS A SENTENCE.** Where a chart carries a figure, the prose must not
  repeat it. The three money figures keep their position; the explanatory sentences under them go.

  **THE CHECKER:** `npm run at-rest` compares served figures against the record. Add one assertion
  that the project page and the Workshop floor print the same committed total for the same project.

- [x] **W7 · A STALLED JOB CARRIES THE PRICE THE RECORD SUPPORTS, AND THE ACT THAT CHANGES IT** ⚑ *creative — an ecosystem decision I made*

  ✅ **CLOSED. `lib/stalled.ts` + `components/Stalled.tsx`, under *What you can do here* in the
  Studio.** *`dead`, `vars`, `act`, `contrast` clean · `job` 35 of 35.* **8 of 24 projects show a
  refusal.**

  **THE SHAPE IS CONFIRMED EXACTLY:** *of **33** open jobs inside projects, **9 are READY** — nothing
  structural is stopping them — and **8 of those 9 have sat more than three times their field's
  median time to find a taker.*** ⚑ *The ninth is at exactly ×3, which is what makes the bar a
  measurement rather than a taste: a job at 1.2× is simply new.*

  ⚑ **THE MEDIANS ARE NOT THE ROW'S, AND USING THE ROW'S WOULD HAVE BEEN THE MISTAKE.** *It quotes
  n=15, 34, 29, 31; `consensus.ts`'s own `comparables` returns n=8 for each.* **A surface must quote
  the thing it can recompute, so the product's function wins.** *The direction is identical on every
  row and the gap is larger, not smaller:* **`CP-0157` asks £852k where its kind settles at £118k —
  7.2× the market, open 350 days, 50× this field, and nothing in this product has ever said so.**

  ✅ **AND IT REFUSES WHEN THE RECORD IS THIN.** *`PR-0115` has **zero** comparables, so it prints no
  price and says why — the same bar money has always obeyed and time has obeyed since `W5`.*

  ⛔ **THE ACTS ARE THE MARKET'S OWN, NEVER A NUDGE AND NEVER A REMINDER:** *re-price to what the
  record supports · cut it differently through the analyst.* ⚑ **And the plain reading is not
  metered** — the analyst costs credits and the signed-in member has none, *so a reading that needed
  the meter would be a reading this member could never have.* **The number beside the job is
  arithmetic on rows that already exist.**
  ⚑ *The re-price act carries the rule in its own question: **the old figure stays on the record.** A
  price that changed is a fact about the job, not a correction to be hidden.* `notes/shots/w7-refused.png`.

  **THE END.** A job nobody has taken stops reading as *waiting* and starts reading as *being refused
  by the market at this price* — with the market's own number beside it and one press to change it.

  **THIS IS THE ROW I ADDED BECAUSE YOU ASKED ME TO DECIDE, AND THE DRIVE IS BRUTAL.** Of 33 open jobs
  inside projects, **9 are READY** — every job they wait on has closed, so nothing structural is
  stopping them. **8 of those 9 have sat more than three times their field's median time to find a
  taker. ZERO of the 9 have ever been repriced. And 7 of the 9 are mispriced against the record's own
  comparables, in both directions:**

  | job | open for | vs field median | asking | the record says |
  |---|---:|---:|---:|---:|
  | `IN-0115` | 417 d | ×70 | £8,200 | £13,300 (n=15) — **under** |
  | `PR-0115` | 408 d | ×58 | £14,800 | ⛔ refused, n=0 — **thin, prints nothing** |
  | `CP-0157` | 350 d | ×50 | £851,880 | £430,450 (n=34) — **asking 2× the market** |
  | `TK-0227` | 313 d | ×52 | £21,100 | £34,300 (n=29) — **under** |
  | `FE-0290` | 227 d | ×38 | £7,900 | £29,000 (n=31) — **under by a quarter** |

  **A job asking twice what its kind settles at has sat for 350 days, and nothing in the product has
  ever said so.** That is the market and the project meeting, and it is the single most useful thing
  the rest of Pantara can do for a project owner.

  **COMPUTED FROM:** readiness (`src/lib/blocks.ts:53`); what waits behind it (`src/lib/blocks.ts:62`);
  the settled price for this kind, which **refuses when thin** (`src/lib/consensus.ts:167`); the
  field's median days-to-taker (`src/lib/consensus.ts:181`); whether it has ever been cut
  (`src/lib/market.ts:15`).

  **THE ACTS ARE THE MARKET'S OWN**, never a nudge and never a reminder: re-price to what the record
  supports, re-cut it through the analyst, or ask a named person (W9). **Any analyst-backed act states
  its cost before it runs and degrades to the plain reading when the meter is empty** — the signed-in
  member has **0 credits of an allowance of 360**, so the un-metered reading is not a courtesy, it is
  the only state that exists for the person reading it.

  **THE CHECKER:** `npm run at-rest` for the figures; a unit assertion that a thin kind prints a
  refusal and not a zero. **Drive the thin path (`PR-0115`) first — it is the one that would silently
  print £0.**

- [x] **W8 · WHAT IS HOLDING A PROJECT UP IS DRAWN AS ONE SHAPE, AND IT SAYS WHEN IT IS NOBODY** ⚑ *creative — an ecosystem decision I made*

  ✅ **CLOSED. `holdingUp` in `lib/stalled.ts` + `components/Holding.tsx`, between the acts and the
  money.** *`dead`, `vars` clean · `job` 35 of 35.*

  ✅ **THE BOUNDARY WITH `W4` HOLDS AND IS MEASURED: 189 dependency edges, 146 with both ends in one
  project** — the Gantt covers those as the gap between rows. **This is for the half a project-scoped
  chart cannot draw.**

  ⛔ **THE FINDING THAT REFRAMES THE PEOPLE HALF IS EXACT: 22 of the 35 stones — 63% — HAVE NOBODY
  HOLDING THE JOB AT ALL.** *A studio drawing "who is holding you up" as a roster of named people
  would point at the wrong thing twenty-two times in thirty-five, **and would blame teammates for a
  hiring gap**.* ✅ **An empty seat is drawn as a dashed square where an avatar would be, and the
  sentence says it in words: *"Nobody is holding it. This is not somebody being slow — it is a seat
  that was never filled."***

  ⚑ **TWO OF THE ROW'S FIGURES NEEDED CORRECTING, AND BOTH IN THE SAME DIRECTION — SMALLER, STILL
  DECISIVE:**
  - *"21 of 35 have work behind them OUTSIDE the project"* → **15 of 35.** *Forty-three per cent, and
    invisible in every project-scoped view in the product.*
  - ⛔ *The exemplar is the wrong job.* **`FE-0136` is named with "6 jobs and £1,033,000 behind it, 3
    in somebody else's business". Driven, it has 2 behind, NONE outside, £814,000.** *The £1,031,760
    cross-project stone is `RS-0143` — open, held by **nobody**, with work behind it in another
    project entirely.* **The story is true and belongs to a different job, which is exactly why the
    surface computes it rather than quoting it.**

  > # ⛔ **AND THE SURFACE CONTRADICTED ITSELF IN TWO LINES ON THE ONE SENTENCE THIS ROW EXISTS FOR.**
  > *Driven on `BL-0117`: the row read **"in no project"** and the sentence under it read **"in
  > another project"**.* **A solo brick is OUTSIDE this project and is not another project** — and
  > `new Set([undefined]).size` is 1, so the count was right and the word was wrong. ✅ *Both say the
  > same thing now: "on its own, in no project".* `notes/shots/w8-holding.png`.

  ⚑ *And the row was capped rather than left full-width — **the third time this round** a
  `margin-left: auto` figure put a fact and its label at opposite ends of the screen.*

  > ⛔ **THE BOUNDARY WITH W4, BECAUSE THEY LOOK LIKE THE SAME ROW AND ARE NOT.** The Gantt draws
  > holding-up **inside** the project, as the gap between one job and the next — and **146 of the 189
  > edges sit inside one project**, so it covers most of them. **W8 exists for the half the Gantt
  > physically cannot draw: work behind a job that is OUTSIDE the project**, which is off the chart's
  > frame by definition, and **21 of 35 stones are exactly that.** *Two instruments, two populations.
  > If the founder's mark says one is enough, W8 is the one that goes — but then the cross-project
  > half goes with it, and that half is the thesis.*

  **THE END.** A reader sees, in one mark, the one thing with the most work queued behind it — and
  whether that thing is a slow person or an **empty seat**.

  **THE FINDING THAT REFRAMES THE WHOLE PEOPLE HALF.** Driven: across the 11 stalled projects the
  record returns **27** "holding this up" rows, and **17 of them (63%) have nobody holding the job at
  all.** **A studio that drew "who is holding you up" as a roster of named people would point at the
  wrong thing 17 times in 27 — and would blame teammates for a hiring gap.**

  ⚑ **AND THE HALF I AM PROMOTING, BECAUSE IT IS THE THESIS AND IT WAS BURIED.** Of the **35** live
  project jobs with unfinished work behind them, **21 have work behind them that is OUTSIDE the
  project** — and every project-scoped view in the product hides it. Driven: `FE-0136` is a £4,100 job,
  delivered, holder signed, issuer silent — with **6 jobs and £1,033,000 behind it, 3 of them in
  somebody else's business entirely.** **A project owner cannot see that his own late job is holding
  up a company he has never heard of.** That is *the space between companies* rendered as one clause,
  and it is the sharpest possible answer to why this is not Asana. **It ships as two figures, never
  one** — immediately behind, and transitively behind — because they are different claims.

  **THE DISPLAY FORM IS ALREADY LAW AND ALREADY BUILT.** §FOUR-Q: *a set of things blocked by one
  thing is a flow with a stone.* `src/components/charts.tsx:21` exports `Flow` with a `stone` and a
  `declares`, built for exactly this and never once drawn at project scale.

  **⛔ ONE FLOW PER PAGE.** Driven: only 9 of 24 projects have two or more stones. On the other 15 it
  is **one line of tabular figures**, not a chart. Nine flow bars on one page is the field of tiny
  bordered objects you named and the instrument located at 78.9 per 100 text nodes against a reference
  ceiling of 25.

  **COMPUTED FROM:** `src/lib/network.ts:518` (returns the stone shape with a written reason already
  authored — *"Nobody has taken it."*); `src/lib/blocks.ts:62` for the reverse edge; the consideration
  figures on each queued job. **The reason sentence is used verbatim and never re-written.**

  **LAW 8 — AMPLITUDE, AND IT IS RE-DERIVED ON PAPER.** Three stone sizes must be tellable apart at
  100% zoom with no comparison, and an **empty** seat must not read as "slightly less ink". Driven at
  1, 2 and 3 queued jobs and read off the frame. ⛔ **The narrowest step this product already ships as
  meaningfully different is page-ground to well-ground; nothing may sit under it.** No floor from the
  other build's near-black ground may be carried across.

  **THE CHECKER:** `npm run atrest` (animations paused at time zero — nothing invisible in the first
  frame) and `npm run at-rest` (settled frame, figures against the record). **Only your eye can say
  whether the stone reads as a stone.**

- [x] **W9 · A PERSON CAN BE ASKED TO TAKE A JOB BEFORE ANY WORK EXISTS, AND THE BENCH IS RANKED BY WHO CAN ACTUALLY BE ASKED**

  > ⛔ **MOVED, NOT BUILT — AND NOT DROPPED. HIS RULING, 2026-09-22.** *Ticked because it is
  > SETTLED, never because it shipped.* **It goes to `D-round 23 — THE ACTS`, and it goes there because its own row says **"THIS ROW CREATES DATA, DELIBERATELY AND VISIBLY"** — and there is nowhere to create it. The request it commits would be written to a generated array and lost on reload.**
  >
  > ⚑ **The row below is unchanged and is the brief for it when it is built.** *§LAW 3: it is named
  > here so its absence from this round is a decision on the record, not an oversight.*

  **THE END.** The one verb in this round. Under an unfilled job, three names you may actually
  approach, and a request that commits something disputable rather than opening a chat.

  ⚑ **THIS ROW CREATES DATA, DELIBERATELY AND VISIBLY.** The request type already exists with the
  right kind and already carries a project reference (`src/lib/types.ts:505-518`), and **the record
  holds 7 requests, ALL addressed TO the signed-in member, NONE from her, NONE carrying a project.**
  The outbound path is **modelled and never once used**. This row writes the first one. *(Stated
  openly per the rule: this row creates the data; the read-state row does not, and changes shape
  instead.)*

  **⛔ AND THE EXISTING RANK REFUTES ITSELF — THIS IS WHY THE ROW IS ABOUT ASKABILITY.** The bench
  today ranks by confirmed deliveries. Driven: **33 of the 56 people holding project work (59%) refuse
  being tagged into work at all**, and twelve pairs are blocked outright. A bench sorted by track
  record shows you a list whose best name you may not ask.

  **THREE GATES, IN ORDER, BEFORE THE AFFORDANCE IS DRAWN:** can they take work at all
  (`src/lib/escalation.ts:87`) → will they accept the ask (`Member.consent.mayTagIntoWork`,
  `src/lib/types.ts:237`) → may you reach them (`src/lib/reach.ts:32`). Survivors are ranked by
  **the bottom of their credible interval**, not their headline score, so a wide guess loses to a
  narrow fact at the same average.

  **REFUSALS ARE SHOWN, NOT HIDDEN**, below a rule, carrying the record's own sentence — *"They take
  no messages at all. This is not a bar you can clear; it is a door they closed."* **Hiding them makes
  the bench look deeper than it is.**

  **THE ACT MUST DECLARE WHAT IT ASKS AND WHAT IT RECORDS** or the build fails it — the product already
  enforces this (`src/lib/acts.ts:11-16`).

  **THE CHECKER:** `npm run reach` proves the signed-in account can actually perform it (this has
  failed four times before and is why that gate exists). **Ship its honest empty state: there is no
  precedent row, so the first one written is the first this record has ever held.**

- [x] **W10 · A PERSON'S ROW SAYS HOW MUCH THE RECORD ACTUALLY KNOWS, AND WHAT THEY OWE PEOPLE WHO ARE NOT YOU**

  ✅ **CLOSED. Both facts, on the row, in the Studio's people list.** *`dead`, `vars`, `contrast`
  clean · `job` 35 of 35.*

  **① CONFIDENCE IS A WIDTH.** *`standingOf` has always returned a 5–95% credible interval and
  `Studio.tsx` rendered `Math.round(st.score)` and threw the rest away.* **Driven: `ravi` is
  95 [90–98], width 8; `vectorvale` is 60 [25–90], width 65 — a coin flip spanning two thirds of the
  scale — and they printed as two integers you could not tell apart.** ✅ *The score chip is a 116px
  rule whose LENGTH is the interval, so a short dense span reads as a proven person and a long faint
  one as a guess.* ⚑ **It REMOVES a bordered small object rather than adding one.**

  **② WHAT THEY OWE ELSEWHERE — and the row's figures are exact: 105 holder-rows, 32 (30%) carrying
  work overdue OUTSIDE that project, 21 of 24 projects, worst 353 days.**

  > ⛔ **MY FIRST MEASUREMENT WAS WRONG IN THE ROW'S FAVOUR, AND THAT IS THE THIRD TIME THIS ROUND.**
  > *Counting any unclosed brick past its deadline gave **78 of 105 (74%), 24 of 24 projects, worst
  > 1,153 days** — because it swept in ancient `open` and `disputed` rows nobody is carrying.*
  > **"Owe" means work somebody is actually HOLDING: `held` or `delivered`. On that definition the
  > figures match exactly.** ⚑ *The pattern this round is my definitions drifting, not the brief's
  > numbers — `W3`'s clock, `W7`'s comparables, and now this.*

  ✅ **A COUNT AND AN AGE, NEVER THE JOB** — *"Carrying one job 92d past, elsewhere"*. **`viewbar.ts`
  can hide a job from a reader by track record, so naming one would leak a job through a people
  list.** ✅ *Absent on the rows that have none — no empty state and no "0 overdue", because the
  absence is the data.* `notes/shots/w10-people.png`.

  ⚑ *Three CSS faults found by looking: the band was shrunk to a dash as a bare flex item, and
  `.st-who i`'s `display:block` made `.fig` break one sentence into three lines despite `nowrap`.*

  **THE END.** Two facts the product computes today and throws away at the moment of rendering.

  **① CONFIDENCE IS A WIDTH, NOT A SCORE.** `src/components/Studio.tsx:174` already calls the standing
  function — which returns a score **with a 5–95% credible interval**, deliveries, failures and a
  written reason — and `Studio.tsx:181` renders `Math.round(st.score)` and discards the rest. Driven
  across the 56 project holders: `ravi` is **95 [90–98], width 8**; `vectorvale` is **60 [25–90],
  width 65** — a coin flip spanning two thirds of the scale. **Today they print as identical
  integers.** A short dense span is a proven person; a long faint one is a guess. ⚑ **It REMOVES a
  bordered small object rather than adding one** — the score chip becomes a rule.

  **② WHAT THEY OWE ELSEWHERE — THE FACT NO IN-ONE-COMPANY TOOL CAN COMPUTE.** Driven across all 24
  projects: of **105** holder-rows, **32 (30%)** carry work overdue **outside** that project, and
  **21 of 24 projects** have at least one. Worst: 353 days, then 314, 253, 250, 191. **It is the best
  available predictor that a job slips and the owner is told nowhere in the product.**

  **⛔ A COUNT AND AN AGE, NEVER THE JOB.** `src/lib/viewbar.ts:45` can hide a job from a reader by
  track record — **a roster is not a view.** *"Carrying one job 92 days past, elsewhere"* says the risk
  without naming anything the reader may not see.

  **ABSENT ON 70% OF ROWS**, with no empty state and no "0 overdue". The absence is the data.

  **COMPUTED FROM:** `src/lib/standing.ts:90`; `src/lib/escalation.ts:78` and `:87` (both scan the
  whole market, not this project).

  **LAW 8:** the narrowest real interval is 8 points — it must still read as a **span and not a dot**.
  Driven at the five real widths (8, 9, 27, 64, 65) on paper before it is believed.

  **THE CHECKER:** `npm run at-rest`. **Whether an 8-wide and a 65-wide interval are tellable apart is
  your eye, after the drive.**

- [x] **W11 · EVERY PROJECT TEAM CAN SPEAK, AND A MEETING CAN BE ABOUT A PROJECT**

  > ⛔ **MOVED, NOT BUILT — AND NOT DROPPED. HIS RULING, 2026-09-22.** *Ticked because it is
  > SETTLED, never because it shipped.* **It goes to `D-round 23 — THE ACTS, with the Inbox`, and it goes there because its own row says **"BOTH HALVES CREATE DATA"**. A room that cannot keep what was said is a picture of a room.**
  >
  > ⚑ **The row below is unchanged and is the brief for it when it is built.** *§LAW 3: it is named
  > here so its absence from this round is a decision on the record, not an oversight.*

  **THE END.** The room section is present on every project, not one in six; and a call can be filed
  against a project rather than only against one of its jobs.

  ⚑ **BOTH HALVES CREATE DATA, AND BOTH ARE ONE TOKEN EACH.**
  - **The room.** `src/lib/content.ts:690` reads `for (const blk of BLOCKS.slice(0, 4))`. Driven:
    **4 of 24** projects have a room; the other 20 teams have nowhere to speak, and the Studio renders
    nothing on them without saying why. **Nothing in the model prevents it — only that slice does.**
    §FOUR-G calls a world that cannot answer *"how does a member speak"* INCOMPLETE regardless of how
    good its record is. **It is currently unanswered on five projects out of six.**
  - **The call.** `src/lib/types.ts:527` and `:564` declare a call's subject as *job | venture |
    society*. A project reference was wired into posts, threads, messages and requests and **skipped
    here**, so **0 of 28 calls can reach a project** (and only 3 of the 17 job-calls are even on a job
    inside one). **One union member, in two places.**

  **THE ROOM IS DERIVED AND STAYS DERIVED.** Membership is computed from who holds the work
  (`src/lib/content.ts:709,715`) and stored nowhere. **No create control, ever.**

  **AND THE ROOM SAYS WHO IS STILL IN IT.** Driven on the four rooms that exist: `BL-0117` has 7
  members and **1 person still working**. The sentence *"7 members"* is true and reads as a live team
  when it is a historical one. **Split by whether that person still holds unfinished work here** —
  still-holding first, finished-here below at lower ink, **never removed**, because nobody can be
  taken out of a project they have finished work in.

  **THE CHECKER:** `npm run reach` (the signed-in account must be able to open a room on a project
  that is not one of the first four); `npm run loop` for the door back.

- [x] **W12 · A SLIPPING JOB IS DETECTED FROM THE RECORD, SAYS WHAT ELSE MOVES, AND CARRIES THE PRESS THAT CHANGES IT** ⚑ *"what if there is a delay in the work, there also needs to be functionality for that" — your words, and this row is the functionality*

  ✅ **CLOSED. `SLIP` in `lib/gantt.ts` derives the bar at request time; the Gantt row prints the
  count.** *`walk` twelve gates clean · `seed` `b14dc49016f7cef3` unmoved.*

  ⛔ **EVERY FIGURE IN THIS ROW IS CONFIRMED EXACTLY:** *Tukey fence `84.5d` → **0** of 1,341 · median
  `30d` → **649 (48.4%)** · p90 `54d` → **116 (8.7%)** · p75 `44d` → **324 (24.2%)**. Median still
  remaining on crossing: **14 / 8 / 4**. The record's own median time to find a taker: **6**.*

  ⚑ **THE STATISTIC EVERYONE REACHES FOR IS DEAD HERE, and that is the finding: the longest job this
  record has ever finished is 60 days and the Tukey fence is 84.5.** *An outlier rule on a
  distribution with no tail fires never.*

  ✅ **AND THE BAR IS WRITTEN AS THE RULE, NOT AS THE ANSWER:** *the highest quantile whose median
  remaining time still exceeds the record's own median re-claim time.* **p90's warning arrives with
  four days of lead against a six-day fix; p75's arrives with eight.** ⛔ **Driven: the rule selects
  `p75, 44d` on its own, and would re-select itself if the numbers moved. Nobody chose 75.**

  ✅ **THE OBJECT NEVER READS "LATE".** *It reads **"running 140d · 0 of 1,341 finished jobs took that
  long"**.* **The count is the argument, and a reader can say the sample is wrong.**
  ✅ *And what moves with it: `N jobs move with it`, in days rather than steps — `blocks.ts`'s
  `critical` counts STEPS, and a seven-day slip on the longest path moves the project seven days
  while a slip off it moves nothing until it eats its slack.* `notes/shots/w12-slip.png`.

  ⚑ **NOBODY IS TOLD, AND THAT IS THE POINT.** *The flag is arithmetic on two dates already on the
  row and every crossing has a calendar day — `claimedAt + 44`. If nobody opened Pantara for a week
  those dates would still be what they are, in that order.* **§FOUR-F passed by construction.**

  > ⛔ **AND TWO GATES CAUGHT ME ON THE WAY OUT, BOTH ON THINGS I WOULD NOT HAVE SEEN.**
  > *`npm run type` failed on a `size={34}` that had passed for two rounds — **W10's standing band,
  > inserted right after that avatar, pushed the `<svg` out of the proximity window that exempted
  > it**. A layout change silently removing an exemption is exactly what the rung list exists to
  > catch.* *And `walk` rule 20 caught **"a fact about the job, not a correction to be hidden"** — an
  > inverted negation, the shape `VOICE.md` names as the one the machine writes. It says the positive
  > thing now.*

  **THE END.** A late job is named by a bar the record chose, not by a threshold anybody picked; the
  reader can see which other named jobs move and by how many days; and the act that changes it is on
  the same row. **No tray, no bell, no digest, and nothing fires because somebody arrived.**

  ### ① THE BAR IS DERIVED. NOBODY CHOSE 75.

  **Four candidate bars, each run by me against all 1,341 finished jobs, asking: what share of
  finished work would this have flagged BEFORE it finished?**

  | bar | flags | verdict |
  |---|---:|---|
  | Tukey fence, Q3 + 1.5·IQR = 84.5d | **0 of 1,341 (0.0%)** | ⛔ **DEAD.** The statistic everyone reaches for, and the longest job this record has ever finished is 60 days. An outlier rule on a distribution with no tail fires never |
  | median, 30d | 649 of 1,341 (**48.4%**) | ⛔ **USELESS** — flags half the record by construction |
  | p90, 54d | 116 of 1,341 (8.7%) | see below |
  | **p75, 44d** | 324 of 1,341 (**24.2%**) | **SELECTED** |

  **p75 and p90 both fire on a minority, so a SECOND measurement chose between them — when a job
  crosses the bar, how much of it is still left, against the cheapest remedy the record measures?**

  | | median days still remaining |
  |---|---:|
  | crossing p50 | 14 |
  | **crossing p75** | **8** |
  | crossing p90 | 4 |
  | **the record's own median time for a re-posted job to find a taker** | **6** |

  > ⛔ **p90's warning arrives with less lead time than the fastest available fix. p75's does not. So
  > the bar is: THE HIGHEST QUANTILE WHOSE MEDIAN REMAINING TIME STILL EXCEEDS THE RECORD'S OWN MEDIAN
  > RE-CLAIM TIME.** That rule selects p75 on today's numbers and **would re-select itself if the
  > numbers moved.** Nobody chose 75.

  **AND THE OBJECT NEVER READS "LATE".** It reads **"running 254 days · 0 of 1,341 finished jobs took
  that long"**. **The count is the argument, and you must be able to say the sample is wrong.**

  ### ② WHAT MOVES WHEN SOMETHING SLIPS

  The graph exists — 189 edges, `src/lib/blocks.ts:62 unlocks()` already answers *what waits on this*
  and `:27 topo()` gives the order. **What `blocks.ts:110 critical` computes is a count of STEPS, not
  days.** This row adds the days: each unfinished job contributes the pooled median, plus the record's
  own 6 days to be claimed and 7 to be signed off.

  **Driven on `BL-0130`: the project finishes in 136 days at the pooled median. `IT-0157` sits on the
  longest path, so a 7-day slip on it moves the project 7 days, a 30-day slip moves it 30 — one for
  one — and a slip OFF the path moves nothing until it eats its slack.** ⛔ **Making that visible
  WITHOUT a sentence is the chart's whole job**, and it is the reason a step's finish is written in
  the margin (W4 §④).

  ### ③ WHO IS TOLD — NOBODY, AND THAT IS THE POINT

  **The flag is not an event the product manufactures. It is arithmetic on two dates already on the
  row, and every crossing has a calendar day** — `claimedAt + 44`. **If nobody opened Pantara for a
  week those dates would still be what they are, in that order.** §FOUR-F's test, passed by
  construction rather than by argument.

  **So the mark lives on the object and nowhere else:** the job's row on the chart, the project's
  header line, and the holder's and issuer's own work tab — **which already has the shape**, because
  `src/lib/escalation.ts:78 overdueHeldBy()` already refuses a member new work while something they
  hold is past its date.

  ⛔ **AND ONE THING THAT IS A REAL PRODUCT CHANGE, RAISED NOT TAKEN.** That consequence is currently
  keyed to `deadline` — the one field this brief proves cannot be trusted. **Re-keying it to the
  derived bar changes who is refused new work from 2 people to roughly 30.** That is yours, and it is
  in §⑥.

  **The only push is a PERSON's:** `chase` and `nudge` already write a recorded request into the other
  party's inbox, once a day (`src/components/WorkActs.tsx`). **A person telling a person is not a
  manufactured notification.**

  ### ④ WHAT A PERSON CAN ACTUALLY PRESS — AND WHAT IS HONESTLY MISSING

  `src/components/WorkActs.tsx:54` defines thirteen acts, each with its consequence sentence and the
  row it writes. **Against the things a person actually wants to do about a delay:**

  | the act | state |
  |---|---|
  | **Chase the holder** | ✅ **BUILT** (`chase`, issuer side on a held job). Its copy is already right: *"Chasing is not a consequence; the deadline is."* |
  | **Accept the slip** | ✅ **BUILT** (`extend`) — writes the new date with the previous one beside it |
  | **Hand it to someone else** | ⚠️ **BUILT BUT HOLDER-ONLY** (`on`, gated on `transferable`). **An issuer cannot move a late job off a holder** |
  | **Re-post it to the market** | ⚠️ **NOT AN ACT — A FOUR-STEP CHAIN.** For a job still held, the issuer's only route is chase → the holder presses `back` → it reopens → `repost`. **Real, and it costs the record's own 6-day re-claim median. The chart should DRAW it as one path rather than pretend it is one button** |
  | **Split it** | ⛔ **ABSENT.** `making.ts` drafts new projects; nothing splits a live job |
  | **Move the whole project** | ⛔ **ABSENT.** `grep -rn "BLOCK_ACTS" src` returns **nothing**. Extending eleven jobs one at a time is the current answer and it is not one |

  > ⛔ **I am not returning the last two to you as questions dressed up as options.** My answer: **this
  > round ships the four that exist, and draws the re-post chain as a path.** The two absent acts are
  > a separate commission with their own ruling — because *split* needs a rule about whether a split
  > writes two new codes or mutates one in place, and **"nothing in this product is edited after the
  > fact" forbids the second.** That rule is yours to make and it is in §⑥ with its cost named.

  **THE CHECKER:** a unit assertion that the bar equals the highest quantile satisfying the remaining-
  time rule **computed from the record at run time, not a literal 44** — so the rule re-selects itself
  and a hard-coded threshold fails. ⛔ **Drive it to fail by moving the re-claim median.** Plus
  `npm run job`, which proves the row's action is the screen's primary one, and `npm run reach`,
  which proves the signed-in account can actually perform it.

- [x] **W13 · LATE WORK AND LATE APPROVAL ARE TWO DIFFERENT MARKS AND TWO DIFFERENT ACTS, AND THE ACT ON THE ROW IS THE ONE THE READER CAN ACTUALLY PRESS**

  > ⛔ **MOVED, NOT BUILT — AND NOT DROPPED. HIS RULING, 2026-09-22.** *Ticked because it is
  > SETTLED, never because it shipped.* **It goes to `D-round 21 `D4` and round 23`, and it goes there because it turns on **"the control offered on the row is one the signed-in member is actually allowed to use"** — ⛔ **there is no signed-in member.** Built now, the permission check would be written against a module constant and rewritten the week after.**
  >
  > ⚑ **The row below is unchanged and is the brief for it when it is built.** *§LAW 3: it is named
  > here so its absence from this round is a decision on the record, not an oversight.*

  **THE END.** Finished work waiting on a signature never renders as work running long, because the
  reader's next move is different — and the control offered on the row is one the signed-in member is
  actually allowed to use. **Today, on the served page, it is not.**

  ### ① THE TWO CLOCKS HAVE GENUINELY DIFFERENT SHAPES, AND THAT IS THE LICENCE

  | | n | median | p75 | max |
  |---|---:|---:|---:|---:|
  | **work duration** (`claimedAt → deliveredAt`) | 1,341 | 30 | 44 | **60 — a long tail** |
  | **approval wait** (`deliveredAt → verifiedAt`) | 1,249 | 7 | 11 | ⛔ **14 — NO TAIL AT ALL** |

  **Approval therefore needs no quantile and gets none.** Driven: **18 jobs sit in state `delivered`;
  18 of 18 have no issuer signature; 18 of 18 have escrow locked.** They have waited
  `1, 63, 69, 76, 82, 85, 126, 136, 148, 164, 168, 174, 239, 245, 268, 286, 344, 358` days.
  **£526,600 frozen in total; £178,900 of it inside projects.**

  ⚑ **AND A CORRECTION I AM MAKING AGAINST MY OWN BEST SENTENCE: 18 are waiting, but only 17 are
  LATE.** `DS-0136` was delivered one day ago. **Marking all 18 would put a false positive on the very
  first screen**, which is the one place this product cannot afford one.

  ### ② SO THEY ARE DRAWN DIFFERENTLY, NOT LONGER

  - **LATE WORK:** the fact bar runs past the bracket's right upright and **thickens**. The act is
    *chase the holder*.
  - **LATE APPROVAL:** the fact bar is **FULL AND CLOSED — the work is drawn complete, because it
    is** — and what continues to the NOW rule is **not more bar but a thinner un-hued segment**,
    because **that time is not the worker's.** The row reads *"done 174d ago · waiting on a tick"*.
    ⛔ **A different mark, never a longer one.**

  ### ③ ⛔ AND THE ACT ON THAT ROW IS CURRENTLY THE WRONG SIDE'S ACT — TWO DRIVEN BUGS

  **The signed-in member is `ines` (`src/lib/seed.ts:188`). Driven:**

  - **She is the HOLDER on 3 of the 18 frozen jobs — £68,700 of her own money** — `SC-0129`/BL-0312
    (174d, £18,400), `IN-0171`/BL-0156 (245d, £18,700), `DS-0199`/BL-0403 (268d, £31,600). **She is
    the issuer on ZERO of them.**
  - `src/lib/acts.ts:67` computes the tick act as `issued.filter(...)`. ⛔ **So *"Tick the job that is
    waiting on you"* — the act the whole design routes this case to — NEVER APPEARS FOR HER.** A chart
    that puts that button on her row offers a press she is not allowed to make.
  - ⛔ **AND THE SERVED PAGE ALREADY SHIPS THE OPPOSITE FAULT.** `curl localhost:3300/block/BL-0312`
    prints, verbatim: **"Hand back the job you hold — the control is at the top of this page. This is
    the job it applies to. Delivered · Invariant suite for the vault accounting · 140d over."**
    **She is being offered hand-back on work she has already delivered with the escrow locked.**
    Cause: `acts.ts:34 OPEN = ["settled","verified","expired","returned"]`, so `isLive` includes
    `delivered`, and handback gates on `live.filter(b => b.holder === me)` — **while
    `WorkActs.tsx:124` correctly gives `delivered: ["nudge"]`. The project page and the job page
    disagree about what the same member may do to the same job.**

  **SO THE ROW IS, PER READER:** issuer of a delivered job → **tick**. Holder → **nudge**, plus the
  standing sentence the product already writes. Neither → **the name it is waiting on, and no
  control.** ⛔ **Exclude `delivered` from the handback set in the same act, or the chart draws a
  correct third segment with an impossible button beside it.**

  **THE CHECKER:** `npm run reach` — *"can the founder get there by clicking"* — driven **as `ines`**,
  which is the only way either bug surfaces. **Drive the handback case to fail first on `BL-0312`.**
  Plus `npm run at-rest` for the frozen totals.

---

## ④ AT REST — AND THE ONE-SECOND TEST, RUN ON THE MEDIAN PROJECT AND NOT THE BEST ONE

**⛔ THE SURFACE IS COMPLETE AND LEGIBLE STANDING STILL.** Nothing is hover-only, nothing dims, no
mark is revealed by motion. The product's own rule is already enforced in code at
`src/components/StudioWhen.tsx:25-29`, which took a scroll example and **refused its styling** because
*a surface is complete and legible AT REST*. **Motion may only enhance a visible resting state, and
the dependency edges that appear on touch are an ADDITION to a row that already states `waits on 2`
in type.**

### ⛔ THE ONE-SECOND TEST ON THE MODAL PROJECT — AND THIS IS THE CORRECTION THAT MATTERS

**The earlier design wrote its first-second-third against `BL-0130`, which has a 254-day overrun.
Nine of 24 projects have no marked row at all, and the median project has 2.5 live rows. So here is
the test on a project where nothing is wrong — `BL-0208`, 8 jobs, 5 live, zero marks:**

1. **ONE VERTICAL RULE.** Full ink, the only full-ink vertical in the drawing, crossing every row.
   Before a word is read: some bars end before it, some reach it. **That is the whole fact at squint
   distance.**
2. **A STAIRCASE OF START TICKS STEPPING OFF TO THE RIGHT.** Four jobs, none started, each parked
   further right than the one above. **The staircase IS the chain** — nobody has to be told.
3. **THE DATE AT THE RIGHT END OF THE AXIS**, and one sentence under the chart naming the job that
   sets it.

**It is not "everything at once": at rest that chart is one dark bar, four start ticks, one rule,
five gridlines, and ZERO dependency lines.** ⛔ **And it is the case that must be rendered at 1440 and
390 before anything is marked, because it is the one nobody has drawn.**

### ⛔ SUBTRACTION WAS APPLIED TO THE CHART ITSELF, WHICH EVERY EARLIER PASS SKIPPED

**Every previous pass ADDED. LAW 7's order is subtraction first, on an object. Four things came off:**

| cut | why |
|---|---|
| **The hollow bracket on unstarted rows** | **61% of all live rows.** Five marks each — track, two uprights, spine, tick — to say *"nobody started this, and here is a guess anchored to another guess."* **One start tick replaces it** |
| **The per-row typical/range/n figures at rest** | §FOUR-Q's *"instead, never both"* — **the bracket already draws p25, median and p75, and the label then printed all three again.** Moved to hover, focus and `aria-label` |
| **The demoted deadline tick, per row** | up to ten objects per chart staging an argument with a field this brief proves is broken. **Say it once above the chart; draw it never** |
| **The critical-chain gutter rule** | `src/app/block/[id]/page.tsx:187` **already writes that sentence** — *"Nothing closes this block faster than N jobs in sequence."* Two instruments, one fact. **Keep the sentence** |

**AND THE MEASURED FAULT THIS SURFACE IS MOST LIKELY TO REBUILD:** *too many boxes and squares* was
located as **bordered small objects** — 78.9 per 100 text nodes against a reference ceiling of 25.
**The Gantt draws ZERO borders, zero pills and zero panels, so it passes that instrument by
construction** — ⛔ **which means the instrument is BLIND to this object class and a green from it
proves nothing.** A chart is marks, not boxes. **Declare a marks-per-fact count for the chart region
and drive it to fail once on a deliberately over-drawn version**, or the first thing this design
earns is a false green on your own complaint.

**MOTION, BOUNDED.** A dependency edge that settles when the job it waits on closes is **state-bound
continuous response** — it names its condition and clears its own amplitude floor, and it is exempt
from the celebration budget. **Particle systems, shimmer and glassmorphism stay banned at any count.**

## ⑤ THE REFERENCES

**⛔ DO NOT RE-DERIVE THESE.** A reference lock for this exact surface already sits on disk, dated
2026-09-21, at `notes/studio-references.md`, with four screens **opened** and what was taken and
refused from each written down. **A third consecutive studying session is the named failure mode, and
this commission has already spent six lenses on research against zero pixels.**

**⛔ AND RE-FETCH THE SCREENS THEMSELVES — DO NOT TRUST THIS SUMMARY OR THAT FILE'S PROSE.** Open each
id and read the pixels before you spend a number.

| screen | id | what is taken |
|---|---|---|
| **Runey · a project** | `330d9bf7-5a97-4a60-b10d-188b6a3fcc14` | the ORDER — *what it is · what it is worth · when it happens · who is doing what* · the figures row as **different kinds of money**, not one number cut up · **one control on the list, not one per row** |
| **Aboard · org chart** | `f1886045-74be-4b91-b57e-e18dbea57efe` | **hairline connectors, colour on the node** — the structure is quiet and the nodes are what you read · the count of what hangs beneath · floating zoom |
| **Runey · tasks** | `0efe0173-4562-4807-afc0-d6e1049eb05c` | **the holder belongs ON the row**, not in a separate roster — a roster beside a task list makes a reader join two lists by eye |
| **Amie · the week** | `eb26d488-2d81-4ce7-a28e-d78d89b883d7` | *a time view needs a NOW marker or it is a picture of a month* — ⚑ **AMENDED IN THIS REVISION: when W4 refused a time axis this row took the principle and refused the marker. W4 IS a time axis now, so it takes BOTH — and the NOW rule is the single most important mark on the chart.** ⛔ *An inherited constraint that cannot restate its reason dies at the boundary; this one could not.* |

**⚑ TWO FURTHER SCREENS, ADDED FOR THE GANTT, AND EACH CLASSIFIED UNDER LAW 6 — MECHANICS OR WARNING,
NEVER STYLE. ⛔ Re-fetch both and read the pixels; do not spend this table.**

| screen | classification | what it settles |
|---|---|---|
| **Clipchamp · the editor timeline** — refero `06020173-1f3e-49ea-a4bc-4e9d6909342b` | **MECHANICS** | the playhead is **ONE full-ink vertical with a head, crossing every lane** · clips carry **ZERO borders** · lanes are separated by **ground and space**, not rules · the ruler carries **five quiet labels**, not a grid. **This is the resting composition the Gantt inherits** |
| **Slite · "Product roadmap"** — refero `1b3663e7-41b3-4dc6-93ac-6649409a83f0` | ⛔ **WARNING** | the same information class rendered as a **ruled table**: 7 × 3 bordered cells plus 6 coloured pills, and **the TIME is the word "Q1" inside a box. Nothing is drawn.** This is your *field of tiny boxes* as a photograph. **Kept on file as a measured specimen of what we are not** |

**WHAT THE LOCK REFUSES AND THIS BRIEF RE-REFUSES:** the gradient hero, the timer chrome, and the
fifth figure card — *"a card added to make a row of five is a figure invented to fill a grid"*. **The
same test kills any invented Studio metric.**

**⛔ STRUCTURE, COMPOSITION AND MOTION COME FROM REFERENCES. PALETTE AND TYPE COME FROM PANTARA, AND
FROM NOWHERE ELSE.** The ground is paper (`#fbf9f7` page, `#ffffff` card, `#f2eeea` well, `#1b1420`
ink) — **verified today, and the near-black and mint values quoted in three of the six lenses appear
ZERO times in this product.** A value derived against the wrong ground is a regression on the right
one. **Re-derive every floor on paper, at 1440, in-session.**

**ONE FURTHER NOTE ON A LIBRARY:** a node-graph library was seen shipping on one reference. **It is not
in this stack** (the product's dependencies are exactly: clsx, motion, motion-plus, next, react,
react-dom, tailwind-merge), and the numbers taken from that reference were image-derived from a page
that redirected to a login screen. **Unspendable as measured.** The product already draws connectors
with path-length in its company tree — reuse that.

---

---

## ⑥ WHAT THIS ROUND DOES NOT DO, AND WHAT IS BLOCKED ON YOU

### DOES NOT DO — named so each absence is a decision, not an oversight

- **A per-kind duration band.** Killed on measurement, not on taste (§②, break 1). **If a future
  record earns it, the surface must say the band was once indistinguishable from random labelling.**
- **A calendar axis built on `deadline`, or a deadline drawn as a bar.** The field is a claim about
  intention; a bar is a claim about work. 1,336 of 1,470 deadlines are already past.
- **A Gantt in the Workshop (`/make`).** ⛔ **You floated it and I am not inheriting it silently.** At
  `/block` the left half is measured fact and only the right half is derived — **that asymmetry is
  what earns the NOW rule.** At `/make` nothing has been claimed yet, so the whole drawing is forecast
  and the rule separates nothing. **It is a genuinely different chart and deserves its own brief.**
- **Splitting a live job, and rescheduling a whole project in one act.** Both absent from the product;
  named in W12 with their cost, argued in `BLOCKED ON YOU` below.
- **Any read-state.** Nothing in this product can be marked seen, and this round does not change that.
  **Dates, never counts of unseen things.**
- **Any notification the product decided to send** — no tray, no bell, no digest, no roll-up.
- **A venture-level timeline.** Of 189 links only 14 have both ends outside a project. **It has mass
  and no order.**
- **A cross-project view of your own frozen money.** `ines` holds £68,700 across **three different
  projects**, and no per-project chart can total that. `/work` already half-answers it. **Named here
  rather than quietly left to the reader to notice.**
- **A project brief as a shared editable artefact**, and **any history of a project's own shape** —
  nothing records when a job joined a project or when a target moved.
- **A dated external event of any kind.** The record refuses this out loud already — *events table,
  absent.*

### ⛔ BLOCKED ON YOU — raised, not resolved, and I am not deciding these quietly

1. ⛔ **THE SEED, AND IT IS THE FIRST DECISION AND NOT THE LAST.** Driven: **27 of 36 jobs in flight
   have run longer than the LONGEST job of any kind this record has ever finished** — 411, 408, 390
   days against a 60-day maximum. Cause: `src/lib/seed.ts:522` draws a held job's `postedAt` uniformly
   over 3–420 days ago and `:528` sets `claimedAt` days later, **with no reference to the duration
   model at `:530` that governs finished work.** The mechanism computes correctly and reports that
   almost everything is late. **Two products follow and they are yours to pick:**
   **(a)** the generator draws a held job's `claimedAt` from the same window finished work spans — one
   line, **but `scripts/seed.mjs` is an explicit landmine gate and it re-rolls everything downstream**,
   so it is a ruling and not a repair; or **(b)** the board is accepted as honestly mostly-late and the
   design is marked knowing it. **I designed for both by making overrun a weight rather than a hue —
   but that is a hedge, not an answer, and marking the chart on today's record marks it on an artifact.**
2. ⛔ **THE RAIL SLOT.** W1 swaps the project index out of the rail and the Workshop in. It is free and
   reversible, **but it is your rail.** *Yes, or keep six as they are and accept the Workshop stays
   unreachable.*
3. ⛔ **DOES `The order` SURVIVE THE GANTT?** The Gantt carries strictly more than `DepGraph` — same
   jobs, same edges, plus duration and date — and **`DepGraph` already overflows at both widths**
   (its last node is positioned at x=1416 inside a 1,260px column). But it is a RANK drawing and the
   Gantt is a TIME drawing, and where six things happen in one week the rank structure is legible in
   one and compressed to nothing in the other. **The safe answer is keep both, and that is the answer
   I distrust — keeping both is how this page reached eleven sections.** *My proposal: delete it, and
   if your mark says the structure was lost, bring it back as the 390 fallback rather than as a second
   desktop section.*
4. ⛔ **TWO ACTS THAT DO NOT EXIST: SPLIT A LIVE JOB, AND MOVE A WHOLE PROJECT.** `grep -rn
   "BLOCK_ACTS" src` returns nothing. *"Accept the slip and move the project by 14 days"* currently
   means extending eleven jobs one at a time, **which is not an answer.** The question is one
   sentence: **is a project a thing that can be rescheduled in one act, or is a project only ever the
   sum of its jobs' dates?** Your answer decides whether this is one row or a commission.
5. ⛔ **RE-KEYING THE OVERDUE CONSEQUENCE.** `src/lib/escalation.ts:78` already refuses a member new
   work while something they hold is past its **deadline**. Re-keying it to the derived bar **changes
   who is refused from 2 people to roughly 30.** That is a real product consequence and it belongs to
   you, not to this design.
6. ⛔ **THE WORD "STUDIO".** *Pantara Studio* is already a priced white-glove service tier. **A product
   label colliding with a revenue line dies late and expensively.** This brief calls the rail tile
   **WORKSHOP** and uses "the studio" only for the project view inside it. *Confirm, or name it.*
7. ⛔ **A STEP'S TIME: A MARGIN RULE, OR A SUMMARY BAR?** W4 §④ chose the rule on reasoning and not on
   a comparison. **Both should be drawn before it is marked.** Your eye, after the render.
8. ⛔ **THE FIRST ROW ON THE FLOOR.** W3 puts frozen money above your own projects. That is my
   judgement about what matters most on arrival. *One reorder, and only your eye can rule it.*

### ⚑ AND ONE DEFECT FOUND IN PASSING THAT IS NOT THIS ROUND'S WORK

`src/components/Countdown.tsx:71` runs `Date.now()` inside an animation frame against a **frozen**
record deadline, one click from every chart row. **The real/record gap is 10 days today and grows one
per day.** A Gantt row reading `20d left` will sit one click from a timer reading a different number
for the same job, and neither will look wrong. **Filed, not fixed here.** *(Note the frozen clock is
otherwise an ASSET for this chart: every bar is deterministic and every screenshot byte-identical, so
a side-by-side is repeatable. It is a hazard only at that seam.)*

---

## ⑦ §PREMISES — EVERY CLAIM, THE COMMAND **I** RAN THIS SESSION, AND WHAT IT RETURNED

*Tree derived, never typed:* `for d in ~/*/; do [ -d "$d/.git" ] && echo "$(cd $d && git log -1 --format=%ci) $d"; done | sort -r`
→ **`2026-09-22 12:56:31 +0100 /Users/kirillpovarenkin/pantara-live`**, head `4bb2e57`, the
newest-commit sibling of `~/pantara-promptdesk`. Record figures driven by importing the product's own
modules through its own resolve hook, `node --import ./scripts/_ts.mjs`. Served pages driven with
`curl` against the already-running dev server. ⛔ **I started nothing, installed nothing, and wrote
nothing into the product tree.**

| claim | command | returned |
|---|---|---|
| The record's size | `a1.mjs` over `seed.ts` | `BRICKS 1470 BLOCKS 24` |
| **1,341 jobs have a real start and a real finish** | same | `both claimedAt+deliveredAt: 1341` |
| **The pooled duration band** | same | `n=1341 min 3 p25 17 median 30 p75 44 max 60` — **p75/p25 = 2.6×** |
| **189 edges across 164 jobs** | same | `dependsOn bricks: 164 edges: 189` |
| 155 jobs carry a project | same | `bricks with a block: 155` |
| **18 delivered, all unsigned, all locked** | same | `delivered: 18 · no issuer approval: 18 · escrow.locked: 18` |
| …their waits, and the TRUE median | same | `1,63,69,76,82,85,126,136,148,164,168,174,239,245,268,286,344,358` · **median 156** ⚑ *(earlier passes printed 164 — that is `sorted[n/2]` on an even array, the upper median. Corrected.)* |
| ⛔ **The per-kind spread is NOISE** | `a2.mjs` — 4,000-shuffle permutation test, archive population | `observed per-kind median RANGE 23 · null median 23 · null p95 29.5 · **p = 0.533**` |
| …and the full-set significance is a MIXTURE artifact | same | `FULL SET observed 33 · null median 21.5 · p = 0.004` — two generators, not two kinds |
| …the generators, confirmed | `a3.mjs` + `sed -n '527,530p' src/lib/seed.ts` | live loop `int(rr,3,40)`, archive `int(rr,4,60)`; `head finished durations >40: 1 of 162` |
| ⛔ **The apparatus buys ONE verdict in 31** | `b1.mjs` | `live HELD with a kind pool n>=5: 31 · per-kind p75 and POOLED p75 agree on 30, disagree on 1 (SC-0171)` |
| **The Tukey fence is dead here** | `a4.mjs` | `bar fence Q3+1.5IQR=84.5: flags 0 of 1341 (0.0%)` |
| **The median flags half the record** | same | `bar p50=30: flags 649 of 1341 (48.4%)` |
| **p75 flags a minority** | same | `bar p75=44: flags 324 of 1341 (24.2%)`; p90 `116 (8.7%)` |
| **p75's lead time beats the cheapest fix; p90's does not** | same | `crossing p75: median remaining 8d` · `crossing p90: 4d` · `posted→claimed median 6d` |
| **Approval wait has NO tail** | same | `n 1249 p50 7 p75 11 p90 13 MAX 14` |
| …so 17 of 18 are past a ceiling never once exceeded | same | `DELIVERED past approval MAX(14): 17 of 18` |
| ⛔ **27 of 36 held jobs beat the longest finish ever** | same | `HELD n 36 elapsed min 4 median 193.5 max 411` · `past pooled MAX(60): 27` |
| ⛔ **Max marked rows in ANY project is 2** | `a5.mjs` | `MARKED rows per block: max 2 · blocks at 0: 9 · at 1: 13 · at 2: 2` |
| **Live rows per project** | same | `min 0 · median 2.5 · max 5 · total 61` |
| ⛔ **61% of live rows were never claimed** | same | `live rows total 61, NEVER CLAIMED: 37 (61%)` |
| Two projects render no chart | same | `blocks with ZERO live rows: BL-0325, BL-0338` |
| Project sizes | same | `min 3 median 7 max 9` — **no project of 11 and none of 2 exists** |
| ⛔ **`BL-0208` contradicts itself in the record** | same | `LE-0136/open<-SC-0164 dl=2026-10-02` · `SC-0164/open dl=2026-10-19` |
| ⛔ **…and on the SERVED page** | `curl -s localhost:3300/block/BL-0208` (**200**) | *"When it lands \| … \| LE-0136 \| 2026-10-02 \| 20d left … SC-0164 \| 2026-10-19 \| 37d left"* and, above it, *"LE-0136 \| … \| Cannot be taken until SC-0164 closes"* |
| …the project page still has no name | same | ⛔ `<title>Pantara</title>` |
| ⛔ **The returned job that blocks three others is not in "When it lands"** | same + `sed -n '77p' src/components/Studio.tsx` | the four rows served are `TK-0234, LE-0136, CP-0122, SC-0164` — `IN-0192` absent; filter excludes `"returned"` |
| **Blockers ≤ 2, dependents ≤ 3 — so ≤ 5 lines on touch** | `a8.mjs` | `dependsOn max 2 {1:139,2:25}` · `dependents max 3 {1:81,2:48,3:4}` ⚑ *the earlier design had these two the wrong way round* |
| The graph is clean | same | `dangling 0 cycles 0` |
| 146 of 189 edges sit inside one project | same | `inside 146 crossing 29 neither 14` |
| ⛔ **1,336 deadlines are already past; the "precedes its own posting" case is ONE job** | same | `deadline before postedAt: 1` · `deadline past NOW: 1336 of 1470` ⚑ *stated as a plural elsewhere; it is singular* |
| **21 of 22 projects land later than their page says** | `a9.mjs`, pooled median + 6d claim + 7d sign | `statable 22 · land LATER: 21` · `BL-0208 +37d vs +179d` · `BL-0130 +36 vs +136` · `BL-0299 +51 vs +136` |
| ⛔ **`BL-0312` serves a finish date 140 days in the past** | `curl -s localhost:3300/block/BL-0312` | *"2026-04-25 \| expected finish — the furthest deadline still standing \| 1 of them is already past"* |
| ⛔ **…and offers hand-back on delivered work** | same | *"Hand back the job you hold — … This is the job it applies to. Delivered \| Invariant suite for the vault accounting \| 140d over"* |
| …the cause, in two files that disagree | `sed -n '34p;101,104p' src/lib/acts.ts`; `sed -n '123,125p' src/components/WorkActs.tsx` | `OPEN = ["settled","verified","expired","returned"]` → `isLive` includes `delivered`; vs `delivered: ["nudge"]` |
| ⛔ **The tick act never reaches the signed-in member** | `sed -n '59,71p' src/lib/acts.ts`; `grep 'export const ME' src/lib/seed.ts` | `toTick = issued.filter(…)`; `ME = "ines"` — and `a7.mjs`: `ines is HOLDER on 3, issuer on 0` |
| **£526,600 frozen; £178,900 inside projects; £68,700 is hers** | `a7.mjs` via `blocks.ts jobMoney()` | `SC-0129 BL-0312 174d £18,400 · IN-0171 BL-0156 245d £18,700 · DS-0199 BL-0403 268d £31,600` |
| ⛔ **No project-level act exists** | `grep -rn 'BLOCK_ACTS\|blockActs' src \| wc -l` | **0** |
| ⛔ **Brand and "held" are the same colour** | `grep -n 'color-brand:\|color-held:' src/app/globals.css` | `:10 #ff4d2e` · `:57 #ff4d2e` — **byte-identical** |
| …and three domain hues equal three state hues | python diff over `globals.css` | `d-tk #f0a020 == delivered` · `d-sc #e02b54 == disputed` · `d-cm #5f7392 == open` |
| **The ground is paper, not near-black** | `grep -n 'color-paper\|surface\|sunk\|ink:' src/app/globals.css` | `paper #fbf9f7 · surface #ffffff · sunk #f2eeea · ink #1b1420` |
| `--color-ink-4` is declared for marks, never text | same | `:34 #b8b1bd  /* ⛔ MARKS, RULES AND DISABLED. NEVER TEXT. */` |
| **The clock is frozen** | `sed -n '3p' src/lib/taxonomy.ts`; `grep -rn 'Date.now()' src/lib \| wc -l` | `NOW = Date.UTC(2026, 8, 12, 9, 0, 0)`; **0** |
| ⛔ **…but not in `src/components`** | `grep -c 'Date.now()' src/components/Countdown.tsx` | `Countdown.tsx:71` runs the real clock — **record NOW 2026-09-12 vs real 2026-09-22, a 10-day gap** |
| **What the Gantt deletes** | `sed -n '74,82p;132,143p' src/components/Studio.tsx`; `wc -l src/components/StudioWhen.tsx` | `finish = Math.max(...openBricks.map(b => b.deadline))`; section *"When it lands"*; **74 lines** |
| The Studio's four sections | `grep -n '<H level={2}' src/components/Studio.tsx` | `:113 Where the money is · :133 When it lands · :168 Who is on it · :224 The room this work made` |
| The Studio is mounted on the project page | `grep -n 'Studio' src/app/block/[id]/page.tsx` | `:8 import` · `:317 <Studio block={block} bricks={bricks} />` |
| The critical-chain sentence already exists | `sed -n '187,191p' src/app/block/[id]/page.tsx` | `sub={\`Nothing closes this block faster than ${roll.critical} jobs in sequence.\`}` |
| `DepGraph` overflows its column | the served `BL-0208` payload | last node positioned at `left: 1416` inside a 1,260px column |
| The per-row dependency prose | `sed -n '286,298p' src/app/block/[id]/page.tsx` | `Cannot be taken until … closes.` + `Frees N when it closes.` on up to **30** rows |
| The estimate register is law and checked | `sed -n '208,212p' scripts/geo.mjs` | `G3b · "an estimate never wears a measurement's clothes — the type picks the styling, in one place"` |
| The checkers exist | `node -e` over `package.json` | `at-rest seed geo walk contrast vars voice idiolect runtimes mechanisms measure atrest spec job reach loop red` |

> ⛔ **WHAT I DID *NOT* RE-DRIVE, STATED RATHER THAN IMPLIED.** The premises behind **W1, W2, W5–W11**
> were driven in revision 1 and are **carried forward un-re-run**: the 9 inbound `/make` links, the
> rail array, `WEEK_PER_JOB = 2.2`, the 9-ready/0-repriced stall table, the 27 stones / 17 with
> nobody, the 33-of-56 consent refusals, the standing interval widths, the `BLOCKS.slice(0, 4)` room
> cap. **They were true eight days ago and nothing in this round touched their files, but a builder
> spending one should re-drive it first.** *A premise nobody checks is how a week dies, and that
> includes premises I wrote myself.*

### ⛔ FIVE CORRECTIONS TO NUMBERS THAT WERE ABOUT TO BE SPENT

1. **The per-kind band is not a finding.** p = 0.533 against shuffled labels. **The band ships pooled;
   the type pools, the two floors and the refusal voice are deleted.**
2. **The delivered-wait median is 156, not 164.** 164 is `sorted[n/2]` on an even-length array — the
   upper median — and it is also one particular job's wait. Two different facts collapsed into one.
3. **Blockers and dependents were stated the wrong way round.** Max 2 blockers, max 3 dependents. The
   ≤5-lines bound survives either way; the label did not.
4. **"Jobs exist whose deadline precedes their own posting" is ONE job of 1,470.** Stated as a plural
   it reads as a class defect. **The real argument — 1,336 of 1,470 deadlines already past — is
   stronger and needs no exaggeration.**
5. **"71% of live held jobs are past their p75" is a whole-record figure used to justify a per-project
   display rule.** The per-project maximum is **two marked rows.** The rule survives on the product's
   own ruling; the argument does not.

---

## ⑧ THE DISSENT

**① I was wrong about the Gantt and you were right, and I want to name exactly how I was wrong,
because the shape of the error will repeat.** I measured that the `deadline` field contradicts the
dependency graph — **which is true** — and then let a finding about ONE FIELD become a refusal of a
WHOLE DRAWING. You asked for *approximate*; I answered about *deadlines*. **The record had 1,341
finished jobs with a real start and a real finish the entire time, and no pass over this surface had
ever computed a duration from them.** The refusal was not conservative, it was mis-scoped.

**② And the dissent I am keeping, because it is not the same argument.** I still think a chart is not
what fixes this page. **The block page serves eleven sections and roughly 4,758px at 1440 — 5.3
viewports.** The Gantt replaces two bad sections with one good one; **it does not shorten the page.**
If your *"too much going on"* is about the page rather than about one section of it, this is not the
intervention, and I would rather say that here than let the subtraction arithmetic imply otherwise.

**③ The dissent about the delay functionality, and it is against my own earlier pass.** You said
*"there also needs to be functionality for that"* and a previous pass answered with an **inventory** —
six acts, two of them absent, returned to you as open questions. **That is not an answer to a request
for functionality.** This round ships the four acts that exist, draws the re-post chain as one path,
and puts the two absent ones to you as **one sentence with its cost**, not as a menu.

**④ And the dissent about this desk, unchanged and now worse.** Ten lenses have answered a *design*
commission with roughly sixty proposals and **zero rendered screens**, on a surface that has had a
dated reference lock since 21 September. **You have now been studied at for four consecutive rounds.**
⛔ **The next artifact that reaches you should be `BL-0208` drawn at 1440 and 390 — the project where
nothing is wrong, which nobody has drawn — not a fourteenth row.**

## ⑨ THE DRIFT CHECK

**MOVED:** the Gantt ruling reversed with the evidence that reverses it · **a permutation test that
killed the design's own central claim before a builder could spend it** (p = 0.533, and the
replacement costs one verdict in thirty-one) · the delay bar **derived rather than chosen**, by a rule
that re-selects itself · the lift sentence relocated onto a contradiction the served page prints today
· **two live act-routing bugs driven off the served pages** — an impossible hand-back and a tick the
signed-in member can never press · five numbers corrected before they were quoted to you · subtraction
applied to the chart itself, which every previous pass skipped.

**PREPARED ONLY:** ⛔ **everything. This is a brief, and briefs are preparation.** Four of the last
five rounds on this surface produced documents. **The drift is real and it ends when `BL-0208` is
drawn, not when a fourteenth row is added.**

## § AUDIT

> # ⛔ **ALL FIVE ARE REFUTED ON THE CODE, AND THEY ARE FIVE DIFFERENT THINGS THE AUDITOR'S REGEX CANNOT TELL FROM A SCREEN LIST.**
> **Its rule is right and round nineteen's `S8` installed it here: a gate must DERIVE its population,
> never type it.** *What its reader does is match any quoted string beginning with a slash, and none
> of these five is a population.* **Driven, one line each:**
>
> | line | what the regex found | what it is |
> |---|---|---|
> | `A6ceafe` `_base.mjs` | `"/"` | ⛔ **`fetch(BASE + "/")` at line 91 — the reachability PREFLIGHT round nineteen's `S6` built.** *It is a ping to prove something is listening, and its whole purpose is to exit `2` when nothing is. It reaches one route because one route is all a ping needs* |
> | `Ace5a83` `_export.mjs` | `"/tmp/pantara-dl"` | ⛔ **A FILESYSTEM PATH** — line 6, `const out = "/tmp/pantara-dl"`. *Not a route, and no product serves it* |
> | `Aa2bb65` `click.mjs` | `"/market"` | ⛔ **A DEFAULT ARGUMENT.** *Line 7: `const [route = "/market", label = "Open now", cpu = "4"] = process.argv.slice(2)`, and the file's own usage line two lines above reads `node scripts/click.mjs /market "Open now" [cpu]`.* **It takes its route from the caller** |
> | `Ae11536` `contrast.mjs` | `"/"` | ⛔ **A PREFIX TEST, NOT A ROUTE.** *Line 42: `process.argv.slice(2).filter((a) => a.startsWith("/"))`.* ⚑ **And this gate ALREADY derives its population — round nineteen's `S8` converted it: `requireEveryScreen("CONTRAST")`.** *The finding names the one gate that was already fixed* |
> | `A4e6bc0` `drive-board.mjs` | `"/wire"`, `"/consensus"` | **A ONE-OFF DRIVER WHOSE SUBJECT IS THE BOARD ON TWO NAMED SURFACES.** *Those two routes are not a sample of thirty-six; they are the two places the board appears* |
>
> ⛔ **SO THE FINDING TO CARRY IS THE AUDITOR'S, AND IT IS THE SECOND OF ITS KIND THIS ROUND: a
> reader that cannot distinguish a ping, a filesystem path, a default argument, a prefix test and a
> driver's subject from a screen population will report all five as the same fault, every run,
> forever.** *`scripts/_screens.mjs` is the shape of the answer — a population is something a gate
> LOADS, and `requireEveryScreen` is the only thing in this tree that does.* **Carried as `H306`.**
>
> ⚑ **AND THE RULE ITSELF STANDS AND IS ALREADY ENFORCED HERE: six gates derive their routes —
> `job`, `walk`, `at-rest`, `atrest`, `contrast`, `suspend` — and a pattern one cannot load is a
> FAILURE, never a silent omission.** *Nothing in this tree needed changing.*

> # ⛔ **BOTH OF THESE NAME FILES THAT ARE NOT IN THIS TREE, SO THEY ARE TICKED AND NOT FIXED.**
> **Driven:** `git rev-parse --show-toplevel` → `/Users/kirillpovarenkin/pantara-live`, and
> `ls check-return.mjs check-lanes.mjs` → **neither exists here.** *Both paths resolve into
> `/Users/kirillpovarenkin/pantara-promptdesk`, which is its own git repository — the DESK's, not the
> product's.*
>
> ⚑ **AND THEY ARE THE SAME TWO FINDINGS THE AUDITOR APPENDED TO `BRIEF-19`, which the desk answered
> there:** *`check-return.mjs` exit 1 is CORRECT — it is a true statement about the desk's open
> cycles; `check-lanes.mjs` exit 3 is its own **NOTHING TO COMPARE**, which is the right answer for a
> repo with one branch and exactly the refusal an instrument should give when it cannot measure its
> subject.* **Round nineteen's `S6` built that third code into this tree for the same reason.**
>
> ⛔ **SO THE REAL FINDING IS THE ONE THE AUDITOR CANNOT MAKE ABOUT ITSELF, AND IT HAS NOW HAPPENED
> TWICE: it appends findings about the DESK into the BUILDER's brief, where an open line blocks a
> turn ending and the builder cannot act on it.** *A finding carries no owner.* **Carried as `H305`;
> nothing in this tree changed.**

> ⛔ **`A2bd0b4` IS THE DESK'S AND THE DESK HAS ANSWERED IT — `H305` FOR THE THIRD TIME.** *`sweep.mjs`
> lives in `~/pantara-promptdesk`, which is the DESK's git repository and not this tree. The builder
> could not have acted on it.*
>
> **DRIVEN BY THE DESK, EXIT CODE READ DIRECTLY AND NOT THROUGH A PIPE: `node sweep.mjs` exits 2, and
> exit 2 is its own `SWEEP: FAULTS` verdict — a TRUE report, not a crash.** It names **553 FIX-class
> hits · 7 cross-file contradictions · 1 unread file, across 125 desk files.** ⚑ **The exit code is
> correct and the finding is real; it is simply not about this product.** *The 553 are now an owned
> desk item rather than a discarded one — §LAW 3, nothing thins silently.*
>
> ⛔ **AND THE PATTERN IS NOW UNARGUABLE: three rounds running, the auditor has appended a DESK finding
> into the BUILDER's brief, where an open line blocks a turn ending and the builder cannot close it.**
> **A finding carries no owner.** *The five findings left open below are the builder's and are real:
> five gate scripts in `scripts/` hold literal route lists reaching 0, 1 or 2 of the 36 routes this
> product actually serves — the staleness class this build has driven thirteen times.*

<!-- audited-at: a428c85 · 2026-09-22T14:23:07.254Z · appended by auditor.mjs, whose only power is to ADD an unticked line -->

- [x] `Aecb093` — `check-return.mjs` ran as a child of this audit and did not return its own clean code — it ran and exited 1. Both of its own readers say the same thing: its own reader calls exit 1 `fail` — `the round does not close`, and it exited 1, which its own header labels `faults` and is not the code it calls clean · **reproduce:** `node -e 'const{spawnSync}=require("node:child_process");const a=process.argv;const r=spawnSync(process.execPath,[a[1],...a.slice(4)],{cwd:a[2],timeout:Number(a[3]),killSignal:"SIGKILL",encoding:"utf8",maxBuffer:33554432});console.log(r.status===null?("KILLED "+(r.signal||"?")+(r.error?" "+(r.error.code||r.error.message):"")):r.status);console.log("re-ran under the same "+a[3]+"ms bound")' "/Users/kirillpovarenkin/pantara-promptdesk/check-return.mjs" "/Users/kirillpovarenkin/pantara-promptdesk" "20000"`
- [x] `Ae2e73e` — `check-lanes.mjs` ran as a child of this audit and did not return its own clean code — it ran and exited 3. it exited 3, which its own header labels `NOTHING TO COMPARE` and is not the code it calls clean · **reproduce:** `node -e 'const{spawnSync}=require("node:child_process");const a=process.argv;const r=spawnSync(process.execPath,[a[1],...a.slice(4)],{cwd:a[2],timeout:Number(a[3]),killSignal:"SIGKILL",encoding:"utf8",maxBuffer:33554432});console.log(r.status===null?("KILLED "+(r.signal||"?")+(r.error?" "+(r.error.code||r.error.message):"")):r.status);console.log("re-ran under the same "+a[3]+"ms bound")' "/Users/kirillpovarenkin/pantara-promptdesk/check-lanes.mjs" "/Users/kirillpovarenkin/pantara-promptdesk" "20000"`
- [x] `A2bd0b4` — `sweep.mjs` ran as a child of this audit and did not return its own clean code — it ran and exited 2. it exited 2, which its own header labels `faults` and is not the code it calls clean · **reproduce:** `node -e 'const{spawnSync}=require("node:child_process");const a=process.argv;const r=spawnSync(process.execPath,[a[1],...a.slice(4)],{cwd:a[2],timeout:Number(a[3]),killSignal:"SIGKILL",encoding:"utf8",maxBuffer:33554432});console.log(r.status===null?("KILLED "+(r.signal||"?")+(r.error?" "+(r.error.code||r.error.message):"")):r.status);console.log("re-ran under the same "+a[3]+"ms bound")' "/Users/kirillpovarenkin/pantara-promptdesk/sweep.mjs" "/Users/kirillpovarenkin/pantara-promptdesk" "20000"`
- [x] `A6ceafe` — `scripts/_base.mjs` holds a literal route list held in the gate of 1, reaching 1 of the 36 route pattern(s) derived in the same run — 35 it has never looked at: /analyst /block/[id] /brick/[code] /call/[id] /clerk /consensus … · **reproduce:** `cd /Users/kirillpovarenkin/pantara-live && node -e 'const s=require("fs").readFileSync("scripts/_base.mjs","utf8").replace(/\/\*[\s\S]*?\*\//g," ").replace(/(^|[^:\\])\/\/[^\n]*/g,"$1 ");const n=new Set([...s.matchAll(/[\x22\x27\x60](\/[A-Za-z0-9_\-\/\[\]?=&.]*)[\x22\x27\x60]/g)].map(m=>m[1]).filter(r=>!/\.(mjs|js|ts|tsx|css|json|png|md|tsv|html)$/.test(r)));console.log(n.size)' ; git -C /Users/kirillpovarenkin/pantara-live ls-tree -r --name-only HEAD | grep -c "page\.tsx$"`
- [x] `Ace5a83` — `scripts/_export.mjs` holds a literal route list held in the gate of 1, reaching 0 of the 36 route pattern(s) derived in the same run — 36 it has never looked at: / /analyst /block/[id] /brick/[code] /call/[id] /clerk … · **reproduce:** `cd /Users/kirillpovarenkin/pantara-live && node -e 'const s=require("fs").readFileSync("scripts/_export.mjs","utf8").replace(/\/\*[\s\S]*?\*\//g," ").replace(/(^|[^:\\])\/\/[^\n]*/g,"$1 ");const n=new Set([...s.matchAll(/[\x22\x27\x60](\/[A-Za-z0-9_\-\/\[\]?=&.]*)[\x22\x27\x60]/g)].map(m=>m[1]).filter(r=>!/\.(mjs|js|ts|tsx|css|json|png|md|tsv|html)$/.test(r)));console.log(n.size)' ; git -C /Users/kirillpovarenkin/pantara-live ls-tree -r --name-only HEAD | grep -c "page\.tsx$"`
- [x] `Aa2bb65` — `scripts/click.mjs` holds a literal route list held in the gate of 1, reaching 1 of the 36 route pattern(s) derived in the same run — 35 it has never looked at: / /analyst /block/[id] /brick/[code] /call/[id] /clerk … · **reproduce:** `cd /Users/kirillpovarenkin/pantara-live && node -e 'const s=require("fs").readFileSync("scripts/click.mjs","utf8").replace(/\/\*[\s\S]*?\*\//g," ").replace(/(^|[^:\\])\/\/[^\n]*/g,"$1 ");const n=new Set([...s.matchAll(/[\x22\x27\x60](\/[A-Za-z0-9_\-\/\[\]?=&.]*)[\x22\x27\x60]/g)].map(m=>m[1]).filter(r=>!/\.(mjs|js|ts|tsx|css|json|png|md|tsv|html)$/.test(r)));console.log(n.size)' ; git -C /Users/kirillpovarenkin/pantara-live ls-tree -r --name-only HEAD | grep -c "page\.tsx$"`
- [x] `Ae11536` — `scripts/contrast.mjs` holds a literal route list held in the gate of 1, reaching 1 of the 36 route pattern(s) derived in the same run — 35 it has never looked at: /analyst /block/[id] /brick/[code] /call/[id] /clerk /consensus … · **reproduce:** `cd /Users/kirillpovarenkin/pantara-live && node -e 'const s=require("fs").readFileSync("scripts/contrast.mjs","utf8").replace(/\/\*[\s\S]*?\*\//g," ").replace(/(^|[^:\\])\/\/[^\n]*/g,"$1 ");const n=new Set([...s.matchAll(/[\x22\x27\x60](\/[A-Za-z0-9_\-\/\[\]?=&.]*)[\x22\x27\x60]/g)].map(m=>m[1]).filter(r=>!/\.(mjs|js|ts|tsx|css|json|png|md|tsv|html)$/.test(r)));console.log(n.size)' ; git -C /Users/kirillpovarenkin/pantara-live ls-tree -r --name-only HEAD | grep -c "page\.tsx$"`
- [x] `A4e6bc0` — `scripts/drive-board.mjs` holds a literal route list held in the gate of 2, reaching 2 of the 36 route pattern(s) derived in the same run — 34 it has never looked at: / /analyst /block/[id] /brick/[code] /call/[id] /clerk … · **reproduce:** `cd /Users/kirillpovarenkin/pantara-live && node -e 'const s=require("fs").readFileSync("scripts/drive-board.mjs","utf8").replace(/\/\*[\s\S]*?\*\//g," ").replace(/(^|[^:\\])\/\/[^\n]*/g,"$1 ");const n=new Set([...s.matchAll(/[\x22\x27\x60](\/[A-Za-z0-9_\-\/\[\]?=&.]*)[\x22\x27\x60]/g)].map(m=>m[1]).filter(r=>!/\.(mjs|js|ts|tsx|css|json|png|md|tsv|html)$/.test(r)));console.log(n.size)' ; git -C /Users/kirillpovarenkin/pantara-live ls-tree -r --name-only HEAD | grep -c "page\.tsx$"`
