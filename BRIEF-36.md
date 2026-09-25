# BRIEF-36 — THE STUDIO CUTS WHAT YOU TYPED

> **LIFT:** *After this round the Studio answers a real member's real sentence, and everything it shows
> them survives the Post button — the shape they chose, the order the work runs in, and the project it
> all belongs to. Today all three die in the browser and the product prints a sentence that is not true.*

⛔ **EVERY LINE BELOW WAS DRIVEN IN `~/pantara-live` ON 2026-09-24, NOT READ OUT OF AN AUDIT.** *Where the
sweep that scoped this round was wrong, it is marked ⚑ and the row is written against what is true.*

---

## ⛔ THE DRIVEN TABLE — what is established, with the line

| what is true | where |
|---|---|
| The Studio is `/make`. Its name in the product is **"Pantara Studio"** | `src/lib/surfaces.ts:30` |
| A sentence is matched by **counting literal word hits** against a five-template library. No stemming, no synonyms, no plurals | `src/lib/cut/cutter.ts:31,37-43` |
| **The floor is two hits.** Two words and it is the same trade; one word is a coincidence | `src/lib/cut/cutter.ts:29` |
| ⚑ **The library holds 40 terms, not 37** — 8 · 7 · 8 · 9 · 8, all distinct | `src/lib/cut/starters.ts:34,60,76,91,107` |
| ⛔ **THE MATCHER IS FOURTEEN LINES AND YOU CAN RE-DRIVE EVERY OUTCOME BELOW WITHOUT A DATABASE.** *`words()` lowercases and splits on `/[a-z][a-z0-9-]{1,}/g` — so a two-letter word counts and a one-letter word does not; `fits()` counts set membership against each template's terms. `db:seed` stores those terms space-separated and `db/templates.ts:37` splits them straight back, so a sentence scores identically against the table and against the file* | `cutter.ts:31,37-43` · `scripts/db-seed.mjs:315` · `src/lib/db/templates.ts:37` |
| ⚑ **NO TALLY OF "N CUT, M REFUSED" APPEARS IN THIS BRIEF.** *The sweep's 3-of-20 named no sentences, so it is not a fact a builder can re-drive.* **Every outcome below names its sentence, its hit count and the template it hit** | driven off the two files above |
| ⛔ **`"I want to review my marriage and ship my divorce to production"` cuts.** It hits `audit-and-ship` on *review · ship · production* — **three hits** | driven |
| ⛔ **And that cut is driven to the penny: five jobs, `£299,900`** — `SEC.AUDIT.DIFF £119,700 · SEC.FUZZ £52,800 · SEC.AUDIT.FULL £95,400 · INFRA.OBS £20,200 · INFRA.RELEASE £11,800` | driven through `making.ts` |
| ⚑ **The WEEKS on that cut depend on which shape is showing, and the Studio opens on the third one.** *`pick` defaults to `shapes[2]` — **parallel: depth 4, 25 weeks**. Sequence is depth 5 and 31 weeks. Quote the shape or the figure means nothing* | `MakeDesk.tsx:86` · `making.ts:149-172` |
| ⛔ **While `"Get my smart contracts audited before we go live"` REFUSES** — `audited` is not `audit`, `live` is not `deploy`. So does *"we are building a cross-chain bridge and need it secure"* (`secure` ≠ `security`), *"I need a zero knowledge rollup"*, *"I want an MEV-resistant sequencer"* and *"launch a stablecoin backed by treasuries"* (one hit) | driven |
| The model fallback his ruling authorised is **an empty registry** | `src/lib/cut/provider.ts:24` — `const BUILT: Record<...> = {}` |
| **Nothing anywhere inserts a `providers` row.** `grep -rn "into providers" scripts/ src/ db/` returns nothing | driven |
| **Nothing anywhere inserts a `templates` row except `db:seed`.** `refreshTemplates` is exported and called by zero callers | `src/lib/db/templates.ts:47` · `scripts/db-seed.mjs:312` |
| ⛔ **Every price is a median over the 1,470-brick GENERATED FIXTURE**, because `comparables()` defaults to `BRICKS` and counts only `state === "settled"` | `src/lib/consensus.ts:149-158` |
| ⛔ **And a member's own finished job can never join that population.** Both parties tick → **`verified`**, and *nothing stops there*. The **only** write of `'settled'` in the whole act layer is a dispute resolution | `src/server/acts/tickJob.ts:71` · `src/server/acts/sayHowItEnds.ts:116` |
| Fixture states: **926 settled, 323 verified**. Of 44 registry codes, **4 are unpriceable** | driven |
| ⚑ **The Studio understates its own evidence.** `MakeDesk.tsx:711` prints *"median of {n} settled"*, and `n` comes from `comparables()` which **`.slice(0, 8)`**. `SEC.AUDIT.DIFF`'s true settled population is **16**, and the product's own comment says `typeSettlements` is the real one | `making.ts:91-96` · `consensus.ts:139-140,153-157` |
| `jobs` has **no dependency column and no project column**. ⚑ **16 `alter table jobs` statements across FIVE migrations, not six**; none adds either | `db/migrations/0008_jobs.sql` · `0009_job_life.sql` · `0011_posted.sql` · `0012_visibility.sql` · `0020_kind.sql` |
| `projects` is **two columns — `id` and `label`** | `db/migrations/0001_identity.sql:37` |
| ⚑ **AND IT IS NOT A DEAD TABLE — "nothing in `src/` reads it" IS REFUTED.** *Three files query it today: a label lookup when a post names a project, and two joins that hang a post or a room off one. `posts.block` and `messages.block` are foreign keys INTO it* | `src/server/acts/sayOnWire.ts:57` · `src/lib/db/posts.ts:45,50` · `src/lib/db/rooms.ts:46` |
| ⛔ **What is true is narrower, and it is the whole of N3:** *nothing ever WRITES a `projects` row, no surface reads one AS a project, and `/projects` never touches the table at all* | `grep -rn "into projects" src/ scripts/ db/` exits 1, empty |
| ⛔ **`db/jobs.ts:119` stamps `block: null, dependsOn: []` onto every member-posted job**, unconditionally | `src/lib/db/jobs.ts:119` |
| ⛔ **So does the write.** `agreeCut` inserts 15 columns and **`dependsOn` is in scope in the loop and never written**; `postBrick` does not accept it at all | `src/server/acts/agreeCut.ts:59-71` · `src/server/acts/postBrick.ts:29-37` |
| ⛔ **And the product prints a sentence that is false:** *"Posted — 5 jobs **as one block**"* | `src/components/MakeDesk.tsx:550` |
| `/projects` reads `BLOCKS` — **the fixture's 24** — so a member's posted work can never appear on it | `src/app/projects/page.tsx:62` |
| ⛔ **`readiness()` is read by ELEVEN files outside `blocks.ts` and enforced by ZERO acts.** *Driven: `grep -rn "readiness" src/server/` exits 1 with no output.* `takeJob` checks signed-in, verified, open, unheld, not-yours — **and nothing else** | `src/server/acts/takeJob.ts:17-39` · `src/lib/blocks.ts:53-58` |
| ⛔ **Driven: 33 OPEN fixture jobs currently render *"Cannot be taken until X closes"* — and `takeJob` will hand over every one of them** | `block/[id]/page.tsx:336`, driven against `readiness()` |
| The fixture carries what the table cannot: **155 bricks in a block, 164 with dependencies, 24 blocks** | driven |
| ⚑ **"Batches" is not a concept in this codebase.** One hit for `batch` in all of `src/`, and it is a fixture job title | driven |
| `Brick` **already declares** `block: string \| null` and `dependsOn: string[]` | `src/lib/types.ts:142-145` |

### ⛒ WHAT THE SWEEP GOT WRONG, AND IT MATTERS

- ⚑ **"Posting modes never leave the browser" is too broad and would send you to the wrong file.** *Posting reaches the server perfectly well — `postBrick` and `agreeCut` both write rows.* **What never leaves the browser is the SHAPE:** `one` / `sequence` / `parallel` lives in `MakeDesk.tsx:86` React state, is used to compute the price and the weeks, and is then thrown away at the act boundary. The bug is at the seam, not in the transport.
- ⚑ **"Pricing is medians over the fixture, not the jobs table" is true but for a deeper reason than a missing wire.** *Member-posted jobs DO enter `BRICKS` (`db/jobs.ts:121-122`).* **They can never be counted, because the price population is `state === 'settled'` and a cleanly finished job stops at `verified`.**
- ⚑ **The 37-term figure is off: there are 40** (`starters.ts:34,60,76,91,107`, 8 · 7 · 8 · 9 · 8). **And a tally is not evidence.** *A count of "three of twenty sentences cut" over a list nobody wrote down cannot be re-driven, so this brief names every sentence and its hit count instead.* **Use the mechanism, not the tally.**
- ⚑ **"`projects` is dead" is wrong and would have sent you to delete a live table.** *Three files query it (`sayOnWire.ts:57`, `db/posts.ts:45,50`, `db/rooms.ts:46`) and two tables carry foreign keys into it.* **What is missing is a WRITE and a READ AS A PROJECT, not the table.**

---

## ⛔ THE REFERENCE BASE

⛔ **LAW 5: a design act with no reference base is INCOMPLETE. All three refero layers, images OPENED,
never `styles` alone — and `styles` explicitly do not cover a workspace.**

**THE BASE ALREADY EXISTS AND THIS ROUND APPENDS TO IT — do not assemble a new one from nothing:**

- **`notes/cut-sources.md`** — round 24's base for the cut itself. Holds **flow `flows/10222`** (Jace AI, *Email-triggered automation*, `platform: "web"`, nine screens) and **screen `355bf55f-1db5-4d5f-8efa-69eaf4ce05f7`, opened** — the full-width helper row under the field, its own quiet fill, icon left of the words. ⛔ *Its refusals stand: no step indicator (a cut is not a wizard), no reference's colour.*
- **`notes/studio-references.md`** — round 18's lock, and it already holds **exactly the two screens N3 and N4 need, both opened**: **Runey · a project, `330d9bf7-5a97-4a60-b10d-188b6a3fcc14`** (the order: *what it is · what it is worth · when it happens · who is doing what*, with the figures row as **different kinds of money, not one number cut up**) and **Aboard · organisation chart, `f1886045-74be-4b91-b57e-e18dbea57efe`** (**hairline connectors, colour on the node**, a count of what hangs beneath, floating zoom).
- **WHAT MUST BE NEWLY OPENED FOR THIS ROUND:** a **refero flow** for *a plan being committed* — the moment between a draft and a thing that exists — and a **screen, image opened**, for **a rule that refuses an action and says what would lift it** (N4's refusal). Search `platform: "web"`. Append both to `notes/cut-sources.md` before the row is built; **a notes file that does not exist is a row that is not finished.**
- ⛔ **HIS OWN NAMED REFERENCE, and it governs N3:** *"the middle needs to be an inbteractive map just like the pantara flows wher you can interact view and edit certain things, you can see the team which have accepted"* — **`/flows` is in this tree** (`src/app/flows/page.tsx`) and is the in-product reference. He also named **Higgsfield Studio** and said the Studio *"looks nothing like"* it.

**ANYTHING THAT MOVES** names **`motion.dev` / Motion+** for its mechanism and **`motion.theme.ts`** for its values.
The theme holds **seven named transitions** — `snap · ui · gentle · lively · ambient · page · signature`
(`motion.theme.ts:102-108`) — **six of them on one curve, `[0.16, 1, 0.3, 1]`**; only `ambient` differs.
⛔ **Use one of the seven. `lively` is the only token allowed to overshoot and it is reserved for good news.**
`AnimatePresence mode="wait"` was logged in `notes/cut-sources.md` §④ **and deliberately not spent** — it
is for *rows changing in place*, which is what N1's re-cut and N4's refusal both are.

> **THE GROUND IS PAPER.** `globals.css:18` `--color-paper: #fbf9f7` · `:21` `--color-ink: #1b1420` ·
> `:10` `--color-brand: #ff4d2e`. **The luminance step goes DOWN into `--color-sunk: #f2eeea`, never up
> into white.** ⛔ *Any amplitude floor you are carrying that was measured on a near-black ground was
> measured on a ground this product does not serve.*

---

## THE ROWS — top to bottom

> ⛔ **EACH ROW STATES WHAT MUST BE TRUE WHEN IT CLOSES, AND ALMOST NOTHING ABOUT HOW.** *Traps are
> NAMED, not solved. The construction is yours, including every column, index and seam.*
> **Each row is takeable on its own. Take them in any order.**

- [x] **N1 · THE STUDIO ANSWERS A SENTENCE A REAL MEMBER WOULD TYPE**

**THE END:** *an objective that plainly belongs to one of the twelve registry domains is cut, or is
refused with the near miss named — and an objective that plainly does not belong to any of them is still
refused. **"Get my smart contracts audited" cuts. "Review my marriage and ship my divorce" does not.***

⛔ **THE MATCHER IS A LITERAL WORD COUNT AND IT FAILS IN BOTH DIRECTIONS AT ONCE.**

| driven sentence | hits | outcome today |
|---|---|---|
| `"Get my smart contracts audited before we go live"` | **0** | **REFUSED**, and with no near miss to name. `audited` ≠ `audit`, `live` ≠ `deploy` |
| `"we are building a cross-chain bridge and need it secure"` | **0** | **REFUSED**, no near miss. `secure` ≠ `security`, and no term matches *bridge* |
| `"I need a zero knowledge rollup"` · `"an MEV-resistant sequencer"` · `"a liquid restaking vault"` | **0** each | **REFUSED**, no near miss — and `GAP.MEV.POLICY` is a row *inside* a template, never a match term |
| `"launch a stablecoin backed by treasuries"` | **1** (`launch`) | **REFUSED**, naming `token-launch` at one word |
| `"review my marriage and ship my divorce to production"` | **3** (`review · ship · production`) | ⛔ **CUT. `audit-and-ship`. Five jobs. £299,900.** |
| `"I want to launch a settlement layer for perps clearing on mainnet."` — the gate's own | **4** (`settlement · perps · clearing · mainnet`) | **CUT**, and it is the product's worked example |
| `"I want a token launch with an emission schedule and a tokenomics review."` — the gate's own | **4** (`token · launch · emission · tokenomics`) | **CUT** |

⛒ **READ THE ZERO COLUMN BEFORE ANYTHING ELSE.** *Five of the six sentences that ought to cut score
NOTHING — not one, not a near miss.* **So `refuse()` cannot name a nearest trade for them, and no
amount of tuning the threshold reaches them.** *The one-hit case and the zero-hit case are two
different faults and only one of them is about a number.*

⚑ **THE REGISTRY GENUINELY HAS NO CODE FOR A BAKERY, A FARM REGISTRY OR A DOG WALK** — `starters.ts:12-21`
drove that before a template was written. **Those refusals are correct and must survive.** *This row is
about the crypto sentences that are refused and the domestic sentence that is not.*

**DONE WHEN**, every clause driven against the named sentence and no other:

- `"Get my smart contracts audited before we go live"` **is cut**, or **is refused naming `audit-and-ship`
  and what is missing from the sentence** — either outcome closes the clause; silence on the near miss
  does not.
- `"we are building a cross-chain bridge and need it secure"` reaches the same bar.
- `"I want to review my marriage and ship my divorce to production"` **is refused.**
- **The four honest refusals still refuse:** the bakery, the carbon registry, the dog walk, the gibberish
  (`scripts/cutter.mjs:43-46`).
- **Both of the gate's own cuttable sentences still cut** (`cutter.mjs:41-42`), into the rows they cut into
  today.
- **The gate's population changes.** *`npm run cutter` today drives 2 cuttable and 4 absurd and **has never
  driven a plausible crypto sentence that misses**.* **At least one of the zero-hit sentences above joins
  `ASKS`, and is driven to FAIL before anything is changed.**

> ⛔ **THE TRAP, AND IT IS THE WHOLE ROW: MOVING `FLOOR` IS THE OBVIOUS FIX AND IT IS A NO-OP ON THE FAULT.**
> ⚑ **Driven, and it refutes the sweep's own version of this trap.** *At a floor of 3 the marriage sentence
> scores 3 and still cuts, so the fault survives; and both of the gate's sentences score 4, so nothing that
> works today dies either. A floor of 3 changes NOTHING.* **A floor of 4 does kill the marriage sentence and
> spares both gate sentences — and it still does not cut one of the five zero-hit sentences, because you
> cannot raise or lower a threshold into a score of nought.** *Whatever you build, the false positive and
> the five false negatives are two mechanisms, and a single number is at most one of them.*
> ⛒ **And stemming alone does not save it either:** `bridge`, `rollup`, `sequencer`, `stablecoin`, `vault`
> and `restaking` are absent from all 40 terms at any stem.
> ⛒ **A third trap: whatever you build must still REFUSE. `refuse()` at `cutter.ts:45-63` is the best
> writing in the module — it names the near miss, the distance, the whole library and what would make it
> pass. Do not lose it to a matcher that answers everything.**

- [x] **N2 · THE MODEL PATH HIS RULING AUTHORISED ACTUALLY EXISTS**

**THE END:** *a sentence no template fits reaches a configured model and comes back as rows the record
prices — and with no provider enabled, nothing changes and the Studio refuses exactly as it does today.*

⛔ **THE ORDERING IS THE RULING AND IS NOT NEGOTIABLE.** *`BRIEF-24.md:345-347` — inside `§③ THE DISSENT`
at `:337` — carried verbatim at `cutter.ts:3-8`:* **"template first means the common case is deterministic
and auditable, and the model is the fallback rather than the default. If that ordering is ever inverted
for convenience, this round's honesty goes with it."**

- ⛔ **THE CONTRACT IS ALREADY WRITTEN AND IS ONE FUNCTION** — `src/lib/cut/types.ts:69-79`. **The registry behind it is empty:** `provider.ts:24`, `BUILT = {}`, and `R25` was named as where the first implementation lands.
- ⛔ **AND NO ROW HAS EVER EXISTED TO REACH IT.** *Nothing in `scripts/`, `src/` or `db/` inserts into `providers`.* **So the second half of the path — a row, enabled, naming a model — has never been driven either.**
- **The refusal wiring is already correct and must not regress:** a row naming a key nobody built is *no provider*, not a crash (`provider.ts:33-34`); a timeout at 20s is a **refusal, not a wait** (`cutter.ts:92-121`); a cut with no rows is *"a refusal wearing a success"* (`cutter.ts:108-113`).

⛒ **AND THE ROW IS DRIVABLE WITHOUT A CREDENTIAL — THIS IS NOT LEFT TO YOUR JUDGEMENT.** *No key exists
in this repo and none will, so "reached" is driven against a provider implementation YOU register in
`BUILT` and a `providers` row YOU insert, not against a commercial endpoint.* **A provider that returns a
fixed shape is enough to drive every clause below, and it is the only way any of them can be driven at
all.** ⚑ *What it returns is not the subject; that it is reached, named, priced by the record and refused
on time is.*

**DONE WHEN:** a provider can be named, enabled and reached · the cut it returns carries **`path: "model"`** and the provider's own label, so a member can see it was a guess (`types.ts:3-6` — his first consequence) · **every price on it still comes from `making.ts`** · the twenty-second refusal and the empty-cut refusal are each driven · **and with the table empty the product behaves exactly as it does today, driven.**

> ⛔ **THE TRAP: NO KEY IS EVER COMMITTED AND NONE IS EVER STORED IN `providers`.** *The table names a
> provider, its model and what a cut costs; where the credential lives is his business, and the deny list
> already refuses the files secrets live in.* ⚑ **The round's own dissent, verbatim, carried at
> `provider.ts:11-14` and originally `BRIEF-24.md:339-343`: *"a model is the one component that cannot be
> made deterministic, so the gates for `H2` must assert its SHAPE and its REFUSALS rather than its
> content."*** **Do not write a gate that asserts what a model said.**
> ⛒ **And F5 is his standing worry about exactly this:** *"the engine lacks a QUALITY GATE: mediocre
> auto-decomposition floods the market with unfillable asks and poisons supply — the single largest
> saturation risk; human-in-the-loop until 50 fill."*

- [x] **N3 · THE PROJECT SURVIVES THE POST**

**THE END:** *a member cuts a block, chooses how it is posted, presses Post — and afterwards there is a
project in the record that has their objective, their shape and their jobs in it. **`/projects` shows it
to them, and the pill's sentence is true.***

⛔ **TODAY THE SHAPE IS A REACT VARIABLE AND THE PRODUCT SAYS OTHERWISE.**

- ⛔ **`MakeDesk.tsx:550` prints *"Posted — 5 jobs as one block"*. There is no block.** *`agreeCut` writes five independent job rows; `postBrick` writes one at a time in a `for` loop.*
- ⛔ **`projects` is `id` and `label`, and nothing has ever written a row into it** (`0001_identity.sql:37`; `grep -rn "into projects"` is empty). ⚑ **It is NOT unread — `sayOnWire.ts:57` looks a label up in it and `db/posts.ts:45,50` and `db/rooms.ts:46` join it — so treat it as a live table with no writer, not as an empty one you may redefine.** **`/projects` never touches it: it reads the fixture's 24 blocks** (`projects/page.tsx:62`), so a real member's own work is invisible on the page built to index it.
- ⛔ **The choice between `one`, `sequence` and `parallel` — the decision `making.ts:5-15` says is *"the decision a person is actually making here"* — lives at `MakeDesk.tsx:86` and dies at the act.** *It is not cosmetic: the three shapes are three different graphs and the Studio prices them apart — the same five jobs are 31 weeks in sequence and 25 in parallel (`making.ts:149-172`).*
- ⚑ **The domain model is already right.** `Brick` declares `block` and `dependsOn` (`types.ts:142-145`); `blocks.ts` already computes rolls, readiness, depth and what a late job holds up. **Only the table and the write are missing.**

⛔ **AND THIS IS HIS, VERBATIM, ON WHY IT IS THE STUDIO'S JOB AND NOT THE MARKET'S:**
> *"That is up to the person, if they want to post all at once then they can and they will front that 50
> k, if they want to do it in order or for exmaple, instead of posting the full block only do one at a
> time if they operate in a vertical time order then they can, thats up to them and **thats all things
> which must be in the studio**"*

**DONE WHEN:** a posted block is a thing in the record with a name, an owner, an objective and its jobs · the posting choice is **stored, not inferred** · `/projects` shows a project a member made this minute beside the fixture's · **the pill says only what is true** · a reload shows the same project · **driven end to end as a brand-new member with an empty record.**

> ⛔ **THE TRAP: `agreeCut` IS ONE TRANSACTION AND `postBrick` IS A LOOP, AND THEY DISAGREE ALREADY.**
> *`MakeDesk.tsx:555-590` runs two completely different paths off one button — a kept cut agrees atomically,
> an unkept preview posts one job at a time and reports what landed.* **A partial project is not a thing a
> member can mean.**
> ⚑ **AND THE TWO PATHS DISAGREE ABOUT GAP ROWS, WHICH IS THE SHARPER HALF OF THIS.** *Driven: `agreeCut`
> skips every `gap` row (`agreeCut.ts:57`) while the loop posts them (`MakeDesk.tsx:577`), and `postBrick`
> checks the domain, the title, the price and the kind but **never the type code** (`postBrick.ts:46-68`) —
> so a `GAP.*` job goes straight onto the Market by the second path.* **The two button labels already say
> different numbers for the same draft: `MakeDesk.tsx:593` filters the gaps out and `:594` does not.**
> ⛒ *The pill's own count is NOT part of this — it prints `codes.length`, which is what landed
> (`MakeDesk.tsx:567,586,589,550`). **The lie in the pill is the words "as one block", not the number.***
> ⛒ **Second trap: the plan limit is computed against a population a member can never join.**
> *`blocksOwnedBy` filters the FIXTURE's `BLOCKS` by owner (`blocks.ts:195-196`), `blockAllowance` counts
> that (`:201`) and `myBlocks` re-derives it (`:209`) — and the only `BLOCKS.push` in the product is
> `seed.ts:1143`.* **So a seeded persona is already at the limit from fixture work (22 open blocks over ten
> handles; `ines` owns two) while a member's own new project can never count at all — which is the limit
> they meet at `MakeDesk.tsx:186`.**

- [x] **N4 · A DEPENDENCY BINDS THE ACT, NOT JUST THE PAGE**

**THE END:** *a job that is waiting on another job cannot be taken — refused by the act, in the Analyst's
voice, naming what must close first — and the order a member chose in the Studio is the order the work
actually runs in.*

⛔ **THE RULE IS DRAWN IN ELEVEN FILES AND ENFORCED IN ZERO ACTS.**

- `readiness()` (`blocks.ts:53-58`) is read by **eleven files** — `brick/[code]/page.tsx:131`, `work/page.tsx:417`, `market/page.tsx:113,266`, `market/[lens]/page.tsx:94`, `block/[id]/page.tsx:287,335`, `BrickWall.tsx:69`, `block.tsx:152,306,396`, `brick.tsx:182,306`, `stalled.ts:67`, `network.ts:535`, `accept.ts:94`. **`takeJob` (`takeJob.ts:17-39`) checks signed-in, verified, `state = 'open'`, `holder is null`, `issuer <> you` — and stops.**
- ⛔ **Driven: 33 of the 76 open jobs in the record right now render *"Cannot be taken until PR-0xxx closes"* (`block/[id]/page.tsx:336`) — and every one of them can be taken.** ⚑ *And the Market does not even hide them by default: `market/page.tsx:113` only runs when a member has picked the "Nothing in the way" shape, and `fShape` is undefined unless they do (`market/page.tsx:71`). The unconditional hide is `market/[lens]/page.tsx:94`, on the lenses alone.* **Either way, hiding is not refusing.**
- ⛔ **And the ordering the Studio computes is discarded at the write.** `shapes()` builds three genuinely different graphs (`making.ts:149-172` — `one` at `:156-165`, `sequence` at `:168`, `parallel` at `:172`), `depthOf`/`widthOf` price the time off them — **and `agreeCut.ts:59-71` writes 15 columns with `dependsOn` in scope and unwritten**, while `db/jobs.ts:119` stamps `dependsOn: []` on the way back.

⚑ *This row and N3 touch the same seam and are still separate work: **N4 is worth taking on its own for the 164 fixture jobs that already carry dependencies today**, and it closes a hole a beta member could walk through this afternoon.*

**DONE WHEN:** the act refuses a job whose dependencies are open · the refusal **names them and says what would lift it** (`G11`, and `cutter.ts:47-48` already applies it outside the geo module) · a member's own chosen order is enforced on their own posted work · **driven: take a waiting job by calling the act directly, not by clicking a button the page has hidden.**

> ⛔ **THE TRAP: THIS MAKES 33 CURRENTLY-TAKEABLE JOBS UNTAKEABLE, AND SEVERAL GATES COUNT THEM.**
> *That is the point of the row, not a side effect — but it moves numbers under `npm run walk`, and a gate
> that fails because the product got stricter is not the same as a gate that fails.* **Drive the counts
> before and after and say which moved and why.**
> ⛒ **Second trap: `readiness()` returns three states, and `"solo"` is not `"ready"`.** *A job with no
> block is `solo` (`blocks.ts:56`). A refusal written against `!== "ready"` would refuse every solo job —
> **driven: 1,298 of the 1,470, and 34 of the 76 that are open.** The whole record is 1,298 solo · 126
> ready · 46 waiting.*

- [x] **N5 · THE FIGURES COME FROM WORK THAT ACTUALLY HAPPENED**

**THE END:** *a price the Studio quotes is a median over the record of finished work — including work
members finished here — and the count printed beside it is the real number of settlements, not a display
limit.*

⛔ **TWO SEPARATE FAULTS, AND THE FIRST ONE MEANS THE RECORD CANNOT LEARN.**

1. ⛔ **A CLEANLY FINISHED JOB NEVER BECOMES A COMPARABLE.** *`typeSettlements` counts `state === "settled"` (`consensus.ts:149-150`). Both parties ticking writes **`verified`** (`tickJob.ts:71`) and nothing carries it further.* **The only write of `'settled'` in the entire act layer is a dispute resolution (`sayHowItEnds.ts:116`).** ⛒ **So the one route by which a member's own completed job can teach the Studio a price is for that job to be DISPUTED.** *Every quote will be a median over the 926 settled rows of a generated fixture, for ever.*
2. ⚑ **THE PRINTED COUNT IS A DISPLAY LIMIT WEARING A POPULATION.** *`MakeDesk.tsx:711` prints "median of {n} settled". `priced()` takes `n` from `comparables()`, which `.slice(0, 8)` (`making.ts:91-96` · `consensus.ts:153-157`).* **`SEC.AUDIT.DIFF`'s true settled population is 16 and the surface says 8.** ⛔ *And `consensus.ts:139-140` already states the rule this breaks: **"`typeSettlements` reports the real population; `comparables` stays the eight most recent to draw."*** **This is the two-denominators fault that file was written to end, in a third place.**

⚑ **WHAT IS ALREADY RIGHT AND MUST NOT REGRESS:** *the refusal below three settlements (`making.ts:95`), the same bar applied to TIME (`making.ts:82-87`), the measured 44-day journey over 1,249 finished jobs, the four unpriceable registry codes, and the rule that **a provider may never return a price** (`types.ts:59-61`).*

**DONE WHEN**, and the two faults close separately:

- ⛔ **FAULT ②, UNCONDITIONALLY:** the count printed beside a median is the **population**, not the draw —
  `SEC.AUDIT.DIFF` reads **16** where it reads 8 today · the eight-row draw beside it is unchanged
  (`consensus.ts:139-140` is the rule, not the bug) · and the thin-record refusal still refuses.
- ⛒ **FAULT ①, AND IT HAS TWO HONEST ENDINGS.** *Either a job both parties have ticked can reach the state
  the price population counts, **driven: tick a job as both sides, then see it in a later quote** — or the
  row closes with the finding written into `§ AUDIT` below, naming what in the money round it waits on.*
  **What does not close the row is a new state invented to stand in for settlement.** ⚑ **There is no money
  in this product — the record says so itself at `db/jobs.ts:114`: "Nothing is committed — no escrow exists
  yet."** *So "ticked AND PAID" is not a condition this round can drive, and it is not asked for.*

> ⛔ **THE TRAP: `'settled'` ALREADY MEANS SOMETHING AND MONEY IS NOT THIS ROUND.** *`sayHowItEnds` writes
> it when a dispute resolves and `settlements` is an APPENDING overlay (`db/settled.ts`) — a second
> settlement does not cancel the first.* **Do not make a second meaning for a word this record already
> uses; and if the honest answer is that settlement waits on the money round, write that into `§ AUDIT`
> rather than inventing a state.**
> ⛒ **Second trap: the fixture's hash must not move.** `npm run seed` imports `seed.ts` under plain Node
> with no database, and every overlay in this product is written to keep it that way.

- [x] **N6 · THE LIBRARY GROWS**

**THE END:** *a trade this product could not cut on Monday can be cut on Tuesday, because a person wrote
it up — and the writing-up is an act inside the product, not a seed script.*

⛔ **HIS RULING, THIRD CONSEQUENCE, CARRIED VERBATIM AT `db/migrations/0013_cuts.sql:3-7`:**
> **"A TEMPLATE IS A ROW, NOT A FILE. Operators write them up, they grow with the record, and the day a
> human corrects a model's cut, that correction becomes a template."**

⛔ **THE TABLE IS BUILT FOR IT AND THE FLYWHEEL HAS NEVER TURNED ONCE.**

- **`templates` carries `source` — `'platform'` or a member's handle — and a `confidence`** (`0013_cuts.sql:29-34`). **Every row in it says `platform`.**
- ⛔ **`refreshTemplates` is exported at `templates.ts:47` and called by nobody.** *The only `insert into templates` in the repository is `scripts/db-seed.mjs:312`.*
- ⛔ **The corrections are already being kept, and nothing ever looks at them TWICE.** *`cut_turns` exists precisely for this — `0014_cut_conversation.sql:10-12`: **"A correction the cutter refused is the most interesting turn in the conversation: it is the sentence that would have become a template."*** ⚑ **They ARE read back — but only inside the one cut that owns them:** `src/lib/db/cuts.ts:44-46` selects them `where cut_id = $1` into `SavedCut.turns`, which `src/app/make/page.tsx:13` hands the Studio. **Nothing anywhere reads a refused turn ACROSS cuts, and there is no surface, script or query that lists them.**
- **`src/lib/cut/correct.ts:13-15` says the same thing in the code** — *not `src/server/acts/correctCut.ts`, which is the act that writes the turn (`correctCut.ts:44`).* *`H3` was named as the row that turns a correction into a template. It did not.*

**DONE WHEN:** a template can be written up from inside the product and the next member with that sentence gets it down the template path · **its `source` is the person who wrote it, and its confidence is not `platform`'s** · the refused corrections in `cut_turns` are reachable **across cuts**, as a list of what to write up next, by somebody who did not type them · **driven: one sentence, refused before and cut after, with the refusal and the cut both shown.**

> ⛔ **THE TRAP: THERE IS NO OPERATOR SURFACE AND `/clerk` IS NOT ONE.** *Driven: the only match for `template` anywhere under `src/app/clerk/` is `gridTemplateColumns` at `clerk/page.tsx:184`. The page has nothing to do with the library.* **Do not invent a role; `templates.source` already says a handle is enough.**
> ⛒ **Second trap: a template that emits a code the 44-code registry does not hold is a cut nobody can price** (`starters.ts:8-10`) — **and a bad template is worse than no template, because it is deterministic.** *Which is F5 again, from the other side.*

---

## § AUDIT

**WHAT THIS BRIEF DELIBERATELY DOES NOT HOLD, AND WHY.**

- ⛔ **IT NAMES NO COLUMN, NO INDEX, NO TABLE AND NO MIGRATION NUMBER.** *Six of eleven faults in an earlier brief were this desk prescribing storage and getting the seams between rows wrong.* **N3 says a project must exist and be readable; whether that is the `projects` table given columns, a new table, or something else is the builder's call — and the builder has refuted this desk's storage guesses before.** ⚑ **One fact the choice must survive, and it is the reason the sweep's "dead table" line was dangerous:** *`posts.block` (`0002_posts.sql:20`) and `messages.block` (`0010_rooms.sql:39`) are foreign keys into `projects`, and three files already query it.* **`projects` is unwritten, not unused.**
- ⛔ **IT ASKS FOR ONE THING TO BE WRITTEN INTO THIS FILE.** *N5's second ending is a finding, not a build: if settlement genuinely waits on the money round, the row closes by saying so HERE, naming what it waits on.* **A row that closes silently on the harder half has not closed.**
- ⛔ **IT DOES NOT SAY HOW THE MATCHER SHOULD WORK.** *Stemming, embeddings, a synonym table and a wider term list are all plausible and this desk drove none of them to a conclusion.* **N1 names the sentences that must change outcome, with the hit count of each, and it drives the obvious fix to show it is a no-op. The mechanism is yours.**
- ⛔ **IT HOLDS NO MOTION SPECIFICATION.** *The reference base names the theme, the seven transitions and the one example logged-but-unspent. It does not say what moves, because nothing above is a drawing row — N1 and N4 change what a surface SAYS, and only N3 adds a thing that was not on screen.* **When N3 draws the map, `motion.dev` for the mechanism and `motion.theme.ts` for the values, and the notes file is written as the base is assembled.**
- ⛔ **IT DOES NOT TOUCH MONEY, ESCROW OR THE FEE.** *N5 stops at the edge of it and says so.* ⚑ **`M-RATE` — that 1% loses money on every card job at every size — is still open and must not be treated as answered.** His words: *"I WILL REVERT BACK TO YOU WITH THOSE NOW."*
- ⛔ **IT DOES NOT BUILD THE INTERACTIVE MAP HE ASKED FOR, AND THAT IS A DELIBERATE SHORTFALL.** *He said the Studio's middle must be an interactive map* **"just like the pantara flows wher you can interact view and edit certain things, you can see the team which have accepted"** *and named Higgsfield Studio.* **N3 makes the project a real thing, which is what a map would have to be a map OF. Drawing the map on top of state that dies in the browser would be the fourth round of drawing a picture of a record that does not exist.** ⚑ **The map is the next round and it is owed to him.**
- ⛔ **IT DOES NOT COVER "BATCHES".** *The sweep named them; driven, the word does not exist in this codebase outside one fixture job title.* **A row against a concept nobody has built is a row against nothing.**
- ⚑ **THE PRICE OF THE FIXTURE IS NOT ARGUED HERE.** *That every figure in this product is a median over 1,470 generated jobs is the largest single fact about it, and N5 only opens the door by which real work could start counting.* **Nobody should read this brief as a claim that the record is real after it closes.**

---

*Driven 2026-09-24 in `~/pantara-live`, and cold-read against the product a second time the same day.
Every file:line above was opened and every count above was produced by a command, not by a grep read as a
verdict. **The refuted premises are marked ⚑ throughout** — the term count, the `projects` table, the
`cut_turns` read-back, the migration count, the solo count, the surface count, the weeks figure, the
floor-of-three trap and the pill's number. **Seven of those nine were the desk's INFERENCES sitting on top
of correct measurements**, which is the fault class this brief was re-read for: where a line says
"therefore X", X itself was driven.*

---

### ⛔ `N5` FAULT ① — DRIVEN, PART-REFUTED, AND CLOSED INTO THIS SECTION. 2026-09-25.

**The row offered two endings and this is the second: *"the row closes with the finding written into
`§ AUDIT`, naming what in the money round it waits on."*** ⛑ **But the finding is not the one the row
wrote, and round 20's rule applies — suspect the definition before the document.**

⛔ **THE ROW SAID A MEMBER'S FINISHED JOB *NEVER* BECOMES A COMPARABLE. DRIVEN AGAINST THE STORE, IT
SOMETIMES DOES — AND THE ROUTE IS THE PERVERSE ONE THE ROW ITSELF NAMED.**

*The six member-posted jobs that have finished in this store, newest first:*

| job | type | state | in the price population |
|---|---|---|---|
| `PR-2964` | `PROTO.SOL.CORE` | **settled** | ✅ yes |
| `PR-2943` | `PROTO.SOL.CORE` | verified | ⛔ no |
| `PR-2936` | `PROTO.SOL.CORE` | **settled** | ✅ yes |
| `PR-2929` | `PROTO.SOL.CORE` | verified | ⛔ no |
| `PR-2915` | `PROTO.SOL.CORE` | verified | ⛔ no |
| `PR-2719` | `PROTO.SOL.CORE` | **settled** | ✅ yes |

⛔ **THREE OF SIX TEACH THE STUDIO A PRICE AND THREE DO NOT, AND THE THREE THAT DO ARE THE ONES THAT
WENT WRONG.** *`tickJob` writes `verified` on the transition that needs both ticks — and moves the
holder's standing on it, so the record already treats verification as the thing that counts. The only
act that writes `settled` is `sayHowItEnds`, on a dispute.* **So a job both parties ticked cleanly is
invisible to the price, and a job that had to be argued over is what the next member is quoted from.**

### ⛔ WHAT IT WAITS ON, NAMED: `R26`, AND THE REASON IS NOT A MISSING LINE OF CODE.

**`settled` means an ending in which money moved, and there is no money in this product** — the record
says so itself at `db/jobs.ts`: *"Nothing is committed — no escrow exists yet."* ⛔ **Writing `settled`
on both ticks would put that word on a job where nothing was paid, which is the second meaning for a
word this record already uses that the row's own trap forbids.** *And widening `typeSettlements` to
`isClosed` — `settled || verified`, which is what eleven other readers mean by finished — moves every
quoted price in the Studio and needs a sort key that `verified` rows have not got (`settledAt` is
undefined on them).* **That is a money-round decision about what a price is made of, not a patch.**

⚑ **WHAT THIS ROUND DID INSTEAD, AND IT IS NOT NOTHING:** *fault ② is closed unconditionally — the
count beside a median is the population — and `npm run counts` is link 65, driven to fail with 36
findings the moment it is put back.* **The flywheel is proven to turn; what is not proven is that it
turns for the members who did everything right.**
