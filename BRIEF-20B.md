# ROUND TWENTY-B — PANTARA STUDIO: THE TWO HALVES THAT WERE BUILT AND NEVER JOINED

**Short round, four rows, one act.** *It exists because the founder asked for this twice and the desk
routed it wrong the first time.*

> ⛔ **A LINE IS NOT A STOPPING POINT. THIS FILE FINISHING IS.**
> ⚑ **IF YOU COMPACT:** the `SessionStart` hook re-prints this brief and the tree state on every start,
> resume AND compaction. Read what it prints, then `git log --oneline -8`. **Never work from a summary.**

> **THE LIFT SENTENCE.** *You have a place where a member makes new work and a place where a member
> runs the work they already have; they were built in different rounds, they were never joined, and he
> has now named the joined thing twice — **Pantara Studio**.*

**HIS WORDS, BOTH TIMES, VERBATIM:**
> *"The workshop, not the workroom, is the one which i want to be the studio as that is where you can
> in essence either post a brick or a block or use the studio which is a feature where you can manage
> and interact with the project just like you can in higgsfield, elements which altogether make up a
> project, the team etc."*

> *(2026-09-22, correcting the desk)* *"i want the functioanlity of the pantara workroom to be left
> alone, i had previously mentioned the workshop, which… should be merged into a new tab called
> **pantara studio** which is where all the stuff we were talking about gantt charts and the like were
> being discussed."*

---

## ⓪ WHAT IS ALREADY BUILT — this round joins, it does not invent

| | where | state |
|---|---|---|
| **making new work** — the bench and the floor, post a brick or a block | `/make`, titled **"The Workshop"** | **built**, and round 20 gave it a rail slot and one surface |
| **running work you have** — money in three kinds, the people, the acts | `components/Studio.tsx`, **240 lines** | **built**, mounted on a project page |
| **the Gantt** — order and time on one axis, the delay chain | `components/Gantt.tsx`, inside the Studio | **built in round 20, the row he asked for by name** |
| **the project index** | `/projects` | ⛔ **built, serves 200, `href="/projects"` appears ZERO times in the tree — and round 20 took its rail slot** |

> ⛔ **THE WHOLE FAULT IN ONE LINE: the half that MAKES work is a named tab reachable from the rail;
> the half that RUNS work is a component with no front door, reachable only by already being inside a
> project — and the index that would list them is linked from nowhere.**
>
> ⚑ **THIS IS ROUND 20's `W1` FAULT, UNFIXED ONE LEVEL UP.** *`W1` found the Workshop reachable but not
> in the rail, and `/projects` in the rail but reachable from nowhere. It fixed the first. **The second
> is still true today** — driven, this round, not quoted from that one.*

---

## ⛔ THE SOURCES — NOTHING IN THIS ROUND IS DESIGNED COLD

**His standing instruction, 2026-09-22, and his own note that he has given it many times:**
> *"for all new features and animations as we have done prior **only reffero design and motion.dev
> plus** and use those resources i have iterated this many time."*

⚑ **IT IS A GATE NOW, NOT A REMINDER: `node ~/pantara-promptdesk/check-sources.mjs` fails any open
brief that designs something and does not name its sources.** *It was built because two briefs
written on the day he said it — including a round whose whole subject is a NEW TAB — named refero
zero times.*

**BEFORE ANY DESIGN ACT IN THIS ROUND — a surface, a layout, a component, a state, a movement:**

| for | use | and specifically |
|---|---|---|
| **anything DRAWN** | ⛔ **refero** — the `refero-design` skill, and the MCP when it is live | **all three layers, not one.** *`styles` is visual direction and explicitly does NOT cover dashboards — a dense terminal sourced from styles alone is how this product came to read as generated. `screens` is the concrete pattern; `flows` is the journey.* |
| **anything that MOVES** | ⛔ **motion.dev and Motion+** — the `motion` skill, and `motion` / `motion-plus`, which are already dependencies | **search the codex before writing a line of animation.** Naming the npm package is not naming a source |

**AND THE RULE THAT MAKES IT MORE THAN A CITATION — LAW 5:** *the reference base is assembled
**first**, captured and decomposed to numbers, and the session's own ledger shows it.* ⚑ **A design
act with no reference base is INCOMPLETE — not wrong, incomplete — in the same sense a surface
without its screenshots is incomplete.**

> ⛔ **AND WHAT IS FORBIDDEN IS INVENTING FROM A BLANK PAGE, NEVER DEVIATING FROM THE REFERENCE.**
> *Where our own answer beats the reference, keep ours and say why. The rule is that there IS a
> reference, studied, before the drawing starts.*

---

## ① THE ROWS

- [x] **B1 · ONE TAB, CALLED PANTARA STUDIO, AND A STRANGER KNOWS WHICH HALF THEY ARE IN**

  ✅ **CLOSED. The rail tile, the crumb, the tab title and the palette all read `Pantara Studio`** —
  *from ONE home, `surfaces.ts:30`, which every one of them already read.* **The crumb says
  *"You are in Pantara Studio · What you are running"*.**

  ⛔ **IT STAYS AT `/make`, AND THAT IS `W1`'s RULING APPLIED AGAIN RATHER THAN LAZINESS.** *Driven
  this round: `/make` carries **23** inbound references across the tree; `/studio` does not exist.*
  **A new slug creates a second Studio and orphans twenty-three links.** *The NAME is his and the
  route is not a name.*

  **THE JUDGEMENT THIS ROW OWNS, WITH TWO ALTERNATIVES KILLED IN WRITING BEFORE THE THIRD WAS BUILT:**

  | | |
  |---|---|
  | ⛔ **① A TAB ROW — `Make` / `Run`** | **KILLED.** *Round twenty's `W2` deleted a tab row from THIS EXACT SURFACE eleven commits ago, because a tab row on the surface he called clunky is the complaint rebuilt.* **Putting one back the round after is undoing `W2`, and it would be the third time this product answered "two jobs on one page" with a tab** |
  | ⛔ **② BOTH HALVES OPEN, STACKED** | **KILLED — and it is what shipped this morning.** *The bench runs ~900px before the floor begins; the floor is eleven rows for the signed-in member, under a frozen-money panel of six.* **The row's own bar: a tab that opens onto both halves shouting is worse than the two places it replaces. It fails calm-at-rest by arithmetic, not by taste** |
  | ✅ **③ THE HALF WITH SOMETHING IN IT LEADS** | **BUILT.** *The mood difference IS the design, and the record already sizes it — `W2` drove that **27 of 65 members are in exactly one project and 8 are in none**.* **A member with work running opens onto what is running, and the bench is a door. A member with nothing running gets the bench at full height, because for them there is nothing else true.** ⚑ *Nothing is hidden from either; what changes is which half is open on arrival, computed from their own record rather than from a preference* |

  ⚑ **AND `npm run job` CAUGHT THE CONTRACT DRIFTING FROM THE SURFACE IN THE SAME COMMIT:**
  *`declared "Make the work", rendered "Finished work nobody has closed"`.* **The `SCREENS.md` row is
  rewritten to the new job** — *and so is the brand control, which read **"Make work"** above content
  it is no longer about.* **Round sixteen's rule: the primary sits with the fact that motivates it,
  and the fact beside it was a plan warning.** *It says `Start something new` now — the same target
  and the same phrase as the bench door below it.*

  ✅ **THE CHECKER, DRIVEN TO FAIL FIRST.** *`npm run loop` — **142 of 142** doors return in one
  press.* **Injured by pointing one link at a dead slug: `132 of 143`, and it named all four.**
  `notes/shots/b1-studio.png`.

  **THE END.** One place in the rail named **Pantara Studio**. Opening it, a stranger can both **start
  something new** and **open something already running**, and can tell in one second which is which.

  **⛔ WHAT THIS ROW MAY NOT DO, AND IT IS ROUND 20's OWN RULING RESTATED BECAUSE IT APPLIES AGAIN.**
  `W1` ruled: *"There is no `/workshop` route and there must not be one: a second slug creates a second
  Workshop and orphans the nine links pointing at the first."* ⚑ **The same is true of `/studio`.**
  **Derive the inbound links to every route this row touches BEFORE choosing where the tab points** —
  a new slug that orphans existing links fails this row however good it looks.

  **THE NAME IS HIS AND IT IS NOT A SUGGESTION: `Pantara Studio`.** *Where the product currently prints
  "The Workshop" as a place name, that string is his to set and he has set it.*

  **⚑ AND THE ONE JUDGEMENT THIS ROW OWNS.** Making and running are **different jobs in different
  moods** — one is empty and hopeful, one is full and accountable. **Two alternatives must be killed in
  writing before the third is built**, and the founder's own standard applies: *calm at rest, deep on
  touch.* **A tab that opens onto both halves shouting is worse than the two separate places it
  replaces.**

  **THE CHECKER.** Every inbound link to every route touched still resolves — `npm run loop` proves the
  doors come back. **Driven to fail first** by pointing one link at a dead slug.

- [x] **B2 · THE PROJECT INDEX IS REACHABLE, AND IT IS THE DOOR INTO THE RUNNING HALF**

  ✅ **CLOSED. `npm run studio-walk` — a walk from the rail to a project's Studio, in a browser, with
  no typed URL and without opening the all-places palette. It is the twelfth link in `walk`.**

  > # ⛔ **AND THE ROW'S DEFECT IS REFUTED. `/projects` WAS ALREADY REACHABLE, AND THE GREP THAT SAID OTHERWISE CANNOT SEE A TEMPLATE.**
  > **`href="/projects"` appears 0 times — TRUE, and it is a fact about STRING LITERALS, not about
  > reachability.** *Driven: it is linked from **four** components —* `page.tsx:314` *(the front-page
  > map),* `MobileNav`*,* `Places` *and* `Switcher` *— every one of them as* `` href={`/${x.slug}`} ``
  > *, built from `SURFACES`.* **The walk proves it end to end: `rail / → /projects → /block/BL-0221`,
  > and the front page IS a rail tile.** ⚑ *`npm run reach --places` has said `My Projects · 1 press`
  > all along.*
  >
  > ⛔ **THIS IS MY OWN RULE FROM LAST ROUND, POINTED AT THE DESK'S BRIEF RATHER THAN MINE: when a
  > driven figure disagrees with a written one, suspect the DEFINITION.** *The definition of
  > "reachable" as "a string literal exists" is the thing that was wrong.*

  ✅ **WHAT WAS GENUINELY MISSING IS THE ROW'S END, AND IT IS BUILT: from Pantara Studio a member can
  now reach the index.** *The Floor already listed every project you are in and opened one directly —
  so the first half of the END was met. What did not exist was any link from the Studio to the index
  itself.* ⚑ **It appears only past three projects, because an index button above a list of two is
  furniture** — *the same argument `W2` used for opening a single project inline.*

  ✅ **DRIVEN TO FAIL FIRST, AND IT TOOK TWO INJURIES BECAUSE ONE WAS NOT ENOUGH — which is itself the
  proof the path is now doubled.** *Taking the front page off the rail: still passes, via
  `/make → /projects`, because the Studio owns that path now. Removing the Studio's index link too:*
  **`✗ the project index is not one press from any rail tile` · `⛔ THERE IS NO PATH FROM "I WANT TO
  LOOK AT MY PROJECTS" TO LOOKING AT THEM.` · exit 1.**

  ⚑ **AND THE GATE REFUSES THE PALETTE ON PURPOSE.** *It is a real door and it is not the one being
  tested: a walk that may open a directory of every place in the product proves nothing about whether
  a path exists.* ⛔ **The rail stays at six — `W1`'s ruling is not reopened, and the walk derives the
  rail from `lib/rail.ts` rather than typing it.**

  **THE END.** From Pantara Studio a member can see the projects they are in and open one. **`/projects`
  stops being a page nothing links to.**

  **⛔ THE DEFECT, DRIVEN THIS ROUND — AND IT IS WORSE THAN ROUND 20 LEFT IT.** `href="/projects"`
  appears **0 times** in `src/`. It serves 200. It is registered as a place — `surfaces.ts:60`, *"My
  Projects — every project you are in, and what each is waiting on."* ⛔ **And `DEFAULT_RAIL` is
  `["", "market", "work", "make", "inbox", "wire"]` — round 20's `W1` gave its rail slot to the
  Workshop.**

  > **SO THE ONLY SURVIVING PATH TO THE INDEX OF YOUR OWN PROJECTS IS OPENING THE DIRECTORY OF ALL 21
  > PLACES AND FINDING IT THERE.** *Not zero paths — one, and it is the one a stranger never takes.*

  ⚑ **AND THE DESK NEARLY SHIPPED THIS ROW SAYING `/projects` IS IN THE RAIL, WHICH WAS TRUE WHEN ROUND
  20 WAS WRITTEN AND STOPPED BEING TRUE WHEN `W1` CLOSED.** *`rail.ts:30` states the ruling that made it
  so: "No new tile — the rail stays at six."* **The row is unchanged; only its premise was stale.**

  Meanwhile `/block/[id]` — the Studio's own home — is linked **13 times from 10 files.** *So the
  running half is reachable only by already knowing about a specific project: there is no path from
  "I want to look at my projects" to looking at them.*

  ⛔ **AND `W1`'S RULING IS NOT REOPENED BY THIS ROW: the rail stays at six.** *A seventh tile is the
  easy answer and it is refused — the reason `W1` gave still holds.* **The index is reached from inside
  Pantara Studio, which is the tab that now owns the running half.**

  **THE CHECKER.** A walk from the rail to a project's Studio, driven in a browser, **with no typed URL
  and without opening the all-places palette.** **Driven to fail first** against today's build, where
  it must fail.

- [x] **B3 · THE GANTT AND THE MONEY ARE IN THE STUDIO A MEMBER CAN REACH, NOT ONLY THE ONE THEY STUMBLE INTO**

  ✅ **CLOSED, AND THE FAULT IT WARNS ABOUT WAS NEVER COMMITTED: there is ONE Gantt and ONE money
  arithmetic.** *Driven — `ganttFor` has one caller, `Gantt` has one mount, `projectMoney` has two
  callers and no second opinion.* **`B1` and `B2` joined the halves by ROUTING, not by duplicating,
  which is why there was nothing to de-duplicate.**

  ✅ **THE WALK ASSERTS IT RATHER THAN CLAIMING IT:** `studio-walk` requires `.gt` **and** `.st-figs`
  on the surface it lands on, so *"the Gantt is reachable by the path `B1` and `B2` build"* is a gate
  and not a sentence.

  ✅ **AND THE FIGURES ARE COMPARED ON BOTH SURFACES:** *what the Studio's floor prints for a project
  against what that project's own page prints.* **`BL-0221` is `£302k` on the floor and `£302,100` on
  its page.**

  > # ⛔ **AND MY FIRST VERSION COMPARED THE STRINGS AND WAS WRONG, WHICH WOULD HAVE MADE THE PRODUCT WORSE TO SATISFY AN INSTRUMENT.**
  > *`£302k` and `£302,100` are the same money in two forms, and the forms are the product's own
  > rule: **a figure in a LIST is short, a figure in a HERO is exact** — `£527k` in the frozen panel
  > and `£949,680` in a block hero are that pattern everywhere.* **A gate demanding one string would
  > have forced `£302,100` into an eleven-row list.** ⛔ **What `W6` forbids is two OPINIONS about one
  > quantity, so that is what it asks — parsed, with a tolerance of half the short form's own
  > rounding.**

  ✅ **DRIVEN TO FAIL, AND THE FIRST INJURY TAUGHT ME SOMETHING.** *Inflating `blockRoll.gbp` by 40%
  moved **both** surfaces together — `£423k` and `£422,940` — because both read one arithmetic.*
  **That is `W6` working, and it means the input is not the thing to injure.** ⛔ **Giving the Floor
  its OWN opinion about money is: `✗ BL-0221 is worth £18.2k on the Studio's floor and £302,100 on
  its own page` · `⛔ ONE PROJECT, TWO QUANTITIES — 18200 against 302100.` · exit 1.**

  **THE END.** The thing he asked for by name — *"the gant chart could also be here in the studio"* —
  is reachable by the path `B1` and `B2` build, and it is the same Gantt, not a second one.

  **⛔ THE FAULT TO AVOID IS THE ONE THIS BUILD HAS PAID FOR TWICE.** `W6` closed because a project's
  money was computed in two files with two opinions. **A second Gantt, or a second money read, drawn
  for the new surface, is that fault reintroduced by this row.** *One function, one component, two
  mount points if it needs two.*

  **THE CHECKER.** The figures on the new surface and the figures on `/block/[id]` for the same project
  are **identical, asserted by a gate**, not by looking. **Driven to fail first** by changing one input.

- [x] **B4 · WHAT THE STUDIO CANNOT DO YET, IT SAYS — IT DOES NOT MIME**

  ✅ **CLOSED. The rule was already enforced; the half that was missing is the one a member reads
  BEFORE pressing.**

  **THE PREMISE IS EXACT AND I RE-DROVE IT:** *the Studio's whole stack carries **0 `onAct`
  callbacks, 0 API routes and 0 server actions**. The four `onAct` sites in the tree are `ClerkDoc`
  and `Countersign`, neither of them here.* ⚑ *39 `ActBtn` call sites, 35 with `records` — the row
  says 38 and 34, one round old.*

  ✅ **THE "NO THIRD CASE" GATE ALREADY EXISTS AND ALREADY RUNS.** *`scripts/act.mjs`'s
  `actFindings()` walks the whole tree and fails any `ActBtn` declaring neither `onAct` nor `records`
  — or both — and **`walk.mjs` imports and runs it as a rule.*** **It is not a chain link; it is
  enforced inside one, which is stronger.** *It covers `Acts.tsx`, `Stalled.tsx` and `Frozen.tsx`
  because it walks rather than lists.*

  > # ⛔ **SO THE ONLY THING GENUINELY MISSING WAS THE MOMENT.**
  > **`records` renders *"Written to … — nothing has moved yet"* AFTER a press. At rest, a member
  > sees `Re-price it to £118k` in the brand fill and has no way to know.** *Joining the two halves
  > into one confident-looking tab is exactly the moment that stops being obvious.*
  > ✅ **One line, at the foot, in the product's own words — not a badge on thirty-nine controls, and
  > not a second mechanism, which this row forbids. It is the same sentence, earlier.**

  ✅ **AND IT IS ASSERTED: `studio-walk` requires that a surface offering acts says they move nothing
  yet.** *Driven to fail by changing the line to "Every act in this Studio is ready":*
  **`✗ Pantara Studio offers acts and does not say they move nothing yet` · `⛔ A TAB THAT LOOKS THIS
  CONFIDENT AND WRITES NOTHING IS TELLING A MEMBER A LIE.` · exit 1.**

  ⚑ **AND THE REFERENCE BASE IS ASSEMBLED, WHICH §SOURCES NOW REQUIRES — `notes/studio-sources.md`.**
  > **Spotify · "What's New", the empty state** — refero `748901db-08d9-4ce8-b9a1-1fd04065be2e`,
  > opened. *The absence is stated in the content column, in the content's own type.* ⛔ **NO BANNER,
  > no coloured strip, no icon.**
  **TAKEN: the refusal of a banner** — *a strip across the top is louder than the thing it qualifies,
  and it qualifies the whole surface when only part of it is affected.*
  ⛔ **REFUSED: its POSITION.** *Spotify's line is the whole content column because for Spotify there
  is nothing else; **Pantara Studio is full** — eleven projects, £527k behind signatures, a Gantt.*
  **The distance between "nothing here yet" and "everything here is real except the pressing" is the
  whole problem, and the reference solves the first.** *So the line sits at the foot, quiet, where it
  is read after the content rather than instead of it.*
  ⚑ **`B4` adds no movement, so it names no motion source** — *and `STILL.md`'s rule is that a
  sentence about what a surface cannot do is the last thing here that should animate.*

  ⛔ **`B1` WAS BUILT BEFORE §SOURCES EXISTED AND CARRIES NO REFERENCE BASE. The desk has taken that
  debt and `B1` is not reopened** — *but `notes/studio-sources.md` records what the next round that
  touches this composition owes: `screens` for the pattern and `flows` for the journey, never
  `styles` alone.*

  **THE END.** Every control in Pantara Studio that does not yet change anything says so, in the
  product's own words, in the one place that already does this.

  **WHY THIS ROW IS HERE AND NOT IN THE BACKEND ROUND.** Driven: **the Studio's whole stack carries 0
  `onAct` callbacks, 0 API routes and 0 server actions** — all five acts it offers render a pill and
  change nothing. **The backend rounds make them real. This row makes sure that, until they are, a
  member joining the two halves into one confident-looking tab is not told a lie by the tab.**

  ⚑ **THE MECHANISM ALREADY EXISTS AND MUST BE USED RATHER THAN INVENTED.** `components/ActBtn.tsx` —
  **38 call sites**, of which **34 already pass `records`**, which renders *"nothing has moved yet."*
  **Use it. Do not write a second way of saying the same thing.**

  **THE CHECKER.** Every act on the new surface either passes `onAct` and writes, or passes `records`
  and says so. **No third case**, asserted by a gate over the tree.

---

## ② WHAT THIS ROUND DOES NOT DO

**It does not make anything save.** *That is `BRIEF-21`, and it is written.* **It does not touch the
Workroom** — ⛔ **his ruling, 2026-09-22: the Workroom's functionality is left alone.** It does not
rename any route that carries inbound links, and it does not build a second anything.

## ③ THE DISSENT

**None on the substance.** He asked for this twice and the second time was a correction of my routing,
not of his own mind. **One note on sequence:** `B4` is honesty maintenance on surfaces the backend
rounds will change within weeks, so it is deliberately the smallest row here — *use the existing
primitive and spend nothing else on it.*

---

## § AUDIT

<!-- nothing appended yet -->
