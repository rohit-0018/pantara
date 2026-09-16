# ROUND NINE — FIVE ROUNDS OVER EVERY TAB, IN PARALLEL, UNTIL IT IS THE BEST PRODUCT ANYBODY HAS SEEN

**`BRIEF-7.md` and `BRIEF-8.md` are closed. This is the live file and it is not a checklist of features.
It is a METHOD you run over the whole product, five times.**

---

## ⓪ ⛔ WHY THIS EXISTS — READ IT AND MEAN IT

> **"I want the builder to pursue its passions in pursuit of making this the world's largest company.
> This must be the best product ever. I mean it."**

**He is not asking for a polish pass. He is asking you to treat this as the thing you would build if the
company's whole future rested on how it looks and feels — because it does.**

⛔ **HIS VERDICT ON WHERE IT STANDS: *"I do not see many major UI/UX improvements… the front page looks
sad and still… the Premium cards look plain… certain tabs are repetitive."*** *The functionality is
landing. The craft is not yet at the level he is paying for.*

---

## ① ⛔ HOW THIS ROUND IS RUN — THIS PART IS NOT OPTIONAL

> ⛔ **THE SHAPE, IN ONE SENTENCE, BEFORE ANY DETAIL:**
> **ROUND ONE IS A SINGLE PASS THAT DECIDES THE SHARED LANGUAGE. ROUNDS TWO TO FIVE RUN ONE AGENT PER
> TAB, ALL TABS AT ONCE, EACH BUILDING INSIDE THAT LANGUAGE.**

**AGENTS RUN IN PARALLEL, ONE PER TAB, FROM ROUND TWO ONWARDS.** *His instruction: "I want the builder
to have many agents running checking every tab."* **Every surface gets its own agent, they run at the
same time, and each one applies ALL SIX LENSES below together.**

⛔ **AND THE WHOLE THING RUNS FIVE TIMES.** *"Five rounds of this being done for every tab."* **A surface
is never finished after one pass. Round two looks at what round one produced and goes further. So does
three, four and five.**

### ⛔ TWO THINGS THAT WILL GO WRONG IF YOU RUN IT NAIVELY, AND HOW THEY ARE PREVENTED

**PROBLEM ONE — TWENTY PARALLEL AGENTS CANNOT SEE EACH OTHER, AND "ONE THEME, EVERY TAB DIFFERENT" IS
THE EXACT INSTRUCTION THAT BREAKS UNDER THAT.** *Twenty agents each making a tab "its own" with no
shared decision produces twenty unrelated tabs, which is the incoherence he has complained about from
the beginning. Parallelism without a shared spine is how a product stops looking like one product.*

> ⛔ **SO ROUND ONE IS NOT PARALLEL AND IT BUILDS NO TABS.** *It is a single short pass, measured in
> hours rather than days, that produces exactly four things and then stops:*
>
> **① `ROUTES.md` — THE TAB-TO-ROUTE MAP, AND IT COMES FIRST.** *Read `src/lib/progression.ts` and the
> `app/` tree, and write one row per tab: its name, every route it owns, every file under those routes,
> and every shared file it merely imports. **Without this map the ownership rule below is unenforceable
> and twenty-one agents will clobber each other.** Build it before anything else.*
>
> **② `SYSTEM-9.md` — the shared design language.** *What varies per tab and what never varies · the
> motion vocabulary and which Motion+ sources each piece comes from · the dimensions in which a tab is
> allowed to differ.*
> ⛔ **AND IT IS SOURCED LIKE EVERYTHING ELSE — this is the one artifact that could quietly be written
> from your own taste, and it is the one every tab then inherits for five rounds.** *Research it: how do
> the products you admire hold one identity across many different screens? Pull references for THAT
> question specifically, cite them in the file, and derive the language from what you find. `DESIGN.md`
> already holds the reference lock this product was built on — start there, do not contradict it.*
>
> **③ `ROUND-9.md` — the grid.** *One row per tab per round, rounds two to five. Round one has no tab
> rows because it builds no tabs.*
>
> **④ ⛔ THE SHARED-CHROME FIX PASS — AND IT IS BOUNDED.** *Fix the faults that live in components more
> than one tab imports. **Bound it like this: list those components from `ROUTES.md` first, open each
> one, and fix what is BROKEN — not what could be better.** Improvement is what rounds two to five are
> for; this is triage, and it ends when that list is walked.*
> **The credits control that hides between items is fixed here.** ⚑ *The Wire's right column that does
> not follow the scroll is NOT shared chrome — it is a Wire file — so it belongs to the Wire's own
> round-two pass unless your list shows the sticky behaviour comes from a shared layout.*
>
> **Rounds two to five run in parallel, and every agent reads `ROUTES.md` and `SYSTEM-9.md` first and
> builds inside them.**
>
> ⛔ **AND EACH OF ROUND ONE'S FOUR ARTIFACTS GETS ITS OWN COMMIT THE MOMENT IT IS FINISHED**, named for
> what it is. *Round one is the only window in this whole commission where no file is yet carrying the
> state, so the commits are what carry it. A compaction mid-round-one then costs nothing.* **A tab may propose an addition to the shared language; it may not make one
> silently.**

**PROBLEM TWO — PARALLEL AGENTS WRITING SHARED FILES WILL CLOBBER EACH OTHER.** *`src/app/globals.css`
is 647 lines, `src/lib/palette.ts` is 73, `motion.theme.ts` is 55, and there are **69 shared
components**. Concurrent writes to those are a merge hazard that has already cost this build real work.*

> # ⛔ **AND HERE IS THE THING A FILE RULE CANNOT FIX: TWENTY-ONE AGENTS SHARE ONE WORKING TREE, ONE GIT
> # INDEX, ONE `node_modules` AND ONE DEV SERVER.**
> *One agent's type error blanks `localhost:3300` for the other twenty, while every one of them is
> required to read the rendered page before calling anything done. One `git add -A` stages another
> agent's half-written file. Two `npm install`s corrupt the lockfile. **No ownership rule about text in
> files touches any of that.***
>
> > ## ⛔ **SO THE PARALLEL AGENTS DO NOT WRITE CODE. THEY READ, JUDGE AND PROPOSE. YOU ARE THE ONLY
> > ## WRITER.**
> >
> > **His words were *"many agents running CHECKING every tab"*, and that is exactly the shape.**
> > **Each tab agent is READ-ONLY.** *It opens the tab in the browser at 1440 and 390, reads its code,
> > applies all six lenses, does its own refero and Motion+ research, and writes ONE file —
> > `notes/<tab>.md` — containing: what is broken, what should change, the references and Motion+
> > sources it found with their ids, the exact code it proposes taking, and the two things it would
> > invent.* ⛔ **It edits no source file, runs no install, makes no commit, and never touches the dev
> > server.**
> >
> > **YOU then implement, tab by tab, in the single tree, committing as you go.** *You are fast because
> > the research, the judgement and the source-hunting are already done and sitting in twenty-one files.*
> >
> > ⚑ **THIS IS WHAT MAKES THE PARALLELISM SAFE AND IT COSTS NOTHING HE ASKED FOR.** *The expensive,
> > slow part — reading every surface, searching refero, opening images, pulling Motion+ source — is
> > what runs twenty-one ways at once. The cheap part, typing, stays serial where it cannot corrupt
> > anything.*
>
> ⛔ **OWNERSHIP, NOW TRIVIAL: the only file a tab agent writes is `notes/<tab>.md`.** *It may not edit
> `globals.css`, `palette.ts`, `motion.theme.ts`, any component, any route, `package.json`, or anything
> else. `ROUTES.md`'s "shared files it imports" column is INFORMATION FOR YOU, never a grant to the
> agent — nothing in `ROUTES.md` grants write access to anybody.*
>
> ⛔ **AND THE CO-ORDINATION FILES ARE THEMSELVES A CLOBBER HAZARD — THIS IS THE TRAP THIS SECTION WAS
> ABOUT TO WALK INTO.** *Twenty-one agents appending to `SYSTEM-9.md`, `ROUND-9.md` and `INVENTED.md`
> concurrently is the same fault the ownership rule exists to prevent.*
> **So each agent writes ONLY its own file: `notes/<tab>.md`** — carrying its requests for shared
> changes, its round row, and its two inventions. **The co-ordinating pass between rounds merges every
> `notes/<tab>.md` into `SYSTEM-9.md`, `ROUND-9.md` and `INVENTED.md`, applies the queued shared
> changes, and re-runs `walk`. No tab agent ever opens a file another agent might be writing.**
>
> ⚑ **AND `npx shadcn@latest add @motion/<section>` WRITES INTO SHARED COMPONENT PATHS, so a tab agent
> may not run it.** *A tab that wants a Motion UI section names it in `notes/<tab>.md`; the co-ordinating
> pass installs it, restyles it to Pantara, and tells the tab where it landed.*
>
> ⛔ **`notes/<tab>.md` IS ALSO THE COMPLETION MARKER, AND A TAB AGENT WRITES IT AS ITS LAST ACT.** *So a
> half-finished tab never looks finished, and after any stop or compaction you re-launch only the tabs
> with no notes file for the current round. **Never re-run a tab that has one.***

⛔ **THE SIX LENSES APPLY TOGETHER AND THE ORDER DOES NOT MATTER.** *"They all apply together and the
order does not matter as they all intersect with one another."* **Do not treat them as six sequential
jobs. One agent, one tab, all six at once.**

---

## ② THE SIX LENSES

### LENS 1 · WHAT IS BROKEN

**Interactions that lead nowhere. Bugs. Things that scroll wrong, display wrong, or are simply not done
properly.** ⛔ *"There is a large variety of this throughout the platform."*

**His two worked examples, which are TESTS and not the scope:**
- **The credits control bottom-left gets hidden between items** in every tab.
- **The Wire's right-hand column does not follow you down as you scroll**, the way Twitter's does.

### LENS 2 · NAVIGABILITY, AND WHAT IS ACTUALLY WORTH DISPLAYING

**Analyse every tab and every single thing on it: what it is meant to display, what information is
necessary, and what is not.**

- ⛔ **The point of each tab must be instinctively clear to a new user.**
- ⛔ **Most tabs still carry AI jargon. Remove it.** *He has now raised this in six consecutive rounds.*
- ⛔ **DO NOT REMOVE FUNCTIONALITY unless you replace it with something better.**
- **Not too text heavy. Not too sparse. Clear and BEAUTIFUL.**
- **Use every opportunity for animation and interactive elements while you are in there.**
- **His example: the Pantara Analyst should be as clear and as central as the Inbox, not tucked at the
  bottom.** *Ask that question of every element on every tab: why is this here, and is here right?*

### LENS 3 · VISUALS, COLOUR, SHAPE, AND EVERYTHING DISPLAYED

> ⛔ **ONE THEME THROUGHOUT — CLEAN AND HIGH LEVEL — AND YET EVERY TAB SLIGHTLY DIFFERENT.**

> ⚑ **AND THIS RESOLVES A TENSION WITH `BRIEF-4.md` §T.** *§T says build from the reference FURTHEST
> from what this product already looks like — that rule exists to stop you regressing to the same
> template, and it still binds WITHIN a tab. It does NOT license a tab to leave the shared system. Take
> the distant reference's COMPOSITION and RHYTHM; express it in `SYSTEM-9.md`'s language.*

**Both at once, which is the hard part.** *"Unique to the tab or consistent throughout the platform, and
actually both, which is most of the time."* **The consistency is the system; the difference is how each
tab's own job is expressed in it.**

- ⛔ **DO NOT LIMIT HOW MANY.** *"There can be a million interactions and animations."* **Every corner of
  every tab. Do not ration.**
- ⛔ **REFERO AND MOTION+ ONLY. You are NOT ALLOWED to make AI slop or invented shapes.**
- **Think about every detail.** *"Look at the Premium tab — the cards look plain. There can be way
  crazier animations when you hover or do anything."*
- **Every animation supports what the tab is FOR.** Motion that does not explain something is decoration.

### LENS 4 · EVERY INTERACTION, AND THE FUNCTIONALITY THAT SHOULD FOLLOW IT

**Look at every single possible interaction on every tab — every click, every keystroke, every hover —
and invent the logical or creative improvement that belongs there.**

**His example, again a test and not the scope:** *"When you reference a brick or tag Pantara Analyst, it
could come with the colour it has in the tag in the Wire, and maybe it can have an animation."*

- ⛔ **FOLLOW THE CHAIN.** *"If a chain of functionality is started we should go through with it, and if
  it leads to another logical piece of functionality, add it after."* **Do not build half a mechanism.**
- ⛔ **A TAB THAT LACKS FUNCTIONALITY GETS FUNCTIONALITY**, invented through the same process.
- ⛔ **ANYTHING NEW GOES BACK THROUGH THE WHOLE METHOD.** *New functionality gets its navigation
  question, its visual treatment and its motion, from refero and Motion+, in the same pass.*
- **Less repetition. More uniqueness and style, inside the brand you already chose.**

### LENS 5 · SHOCK HIM

> ⛔ **"I want to be shocked by every tab. The visuals and the functionality and navigability need to be
> WOW."**

- **Free rein with Motion+ and refero. Take infinite code and use it for visuals and elements that
  scream WOW.**
- ⛔ **Especially the landing page and the front door.** *"Looking at the front page it looks sad and
  still."* **It has been rebuilt three times and it is still not there.**
- **No AI text, no AI fonts, no rubbish anywhere.**
- **And the small things count too:** *"Hot bricks — why was there no animated flame? These little
  things, as well as the lacking bigger animations."*

### LENS 6 · QUESTION THE DECISIONS THAT ARE ALREADY MADE

**Do not only improve what exists. Ask whether what exists is right.**

**His example: *"When you click the All 20 tab — is the way the tabs are currently unlocked logical? NO,
it is not. Think about how it can be done in a proper manner."*** **So re-open it, and re-open anything
else that does not survive the same question.**

> ⛔ **BUT THAT FILE IS ALSO THE SWEEP'S OWN SCOPE, AND CHANGING IT MID-SWEEP CHANGES WHAT YOU ARE
> ITERATING.** *`src/lib/progression.ts` defines both the unlock order AND the list of tabs.*
> **So: the unlock logic is redesigned in the CO-ORDINATING PASS between rounds, never by a tab agent
> mid-round, and `ROUTES.md` is regenerated immediately afterwards.** *If the change adds or removes a
> tab, the grid gains or loses its rows there and the next round picks it up.* ⛔ **A tab added late gets
> its OWN five rounds, run back-to-back after the main sweep closes — "five rounds over every tab" means
> every tab, not every tab that happened to exist on day one.**

⛔ **AND GO FURTHER THAN HE ASKED, GENUINELY:** *"I want the builder to follow any other path which
leads to improvements in the platform in any manner which I may have missed, and I want that to be
really true."*

**Think about what a member would actually use and how their life could be made easier.** *His own
example of the kind of thinking he means: a journal tab, integrated with the Analyst, giving suggestions
based on what the member writes.* ⛔ **That is an ILLUSTRATION of the thinking, not a request. Find the
ones he has not thought of.**

---

## ③ ONBOARDING IS ITS OWN PIECE OF THINKING

⚑ **AND IT IS ALSO A TAB WITH AN AGENT, SO BE CLEAR WHICH IS WHICH: the data-and-questions design below
is done ONCE, in round one, as part of `SYSTEM-9.md`. The onboarding TAB then runs the six lenses in
rounds two to five like every other tab, building on that decision.**

⛔ **It needs designing properly, and the design question is a data question.**

**Think logically about which questions are worth asking so that the platform collects as much as it
can for every feature — so the member gets the best possible customised experience from their first
session.** *His illustration: ask questions, then suggest societies to join on the spot.* **Follow that
logic across every feature the product has, not only societies.**

---

## ④ THE RULES THAT DO NOT BEND

1. ⛔ **REFERO FOR EVERY SURFACE. MOTION+ FOR EVERY MOVEMENT. NOTHING INVENTED AT YOUR OWN DESK.**
   *Take as much code from both as is useful. `walk` rule 14 already fails an animation with no source.*
   > ⚑ **AND THE WORD "INVENT" MEANS TWO DIFFERENT THINGS IN THESE FILES, SO HERE IS THE LINE.**
   > **FORBIDDEN:** *originating a raw visual or a raw motion from your own taste — a shape, a timing, an
   > easing, a curve, a layout idea with no reference behind it.*
   > **REQUIRED (standing rule 4, two per surface):** *deciding WHICH sourced thing to use, WHERE it
   > goes, WHAT it is bound to, and inventing FUNCTIONALITY nobody asked for.*
   > **Composition and choice are yours. Raw shapes and timings are sourced. If you cannot name a
   > source for a shape or a duration, you have crossed the line.**
1b. ⛔ **AND IF A SOURCE IS GENUINELY UNREACHABLE — refero unauthenticated, an MCP down, a tool
   erroring — THAT IS THE ONE THING YOU STOP AND SAY.** *Say it in one line, name which tool and what
   you tried, and work on something the outage does not block. **Do not fill the gap from your own
   taste and do not carry on silently** — unsourced composition would pass every check we have, because
   `walk` rule 14 audits MOTION provenance and nothing audits VISUAL provenance.*
2. ⛔ **THE BRAND STAYS.** The palette in `globals.css`, the twelve domain hues, the three faces, the
   radii and the mark are settled. **Variety lives inside them, never beside them.**
3. ⛔ **NO FUNCTIONALITY IS REMOVED** unless what replaces it is better.
4. ⛔ **EVERY SURFACE STAYS CORRECT AT REST**, and every claim is read on the rendered page at 1440 and
   390 before it is called done.
5. ⛔ **BUILD WITHOUT STOPPING.** When a tab is finished, the next thing you write is the next tab's
   work. Compaction is free and is never a reason to pause or to ask.

---

## ⑤ HOW TO KNOW A ROUND IS DONE

**Keep `ROUND-9.md` at the repo root: one row per tab per round, five rounds, marked as you go, carrying
what changed and what you found.** *It is your resume state and his window into the sweep.*

⛔ **A tab is done for a round when: nothing on it leads nowhere · a new user could say what it is for
without reading · it carries motion in every corner that earns it · it is visibly its own place while
unmistakably this product · and something on it would make him stop and look.**

### ⛔ AND AT THE END OF EVERY ROUND, BEFORE THE NEXT ONE STARTS

1. **A COHERENCE PASS.** *Open every tab you changed, side by side, and ask whether they still read as
   one product. `npm run walk`'s sameness rule proves they are not identical; nothing proves they still
   belong together except looking. **If a round has made the product incoherent, the round is not
   finished.***
2. **APPLY THE QUEUED SHARED CHANGES** from `SYSTEM-9.md` in one co-ordinating pass, then re-run `walk`.
3. **⛔ HE LOOKS BETWEEN ROUNDS.** *Keep `/` honest and `ROUND-9.md` current so he can see what changed
   without asking. **You do not pause for him** — but five rounds in a direction he has not seen is how
   three landing pages were built and thrown away, so make each round visible as it lands.*

⚑ **AND ON VOLUME: "do not limit how many" is about AMBITION, not density.** *Every animation still
names its condition and earns its place. A surface crowded with motion fails the same test as a surface
crowded with text — he asked for clean AND beautiful, and both words bind.*

### ⛔ THE TABS, AND DERIVE THE LIST RATHER THAN TRUSTING THIS ONE

**`src/lib/progression.ts` is the authority — read it and build the list from it.** *At the time of
writing it holds nineteen places — `analyst · clerk · consensus · flows · inbox · life · market · money ·
network · onboarding · premium · race · record · seo · societies · trust · wire · work · workroom` —
plus the Workshop from round seven, plus `/welcome`, the front door, which is not in that file and is
the surface he has rejected three times.* **If the file and this paragraph disagree, the file wins.**

⛔ **`SYSTEM-9.md` AND `ROUND-9.md` DO NOT EXIST YET. You create both in round one.** *`SYSTEM-9.md`
first, before any tab is touched; `ROUND-9.md` as the grid you fill in as you go.*

**Every place, plus the front door. Five rounds. Do not report between them.**

> # ⛔ THE RESUME RULE — ONE RULE THAT COVERS EVERY POINT A COMPACTION CAN LAND
>
> **COMMIT EVERY STEP THE MOMENT IT IS FINISHED, AND NAME THE COMMIT FOR THE STEP.** *Then `git log` is
> the resume state at every moment of this commission and there is nothing else to keep current.*
>
> | where it can compact | what tells a recovering session where it was |
> |---|---|
> | between round one's four artifacts | one commit each: `ROUTES.md`, `SYSTEM-9.md`, `ROUND-9.md`, then the fix pass |
> | **inside the shared-chrome fix pass** | ⛔ **one commit per component fixed, naming the component.** *The list from `ROUTES.md` minus the components already named in commits is what is left* |
> | during the parallel fan-out | `notes/<tab>.md` exists or it does not. **Re-launch only the tabs with no notes file for this round** |
> | while you implement a tab's notes | **the tab's `ROUND-9.md` row is written in the same commit as its implementation** — a tab with notes but no row is implemented-not-yet or not-yet-started, and its commit tells you which |
> | **inside a co-ordinating pass** | ⛔ **one commit per queued change applied**, naming it. *The unapplied remainder is whatever is still in the `notes/` files and not yet in a commit* |
>
> ⛔ **NEVER BATCH A COMMIT ACROSS TWO STEPS.** *A commit that covers three things tells a recovering
> session nothing about which of the three finished.*

⛔ **AND TWO THINGS `CLAUDE.md`'S TICK RULE CANNOT COVER, BECAUSE THIS FILE HAS NO TICKABLE LINES:**
- **A `ROUND-9.md` ROW IS THIS FILE'S TICK, AND YOU WRITE IT** — you are the only writer, so marking the
  row in the same commit as that tab's implementation is trivial and contradicts nothing.
- **THE COMMISSION ENDS WHEN ROUND FIVE'S COHERENCE PASS CLOSES AND `walk` IS CLEAN.** *Then, and only
  then, you write ONE report: what changed per tab across the five rounds, what you invented, what you
  re-opened, and what you would do in a sixth round. Not before.*
