# flows — round 3

**Tab:** Pantara Flows · `/flows` (House only) · read through `/flows?preview=1`
**Owned files:** `src/app/flows/page.tsx` (124 lines) · `src/components/FlowCanvas.tsx` (275 lines)
**Read at 1440×900 and 390×844 against the dev server on :3300, 2026-09-17, in a private headless
chromium driven from a node script — not the shared Playwright MCP browser.**
Seed: `NOW` 2026-09-12, `ME` = `ines`, pool 189 left of 360.

⚑ **ONE SOURCING GAP, STATED ONCE AS `BRIEF-9.md` §④.1b REQUIRES.** I have
`mcp__motion-plus__search-motion-source` and it returns `resource_link` items pointing at `motion://…`
URIs. **This session has no `resources/read` tool, so I cannot resolve those URIs into source.** Every
Motion+ URI below is named exactly as the codex returned it, with its MotionScore where given. **The
co-ordinating pass must resolve them and paste the real source.** I have invented no timing, no easing
and no curve: every duration I name is resolved BY NAME from `motion.theme.ts`. refero was fully
reachable and every screen and style below was opened, not judged from its title.

---

# ⛔ ZERO · THE FINDING THAT CHANGES WHAT ROUND THREE IS ON THIS TAB

**`notes/ROUND-3-AGENT.md` §① says "ROUND TWO'S FAULTS ARE FIXED — EVERY ONE OF THEM, IN THE COMMITS ON
`main`." On this tab that is not true, and I can show it two ways.**

```
git log --oneline -15 -- src/components/FlowCanvas.tsx src/app/flows/page.tsx src/lib/house.ts
5af00dc  Round 2 shared · the House gate promised a read it did not offer
c655888  Shared chrome · walk rule 17, and the state ink that was missing from the palette
ba0387d  M9/M10 · a MotionScore audit …          ← round one
```

**`5af00dc` touched `flows/page.tsx` on one line — the `preview=` prop on `HouseGate`.
`FlowCanvas.tsx` has not been edited since round one. `house.ts` has not been edited since round one.**
There is no `Round 2 · Flows` commit; the grid shows flows and seo were the two tabs queued on the
concurrency ceiling (`64c8947`), their notes landed after the implementation sweep had moved on, and
the tab was never implemented.

**And the rendered page agrees with the git log.** Every number in round two's note reproduces to the
pixel: page height `2147` / `2619`, canvas `1300×460` over a `1360` surface, `touch-action: none`,
clamp ceiling `1082` at 1440 and `144` at 390, scroll-drag teleport of exactly the scroll delta, add-
a-step orphan at `nodes 7 / edges 6 / 17 credits a run`, tab order stopping at the canvas as one stop.

> ⛔ **SO: eighteen of round two's nineteen faults are still open.** I list them in §BROKEN under
> **STILL OPEN** with one line and a reproduction each — re-verified, not re-derived — and I do not
> re-argue them. **The one that IS closed is round two's §11 contrast**, fixed product-wide by
> `f615bdd` (the ink ramp): `--color-ink-3` is now `#6f6676`, and the caption under the canvas measures
> **5.21:1** where round two measured 3.51. That fix holds and I have not re-filed it.
>
> ⛔ **And round two's §13 second fault — `FlowCanvas` mounted with no `key` — is also still open**
> (`page.tsx:85`, `FlowCanvas.tsx:46`), still unexecutable for the same reason (§S1 below), still a
> one-prop fix.

**Everything numbered 1–14 in §BROKEN is NEW in round three.** Nine of them are faults round two did
not reach, including the two that a member would hit first.

---

## MEASURED

### 1440 × 900, at rest, before any scroll

| what | measured |
|---|---|
| page height · horizontal overflow | `2147px` · none (`body.scrollWidth` 1440 = `innerWidth`) |
| HTTP status, `/flows?preview=1` | `200`. Console and pageerror: **clean**, both widths, at rest and through a full run |
| the Doorway room | `y 154 → 930`, **776px tall, 1300 wide**. Its rightmost *text* ends at x `988` → **312px of empty lavender down the right edge**, full height |
| ⛔ the first pixel of the flow canvas | **`y 1101`** — `201px` below a 900px fold. **Nothing that is running is visible on the screen called "What is running without you"** |
| the canvas | `x 112, y 1101`, `1300 × 460` |
| the canvas's inner surface | `1360 × 440` · `scrollWidth 1360` vs `clientWidth 1300` → **60px off-screen, no scrollbar (`offsetWidth === clientWidth`), no affordance** |
| ⛔ **canvas occupancy** | six cards of `218×~94` = `122,312px²` in a `598,000px²` box → **20.5% used, 79.5% empty white** |
| nodes | 6, `218 × 92` (two render `97`, text wrap) at `left 40 · 300 · 560 · 560 · 820 · 1070` |
| anchors | 15, 13 unique hrefs. **Exactly 2 stay on this tab** — the two flow chips, and both of them eject (§B4) |
| radii rendered | `9999 · 40 · 20 · 14 · 10` (the five tokens) + `3px · 5px · 1.5px`. **All three strays come from `Shell.tsx`** (topbar hue dot :105, the `⌘K` kbd :120). Flows' own two files use only the five |
| `box-shadow` at rest | **none**, anywhere. SYSTEM-9 §② holds |
| at-rest animation start values | **none.** Four elements sit under opacity 1 — all four are the static `opacity: .8` cost label (`FlowCanvas.tsx:231`), not a start value. Standing rule 1 is met |

### 390 × 844

| what | measured |
|---|---|
| page height | `2619px` |
| the canvas | `362 × 460` over a `1360` surface → **26.6% of the flow is visible** |
| what a phone sees | **one node and a sliver of a second**, ~180px of white above and ~200px below, and nothing that says four more steps exist |
| rail | collapsed to a `38×38` hamburger; every rail link measures `0×0` |
| sub-44px hit targets | `See what House opens` **169×32** · `Where the figures come from` 229×40 · `Top up` 81×40 · `Run it and watch` **162×38** · `+ Add a step` **116×38** |

### The run — measured on `india`, live

| what | measured |
|---|---|
| cadence | `760ms` per step (`FlowCanvas.tsx:62`); `120ms` under `prefers-reduced-motion` |
| reduced motion, end to end | **480ms for four steps.** Correct behaviour (no tokens render: `lit && !reduced`), but the whole run is over before a reader has focused on it, and there is still no completion state |
| `india` | 6 steps, `17 credits a run`, **stops permanently at step 5 of 6** (the hold). Bar reads `14 credits so far`. The only step that would post anything can never fire |
| `reply` | 4 steps, `4 credits a run`, last step at 2400ms, and at **8000ms the button still says "Stop"** and the counter still says `4 credits so far`. No completion, no total, no `189 → 185` |
| ⛔ **Stop** | **wipes the run.** Measured below — §B1 |

---

## BROKEN

### 1 ⛔ STOP ERASES THE RUN. NOTHING A RUN PRODUCES SURVIVES THE BUTTON PRESS

**This is the tab's central fault and everything else is downstream of it.**

`FlowCanvas.tsx:49` — `const [step, setStep] = React.useState(-1)`. `:102` — `onClick={() => setStep(running ? -1 : 0)}`.
`step` is the *only* record a run has, and Stop sets it to `-1`.

Measured at 1440, `/flows?preview=1`, one run, one Stop:

```
mid-run (1700ms)  traces: "Fired at 07:00."
                          "India read at 4% of 1,980k searches. Down 1 point."
                          "Named athlete partnerships and answer-engine coverage, in that order."
                  bar:    "13 credits so far"

after Stop        traces: "07:00, every day"
                          "Pull this month's visibility by market and find what moved."
                          "What would close this gap fastest?"
                  bar:    "17 credits a run"
```

**Every trace line is gone. The spend is gone. The lit path is gone.** There is no row, no log, no
history and no undo — a member who runs the india flow, reads that it found 4 people and drafted 4 jobs,
and presses Stop has destroyed the only copy of that. The Doorway 900px above says **`85 runs so far`**
and **not one of the 85 is readable anywhere in the product.**

And the tab's own copy is the indictment: `page.tsx:113` promises *"Taking that step out is a deliberate
act **and it is logged**."* There is no log in this repo. `grep -rn "flowRun\|runLog\|RUNS" src/lib/` →
nothing but a dead price constant (§B9).

### 2 ⛔ THE CANVAS IS A SCROLL TRAP. THE PAGE CANNOT BE SCROLLED PAST IT — AT EITHER WIDTH

`FlowCanvas.tsx:173` — `overscrollBehavior: "contain"` and `touchAction: "none"` on a `1300×460` box
that spans the **entire content column** of a `2147px` page.

The canvas has no vertical overflow (`scrollHeight 460 === clientHeight 460`), so `overscroll-behavior:
contain` has nothing to scroll and nothing to chain to. **The wheel is swallowed.**

Measured at 1440, same start position, same three 200px wheel events:

```
pointer OVER the canvas    scrollY 950 → 950      0px
pointer 60px to its LEFT   scrollY 950 → 1247     297px
```

At 390 it is worse, because `touch-action: none` kills the gesture before the browser sees it:

```
finger swipe up OVER the canvas    scrollY 1018 → 1018    0px
finger swipe up beside it          scrollY 1018 → 1496    478px
```

**On a phone the canvas is a 362×460 dead zone in the middle of a 2619px page, and the only way past it
is the 14px of margin at each screen edge.** And the same `touch-action: none` gives nothing back — the
canvas does not pan either (`scrollLeft 0 → 0` after a full-width swipe, node `left` values unchanged),
so 73.4% of the flow is unreachable by any gesture a phone has.

*This is `BRIEF-9.md` Lens 1's worked example — "things that scroll wrong" — on the founder's own list.*

### 3 ⛔ THE DOTTED GROUND CREDITED TO `fal` HAS NEVER BEEN PAINTED

`FlowCanvas.tsx:18` credits fal (`af8a653c`) for "the dotted canvas under it".
`globals.css:662` — `.fl-canvas { background-image: radial-gradient(var(--color-line) 1px, transparent 1px); background-size: 22px 22px; }`
`FlowCanvas.tsx:173` — inline `background: var(--color-surface)`.

**The `background` shorthand resets `background-image` to `none`, and an inline style beats a class
rule.** The gradient has been dead since the day the inline shorthand was written.

Verified two ways in the live DOM:

```
computed backgroundImage                                  "none"
the .fl-canvas CSS rule exists in the sheet               true
after  el.style.removeProperty("background")             "radial-gradient(rgb(232,226,230) 1px, rgba(0,0,0,0) 1px)"  /  22px 22px
```

Round two reported this as a contrast fault at 1.06:1. **It is not faint. It is absent.** A comment
names a reference for a mechanism that is not in the document — the exact failure `walk` rule 14 exists
to catch, in the one place rule 14 does not look (it audits motion, not surface).

### 4 ⛔ THE SWITCHER EJECTS YOU TO THE PAYWALL — MEASURED END TO END

`page.tsx:66` — ``href: `/flows?f=${f.id}` `` drops `preview`.

```
from  /flows?f=india&preview=1
click "Anyone who mentions distribution gets a reply drafted"
land  http://localhost:3300/flows?f=reply     .fl-node count: 0     only heading: "Pantara Flows"
```

**The only two links on this tab that stay on this tab both throw you out of it.** Round two filed this;
it is unfixed, and now that `preview` is the ONLY door the product offers (`5af00dc`), it is the fault
that makes the House gate fix half-useless: you can get in once and cannot move.

### 5 ⛔ A SELECTED STEP AND A HOVERED STEP ARE THE SAME COLOUR — AND YOU SELECT BY HOVERING

`FlowCanvas.tsx:217` sets the selected outline to `var(--color-ink)` `#1b1420`.
`globals.css:664` — `.fl-node:hover { outline-color: var(--color-ink-3) !important; }`

`!important` beats an inline style. You select a step by **clicking** it, which leaves the pointer on it.

```
selected, pointer moved away     rgb(27, 20, 32)     ← ink, correct
hovered, not selected            rgb(111, 102, 118)  ← ink-3
SELECTED, pointer on it          rgb(111, 102, 118)  ← identical to merely hovered
```

**At the instant of selection the mark is invisible, and it only appears once you look away.**

⚑ **And selection is a dead control.** Measured across the click: page height `2147 → 2147`, controls in
`main` `7 → 7`, `body.innerText.length` `2259 → 2259`. An outline changes by one colour and **nothing
else in the document changes.** There is no inspector, no delete, no detach, no open, no "add after".
Standing rule 6: *a control that does nothing cannot be shipped.*

### 6 ⛔ THE ADD-A-STEP PALETTE HAS NO WAY OUT

`FlowCanvas.tsx:124` — the only thing that sets `adding` false is the same button, and `addStep`.

```
open                          13 tiles, 254 × 74 each, ~250px of page pushed down
press Escape                  13 tiles
click an empty area of the page 13 tiles
```

No `onKeyDown`, no backdrop, no click-away, no focus trap, no focus move into the palette. It is a
modal disclosure with modal cost and none of a modal's exits. **And there is no search over thirteen
tiles** — a member who wants "Post a project" reads all thirteen.

### 7 ⛔ THE MONEY FIGURE ON EVERY STEP IS DRAWN AT 80% OPACITY AND ONE COPY FAILS AA

`FlowCanvas.tsx:231` — `{ marginLeft: "auto", fontSize: 9.5, opacity: 0.8 }` on the credit cost.

SYSTEM-9 §②: *"Secondary ink is an OPAQUE blend of the ground with its own ink — never a transparent
copy of the primary. A washed-out string cannot be contrast-checked."* Folding the element's own opacity
into the foreground the way the compositor does:

| string | ground | stated | **painted** | size |
|---|---|---|---|---|
| `12c` on Read your figures | SEO jade room | 7.64 | **4.72** | 9.5px |
| `1c` on Ask the Analyst | Iris room | 8.69 | **5.32** | 9.5px |
| ⛔ `1c` on Find people | Network room | 5.19 | **3.55** | 9.5px |
| `3c` on Post a job | Market room | 8.23 | **5.03** | 9.5px |

**AA needs 4.5:1 below 18.66px. `3.55:1`, and it is a price.**

⚑ **And `npm run contrast -- '/flows?preview=1'` does not see it.** It reports exactly one string on this
route (`See what House opens`, 3.31:1, 2 copies). `scripts/contrast.mjs:71` skips only `opacity === 0`
and `:90` reads `cs.color` raw — **it never folds a fractional element opacity into the foreground.**
The lens written because a first-match probe lied has a second blind spot of the same kind. *(Raised
under PROPOSED — shared, §S6.)*

### 8 ⛔ NINE-AND-A-HALF PIXELS

`FlowCanvas.tsx:228` and `:231` — the role label and the cost at **`9.5px`**, uppercase, `0.1em`, mono.
Measured on all six nodes at both widths. **Nothing else in this product is set below 10px.** The cost
is one of only two figures a step carries and it is the smallest type on the page.

### 9 ⛔ THE PRODUCT'S PRICE TABLE PRICES A FLOW RUN AT 5 CREDITS AND `/flows` PRICES THE SAME RUN AT 17

`credits.ts:35` — `flowRun: 5` inside `PRICE`, the constant whose comment says *"what a thing costs,
**stated once** so a surface can quote it before you commit"*.

```
grep -rn "flowRun" src/   →   src/lib/credits.ts:35     (its own definition, and nothing else)
```

**It is referenced nowhere.** `flowCost()` (`house.ts:244`) sums the steps and renders `17 credits a
run`. So the one file that exists to state a price once holds a flow-run price that no surface reads and
that contradicts the surface by 3.4×. Either `flowRun` is the per-run overhead and the bar must add it,
or it is dead and must go.

### 10 ⛔ THE 103 CREDITS THE FLOWS CLAIM TO HAVE SPENT ARE IN NO POOL, AND `/premium` SAYS SO OUT LOUD

`page.tsx:58` renders `103 credits they have spent` (= `FLOWS[].spent`, 62 + 41) directly beside
`page.tsx:59` `189 credits left in the pool`.

- `credits.ts:58-62` — `spent` is `METERING.filter(handle === ME)` summed. `left = 360 − 171 = 189`.
- `content.ts:748-777` — **`METERING` contains `meter: "analyst"` rows and `meter: "clerk"` rows and
  nothing else.** There is no flows row in the product.
- `credits.ts:50-53` — `Meter` is `analyst | clerk`. No flows meter, so no breakdown can show it.
- **And `/premium`, rendered, names the pool in the product's own words:**
  `Credits a month, for the Analyst and the Clerk together — you: 171`.

So `credits.ts:13-15` says *"Everything set to run automatically spends from here too (§Z5), which is
why the balance is on every screen"*; `/premium` says the pool is the Analyst and the Clerk; and
`/flows` prints 103 credits of automation spend beside a balance that does not contain it. **Three
statements, and the arithmetic says which one is false:** if the 103 had come out of the 360, `left`
would be 86. It is 189.

`house.ts:9-12` claims the opposite in a comment — *"They now sum inside the 171 the metering rows
actually account for."* 62 + 41 ≤ 171 is true as arithmetic and false as accounting: the 171 is already
fully itemised by two meters that are not this one.

### 11 ⛔ THE HOUSE SURFACE PREVIEWS ITS ECONOMICS AGAINST A STANDARD POOL AND NEVER SAYS SO

`escalation.ts:126-128` — `standard.credits 360`, `house.credits 12000`.
`page.tsx:59` prints `cr.left` = **189**, which is ines's Standard remainder.

Every economic claim on the only reachable view of this tab is therefore drawn against 1/33rd of the
allowance the tab is sold on: `17 credits a run` against 189 reads as **11 runs left**; on House it is
~700. The banner at `page.tsx:42` says what the preview does *not* do; it says nothing about what the
preview's figures *are*. The tab's fourth Doorway figure is the wrong number for the tier it describes.

### 12 ⛔ TWO SENTENCES 900px APART ON ONE PAGE CONTRADICT EACH OTHER

`page.tsx:42` — *"You are looking at House without being on it. You can watch a run; **nothing it would
do is carried out**."*
`page.tsx:75` — *"**Nothing here is a simulation of a flow — it is the flow.**"*

Both render, at both widths, on every load of the only URL anybody can reach. One of them is wrong and
in preview it is the second one. *(And "Press run and watch the token travel", the first half of the
same line, is false for a different reason — §S2.)*

### 13 ⛔ "103 CREDITS THEY HAVE SPENT" — WHO IS THEY?

`page.tsx:58`. SYSTEM-9 §⑤.6: *"Second person for what a member does. No first-person plural."* The
third person has no antecedent anywhere on the screen: the figures above it are `1 of 2 switched on` and
`85 runs so far`. Read cold it suggests somebody else spent your credits.

⚑ And the lead figure is still the least informative of the four: `page.tsx:56` renders **`1`** at
`clamp(56px, 8.4vw, 108px)` — *one of two switched on* — while `85 runs`, `103 credits` and `189 left`
sit at `clamp(22px, 2.4vw, 30px)`. Round two raised it; unfixed.

### 14 ⛔ THE RUN IS FIRED IN ARRAY ORDER AND THE "AND" IN THE DRAWING IS DRAWN AS AN "AND THEN"

Re-verified live, and the sharper number round two did not take. `house.ts:207-208` has `n2→n3` **and**
`n2→n4`, then `n3→n5` and `n4→n5`. `FlowCanvas.tsx:53` is `nodes.map(n => n.id)` and the run is one
integer index.

```
1500ms   e0 token, e1 token, e2 token      ← both branches of the fan-out lit in the same frame
1440ms   n3 fired                          ← but the NODES fired 720ms apart
2160ms   n4 fired
```

**The edges already behave as a wave and the nodes do not.** The canvas draws a fan-out, the edge
lighting agrees with it, and the node sequencer contradicts both on the same screen at the same time.

---

### STILL OPEN FROM ROUND TWO — re-verified, not re-argued

| # | fault | file | reproduced today |
|---|---|---|---|
| R2-1 | **the token never travels** | `FlowCanvas.tsx:189-194` | 60 samples over 2.4s, 4 tokens: **every circle is born at its destination x and never moves**. `svg.getCurrentTime()` was `1.083` when Run was pressed; `<animateMotion begin="0s" dur="0.7s" fill="freeze">` has long since ended, so the circle is pinned at the path end. ⚑ **Sharper than round two:** the token moves *only* if Run is pressed within 0.7s of first paint, and then plays only the tail — one run caught at `svgT 0.47` crept **18px of a 260px path**. The animation's output is a function of how long the page has been open |
| R2-3 | **scroll mid-drag teleports the step by the scroll distance** | `FlowCanvas.tsx:76, 80-84` + `usebox.ts:35` | `left 90 / top 150 @ scrollY 700` → scroll +120 → 1px nudge → **`left 91 / top 270`**. Exactly the delta |
| R2-4 | **the drag clamp uses the visible box, not the surface** | `FlowCanvas.tsx:82-83` | drag +2000px right: **1440 → `left 1082`** (ceiling should be 1142) · **390 → `left 144`**. At 390 every node is confined to a 144px band and grabbing the last step throws it 926px left, with no undo |
| R2-5 | **Add a step makes an orphan with no edge, no price and no ground** | `FlowCanvas.tsx:87-93, 178` | `nodes 6→7`, `edges 6→6`, bar `17 credits a run` unchanged after adding a 6c step; node at `left 1200` → `scrollWidth 1418` on a 1360 surface. A second add lands at `left 1200 / top 450` → `scrollHeight 561` on a 460 box, **stacked on the first** |
| R2-6 | **the hold stops the run and offers no release** | `FlowCanvas.tsx:58-64, 114-122` | india halts at step 5 of 6 with `14 credits so far` and a pill with no control, forever. `page.tsx:111` says *"A release is a decision a person takes"* |
| R2-7 | **a run that reaches its end just stops being a run** | `FlowCanvas.tsx:58-59` | reply at 8000ms: button `Stop`, bar `4 credits so far`, no completion. `running` has no third state |
| R2-9 | **Confirm green on the canvas, and a hold in a dispute colour** | `house.ts:165, 179` | node 1 header `#ddf6ea`, edge stroke `rgb(18,183,106)` — the Confirm hue on a clock. `hold-for-approval` outlines `rgb(224,64,43)`, a hair from Crimson, while the chip 30px above it is amber |
| R2-10b | **the connectors are the faintest mark on the canvas** | `FlowCanvas.tsx:188` | stroke `rgb(232,226,230)` at `1.8px` on `#ffffff` = **1.28:1**. The thing that makes a flow a flow |
| R2-12 | **the canvas is one tab stop and no step is reachable** | `FlowCanvas.tsx:177, 200-263` | 30 Tab presses: `…17 Run · 18 Add a step · 19 DIV.fl-canvas · 20 BODY`. Nodes have `role null / tabindex null / aria-label null`. **`[aria-live]` count on the page: 0** |
| R2-13b | **`FlowCanvas` has no `key`, `nodes` is initial-value-only** | `page.tsx:85` + `FlowCanvas.tsx:46` | still unexecutable because of §B4; mechanism unchanged; one prop |
| R2-14 | **traces key on the step KIND, so an answer answers the wrong question** | `house.ts:230-239` | on **reply**, live: *"Are they on Pantara, and what have they finished?"* → *"Named athlete partnerships and answer-engine coverage, in that order."* — the india flow's answer. Five kinds still fall through to *"Added to tomorrow's brief."* `"1 replies written, none sent."` still renders |
| R2-15 | **"Spend past the pool" is a promise nothing keeps** | `page.tsx:114` | no credit logic in `FlowCanvas.tsx`; `cr.left` never reaches the canvas |
| R2-16 | **six raw durations and easings in an owned file** | `:62 · :140 · :191 · :212 · :225 · :245` | `760`, `0.26 + [0.26,0.02,0.23,0.94]`, `0.7s`, `0.34 + [0.16,1,0.3,1]`, `260ms`, `0.24`. SYSTEM-9 §④ |
| R2-17 | **the first screen is preamble and the tab's object is below it** | `Doorway.tsx:172` | improved by `3208d15` and **still 776px with 312px of empty right edge**, canvas at `y 1101` |
| R2-18 | **two lists of the same thirteen things, 500px apart** | `page.tsx:88-105` vs `FlowCanvas.tsx:143-158` | 13 and 13 |
| R2-19 | **"Switched on" is a statement, not a switch** | `page.tsx:78-82`, `house.ts:197, 213` | still a constant. **No control anywhere in the product turns a flow on or off, creates one, renames one, deletes a step or draws a connector. The tab ships two flows and no verb** |

---

## PROPOSED

# ⛔ ①  LENS 6, ANSWERED PLAINLY: **FLOWS SHOULD EXIST. THE NODE CANVAS SHOULD NOT LEAD IT.**

**I was asked to say whether this tab earns its place in this form. It earns its place; its leading
object does not.** The argument is six measurements, not a preference:

1. **The tab asks a question the canvas cannot answer.** Its headline is *"What is running without
   you"* — a question about **time and money**. A graph answers *what is connected*. The two flows
   between them have fired **85 times**, spent **103 credits**, and run every morning at **07:00**, and
   **not one of those three facts is drawn anywhere on the surface.**
2. **The canvas is 79.5% empty** (`122,312px²` of `598,000`) and 460px tall.
3. **It is a scroll trap at both widths** (§B2) — the one fault on this tab a member hits before they
   have read a word.
4. **It is unreachable by keyboard** (one tab stop, no aria-live) and **26.6% visible on a phone with
   no pan** — so for two whole classes of member the object does not exist at all.
5. **It is the most generic object in software.** refero returns Make, n8n, Zapier, ManyChat and fal for
   a single query, and `FlowCanvas.tsx:13-18` already names ManyChat and fal as its sources. **`BRIEF-4.md`
   §T exists to stop exactly this** — and round three must therefore build from somewhere else.
6. **Nothing it does outlives Stop** (§B1). An object whose entire output is destroyed by its own
   secondary button is not the record of anything.

> ### THE SHAPE INSTEAD — **THE LEDGER LEADS, THE GRAPH IS WHAT YOU OPEN ON A ROW.**
>
> | band | what it is | why here |
> |---|---|---|
> | **① THE DAY RULE** | one full-bleed 24-hour rule, today, with `now` marked, each flow's trigger at its hour, each run that has already fired as a tick in its own hue | answers the headline in one object, at a glance, at rest. *INVENTION ⓐ* |
> | **② THE LEDGER** | a full-bleed ruled sheet, one row per run, newest first — **and the row IS the run** (see SIGNATURE) | the 85 runs, readable. This is where a run is written the moment it starts, which is what makes Stop survivable |
> | **③ THE FLOW, OPENED** | the canvas, as the *expansion* of a ledger row, with the graph and the palette | it keeps every line of `FlowCanvas.tsx` and every fix below; it stops being the thing you must scroll past to reach anything |
> | **④ WHAT A FLOW MAY NEVER DO** | unchanged — it is the best writing on the tab | `page.tsx:107-119` |
>
> ⛔ **No functionality is removed** (rule 3). The canvas, the drag, the palette, the run and the trace
> all survive; they move one level down and the page gains three things it does not have.

**And the harder half of Lens 6 — should a flow be AUTHORED here?** Measured: it cannot be, by anybody,
at all (R2-19). I would not build a full builder here. **A flow should be authored where the work is** —
`/analyst` proposes one at the end of a decomposition, `/seo` offers *"do this every morning"* under a
gap it just found — and `/flows` is where you **watch, price, hold and govern** them. That is what
`page.tsx:107-119` already is: a governance document, not a builder. Build the verbs the governance
needs (on/off, ceiling, release, stop, resume) here, and put *create* where the reason to create appears.

---

### ② ⛔ MAKE THE TOKEN TRAVEL — AND KILL THE SMIL

Delete `FlowCanvas.tsx:189-194` entirely. SMIL runs on the SVG document timeline and cannot be started
by mounting; nothing tuned in `motion.theme.ts` reaches it; and `scripts/provenance.mjs` does not know
it is an animation (§S5).

**Source: `motion://examples/react/motion-path` — *Example: Motion along a path*, MotionScore **B**,
returned by `search-motion-source` for react/"animate an element along an SVG path with offsetPath".
Demo `https://examples.motion.dev/react/motion-path`. ⛔ I could not resolve the URI; the co-ordinating
pass must paste the source.** The mechanism it demonstrates — CSS `offsetPath` / `offsetDistance` driven
by a motion value — starts when the element mounts, is compositor-friendly, and can be driven from the
one clock the tab already needs for the Day Rule.

Transitions by name: `gentle` for the travel (a page-level event a person is reading), `snap` for the
arrival on the destination port.

And make the run walk the **edges**, which fixes §B14 and gives orphan detection free. Round two's Kahn
sketch is right and I second it verbatim — `waves`, not indices; a wave of two fires two tokens on two
paths; the fan-in lights only when both have arrived; anything the edges never reach is an orphan,
drawn dashed and captioned *"Nothing runs into this step, so it will not run."*

### ③ ⛔ THE SCROLL TRAP, FIXED IN THREE LINES — DO THIS FIRST

`FlowCanvas.tsx:171-174`:

```diff
-  overscrollBehavior: "contain", background: "var(--color-surface)", touchAction: "none",
+  /* §B3 · `background` is a SHORTHAND and it reset the class rule's dotted
+     ground to none. Set the colour only, so globals.css:662 survives. */
+  backgroundColor: "var(--color-sunk)",
+  /* §B2 · `contain` on a box with no vertical overflow swallows the wheel and
+     the page stops dead under the cursor; `touch-action: none` does the same to
+     a finger and gives nothing back, because the canvas never panned. The
+     canvas scrolls in X and the PAGE scrolls in Y. */
+  overscrollBehavior: "auto contain",
+  touchAction: "pan-y pinch-zoom",
```

`touch-action: pan-y` hands vertical gestures back to the page and keeps horizontal ones for the
canvas's own `overflow-x`. `overscroll-behavior: auto contain` chains vertically and contains
horizontally. **Both are one-word changes and between them they close §B2 at both widths.**

Then the 60px that is off-screen with no affordance gets one: a `mask-image` fade on the right edge
while `scrollLeft < scrollWidth - clientWidth`, and a hairline `--color-ink-4` rule where the surface
ends. **At 390 none of this is enough and the canvas should not be a canvas at all — §⑨.**

### ④ ⛔ THE GROUND, THE CONNECTORS AND THE CARD EDGE

Once the shorthand is fixed the dotted ground paints — and it must be paintable. Currently
`--color-line` `#e8e2e6` on `#ffffff` is **20.56:1 against ink but 1.02:1 against its own ground**,
which is why the reference was taken and then lost.

| thing | now | proposed | measured effect |
|---|---|---|---|
| canvas ground | `--color-surface` `#ffffff` | **`--color-sunk` `#f2eeea`** | the paper node cards then sit *above* their ground — SYSTEM-9 §②'s elevation-by-surface-step, correctly applied for once |
| the dot | `--color-line` | **`--color-ink-4` `#b8b1bd`** | ~1.9:1 on sunk — present, never read |
| unlit connector | `--color-line` 1.8px (**1.28:1**) | **`--color-ink-4` 1.5px** | ~1.9:1. The line that makes a flow a flow becomes visible |
| lit connector | `h.solid` 2.4px | `h.solid` **2.5px** | unchanged in kind |
| node outline at rest | `2px` | **`1.25px`** | **Reference: Operate `a0f473eb`**, whose card definition is a `0.5px` inset border and whose don't-list reads *"Do not introduce heavy drop shadows; prefer subtle inset borders"* |
| edge geometry | leaves bottom-right `a.y + H - 18`, enters left-middle `b.y + H/2` (`:181-182`) | **both ends at the vertical middle**, and the port (`:256-260`) moves to `top: 50%` | the asymmetry is why every curve reads as untidy |

### ⑤ ⛔ THE HOVER/SELECT COLLISION, AND WHAT SELECTION SHOULD DO

`globals.css:664` — drop the `!important` and make hover and selection different **kinds** of mark,
not two greys:

```css
/* §B5 · hover is a WEIGHT change, selection is a COLOUR change, so a selected
   step under the cursor still reads as selected. */
.fl-node            { transition: outline-color 200ms var(--ease-out), outline-width 200ms var(--ease-out); }
.fl-node:hover      { outline-width: 2px; }
.fl-node[data-sel]  { outline-color: var(--color-ink); }
```

**And selection must then do something** (standing rule 6). Selecting a step opens a 4-row inspector
under the bar, in the step's own hue:

```
Find people · 1 credit · reads from the Network
Ranked on confirmed work in the field, never on profile text.
Last run: 4 people with confirmed work in Growth in that market.  →  open in the Network
[ Add a step after this ]   [ Detach ]   [ Delete ]
```

`Delete` re-wires the predecessor to the successor rather than orphaning the tail — the rule the
Workshop already applies to a brick inside a block. **Nothing here uses `ActBtn`:** a sibling agent
measured `ActBtn` on `/clerk` rendering *"Posted — it is on the Market"* while the version, the
signature row and the page height were all unchanged, because it has no callback prop and cannot change
anything outside its own subtree. Every control proposed in this file is a real `onClick` into this
component's own state or a real `href`.

### ⑥ ⛔ ADDING A STEP: CONNECT IT, PRICE IT, PLACE IT, AND LET IT GO

Round two's `addStep` is right and I second it — `edges` becomes state, the new step attaches after the
selection or after the last step the graph reaches, it takes that step's row, and `liveCost` recomputes
from `nodes` so the bar can say `20 credits a run · was 17 before you added a step`. Three additions
from what I measured:

- **the palette needs an exit** (§B6): `Escape` closes it, a click outside closes it, focus moves to the
  first tile on open and returns to the button on close.
- **the palette needs a search.** Thirteen tiles with no filter is a menu.
  **Motion UI section: `motion://ui/react/nav-command-palette`** — *"a Cmd+K command palette with a
  fuzzy-filtered, keyboard-navigable list and a shared-layout selection highlight"*
  (`https://motion.dev/ui/sections/react-nav-command-palette`). ⛔ A tab agent may not run
  `npx shadcn@latest add`; named for the co-ordinating pass at §S7.
- **the two lists become one** (R2-18). `page.tsx:88-105` prints the same thirteen steps as the palette
  with the interaction and the prices removed. Delete the panel; the palette is the canonical list, and
  the space it frees goes to the ledger.

### ⑦ ⛔ THE HOLD IS A GATE THE WHOLE PAGE OBEYS, AND THE RELEASE IS A ROW

The hold is the tab's best idea and it is drawn as a pink card among six. Make it structural:

- **on the ledger row**, the hold is a full-height gate drawn across the row at the credit position it
  sits at, and **everything right of the gate is drawn at half weight, because it has not happened.**
- **the release**:

```tsx
{heldAt && (
  <div role="group" aria-label="This run is waiting on you">
    <span>Stopped at <b>{name}</b>. {remaining} steps below it have not run, and they cost {costBelow}.</span>
    <button onClick={release}>Release it — {costBelow} credits</button>
    <button onClick={stopHere}>Stop the run here</button>
  </div>
)}
```

`release()` advances the wave **and writes a line into the run's own row**: who released it, when, which
step, and what ran because of it. That is the only place in the product where a person's decision to let
an automation act is recorded, and `page.tsx:111`'s *"a release is a decision a person takes, on a row
that cannot be deleted"* is currently a sentence about a row that does not exist.

**Reversed:** a release can be revoked until the next step fires, drawn as a depleting bar (`draw.tsx`
`Deplete`, already in the product). Once the step has fired it is a record and can only be answered by
another act.

### ⑧ ⛔ THE POOL STOPS THE RUN, AND THE REFUSAL NAMES ITS OWN CLAUSE

Pass `left={cr.left}` from `page.tsx:85`. Before each wave:

```ts
const nextPrice = priceOf(waves[step + 1] ?? []);
if (spent + nextPrice > left) { setHalted({ at: waves[step + 1][0], need: nextPrice, have: left - spent }); return; }
```

and the bar prints it in the product's own grammar (SYSTEM-9 §⑤.4, standing rule 7):

> **Stopped before "Read your figures" — that step costs 12 and you have 4 left.**  ` [Top up] `

⚑ **And fix the tier first (§B11).** On a preview the bar must say which pool it is drawing on:
`189 in your pool · House holds 12,000`. Otherwise the tab's entire economic argument is being
demonstrated against 1/33rd of the allowance it is sold on.

### ⑨ ⛔ THE PHONE GETS A SHAPE IT CAN HOLD, NOT A 26% WINDOW

At `≤700px` the canvas stops being a canvas. The steps stack in **graph order** as full-width rows on a
vertical spine — header stripe in the surface's hue, name, cost, trace line — with a wave of two drawn
as two rows sharing one bracket. Same data, same colours, same order, in a shape a 390px viewport can
carry, and it removes §B2 entirely at that width because there is nothing to pan.

Drag becomes reorder-by-handle within a wave.
**Source: `motion://examples/react/drag-constraints` (MotionScore **A**,
`https://examples.motion.dev/react/drag-constraints`) for the ref-bounded drag, and
`motion://docs/react/react-use-drag-controls` for starting a drag from a handle rather than the whole
row** — both returned by `search-motion-source` for react/"drag constraints", neither resolvable here.

### ⑩ ⛔ THE DRAG, REWRITTEN WITHOUT GEOMETRY — CLOSES R2-3 AND R2-4 TOGETHER

I second round two's delta-integration rewrite without change: `setPointerCapture` on
`e.currentTarget`, a `last` ref, `clamp(n.x + dx, SURFACE_W - W)`. A delta needs no rectangle, so a page
that scrolls mid-drag cannot move the step (the pointer did not move) and the clamp is against the
**surface**, not the viewport. It satisfies SYSTEM-9 §④ rule 4 more strongly than `useBoxRect` does —
zero geometry reads per move rather than one per drag.

⚑ **And then the drag must mean something.** `FlowCanvas.tsx:33` says *"a layout is a preference and not
a record"* — true while dragging did nothing. Once a member can rewire, the useful line is **geometry is
a preference, topology is a record**: persist position per member, persist edges on the flow.

### ⑪ ⛔ EVERY TRACE LINE BECOMES A DOOR

Right now a run says *"4 drafts ready"*, *"8 messages matched"*, *"4 people with confirmed work in
Growth in that market"* — three dead strings. **A flow that has run should be the fastest route into the
work it produced.** `traceFor` returns `{ line, href }` and keys on the **node**, not the kind, which
also closes R2-14:

| step | goes to |
|---|---|
| `read-seo` | `/seo` at the market it read |
| `ask-analyst` | `/analyst` with the question and its answer already in the thread |
| `find-people` | `/network` filtered to the field and the market |
| `post-job` | `/market` filtered to the drafts, or `/brick/[code]` for one |
| `post-block` | `/block/[id]` — the project it put up, in order |
| `draft-reply` | `/inbox` at the thread |
| `add-brief` | `/inbox` at tomorrow's brief |
| `send-intro` · `trigger-*` | their own lines, so nothing falls through to *"Added to tomorrow's brief."* |

**This is the fix with the highest ratio of value to lines in this file.** The tab has 15 anchors and 13
unique hrefs, and the run — the only thing on the page that produces anything — contributes none of them.

### ⑫ ⛔ REACHABLE, AUDIBLE, AND TYPED PROPERLY

- each node becomes `<button type="button">` with
  `aria-label="Step 2 of 6, Read your figures, reads from SEO & GEO, costs 12 credits"`, `aria-pressed`
  for selection, `aria-describedby` on its trace line.
- arrows move a selected step 20px, `Shift`+arrow 4px, `Enter` opens, `Backspace` deletes, `A` opens the
  palette anchored on it.
- the bar gets `<div aria-live="polite" class="sr-only">` announcing each wave. **The page has zero
  `[aria-live]` regions today**, so pressing Run announces nothing at all.
- **type** — from **Operate `a0f473eb`**, whose mono role is *"reserved for … data labels. Large
  letter-spacing values create a staccato rhythm"* at **14–16px with `0.050em`–`0.300em`**: a data label
  gets *bigger and wider*, not smaller and tighter.

| element | now | proposed |
|---|---|---|
| role label `:228` | `9.5px` / `0.1em` | **`11px` / `0.18em`**, mono |
| cost `:231` | `9.5px`, `opacity .8` (**3.55:1 painted**) | **`11px`, opacity 1**, the header's `deep` |
| description `:237` | `11px` `--color-ink-3` (5.5:1 — now passing) | `11.5px`, unchanged colour |

### ⑬ ⛔ THE COLOUR FAULTS, EXACTLY

- `house.ts:165` — `trigger-schedule` moves from `surface: "onboarding"` to **`"flows"`**. A schedule is
  not an onboarding function; it is the flow's own clock and the one step that should wear the tab's own
  Amethyst. **Confirm green leaves the canvas.**
- `house.ts:179` — `hold-for-approval` moves from `surface: "trust"` to **`delivered`** (`#f0a020` /
  `#fdf0db` / `#8f5f13`), which already means *done, waiting on the other party's tick* everywhere else
  and is exactly what a hold is. It also resolves the bar/node contradiction, because the pill 30px above
  is already `--color-delivered-room`.

### ⑭ · THE SMALL ONES, ALL OF THEM

- `page.tsx:66` — the switcher carries `preview` forward when it is set. **§B4, and it is one line.**
- `page.tsx:85` — `<FlowCanvas key={flow.id} … />`.
- `page.tsx:58` — `103 credits they have spent` → **`103 credits these two have spent`** or `you have`,
  and only once §S3 makes the figure corroborable.
- `page.tsx:56` — lead with `85 runs so far`, not `1 of 2 switched on`.
- `page.tsx:75` — *"Press run and watch the token travel"* goes. **"Token" is workflow-software jargon**
  (Lens 2, raised six rounds running) and it is the name of the one thing on the tab that does not work.
  Say what happens: *"Press run. Each step lights when it fires and prints what it actually did."*
- `page.tsx:75` — *"Nothing here is a simulation of a flow — it is the flow"* is false in preview (§B12).
  In preview it reads *"This runs on your real record. In preview nothing it produces is posted."*
- `page.tsx:65-70` — both flows declare `icon: "split"`, so the chips differ only in text. A
  trigger-kind icon (`trigger-schedule` → clock, `trigger-message` → envelope) says at a glance what
  wakes each one.
- `page.tsx:79` — the 9×9 `--r-pill` dot is a lie in the radius grammar until §S4 makes it a switch.
- `FlowCanvas.tsx:275` — `BLOCK_ICON` → `ROLE_ICON`. Round-eight vocabulary drift in an identifier.
  **Rendered copy is clean**: I read the full `main` innerText at 1440 and no on-screen string says
  "block" meaning a step. `node scripts/jargon.mjs` → `TOTAL 0`.
- `FlowCanvas.tsx:60` and `:96` compute the same hold predicate twice; hoist it.
- `credits.ts:35` — `flowRun: 5` is either wired into the bar as the per-run overhead or deleted (§B9).

---

## REFERENCES

### refero — every id, opened, and what each supplies

| id | what it is | taken | ⛔ NOT taken |
|---|---|---|---|
| **`7a8c99db-5ce7-4fa4-b491-8f1fcac18991`** · **19–86**, `19-86.fr` — **full style pulled** | *"Architectural blueprint on white marble… crisp 1px horizontal rules, tight tabular alignment, and a full-width list structure that creates a technical, document-like rhythm."* Table row: `padding-top 5px`, `padding-bottom 8px`, `border-bottom 1px solid`. Header cell: `padding-bottom 12px` + rule. Don't-list: *"Do not use a `pageMaxWidth`; allow content to span the full width."* *"Avoid shadows or complex gradients."* | ⛔ **THE TAB'S NEW LEADING COMPOSITION.** The full-bleed ruled ledger, the row rhythm (5/8/1px), the header-cell rule, and the monumental figure sitting *over* a table rather than beside empty space. **This is the §T reference — as far from a node canvas as the corpus goes, and as far from Pantara's rounded coloured cards as a layout can be while still being a list** | its palette **entirely** — it is pure `#000` on `#fff` with one grey. Pantara is paper, ink and twelve hues. Its `0px` radius. Its single 400 weight. Its 490px display |
| **`d3ea6f84-6fc4-403d-b9a1-07db45aea912`** · **Anthropic Console → Settings → Cost** — **image opened, full** | A small `Total cost / US$0.12` card, then a wide **Daily cost** chart: a date axis (`01 Jul … 17 Jul`), one bar per day, **stacked and keyed by WHICH MODEL spent it**, with a month stepper and Export above it | **The shape of spend over a month, keyed by what spent it.** In Pantara that becomes: one bar per day, split by the **surface hues of the steps that fired**. Nothing else in the corpus draws money in twelve field colours, and this product already owns the twelve. Also taken: the month stepper and the export | its near-black ground. Its donut. Its 90%-empty plot area — a chart with one bar in it is the fault this tab already has |
| **`c6dc6624-d940-413b-9f2b-a8056cbd46c6`** · **Make**, `us2.make.com/…/logs` — **image opened, full** | `DIAGRAM | HISTORY | INCOMPLETE EXECUTIONS` tabs over a six-column table: **STARTED · RUN NAME · TRIGGER/ACTIVITY · STATUS · DURATION · CREDITS**, sort affordances on every header, activity rows (*activated by Liam*, *edited*) interleaved with runs, a `Success` pill | **The column set, and the fact that the near-neighbourhood treats CREDITS as a first-class column of a run.** Pantara counts 85 runs and shows none. Also taken: activity and runs in one stream, so "who switched this on" and "what it did" are the same record | its purple sidebar, its grey table chrome, its near-zero radii — and ⛔ **its tab ORDER**. Make puts DIAGRAM first. Pantara's own headline asks what is *running*, so Pantara inverts it |
| **`481a5b81-aee0-4e53-8c95-f8e5ad1d565e`** · **n8n executions** — read, not opened | the same executions table with status, runtime and execution id; error rows tinted soft pink | nothing. Listed because it is the **second** proof that this shape is the category's answer — and the **third** proof that the node canvas is the category's cliché | all of it |
| **`a0f473eb-0310-4df5-b5f6-5bc124ad5954`** · **Operate**, `operate.so` — full style, re-read from round two | *"digital ledger, subtle grid"*; card elevation is a **0.5px inset border, never a shadow**; `sectionGap 42 / cardPadding 16 / elementGap 8`; mono reserved for data labels at **14–16px, `0.050–0.300em`**; one accent used sparingly | the 1.25px inset outline weight (§④), the data-label type rule that fixes 9.5px (§⑫), and the three-step spacing rhythm | ⛔ **its palette explicitly.** Its `#433787` violet sits near Amethyst by coincidence; the hue here is `palette.ts:78` and comes from Pantara |
| `af8a653c` · fal · `6812a1d1` · ManyChat | the locks `FlowCanvas.tsx:16-18` already names | re-read, **not re-taken.** §T says do not build from the near neighbourhood again. They stay as the source of the ports, the bezier and the dotted ground — and **§B3 is the finding that the dotted ground was credited and never painted** | — |

⚑ Searched and rejected as unusable: `"departure board timetable of upcoming times"` (web) returned
only booking modals — Trip.com, DoorDash, Uber Eats, Acuity — none of which is a schedule *display*.
Named so the co-ordinating pass does not repeat the query.

### Motion+ — every URI, exactly as returned, and the one thing I could not do

⚑ **Stated once: `search-motion-source` returns `resource_link` items and this session has no
`resources/read`. The URIs below are verbatim. No source is pasted in this file and I have invented
nothing to stand in for it.**

| URI | score | what it supplies here | demo |
|---|---|---|---|
| `motion://examples/react/motion-path` | **B** | the token that travels — replaces the frozen SMIL, §② | `examples.motion.dev/react/motion-path` |
| **`motion://examples/react/line-graph`** | **B** | ⛔ **new this round.** *"An SVG line graph that uses Cursor and AnimateNumber to display changes in data points as an animated cursor annotation."* **This is the spend-over-time band** — the cursor annotation is exactly how a day's bar names its own figure without a tooltip library | `examples.motion.dev/react/line-graph` |
| **`motion://ui/react/pricing-usage-slider`** | — (Motion UI section) | ⛔ **new this round.** *"a usage-based pricing calculator with a draggable events slider, live animated prices and tier breakpoints."* **This is the monthly-ceiling control** in §S4, already built: drag runs-per-month, watch the credit cost animate, see the tier breakpoint. A tab agent may not install it | `motion.dev/ui/sections/react-pricing-usage-slider` |
| `motion://examples/react/use-time` | **A** | **one clock** for the Day Rule's `now` mark, every ledger row's fill and the held-step breath, per SYSTEM-9 §④ *"one driver, never one per element"* | `examples.motion.dev/react/use-time` |
| `motion://examples/react/drag-constraints` | **A** | ref-bounded drag; the 390 reorder, §⑨ | `examples.motion.dev/react/drag-constraints` |
| `motion://docs/react/react-use-drag-controls` | — | starting a drag from a handle, so a ledger row can be both a link and draggable | — |
| `motion://docs/react/react-animate-number` | — (**Motion+**) | the credit counter during a run and the pool figure after it | — |
| `motion://examples/react/number-counter` · `…/number-formatting` · `…/number-trend` · `…/number-radix-slider` | **A** | the four AnimateNumber examples the codex named. `number-trend`'s `trend` prop is the one that matters here: **a pool going down should spin down** | `examples.motion.dev/react/number-counter` etc |
| `motion://ui/react/nav-command-palette` | — (Motion UI section) | the searchable Add-a-step palette, §⑥ | `motion.dev/ui/sections/react-nav-command-palette` |
| `motion://docs/react/react-svg-animation` | — | `pathLength`, for drawing a connector end to end. ⚑ Searched `"draw an SVG line end to end with pathLength"` for react → **the codex returned nothing.** The doc exists and SYSTEM-9 §④ names it; there is no example under that phrasing | — |
| `motion://docs/react/react-animate-presence` | — | already used at `FlowCanvas.tsx:240`; the inspector in §⑤ uses it too | — |

---

## SIGNATURE

> # ⛔ **THE RUN LEDGER — a full-bleed ruled sheet where every row IS its run: a bar of money, divided into the steps that fired, in the twelve field colours.**

SYSTEM-9 §③.4: *a tab with no signature object has not finished its round.* **This tab still has none.**
`FlowCanvas.tsx:268` already makes the claim — *"a run reads as a path through Pantara rather than as a
diagram"* — and the screen does not deliver it: the hues sit on six cards in a mostly-empty white box
and connect to nothing.

**The object.** One row per run, newest first, full-bleed, hairline-ruled (19–86). The row's own width
**is** the run:

```
 #24   07:00 today   ┃▏▏▏▏▏▏▏▏▏▏▏▏│▎│▎┃▓▓▓▓▓▓▓▓░░░░░░░░░░   17c   5 of 6   still held
        ↑ time        └ read-seo 12c ┘ ask 1c  find 1c  ⟂gate⟂  post-job 3c, half weight
 #23   07:00 yesterday  ▏▏▏▏▏▏▏▏▏▏▏▏│▎│▎ ▏▎▎▎                    17c   6 of 6   ✓
```

- **each segment's WIDTH is what that step cost**, so you see at a glance that one step is 70% of what
  this flow costs you (india: `read-seo` is 12 of 17). Free steps are hairline ticks, not segments.
- **each segment's COLOUR is the surface it reached into** — SEO jade, Iris, Network, Market. **That is
  the product's signature palette doing work no other tab asks of it**: a row of this ledger is a
  picture of *which parts of your business an automation touched, and what each one cost*.
- **the hold is a gate drawn across the row**, and everything right of it is at half weight **because it
  has not happened**. That is what *"every flow shipped here stops before it acts in public"* looks like.
- **the pool's edge is a hard line across the whole sheet.** At 189 left and 17 a run it sits 11 rows
  down, labelled `11 runs left in the pool`. Set a monthly ceiling and a second line appears.
- **at rest it is finished** (standing rule 1): the sheet is 85 completed rows before anything is
  pressed. **During a run the newest row writes itself left to right**, on the `useTime` clock — so the
  animation and the record are the **same object**, which is precisely why Stop can no longer erase
  anything (§B1).
- **every segment is a door** (§⑪): click the Market segment of run #23 and you are in the Market, at
  the two jobs it posted.

**Where it comes from.** 19–86 (`7a8c99db`) — the full-bleed ruled table and the row rhythm. Anthropic
Cost (`d3ea6f84`) — spend keyed by what spent it. Make (`c6dc6624`) — credits as a column of a run.
Operate (`a0f473eb`) — hairline weights, no shadow.
**What makes it Pantara's and nobody else's:** every other product in that set draws spend in one colour
because it has only one kind of spend. This product has twelve fields, one hue each, already settled in
`palette.ts`, and it is the only product that can draw a bar of money that tells you *which part of your
business it went into.* **From across a room: a sheet of pale ruled rows, each one a different unequal
ribbon of colour.** Nothing else in Pantara, and nothing in the corpus, looks like that.

---

## TWO INVENTIONS

### ⓐ VISUAL / MOTION — **THE DAY RULE: the tab answers its own headline in one object, at rest**

The tab is called *"What is running without you"* and shows nothing running. `house.ts:199` says the
india flow fires at **07:00 every day**; `FLOWS[].lastRun` is `NOW − 5h` and `NOW − 40m`. **Those three
facts are in the seed and on no screen.**

**The invention:** a single full-bleed 24-hour rule across the top of the tab, under the Doorway.
Midnight to midnight; `now` marked with a solid `--color-ink` hairline carrying the clock time; each
flow's trigger drawn at its hour in that flow's hue; each run that has already fired today drawn as a
filled tick; the next scheduled fire drawn as a **hollow** tick ahead of `now`. One line of type under
it: `next: 07:00 tomorrow · Where we are invisible, post the work · 17 credits`.

**At rest it is complete** — the whole day, already drawn, before any observer fires (standing rule 1).
**The only thing that ever moves is the `now` mark**, on the same `useTime` clock the ledger rows and the
held-step breath read from — one driver for the tab, per SYSTEM-9 §④.

**Bound to:** `FLOWS[].lastRun`, `FLOWS[].on`, and the `note` on a `trigger-schedule` node — data that
exists today and is currently spent on the string `"07:00, every day"` inside a card below the fold.

**Reversed:** with no scheduled flow the rule collapses to one line — *"Nothing here is on a clock. Both
of these wait for a message or a figure to move."* — and the hour marks go. Under reduced motion the
`now` mark is placed statically and does not travel; nothing is lost, because the rule's whole content
is its resting state.

**Source:** `motion://examples/react/use-time` (MotionScore A) for the single clock;
`motion://examples/react/line-graph` (B) for the cursor annotation that names the value under the mark.
Composition from **19–86 `7a8c99db`** — a full-width ruled line with dot markers and no container.

### ⓑ FUNCTIONAL — **A RUN IS WRITTEN BEFORE IT RUNS, AND STOP CANNOT UNWRITE IT**

**Measured (§B1): pressing Stop destroys every trace, the spend and the lit path, and the product keeps
no record that the run ever happened.** 85 runs, none readable.

**The invention:** pressing Run **appends the row first** — `#25 · now · started by you · 0 of 6 · 0c` —
and every step writes into that row as it fires. Then the chain Lens 4 demands:

1. **Stop becomes honest.** The row reads `stopped by you at step 3 of 6 · 13 credits spent · 4 credits
   not spent`. It stays. Nothing is unwound, because three of those steps really did read your record.
2. **A stopped run can be resumed.** `Resume from step 4 — 4 credits` sits on the row, not on a toolbar.
3. **The pool becomes checkable.** Each row carries its credits, the rows sum to the Doorway's figure,
   and `103 credits they have spent` stops being an assertion that `/premium` contradicts (§B10).
4. **The row is the door** (§⑪): its segments open the Market, the Inbox, the Network, the Analyst
   thread — so the fastest route into the work an automation produced is the record that it produced it.
5. **And the manual run is marked as one** — `started by you` vs `fired at 07:00` — which is the
   distinction Make's history keeps (`c6dc6624`: *"Manual run by Liam"*) and the one this tab needs most,
   because the only run a member can currently watch is a manual one that pretends to be scheduled.

**Bound to:** the run reducer in `FlowCanvas.tsx:58-64` becoming an append to a `runs` array rather than
a single `step` integer. Nothing else in the component changes shape.

**Reversed:** a row can be **hidden** from the sheet but never deleted, and hiding is itself a row —
the same doctrine as `page.tsx:111`, *"a row that cannot be deleted"*. And a run executed in preview is
written with a `preview` flag, drawn at half weight, excluded from every total, and says so on the row.

---

## PROPOSED — shared

**Named here, built by the co-ordinating pass. This tab builds none of them.**

### S1 ⛔ `preview=1` IS THE ONLY DOOR AND IT SURVIVES EXACTLY ONE CLICK

`5af00dc` gave `HouseGate` a preview button and it works. **But nothing in the product preserves the
query string once you are inside.** `page.tsx:66` drops it, so the first internal link ejects you
(§B4). `grep -rn "preview" src/` shows the same pattern will bite `/seo` and `/clerk` the moment either
has two internal links. **Either `preview` becomes a cookie/session flag rather than a query string, or
every gated route's internal hrefs must carry it.** Decide once, for all three House and Operator
surfaces.

### S2 ⛔ `scripts/provenance.mjs` STILL DOES NOT KNOW SMIL IS AN ANIMATION

`MECHANISMS` covers `@keyframes`, `animation:`, `<motion.*>` and the hooks. `<animate>`,
`<animateMotion>` and `<animateTransform>` are not on the list, so **rule 14 passes the one animation on
this tab that does not run.** `node scripts/provenance.mjs` returns zero findings for `FlowCanvas.tsx`.
Add the three SVG tags. *(Round two raised this; still open.)*

### S3 ⛔ `credits.ts` HAS NO `flows` METER AND `/premium` PUBLICLY DEFINES THE POOL WITHOUT ONE

`credits.ts:50-53` — `Meter` is `analyst | clerk`. `content.ts:748-777` — `METERING` generates only
those two. `/premium` renders **"Credits a month, for the Analyst and the Clerk together — you: 171"**.
Meanwhile `credits.ts:13-15` states that everything automatic spends from the same pool, `/flows`
asserts 103 credits of it and `/seo` prices a scan at 12. **Either `Meter` gains `flows` and `seo` and
`METERING` gains their rows, or both surfaces' spend figures are withdrawn.** Read by four tabs; this is
the largest single arithmetic contradiction I found. (§B10)

### S4 ⛔ A FLOW NEEDS A SWITCH, AND THE SWITCH NEEDS A CEILING

`flow.on` is a constant (`house.ts:197, 213`) and no control in the product changes it (R2-19). The
switch belongs to this tab but the **ceiling** is a credits concept read by four tabs. Switching on opens
one confirm carrying three figures and nothing else — `17 credits a run · ~510 a month at 07:00 daily ·
189 in the pool` — and **a monthly ceiling the member sets**, drawn on the ledger as a second line.
**Motion UI section to install: `motion://ui/react/pricing-usage-slider`** (draggable usage slider, live
animated price, tier breakpoints) — this is the control, already built, and a tab agent may not run
`npx shadcn@latest add @motion/<section>`.

### S5 ⛔ `scripts/contrast.mjs` DOES NOT FOLD ELEMENT OPACITY INTO THE FOREGROUND

`:71` skips only `opacity === 0`; `:90` reads `cs.color` raw. A string at `opacity: .8` is reported at
its **stated** ratio, never its painted one. **Four strings on this tab alone are affected and one fails
AA at 3.55:1** (§B7). The file's own header says a page is a set of elements painted on grounds, not a
set of strings — element opacity is the same class of error as the ancestor walk it already fixed. One
multiply against the resolved background before `lum()`.

### S6 ⛔ `Doorway` `StateDoor` STILL OWNS 776px AND 312px OF IT IS EMPTY

`Doorway.tsx:172` — `minHeight: calc(100dvh - var(--topbar) - 160px)`. `3208d15` improved this and it is
still, on `/flows` at 1440×900: **776px tall, 1300 wide, rightmost text at x 988 — 312px of empty
lavender down the full right edge — and the tab's object at `y 1101`.** Three tabs have now raised it
for three different `shape`s. It should be a prop with a floor, and `shape="state"` with four figures and
two ghost links does not need a viewport.

### S7 ⛔ A RULE FOR SURFACES WHOSE JOB IS TO CARRY OTHER SURFACES' HUES — SYSTEM-9 §③

SYSTEM-9 §③.1 gives a tab one free variable, its ground. **Flows breaks the assumption behind it:** its
whole argument is that a step wears the colour of the place it reaches into, so it carries **twelve
other surfaces' hues at once**. Amethyst under a rainbow is unreadable; neutral reads as no ground at
all (measured: `#ffffff` canvas on `#fbf9f7` paper = 1.02:1, the canvas has no visible edge).
**Proposed addition:** *when a surface's job is to carry other surfaces' hues, its ground goes neutral
one step (`--color-sunk`) and its own hue moves to the frame — the rule, the transport, the head.* This
governs `/flows`, and it governs the Wire's brick tags and the Analyst's references the same way.

### S8 · `SURFACE_HUE.onboarding` IS THE CONFIRM HUE, VERBATIM

`palette.ts:69` `{ #12b76a, #ddf6ea, #0a6e40 }` is identical to `STATE_HUE.verified` and
`STATE_HUE.settled`. SYSTEM-9 §②: *"Confirm green means one thing. It is never a general success colour
and never an accent."* Measured on this canvas as a node header **and** an edge stroke. It needs its own
hue. *(Round two raised it; still open.)*

### S9 · MOTION UI TO INSTALL, AND WHERE EACH GOES

| section | for | §  |
|---|---|---|
| `motion://ui/react/pricing-usage-slider` | the monthly ceiling on the switch | S4 |
| `motion://ui/react/nav-command-palette` | the searchable Add-a-step palette | ⑥ |

Both must be restyled to Pantara's palette, radii and three faces on arrival — `CLAUDE.md` §④.

### S10 · THE RAIL LIGHTS AS A RUN WALKS IT

`Nav.tsx` / `Shell.tsx`. Seconding round two's queued item, with one measurement behind it: this tab has
**15 anchors, 13 unique, and 2 that stay on the tab**, so the rail is the only place a member can see the
connection between a step's hue and the place it names. While a run executes, the rail tile for the
surface the current step reaches into carries that surface's `solid` for the length of that step, on the
same `useTime` clock. One shared change; `FlowCanvas.tsx:268`'s sentence made true.
