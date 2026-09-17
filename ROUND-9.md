# ROUND-9.md — the grid

**One row per tab per round. Four rounds of tab work, rounds two to five. Round one built no tabs; it
produced `ROUTES.md`, this file, `SYSTEM-9.md` and the shared-chrome fix pass.**

⛔ **A ROW IN THIS FILE IS `BRIEF-9.md`'S TICK.** There are no tickable lines in that brief, so a tab is
marked here in the same commit as its implementation. A tab with a `notes/` file and no row is
researched-but-not-built; the commit log says which.

**Ordered by how often a member sees it**, which is the order `BRIEF-9.md` asks the work to run in.

**Legend** — `·` not started · `R` researched, `notes/<tab>.md` written · `✅` implemented and committed

---

## A TAB IS DONE FOR A ROUND WHEN

- nothing on it leads nowhere
- a new user could say what it is for without reading
- it carries motion in every corner that earns it
- it is visibly its own place while unmistakably this product
- **and something on it would make him stop and look**

---

## ROUND ONE — the shared language. No tabs.

| artifact | state | commit |
|---|---|---|
| `ROUTES.md` — the ownership map | ✅ | `ROUTES.md · the tab-to-route ownership map` |
| `SYSTEM-9.md` — the shared design language | ✅ | `SYSTEM-9.md · the shared design language` |
| `ROUND-9.md` — this grid | ✅ | `ROUND-9.md · the grid` |
| the shared-chrome fix pass | ✅ | seven commits, one per component or fault |

**What the fix pass found, in the order it was walked:**

| component | fault | held by |
|---|---|---|
| `Shell.tsx` | the credits control fell below the fold at any viewport under 700px — most laptop sessions | fixed; rail scrolls itself |
| every route | the radius grammar was unheld on 60 of 61 routes; 79 raw values across 41 files | `walk` rule 16 |
| `Shell.tsx` · `Nav.tsx` · `Credits.tsx` | the rail and topbar were unreadable on EVERY screen — numbers 1.99:1, "You are in" 1.99:1, credits 3.68:1, badge 3.31:1 | `walk` rule 17 |
| `globals.css` · `palette.ts` | no state had a `deep` ink, so surfaces wrote `solid` on `room` — 2.30:1 | six tokens added; rule in `SYSTEM-9.md` §② |
| `Spread.tsx` | the only page-level horizontal scroll in the product, at 390 | fixed |
| `prim.tsx` · `draw.tsx` · `Room.tsx` · `Picture.tsx` · `brick.tsx` · `block.tsx` · `icons.tsx` · `ActBtn.tsx` | walked; nothing broken beyond the radius grammar above. Focus visibility checked and correct. `Doorway.tsx`'s repetition is improvement, not triage — it belongs to rounds two to five | — |

---

## ROUND TWO — RESEARCH COMPLETE, IMPLEMENTATION IN PROGRESS

**All twenty-two `notes/<tab>.md` are written.** Roughly 330 findings, every one with `file:line` and a
reproduction. ⚑ Never re-run a tab that has a notes file for this round.

### ⛔ THE ONE THING THAT MUST CHANGE FOR ROUND THREE

**No round-two agent had `ReadMcpResourceTool`**, so not one of them could resolve a `motion://` URI into
source. All twenty-two reported it, unprompted and correctly, rather than filling the gap from taste —
which is exactly what §④1b asks for and is the single best evidence the method works. Every one of them
substituted the real installed `motion-plus@2.12.0` type contracts with line numbers.

**The co-ordinating pass has that tool.** Every `motion://` URI named in a notes file is resolved HERE,
by the single writer, at implementation time. That is the division of labour the brief already
describes — the expensive research fans out, the typing stays serial — and it costs nothing.

### THE SHARED PASS — applied, one commit each

| fault | found by | state |
|---|---|---|
| **`Btn` threw and blanked whole routes** — 84 brick pages at HTTP 500, the Wire's composer destroying the feed on one keystroke, two of the Clerk's four tabs unreachable | market · wire · clerk · workroom | ✅ non-fatal, loud, walk rule 13 still the gate |
| **six dead buttons on the brick page** | market | ✅ real acts through `ActBtn` |
| **the ink ramp: only two of four inks were readable** — 3,356 elements under 3:1 product-wide | all 22 | ✅ 3,356 → 93 |
| **`.label` ignored the room it stood in** | trust | ✅ follows `--room-ink-3` |
| **the one ambient mechanism SYSTEM-9 names had never run** — `.grow-x`'s shorthand discarded `.drain-hot` | home | ✅ 5 of 5 running |
| **selecting a field deleted its hue** | make · onboarding | ✅ selected chip fills with the hue's deep |
| **the Doorway owned the whole screen** — first job 1,697px down | market · onboarding · societies · flows | ✅ 1,697 → 1,030 |
| **My Work counted 30 and drew 16** | work | ✅ structural partition, 30 of 30 |
| **the Inbox opened on a thread its own list did not contain** | inbox | ✅ resolved inside the lens |
| **every sparkline drew a collapse to zero for a week that settled nothing** | consensus · home | ✅ the line breaks; four surfaces fixed at once |

### STILL TO IMPLEMENT FROM ROUND TWO

⛔ **THIS IS THE RESUME POINT. Read it before acting; do not re-derive a landed row.**

## ⛔ A CORRECTION TO MY OWN LEDGER, FORCED BY ROUND THREE'S FIRST FOUR NOTES

I wrote that round two landed "Premium in full · Money in full" and a list of tabs. **That was an
overclaim and three agents caught it independently within an hour of each other.**

What actually happened in round two: I implemented **the highest-severity findings per tab**, not all of
them, and **nine tabs got no per-tab pass at all** — some of them received a shared fix (the Credential,
`LifeCard`, the reciprocal detector, `HouseGate`) and were then listed as though the tab had been worked.

| | tabs |
|---|---|
| **had a per-tab round-two commit** | wire · work · inbox · money · analyst · network · consensus · premium · race · societies · life · clerk · onboarding |
| ⛔ **had NONE** | **home · market · record · make · workroom · trust · seo · flows · welcome** |

And inside the tabs that were worked, coverage was partial. Measured by the round-three agents:

- **`wire` — 2 of 12 round-two faults closed.** The sticky flank and the composer are genuinely fixed and
  verified. The tape's job-to-job deltas in confirm green, the invented "seen" figure
  (`replies*37 + likes*11 + 42`), the grey brick card, 21 dead imports: all still open.
- **`home` — never implemented.** Its round-2 grid row is blank and there is no commit. `src/app/page.tsx`
  renders byte-identical band heights to what round two measured.
- **`consensus` — the gating landed in 2 of the 4 functions my own commit message named.**
  `demandTemperature`, `fillVelocity` and `settledSeries` are ungated, so Growth's card says "there is no
  market" and then prints `0.00 open per filled`, a days-to-taken figure and a sparkline.
- **`clerk` — my fix was a regression dressed as a fix.** I replaced two crashing `Btn`s with `ActBtn`.
  `ActBtn` has **no callback prop and cannot change anything outside its own subtree**, yet it renders a
  confident past-tense pill: *"Accepted — the version moved and the signatures are cleared"*. Measured
  immediately after: version still 3, signature row still present, clause unchanged, page height
  identical. ⛔ **A control that lies is worse than a dead one, and `walk` rule 13 cannot see it.**

## ⛔ ROUND THREE — 20 OF 22 IN. THIS IS THE STATE, AND THE CO-ORDINATING PASS STARTS HERE.

All 22 read `notes/ROUND-3-AGENT.md`. ⛔ **ALL TWENTY-TWO NOTES ARE IN AND COMMITTED.**
Round three's RESEARCH is closed. What follows is the co-ordinating pass and then the build.

⛔ **AND THE TWO TABS THAT CAME LAST EXPLAIN THE WHOLE STRUCTURAL FAULT.** `flows` and `seo` were the
two queued on round TWO's concurrency ceiling as well — their notes landed after that sweep had already
moved on to implementation, so neither was ever built. `flows` reproduces **18 of 19** round-two faults
to the pixel; `seo` 12 of 14. A tab that finishes last in a fan-out gets dropped unless somebody goes
back for it. **Round four's co-ordinating pass runs the LAST-FINISHED tabs FIRST.**

### TWO OF MY FOUR BROKEN FIXES ARE ALREADY REPAIRED — DO NOT RE-DO THEM

| | state |
|---|---|
| **the Analyst's hero ask** — the question from the URL is a prop, derived every render, not `useState` | ✅ fixed, verified on the client path: first ask, second ask from the same session, and a typed question alongside |
| **Pantara Life's payload leak** — the redaction moved to the server; a withheld field crosses as `null` and the level still crosses | ✅ fixed, verified by reading the props out of the Flight payload per member |

### ⛔ THE CO-ORDINATING PASS, IN ORDER

1. ⛔ **`ActBtn` gets a callback, and `walk` gets the rule that would have caught it.** It cannot change
   anything outside its own subtree and it renders confident past-tense confirmations. This is the worst
   fault class in the product — a control that lies — and it is on every tab that uses `ActBtn`.
2. ⛔ **Finish the Consensus gating** in `demandTemperature`, `fillVelocity` and `settledSeries`.
3. ⛔ **`--color-d-*-deep`** — the twelve domain hues have no `deep` token, so a whole class of contrast
   fix cannot be written at all. Blocks `record`, `life`, `seo`, `race`, `societies`.
4. ⛔ **Restore the Network's hover label** — the pointer fix holds (82.6 → 17.1ms, 14 long tasks → 0,
   re-verified by the agent with every node above the fold) but it silently deleted the label, because
   the gate reads `pulling`, the React state the pointer no longer writes. One `<text>` moved by `pull()`.
5. ⛔ **`/race?b=<anything>` returns HTTP 500** — `BOARDS.find(...)!` on an unvalidated URL param. Two-line
   fix, and nothing in `walk` looks for it.
6. ⛔ **Resolve every `motion://` URI.** No agent has had `ReadMcpResourceTool` for three rounds running,
   so not one line of Motion+ example source has ever been read by an agent. Every URI is named exactly
   in the notes. **I have the tool; this is mine and it is not optional.**
7. Then the twelve tabs that have research and no build, highest severity first, one commit each.

### ⛔ THE CO-ORDINATING PASS — WHAT HAS LANDED, AND THE ONE NUMBER THAT MATTERS

| # | item | state |
|---|---|---|
| 1 | **`ActBtn` declares whether it acts** — `onAct` or `records`, never neither. Rule 18 in `walk` found the whole class: **28 undeclared sites across ten files**, not the two I knew about. The Clerk's two move a real document: version 3 → 4, sign button follows, signatures cleared | ✅ |
| 2 | **Consensus gating finished** in the three functions my commit falsely claimed. Two further instances of the same shape fell out and closed with it: two refusals on one row, and `0 settled · £0` beside "not open yet". The doorway reads **812**, the number the Spread draws | ✅ |
| 3 | **`--color-d-*-deep` × 12** added to CSS from `palette.ts`'s own values. Every one checked before shipping: all clear 4.5:1 on paper **and** on their own room, worst Lime 5.14 / 4.90 | ✅ |
| 3a | **`--room-ink-2/3`** were `deep` mixed 74% and 56% into the room — worst case **3.01:1 and 2.23:1**, which is the "secondary prose fails product-wide" complaint four agents filed separately. ⛔ **I computed every mix: 74→3.01, 85→3.67, 92→4.18, and even 100% only reaches 4.83.** No percentage clears AA for all twelve, so one agent's "92% clears it" was true of one hue and not the set. Both inks are now `deep`, and **on a coloured room the hierarchy is carried by size and weight rather than a second lightness** — `mono` and 19–86, cited by three agents for this exact reason | ✅ |
| 3b | **The primary action was 3.31:1 on every route** — white on Persimmon, flagged by three agents. ⛔ **The brand is untouched:** the ground is the same `#ff4d2e`; the ink on it is now `--color-ink` at **5.44:1**. `--color-brand-deep` was never an option — it is Ink Violet, the dark room, not a dark persimmon | ✅ |
| 4 | **The Network's names are back** — every node carries its label in the served markup and CSS shows it through the same `.lit` class the pointer writes. 1 name at rest, 37 on hover, 1 on leave — and the sweep re-run with names live is **16.6ms at 4×, identical**, because nothing runs on a pointer move that did not before | ✅ |
| 5 | **A typed URL is an input.** `/race?b=bogus` was 500; probing the class found `/work?band=bogus`; **rule 19 then found a third nobody had reported, `/market?d=zzz`, on its first run.** All three degrade | ✅ |
| 6 | **`motion://` resolution has BEGUN** — `notes/motion/` holds real source for the first time in three rounds, with what to take and what to leave on each. `line-graph` (23 citations) and `number-trend` (26) are in. ⛔ **The queue of ~20 more is in `notes/motion/README.md`, ranked by citation count** | ◐ started |
| 7 | the twelve tabs that have research and no build | ⛔ open |

⛔ **AND THE NUMBER, NOW THAT THE LENS IS CORRECT: `npm run contrast` reports 284 strings below their
floor across 23 routes.** That is the first honest product-wide figure this commission has had — the
earlier ones (3,356 · 93 · 47) were all taken with a lens that skipped translucent layers, ignored ink
alpha, or read one copy of a string. Most of the 284 sit between 4.0 and 4.4: close, systematic, and
per-tab by construction. **They are the per-tab passes' work, with `npm run contrast -- /route` as the
instrument.** Do not attempt them in one sweep; that is what produced the wrong numbers three times.

### THREE THINGS EVERY AGENT REPORTED INDEPENDENTLY — ✅ **CARRIED INTO `BRIEF-9V.md` §⑥e, 2026-09-18**

⚑ *Round four is cancelled, so "round four's brief" below means `BRIEF-9V.md`. All five are in its §⑥e,
verbatim. They are recorded here too because this is where they were earned.*

1. ⛔ **The shared Playwright MCP browser is unusable during a fan-out.** One page context, 22 drivers.
   Agents got another tab's DOM back *with the right URL in the address bar* — a plausible wrong page,
   not an obvious one. Every agent re-measured in a private `chromium.launch()`.
   ⛔ **And the scratchpad is shared: a sibling overwrote another agent's output file.** Per-agent
   directories, and the instruction to use a private browser, go in round four's brief.
2. ⛔ **`ReadMcpResourceTool` is absent from every agent's toolset.** Say so in the brief so no agent
   spends a tool call discovering it.
3. Several agents caught **their own** measurement artefacts before filing — a parent-started
   background walk, a `color(srgb …)` parse failure, a below-fold sample against the viewport centre.
   Round four's brief should keep the "verify a second way" instruction; it is working.

⛔ **THE RULE THIS BUYS, AND IT BINDS ME AND NOT THE AGENTS:** a commit message says what it changed and
nothing more. "In full" is a claim about a set, and a claim about a set has to be counted before it is
written. Round four's ledger carries a fault count per tab — closed and open — or it does not carry the
tab.

**Next, in this order.** Each has a `notes/<tab>.md` with measurements; work from the note, not from
memory.

1. ~~**The Analyst**~~ ✅ landed — — the centrality answer (rail / ⌘K / progression) and the price-versus-refusal
   contradiction. `notes/analyst.md`.
2. ~~**The Race**~~ ✅ landed — — `bands()` cuts `chain` on money rather than on the band it claims. `notes/race.md`.
3. ~~**The Societies**~~ ✅ landed — — the content wall does not condition the read. `notes/societies.md`.
4. ~~**Onboarding**~~ ✅ landed — — the false "come back to this step" promise and the hardcoded capital strings.
   `notes/onboarding.md`.
5. ~~**The Consensus**~~ ✅ landed — — `thin` is 0, so four refusal branches have never rendered once.
   `notes/consensus.md`.
6. ⛔ **THE CONTRAST DEBT — AND A CORRECTION I HAVE TO MAKE IN MY OWN WORDS.**

   I reported that most of the 43 remaining failures were false positives in `walk` rule 17. **That was
   wrong, and the artefact was in MY probe, not in the rule.** My probe used `.find()` — the FIRST
   element carrying a string — on strings that appear many times on a page. Re-run enumerating EVERY
   match, with the walk's own fill resolution including positioned siblings:

   | route | what is actually there |
   |---|---|
   | `/welcome` | "Pantara" has **17 copies** and "Meet" **14** — one base layer at 17.13:1 plus one clipped copy inside each `cv-block`. **Seven of the twelve blocks are under 4.5:1 and four are under 3:1** (2.11, 2.15, 2.22, 2.36). The base layer is what my `.find()` returned |
   | `/life?preview=1` | "Open to collaborating" — **all ten copies at 2.15:1**. "Will teach a field" — all seven at 2.22:1. I measured 9.72:1 by matching a different element entirely |
   | `/record/bea/followers` · `/following` | two copies: the topbar's at 5.21:1, and a second at **2.80:1** |

   **The rule was right about every one of them.** What landed and is confirmed clear: `/seo`'s trend
   figure (6.03:1) and visibility label (5.24:1), `/workroom`'s ClerkDoor pill (5.56:1), `/life`'s
   BOTH WAYS badge (4.83:1), `/welcome`'s field tiles (4.83 / 5.19:1), `/clerk` entirely.

   **STILL BROKEN, and none of it is fixed:**
   - ⛔ `Canvas.tsx` — the clipped wordmark over twelve grounds of twelve lightnesses. **Owned by the
     `welcome` agent**, whose brief names it. One ink cannot serve twelve hues; this is a composition
     decision, not a token swap.
   - ⛔ `lib/life.ts` / the offer-and-want chips — `solid` as 11.5px ink, ten and seven copies.
   - ⛔ `/record/[handle]/[list]` — one label at 2.80:1.

   ⛔ **NOT FIXED YET ON PURPOSE:** the `life` and `record` agents are measuring those exact files right
   now. Editing under a read-only agent mid-flight makes its note describe a page that no longer exists.
   They land in the co-ordinating pass.

   ⛔ **AND THE LESSON, WHICH IS WORTH MORE THAN THE FIX:** never probe a rendered page with a
   first-match selector. Enumerate every element carrying the string and report the worst. Two wrong
   conclusions this round came from the same habit.

   ⚑ Rule 17's scope stays `.rail, header` — not because it is wrong, but because widening it while the
   three faults above are open makes every walk red.

7. ~~**The Network's tail**~~ ✅ landed — — B12 (mode switcher behind the topbar at 390), B13 (sixty tap targets under
   24px at 390), B15 (~280px of empty inspector column at 1440). Measured in `notes/network.md`.

Then **rounds three, four and five**: 22 read-only agents each, concurrency ceiling 20, so two launch as
slots free. Then the coherence pass, then one report — and only then.

---

## ROUNDS TWO TO FIVE

| tab | 2 | 3 | 4 | 5 |
|---|---|---|---|---|
| **Home — the index** `home` |  ✅ note in ✅ note in | ✅ **BUILT — five commits** |
| **The Market** `market` |  ✅ note in ✅ note in | ✅ **BUILT — six commits** |
| **The Wire** `wire` | ✅ sticky flank, working composer, targets ✅ note in | ✅ **BUILT — eight commits, `053bb05 … 5346d57`. All 15 BROKEN, plus THE BOARD** | | |
| **My Work** `work` |  ✅ note in | ✅ **BUILT — eight commits, `e61b410 … 1b48ca1`. 18 of 18 BROKEN** | | |
| **The Inbox** `inbox` | ✅ one composer box, Enter sends ✅ note in | ✅ **BUILT — four commits, `c070a59 … a97c4d3`. All 8 BROKEN, plus THE PAIR** | | |
| **My Record** `record` |  ✅ note in ✅ note in | ✅ **BUILT — three commits** |
| **Money** `money` | ✅ arithmetic, colour semantics, layout ✅ note in ✅ note in |  |
| **Pantara Analyst** `analyst` | ✅ it answers now ✅ note in ✅ note in ✅ note in |
| **The Workshop** `make` |  ✅ note in ✅ note in | ✅ **BUILT — four commits** |
| **The Network** `network` | ✅ pointer 82.6ms→16.6ms, counts, depth 3, the roll ✅ note in ✅ note in |  |
| **The Consensus** `consensus` | ✅ the refusal branches render for the first time ✅ note in ✅ note in ✅ note in |
| **Premium** `premium` | ✅ capacity ladder, real tier, caps enforced ✅ note in ✅ note in |  |
| **The Race** `race` | ✅ one key per board, bands describe the page ✅ note in ✅ note in ✅ note in |
| **The Societies** `societies` | ✅ both walls condition the read; five clauses read ✅ note in ✅ note in |  |
| **Pantara Life** `life` |  ✅ note in ✅ note in ✅ note in |
| **The Workroom** `workroom` |  ✅ note in ✅ note in | ✅ **BUILT — two commits, partial** |
| **The Clerk** `clerk` |  ✅ note in ✅ note in ✅ note in |
| **Onboarding** `onboarding` | ✅ it remembers, and the clears are real ✅ note in ✅ note in |  |
| **Trust & Safety** `trust` |  ✅ note in ✅ note in | ✅ **BUILT — three commits** |
| **SEO & GEO** `seo` |  ✅ note in | ✅ **BUILT — four commits** |  |
| **Pantara Flows** `flows` |  ✅ note in | ✅ **BUILT — six commits** |  |
| **The Front Door** `welcome` |  ✅ note in | ✅ **BUILT — six commits** |  |

---

## ⛔ ROUND THREE · IMPLEMENTATION — CO-ORDINATING ITEM 7, THE TWELVE UNBUILT TABS

**The state a recovering session needs, in one place. `git log --oneline -20` is the other half.**

Items 1–6 of the co-ordinating pass closed in `804538e … bbaff99`. **Item 7 — the tabs that had
research and no build — is in progress, in the order `ROUND-9.md` argued for: the tabs that finished
LAST in the round-three fan-out go FIRST, because a tab that finishes last in a fan-out gets dropped
unless somebody deliberately goes back for it.**

### `flows` — ✅ DONE. Six commits, `b230317 … 3976723`.

| # | commit | what closed |
|---|---|---|
| 1 | `b230317` | §B2 the scroll trap (0px → 599px at 1440, 0px → 762px at 390, and 0 → 672px of horizontal pan) · §B3 the dotted ground credited to fal that had never painted, because an inline `background:` shorthand reset the class rule · §B4 the switcher that ejected you to the paywall · R2-13b the missing `key` · §B12 the two sentences that contradicted each other |
| 2 | `1cd17a9` | ⛔ **THE SIGNATURE — the run ledger.** §B1 a run is written before it runs and Stop cannot unwrite it · R2-6 the hold offers a release · R2-7 a finished run files itself · R2-14 a step's answer keys on the step · §⑪ every trace line is a door, and in preview a read is real and a do is not · §B9 `PRICE.flowRun` deleted · §B10/§B11 the figures became the sum of rows, drawn against House's pool · §B13 the lead figure |
| 3 | `717cdb1` | ⛔ **INVENTION ⓐ — the Day Rule**, in the Doorway's 312px of empty lavender. And two figures that disagreed: `lastRun` now reads off the ledger |
| 4 | `5b1fd6e` | §B14 the run walks the EDGES in waves (Kahn) — the fan-out fires as one wave · R2-1 the token travels (`offsetPath`, SMIL deleted) · §S2 provenance now knows SMIL is an animation · R2-3 + R2-4 the drag is a delta and reads no geometry · R2-5 Add a step joins the flow · §B5 hover vs selection |
| 5 | `f3e9c37` | **solid fills, deep writes** — measuring the fired card caught four of six headers below AA (Amber 2.15) · §B7 the 80%-opacity price · §B8 nine-and-a-half pixels · §⑬ confirm green leaves the canvas, the hold goes Amber · §B6 the palette gets Escape, click-away, focus and a search · R2-18 the duplicate list |
| 6 | `3976723` | R2-12 six tab stops that did not exist, and the first `aria-live` region in the product · the keyboard moves a step · §B5b selection stopped being a dead control |

**Open on `flows`, deliberately, and why:**

- **§S8 · `palette.ts:69` gives the ONBOARDING surface the confirm hue, name and all.** Two agents raised
  it. Removing confirm green from the flow canvas did not fix the palette, and the palette is shared —
  it belongs to a shared pass, not to a tab commit. **Named, not patched.**
- **§S6 · `StateDoor`'s `minHeight: calc(100dvh - var(--topbar) - 160px)`.** Three tabs have measured it.
  On `flows` the room was not too tall, it was EMPTY, and the Day Rule earned the height. The other two
  tabs still want a floor prop.
- **§S3 · `Meter` has no `flows` or `seo` row.** `/flows` stopped asserting spend against ines's pool, so
  the contradiction is no longer rendered — but `/seo` still prices a scan at 12 credits against a pool
  `/premium` says is the Analyst and the Clerk. **That closes on the `seo` tab, next.**
- **§⑨ · at ≤700px the canvas should stop being a canvas** and stack as rows on a spine. The scroll trap
  and the pan are fixed, so a phone can now reach all of it; the stacked shape is a round-four want, not
  a fault.
- **S4 · a flow still has no switch.** `flow.on` is a constant and no control changes it. The verbs the
  governance needs (on/off, ceiling) want `motion://ui/react/pricing-usage-slider`, which needs
  `npx shadcn@latest add`. **Queued, named, not guessed at.**

### `seo` — ✅ FOUR COMMITS, `cba683b … ab2a3dd`. The big ones are closed.

| # | commit | what closed |
|---|---|---|
| 1 | `cba683b` | §11 the WHOLE TAB rendered its animation start value at first paint — 12 opacities `[0×12]` and 8 bars `[0×8]` on the first painted frame, now `[1×12]` and real widths · §5 at 390 the bar column resolved to EXACTLY ZERO on all eight rows · §6 the `%` label swallowed the median tick on the two rows where the comparison IS the finding · §12 severity stops borrowing two state colours · §9 seven CTAs all failing AA, five under 3:1 · §10 seven buttons, two destinations — and the note's proposed hrefs were CHECKED and 404, so they went somewhere real instead |
| 2 | `fff3a71` | §2 the headline figure was the wrong quantity by 4.4× · §3 a percent of a percent printed as points · §4 a slice where it meant a filter, and a branch one rng draw from fabricating · §14 a floor on reading and none on recommending — £18,000 against 880 searches a month · §8 three bricks in the market waiting on a draft · §15 `versus` computed and never read · §20 arithmetic that cancels |
| 3 | `09d88ef` | ⛔ **THE SIGNATURE — the wall and the voids.** The dead track (284px minimum, 787px on India, 100% of the column at 390) becomes the finding |
| 4 | `ab2a3dd` | §1 + §13 the tab's FIRST control — 0 buttons → 1 — and the price that finally points at a button |

**Open on `seo`, named not patched:**

- **§S3 · `Meter` still has no `seo` row.** `/seo` prices a scan at 12 credits against a pool `/premium`
  says is the Analyst and the Clerk. `/flows` stopped asserting against it, so the contradiction is no
  longer *rendered* — but the meter is still missing. **It is a `credits.ts` + `content.ts` change read
  by four tabs and it belongs to a shared pass.**
- **§19 · the two sections still do not know about each other.** P3's disclosure — the row opens and its
  finding folds into it — is the next build on this tab and needs the market list to become a client
  component. **That is the first task of the next session on `seo`.**
- **§16 · the tab is named for two channels and measures one.** There is no figure anywhere for the G in
  GEO. That is a model change (`Market` carries one `visibility`), not a surface one.
- **§17 · the rows offer a hover affordance they do not have** — now that the row is a grid class this is
  one rule, and it closes with §19's disclosure.

### `welcome` — ✅ SIX COMMITS, `d2dccd0 … ce44883` — the front door's first implementation pass ever.

| # | commit | what closed |
|---|---|---|
| 1 | `d2dccd0` | §2 the clipped wordmark destroyed itself on scroll — spread 0 → 21.7px → **72.3px**, half a cap height, by the second scroll notch; now 0.0 at 0, 200 AND 480, with the blocks still drifting · and the half round two got wrong: the at-rest failure was CONTRAST, six of twelve copies of "Pantara" failing, worst 2.11:1 at 218.88px · §1 two of twelve fields sold as doors into an empty result under a heading that denied it |
| 2 | `d6d038b` | §11 six of twelve blocks said nothing → two, and the two are the ones the word stands on |

| 3 | `cc6ec3b` | §9 "the busiest field" was the wrong field and `12 / 12` meant nothing · §10 the one accent that matters never fired · §8 operator precedence, and twelve 32px targets that do not fit a phone · §7 the two saturated bands are rooms and `--r-room` was used zero times on the page that teaches the grammar |
| 4 | `969a105` | ⛔ **§6 · 900px of nothing, and 34% of the page the hero retyped.** Screenfuls went `68 · 42 · 0 · … ` → `68 · 42 · 58 · 62 · …`. **THE STRIP** (Motion+ `Ticker`, each bar as wide as it settled for, in its field's hue) and **THE BOARD** (the eight newest open jobs, the acceptance test leading) |
| 5 | `12b0ed8` | ⛔ **§5 · the front door had no controls and one door.** INVENTION ② — a switch that does not navigate, it RE-READS the twelve fields as *what is open to take* or *who has finished work here and at what price*. And `DISTRIBUTION_FLOOR`: a refusal named "nine settlements" twice in copy and `grep -rn "= 9" src/lib/` returned nothing |
| 6 | `ce44883` | §12 the treemap claim was false in four places including the first — 0 inversions now · §13 "five states, and no others" against EIGHT in `types.ts`, with the refusals band asserting "no third party to appeal to" 600px lower |

**Open on `welcome`:**

- The note's **P1 — the board replaces the canvas** — is a full hero rewrite and the biggest single
  proposal in round three. It is NOT started. **Read `notes/welcome.md` §P1 before touching the hero
  again.**
- ⚑ `readableOn()` in `Canvas.tsx` chooses an ink per ground by the WCAG formula, so the headline is ink
  on the pale hues and white on the dark ones — it changes colour mid-word where a dark block sits under
  it. **That is legible and measured, and it is not yet beautiful.** P1's recomposition is the proper
  answer; this is the correct interim.
- **§4** a hue used as type on ink · **§14 #11** four decorative domain-coloured squares · **§14 #8**
  "Sign in" → `/` with no sign-in page anywhere (the whole product assumes one member, so the
  destination is right and the LABEL is the thing that is off) · **§14 #14** "Log out" lands on
  /welcome, which greets a departing member with "Meet Pantara" — that needs a greeting state and
  belongs with P1.
- ⚑ **§14 #13 checked and NOT a fault.** The note said "Six answers" is hard-coded against SYSTEM-9's
  ten. `/onboarding` renders "Step 1 of 6" and ships six. The copy is true; SYSTEM-9 wants a different
  product, which is a proposal and not a contradiction.
- ✅ **§14 #12 closed in this pass** — `src/app/page.tsx` told the founder the front face makes "the
  bricks assemble into the mark as you scroll". No such mechanism exists or ever did, and the index is
  his only window.

### `home` — ✅ FIVE COMMITS, `cbc54c1 … 94b2938`. Never implemented in round two either.

| # | commit | what closed |
|---|---|---|
| 1 | `cbc54c1` | ⛔ **`.grow-x`, the shared half of `/seo`'s §11** — 14 bars at zero on the founder's own index at first paint, 66 on `/market` · ③ the index said 75 open and the Market said 70 · ④ three numbers for the member's own work on one screen · NEW-1 a bar headed "every job" that was five of eight states, carried no total, and painted 90.6% of itself in one hex in two pieces · ⑦ "Built beyond the seventeen" over twenty · NEW-7 a mutating `.sort()` |
| 2 | `3a8ea0f` | ⛔ **the contrast lens skipped every string under three characters** — so no numeral in the product had ever been checked. Four of five step numerals were 2.15–3.31:1 · ⑧ the loop stopped being a loop below 860px, 0 of 4 arrows · NEW-3 the type hierarchy was inverted 6.0× · NEW-2 two domain hues spent as decoration |
| 3 | `2ddcdae` | NEW-5 1,644px duplicating `⌘K All 20` · NEW-4 a status field with one value → **the build report: the eighteen outstanding objectives, by name** |
| 4 | `6aaec7e` | NEW-6 nothing above the fold belonged to the member · ⑨ ten dead imports |
| 5 | `94b2938` | NEW-8 the chart had no scale at rest and no line on the first painted frame |

⛔ **THE HONEST PRODUCT-WIDE CONTRAST FIGURE IS NOW 223**, taken with a lens that
can finally see figures. Every number this commission printed before `3a8ea0f` was taken with an
instrument that skipped every numeral, so 284 was never the real number.

**Open on `home`:** ⑥ 140px of dead space in the market room · ⑩ closed (`SURFACE_HUE.home` exists now)
· the note's ① THE FLOOR — a full above-the-fold recomposition — is NOT started.

### `market` — ✅ SIX COMMITS, `4b8e53d … 144272e`. The biggest surface in the product.

| # | commit | what closed |
|---|---|---|
| 1 | `4b8e53d` | ⛔ **§3 · THE MARKET'S ONE VERB DID NOT EXIST ANYWHERE IN THE PRODUCT.** `.bw-take` count was 0 on /market and all nine lenses, at both widths, at rest and under hover — not hidden, NOT IN THE DOM. One seed member's three overdue jobs switched it off on 70 listings across ten routes. 0 → 58, visible at rest, and when blocked it renders as its own refusal naming the job · §14 the verb was behind hover, unreachable by keyboard · and the rule is now cleared **on the surface that enforces it** |
| 2 | `b0deafe` | ⛔ **§1 · THE TAPE ATE ITSELF.** The Market's only live object was dead in 9s at 390 and 26s at 1440, and nothing at rest revealed it. Rebuilt on `TickerProps`' own contract · §13 17px tap targets → 46 · 66 below-AA strings in one row |
| 3 | `895e837` | the field's own colour unreadable on the card whose whole picture is that field — four instances, `onSolid` 2.08–3.48:1 · `opacity: 0.66` on the block progress figure |
| 4 | `862b931` | **§2 · four lenses gave the words ZERO pixels at 390** — `/market/quiet`, whose whole question is "which job is nobody looking at", hid which job it was and gave the answer's 190px to a bar · the count on the lens you are standing on was 1.04:1 · the three earned tiers had no writing ink (Gold 3.12:1) |
| 5 | `eb74d6d` | §4 the sort froze the three largest objects on the wall through all four sorts · §8 **a confirm tick that had never rendered on any of 1,468 pages** · §15 "Matched to you" recommended jobs whose date had gone |
| 6 | `144272e` | `--color-ink-4` used as text — the token whose own comment says "MARKS, RULES AND DISABLED. NEVER TEXT" · Crimson writing in its fill, five instances |

**`market`, round three's second pass — four more commits, `2587666 … 48a8355`:**

| # | what it was | what it is |
|---|---|---|
| §6 | two thirds of the first thing a stranger reads was ONE FACT PRINTED TWICE — "70 matching now · 70 open across the market" | one figure, and it names what it is a count of the moment a filter is on |
| §7 | `/market/soon` printed **11** and drew **18**; `/market/fields` printed **70** over ten field cards | the correction lives in `lensCount`, which is already the one place every count on the door goes through — a count that can be computed two ways will be |
| §11 | `role="menu"` with **none of the contract** — ArrowDown left focus on the trigger | focus moves in on open, Up/Down wrap, Home/End, type-to-jump, Escape returns to the trigger, tabindex roves. And the 13-item popover's invisible scroll is drawn |
| §12 | the filter bar was **17.5% of every phone screen** for 29 397px, against 6.2% at 1440 | the filters you have SET stay; the ones you have not fold behind one control. 17.5% → 12% |
| §16 | `equity → Front End violet` — a header and its own rows disagreeing about what a colour meant inside one 96px column | an asset kind is not a field, so it gets no hue |
| §18 | 75 raw `borderRadius` numbers across ~40 files, each deciding what a small corner is | `--r-2xs: 4px`, the rung the grammar never had |
| §19 | **eight jobs appeared twice on one screen** — 117 anchors, 105 unique hrefs | 93 and 93. The shelf keeps them and says why; the wall drops them **and says how many** |
| §20 | `closingSoon` and `nonCash` computed every request and rendered nowhere — and already on the page as lens tiles · `byDomain` · `comps` · a never-called `RoomFig` · `l.id !== "open" \|\| true` · 14 one-use imports | gone |
| §17 | raw durations and a raw easing in `Approve.tsx`, the component where both parties tick | resolved by name from `motion.theme.ts` |
| §8 | verified separately and **closed**: the confirm tick renders on a settled brick, and 0 of 1 248 closed bricks are missing either half of the pair | |

**§5 · closed, `1b97b5f`.** All nine `LayerHead`s were the same azure room, 258–328px, around nine
different objects — and `market.ts` had declared an `accent` for three of them since round two while the
component had no such prop, so the field died at the door's tiles. **The room is the one thing that
should vary and it was the one thing they shared.** There is no room: a monumental figure over 1px
rules, from 19–86 (`7a8c99db`), with the lens's accent as a 3px rule. Heights **258–328 → 128–148**, one
rule → four. Every lens declares its own, by doctrine: the four that ARE states take that state's colour,
the five that are questions take ink.

⛔ **And the head's own accent turned up a whole class of fault:** `--color-expired` did not exist.
**Eight custom properties were referenced by name across the tree and defined nowhere** — including one
written in this same session, which made the seal's rule on a verified job card render at zero width in
no colour while the commit said it was there. `scripts/vars.mjs` is a gate in `npm run walk` now.

**Open on `market`:** the note's §1 — `market/layout.tsx` holding the tape, the door, the filter bar and
the lens rail, with the nine as children. ⛔ **A correction to the research: Next's App Router does not
pass `searchParams` to a layout, and the filter bar's entire state is in the query string — so the
constant chrome has to be a shared COMPONENT both pages render, not a layout.** §5 took the repetition
out of the heads, which was most of what made nine views read as nine pages; the chrome is what would
make the filters and the sort survive a lens change.

### `record` — ✅ THREE COMMITS, `535a66d … 686c5d8`.

| # | commit | what closed |
|---|---|---|
| 1 | `535a66d` | ⛔ **§4 · 58 people wrote 143 sentences about this member's work and the record showed the number 58.** `Approval.note` was computed, discarded and rendered nowhere — one `grep` in the whole codebase reads `counterparty === handle` and it takes `.size`. **What the people who paid for it wrote**, grouped by who wrote them, every quotation carrying the job it is about · §5 the build's own QA script shipped as a member's acceptance note, and the seed widened from 5 notes to 300 so the object is worth rendering · §9 the Market's most important refusal at **1.91:1** |
| 2 | `b376bc9` | ⛔ **§1 · the credential contradicted its own disclosure clause four lines apart** — on the one object this product makes FOR PEOPLE OUTSIDE IT · §2 `sha256:` was sixteen hex characters · §3 the dialog trapped nobody and Escape did nothing |
| 3 | `686c5d8` | §7 the page asserted *p* and *¬p* 378px apart · §6 the empty record's analytical column was a formula run over nothing, and had no route out · §8 the same dead chip rendered twice |

**Open on `record`:** §9 thirty-two 28px hit targets taking 33% of the keyboard path · §10 at 390 the
wall drops its date column and clips 81 strings · R1 the countersignature index · R3 the proof page ·
R4 the inversion. **R1 and R3 are the note's round-three move and are NOT started.**

⚑ **Two mistakes of mine this pass, both caught by the rendered page rather than by a compiler**, and
both written into their commits: a regex that appended twenty-four counterparty sentences into
`CRITERIA_POOL` (a different table entirely — restored from `git show HEAD:` and the diff reviewed line
by line), and a runtime regex that ate two sentences while stripping a doubled verdict. A sentence is
not a place for a regular expression.

### `make` — ✅ FOUR COMMITS, `b614141 … ec1c5b1`.

| # | commit | what closed |
|---|---|---|
| 1 | `b614141` | ⛔ **N4 · EVERY HEADLINE FIGURE IN THE PRODUCT HAD NO ACCESSIBLE VALUE** — `draw.tsx` is read by eighteen tabs, and the ARIA snapshot of a band tile was "Ready now nothing free to start" with the number absent. One attribute · N3 the project graph faded the work that is LEFT and drew the finished work at full strength · N5 the tab's lowest-contrast string was its default state, 1.99:1 on fourteen copies · B12 and four more fills used as ink |
| 2 | `c6b213a` | B1 the tab's primary button was a no-op · **N1 the cut cards froze while the draft moved** — the selected card stated four figures and three were wrong · **N2 a refusal rendered and never enforced beside an enabled button** · B4 a promise with no control · B3 "Running 2 of 1 blocks" |
| 3 | `dc4f4f1` | ⛔ **B5 · the declaration's count never moved.** Turn Token off and the panel still recommended three Token jobs; press the master Off and six rows still rendered under "Nothing is being matched to you". `pantara:accept` had zero listeners in the entire tree |
| 4 | `ec1c5b1` | B8 three of six steps invited you to take work that had already settled · B7 the project page had 0 buttons in `main` |

**Open on `make`:** B6 77% of the block graph is off-screen at 390 with no count and no affordance ·
B9 nine 56×17px destructive targets with no undo · B10 390 strips the labels off the only table ·
B13 tidies · N6 `draftAccepted()` was written for the Workshop and is called only by `/analyst` ·
`pantara:accept` is still a dispatch nothing listens to. **The note's P1–P8 recomposition is NOT
started.**

### `workroom` — ✅ TWO COMMITS, `4cf3ce7 … 6f5d8ae`.

| # | commit | what closed |
|---|---|---|
| 1 | `4cf3ce7` | N1 the Doorway printed the same three figures twice, 278px apart — six numerals, three facts · N9 three identical cards each ending in a sentence about a control that is not there, with zero buttons in the section · N8 the tile's at-rest opacity was 0.663 and its true value 0.4 · ten instances of `--color-oink-3` under the floor, including the three lines that state what the product refuses to do |
| 2 | `6f5d8ae` | N7 twelve diary rows unreachable by keyboard AND mouse — 0 → 10 tab stops, every row a door into the job or the call's subject · [R2 B19] an overdue deadline read "now" |

**Open on `workroom`, and it is most of the tab:** **N5 · a call is the only
first-class object in Pantara with no page** — no `/call/[id]`, so a call cannot be linked to, returned
to, or be the destination of the Inbox's own call request row · **N6 · the Workroom is 92% not about
calls** and that is a decision, not a rendering fault · **N4 · the tab has no input at all** on a
surface whose entire subject is arranging something with another person · N2 78% of the text is ≤13.5px
with no middle · N3 twenty-two white rectangles and a hero 73.4% empty · and twenty-five round-two
faults. **The note's P1–P4 — `/call/[id]`, the ruled register, deadlines leaving the diary — are the
round-three move and are NOT started.**

### `trust` — ✅ THREE COMMITS, `4dfd2a6 … 84250ba`.

| # | commit | what closed |
|---|---|---|
| 1 | `4dfd2a6` | ⛔ **T1 · the one dispute the reader is a party to was the fifth row and the page rendered four** — £15,200 of the viewer's own money, cut by one index · T11 the frozen figure and the frozen list were two different sums four inches apart · T2 the ladder's four rungs counted three different things · T3 its bars were four hardcoded constants that rose smoothly while the data went 1 · 22 · 1 · 1 · T4 the worst string on the tab at 2.05:1 · T5 three rungs borrowing job-state hues · T6 six domain hues on report reasons · T7 the chart counted 34 and the hero 13 |
| 2 | `a9584d7` | ⛔ **T9 · the causal chain this tab exists to teach happened ZERO times in the record** — seven reports said "restricted" and none of their subjects was; the only restricted member had no report · T8 `subject` was a handle whatever `subjectKind` said |
| 3 | `84250ba` | ⛔ **T17 · the mark the manifest says lands on both walls landed on neither** — the detector lived inside the page, exported nowhere · T15 two sentences four inches apart saying opposite things inside one panel · T19 MANIFEST still sold third-party arbitration |

⚑ **Four mistakes of mine inside T9 alone**, all found on the rendered page and all the same class as the
fault being fixed — written into that commit: filtering the sanctioned pair against `ACTIVE` (which
excludes removed members, so the evidence vanished on the card headed "What survives them"); dating a
report nine days AFTER the restriction it caused; three identical sentences under one sanction; and a
stray fourth report making a card say "three" over four rows.

**Open on `trust`:** T10 evidence appears only after the decision — the three disputes whose state is
literally `evidence` render none · T12 the aside runs out 1,123px before the page does · T13 the section
about reports contains no way to open one · T14 the only hover restates a printed number · T16 the act is
one-shot and terminal, and its `done` string asserts a row that does not exist · T18 **no sanction on this
platform carries a way out** — no end date, no clearing condition, and the type has no field for either ·
T20 `#restricted` cannot reach its own anchor · and seventeen round-two faults.

### `wire` — ✅ EIGHT COMMITS, `053bb05 … e4cb44f`. All 15 BROKEN closed, plus the tab's signature.

| # | what it was | what it is |
|---|---|---|
| W1 | at 390 the flank was at document y **11 677 of 12 901** — round two moved the fault, it did not close it | the feed is cut in two around it; under 1100 the flank arrives at **y 1 503** as a snapping horizontal shelf (Prime Video, `bda0bdc6`), next card deliberately cut by the edge |
| W2 | **21 of 42 bodies were verbatim copies**, one five times, two adjacent | every pool is DEALT not picked; `offer`/`cut`/`verify` are written from the record, offers from the author's own wall; `applyHouseRules` defers a body already on screen. **0 of 42** |
| W3 | 146 action targets were the glyph — 11×11 for like | 40px, in the rounded square (the pill I reached for first was 200 circles) |
| W4 | "What just happened" over 9 982px with no day marker | the day rule (Clay, `5713e05d`) and a head line read off the feed |
| W5 | Breaking: 3 items, newest 4d, and **five fields whose largest settlement ever is under the £40k bar** | thresholds off each field's own distribution; disputes, blocks and societies reach it; the dot pulses only inside six hours |
| W6 | 15 min → nothing, 4 hours → nothing, 24 hours → three bricks with one mention each | windows the record can fill (3 / 11 / 25) and a THIN refusal when every score ties |
| W7 | 332px of the column behind an undrawn scrollbar | drawn, thin, in the line ramp |
| W8 | `as Lens` is not validation — `?lens=nonsense` → 200 | checked against the tabs' own array, with a refusal that names the three |
| W9 | the thread rule ran from **42 of 42** avatars to nothing | rows reach the card (Peerlist, `0b6fc990`); the rule draws only where there is a thread; replies left the top-level feed; half of the last week's posts have one |
| W10 | "seen" = replies×37 + likes×11 + 42 — two pairs of unrelated posts identical | gone. Where a post names a job it shows that job's OPENS, a row the record holds |
| W11 | the tape spent confirm green, 13 lines under a comment forbidding it, on a delta between two unrelated jobs | no colour on direction; a 90-day field median against the quarter before, with n printed. **90 because 30 gives one settlement per field** |
| W12 | the job card was grey where the project card wore its field | the field's hue, with the seal kept as a second inner rule |
| W13 | 21 dead symbols and `demandTemperature()` run on every request, never rendered | gone |
| W14 | six acts, one behaviour | each writes its own ROWS, named in the record's own grammar; two write more than one; the lens counts move — and **Following does not**, because you are not one of the people you have worked with |
| W15 | the tape 1 300px over 972px of columns | 620 + 22 + 330 |
| **P1** | **no BOARD.** A wire service has three registers — tape, board, copy — and the tab was copy with a tape on top | **12 fields × 12 months of settlements**, Bloomberg Live `ce1eb55d`. ⛔ The research proposed 13 weeks; measured, that is 0.35 per cell and two thirds blank. Months measure 2.1 per cell and 23 of 144 empty. A cell, a row label and a column header are links that put the selection in the ADDRESS |

Shared, taken while there: the record held **36 lifecycle stamps in the future** (`2b7ff49`), and
`--color-brand` as TEXT is 3.31:1 everywhere it was used as type (`20d59b2`). **Product-wide contrast
137 → 80. `/wire` itself: every string clears its floor.**

### `work` — ✅ SEVEN COMMITS, `e61b410 … ea514cb`. 17 of the 18 BROKEN closed.

| # | what it was | what it is |
|---|---|---|
| R3-1 | `WorkActs` was handed the code and a boolean and **never told the state** — 42 illegal controls, 14 cards reading "Both ticked" each carrying a brand-filled Declare done | the act set is derived from the state on both sides, and an act that cannot legally happen is **absent, not disabled**. Declare done 14 → 0 on the owed band |
| R3-2 | a chip claiming **27** over **0 cards** — `counts` filtered independently while the renderer is first-match-wins | one reduction, the renderer's own. It reads 0, which is true |
| R3-3 | the band control existed **twice, 345px apart**, the upper copy reaching 12 of 27 jobs and carrying no `active` | one control, generated from BANDS, sticky (Faire `fa5fe120`) |
| R3-4 | `?side=issued` printed "0 overdue" and "£376k at risk" 150px apart — both figures hard-coded to `held`, and `atRisk` counted 14 closed jobs | they read the side you are on; held £68.7k, issued £0 |
| R3-5 | **1.05:1**, the worst value in the product — ink on brand-deep, the owner's name in all fourteen venture heroes | `onDark` |
| R3-6 | 0 of 27 cards carried a code; nine shared a title, three of them identical | 27 of 27, all unique |
| R3-7 | the tab's primary object was the only thing on the page with no hover state; the target was the 270×20 title on a 424×350 card | the whole card is the link, controls above it |
| R3-8 | one disclosure punched two 194px holes — `[273,273,273]` → `[467,467,467]` | `[250,273,250]` → `[467,273,250]` |
| R3-9 | `If you do nothing · 1002d over` on 14 closed jobs | 14 → 0. A closed job keeps its dates and loses the clock |
| R3-10 | the issued side had **no verbs at all** — 19 jobs, £376k | `IssuerActs`: withdraw, reprice, chase, extend, tick, dispute, repost |
| R3-11 | `Deplete` drew the REMAINDER, so the most urgent bar was the shortest — a 17px crimson stub and a 100% crimson bar both meaning "out of time" | it draws what has been SPENT, with the deadline as a 2px ink rule and time past it as a hatched overrun beyond that rule |
| R3-12 | the venture bar summed to **86.3%** — six states enumerated, eight in the model | derived from the jobs; 3+3+10+22+1+5 = 44 |
| R3-13 | the hero repeated the KeyLine and contradicted it 18px apart — "25 people" beside "44 people" | the hero's figure gains its denominator; the KeyLine drops what it repeated |
| R3-14 | after confirming an act, **every figure on the page unchanged**, including the card's own StateMark | the card moves — and only for the five acts that really change a state; the other eight write a row and say which |
| R3-15 | `Hand on` opened a panel with **0 inputs** | five acts declare what they need and will not confirm without it |
| R3-16 | **no keyboard route of any kind**; the first control belonging to the tab was the 12th tab stop | `j`/`k`/`o`/1–7/`s`/`esc`/`?`, cursor as an outline on the row |
| R3-17 | `Big` never called; 20 imports used once, on their import line | gone |
| R3-18 | band colours were STATE colours — amber Delivered inside a crimson Overdue band beside an amber This-week chip | time is weight, not colour; the two bands that really are states keep their hue |

⛔ **STILL OPEN:** R3-14's outer half — the band counts, the topbar and the rail badges do not move
when an act lands. The Wire's `LensTabs` pattern is what closes it. **`/work` and `/venture/ostium`
contrast: every string clears its floor.**

### `inbox` — ✅ FOUR COMMITS, `c070a59 … a97c4d3`. All 8 BROKEN closed, plus the pair.

| # | what it was | what it is |
|---|---|---|
| N1 | the **first card on the tab** offered to hand over CP-0738 — `Settled · Both ticked, and paid`, £648,120 — and said the offer "is valid". **85% of the tab's headline figure** | `transferable` AND still running AND held by somebody else. It resolves to IN-0108, which reads "Somebody is doing it now" |
| N2 | **not one message in the thread carried a time**, on a tab headed "What needs an answer" | every line carries its clock, and the day is said once where the thread crosses one |
| N3 | the service row **lifted under the cursor** and the thing it lifted toward was a `<span>` with `cursor: auto` | a button that states the scope it would take and writes a row; Disconnect exists and says what survives it |
| N4 | **40 of 61 controls under 44px at 390** — the whole decision surface at 32px on the width where a thumb decides | 40 → 12, product-wide below 560; the padding grows with the height or a 44px pill with a two-letter label is a circle |
| N5 | the unread encoding **doubled and one half inverted** — five rows, four outline colours, the loudest label with no frame | unread is one fact so it is one colour: ink. The dot stays the service |
| N6 | the decision surface was **41 tab stops deep** with no shortcuts | `j`/`k` open as they go, 1 2 3 switch the lens, `?` says all of it |
| N7 | two obligations with **the same counterparty drawn as strangers**, 200px apart, and nothing in the product answered *"what is open between me and this person?"* | **`/pair/<handle>`** — who is waiting on whom as one sentence with numbers, every loop in both directions, and the two ticks drawn separately from `approvals`, which no surface had ever done |
| N8 | Outside the only lens with no count · a confirmation surviving a thread change · Book-a-call on a 27-person room · a ragged button row · a hole in the 4+3 grid · the identity twice on one fold · 16 dead symbols | all of it |

**`/inbox` and `/pair/lucia`: every string clears its floor. The walk carries 63 routes now.**

### ✅ THE CONTRAST DEBT IS CLOSED. **284 → 223 → 137 → 80 → 5 → 1 → 0.**

**Every string in the product clears its floor**, measured by `npm run contrast` across every route.
Not one fix changed the palette: the twelve hues, the three faces, the five radii and the mark are
exactly where they were. What changed is which STEP of a hue a given job asks for, and the four rules
that decide it are written into the files where they were broken.

| the rule | what it was costing |
|---|---|
| **solid fills, deep writes** | `/money`'s five headline figures at 2.05 and 2.5 — on the tab whose entire subject is those five figures · `/society`'s three header figures at 1.92 · `/life`'s Peach at 34px · `/clerk`'s eight contract placeholders · `/premium`'s usage reel |
| **opacity is not a colour** | it multiplies the whole difference against the ground and the tokens are already at the floor — `/premium`'s tier line at 0.8 read 3.75, its chips at 0.7 put IT at 2.94 |
| **a token's contrast is a fact about a PAIR, and a translucent layer changes the pair** | `--color-oink-3` clears 4.80 against the dark room and 3.21 against the room plus 5% of white, which is what the Network's panels and the Analyst's Ask box sit on |
| **white is not a default** | `/societies`' "YOU ARE IN" 2.15 · `/race`'s podium ordinal 2.15 · the Network's lit mode tab and lit depth control — the two controls saying which map you are on |

Two structural fixes and one new token: the Doorway's tiles inherited whatever ink was above them
(4.31 and 4.43 across three routes, on the name and label a doorway exists to make readable); `Chip`'s
count used `--room-ink-3` whatever the chip was filled with, so half the chips in the product failed and
half passed; and the earned tiers gained a `lit` step, because on the leaderboard's dark room a tier
somebody EARNED made their name **less** readable than no tier at all — 2.43:1, on the one surface the
tier exists for.

### ✅ THE SHARED PASS IS CLOSED.

| item | what it was | commit |
|---|---|---|
| **§S3** | the pool had **four spenders and two meters** — `/seo` prices a read at 12 credits out of it and a flow step spends from it, and neither could appear in `/premium`'s account of where the credits went. The price is now asserted across the cycle boundary and THROWS if the two places holding it drift; and the seeded volume is tuned, because the first pass took the member to 468 of 360 and the rail read `low · 0 left` on **53 routes** | `a175f05` |
| **§S8** | onboarding owned `#12b76a` — `STATE_HUE.verified` exactly. Heather `#8a5589`, chosen so `inkOn` clears rather than landing in the mid-tone trap | `22a6a4e` |
| **§S6** | a hard-coded full-viewport floor on every `StateDoor`. It is a prop, and `/money` measured its way out of one: 183px of void, 27% of the room | `22a6a4e` |
| **`grow-y`** | ⛔ the ledger had `.grow-x` on this list and it was **wrong** — `arrive-x` already translates. It was `grow-y` that still scaled a figure from zero under a `backwards` fill, on the Trust chain and `Columns` | `150d12d` |
| **R3-14 outer** | the band counts did not move when an act landed. They do, using the RENDERER'S OWN reduction — re-implementing the tests client-side would have been R3-2 in a new place | `1b48ca1` |

⛔ **Still open, and named:** the topbar's "27 open" and the rail badges are computed in `Shell` on every
route and do not listen. That is the chrome, not a tab, and it belongs with whatever makes the chrome
live.

### NEXT, IN ORDER

1. ⛔ **ROUNDS FOUR AND FIVE ARE CANCELLED. `BRIEF-9V.md` REPLACES THEM AND IT IS THE NEXT FILE.**
   *Ruled 2026-09-17. Two more correctness passes over twenty-two tabs would be a third and fourth
   helping of the work that has eaten every session — and the count says why: **0 of the last 32
   commits added a visual; 4 of 450+ Motion+ examples are resolved into this repo; `AnimateNumber` is
   in 4 files against 132 figures; `Carousel` 0, `Cursor` 0, `view()` 1.*** **Only the coherence pass
   survives, as `BRIEF-9V.md` §F.**

   ⚑ **ROUND THREE IS CLOSED, AND THIS IS WHAT IT EARNED:** its three unfinished majorities are done
   and all twelve unbuilt tabs are built, so the visual round starts on a product where `walk` is
   clean across 63 routes and every string clears its contrast floor. **That is exactly the ground a
   visual round needs, and it is why this one comes now rather than came first.**

   ⛔ **BEFORE OPENING IT, PAY THE TWO DEBTS ROUND THREE LEFT.** *Both are small, and they are the only
   things round three did not record:*
   - **`wire`, `work` and `inbox` have no row in the table at the top of this file** — despite 20
     commits between them. **That table reads 9 of 12 while this section reads all twelve, and the
     table is what a recovering session looks at.** ⚑ `BRIEF-9.md` §323: the row is written in the
     same commit as the implementation. **Write the three rows.**
   - **`INVENTED.md` has not moved since 11:20 on 17 September** and holds 11 entries, while **twelve
     tabs have been built since.** ⛔ `CLAUDE.md` §⑤ rule 4 is two decisions per surface. *Those
     inventions were made; only the record of them is missing — and an unrecorded decision is the one
     thing a compaction takes permanently.*
   ⚑ **BOTH DEBTS ARE PAID, 2026-09-18.** The three rows are in the table above and `INVENTED.md`
   carries the twelve tabs' decisions.

2. ~~The contrast debt~~ ✅ **CLOSED. 284 → 223 → 137 → 80 → 5 → 1 → 0.** Every string in the product
   clears its floor, measured by `npm run contrast` across every route. Four rules, not patches —
   *solid fills, deep writes* · *opacity is not a colour* · *a token's contrast is a fact about a PAIR,
   and a translucent layer changes the pair* · *white is not a default*. **The palette did not move.**
3. ~~The shared pass~~ ✅ **CLOSED.** §S3 the meters (`a175f05`) · §S8 the onboarding hue and §S6 the
   `StateDoor` floor (`22a6a4e`) · and a **correction**: `.grow-x` was never the fault — `arrive-x`
   already translates rather than scales. It was **`grow-y`**, which still scaled a figure from zero
   under a `backwards` fill on the Trust chain and `Columns` (`3f7451c`).
4. ⛔ **FOUR THINGS FOUND AND NOT FIXED, IN `FOUND-NOT-FIXED.md`** — the Market's one chrome, the
   Workroom's missing `/call/[id]`, My Record's countersignature index and proof page, and Home's
   above-the-fold floor. They are lens 1 on tabs already built and **`BRIEF-9V.md` §2 shuts lens 1**.
   Each carries its evidence, its size and **the one condition under which it may be picked up**, and
   entry 1 carries a correction the next session would otherwise spend an hour re-deriving: **Next does
   not pass `searchParams` to a layout**, so the Market's constant chrome must be a shared COMPONENT
   both pages render, not the `market/layout.tsx` the research proposed.

### MOTION+ RESOLVED THIS SESSION

`notes/motion/` now holds four files of real source: `line-graph.tsx`, `number-trend.tsx`,
**`use-time.tsx`** (cited 31×) and **`motion-path.tsx`**. Both new ones are IN the product —
`use-time` drives the Day Rule's single clock, `motion-path` replaced the frozen SMIL token. The queue
in `notes/motion/README.md` is still ranked by citation; `react-svg-animation` (75×) and
`exit-animation` (70×) head it.

---

## WHAT CHANGED, PER TAB

*Filled as each tab lands. One entry per tab per round: what was found, what was taken and from where,
and what was invented.*

### The Clerk · round 2 — `ClerkDoc.tsx`
**Found:** the tracked-change Accept/Reject pair and the intake disqualifier were handler-less `Btn`s.
The guard threw, a throw in a server component takes the route down, and two of the Clerk's four tabs
were unreachable behind the Next error overlay. **Taken:** nothing new — `ActBtn`'s existing
`decides`/`asks` contract. **Invented:** the consequence copy on Accept (the version increments and
every signature already on the document is voided).

### The Wire · round 2 — `wire/page.tsx`, `Composer.tsx`, `WireFlank.tsx`, `InboxView.tsx`
**Found:** the right column had no `position` at all — a 1,124px static item beside a 9,982px feed, so
8,038 of 9,395 scrollable pixels were a 620px column beside blank paper, and under 1100px it was
`display: none` rather than moved. The composer's submit had no `onClick`, no `href` and no
`type="submit"`: six acts, an audience selector, a fold splitter and a deferred channel all feeding a
control that had never posted. The Inbox's message box had no `value`, no `onChange` and no
`onKeyDown`, and Send was an `asks` act, so clicking it opened a *second* box asking you to retype what
you had already written. **Taken:** Spotify's chrome/content split (refero `654d0238`) — the persistent
column is chrome and chrome does not scroll away with the content. **Invented:** the per-act
consequence lines ("an ask moves open-per-filled in the Consensus"; "an offer lands as one terminal
decision"), because six acts that all confirm with the word *posted* are one act wearing six labels.

### Money · round 2 — `money.ts`, `money/page.tsx`, `money/[view]/page.tsx`, `palette.ts`, `types.ts`, `brick.tsx`, `MoneyMap.tsx`
**Found:** the Outstanding figure counted every job while the eight rows under it excluded settled
ones, so the itemisation accounted for a fifth of the figure it itemised; "Settled" (a net) and
"Released" (a gross) both claimed "money that actually moved" on one screen; `CASCADE` declared
0.94 + 0.025 and a renormaliser divided by the sum, so the page printed 97.4% and 2.6% under a caption
reading "Fixed shares, not a computation" — and the missing 3.5% was a verifier share removed three
rounds ago that nobody folded back into `doer`; every vesting bar drew `1 − vested` because `Deplete`
draws what remains, and every milestone part drew FULL; `dispute.state` was interpolated into prose, so
both open disputes read "evidence since 30 May 26"; the assets headline said eight beside a figure of
six; the "Paid in what" bar folded `|settled|` — money that went out — into a bar about money coming
in, dropped `owing`, and stated no total; `held` was painted Steel in one place and Persimmon 400px
away, and Steel is the colour that means nobody holds it; Confirm green and six domain hues were spent
on asset kinds; four identical pool cards had three anchors and one navigation, to the wrong view;
1,290px of empty paper in a `1.2fr / 1fr` split. **Taken:** nothing new — this was arithmetic and the
product's own existing rules. **Invented:** `ASSET_TONE`, one ink ramp ordered by liquidity, so the
eight kinds are separated by something true about them instead of by borrowed hues; and the rule that
a panel itemising a figure prints its own sum out loud, so the two can never silently diverge again.

### The Network · round 2 — `NetworkMap.tsx`, `network/page.tsx`, `lib/network.ts`, `globals.css`
**Found:** the map ran at six frames a second while the cursor was inside it — the only way it is ever
touched. Measured on a 24-node pointer sweep: 82.6ms average and 157ms p95 at 4x CPU throttle, 179ms at
6x, 24 long tasks. Idle was a clean 60fps at every throttle, so round eight's 180-line cap had fixed the
half that was not broken. The cause was one React state write per pointer move, reconciling 180
`motion.line`, 60 `motion.g` and 14 `Pulse`. Also: `?d=3` rendered a byte-for-byte identical map to
`?d=2` — Rule 13 live on the page, and `walk` rule 13 cannot see it because these are `<Link>`s, not
buttons; 803 / 743 / 180 printed 1,000px apart under one noun; a refusal whose remedy was false; growth
wiping the served map on mount; nodes arriving mid-replay flying in from the canvas corner; five dead
people-pills per blocking brick, indistinguishable from eleven live ones; Confirm green used to mean
"one hop away"; a way-card landing on a section about something else; sixty nodes with no `tabindex`,
no `role` and no label. **Taken:** nothing new — the map's own references stand. **Invented:** hover
leaves React entirely. Adjacency is precomputed once, the pointer handler writes `.lit` onto one node,
its neighbours and its own edges through the DOM, and CSS does the emphasis with each line carrying its
own `--lit` colour as a custom property set at render. Re-measured with the map ON SCREEN (the first
attempt swept coordinates below the fold and proved nothing): 16.6ms average, 24.1ms p95 at 4x.

### Pantara Analyst · round 2 — `lib/ask.ts` (new), `AnalystChat.tsx`, `AskBox.tsx`, `lib/working.ts`
**Found:** asking the Analyst a question hung forever. The "Reading the record" indicator was gated on
`sent.length > 0` — true from the first send, never false again — with no answer path, no timeout and no
refusal; and because the hero box seeds `sent` from `?q=`, `/analyst?q=…` served a permanent loading
state as its RESTING state. "Post the block" was `setAuthorised(authorised)`, a button that set the
state to itself, two commits after one titled "Rule 13 · a control that does nothing cannot be shipped".
Seven `href="#"` anchors styled exactly like the live brick links beside them. The trail printed "Every
chip is a row. Open one and you land on the thing itself" above twenty chips of which four had an href.
The sticky composer's gradient was opaque only from 22% down, so its suggestion chips were painted on
top of the draft rows behind them. The hero ask cost 1,466ms: a 640ms `setTimeout` in front of a
`window.location.href` full-document reload. **Taken:** nothing — the answers come from `consensus.ts`
and `BRICKS`, the same functions the Market and the Consensus read. **Invented:** `lib/ask.ts`, a
synchronous pure read of the record that answers four shapes — what a type or field costs, who has
actually delivered, which fields hold no confirmed work of yours, how long a field takes — and REFUSES
BY NAME on anything else, listing what it can answer instead of producing a plausible paragraph. Being
synchronous is the point: the server computes the `?q=` answer into the HTML, so it is complete at rest,
and there is no spinner because there is nothing to wait for. Pretending to think about a local median
is the theatre this product exists not to perform.

### The Race · round 2 — `lib/race.ts`, `race/page.tsx`
**Found:** `board()` and `bands()` each carried their own copy of "what is this board ordered by", and the
copies differed. `bands` fell through to `e.flow` for the CHAIN board, so the chain field was cut at money
gaps in an order defined by projects and printed "808835 — 2967325" — seven unformatted digits, backwards
— above rows reading 2, 1, 0. It ignored `weighted` too, so on `?w=1` every header printed a number
matching no row beneath it. It was called with all 59 entries while the field rendered 30, so the last
header described rows nobody could see. The podium read `e.height` unconditionally while the field 40px
below read the weighted figure: 144/85/72 up there, 88/62/56 down here, same three people. The doorway
printed 87.5 beside a field row of 88. `?w=1` was written into all four board links while `race.ts` reads
it only in the height branch, so it was a URL claiming a state that did nothing on three boards. And the
Earned-faces panel counted cumulatively while `earnedFace()` gives each member exactly one face.
**Taken:** nothing new. **Invented:** `keyOf(id, weighted)` and `figOf(id)` — one ranking key and one
reading per board, shared by everything that ranks, cuts or labels; the discount scoped to Height, where
it means something; and the faces panel reading "N wear it · M past it", which is two different true
counts instead of one wrong one.

### The Societies · round 2 — `lib/social.ts`, `society/[id]/page.tsx`, `societies/page.tsx`
**Found:** `keyInfoSociety` took no viewer and counted unconditionally, so `/society/marlstone-reg`
printed the chips "Roster hidden · Content: admins", then a hero figure reading "— roster withheld",
then sixty pixels below it "7 members · 23 jobs scoped · 20 confirmed · £974k settled inside", then three
hundred pixels below that "Roster withheld — from outside there is no count at all". The read did not
return nothing; it returned everything, and the interface claimed it had returned nothing. In the hero,
line one gated members correctly and the two lines under it undid the gate. The index card consulted
`hideMembers` and never `contentWall`, contradicting its own copy on the same page. And the door
asserted a clause it never evaluated: a bar has five, two were tested, and the other three were RENDERED
as requirements and never compared to anything — `first-cheque` admitted literally anybody.
**Taken:** nothing. **Invented:** the walls are applied where the counting happens, so no caller can
forget them, and a withheld figure is ABSENT from the line rather than shown as a dash or a zero; and
every clause carries its own verdict mark beside its own evidence ("you have confirmed work here",
"yours is 1m-10m"), with the refusal naming the first clause that failed and nothing else.

### Onboarding · round 2 — `Onboard.tsx`, `onboarding/page.tsx`
**Found:** "Leave now and you come back to this step" was false — six answers in `useState` with no
persistence of any kind, `localStorage`, `sessionStorage` and `cookie` all measured empty, and the file's
own header comment repeating the claim. The tab told a new member they clear a room they do not:
`clearsFor` read two of the five legs of a bar and ignored capital, fields and entity kind, so somebody
who had just answered "None declared" was shown a lime panel headed "Rooms whose door you already clear →
First Cheque". "1 rooms", rendered at both widths, twice more. And the step gate was decorative —
`setStep(i)` unconditional, so one click from an empty form drew a finished account at step 6.
**Taken:** the persistence shape `Frame.tsx` already uses. **Invented:** the clears are computed on the
client from the live answers, because three of the five clauses ARE the answers and cannot exist on the
server; the doorway figure became one that is true before anything is typed; and the promise now says
what it can keep — "this browser brings you back to this step", which is a promise about a device rather
than about an account.

### The Consensus · round 2 — `lib/consensus.ts`, `Spread.tsx`, `consensus/page.tsx`, `consensus/[view]/page.tsx`
**Found:** `/consensus/limits` printed "Why is Growth and Compliance empty? … they are not open yet" while
`/consensus/prices`, one route away, priced both — Growth £13.0k median of 82, Compliance £51.7k median of
19 — and the Spread drew 101 circles for two fields the tab calls empty. Behind it: `thin` was **0** across
the whole tab, so not one of the four "no figure is printed" branches had ever rendered. The single
constraint that makes this surface worth anything was asserted in prose and demonstrated nowhere, and the
Doorway printed `0 · fields too thin to price` beside a paragraph promising that a field under three
settlements is left blank. **Taken:** nothing. **Invented:** the distribution is gated on whether a
category is OPEN, at the module, so no surface can forget it; and `closed` travels beside `thin` as a
separate fact, because "not open yet — no distribution" and "under three settlements" are two different
refusals and a surface that says the wrong one is still lying. Measured after: 2 fields with no figure,
10 of 12 with a distribution, both branches rendering, Growth no longer priced.

### The Network · round 2, second pass — `NetworkMap.tsx`, `globals.css`
**Found:** three faults that turned out to be one missing object. The inspector was ~280px of empty
painted ground below "Read their record" at 1440, on every mode. At 390 the graph is a 362×224 SVG
holding sixty nodes, and every one of the sixty hit-boxes measured under 44px with fifty-nine under
24px — the radius floor of 9 viewBox units is 3.3 CSS pixels at that scale, and no CSS fixes that
because the geometry is bound by the width. And the mode switcher sat at the top of `.netmap` with no
`scroll-margin-top`, so it was completely covered by the sticky topbar whenever the map was scrolled
to, and clipped besides: scrollWidth 373 in a 330px box, with "Growth" off the end.
**Taken:** nothing. **Invented:** THE ROLL — every person the map draws, as rows, ordered the way the
map is ordered. It fills the dead ground at 1440 and it is the touch surface at 390, 44px a row.
Hovering a row pulls its node through the same class-writing path the pointer uses, so the list and the
canvas are one instrument rather than two views, and nothing is removed — the discs still take a
pointer, a focus ring and Enter. Measured after: 18px of gap below the roll instead of 280, 60 rows at
390 with **zero under 44px**, the mode row unclipped at 330/330 and sitting 30px clear of the topbar.

### Premium · round 2 — `Tiers.tsx`, `Switch.tsx`, `Frames.tsx`, `premium/page.tsx`, `escalation.ts`, `credits.ts`, `lib/frames.ts`
**Found:** the bar under every limit row scaled by the tier's index, so `1` and `360` drew identically;
the current plan was hardcoded to `TIERS[0]`; five literal `CAPS.standard.*` reads measured every
member against Standard; credits were sold at 2,000 and 12,000 by a function that returned 360 with no
tier in its signature; the purchase button was 2.60:1 and its hover lowered it; the dialog ignored
Escape and never moved focus; prices sat 3,394px down at 390. **Taken:** refero `46156b44` Uniswap Cup
for composition (score blocks, one accent, no shadow on data) and refero screen `77b0f9bd` Mapbox
pricing for the mechanism (thresholds on the axis, your own position on the same axis); Motion UI
`pricing-border-beam`, read in full through the Motion+ MCP, ported off Tailwind. **Invented:** the
ladder's central claim — *the notches move when you pay, the tick does not* — and the rule that
"recommended" is computed as the cheapest tier clearing every cap you are against, with no beam at all
when you are against none.

---

## ⛔ PER-TAB CONTRAST DEBT — MEASURED IN ROUND ONE, OWNED BY ROUNDS TWO TO FIVE

**`walk` rule 17 run over the whole product reports 3,356 elements under 3:1.** Every one is real and
almost every one is the same decision taken per tab: a field's `solid` written as text on that field's
`room`. `solid` is for fills and marks; `deep` is for text on that ground — the rule is in `SYSTEM-9.md`
§② now.

⛔ **The rule gates the shared chrome today and widens to the whole product when round five closes.** A
gate that fails three thousand times is a gate nobody reads. **Every tab agent must run the contrast
check over its own tab and clear it in its round** — the worst measured are below.

| tab | worst measured | examples |
|---|---|---|
| `life` | **2.09:1** | "Offering" 11px · "Open to collaborating" 12px · "BOTH WAYS" 11px |
| `seo` | **1.99:1** | "Asia" · "South America" · "North America" 11px region labels |
| `workroom` | **2.30:1** | "Meera agreed too" 12px — confirm green on confirm room |
| `clerk` | reported | run the check |
| every other tab | run the check | `npm run walk -- --rule 17` after widening the scope |

---

## QUEUED FOR THE CO-ORDINATING PASS

*Shared changes requested by tab agents, merged from `notes/<tab>.md` between rounds. Nothing here is
applied by a tab.*

| from | change | round | applied |
|---|---|---|---|
| round one | `/wire` renders interactive elements at `8px`; five tabs render one at `99px`. Neither is a platform radius token. | 1 | · |
| round one | `progression.ts` does not know the Workshop exists, so nothing unlocks it. §Lens 6 re-opens the unlock logic; this is the first evidence it needs re-deciding. | 1 | · |
| round one | the radius grammar was unheld on 60 of 61 routes. **Applied**, and `walk` rule 16 holds it now. | 1 | ✅ |
| round one | the rail and topbar were unreadable on every screen: numbers 1.99:1, "You are in" 1.99:1, credits 3.68:1, the unread badge 3.31:1. **Fixed**, and `walk` rule 17 holds the chrome. | 1 | ✅ |
| round one | a state's `solid` was being written on that state's `room` — confirm green on confirm room measured 2.30:1. Six `--color-*-deep` tokens added and the pattern fixed in 13 files. | 1 | ✅ |
