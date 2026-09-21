# ROUND EIGHTEEN — THE MAP, THE STUDIO, AND THE EIGHTEEN PLACES WITH NO DOOR

✅ **CLOSED 2026-09-21 — 16 of 16.** *`ROUND-18.md` is the ledger.* *`BRIEF-12` closed 24 of 24.*

> # ⛔ **DRIVEN TODAY, AND IT IS NOT WHAT EITHER OF US THOUGHT.**
> **The rail has FIVE links — Home · Market · My Work · Inbox · Wire.** ⛔ **EIGHTEEN OF
> TWENTY-THREE PLACES HAVE NO FRONT DOOR AT ALL.** *record · money · analyst · make · network ·
> consensus · premium · race · societies · life · workroom · clerk · onboarding · trust · seo ·
> flows, and every in-between page.* **There is a ⌘K palette and an audit measured it at ZERO PIXELS
> TALL AT REST.**
>
> ⚑ **HIS COMPLAINT IS "CLUTTERED AND COMPLICATED TO NAVIGATE" AND THE CAUSE IS THE OPPOSITE OF
> CLUTTER: most of the product is unreachable, so everything has to be crammed into the five pages
> that are.** *That is why subtracting made it cleaner and no easier to use.*

> ⛔ **A LINE IS NOT A STOPPING POINT. THIS FILE FINISHING IS.**

---

## ⛔ ① THE DOORS — AND THE FIX IS NOT EIGHTEEN MORE RAIL LINKS

- [x] **S1 · ⛔ EVERY PLACE IS REACHABLE BY CLICKING, FROM THE SIGNED-IN ACCOUNT, IN AT MOST TWO
  PRESSES.** *`npm run reach` already exists and passes 20/20 on FEATURES — it has never been pointed
  at PLACES.* **Point it there and let it fail first.**
  ✅ **POINTED THERE. `reach` now prints TWO reports and the places one is the stricter** — one press
  tighter than the feature walk, *because a place is where you START rather than where you end up.*
  **`22 of 22 have a door`, every one at ONE press, exit 0.**
  ⛔ **THE LIST IS NEVER TYPED: it is `SURFACES` plus `/`.** *A surface added to `surfaces.ts` without
  a door fails the gate on the next run, which is the only version of this check that outlives the
  round that wrote it.*
  ⛔ **AND "LET IT FAIL FIRST" WAS OBEYED AND THE GATE DID NOT FAIL, SO THAT IS WHAT IS WRITTEN
  DOWN.** *Driven against the index as it stood before `S4` — `git show 18cbb0f^:src/app/page.tsx`
  put back, the rail put back, the gate run — it reported **22 of 22 at one press**.*
  ⚑ **THE EIGHTEEN DOORLESS PLACES IN THIS FILE'S OWN HEADER ARE DOORLESS FROM THE *RAIL*; the INDEX
  has carried twenty place chips since round eleven's `FB6`.** **So what the map changed is not
  reachability — it is ORDER and STATE**, which is `S4` and `S5`. *Claiming a fail-first that did not
  happen would have been the easiest sentence in this round to write and the only dishonest one.*
  ✅ **WHICH LEAVES THE QUESTION THAT MATTERED — CAN THE GATE FAIL AT ALL? `--selftest` INJURES IT
  TWO WAYS AND CATCHES BOTH:** *the bar set to ZERO presses, which exercises the depth comparison
  rather than the lookup — **21 places reported "1 press — too far"**; and an invented place nothing
  links to — **`NO DOOR — not reachable by clicking at all`**, which is the failure mode that would
  otherwise let a surface ship with no front door and no complaint.* **Exit 1 both times.**
  ⚑ **AND `--places` EXISTS BECAUSE THE FAIL-FIRST RUN WAS UNAFFORDABLE: eleven minutes, killed
  twice.** *With the old index most FEATURE targets go missing, which is exactly when the recovery
  pass is slowest — seventy links per visited route, for every visited route.* **`--places` walks
  only as deep as its own question and skips a pass that records no depth and cannot change the
  answer. A fail-first check nobody can afford to run twice gets run once and believed.**
- [x] **S2 · ⛔ THE RAIL STAYS SMALL.** *Five is a good number and eighteen would be the clutter he is
  describing.* **The rail carries where you GO OFTEN. Everything else is reached from §② and from the
  place it logically belongs to.**
  ✅ **FIVE BECOMES SIX AND STOPS THERE:** `DEFAULT_RAIL = ["", "market", "work", "projects", "inbox",
  "wire"]`. **The one addition is the one destination that did not exist** — `S14` built `/projects`,
  and a place nobody can reach from anywhere is not a place. *Every other candidate was refused: the
  Studio is reached from a project, the Evidence panel from a market, the Analyst from the handle
  `S3` returned, and the remaining fifteen from the map `S4` put on the front page.*
  ⛔ **AND THE RAIL'S COUNTS NOW COME FROM ONE PLACE.** `Rail.tsx`'s `counts()` was computing its own
  arithmetic over `BRICKS` and `THREADS`; it is now `return railCounts()` from `lib/atlas.ts`, the
  same function the map reads. **A figure on the rail and the same figure on the map disagreeing is a
  bug nobody would ever see, because nobody looks at both at once.**
- [x] **S3 · THE ⌘K PALETTE IS ZERO PIXELS AT REST AND IT IS GOOD.** *An audit called its copy
  "genuinely good, in his tone".* **Give it a visible handle. A palette nobody knows about is a
  palette nobody uses.**
  ⛔ **THE HANDLE EXISTED AND HAD BEEN TAKEN.** *The topbar carried a pill reading "Ask Pantara
  anything ⌘K" on all sixty-three routes and linked to `/analyst`, while `Nav.tsx:61` binds ⌘K to the
  Switcher.* **The loudest control in the product advertised a keystroke that does something else**,
  and the palette's only real handle was a 40px dashed tile at the foot of the rail reading `All 20`.
  ✅ **SO THE PILL BECOMES THE HANDLE IT WAS ALREADY DRESSED AS** — `components/PaletteHandle.tsx`,
  same size, same place, same weight, same `⌘K`. The only thing that changed is that pressing it now
  does what the key beside it does. `aria-haspopup="dialog"`, because the label reads as a search box.
  ⚑ **AN EVENT, NOT A PROVIDER, AND THE REASON IS ARCHITECTURAL.** *The palette's state lives in
  `Nav`, inside `Rail`, which round fifteen lifted ABOVE the page so it survives a navigation. The
  topbar stays with the page, because the crumb is the page.* **They are siblings that never share a
  render, and threading a provider between them would put a client boundary around the whole shell to
  carry one boolean.** `lib/rail.ts` already solves this exact problem with `pantara:rail` — this is
  that idiom, on the same window, for the same reason.

---

## ⛔ ② THE HOME PAGE IS THE MAP — AND HE CALLS THIS THE MOST IMPORTANT THING

⚑ **DRIVEN BEFORE: 0 of 20 place links on the index carry a one-line description, and a build report
about our own work takes 24% of the page.**

- [x] **S4 · ⛔ HOME ANSWERS "WHERE DO I GO" AND NOTHING ELSE.** **Every place, named, with ONE line
  in `VOICE.md`'s voice saying what it is for** — *the copy already exists three times over in the
  code and the ⌘K overlay and disagrees with itself; **pick one, delete two.***
  ✅ ⛑ **AND THE DRIVEN CLAIM ABOVE THIS SECTION IS STALE: all 20 place links ALREADY carry a
  one-line description, and "pick one, delete two" was already done.** *Round eleven's `FB6` made
  four places read one string — `surfaces.ts`'s `plain`. Driven today: 20 chips, 20 `plain` lines.*
  ⛔ **WHAT WAS ACTUALLY WRONG WAS THE ORDER. The map was the SEVENTH section, below four drawings
  and a build report.** *It is the second now, directly under the hero, and `npm run job` confirms
  it: "Every place in Pantara" is what a stranger sees first at 1440.*
  ⚑ **What did NOT move, and why: the hero stays first.** *It is the one screen a stranger reads
  before they know what any of the twenty places are. Everything BELOW the map is the argument, and
  an argument after the directions is a different page from an argument before them.*
- [x] **S5 · AND EACH ONE CARRIES ITS OWN LIVE STATE.** *Not a description — a fact.* **"Nine jobs you
  could take" · "Two waiting on your tick" · "£12,400 released this week."** ⛔ **A map that shows
  where things are HAPPENING is navigation; a list of names is a table of contents.**
  ✅ **`src/lib/atlas.ts` — one live fact per place, all twenty, read off the record on every
  render.** *61 jobs you could take · 27 jobs you hold · £49.7k released this week · 4% in India
  against a 38% median · 0 credits left this month.*
  ⛔ **AND IT IS STATED ONCE, WHICH IS THE HALF THAT MATTERS.** *`Rail.tsx` carried its own
  definitions of "my work" and "the inbox", and its own comment records why: **the rail said 11, the
  page said 24 and the hero said 17, because three files each had their own idea of what my work
  is.** A map with a fourth idea would be that fault with a nicer view — so the rail's badges read
  `atlas.ts` too.*
  ⚑ **Two figures were about strangers on the first pass and are about YOU now:** *money summed every
  release on the record (£205.9k) under a line on your own money door, and onboarding counted the 63
  members who finished it.* ⚑ **A ZERO STAYS ON THE PAGE, quietly — a map that shows only the busy
  places hides where you are needed.**
- [x] **S6 · ⛔ DELETE THE BUILD REPORT.** *It is about our process, on the page a member opens most.*
  ✅ **Gone, with its nineteen CSS rules and the two `npm run dead` found afterwards.** *Round eleven
  folded it into a `<details>` and argued the fold was enough; a quarter of a stranger's first screen
  being an internal objectives table is a subject problem, not a disclosure one.*
  ⛔ **MOVED, NOT LOST, AND YOUR WINDOW IS BETTER FOR IT: `MANIFEST.tsv` holds every row and
  `npm run spec` drives fourteen of them against the objectives' own claims in a real browser — a
  harder instrument than a table that could only ever repeat what somebody typed into it.**
- [x] **S7 · `npm run job` STILL BINDS: one primary action above the fold, first-second-third against
  what the page is FOR.** ⛔ **Home's job is now ORIENTATION, so the ranking is judged against that.**
  ✅ **Clean at both widths, and the `SCREENS.md` row was rewritten to the new job first.** *`for` is
  now "Where everything is, and what is happening in each of them"; `first` is "Every place in
  Pantara", which is what the gate measures as the largest thing in the viewport.*
  ⛔ **AND MOVING `TheClose` OUT OF THE HERO BROKE `contrast` — five strings at 2.0, 2.05 and 3.73
  against a floor of 4.5.** *It was tuned for the dark room and landed on paper.* **A component that
  carries its own colours carries its own ground, or it is being moved and recoloured in one
  commit.** *It has a dark `Room` around it where it now sits; nothing inside it changed.*

---

## ⛔ ③ THE STUDIO — AND IT IS NOT A NEW TAB

> ⛔ **`/block/[id]` ALREADY EXISTS. IT BECOMES THE WORKSPACE.** *The fix for five doors and
> twenty-three rooms is not a twenty-fourth room.*

**His words:** *"like Higgsfield has a studio where you can see the entire movie production — manage
and see the project, the profiles of who is working on what, how the business you are building is
being built, deadlines, maps, plans, expected finish times."*

⚑ **EVERY PIECE ALREADY EXISTS, SCATTERED ACROSS SIX PLACES. THIS IS A COMPOSITION JOB, NOT A BUILD.**

- [x] **S8 · THE TREE** — every brick, who holds it, what blocks what, what is free to start now.
  *`BRIEF-7 AD2` built the dependency model; nothing has ever drawn it whole.*
  ✅ ⛑ **DRIVEN FIRST, AND THE BLOCK PAGE ALREADY DREW MOST OF IT.** *It carries `The order` (the
  dependency graph with the longest path marked), `The steps` ("everything in step one can begin
  today"), `What it carries`, `When the money arrives`, `Where it belongs` and `Your part in it`.*
  ⛔ **WHAT IT DID NOT CARRY WAS THE OTHER FOUR: who is on it, when the whole thing lands, what the
  money has actually DONE, and the room.** *`components/Studio.tsx` is those four and nothing else —
  which is what "a composition job, not a build" turns out to mean when you drive the page first.*
- [x] **S9 · THE PEOPLE** — each holder with their record, reachable from the brick they hold.
- [x] **S10 · THE TIME** — deadlines, what is ready now, what waits, expected finish. *`My Work` holds
  this for YOU; the Studio holds it for the PROJECT.*
  ✅ **The expected finish is COMPUTED, not promised: the whole finishes when its last open job
  does, so it is the furthest deadline still standing.** ⛔ *And a project whose jobs are already
  past does not get to quote a clean date — the figure carries "3 of them are already past" beside
  it, because a figure that states a thing the rows underneath contradict is the fault both `job`
  and `walk` exist to catch.*
- [x] **S11 · THE MONEY** — held, released, outstanding, for this block. *Three different things on
  one job, already modelled.*
  ✅ **Three figures, and each answers a different question.** *`Held` has left an issuer and not
  arrived · `Released` has arrived · `Outstanding` is money nobody has moved yet. `When the money
  arrives` was already there and is a different fact — payment TIMING, not where the money is.*
- [x] **S12 · ⛔ THE ROOM — AND IT IS ALREADY BUILT.** *The Inbox derives group membership from who
  holds the bricks.* **Surface that room IN the Studio. Nobody creates it; it exists because the work
  exists.**
  ✅ **It was already built and nobody had ever surfaced it.** *`content.ts` makes `th-blk-<id>` per
  block with `members: holders` — computed, not stored. The Studio renders it: the faces, the count
  with the sentence that explains where it came from, the last thing said, and the door in.*
- [x] **S13 · ⛔ THE WORKROOM FOLDS IN AND STOPS BEING A PLACE.** *Its calls belong to a project.*
  ⚑ **It was never in the rail and that was not an oversight — it was never a destination.**
  **RAISE, do not decide: does it disappear entirely, or stay as a thin cross-project diary?**
  ⛔ **RAISED, NOT DECIDED — `THE-ORDER.md` §② carries it. Nothing was deleted.**
  ⚑ **AND THE LINE'S OWN PREMISE IS HALF TRUE, WHICH IS WHY IT COULD NOT BE DECIDED HERE.** *Driven
  before writing:* **28 calls. 17 have a brick as their subject and only 3 of those 17 belong to a
  brick inside a project. Eight are about a society and three about a venture — neither of which has
  a project to fold into at all.** *So "its calls belong to a project" is true of three calls in
  twenty-eight, and folding on that basis would put twenty-five somewhere they do not belong.*
  ⛔ **WHICH MAKES IT HIS QUESTION AND NOT A MEASUREMENT PROBLEM: the eleven society-and-venture calls
  are either a thing this product does, in which case the Workroom has a subject nothing else covers,
  or they are a thing it should stop doing.** *That is a decision about what Pantara is for.*
- [x] **S14 · ⛔ AND ONE DOOR HE HAS NOT GOT: "MY PROJECTS".** *There is no index of the blocks you are
  in.* **Build it, and it is the sixth rail link.**

---

## ⛔ ④ REFERO AND MOTION+ — THE STUDIO IS A NEW COMPOSITION AND MUST BE DRAWN

  ✅ **`/projects`, and it is the sixth rail link.** ⛑ *Driven before building: `/make` holds two
  tabs and reads `BLOCKS` nowhere, so a member holding work in seventeen projects could only ever
  arrive at one sideways, from a brick that happened to belong to it.*
  ⛔ **ITS ONE DESIGN DECISION: what is waiting on YOU is separated from what is waiting on somebody
  else, and sorted first.** *They are different problems — one you can do this afternoon, the other
  you can only watch — and a single count of "open" answers neither. Sorting by size would bury the
  one job you could close today under sixteen that are somebody else's.*
  ⚑ **Registering it found three places that would have gone stale:** `SURFACE_STATUS` is keyed by
  slug and the home page reads it unguarded · `TOTAL_OBJECTIVES` sums the `objectives` column, so it
  is `0` and honest rather than a number invented to look complete · and the map's heading said
  "Twenty places" as a literal, which round three had already caught once on this exact line.
- [x] **S15 · ⛔ REFERO FIRST, `platform: "web"`, AND OPEN THE IMAGES.** *Search the surface class:
  **a production dashboard · a project workspace · a dependency graph · a team roster · a delivery
  timeline.*** **Take how a reference ORDERS a workspace and where it puts the one thing that
  matters.** ⚑ **Its FLOWS layer answers the Studio directly — a project IS a flow.**
  ✅ **`notes/studio-references.md` is the lock, written before a line of the Studio.** *Runey's
  project page `330d9bf7`, **opened** — the order is the whole lesson: what it is · what it is worth ·
  when it happens · who is doing what, with a row of figures where **each is a DIFFERENT KIND of
  money rather than five slices of one number**. Aboard's org chart `f1886045`, **opened** — hairline
  connectors, colour on the node, a count of what hangs beneath. Runey's tasks tab `0efe0173` and
  Amie's week `eb26d488`, read.*
  ⛔ **WHAT IS REFUSED, AND IT IS THE SHARPEST LINE IN THE LOCK: Runey's fifth card, `Expenses`.**
  *This product has no such concept, and a card added to make a row of five is a figure invented to
  fill a grid — the one thing `house.ts`'s opening comment forbids.*
  ⚑ **And the flows layer answers it directly: a project IS a flow, so the Studio is not a
  destination but a LOOP — you arrive from a brick and every door out leads back to a brick with
  something different true about it. A workspace whose exits all lead away from the work is a
  report.**
- [x] **S16 · MOTION+ FOR WHAT THE STUDIO DOES THAT NO OTHER PAGE DOES.** *A dependency unlocking when
  its predecessor closes. A brick changing hands. A block assembling from its pieces.*
  ⛔ **`MECHANISMS.md` binds — no mechanism counted twice. These are movements nothing else in the
  product makes, so they earn distinct ones.** **`readMcpResource "motion://examples/react/<name>"`,
  take the source, name it in a comment.**
  ✅ **ONE OF THE THREE IS BUILT AND THE OTHER TWO ARE REFUSED IN WRITING.** ⛔ **A LINE NAMING THREE
  MOVEMENTS IS NOT A LICENCE TO INVENT THREE: two of these are TRANSITIONS, and the seeded record
  does not make them.** *Every dependency is already in its final state when the page is served and
  every handover happened weeks ago, to the day, on the brick. A dependency that unlocks on arrival
  is the page pretending to watch something finish — which is the argument `/flows` already lost.*
  **`STILL.md` carries all three refusals with the condition that would reverse each.**
  ⚑ **AND THE THIRD, *a block assembling from its pieces*, is refused on `MECHANISMS.md`'s own rule:
  `The order` already spends `path drawing · pathLength` drawing the graph, and an assembly on the
  same page is the same idea twice.**
  ✅ **WHAT IS REAL IS KEEPING YOUR PLACE IN A COLUMN OF DEADLINES** — `components/StudioWhen.tsx`,
  from `motion://examples/react/scroll-highlight` (MotionScore S). `onViewportEnter` with
  `viewport.margin: "-28% 0px -68% 0px"` — a reading band a third of the way down rather than the
  whole screen — **driving React STATE, which is what separates it from `whileInView`: the row
  carries a fact, not a style.** Registered as mechanism 32 of 32 Motion+, 58 in all.
  ⛔ **AND §④ EXACTLY: THE COMPOSITION IS TAKEN AND THE STYLING IS REFUSED.** *The example dims every
  other item to `opacity: 0.3`. On a column of dates and overdue counts that puts every row a reader
  is NOT on under its contrast floor, and standing rule 1 says a surface is legible AT REST.*
  **Nothing dims. Driven at 1440: the row in the band gains a 3px rule in the brand and its date goes
  to `#1b1420`; all four others hold `#6f6676` unchanged.**
  ⚑ **AND DRIVING IT FOUND A FAULT THE CODE COULD NOT SHOW: a `1fr` title column put eight hundred
  pixels of nothing between a job and its deadline on a 1180px panel** — the same join-two-lists-by-
  eye fault `notes/studio-references.md` ③ refuses. The title now hugs to 34rem and the slack falls
  off the end. `notes/shots/studio-when.png`.

---

## ⛔ ⑤ EVERY FLOOR ALREADY BUILT STILL BINDS

`npm run job` · `walk` · `contrast` · `measure` · `mechanisms` · `voice` · `reach` · `spec` · `seed`.
**A `SCREENS.md` row is written BEFORE each surface is touched.** **SUBTRACT BEFORE YOU ADD — but this
round may also MOVE, and moving is most of it.** **A ground is a distinction.**

---

**Commit every step named for the step. Read at 1440 and 390, and read `innerText`. Keep 3300 up.**

> ⛔ **AFTER A COMPACTION: `git status --short` · `git log --oneline -8` · `cat BRIEF-18.md` ·
> `npm run job && npm run walk`.**
> # ⛔ **DO NOT STOP.**
