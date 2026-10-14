# BRIEF-34 — A CONTROL WRITES WHAT IT SAYS IT WRITES

**THE LIFT.** When this round closes, no control in Pantara promises a member a consequence the
platform cannot deliver — the four that can be wired are wired, and the one that cannot be says so
before the press rather than after it.

---

## § ⓪ WHAT WAS DRIVEN

Every line below was driven against the tree on 2026-09-24. ⛔ **An earlier pass ran at `ade4ad6` and
called it HEAD. IT IS NOT HEAD, AND WAS NOT FOR LONG** — the builder commits into this tree while the
desk writes — `git diff --stat ade4ad6..HEAD | tail -1` is the drift, and it grows while you read.
**Two cited files
moved inside that window — `src/app/globals.css` and `src/server/acts/_shape.ts` — and
`src/app/brick/[code]/page.tsx` carries uncommitted edits as this is written, which shifted every
citation into its lower half by seven lines.** *The table below has been re-driven at the later tree
and each figure that had moved is corrected in place.*

⚑ **SO THE STRING IS THE FACT AND THE LINE NUMBER IS ONLY A CONVENIENCE.** *Every citation that can
drift carries the text to `grep -n` for. Before you take a row, re-derive its numbers that way; a
number typed into a brief goes stale within the hour and this one already has, twice.*

⛔ **AND THIS PASS APPLIED ONE RULE THROUGHOUT, SO YOU CAN TELL AT A GLANCE WHICH NUMBERS TO TRUST. A
typed `file:line` survives in this brief in ONE case only: it points at a specific line of PRODUCT
SOURCE that a row is about, where the builder needs to land on it. Everything else — the gate's
counts, how many migrations exist, a script's position in the `walk` chain, which brief is live — has
been replaced by the command that derives it, because the builder's ordinary work moves all four.**
*Where a count appears beside its command, the command is the fact and the count is last week's
weather.* ⚑ **Two claims that were TRUE when first written were FALSE when re-driven today — the name
of the live brief, and a grep asserted to be empty that returns twenty lines. Both are settled below
rather than patched, because patching a number just resets the clock on the same fault.**

Nothing here
is quoted from the audit that opened the round; where the audit and the product disagree, the product
wins and the disagreement is printed in §① so it is not quietly passed over.

⛔ **PATHS. Everything cited resolves under `/Users/kirillpovarenkin/pantara-live`, and two
shorthands are in use.** *A path beginning `src/`, `scripts/` or `db/`, and a root `.md`, opens
exactly as written — `FOUND-NOT-FIXED.md`, `ROUND-15.md`, `BRIEF-23.md`, `CLAUDE.md`, `SCREENS.md`
and `motion.theme.ts` are at the repo ROOT, not under `src/`.* **A route shorthand —
`brick/[code]`, `trust/page.tsx`, `block/[id]`, `society/[id]`, `work/page.tsx`, `workroom/page.tsx`,
`/premium`, `/seo` — names the `page.tsx` under `src/app/`. A bare component or module name means
the file given in full the first time it appears.** ⚑ *An earlier draft cited seven modules as
`lib/…` and `content.ts`; neither opens from the repo root — they are `src/lib/…` and are written
that way below.* **There is no citation in this brief to the desk's own tree; if you find one, it is
a fault and it is the one that recurs.**

| what is true | where | how it was driven |
|---|---|---|
| **Every `ActBtn` in the tree is exactly one of: it writes, or it declares it changes nothing. The split between the two is the census, and the census is a command, not a number** | `scripts/act.mjs` | `node scripts/act.mjs; echo "exit=$?"` — prints the census with file, label and the row each names, and its last line carries the split. ⛔ *Read the exit from `$?`, not through a pipe. **The split is not typed anywhere in this brief: four of the five rows move it, so a figure copied out of here is wrong by the time the commit lands*** |
| The ratchet's ceiling is whatever `CEILING` is assigned, lowerable only by the commit that wires an act | `scripts/act.mjs` | `grep -n 'export const CEILING' scripts/act.mjs` — the assignment, its line and its value in one read. ⚑ *Four of the five rows below lower it, so this number is stale the moment one of them lands; never type it* |
| An `ActBtn` must carry **exactly one** of `act` / `onAct` / `records`; none and both both fail the build | the rule at `src/components/ActBtn.tsx:43-52`; **the code that fails it at `scripts/act.mjs:112-117`** | read |
| **`done` is a REQUIRED prop, and all 48 call sites pass one** | `src/components/ActBtn.tsx:62` — `done: string;`, no `?` | `grep -rn "done=" src --include='*.tsx' \| wc -l` → 48 |
| **`done=` never renders on a `records` control.** The pill reads `Written to {records} — nothing has moved yet` | `src/components/ActBtn.tsx:138-142`, built at `:141` | read |
| **`done=` never renders on an `act` control either.** The pill is the act's own returned sentence | `src/components/ActBtn.tsx:123-135` | read |
| So `done` renders on **`onAct` only — 4 sites**: `ClerkDoc.tsx:412, :416`, `Countersign.tsx:193, :201` | `grep -rn "onAct=" src --include='*.tsx'` → 4 | driven |
| `tickJob` is real, wired, and closes a job on the second tick | `src/server/acts/tickJob.ts:30-123`; pressed at `brick/[code]` — **`:809` in the working tree, and it moves** | `grep -n 'act={tickJob' 'src/app/brick/[code]/page.tsx'` — one hit, and that is the citation |
| **`tickJob` moves no money.** It sets `state='verified'` and writes one `standing_events` row | `tickJob.ts:70-105` | read |
| ⛔ **A SETTLEMENT ACT DOES EXIST, AND THE EARLIER PASS GOT THIS WRONG.** `sayHowItEnds` writes settlement legs of kind `release` and `refund` and returns *"Agreed, and the money moved in N rows"* — but **only on a `disputed` job, and only once both parties have said the same ending.** Nothing on the delivered→verified path writes one | `src/server/acts/sayHowItEnds.ts:96-111`, returned sentence `:133`; table `db/migrations/0017_settlements.sql` | **`grep -rn "settlements" src/server/acts/` → 2 hits, both in `sayHowItEnds.ts`. That is the load-bearing command and it is the one to run.** *The wider `grep -rln "settlement\|escrow\|release" src/server/acts/` returns **six** files, of which five are prose — `postBrick:18`, `sayOnWire:45`, `deliverJob:12`, `agreeCut:15` and `askToBePaid:61`, a refusal sentence that landed after the first pass, which counted five and four. The sixth is the code.* ⛔ **If that command returns seven, a new act has touched the word and the narrow grep above is what settles whether it writes.** |
| The tick on the Frozen-money surface is dead, and its label welds two acts together | `src/components/Frozen.tsx:66-71` — label at `:68` is `"Tick it and release the money"`, `records=` at `:71`, `done=` at `:70` | read |
| ⛔ **AND THE FROZEN SURFACE IS NOT HYDRATED.** `FrozenMoney` is rendered from **one page only**, `/make`, which calls `hydrate()` (`:69`) and `hydrateTemplates()` (`:85`) and **never `hydrateJobs()`** — while `src/lib/frozen.ts:41` reads `BRICKS` from `src/lib/seed.ts`. *`brick/[code]/page.tsx:66-71` calls `hydrateJobs()` and its comment names this exact leak.* | `src/app/make/page.tsx:111` (`const stuck = frozenSum(you)`), `:215`, `:260`; `src/lib/frozen.ts:41`, `:69-85` | `grep -rn "FrozenMoney" src --include='*.tsx'` → 3 (one is the definition); `grep -n "hydrate" src/app/make/page.tsx` |
| **There is no `reports` table.** No migration in the set creates one | `grep -rln reports db/migrations/; echo "exit=$?"` → **no lines, `exit=1`, and the exit code is the load-bearing half** | driven. *⚑ The migration count moves every round — `ls db/migrations/ \| wc -l` is the only place to get it, and this brief types it nowhere, because an earlier pass typed 26, then 27, and was wrong within the day both times. ⛔ If that grep prints a line, a `reports` table now exists and R-REPORT's declaring end is no longer one of two* |
| `/trust`'s reports are a generated fixture — 34 ever filed, **13 open** | `src/lib/content.ts:912` declares `REPORTS: Report[] = []`, `:999` pushes into it; the breakdown is written out at `src/app/trust/page.tsx:227-234` and read again by `src/lib/atlas.ts:102` | read. *The two figures are the fixture's, not a table's — they move when the seed moves* |
| The report control tells the member **"you cannot take it back once it is filed"** and files nothing | `src/app/trust/page.tsx:424` | read |
| ⚑ **AND IT SAYS IT A SECOND TIME, LOWER DOWN.** `trust/page.tsx:429-440` is a *"What this does / What it does not do"* block reading *"It is recorded and read by a person"* — a promise in the same panel that the `ask` at `:424` does not govern | `trust/page.tsx:429-440` | read |
| ⛔ **NOTHING IN THAT PANEL IS CONNECTED TO THE BUTTON.** The `<select>` (`:419`) and `<textarea>` (`:422`) carry no `name`, no `value` and no `onChange`, and *"File it"* is `kind="decides"`, so `ActBtn` renders no field of its own either | `trust/page.tsx:419-424` | read |
| `transferable` decides whether a control renders in **four** places, and **the offer it implies is stored nowhere** | `brick/[code]:178` (the chip), **`:794`** (the ternary) and `:798` (the disabled fallback's title); `work/page.tsx:441` passes it to `WorkActs.tsx:344`, which is where it actually filters | `grep -rn transferable src --include='*.tsx'`; `grep -rln offers db/migrations/; echo "exit=$?"` → **no lines, `exit=1`** — the exit code is the finding, not the blank screen |
| ⚑ **`Offer` is already a first-class noun here, and it means something else** — a bid to FILL a job, with terms and one terminal decision, also unstored | `src/lib/offers.ts:1-29` (353 lines in all), `src/components/OfferDesk.tsx`, `allOffersOn` imported at `brick/[code]:37` | read |
| The bell exists and carries a law: a notice names the row that caused it, **enforced by `notice_read`'s primary key** | `db/migrations/0024_notices.sql:29-42` — the table opens at `:37` and the key is `:41`; builder `causedBy` at `src/lib/db/notices.ts:68` | read |
| The shape every act returns — `{ok, says, href, row, shows}`, refusal kinds, `mustBeVerified` | `src/server/acts/_shape.ts:20-83` — **the whole file; `mustBeVerified` now runs `:71-83`** | read. *⚑ Round 30 `M3` added a `/verify` href to that refusal and pushed the function five lines down; an earlier pass cited `:20-72` and `:66-72`, which now land mid-comment* |
| ⚑ **THIS BRIEF IS NOT LIVE YET, AND THE NAME OF THE ONE THAT IS MOVES BETWEEN ROUNDS — SO IT IS NOT TYPED HERE.** `scripts/refs.mjs` derives the live brief from the marker row rather than from a typed name, and so must you. **When this brief is taken, the marker row that command returns names THIS file and exactly one row in `CLAUDE.md` carries the marker.** | `grep -- 'LIVE — START HERE' CLAUDE.md \| grep -E '^[[:space:]]*[\|]'` — ⛔ **the row filter is not decoration: the bare grep returns SEVEN lines, six of them prose about the marker, and only one is the table row that decides.** The derivation itself: `grep -n 'START HERE' scripts/refs.mjs` — **one hit, and it applies the same `/^\s*\|/` row filter, so the gate and this brief read the marker the same way** | driven. *⚑ An earlier pass typed a brief name into this row. It was correct when written and wrong when read — the round it named had already closed* |

---

## § ① WHERE THE AUDIT WAS WRONG — AND WHERE THIS BRIEF WAS

Four premises came into this round from the dead-control sweep. Three of them are wrong. A fourth
fault was this desk's own and is corrected here too, because a false premise costs a round.

**⛔ "24 live controls." The gate says otherwise, and the gate is the only count that matters** —
`node scripts/act.mjs; echo "exit=$?"`, whose last line reads *"…of … say they do not"*, because that
is what will judge the commit. **The number is not repeated here: four of the five rows below lower
it.** The audit reached its figure by grepping, and a grep cannot reach the right one:
`grep -rn "records=" src --include='*.tsx' | wc -l` counts LINES, of which three are prose inside
comments (`society/[id]:96, :236`, `OpenARoom.tsx:10`) and one line carries two controls
(`society/[id]:387` — `Admit` and `Refuse` on the same line), so the line count is neither an
over-count nor an under-count but both at once. **Do not count by grep. Run the gate.**

**⛔ "Each prints a confirmation in the past tense." It does not.** This is the most load-bearing
correction in the brief. A `records` control's pill is built at `ActBtn.tsx:141` and reads
`Written to {records} — nothing has moved yet`, in `--color-sunk` with `--color-ink-2` — deliberately
not the green a moved row gets (`:103`, `:108-109`). The past-tense string lives in `done=`, which
that branch never reads. **Round three already fixed the lying pill; what survives is a lying
SOURCE FILE.** Every declaring control the gate lists carries a confident sentence — `done="Filed — a
person reads it, and the row is permanent"` — that no member will ever see, and the auditor who read
that prop believed the product said it. That is the fault this round closes first.

**⛔ "All thirteen My Work controls." My Work has none.** `/work` is My Work
(`src/app/work/page.tsx:125` — `<Shell title="My Work">`) and `grep -c ActBtn src/app/work/page.tsx`
returns **0**; its acts go through `WorkActs.tsx`, which is wired. The seven declaring controls are
on `/workroom`, titled **"The Workroom"** (`workroom/page.tsx:87`), and they are calls, not work.
They are **out of this round** — see §AUDIT.

**⛔ AND THIS DESK'S OWN: "nothing in `src/server/acts/` releases funds." IT IS WRONG.** An earlier
pass ran `grep -rln` — which prints filenames and no lines — and then *inferred* that all five hits
were prose without opening them. `sayHowItEnds.ts:96-111` is code: it writes settlement legs of kind
`release` and `refund` from the issuer to the holder, and `:133` returns *"Agreed, and the money
moved in N rows."* **The true statement, which is the one R-TICK1 needs:** `tickJob` writes no
settlement row, and the only path that does runs from a **disputed** job when both parties have said
the same ending. A job that closes the ordinary way — both ticks, `state='verified'` — moves nothing.

**⚑ "The real act exists elsewhere" — true, and sharper than stated.** `tickJob` is wired on the
job's own page (`grep -n 'act={tickJob' 'src/app/brick/[code]/page.tsx'`) and dead at
`Frozen.tsx:68`, so one act has two answers depending on which door you came through. But the Frozen label says *"and release the money"*, and `tickJob` does not release
money — no act on the delivered→verified path does. Wiring that button to `tickJob` with the copy
unchanged would replace a dead promise with a live lie, which is worse.

**⚑ AND THE PRODUCT'S OWN RECORD ARGUES WITH THE ROUND.** `FOUND-NOT-FIXED.md:477-490` carries the
whole census as a table with what each family needs, and the note at `:489-490` binds it: *"THE
CONDITION ON EVERY ROW: the round named in its last column opens… Two of them — the watch list and
`Hand it on` — name no round, and those two are the ones a future round may simply take."*

> `:479` — **money moves** — `Frozen.tsx` — *"⛔ `R26`, escrow. 'Tick it and release the money' is
> the one control in the product that moves funds, and the round that owns settlement is not this
> one."*
>
> `:484` — **a person reads it** — `/trust`, `Verticals`' introduction — *"a human queue. There is
> no Trust & Safety inbox and no introducer; the act would write a row into a room nobody opens,
> which is worse than declaring."*
>
> `:485` — **a job changes hands** — `/brick` `Hand it on` — *"a transfer act, and `transferable` is
> a field the record carries and nothing reads."*
>
> `:486` — **tell me when it opens** — `/block/[id]` — *"a watch list, which is the one thing here
> that is genuinely small: one table, one act, one read on the project page. Named as the cheapest
> next one."*

**R-HANDON and R-WATCH are the two the record explicitly licenses** (`:485`, `:486`, `:489-490`).

**R-REPORT is not "wire the report".** `:484` says a row in a room nobody opens is worse than
declaring, and the record is right. The row below states an end that is true either way.

**R-TICK1 is the one the record argues against, and the argument is answered here rather than
skipped.** `:479` holds Frozen for `R26` on a premise that is itself false: *"the one control in the
product that moves funds"* moves nothing — it is a `records` pill — and the act it would be wired to
moves no funds either. **`R26`'s condition binds the RELEASE, and R-TICK1's first requirement is that
the surface stop claiming one.** What is taken here is the tick; escrow stays with `R26`.

---

## § ② THE REFERENCE BASE

⛔ Nothing here is designed cold.

### DRAWN — refero, opened

**Flow `11739` · GoFundMe · "Report Profile" · 5 steps** — https://refero.design/flows/11739
The only complete report journey in the set: profile → action menu → reason → issue → confirmation.
It is the shape R-REPORT is judged against, and its last step is the one that matters.

**Screen `20b79b31-4ebf-410c-a777-02ef635b33a0` · step 5 · image opened at full size.**
A centred card on a dimmed page. A green check disc, **"Report submitted"** in bold, and one line:
*"Our support team will take care of your report."* Then nothing. No case number, no link, no
account of what happens next.
**⛔ REFUSED, and this is the point of opening it.** That confirmation is the exact thing Pantara's
own backend template forbids — `tickJob.ts:113`: *"step ⑤: the next read sees it. A write nobody can
see is a leak."* A member who files a report here cannot afterwards find it. **Pantara's
confirmation must be a door, and `ActBtn` already has the mechanism: `href` on the returned `Did`
renders as "Open it" (`ActBtn.tsx:113`, `_shape.ts:32-33`).**
**⚑ TAKEN:** the shape of the moment — one mark, one sentence, no second action competing with it.

**Screen `7ebca08b-2f91-4520-abf8-a6cb0685717e` · Skillshare · "Report this Class" · image opened.**
Seven reasons as **radios, all visible at once**, each written as a full sentence of what happened
("This class promotes fraudulent or dubious business schemes") rather than a noun. A red required
line sits between the radios and the box. The free-text field is labelled **"(Optional)"**. The
header carries two links — the guidelines, and a support route for the case where a report is the
wrong tool.
**⚑ TAKEN:** reasons as sentences, visible together. Pantara has exactly seven — the `ReportReason`
union at `src/lib/types.ts:609-611`, labelled at `trust/page.tsx:30` — and puts them in a
`<select>` at `trust/page.tsx:419`, which hides six
of them behind a click on the one surface where a member most needs to see that their situation is
on the list. And the explicit required/optional split — Pantara's own copy at `:426` already says the
reason is fixed and the text is stored beside it, and the control does not show it.
**⛔ REFUSED:** the modal. Pantara's report is a panel in the page's own aside
(`trust/page.tsx:415`, the `<Panel>` at `:416-442`) and a dialog would be a second home for a
surface that already has one.

### MOVES — motion.dev mechanism, `motion.theme.ts` values

⚑ **`motion.theme.ts` is at the repo ROOT, not under `src/`** — `Approve.tsx:5` imports it as
`"../../motion.theme"` (`grep -n 'motion.theme' src/components/Approve.tsx`).

⛔ **AND AN EARLIER PASS ASSERTED THAT `grep -rn "0.16, 1, 0.3, 1" src` RETURNS NOTHING. DRIVE IT: IT
DOES NOT.** `grep -rn "0.16, 1, 0.3, 1" src | wc -l` and `grep -rln "0.16, 1, 0.3, 1" src | wc -l` are
the two numbers, and neither is zero — the theme's own curve is written out by hand across `src`, in
`globals.css` (where `--ease-out` is *defined* as that `cubic-bezier`) and inline in component
`transition={{ … }}` props. **So the tree does not divide into "files on the theme curve" and "files
on the wrong one": it divides into files that resolve a NAME from `motion.theme.ts` and files that
type a number, and both curves appear on the typed side.** *When the motion round that owns this
closes, no easing in `src` is a literal — every one resolves by name from `motion.theme.ts` — and
which curve the literal happened to hold stops being a question anyone has to ask.* ⚑ **That is the
END; it is not a row here** — see §AUDIT, which holds it whole rather than welding it to a wiring
round.

**Mechanism:** `ActBtn`'s disclosure is Motion's exit-animation pattern under `AnimatePresence`,
already named in the file — `motion://examples/react/exit-animation` (MotionScore S),
`ActBtn.tsx:7-13`. **Condition:** at rest the closed state renders nothing and the open state renders
its full height in the served markup; the animation is only the transition between them, and under
`prefers-reduced-motion` it collapses to an instant swap (`:158-160`). That condition holds and is
not to be changed.

**Values — and here the file is wrong.** `ActBtn.tsx:161` hardcodes
`{ duration: 0.24, ease: [0.26, 0.02, 0.23, 0.94] }`. `motion.theme.ts:102-108` holds **seven** named
transitions — `snap`, `ui`, `gentle`, `lively`, `ambient`, `page`, `signature` — and **six of the
seven sit on `ease: [0.16, 1, 0.3, 1]`**; `ambient` (`:106`) is the exception. `ui` (`:103`) is
`duration 0.26, ease [0.16, 1, 0.3, 1]` and is the token for a disclosure by its own definition.
⚑ *Those are the theme's line numbers as driven, and the theme is an owned file the builder edits —
`grep -n 'transitions:' motion.theme.ts` opens the block and the seven names are the lines under it.*
The hardcoded curve's spread is two commands, and **both are written out because an earlier draft left
the second as `| grep -rln … | wc -l`, which is not a command and produces nothing:**
`grep -rn "0.26, 0.02, 0.23, 0.94" src | wc -l` for the occurrences, and
`grep -rln "0.26, 0.02, 0.23, 0.94" src | wc -l` for the files. It is named here and **not taken** —
see §AUDIT.

**A pill that newly appears is `ui`, never `signature`.** `signature` is reserved for "a thing
arriving that a stranger will remember" (`motion.theme.ts:69-75`) and a confirmation is not that.
`lively` and `signature` are the only tokens allowed to overshoot — `:25-28` names `lively` as the
only one and `:73-74` adds `signature` as the sole exception to that — and an overshooting
confirmation reads as uncertain, which is the file's own argument, and this product's whole claim is
that a tick is final.

### THE GROUND

`src/app/globals.css:10` `--color-brand: #ff4d2e` · `:18` `--color-paper: #fbf9f7` (the body ground,
`:230`) · `:21` `--color-ink: #1b1420`. The step goes **down** into `--color-sunk: #f2eeea` (`:20`),
never up into white. The pills this round touches already sit on those tokens: declaring is
`--color-sunk` / `--color-ink-2` `#5c5265` (`:32`), moved is `--color-verified-deep` `#0a6e40`
(`:72`) on `--color-verified-room` `#ddf6ea` (`:79`), chosen at `ActBtn.tsx:108-109`; a refusal is
`.cmp-refused` on `--color-disputed-deep` (`globals.css:4977`).

⛔ **Do not import an amplitude floor.** Every number this desk has quoted for one was measured on a
near-black ground this product does not serve. If a row needs a floor, derive it on paper with the
instruments already in the tree — `npm run contrast` and `npm run atrest` — and put the number in the
commit.

---

## § ③ THE ROWS

Independently takeable, in any order. Each states what must be true when it closes. **How is yours.**

⚑ **The row count is not typed, because a brief's rows are counted by `- [ ] ` checkboxes and a row
rewritten as a heading vanishes silently:** `grep -c '^- \[ \] ' BRIEF-34.md` is the number the queue
sees. ⛔ *If it prints `0`, this file has been reformatted and nothing here is dispatchable.*

⚑ **Running the gates: `npm run act` stands alone and needs nothing running. `npm run walk` chains a
number of scripts that grows every round, and one of them drives a real browser. ⛔ NEITHER THE LENGTH
NOR ANY SCRIPT'S POSITION IN THE CHAIN IS TYPED HERE — a script added anywhere ahead of them shifts
every ordinal below it, and this paragraph has already carried two that were right when written:**

    node -e "console.log(require('./package.json').scripts.walk.split('&&').length)"   # how long the chain is
    node -e "require('./package.json').scripts.walk.split('&&').map(s=>s.trim()).forEach((s,i)=>{if(/act\.mjs|at-rest\.mjs/.test(s))console.log(i+1,s)})"
    node -e "console.log(require('./package.json').scripts.dev)"                       # the port, never typed
    grep -n 'bare.goto(BASE' scripts/at-rest.mjs                                       # where it dies if dev is down

**`scripts/at-rest.mjs` drives a browser against the dev server, so `npm run dev` must be up or the
chain dies at that `bare.goto` with `ERR_CONNECTION_REFUSED` — a crash, not a red, and this repo's
standing rule is that a crashed gate is not a failing one.** ⛔ *`scripts/act.mjs` runs EARLIER in the
chain than `at-rest.mjs` — the second command prints both positions and that ordering is the fact,
not the numbers — so the census passes before the browser is ever reached; a green `act` inside a dead
`walk` says nothing about the rest.*

- [ ] **R-DEADCTRL · No control carries a confirmation sentence that cannot reach a member.** `done` is a required prop (`ActBtn.tsx:62`) and every control passes one — `grep -rn "done=" src --include='*.tsx' | wc -l` against the gate's total — but `ActBtn` reads it in exactly one branch (`:139-140`): the `records` controls and the `act` controls never render theirs (`:123-142`). **The two populations are not the same fault and must not be answered as one, and their sizes come from `node scripts/act.mjs`, never from a number typed in a brief.** On the `records` population the string is a past-tense sentence about a change that did not happen — `done="Filed — a person reads it, and the row is permanent"` on a surface that files nothing. On the `act` population the change *does* happen and the string is merely unreachable — though some are also wrong in detail, the tick's own `done="Ticked — the job is closed and the money releases"` being one, since `tickJob` releases nothing — `grep -n 'the money releases' 'src/app/brick/[code]/page.tsx'` finds it, `:811` in the working tree and moving. When this closes, a person reading any control in the tree — a builder, an auditor, an agent — sees the sentence the member will actually see, and cannot mistake a hope for a fact. **Trap:** `done` is load-bearing on the four `onAct` sites (`ClerkDoc.tsx:412, :416`, `Countersign.tsx:193, :201`) and must keep working there; `block/[id]:203` passes `done={act.done}` from a registry rather than a literal, so a text-level sweep will miss it. **Trap:** the existing gate is the instrument and **a new one is not the answer** — the gate's matcher tests only `act=`, `onAct=` and `records=` — `grep -n 'const moves = \|const acts = \|const records = ' scripts/act.mjs` is the three lines, and `done` is not among them — so nothing you do to `done` moves the census; the ratchet (`grep -n 'export const CEILING' scripts/act.mjs`) already prints this population every run. **Trap:** changing a required prop across 48 call sites reads as done because the file compiles — the end is that `npm run act` and `npm run walk` both still pass and the pills on screen are unchanged.

- [ ] **R-REPORT · `/trust` promises exactly what Pantara does, and no more.** Right now `trust/page.tsx:424` tells a member, before they press, that *"A person reads this. On a pattern they can restrict or remove somebody… you cannot take it back once it is filed"* — and there is no `reports` table, no queue, and no person. When this closes, either a filed report is a row the member can return to and a named human path exists to work it, or the surface states plainly, before the press, that the report is not yet filed anywhere and says what it is waiting on. **Both are acceptable ends; a third — leaving the irreversibility promise standing over nothing — is not.** **Trap: the promise is made twice.** `:429-440` repeats it as *"It is recorded and read by a person"* in a block the `ask` at `:424` does not govern; an end that changes only the `ask` leaves the lie standing twelve lines below it. **Trap: the form is not wired to the button.** The `<select>` (`:419`) and `<textarea>` (`:422`) are uncontrolled — no `name`, no `value`, no `onChange` — and `kind="decides"` means `ActBtn` renders no field of its own (`:166-174`), so the reason and the text reach nothing today. The filing end needs that connected first; the declaring end needs the copy to stop implying it is captured. **Trap:** `FOUND-NOT-FIXED.md:484` argues a row in a room nobody opens is worse than declaring, and that argument has to be answered rather than skipped. **Trap:** `REPORTS` is a fixture (`src/lib/content.ts:912, :999`) supplying `/trust`'s 13 open of 34 filed, its reason histogram, `src/lib/atlas.ts:102` and the whole appeal chain in `src/lib/appeal.ts` (four reads) — a real row landing beside invented ones is a new class of fault, not a fix. **Trap:** the reason list is a `<select>` at `trust/page.tsx:419` fed from `REASON_LABEL`, declared at `trust/page.tsx:30` over the seven `ReportReason` values; the Skillshare reference says why a `<select>` is the wrong control here.

- [ ] **R-TICK1 · The tick a member can press where the money is shown is the tick that exists, the sentence beside it is true, and the surface shows the result.** `Frozen.tsx:66-71` offers "Tick it and release the money" and writes nothing, while `tickJob` (`src/server/acts/tickJob.ts:30`) is live one route away on the job's own page — `grep -n 'act={tickJob' 'src/app/brick/[code]/page.tsx'`, a single hit, `:809` as this is written. When this closes, pressing the control on the Frozen surface performs the same act as pressing it on the job's own page, the confirmation is the act's own returned sentence, **the next read of that surface shows the job gone from it**, and nothing on that surface claims money moved. **Trap — this is the one that will make the row read as done while nothing changes on screen: `/make` is the only page that renders `FrozenMoney` (`src/app/make/page.tsx:215, :260`) and it never calls `hydrateJobs()`**, while `src/lib/frozen.ts:41` reads `BRICKS` from `src/lib/seed.ts` and filters `state === "delivered" && !approvals.issuer` at `:71`. Without step ⑤ the tick lands in `jobs` and the frozen row is still there on reload — the exact leak `brick/[code]:66-71` exists to name. **Trap: `tickJob` does not release money** — it sets `state='verified'` and writes standing (`:70-105`). A settlement act *does* exist, `sayHowItEnds.ts:96-111`, and it is not on this path: it runs only on a `disputed` job once both sides agree. Escrow on the ordinary path is `R26`, it is not this round, and the copy must survive that staying true — label (`Frozen.tsx:68`), `ask` (`:69`), and whatever replaces `done=` (`:70`) and `records=` (`:71`), all of which claim money today. **Trap:** `unique (job_id, by)` means a tick already present returns no rows, and `tickJob.ts:52-66` already distinguishes that from a refusal — the Frozen surface must not re-invent that distinction or report it as a failure. **Trap:** the act reads which side you are from the row and takes no `by` (`tickJob.ts:11-15`, signature at `:30`); a caller that passes one is an impersonation hole. `yoursToSign` is `b.issuer === me` (`src/lib/frozen.ts:78`), so the presser is always the issuer and the act must still derive that itself.

- [ ] **R-HANDON · A job marked transferable can be offered to a named member, and the person offered it can answer.** the `Hand it on` control asks for a handle, promises *"They have to accept; nothing moves until they do"*, and stores nothing — `grep -n 'Hand it on' 'src/app/brick/[code]/page.tsx'` finds the pair, the live `ActBtn` at `:795` and the disabled fallback at `:798` as this is written. `transferable` gates it at `brick/[code]:794`, is shown as a chip at `:178`, and reaches `/work` through `work/page.tsx:441` into `WorkActs.tsx:344`; the offer it implies exists nowhere. When this closes, an offer made from that control is visible to the member it was made to, they can accept or refuse it, the job does not change hands until they accept, and both parties can see the offer's state from where they already are. **Trap: `Offer` already means something else in this product** — a bid to FILL a job, carrying terms and one terminal decision whose acceptance closes three other people's offers (`src/lib/offers.ts:1-29`, `src/components/OfferDesk.tsx`, `allOffersOn` imported at `brick/[code]:37`), and it has no table either. A hand-on offer that borrows the name is two objects under one noun, which is the fault `src/lib/content.ts:914-917` records the product already committing once — with `block`, where three different things carried one name and two had to be renamed. **Trap:** `transferable` is set at issuance and never cleared (`src/lib/content.ts:783`) — an offer on a job that has since been delivered or closed is a state the guard has to refuse, and rule 3 says that guard is a `where`, not an `if` in the caller (`scripts/acts.mjs:10` states the rule, `:14` says how it is checked; the one licensed exception and its reasoning are at `src/server/acts/_shape.ts:64-70`). The two tests are already written down at `src/lib/content.ts:796` — `transferable && state === "held" && holder !== ME`. **Trap:** the seed already contains a `hand-on` inbox card (`src/lib/content.ts:798`) describing exactly this offer as fiction; a real one must not read as a second kind of the same thing.

- [ ] **R-WATCH · A member who asks to be told when a step opens is told when a step opens.** `block/[id]:206-213` records nothing; `FOUND-NOT-FIXED.md:486` calls it "the cheapest next one" and says why — one table, one act, one read. When this closes, the ask is stored against that project for that member, the bell that already exists delivers when a job in it becomes takeable, and the member can see and undo what they are watching. **Trap: the bell's law**, `db/migrations/0024_notices.sql:3-8` — *"if nobody opened the product for a week, would this still have happened, at this moment, in this order?"* A step opening passes that test; a digest about the watch itself does not. **Trap:** `notice_read`'s key is the derived id of the causing row, built in one place and only there — `causedBy` at `src/lib/db/notices.ts:68`, the sole builder, called at `:104`, `:124`, `:141` and `:204` — and the table enforces it by primary key `(member_id, notice)` rather than by convention (`db/migrations/0024_notices.sql:29-42`: the reasoning is the comment at `:29-36`, the table opens at `:37` and the key is `:41`). **Trap:** the control is the else-branch of a ternary (`:202-213`) and renders only when the project has no takeable first act; the undo has to be reachable from somewhere that does not depend on that branch. **Trap:** `npm run act` counts this control; closing this row lowers `CEILING` in the same commit — `grep -n 'export const CEILING' scripts/act.mjs` gives you the line and its current value, and **that value is read, never assumed, because sibling rows in this brief lower it too** — and that diff is the commit's argument.

---

## § AUDIT

**What this brief deliberately does not hold, and why.**

⚑ **The families below plus the controls named in the rows account for every declaring control the
gate prints — and the gate's number is not copied here, because four of the five rows lower it.**
*Run `node scripts/act.mjs; echo "exit=$?"` and believe its last line, not this heading. ⛔ Read that
exit code from `$?` directly and never through a pipe — a pipe hands you `tail`'s code, which is a
fault this repo has driven twice in one day.*

**The call controls** — every `<ActBtn` on `/workroom` plus the Inbox's "Book a call":
`grep -c '<ActBtn' src/app/workroom/page.tsx` and `grep -n 'label="Book a call"' src/components/InboxView.tsx`
are the two halves, and **the family is defined by that pair of commands, not by the line list an
earlier pass typed.** They need a `calls` table with a proposed time, an acceptance and a
refusal, **and a diary that does not exist** — `ROUND-15.md` found the calendar as three chips over
nothing, and `FOUND-NOT-FIXED.md:480` is explicit: *"An `Accept` that writes a row nobody can put in
a diary is the pill this file exists to stop."* There is also no `/call/[id]`; a call is the only
first-class object in Pantara with no page (`FOUND-NOT-FIXED.md:75-78`). That is a round, not a row.
**⚑ And note what this means for the sweep that opened this one: seven of its "thirteen My Work
controls" are these, and they are the ones it was most confident about.**

**The four room-and-society controls** — `society/[id]:290, :291, :387` (two on that line).
⛔ **Four, not six, and `/societies` has none:** `src/app/societies/page.tsx:2` imports `ActBtn` and
never uses it (`grep -c ActBtn` → 1, the import), and the gate's census lists no control on that
route. *`FOUND-NOT-FIXED.md:481` says six and is stale — this is §①'s own rule applied to the desk:
run the gate, do not count from the record.* The argument in that row still stands: a society is not
a thread, and *"the membership act is a permission model of its own, not a second `sayToRoom`."*
`sayToRoom` is real and wired (`InboxView.tsx:768`), which makes `society/[id]:291`'s dead Send look
one line away from fixed. It is not — `Consent` governs who may be named in a society room, and that
is the work.

**The four re-cut and re-price controls** — `Stalled.tsx:77, :84`, `ClerkDoc.tsx:470`,
`InboxView.tsx:390`. `R24`, the Analyst and the cutter. `BRIEF-23.md` §② rules it out in its own
words: *"no money, no KYC, no decomposition."*

**The two Engine controls** — `grep -n '<ActBtn' src/app/premium/page.tsx src/app/seo/page.tsx`, one
each. ⛔ *An earlier pass typed the same line number for both; they are not the same, and the `/seo`
one had already moved when this was re-driven — which is why the grep is what stands here.* They need credits and an engine account,
and the GEO module's `G12`: no posting step is reachable from a trigger without a hold. A button that
queues a scan against credits nobody holds is a purchase without a price.

**`Frozen.tsx:74` — "Ask {name}"** — the second control on that surface, the else-branch of the same
`yoursToSign` ternary that carries the tick (`grep -n 'label={\`Ask ' src/components/Frozen.tsx`). It
is takeable and it is left out on purpose: R-TICK1 is about one act and adding a second would make
the two rows one.

**`src/components/LifeCard.tsx:267` — closing the personal card.** `R27`. Closing it is gated on what
the platform confirmed about you, and `mustBeVerified` (`src/server/acts/_shape.ts:71-83` — **not
`:66-72`, where round 30 `M3` left a comment**) is the near half of that, not the whole.

**`Verticals.tsx:192` — asking for an introduction.** The same "no human on the other end" as the
report, per `FOUND-NOT-FIXED.md:484`, which counts them as one family of two. It is held with
R-REPORT rather than solved separately, because whatever answer R-REPORT reaches about promising a
person reads it is the same answer this needs. **If R-REPORT lands, this is one row in the next
brief and it is small.**

**Literal easings, of both curves.** `[0.26, 0.02, 0.23, 0.94]` is written out across `src` including
at `ActBtn.tsx:161` — `grep -rn "0.26, 0.02, 0.23, 0.94" src | wc -l` and the matching `-rln … | wc -l`
are the two numbers, and **neither is typed here because every row below that changes a component can
move them.** ⛔ *And per §②, the theme's own `[0.16, 1, 0.3, 1]` is written out by hand just as widely
— drive `grep -rn "0.16, 1, 0.3, 1" src | wc -l` before repeating the older framing that one curve is
the offender.* The fault is a literal where a name belongs. `Approve.tsx:8` already carries a note
about it. It
is real, it is named in §②, and it is **not a row here**: it is a tree-wide motion correction and
welding it to a wiring round would turn five independent rows into one dependent one. It belongs in a
motion round with `node scripts/mechanisms.mjs --gate` as its instrument — **that spelling, not
`npm run mechanisms --gate`, which swallows the flag; it is how `walk` invokes it.**

**Escrow, and the release the Frozen label promises.** `R26`. `sayHowItEnds.ts:96-111` is the only
act in the tree that writes a settlement and it is reachable only from a dispute; the ordinary
delivered→verified close moves nothing, and R-TICK1 takes the tick while leaving that true.

**No new gate, and no new document.** `npm run act` already prints this census every run and carries
the ratchet (`grep -n 'export const CEILING' scripts/act.mjs`); `FOUND-NOT-FIXED.md:463-490` already carries the argument for
each control. A second home for either is the thing this repo spends every round deleting. **The
number this round is judged by is the one the existing gate prints, and it may only go down.**

**Not held: a claim about how many the count drops to.** Four rows lower it, one (R-DEADCTRL) does
not. What each lands at is the commit's to state, from the gate's own output — not the desk's to
predict.

**Not held: promotion.** Some other brief carries the `LIVE — START HERE` marker as this is read, and
**its name is deliberately absent from this file** —
`grep -- 'LIVE — START HERE' CLAUDE.md | grep -E '^[[:space:]]*[|]'` is the only place to get it, and
`grep -n 'START HERE' scripts/refs.mjs` shows the gate deriving it the same way rather than from a
typed name. Moving the marker is the queue's act, not a row in this brief.

**⛔ NOT HELD: THAT ANY LINE NUMBER IN THIS FILE IS STILL RIGHT WHEN YOU READ IT.** *This brief was
driven three times and drifted twice between them: round 30 `M3` pushed `_shape.ts` down five lines,
and an uncommitted edit near `brick/[code]:251` pushed everything below it down seven.* **Every
citation here carries the string it names for exactly this reason — `grep -n` the string, take the
number the tree gives you, and if the string itself is gone, that is a finding and it belongs in §①
of the next brief, not in a silent fix.**

⚑ **The facts that must survive re-driving, because the rows rest on them. Each is a command, and
each returns something — an empty answer here is a finding, not a pass:**

    node scripts/act.mjs; echo "exit=$?"                    # the census, and the split the rows move
    grep -rn "settlements" src/server/acts/                 # hits in ONE file. More than one file and R-TICK1's premise has changed
    grep -rln reports db/migrations/; echo "exit=$?"        # exit 1. Exit 0 and R-REPORT is down to one end
    grep -rln offers db/migrations/; echo "exit=$?"         # exit 1. Exit 0 and R-HANDON's storage question is already answered
    grep -n 'act={tickJob' 'src/app/brick/[code]/page.tsx'  # one hit. Zero and the act has been renamed or moved
    grep -c '^- \[ \] ' BRIEF-34.md                         # the rows the queue can see. Zero and this file is not dispatchable

**If any of those answers differently from the sentence beside it, stop and say so before taking a
row.** ⛔ *And do not read a blank screen as a result: every one of them is written with its exit code
or its count for that reason, because this desk has three times reported an instrument's silent
failure as a finding.*
