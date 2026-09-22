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

## ① THE ROWS

- [ ] **B1 · ONE TAB, CALLED PANTARA STUDIO, AND A STRANGER KNOWS WHICH HALF THEY ARE IN**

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

- [ ] **B2 · THE PROJECT INDEX IS REACHABLE, AND IT IS THE DOOR INTO THE RUNNING HALF**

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

- [ ] **B3 · THE GANTT AND THE MONEY ARE IN THE STUDIO A MEMBER CAN REACH, NOT ONLY THE ONE THEY STUMBLE INTO**

  **THE END.** The thing he asked for by name — *"the gant chart could also be here in the studio"* —
  is reachable by the path `B1` and `B2` build, and it is the same Gantt, not a second one.

  **⛔ THE FAULT TO AVOID IS THE ONE THIS BUILD HAS PAID FOR TWICE.** `W6` closed because a project's
  money was computed in two files with two opinions. **A second Gantt, or a second money read, drawn
  for the new surface, is that fault reintroduced by this row.** *One function, one component, two
  mount points if it needs two.*

  **THE CHECKER.** The figures on the new surface and the figures on `/block/[id]` for the same project
  are **identical, asserted by a gate**, not by looking. **Driven to fail first** by changing one input.

- [ ] **B4 · WHAT THE STUDIO CANNOT DO YET, IT SAYS — IT DOES NOT MIME**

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
