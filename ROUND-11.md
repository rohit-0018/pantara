# ROUND ELEVEN — THE LEDGER

*One row per line of `BRIEF-11.md`, **ticked in the same commit as its work**.*

---

## ⛔ §① THE TYPE SCALE — CLOSED

| | | |
|---|---|---|
| **T1** | ✅ | **Nine rungs, derived from the measurement.** `micro 10 · meta 11.5 · body 13 · lead 15 · title 17.5 · head 20 · room 24 · display 32 · hero 44`, in `src/lib/type.ts` and as `--t-*` in `globals.css`. **Min gap 1.5px** against `§FOUR-S`'s 1.0px. The bottom four carry **95%** of every declaration; `meta`+`body` carry **79%**. |
| **T2** | ✅ | **No snap makes a contrast floor harder — proven before a string moved.** All 32 observed sizes walked at both weight classes against WCAG's `>=24px / >=18.66px @700` boundaries. The check is check ② of the gate and is silent. Re-verified after: **every string on all 24 routes clears its floor.** |
| **T3** | ✅ | **The sweep, whole. 1,245 values moved** — 1,016 in `src/**`, 94 in `globals.css`, 93 clamp bounds, 42 in the seven later passes. |
| **T4** | ✅ | **`scripts/type.mjs` is the first thing `npm run walk` runs.** Three checks: the scale is a ladder · no snap raises a floor · every rendered size is on the scale. |
| **T5** | ✅ | **RUN, AND THE ANSWER IS NO.** See below. |

### ⛔ T5 · THE ORACLE'S VERDICT: IT MOVED AND IT DID NOT CLEAR

| | before | after |
|---|---|---|
| rendered rungs, per place | **8–10** | **5–7**, median 6 |
| places losing on `type rungs` | **22 of 22** | **22 of 22** |
| the axis, distance closed | 72% | **76%** |

**The scale is no longer the fault.** Nine rungs exist, no two inside 1.5px, and
a gate holds them. A typical page renders five to seven of them **because a
typical page has five to seven levels of hierarchy** — a micro label, a caption,
body rows, a card title, a section heading, a room heading, a figure.

> ⛔ **THE REFERENCE MEDIAN OF 3 IS NOT A STATEMENT ABOUT A SCALE. IT IS A
> STATEMENT ABOUT COMPOSITION.** A product that renders three sizes on a screen
> has three things to say on it. Closing the last of this axis means removing
> LEVELS, not values — which is `§②`'s recomposition work and `FB3`/`FB6`, not
> `§①`'s. **`§①` did everything a type scale can do.**

⚑ **AND THE TWO TYPE AXES PULL AGAINST EACH OTHER, WHICH IS WORTH KNOWING BEFORE
THE NEXT PASS.** `largest over smallest` wants a wide range (ours 2.4–2.7,
median 4) and `type rungs` wants few values. Compressing the top — 52 and 48 to
44 — and raising the bottom — 8.5 and 9.5 to 10 — narrowed the ratio to buy the
rungs. The oracle has rungs at 76% closed and the ratio at 94%, so the trade was
the right way round, but it is a trade and not a free win.

### ⛔ SEVEN TIMES THE GATE READ A SMALLER THING THAN IT CLAIMED

*The scale was clean at source and the render stayed wide, seven times over.
Each is the same shape — the false green this build keeps finding — and each was
found by driving the page, never by reading the file.*

| what the gate could not see | what it cost |
|---|---|
| `size` PROPS on the figure components | 117 rendered sizes; two hero figures at 44 and 52 |
| `globals.css` — inside `src/`, filtered out by `.tsx?` | 135 more across 15 values |
| `\b` after a number | matched inside `11.5px`, **22 false failures** |
| a ternary — `size={f.absent ? 14 : 19}` | the Record's key line, **360 digits at 19px** |
| a component's DEFAULT — `size = 11` | `Tally` drew **1,213 digits at 11px on the Wire alone** |
| a quote anywhere in the value | `fontSize: size === "sm" ? 11 : 12` — every button in the product |
| a DERIVED size — `size * 0.66` | every money figure rendered two off-ladder values, the £ and the k |

⛔ **AND THE ONE THE ROUND EXISTS FOR: A TYPE LADDER WAS ALREADY THERE.** Ten
tokens at `globals.css:192` — `micro 11 · label 12 · sm 13 · body 14.5 · lede 17
· h3 20 · h2 27 · h1 38 · display 64 · mega 104` — declared in an early round
and **used twice in the whole product**, on `body` and `.label`. Fourteen
hundred declarations went past it. It also re-declared three names the new scale
uses, at different values, so the two live call sites were reading one scale's
name and another's number.

> **A scale nobody uses is not a scale.** It is the fifth mechanism this
> commission has found declared and unwired — after `.thinking`'s dead CSS,
> `--motion-ui-gain`'s unread multiplier, and the Approve kick Motion refused
> outright. **The gate is the difference this time.**

⚑ And one defect of mine found by driving: Onboarding's destination map pointed
at **`/home`, a 404** — the index is `/`. On the tab headed "six answers, and
none of them are decoration".


---

## ⛔ §② THE SIX DEFECTS

| | | |
|---|---|---|
| **B1** | ✅ | **The lag — and the stated cause was not it.** See below. |
| **B3** | ✅ | **One destination per name.** `Switcher` sent five locked rows to `/premium` while the mobile menu and the profile used the slug. The place's gate is what answers the reader — 9V built those gates — so the name goes to the place. Verified: `/premium /clerk /life /seo /flows`. |
| **B4** | ✅ | **The paid Clerk was free if you found it.** The Workroom toggle had **no tier check**, and `ME` is `standard`. `paid={isOperator()}` on both call sites; refused, not hidden. Measured: **0 switches, 1 door, → /clerk**. |
| **B5** | ✅ | **A false green.** "Above the fold: 6 posts" against **zero posts above the fold at either width** — first article top at **978px / 1,145px**. The check counts a LIST and now says so; the distance is `FB3`. |
| **B6** | ✅ | **A contract signable while blocked.** `find` where `.filter` was needed. Latent on this seed — one blocking check, passing — and **proven on a two-check case: old TRUE, new FALSE**. The button names the check. |
| **B7** | ✅ | **The small ones.** 18 identical browser tabs → one title and description per place, **derived from `surfaces.ts`** so `FB6`'s three disagreeing copies do not become four · the sparkline's readout had **one way out** and stuck on desktop release → leave, up, cancel and blur · the Analyst said one sentence twice → the first turn explains the cost, the rest state it. ⛔ **The block pill is handed to `FB1` with its reason measured:** defaulting `linked` to true failed at once because **all three call sites sit inside a card-wide `<Link>`** — an anchor in an anchor, hydration error on five routes. The pill cannot be a door until the card stops being one. |
| **B2** | ✅ | **The filter destroyed the chart.** `?d=PR` collapsed ten segments to **one solid rectangle**; the chart now keeps the whole market as its denominator while every figure stays counted inside the field. ⛔ **Walk rule 11 overruled the second half**: giving the bar to every lens made four routes share one design, and bisecting found **two lenses can carry it, three cannot** — and `for-you` stayed grouped after its bar was removed. **The lens routes were already alike enough that any two more gaining one object merges them.** Recorded as composition work. |

### ⛔ B1 · DRIVEN TO FAIL FIRST, WHICH IS WHY THE BRIEF IS CORRECTED

**The half that is true.** `/market` does **66.7 DOM mutations a second at
rest**, 600 of 667 in ten seconds being `style` rewrites on the ticker's one
`<ul>`, plus 45 never-ending CSS animations. The control holds: `/market/open`,
the same shell, does **zero**.

**The half that is not.** Fencing those writes with `contain: layout paint
style` moved the filter click from **286ms → 293ms** longest task and **413ms →
405ms** blocked. By the line's own test, *a number that does not move means the
ticker was a guess.*

**What the click actually touches.** `/market` serves **9,434 elements**, of
which `.bw` — sixty-one brick cells — is **7,421, or 79%**, containing **73
`AnimateNumber` instances**, each a ladder of spans per digit. ⛔ **Round 9V's
F1 sweep built that**, and on a card wall not one of those figures can change
without a navigation.

> *"A spring that can never spring is a mechanism spent on nothing."* —
> `STILL.md`, round 9V, written by me about the Work bands' counts in the same
> round I spent it sixty-one times on the Market's cards.

**The fix, and it needs no prop:** a figure that has never changed since it
mounted renders as text; the frame its value first differs it becomes
`AnimateNumber` and springs from what it was showing.

| | before | after |
|---|---|---|
| `/market` elements | 9,434 | **3,940** · −58% |
| longest task @4× CPU | 286ms | **100ms** · −65% |
| main thread blocked | 413ms | **50ms** · −88% |
| writes/s at rest, scrolled past the tape | 68.4 | **8.4** · −88% |

⚑ Verified still springing where it earns its keep: `/record` shows **0 ladder
spans at rest and 4 the instant the Ledger is scrubbed**.


---

## ⛔ §④ HIS FEEDBACK OF 18 SEPTEMBER

| | | |
|---|---|---|
| **FB6** | ✅ | **The home carries a human description of every tab.** It said `N short` — unfinished SPEC objectives — about each place and nothing about what any was for. **20 places, 20 lines, zero new sentences**: `surfaces.ts`'s `plain`, the same string the browser tab, the door and the switcher carry. `/make` now reads *"Make the work: one job, or a whole project in order."* ⛔ The build report measured **37%** of the index, not 24 — folded into a native `<details>` whose summary states the counts: **37% → 1% at rest, page 5,291 → 4,079px.** |
| **FB3** | ✅ | **Every tab says what it is for.** Driven: **six of eighteen** led with something else — a refusal, a card detail, a message body, a bio, a credit meter, or nothing. All six now lead with their purpose. ⛔ **No new copy**: `surfaces.ts`'s `plain` was rendering nowhere, and it is now the door, the browser tab and the switcher — **one sentence, three places, one source** — which is `FB6`'s "pick one" done rather than a fourth set written. |
| **FB2** | ✅ | **The charts are interactive.** The index's 12-bar field chart had no href, label or tab stop while **the same twelve codes are links on the Market** — every bar is now a labelled door with the readout on focus. The sparkline's scrub **existed and was undiscoverable** — `aria-hidden`, `cursor: auto`, zero focusables — and now has a cursor, a tab stop, arrow keys, Home/End/Escape and a live reading. |
| **FB1** | ✅ | **A brick inside a block is visibly different, at card level.** The card became a **stretched link** first — it was one anchor wrapping everything, which is why the marker could never be a door. Then: a 34px labelled row, **one constant treatment** (no field hue — colour on a card already means field), the word *block* said where it used to appear once on the whole page, and a route to `/block/BL-xxxx`. **Tether measured: 0 adjacent same-block pairs → 6, 22 cards in 16 runs**, by making the chosen sort stable around its own result rather than overriding it. ⚑ Three attempts at the device, each ended by the screen or the gate — the last by **rule 4 clipping the take control by 27px on five routes.** |


---

## ⛔ §③ WHAT WAS WRITTEN DOWN INSTEAD OF FIXED

| | | |
|---|---|---|
| **N3** | ✅ | **The countersignature index.** *"One client twenty times reads identically to twenty clients once."* One bar per accepter: **30 acceptances across 24 people, the largest 3 — 10%.** ⛔ Not a score — the copy has a matching sentence for a concentrated record and it is not a lesser one. |
| **N4** | ✅ | **249px of dead space on the index**, where the entry recorded 140 — the market room held 350px of content in a 647px box. **Zero regions over 80px remain.** ⚑ The recomposition is deliberately not done, as the entry itself asked: 9V gave the index THE CLOSE and FB6 cut it 5,291 → 4,079px; the first screen now carries **19 figures at 1440, 7 at 390**, all from the record. |
| **N5** | ✅ | **One money formatter — and there were four, not three.** Counting before fixing found a fourth in `lib/wire.ts`. Driven, worse than recorded: **`gbpShort` rounded £12,500 UP to £13k** — a figure the record does not hold — and lost £300 on £6,300. All four are `money()`. ⚑ `social.ts`'s near-identical function is deliberately left: it formats a COUNT, abbreviating only past ten thousand, because *"1.2k followers"* reads as evasive where *"1,200"* is a fact. |
| **N2** | ✅ | **A call has a page.** `/call/[id]` — the two clocks, the subject as a real link, the precondition that permitted it, the tier-gated Clerk door, and what the call wrote. ⛔ **Private first**: a non-party gets a refusal that names nothing. ⛔ The product's own guard caught a dead `Join` button on the first render — it opens `CallRoom` now. Both recorded destinations wired: the Workroom's diary row, and `Book a call`'s confirmation — **and only when a call exists**. |
| **N1** | ✅ | **The filters survive the door.** Six parameters in, one out: the lens read only `?d=`. Now `lib/marketfilter.ts` reads, applies, sorts and re-serialises for both pages — **58 rows → 14 by field → 9 by field and shape** on a lens, and `/market?d=PR&s=held` → Closing soon keeps both. ⛔ **A module, not a layout** — the recorded correction honoured: Next does not pass `searchParams` to a layout. ⚑ Carrying the filters exposed a false claim at once: an empty filtered lens said *"Nothing is closing soon right now"* while eleven things were. |


---

## ⛔ §⑦ G1 · A GATE FOR EACH OF THE FOUR SHAPES — `scripts/dead.mjs`, armed in `walk`

| | found on the first run | driven to fail |
|---|---|---|
| ① a CSS class nothing renders | **15 classes, 18 rules deleted** — including `wc-dot`, mine from 9V | `.zzz-dead-proof` → fired |
| ② a custom property nothing reads | **14** — five motion tokens, a whole duration ladder, and **`--motion-ui-minimal`, `gain`'s fault a second time** | `--zzz-unread-proof` → fired |
| ③ an inline property defeating a media query | silent — fixed earlier in this brief | re-emitting `--motion-ui-pace` → fired, named it |
| ④ a 3-keyframe animation on a spring | silent — fixed in 9V's last commit | Approve's kick back on `T.ui` → fired, named the line |

⚑ **The type scale became real in CSS rather than being deleted:** `--t-*` read
as unread because the stylesheet held bare pixels. **136 declarations now name
their rung.**

⛔ **Two exemptions, argued:** `--color-*` and `--t-*` are complete
vocabularies, not mechanisms. `--color-d-cm` is named by no surface today and
deleting it would leave **eleven hues for twelve fields**.

⚑ **③ reported a false positive first** — `@media …{ … \n}` swallowed the rules
after the block. *A gate that reports a fault that is not there is the same
failure as one that misses a fault that is.* Brace-counted now. And **② did not
fire on the first attempt** because I injected it on one line where the check
reads line starts — re-driven properly. **A gate you could not make fail is a
gate you have not tested.**


---

# ⛔ WHERE THE FILE STANDS

**22 of 24 lines ticked.** The two that are not are `⑤`'s two, and they are
**RAISED, not refused** — see below. Everything else in `BRIEF-11.md` is done
and committed, each line named for its step.

## ⛔ THE TWO THAT ARE BLOCKED ON HIM — UNTOUCHED, IN EITHER DIRECTION

### FB5 · THE HOUSE VOICE — blocked on `D1`

**What is measured and is not in doubt:** 164 jargon lines across 24 of 27
pages, and it is **one voice, not stray slop** — 17 different "members" on the
Wire write in an identical cadence, two post the **same sentence four days
apart next to each other**, and three pages ship a word-for-word identical
sentence. The existing rule reports clean because it checks a WORD LIST
("seamless", "leverage") and holds **zero patterns for negation**, while his
named tell — `x because never y` — is a CONSTRUCTION, and a construction is
gateable.

**Why nothing was written:** he cited *"the title I gave you for the premium
tab"* and *"for the home page"* as the model, and **neither is anywhere in this
repo**. Deriving the voice from a guess means every string in the product
inherits the guess — and this round has just put one sentence per place into
four surfaces at once from `surfaces.ts`, so a wrong specimen would now
propagate further and faster than it would have a week ago.

**What is ready the moment the specimen arrives:** write it into `VOICE.md`,
add the construction to `scripts/jargon.mjs` as a pattern rather than a word
list, drive it to fail once per `§FOUR-V`, then sweep. The gate is the part
that can be built without him; the specimen is the part that cannot.

### FB9 + FB10 · THE BOARD MOVES TO THE CONSENSUS, GATED ON OPERATOR — blocked on `D3`

**Driven, and it corrects his premise harmlessly:** the Board is on the WIRE,
not the Market. So it is a MOVE, not a delete — and it is already fully
interactive, so that behaviour travels with it. It is **77% of the Wire's first
screen on desktop, 72% on phone**, with no way to collapse it, and the Wire is
**already 92% social by length** — so his complaint is about the ENTRANCE, not
the body, and any fix measured on whole-page composition passes while the fault
stands.

**Why it is blocked:** `/premium` forbids both halves in print — *"A tier buys
capacity and places, never position on anybody's screen"* and *"No match,
search result or board moves"* — and Consensus is currently advertised FREE on
a cold account. **He is overruling himself and has been told so.** Not resolved
in either direction.

⚑ **One thing this round did that touches the Wire's entrance without touching
the decision:** `B5` corrected the Wire's false certificate and, from the same
sentence, said that the feed begins below the board — so the measurement he is
deciding about is now stated on the page itself rather than only in a brief.
