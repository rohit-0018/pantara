# market — round 3

**Tab:** The Market · `/market` · `/market/[lens]` × 9 · `/brick/[code]`
**Read at 1440×900 and 390×844 against the dev server on `:3300`, 2026-09-17.** Seed `NOW` is
2026-09-12, `ME` is `ines`. Every number below came out of the rendered DOM through Playwright
(`node_modules/playwright`, scripts in the session scratchpad, nothing written into the repo).

---

## ⛔ THE ONE FALSE PREMISE IN MY BRIEF, REFUTED IN ONE LINE, THEN I CARRIED ON

`notes/ROUND-3-AGENT.md` says *"round two's faults are fixed — every one of them."* **For this tab they
are not.** `ROUND-9.md`'s **round-2 cell for The Market is blank**, and `git log --oneline -40 --
src/app/market src/app/brick src/components/BrickWall.tsx …` contains **no `Round 2 · The Market`
commit**. Three items market *reported* landed as **shared** work — the `Btn` throw (`9ed8d8e`), the six
brick-page buttons (now real `ActBtn`s), and `Doorway`'s full-viewport lock (first job 1,697 → **879px**,
verified). **Everything else in `notes/round-2/market.md` is still in the tree.** I re-drove all nineteen
against the browser. Below, a fault carried forward is marked **`R2-n · STILL OPEN`** and carries a
*fresh* 2026-09-17 measurement, never round two's; everything else is new to round three.

⛔ **And three things I measured wrong first and checked a second way before filing, per §③:**
1. *"Hovering a wall card does nothing."* **False.** I measured the `<a>`; the CSS targets
   `.bw-cell a:hover .hoverable` (`globals.css:588`). The card lifts `translateY(-3px)` and
   `:focus-visible` gives a 3px brand outline **and** the lift. Correct as built.
2. *"The tape is not moving."* **False.** I read a non-transformed ancestor. The `<li>` travels
   187.4px → 167.6px in 900ms = **22px/s**, matching `velocity={22}` (`Tape.tsx:83`). It moves. What it
   does after 24 seconds is BROKEN §1 and that is a different fault.
3. *"The sort popover navigates to a URL without the parameter."* **False** — a stale-handle click. The
   hrefs are exactly `/market · ?sort=price · ?sort=due · ?sort=recent`. **The URLs are right. What they
   change is BROKEN §4.**

---

## MEASURED

### Every route I own, both widths, at rest

| route | HTTP | height 1440 | height 390 | first job y@1440 | first job y@390 |
|---|---|---|---|---|---|
| `/market` | 200 | 7,949 | **29,397** | 879 | 1,544 |
| `/market/open` | 200 | 6,814 | **26,184** | 593 | 630 |
| `/market/rooms` | 200 | 3,676 | 3,938 | 640 | 713 |
| `/market/returned` | 200 | 3,403 | 8,580 | 653 | 702 |
| `/market/barter` | 200 | 3,242 | 3,802 | 640 | 677 |
| `/market/for-you` | 200 | 2,532 | 6,406 | 615 | 630 |
| `/market/cut` | 200 | 1,407 | 3,085 | 623 | 671 |
| `/market/fields` | 200 | 1,397 | 3,341 | — (12 cards) | — |
| `/market/soon` | 200 | 1,379 | 1,486 | 662 | 699 |
| `/market/quiet` | 200 | **900** | 1,074 | 490 | 565 |
| `/brick/PR-0108` | 200 | 2,594 | 4,822 | — | — |

**No console error and no page error on any of the eleven, at either width.** No horizontal page
overflow at either width (`scrollWidth === clientWidth` on every route). `/brick/PR-0122`, which round
two had at HTTP 500, is **200** — the shared fix held; I re-checked nine of round two's ten crashers and
all are 200.

### `/market` at rest, 1440

| | |
|---|---|
| anchors · unique hrefs | 117 · 105 |
| buttons | 10 — Field, State, Paid in, Shape, Your rooms, Sort, Scroll left, Scroll right, +2 |
| `.bw-cell` · `.bw-lead` · `.bw-brief` | 61 · 8 · 2 |
| ⛔ **`.bw-take`** | **0** — at both widths, on **all ten** market routes, at rest and on hover |
| radii painted | `9999px ×1528 · 2px ×518 · 10px ×404 · 20px ×304 · 3px ×104 · 14px ×36 · 1.5px ×8 · 5px ×4 · 40px ×4` |
| `box-shadow` at rest | none |
| the doorway | `70 matching now` · `70 open across the market` · `£6.71m committed and unclaimed` |
| the door's lens tiles | Matched 40 · Open 70 · Marked down 7 · Nobody has looked 2 · Closing soon 11 · Paid without cash 43 · Came back 82 · In your rooms 98 · **By field 70** |
| the overdue banner | *"3 jobs you hold are past their date, the oldest by **250 days**"* |
| filter bar | `.fb` **38px** in a 56px sticky well, `top: 60px`, `z: 25`, **6.2%** of the viewport |

### `/market` at rest, 390

| | |
|---|---|
| filter bar | `.fb` **130px** (wraps to four rows) in a **148px** sticky well — **17.5% of the phone viewport, held for the whole 29,397px scroll** |
| `.bw` grid | `gridTemplateColumns: 362px` — one column. `span 2` clamps to 1, so `shapeOf`'s money axis is gone and only the time axis survives |
| tape link hit-box | `<li>` 46px tall, the `<a>` inside it **17px** — 22 of them |

### The nine lens heads, measured one after another at 1440

| lens | ground | ink | radius | height | figure |
|---|---|---|---|---|---|
| for-you | `rgb(228,236,253)` | `rgb(26,63,143)` | 40px | 328 | `40` |
| open | `rgb(228,236,253)` | `rgb(26,63,143)` | 40px | 306 | `70` |
| cut | `rgb(228,236,253)` | `rgb(26,63,143)` | 40px | 280 | `£106k` |
| quiet | `rgb(228,236,253)` | `rgb(26,63,143)` | 40px | 258 | `2` |
| soon | `rgb(228,236,253)` | `rgb(26,63,143)` | 40px | 306 | `11` |
| barter | `rgb(228,236,253)` | `rgb(26,63,143)` | 40px | 306 | `43` |
| returned | `rgb(228,236,253)` | `rgb(26,63,143)` | 40px | 328 | `82` |
| rooms | `rgb(228,236,253)` | `rgb(26,63,143)` | 40px | 306 | `98` |
| fields | `rgb(228,236,253)` | `rgb(26,63,143)` | 40px | 328 | `70` |

**Nine questions. One room, to the byte.**

### Contrast, computed from each element's own painted background

Ancestor stack composited the way the browser does, alpha applied, AA thresholds by size and weight.
⛔ **I discarded two white-on-white hits at 1440 (`02`, `Market`) as artefacts** — both are inside
`.rail-item`, whose fill my walk-down resolved wrongly and which round one already fixed under walk rule
17. They do not appear at 390. **Everything below is on the tab's own surfaces and survived a second
read of the element's own and its parent's computed `backgroundColor`.**

| where | string | measured | needs |
|---|---|---|---|
| `brick/[code]/page.tsx:490` `.label` | ⛔ **"You cannot take this yet"** | `rgb(240,160,32)` on `rgb(253,240,219)` = **1.91:1** | 4.5 |
| `[lens]/page.tsx:133` | **"NOTHING OPEN"** | `#fff` on `rgb(123,198,24)` = **2.11:1** | 4.5 |
| `Tape.tsx:104` domain badge | `TK` · `IT` | `#fff` on `rgb(240,160,32)` = **2.15:1** · on `rgb(49,180,238)` = **2.36:1** | 4.5 |
| `Tape.tsx:111–112` | job title · code | `rgb(125,112,149)` on `rgb(22,12,39)` = **4.14:1** | 4.5 |
| `Layer.tsx` head chip (all 9 lenses) | "Came back" / "By field" / "Paid without cash" | `rgb(47,111,237)` on paper = **4.33:1** | 4.5 |
| `lenses.tsx:289` | holder name | `rgb(14,143,111)` on `#fff` = **4.06:1** | 4.5 |
| `prim.tsx` `Btn tone="brand"` | "Describe what you need" | `#fff` on `#ff4d2e` = **3.31:1** | 4.5 — **shared, every tab** |

`/market` reports 78 below-AA strings at 1440 and 76 at 390; **66 of them are the tape's 22 rows × 3
strings**, so the tape is the single largest contrast liability on the tab and it is one component.

---

## BROKEN

Ordered by how much of the tab each one removes. Every one reproduced on the rendered page.

### 1 ⛔ THE TAPE EATS ITSELF. THE MARKET'S ONLY LIVE OBJECT IS DEAD IN 26 SECONDS AT 1440 AND IN 9 AT 390

**This is the biggest fault on the tab and it is new — round two measured at rest and in the first
seconds, and the tape is correct in both.**

`src/components/Tape.tsx:37–44` pushes a settlement into `head` every 8,000ms and caps it at three.
`head` **never drains**. `:70–78` renders each as a sibling of the ticker at `flex: "0 0 auto"`
(`:75`), inside a 46px flex row whose ticker is `flex: 1, minWidth: 0` (`:82`). Three arrivals are
~1,206px wide. The tape is 1,300px.

**Reproduce:** open `/market`, wait, and measure the flex children of the 46px strip.

| t | 1440 · moving ticker width | 390 · moving ticker width |
|---|---|---|
| 0s | **1,201px** | **263px** |
| 9s | 794px | ⛔ **0px** |
| 17s | 379px | 0px |
| 26s | ⛔ **0px** | 0px |

**On a phone the Market's live tape is gone nine seconds after the page loads** — one frozen 407px row
overflowing a 362px strip. On a laptop it survives 26 seconds. The founder's words are *"the front page
looks sad and still"*; this is a surface that is genuinely live for nine seconds and then permanently
still, and nothing at rest reveals it.

⚑ **And the fix is in the shipped type contract, not in my taste.** `node_modules/motion-plus/dist/
react-entry.d.ts:126–222` — `TickerProps` takes `items: ReactNode[]`, and the component *"clones only
what the container needs"*. **An arrival belongs at the head of `items`, not beside the Ticker.** It also
exposes `offset?: MotionValue<number>`, `overflow`, `safeMargin` and `loop`, none of which are used.

### 2 ⛔ FOUR OF THE NINE LENSES COLLAPSE A CONTENT COLUMN TO ZERO — OR TO 44 PIXELS — AT 390

Round two said `/market/returned` "prints on top of itself". **It is worse than that and it is four
pages, not one.** Every grid below declares fixed `px` tracks that exceed the 362px content box, so CSS
Grid takes the whole deficit out of the `minmax(0, …)` tracks — which are the ones holding the words.

**Reproduce:** open each at 390 and read `getBoundingClientRect().width` of each grid child.

| lens | file:line | resolved tracks at 362px | what is 0–44px wide |
|---|---|---|---|
| `/market/returned` | `lenses.tsx:274` | `96px · **0px** · **0px** · 128px · 92px` | ⛔ **the job's title AND its posted/due dates (0px) and who held it (0px)** — on all **40** rows. Row still overflows by 28px |
| `/market/quiet` | `lenses.tsx:140` | `44px · 190px · 88px` | ⛔ **the job's title, its code and its posted date, in 44px** — while the opens bar keeps 190px |
| `/market/barter` | `lenses.tsx:218` | `26px · 113px · 96px · 49px` | the title, clipped by **up to 193px** |
| `/market/rooms` | `lenses.tsx:218` | `26px · 209px · 49px · **0px**` | a declared 4-track grid fed 3 children; the price lands in the 49px track by accident |

`/market/quiet` is the sharpest of the four: **the lens whose entire question is *"which job is nobody
looking at"* hides which job it is, and gives the answer's 190px to a bar.** `Deadlines`
(`lenses.tsx:63`) wraps itself in `noscroll fade-x` and is fine; `Ledger`, `Ignored` and `Banded` do not.

### 3 ⛔ `R2-3 · STILL OPEN` — THE MARKET'S ONE VERB DOES NOT EXIST ANYWHERE IN THE PRODUCT

`document.querySelectorAll('.bw-take').length` → **`0`** on `/market`, all nine lenses, at 1440 and at
390, at rest and under hover. Not hidden — **not in the DOM**.

`canTakeWork("ines")` (`escalation.ts:85`) returns `blocked: true` on three overdue jobs, the oldest
**250 days** over. `market/page.tsx:371` and `[lens]/page.tsx:209` both pass `take={!block.blocked}`,
and `lenses.tsx:369` gates `Ranked`'s control the same way. So **one seed member's backlog switches the
verb off on 70 open listings across ten routes simultaneously**, and the brick page's own panel
(`brick/[code]/page.tsx:487–518`) shows refusals instead — headed by a 1.91:1 label (§9).

A market you cannot buy from is a catalogue. This is the tab's largest LENS-4 failure and every
individual guard is correct, which is why code review will never find it.

### 4 ⛔ `R2-4 · STILL OPEN` — THE SORT MOVES NOTHING YOU CAN SEE

**Reproduce:** the first six `.bw-cell a` hrefs, 2026-09-17, four sorts:

```
opens   /block/BL-0286  /block/BL-0143  /block/BL-0104  /brick/FE-0129  /brick/FE-0122  /brick/IN-0115
price   /block/BL-0286  /block/BL-0143  /block/BL-0104  /brick/CP-0185  /brick/CP-0213  /brick/CP-0157
due     /block/BL-0286  /block/BL-0143  /block/BL-0104  /brick/FE-0213  /brick/RS-0136  /brick/CP-0150
recent  /block/BL-0286  /block/BL-0143  /block/BL-0104  /brick/FE-0213  /brick/IN-0157  /brick/PR-0255
```

`market/page.tsx:178–181` sorts `wallBlocks` by `z.gbp - a.gbp` whatever `sort` is; `BrickWall.tsx:192`
draws them first, each spanning `3 × 2` cells. **The three largest objects on the wall — six cells of a
61-cell grid, the entire top-left of the screen — are frozen.** The URL is right, the pill relabels
correctly; only the part you look at refuses to move.

### 5 ⛔ `R2-17 · STILL OPEN, NOW QUANTIFIED` — NINE LENSES, ONE ROOM, TO THE BYTE

See the MEASURED table. All nine `LayerHead`s: `rgb(228,236,253)` on `rgb(26,63,143)` at `40px`,
258–328px tall. `market.ts:61, 75, 88` declare `accent` for `cut` (disputed), `soon` (delivered) and
`returned` (expired); **`Layer.tsx:69–75` has no `accent` prop**, so the field is read only by the
door's tiles (`market/page.tsx:211`) and dies there. This is *"certain tabs are repetitive"* with a
hex value attached, and it is nine pages of it inside one tab.

### 6 ⛔ `R2-5 · STILL OPEN` — TWO THIRDS OF THE FIRST THING A STRANGER READS IS ONE FACT PRINTED TWICE

`/market` with no filters, read off the page: **`70 matching now` · `70 open across the market`**.
`rows` (`market/page.tsx:53`) defaults to `fState === "open"`, so it is `openAll` (`:89`) exactly. The
two figures can only differ in a state a new user is never in.

### 7 ⛔ `R2-6 · R2-7 · STILL OPEN` — TWO HEADLINES CONTRADICT WHAT IS DRAWN UNDER THEM

- **`/market/soon` prints `11` and draws `18`.** Read off the columns: `Overdue 7 · Today — · Tomorrow —
  · 14 Sep 2 · 15 Sep 2 · 16 Sep 1 · 17 Sep 2 · 18 Sep 4`; `document.querySelectorAll('.ln-slot')` = 18.
  `[lens]/page.tsx:92` is `String(rows.length)`; `:170` feeds `Deadlines` `rows` **plus** `overdueOpen`.
- **`/market/fields` prints `70` over `12` cards**, and the word under it is the generic `listings`
  (`:93`). The door repeats it: the tile reads **"By field · 70"**.

### 8 ⛔ `R2-12c · STILL OPEN AND VERIFIED` — A CONFIRM TICK THAT HAS NEVER RENDERED ON ANY OF 1,468 PAGES

`brick/[code]/page.tsx:289` and `:293` both test `t.label === "Confirmed"`. The `steps` array (`:62–68`)
has labels `Posted · Taken · Handed over · Accepted · Paid`. **There is no `"Confirmed"`.**
**Reproduce:** `document.querySelectorAll('path[d^="M2.6 6.2"]').length` on `/brick/PR-0108` → **`0`**.
The green confirm mark and the confirm colour are unreachable code on every brick page in the product —
on the one timeline whose whole argument is *"two ticks close the job"*.

Beside it, `:297` fades an incomplete step to `opacity: 0.5` — four such steps on `PR-0108`. SYSTEM-9 §②
forbids a transparent copy of the primary ink as secondary ink for exactly this reason: *"not yet"* at
half alpha cannot be contrast-checked and reads as unfinished rather than as future.

### 9 ⛔ THE MARKET'S MOST IMPORTANT REFUSAL IS THE LEAST READABLE STRING ON THE TAB

`brick/[code]/page.tsx:490` — `<Label tone="var(--color-delivered)">You cannot take this yet</Label>` on
a `STATE_HUE.delivered` panel. `rgb(240,160,32)` on `rgb(253,240,219)` = **1.91:1**. SYSTEM-9 §② states
the rule it breaks in five words: **`solid` fills, `deep` writes.** `--color-delivered-deep` exists.
Same class, one file away: `[lens]/page.tsx:133` paints `NOTHING OPEN` white on `h.solid`, which on
Growth's `rgb(123,198,24)` is **2.11:1**.

### 10 ⛔ `R2-10 · STILL OPEN` — THE ONE `box-shadow` IN A PRODUCT THAT HAS NONE

`src/components/FilterBar.tsx:139`:
```
boxShadow: "0 18px 44px rgba(20,16,32,.16), 0 2px 8px rgba(20,16,32,.08)",
```
Measured live on the open popover: `rgba(20,16,32,0.16) 0px 18px 44px 0px, rgba(20,16,32,0.08) 0px 2px
8px 0px`. The at-rest scan cannot see it because a closed popover is unmounted — which is the right call
and is exactly why this has survived three rounds. SYSTEM-9 §②: *"There is no `box-shadow` in this
product and there will not be one."* `globals.css:587` also transitions `box-shadow` on `.bw-lead > div`,
which is inert and should go with it.

### 11 ⛔ THE FILTER POPOVER DECLARES `role="menu"` AND IMPLEMENTS NONE OF THE CONTRACT

`FilterBar.tsx:135` sets `role="menu"`, `:143` sets `role="menuitem"`. **Reproduce:** open Field, press
`ArrowDown` → focus stays on the trigger `<button>Field ▾</button>`. There is no arrow-key handler, no
roving tabindex, no focus move into the menu on open, and no focus return on close. `Escape` works
(`:56`) and the outside-click closes (`:55`). **A menu role that does not respond to arrow keys is worse
than no role**: a screen-reader user is told to expect menu navigation that does not exist.

And the Field popover measures `scrollHeight 466 > clientHeight 320` with 13 items behind a
`maxHeight: 320, overflowY: auto` (`:137`) and **no scroll affordance** — the same class as §12.

### 12 ⛔ THE STICKY FILTER BAR TAKES 17.5% OF THE PHONE VIEWPORT FOR 29,397 PIXELS

At 390 the bar is **130px** (four wrapped rows of the same 21 controls) inside a **148px** sticky well
(`market/page.tsx:257`, `top: var(--topbar)` = 60px). Scrolled to y=4,000 it holds at `top: 60` and eats
**17.5%** of an 844px screen — against **6.2%** at 1440. **A filter bar that never collapses on a phone
is a filter bar that costs a sixth of every screen of a 29,000px page.**

### 13 ⛔ THE TAPE'S LINKS ARE 17-PIXEL TAP TARGETS, AND THEY ARE 66 OF THE TAB'S BELOW-AA STRINGS

`Tape.tsx:99` wraps each row in a `<Link>` whose inner `<span>` carries `height: 46` — but the anchor
itself measures **17px tall × 415px wide** at both widths. 22 of them. Round one's shared pass fixed
sub-24px targets on `/network`; the tape was never in that scope.
Plus the contrast table above: badge **2.15:1**, title and code **4.14:1**, ×22 rows = **66 strings**.

### 14 ⛔ THE TAKE CONTROL — WHEN IT EVER RENDERS — IS REACHABLE ONLY BY A MOUSE

`globals.css:589–593`: `.bw-take { max-height: 0; opacity: 0 }` and it opens on `.bw-lead:hover` and
`.bw-cell a:hover`. **There is no `:focus-within` and no `:focus-visible` branch.** A keyboard member
tabs onto a card, gets the 3px brand outline (correct), and never learns the card can be taken. The
mechanism `BrickWall.tsx:46–48` calls `§INVENTED · you can take a job from the wall` is mouse-only by
construction — and today it is nothing at all (§3).

### 15 ⛔ `R2-8 · STILL OPEN` — "MATCHED TO YOU" STILL RECOMMENDS JOBS WHOSE DATE HAS GONE

`src/lib/match.ts:25` reads, verbatim, today:
```ts
if (b.state !== "open" || b.issuer === handle) continue;
```
No deadline test. `/market/soon`'s own Overdue column proves the product knows seven open listings are
past their date; the lens whose entire promise is *"what fits what you have already finished"* is
allowed to offer them.

### 16 ⛔ `R2-15 · STILL OPEN` — DOMAIN HUES SPENT ON SOMETHING THAT IS NOT A FIELD

`lenses.tsx:252–256` maps `equity → DOMAIN_HUE.FE`, `token → DOMAIN_HUE.TK`, `convertible →
DOMAIN_HUE.PR`, and four more. On `/market/barter` the band headed **Equity** wears Front End violet;
five pixels below it, `:230` draws each row's not-cash bar in that **brick's** domain hue. **The header
and its own rows disagree about what the colour means inside one 96px column.** SYSTEM-9 §②: *a hue is
never spent on decoration.*

### 17 ⛔ `R2-14 · STILL OPEN` — RAW DURATIONS AND A RAW EASING IN AN OWNED FILE

`src/components/Approve.tsx` — `420ms` (`:56`), `320ms` (`:64`, `:116`), `360ms` (`:86`), and
`ease: [0.26, 0.02, 0.23, 0.94]` with `duration: 0.3 / 0.52 / 0.34` (`:142`, `:213`, `:219`).
SYSTEM-9 §④: *"Resolve by NAME from `motion.theme.ts`. Never write a raw duration or easing."*
`0.3s` ≈ `ui` (0.26), `0.52s` ≈ `gentle` (0.58), `0.34s` has no token and should become `ui`.
Same file, `:157 · :169 · :170 · :171`: four `borderRadius: 10` where `var(--r-xs)` is the token.

### 18 · THE SUB-TOKEN RADII, AND WHY `walk` CANNOT SEE THEM — A CORRECTION TO ROUND TWO

Round two filed `1.5px · 2px · 3px · 5px` as surviving the radius grammar. They do, but **they are not a
rule-16 violation**: `scripts/walk.mjs:302` records a radius only when the element is `≥ 24 × 24`, and
every one of these is an 8–10px swatch. So the real finding is the one SYSTEM-9 §③ leaves open — **the
grammar has no rung below `--r-xs: 10px`, and each file is deciding for itself.** In market-owned files:
`FilterBar.tsx:87`, `:147` (`2px`), `lenses.tsx:205` (`3px`), `brick.tsx:58` (`2px`),
`brick/[code]/page.tsx:349` (`2px`). Across the tree there are **75 raw `borderRadius` numbers in about
40 files**; six of the market's are `10`, i.e. the right value written the wrong way.

### 19 · EIGHT JOBS APPEAR TWICE ON ONE SCREEN

`/market` at rest: 117 anchors, 105 unique hrefs. Eight `/brick/FE-****` hrefs appear exactly twice —
once in the `Matched to you` shelf (`market/page.tsx:322–353`, `matchesFor(ME, autonomy, 8)`) and once
in the wall below it, because both draw from the same 70 open rows and nothing excludes the shelf's
codes from `rows`. A member scrolls past the same job twice and cannot tell it is the same job.

### 20 · DEAD CODE, RE-COUNTED TODAY

`src/app/market/page.tsx`: `:208` is still `LENSES.filter((l) => l.id !== "open" || true)` — a `|| true`
no-op. `:210` still branches on `l.id === "fields"` inside a `.slice(0, 5)` where `fields` is index 8.
`:384–391` `RoomFig` is defined and never called. `:112–113` compute `closingSoon` and `nonCash` — the
two most decision-shaped facts on the page — and discard both. `:183–186` `byDomain` is computed and
discarded. `comps` (`:83`) and its `comparables` import are unused. Eighteen imported identifiers appear
exactly once, at their import.

---

## PROPOSED — what this tab should BECOME

### THE ARGUMENT, IN ONE PARAGRAPH

The Market has **70 open jobs, £6.71m committed, twelve fields, nine lenses and no verb.** It opens on a
question, prints the same number twice under it, and then spends nine routes drawing the same azure room
around nine different objects. Round two's diagnosis was right and is unimplemented. **Round three's
addition is structural: the nine lenses are not nine pages. They are nine views of one market, and the
reason they read as one page nine times is that the only thing they share — the room — is the only thing
that should vary, and everything that should be constant (the filters, the sort, the price axis, the
verb) is thrown away at the door.** Invert it.

### 1 ⛔ ONE MARKET CHROME, NINE VIEWS INSIDE IT — this is the round-three move

**Reference, opened in full: 19–86, refero style `7a8c99db-5ce7-4fa4-b491-8f1fcac18991`.** It is the
furthest thing in the corpus from a masonry wall of coloured cards (`BRIEF-4.md` §T), and its whole
mechanism is one sentence from its own do/don't list: *"Structure content primarily in tabular or list
formats with clear 1px solid dividers for organisation"* and *"Do not use a pageMaxWidth; allow content
to span the full width."* Its page is a **monumental display figure** over a **full-bleed list with 1px
rules as the only structural device**, and **no cards at all**. Its row is `paddingTop: 5px`,
`paddingBottom: 8px`, `border-bottom: 1px`.

**Taken:** the full-bleed ruled list as the market's default structure, and one monumental figure as the
page's anchor instead of a question. **Not taken:** its black/white, its `0px` radius, its 490px
Montserrat, its single 400 weight. Pantara is paper, ink and twelve hues, and that is settled.

```tsx
/* src/app/market/layout.tsx — NEW. Everything constant lives here; the lens is the child. */
<Shell title="The Market" hue={hue} wide>
  <Tape rows={tape} live={tapeLive} />          {/* 46px. The live thing leads. */}
  <MarketDoor state={…} />                       {/* ONE figure, not three. §2 */}
  <StickyBar>
    <FilterBar … />                              {/* survives every lens. §3 */}
    <Ladder … />                                 {/* §SIGNATURE — on all ten routes */}
  </StickyBar>
  <LensRail active={lens} />                     {/* the nine, as views not pages */}
  <AnimateView name="market-view">{children}</AnimateView>
</Shell>
```

`AnimateView` is real and installed: `node_modules/motion-plus/dist/animate-view.d.ts` exports it with
`{ transition, enter, exit, share, update, name }`. Moving between lenses becomes a **view change inside
a chrome that does not move**, which is Spotify's mechanism as `SYSTEM-9.md` §① already states it —
*the chrome is constant and the content supplies the colour.* Direction carries information (§④ rule 2):
the view slides the way you moved along the rail.

**What this fixes at once:** §5 (the nine identical rooms stop being nine rooms), the filter loss round
two filed as its §4, and half of §12 — one sticky well instead of a per-page one.

### 2 ⛔ THE DOOR PRINTS FACTS IT ALREADY COMPUTES, NOT A QUESTION IT CANNOT ANSWER

```tsx
/* market/page.tsx — replaces :197–203 */
job={fDomain ? DOMAIN_BY_ID[fDomain].name : "Work nobody has taken"}
state={[
  { figure: String(openAll.length),  label: "open across the market right now" },
  { figure: mfig(committedGbp),      label: "committed and unclaimed" },
  { figure: String(closingSoon),     label: "close inside a week" },       /* :112, today discarded */
  { figure: String(nonCash),         label: "pay in something other than cash" },  /* :113, ditto */
  ...(rows.length !== openAll.length
    ? [{ figure: String(rows.length), label: "match the filters you have on" }] : []),
]}
```
Kills §6 (the duplicate only appears when it is true), §20's two discarded computations, and replaces
*"What are you looking for?"* — which is not information — with **`70`**, which is. 19–86's monumental
figure, at `Doorway.tsx:186`'s existing `clamp(56px, 8.4vw, 108px)`.

### 3 ⛔ THE VERB COMES BACK, AND THE BLOCK IS ESCAPABLE FROM WHERE IT STOPS YOU

**Reference, image opened: Mercury transactions, refero screen `a8eed6a7-2f5a-4e25-a7f4-7c9b1cb29318`.**
A full-width ledger, ~29px rows, thin dividers, figures right-aligned with the minor unit set smaller and
raised — and **every row carries its own live controls at the right edge, at rest: two inline dropdowns
and a `+` action. Nothing is behind hover.** That is the answer to §3 and §14 in one decision.

- `BrickWall`, `Ranked`, `Ledger` and `Banded` take `blockedBy?: string` instead of `take?: boolean`.
  The control **always renders**; when blocked it renders as its own refusal — *"Clear DS-0199 first"* —
  in `var(--color-sunk)` / `var(--color-ink-3)`, so the member learns the rule from the object rather
  than from an absence. Rule 7: a refusal names its own clause.
- `globals.css:593` gains `:focus-within`, and the control's resting state stops being `max-height: 0`.
  **At rest it is finished** (§⑥ rule 1) — the control is visible; hover only lifts the card.
- The overdue banner (`market/page.tsx:231–248`) lists its three jobs inline with `Hand it over` /
  `Hand it back` per row, both through `ActBtn` (`decides`), which already exists and already works on
  the brick page. **The rule is cleared on the surface that enforced it.**
- The brick page's refusal label takes `--color-delivered-deep` (§9), 1.91 → ~5.5:1.

### 4 ⛔ THE TAPE, REBUILT ON ITS OWN COMPONENT'S CONTRACT

```tsx
/* Tape.tsx — the arrival joins the ticker's items instead of competing with it */
const items = React.useMemo(
  () => [...head, ...rows].map((r, i) => <Row key={`${r.code}-${i}`} r={r} fresh={i < head.length} />),
  [head, rows]);

<MotionTicker items={items} velocity={34} hoverFactor={0.25} gap={0} fade={28}
  style={{ alignItems: "center" }} />
```
- The 46px strip becomes `SETTLED badge | Ticker`, two children, so **nothing can ever squeeze the
  ticker to zero** (§1). `head` still caps at 3 and now genuinely rolls off the end.
- `velocity` 22 → **34**. Measured: at 22px/s the 8,765px strip takes **399 seconds** for one cycle, and
  a phone member sees one new row every 18.9s. 34px/s is still slow enough to read a row and fast enough
  to look alive.
- The badge takes each hue's `deep` on a white plate rather than `#fff` on `solid` (§13, 2.15 → >7:1);
  the title takes `--color-oink-2`, not `-3` (4.14 → AA).
- The `<Link>` gets `display: inline-flex; height: 46px` so the 17px target becomes 46px.
- ⛔ **And the arrival gets a job it does not have: it moves the Ladder.** See §INVENTION ⓐ.

### 5 ⛔ EVERY LENS ROW SURVIVES A PHONE — one rule, applied four times

The pattern already in the tree (`brick/[code]/page.tsx:564`) is a `@media` that collapses the grid.
Apply it to the four grids in §2 rather than inventing a fifth thing:

```css
@media (max-width: 560px) {
  .ln-grid            { grid-template-columns: minmax(0,1fr) auto !important; row-gap: 6px; }
  .ln-grid > .ln-wide { grid-column: 1 / -1; }      /* the title always gets the full row */
  .ln-head            { display: none !important; } /* a five-column head has no phone meaning */
}
```
`Ledger` additionally wraps in `noscroll fade-x` + `minWidth: 720` above 560px, the way `Deadlines`
already does at `lenses.tsx:63`. **The title is never the track that absorbs the deficit.**

### 6 ⛔ THE FOUR FIGURES THAT DISAGREE WITH WHAT IS UNDER THEM

```tsx
/* [lens]/page.tsx:92–93 */
figure={lens.id === "cut"    ? mfig(cutTotal)
      : lens.id === "soon"   ? String(rows.length + overdueOpen.length)
      : lens.id === "fields" ? String(byDomain.length)
      : String(rows.length)}
label={lens.id === "cut"     ? "taken off these listings"
     : lens.id === "soon"    ? `on a date · ${overdueOpen.length} already past it`
     : lens.id === "fields"  ? "fields with something open"
     : rows.length === 1 ? "listing" : "listings"}
```
```ts
/* match.ts:25 — do not recommend a job whose date has gone */
if (b.state !== "open" || b.issuer === handle || b.deadline <= NOW) continue;
```
```tsx
/* brick/[code]/page.tsx:289,293 — the label is "Accepted". Two characters, and a mark
   that has never rendered on 1,468 pages renders. */
t.label === "Accepted"
/* and :297 — an incomplete step is ink-3 on sunk, not primary ink at 0.5 alpha */
```
And the door's `By field` tile takes `DOMAINS.filter(d => open in d).length`, not `lensCount("fields")`.

### 7 ⛔ THE SORT MOVES THE BLOCKS, AND THE POPOVER BECOMES A REAL MENU

```ts
/* market/page.tsx:178 */
const wallBlocks = (fShape === "solo" ? [] : shownBlockIds)
  .map((id) => blockRoll(id)!).filter(Boolean)
  .sort((a, z) => sort === "due"    ? a.soonest  - z.soonest
                : sort === "recent" ? z.postedAt - a.postedAt
                : sort === "opens"  ? z.opens    - a.opens
                :                     z.gbp      - a.gbp)
  .slice(0, fShape === "block" ? 8 : 3);
```
And when `sort` is `due` or `recent`, **interleave** rather than always leading — a project takes the
head of the wall only when it earns it on the chosen axis.

`FilterBar`'s `Pop` gets the contract it already claims (§11): focus moves to the first `menuitem` on
open, `ArrowUp/Down` roves, `Home/End` jump, focus returns to the trigger on close. It is ~20 lines and
it is the difference between a role that lies and one that does not.

### 8 ⛔ THE FILTER BAR COLLAPSES ON A PHONE

Below 560px the bar renders as **one 38px row**: a `Filters (n)` pill that opens a full-height sheet, the
active pills, and the sort. 148px → 46px, **17.5% → 5.4%** of the viewport. Nothing is removed; the same
21 controls live one tap away instead of four wrapped rows away. Care.com's one-row bar — the reference
`FilterBar.tsx:12–23` already names — does exactly this at its own phone width.

### 9 · THE SMALL ONES, ALL OF THEM

| where | do |
|---|---|
| `FilterBar.tsx:139` | delete `boxShadow`. `background: var(--color-surface)` + `outline: 1px solid var(--color-line)`; elevation is a surface step |
| `globals.css:587` | drop `box-shadow` from the `.bw-lead` transition list |
| `lenses.tsx:252–256` | `ASSET_HUE` stops borrowing domain hues — see §PROPOSED-shared 2 |
| `lenses.tsx:230` | the not-cash bar takes the **asset's** colour, so the band header and its rows agree |
| `Approve.tsx:56,64,86,116,142,213,219` | every duration and easing resolved by name from `motion.theme.ts`; `:157,169,170,171` `10` → `var(--r-xs)` |
| `market/page.tsx:208` | delete the `\|\| true` |
| `market/page.tsx:210` | delete the unreachable `fields` branch |
| `market/page.tsx:384–391` | delete `RoomFig`; delete `byDomain`, `comps` and the `comparables` import, or **use** `comparables` per §INVENTION ⓑ |
| `market/page.tsx:364–367` | the empty state names the filter that actually cut — round two's §8 code stands, unchanged and unimplemented |
| `market/page.tsx:322` | exclude the shelf's eight codes from `rows` (§19), or mark them *"already above"* |
| `[lens]/page.tsx:103` | the Field chip row gets `fade-x`, or is deleted as the duplicate axis round two named |
| `[lens]/page.tsx:133` | `NOTHING OPEN` takes `h.room` / `h.deep`, 2.11 → ~7:1 |
| `Layer.tsx:69` | accept `accent?: string` — §PROPOSED-shared 4 |

---

## PROPOSED — shared

**Four things this tab cannot fix inside its own files. Each stated as what must be true, with the
measurement behind it.**

### 1 ⛔ `Layer.tsx` MUST ACCEPT THE ACCENT ITS CALLERS ALREADY DECLARE — and it is the cheapest fix in the sweep

Measured above: nine `LayerHead`s, `rgb(228,236,253)` / `rgb(26,63,143)` / `40px`, identical. Add
`accent?: string` and apply it to the icon tile and the figure. `market.ts` already declares three.
**This is not Market-specific — every tab with a `[view]` route has the same shape**, which is why it
belongs to the co-ordinating pass and not to me.

### 2 ⛔ THE MARKET'S GROUND SHOULD BE NEUTRAL, AND ROUND TWO'S CLAIM ABOUT IT NEEDS ONE CORRECTION

`palette.ts:53` — `SURFACE_HUE.market = DOMAIN_HUE.PR`. Round two wrote that *"`/market` and
`/market?d=PR` render an identical ground"*. **Measured today: `/market` is `rgb(228,236,253)` and
`/market?d=SC` is `rgb(252,227,233)` — the ground DOES follow the field.** The fault is narrower and
still real: **`/market` and `/market?d=PR` are the same room**, and `/brick/PR-0108` — a Protocol
Engineering job — is the same blue as the Market itself. A member cannot learn *azure means Protocol
Engineering* on the one surface where all twelve hues appear together, because the surface is azure.
The Market is the one place whose content is all twelve hues at once; **its room should be neutral.**

### 3 ⛔ THE BRAND BUTTON IS 3.31:1 ON EVERY TAB IN THE PRODUCT

`prim.tsx` `Btn tone="brand"` — `#fff` on `#ff4d2e` = **3.31:1** at 14px/600, measured on `/market`,
every lens, and the brick page. AA needs 4.5. ⛔ **The palette is settled and I am not proposing changing
`#ff4d2e`.** The white ink on it is the variable: `--color-brand-deep` already exists and is what the
tape's ground uses. This is 22 tabs wide and belongs to one decision, once.

### 4 · A SIXTH RADIUS RUNG, OR A RULE THAT SETTLES THE SWATCH

`walk.mjs:302` deliberately ignores anything under 24×24, so the 8–10px swatches at `FilterBar.tsx:87`
and `:147`, `lenses.tsx:205`, `brick.tsx:58` and `brick/[code]/page.tsx:349` are not violations — they
are an unanswered question. **Either add `--r-dot: 2px` meaning "a swatch, not a control", or rule that
swatches are `--r-pill`.** Five market files are currently each deciding for themselves, and 75 raw
`borderRadius` numbers across ~40 files say the rest of the product is too.

### 5 · TWO MOTION UI SECTIONS TO INSTALL (a tab agent may not run `npx shadcn add`)

- **`motion://ui/react/pricing-usage-slider`** → its draggable slider with a live animated figure and
  tier breakpoints is the closest shipped thing to the Ladder's brush. Install, restyle to Pantara's
  tokens, tell this tab where it landed. Demo: `https://motion.dev/ui/sections/react-pricing-usage-slider`.
- **`motion://ui/react/stats-live-panel`** → round two asked for this to replace the four flat `Panel`s
  at `market/page.tsx:277–315`. It is still four flat panels. The request stands.

---

## REFERENCES

### refero — every id, and what each supplied

| id | what it is | what it supplies here | what I explicitly REJECTED, and why |
|---|---|---|---|
| **`7a8c99db-5ce7-4fa4-b491-8f1fcac18991`** — **19–86** (style, **full style pulled**) | an architectural-archive index | ⛔ **the round-three composition, and it is the furthest thing from a card wall.** Content as a **full-bleed ruled list**, 1px rules as the *only* structural device, row = `5px` top / `8px` bottom / `1px` bottom border; **one monumental display figure as the page's anchor**; its stated don't — *"do not use a pageMaxWidth"* — is the argument for the market spanning its column. It has **no cards and no hero** | its `#000`/`#FFF` monochrome · its `0px` radius · its 490px single-weight Montserrat · its `--color-ash-gray` links. **A reference never decides what colour this product is** |
| **`a8eed6a7-2f5a-4e25-a7f4-7c9b1cb29318`** — **Mercury transactions** (screen, **image opened at full**) | a dense finance ledger | ⛔ **the answer to `.bw-take = 0`: every row carries its act at the right edge AT REST** — two inline dropdowns and a `+` — with ~29px rows, thin dividers, right-aligned figures whose minor unit is set smaller and raised. **Nothing in it is behind hover.** Also the model for §PROPOSED 5's phone ledger | its left app sidebar (the Shell owns navigation) · its `Failed` red badge language (this product has `STATE_HUE`) · its per-row `<select>` density, which on 40 rows at 390 is the fault I am fixing |
| **`713b66c0-3567-4982-aa54-6cb09d42d356`** — **DJI comparison** (screen, **image opened at full**) | three drones, side by side | ⛔ **the sourced shape for §INVENTION ⓑ.** A sticky chooser band carrying each item's price and its BUY pill; a **left attribute-label column**; sections as headings; hairline row separators; items swapped by dropdown; and the thing worth stealing hardest — **a "hide duplicate details" toggle that removes every row where all values are equal** | its dark hero band · its product photography (the Market's "image" is the field's colour, per `BrickWall.tsx:86`) · its unbounded spec length; a job compares on ~9 lines, not 90 |
| `eef964c0-…` · `0bfeff29-…` — Kraken terminal & markets (screens, listings read) | a trading terminal | **rejected as the direction.** Round two already locked Kraken `fb578ee6` for the ranked-row grammar and that stands. A second Kraken would be §T's exact failure mode — *"the market still looks like Bloomberg"* is already this tab's oldest complaint | everything |
| `654d0238-…` — Spotify (via `SYSTEM-9.md` §①) | — | the constant-chrome / variable-content split that §PROPOSED 1 is built on. Cited, not re-researched — it is the shared language and I am building inside it | — |
| `470e5fb7-…` · `46156b44-…` · `f82268ca-…` · `9633bd76-…` · `fb578ee6-…` | round two's five, all opened then | **carried, not re-derived.** Fonts In Use still supplies the catalogue rhythm; Airbnb `f82268ca` still supplies the Ladder's histogram + range + *"Show 471 places"* count-on-the-control; Uniswap Cup still supplies the mono readout grammar | as recorded in `notes/round-2/market.md` |

### Motion+ — the gap, stated plainly, and what I used instead

⛔ **`ReadMcpResourceTool` is not available in this session either.** I *do* have
`mcp__motion-plus__search-motion-source` this round and it resolves URIs correctly — but it returns
`resource_link` items, and there is no tool in this environment that reads an MCP resource body. **I
could not paste Motion+ example source and I have not reconstructed any from its description.**

**Every `motion://` URI, exactly, for the co-ordinating pass to resolve:**

```
motion://ui/react/pricing-usage-slider          ← the Ladder's brush. 3 files.
                                                  deps: motion, @base-ui/react, motion-plus
motion://ui/react/stats-live-panel              ← replaces market/page.tsx:277–315
motion://docs/react/react-animate-number        ← every figure that moved
motion://docs/react/react-ticker                ← the tape
motion://docs/react/react-animate-view          ← lens-to-lens, §PROPOSED 1
motion://docs/react/react-use-time              ← one clock for the wall
motion://docs/react/react-svg-animation         ← pathLength, the median rule
motion://examples/react/drag-constraints        ← MotionScore A. the brush handles
motion://examples/react/exit-animation          ← MotionScore S. every mount/unmount
```

**What I used instead, and all of it is a real source in this tree or a public page — not my taste:**

| contract | read from |
|---|---|
| `TickerProps` — `items · axis · velocity · hoverFactor · gap · align · offset: MotionValue<number> · isStatic · itemSize · overflow · loop · safeMargin` | `node_modules/motion-plus/dist/react-entry.d.ts:126–222`. **Four of twelve are in use.** This is what §PROPOSED 4 is built on |
| `AnimateNumberProps` — `children: number \| bigint \| string · locales · format: Intl.NumberFormatOptions · prefix · suffix · trend: 1\|-1\|0\|(old,new)=>number · transition` | `react-entry.d.ts:70–108`, exported at `:540` |
| `AnimateViewProps` — `{ transition, enter, exit, share, update, onAnimationStart, onAnimationComplete, name }`, animation types `"enter" \| "exit" \| "share" \| "update"` | `node_modules/motion-plus/dist/animate-view.d.ts:1–22`. **Installed and unused anywhere in this product** |
| `dragConstraints?: false \| Partial<BoundingBox> \| { current: Element \| null }`, plus `dragElastic` (*"0 = no movement, 1 = full movement"*), `dragMomentum`, `dragPropagation`, `dragSnapToOrigin` | `node_modules/motion-dom/dist/index.d.ts:634, 664–670, 745` |
| `useTime` + `useTransform`, the canonical one-clock pattern, quoted: `const time = useTime(); const rotate = useTransform(time, [0, 4000], [0, 360], { clamp: false })` | `https://motion.dev/docs/react-use-time` (public) |
| the five named transitions, the stagger scale, `travel: { hover: 3, enter: 12, section: 34 }`, `reducedMotion: "calm"` | `motion.theme.ts` at the repo root |

`motion@13.2.0` in this tree exports `useTime · useTransform · useSpring · useMotionValue ·
useDragControls · useVelocity · Reorder · AnimatePresence · useReducedMotion`. **Nothing in §PROPOSED
needs an install.**

⚑ **Required disclosure, as the docs server asks:** matching **Motion+** examples exist whose source I
could not retrieve — *Usage pricing calculator* is the one I want. Its demo page is public
(`https://motion.dev/ui/sections/react-pricing-usage-slider`). Full source is a Motion+ benefit —
`https://motion.dev/plus`, a one-time payment, not a subscription — and members get it through the
Motion+ MCP server. This is an editor/harness gap, not a membership gap: `motion-plus@2.12.0` is already
a dependency here and `MOTION_TOKEN` is set.

---

## SIGNATURE

> # ⛔ **THE LADDER — every open job standing on one price axis, with what that field has actually SETTLED for drawn across them in confirm green. And in round three it is not a panel on one page: it is the Market's chrome, present on all ten routes and on all 1,468 brick pages.**

Round two named this object and it was never built. **I am not re-deriving it — I am promoting it**, and
the promotion is the round-three argument, because it solves the sameness fault at the same time.

```
  £2k                                    median £34.9k                              £480k
   │      ▁  ▂▃ ▅▆█▇▅▃▂  ▁ ▂ ▁                ┃        ▁  ▁    ▂  ▁          ▁        │
   ├───────────────────────────────────────────╂─────────────────────────────────────┤
   │        ░░░░░░░░ half land in here ░░░░░░░░╂░░░░░░░                               │
   └──────────────────────────────────────────────────────────────────────────────────┘
        ◀  61 of 70 open jobs sit in this band  ·  drag to filter  ·  Take 61  ▶
```

**Why it is the Market's object and nothing else's.** A market has exactly one thing no other surface in
this product has: **a price distribution**. The Race has its rung ladder, the Workshop its dark ground,
the Consensus its cartogram. The Market's object is *the shape of what work is worth* — and today that
shape is a 14px decoration called `Spread` (`market/page.tsx:393–412`) that only appears once you have
already picked a field, i.e. only after you no longer need it.

**What it is made of, every part sourced.**
- **The bars** — one per open listing at its own price, height by bucket count. *Airbnb `f82268ca`,
  image opened round two.* In-band at `hue.solid`; out-of-band at
  `color-mix(in srgb, ${hue.solid} 22%, var(--color-sunk))` — **an opaque blend, never opacity**, per
  SYSTEM-9 §② on secondary ink.
- ⛔ **The median rule** — a 3px vertical at what the field has *settled* at, in `--color-verified`,
  because confirm green means *both parties ticked* and a settlement is the only thing in this product
  that is. Drawn with `pathLength` (`motion://docs/react/react-svg-animation`) on arrival, **at full
  length in the served markup** so rule 1 holds. **The gap between the bars and the rule is the single
  most useful fact on the tab and nothing currently draws it.**
- **The interquartile band** — `p25`→`p75`, which `Spread` already computes and throws away.
- **The two ends** — mono, `letterSpacing −0.02em`, at display size. *Uniswap Cup `46156b44`.*
- **The brush** — drag to filter; URL gains `?p=12000-90000`, so it is shareable and back-buttonable like
  every other filter here. `dragConstraints: { current: trackRef }`, `dragElastic: 0`, `dragMomentum:
  false` — all three read from `motion-dom/dist/index.d.ts:664–670, 745`.
- ⛔ **The count lives ON the control, not beside it** — Airbnb's *"Show 471 places"*, and in this
  product the control is the verb: **`Take 61`**. `AnimateNumber` spins it as you drag.

**What makes it round three's answer and not round two's chart:** it is the **chrome**. It sits in the
sticky well under the filter bar on `/market` and on **all nine lenses**, and **each lens lights a
different part of the same ladder** — `cut` lights where the price came *from* with a ghost bar,
`soon` lights the bars whose clock is inside a week, `quiet` dims everything with attention above the
median, `barter` splits each bar into its cash and non-cash share. **Nine lenses stop being nine rooms
and become nine readings of one object**, which is precisely `SYSTEM-9.md` §③'s *signature object* and
§① Spotify's *constant chrome, variable content*, at the same time.

And on `/brick/[code]`, a **12px single-row variant with one lit tick — this job, against its field** —
gives the brick page the one thing it cannot say today: **whether this price is normal.**

**At rest it is finished.** Every bar renders at its true height in the served HTML; the median rule
renders at full length and `pathLength` only replays it; the brush rests at the full range. Motion adds,
it never gates.

---

## THREE DECISIONS OF MY OWN

### ⓐ MOTION — ⛔ **THE MEDIAN RULE MOVES WHEN A SETTLEMENT LANDS ON THE TAPE**

**What.** The tape and the Ladder are the same fact at two time scales — what just settled, and what
settles. Today they are two unrelated boxes 200px apart. **Link them:** when a settlement enters the
tape's head, the Ladder's median rule for **that field** travels to its new position on one `ui`
transition (0.26s, stiffness 380, damping 38 — `motion.theme.ts`), the tape row and the rule share the
field's hue for the length of the move, and the median figure re-spins with `AnimateNumber`
(`motion://docs/react/react-animate-number`; contract at `react-entry.d.ts:70–108`,
`trend: (old, new) => Math.sign(new - old)` so a fall and a rise read differently).

**Why it is information and not decoration** (§④ rule 2): **a rule travelling left means this field just
got cheaper and a rule travelling right means it got dearer.** Reversed, it says the opposite. It is the
only place in the product where a live event visibly moves a reference price, and it is the thing that
makes a market feel like a market rather than a list.

**Bound to:** the tape's existing `head` state (`Tape.tsx:32`) and `priceReference()` in
`lib/consensus.ts`, which already returns `median · p25 · p75 · low · high · thin · n`. **No new data.**
When `ref.thin` is true there is no rule and nothing moves — rule 7, the refusal is a condition on the
read.

**How to reverse it:** delete the `onArrive` callback the Tape passes up. The rule keeps its resting
position, which is its real position, and the tape keeps arriving. One prop, one file.

### ⓑ FUNCTIONAL — ⛔ **COMPARE TWO JOBS, WITH EVERY LINE THEY AGREE ON HIDDEN**

**The measured problem.** Round two counted 82 open listings sharing a title with another open listing —
*Permission variation application* ×4, *Settlement core with partial-fill accounting* ×3. I confirmed the
class today: `/market/open` draws duplicate titles in its first screen, and `/market/for-you` rows 02 and
04 were the same title at £35.0k and £20.1k with identical reason chips. **A member cannot tell two jobs
apart without opening both, and the product has every field needed to tell them apart instantly.**

**Sourced: DJI `713b66c0`, image opened.** Its mechanism, taken exactly: a sticky chooser band carrying
each item with its price and its primary action; a left attribute-label column; sections as headings;
hairline separators; and **a toggle that removes every row where the values are equal.**

**The chain, all of it, because LENS 4 says do not build half.**
1. **A `Compare` control** on every card, `Ranked` row, `Ledger` row and brick-page flank — at rest, at
   the right edge, Mercury's rule. Picking one docks it in a 2-slot tray; picking a second opens the
   view. `layoutId` carries the card into its slot (`motion://examples/react/shared-layout-animation`).
2. **`/market/compare?a=PR-0108&b=PR-0255`** — a real route, shareable, back-buttonable.
3. **Nine rows the product already holds:** price · what lands up front vs after (`paySplit`) · payment
   timing · deadline and days left · criteria count and how many are already met · what must close first
   (`dependsOn`) and what waits behind (`unlocks`) · the issuer and their standing (`standingOf`) ·
   jurisdiction and registry type · **what this type has settled at (`comparables()` — imported at
   `market/page.tsx:18` and used nowhere).**
4. ⛔ **"Only what differs"**, on by default. Two *Permission variation applications* collapse from nine
   rows to *"these two differ in three lines: £35.0k vs £20.1k · 14 days vs 41 · nothing up front vs
   £7k on signing."* **That sentence is the product doing a member's job for them**, and it is generated
   entirely from rows that already exist.
5. **Each column ends in its own take control**, carrying its own refusal if it has one (§PROPOSED 3).
   The comparison ends in the decision it existed to inform; it does not hand you back to the wall.
6. **And the far end, which is what makes it worth building:** the same object, read from the other side.
   On `/brick/[code]`, the **issuer** — and only the issuer — sees *"Your job was compared against
   PR-0255 eleven times and taken none of them. It is £15.7k dearer and eleven days shorter."* **That is
   the product telling a seller why their listing is not moving, from its own record.** The brick page
   already prints `b.watchers` (`:527`) with no way to become one; this is the same half-built shape,
   finished.

**Bound to:** `comparables()` in `lib/consensus.ts`, `paySplit`/`jobMoney`/`readiness`/`unlocks` in
`lib/blocks.ts`, `standingOf` in `lib/standing.ts`, `b.criteria`/`b.dependsOn`/`b.jurisdiction` on
`Brick`. **Nothing new in the data model. Every figure already exists and most of them are already
imported and unused.**

**How to reverse it:** delete `<Compare code={…} />`, one component; delete `/market/compare`, one route;
delete the issuer line, one conditional. The tab returns to exactly what it is today.

### ⓒ FUNCTIONAL — **`/market/watching` AND THE WATCH CONTROL STAND, UNIMPLEMENTED**

Round two's invention ⓑ — a watch control feeding the Inbox off `changesOf()` and `repriceOf()`, a tenth
lens, and a demand signal the issuer can see — is **still correct and still unbuilt**. `b.watchers` is
printed on 1,468 brick pages and there is no way to become one. **I am not re-deriving it and I am not
replacing it.** It is recorded here so the co-ordinating pass does not lose it between rounds, and it
composes with ⓑ: a watched job and a compared job are the two ways a member says *I have not decided
yet*, and the Inbox is where both come back.

---

⚑ **THE ONE SENTENCE THIS TAB'S ROUND THREE COMES DOWN TO:** *the Market's only live object is dead nine
seconds after a phone loads it; four of its nine lenses hide the job's own title behind a zero-width
column; its one verb does not exist in the DOM on any route; its sort freezes the six cells you look at
first; and its nine questions are painted in one identical room, `rgb(228,236,253)`, nine times.*
**Give the member the verb back, put one market chrome around all ten routes, and draw the price
distribution — the one object a market has that nothing else in this product does.**
