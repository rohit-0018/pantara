# premium — round 3

Route `/premium`. Files owned: `src/app/premium/page.tsx` · `src/components/Tiers.tsx` ·
`src/components/Frames.tsx` · `src/lib/pricing.ts` · `src/lib/progression.ts`.
Also read and owned by nothing: `src/components/Switch.tsx`, `src/components/Frame.tsx`,
`src/lib/frames.ts` — still absent from **both** columns of `ROUTES.md`'s premium row
(`ROUTES.md:150-151`). Round two raised `Switch.tsx`; it has not been assigned. Re-filed under
`PROPOSED — shared`, because the file carrying the only two purchase buttons in the product has no owner.

⛔ **SOURCE STATUS, IN ONE LINE (rule 1b).** This session has **no `ReadMcpResourceTool`** — confirmed
twice (`ToolSearch "select:ReadMcpResourceTool"` → no match; `ToolSearch "read mcp resource uri
resources/read"` → returns firecrawl/playwright/WebFetch only). So `motion://` URIs are **named exactly
and not paraphrased**. refero is fully reachable and every style below was retrieved in full and every
screen image was opened. **Where I quote animation code it is the real installed
`motion-plus@2.12.0` API surface read out of `node_modules`, cited by file and line — not invented.**

⚑ **Method note.** The shared Playwright MCP browser is being tab-switched by the other twenty-one
agents mid-call (my first `browser_evaluate` on `/premium` returned `/societies`), and the shared
scratchpad directory is shared across all twenty-two agents — my first results file was overwritten by
another tab's. **Everything below was measured in a private Chromium launched from the repo's own
`node_modules/playwright`, in per-width contexts, writing to a per-process directory.** Nothing was
written into the repo except this file.

---

## MEASURED

*Chromium via the repo's own `playwright`, `http://localhost:3300/premium`, `networkidle` + 1.5s,
`reducedMotion: no-preference` unless stated.*

### At rest

| | 1440 × 900 | 390 × 844 |
|---|---|---|
| HTTP | **200** | **200** |
| page height | **4,696px** (5.2 screens) | **9,175px** (10.9 screens) |
| horizontal overflow | **0px** | **0px** |
| console errors · page errors | **0 · 0** | **0 · 0** |
| controls | 9 `<button>` · 21 `<a[href]>` · 0 inputs | same |
| running CSS animations at rest | 5 (`fr-breathe`, `fr-orbit`, `fr-pulse`, `tier-turn` ×2) + 1 Motion beam | same |

⚑ **Round two's headline number moved the wrong way.** It measured 4,088px at 1440 and 8,282px at 390.
The page is now **+608px at 1440 (+14.9%) and +893px at 390 (+10.8%)**. The capacity ladder added
498.5px at 1440 and ~830px at 390, and nothing was removed to pay for it.

### Section order, y-positions

| 1440 | | 390 | |
|---|---|---|---|
| 169 | Doorway h1 | 143 | Doorway h1 |
| **1,019** | `#plans` — "What each plan allows" | **1,129** | `#plans` |
| 1,134–1,515 | the capacity ladder (498.5px) | 1,297–2,016 | the ladder (~830px) |
| **1,584** | **first price card** | **2,016** | **first price card** |
| 2,233 | Where you stand against your caps | 3,978 | " |
| 3,262 | Protection you buy | 5,749 | " |
| 3,735 | How many projects you may run | 6,573 | " |
| 4,119 | Frames you can equip | **7,328** | Frames (1,441px tall) |

⚑ **Round two's fix is half-landed.** The prices moved from y 3,394 → the *section* at 1,129 at 390.
**The first actual price is at y 2,016** — still 2.4 screens down — because the ladder now sits between
the heading and the cards.

### The ladder, per row, at 1440 (axis 530.9px wide; at 390 it is 326.0px and the columns stack)

| row | Standard notch | Operator notch | House | your tick | right column |
|---|---|---|---|---|---|
| Projects running at once | 30.63% | 86% | arrow | 48.55% | `you: 2` |
| Jobs open at once | 53.66% | 86% | arrow | 48.17% | `you: 9` |
| **Ventures running in parallel** | 39.40% | **86%** | arrow | **86%** | `you: 13` |
| Rooms held | 33.85% | 67.70% | 96% | 43.75% | `you: 5` |
| Credits a month | 60.19% | 77.69% | 96% | 52.61% | `you: 171` |
| **Network reach** | 48% | 76.08% | 96% | **none** | **`—`** |
| **Routes requested a month** | 38.88% | 86% | arrow | **none** | **`—`** |
| Jobs one brief can be cut into | 53.32% | 86% | arrow | 41.49% | `you: 5` |

- **Ventures: your ink-black tick is drawn at exactly the same x as Operator's gold notch** — measured
  `cx 456.5` vs `cx 456.5` at 1440 and `280.4` vs `280.4` at 390. Visible in the screenshot as a black
  bar through a gold dot.
- **Two of eight rows carry three notches, no tick and an em-dash.**
- **At rest, no notch anywhere states a number.** 24 coloured dots, zero figures.

### What hover actually does, read out of the DOM

Ladder geometry, rest → hover Operator:

| | rest | hover Operator |
|---|---|---|
| ladder height | 498.5px | **513.0px** |
| every row height | 45px | 45px, except **"Network reach" 59.5px** |
| every right-cell height | 18.8px | 20.3px, except **"Network reach" 40.5px** |
| page height | 4,696 | **4,710** |
| `#plan-standard` top | 1,584 | **1,599** |

On hover House, `#plan-standard` top = **1,619**. So sweeping the pointer across the three cards makes
all three jump **0 / 15 / 35px** down. Cause, verified: `AnimateNumber` mounts an odometer that adds
1.5px of padding to every right cell, and `"one introduction out"` / `"two introductions out"` wrap
inside the 128px value column.

The notch response itself is correct and reads well: lit notch `scale(1.65)` (1.3 for the arrow), the
other two `opacity 0.3`, header reads "on Operator".

### Contrast — pixel-sampled, not computed from styles

Method: element or clipped screenshot at `deviceScaleFactor` 2–3 → canvas histogram → contrast of the
computed `color` against the **modal painted colour** of the box. Where a glyph-tight box made the text
the modal colour I took the second mode and said so. Every fail below was reproduced a second way.

| ratio | where | size/weight | ink on painted ground |
|---|---|---|---|
| **2.15:1** | **the three over-cap figures** — `2`, `13`, `5` — `page.tsx:243` | 18px/700 | `#f0a020` on `rgb(255,255,255)` (ground 85–87% of box) |
| **2.60:1** | Doorway gold band eyebrow `PREMIUM`, `Doorway.tsx:274` | 11.5px/700 | `#fff` on `rgb(199,154,24)` |
| **2.60:1** | `"read from the record, live"`, `Doorway.tsx:279` | 11.5px/400 | `rgba(255,255,255,.78)` on gold (ground 90%) |
| **3.31:1** | `"Compare the plans"` (Doorway CTA, `prim.tsx` Btn brand) | 14px/600 | `#fff` on `rgb(255,77,46)` (ground 82%) |
| **3.31:1** | **`"Equipped"`** — the one live control in Frames, `Frames.tsx:67-68` | 12.5px/700 | `#fff` on persimmon (ground 90%) |
| **3.31:1** | `"Have it read your company"` (ActBtn brand) | 13px/600 | `#fff` on persimmon (ground 92%) |
| **4.14:1** | `"What Operator actually covers"`, `page.tsx:379` | 11.5px/700 | `--color-oink-3` on `rgb(22,12,39)` (ground 92%) |

⚑ **Round two's fixes verified as landed, by the same method:** purchase CTA **17.13:1**; House's name
on its own card **15.66:1**; every price **16.8–17.9:1**; every score-block row **8.3–8.9:1**; the
`Unlock` lines at rest, before any scroll, `rgb(185,174,203)` = **8.94:1**; ladder label 7.37, ladder
footnote 6.38, locked frame pill 6.38.

⚑ **Two apparent fails that are NOT fails and are not filed:** the topbar chip `"Premium"` reads 17.13
(the 2.60 hit in the broad scan was the *Doorway* eyebrow, a different element at the same y); and
`Unlock` word spans under reduced motion, which a null selector match reported as `rgb(27,20,32)` and
which is in fact `--color-oink-2`.

### Keyboard and touch

- Dialog: Escape closes, `aria-modal="true"`, focus moves to the confirm button on open
  (`BUTTON:Start Operator on the 1st`) and **returns to the trigger on close**
  (`BUTTON:Move to Operator`). Round two's fix is correct. ✓
- `?frame=prism#plan-house` lands on the House card (`houseTop: 66`) and the card shows **"The Prism
  frame is here"**. Round two's chain works. ✓
- **Touch, `hasTouch: true`, 390:** tapping a ladder legend sets `lit` **and** scrolls the page
  `scrollY 796 → 1902`. One gesture reveals the answer and removes it. Because the button retains focus
  afterwards, `onBlur` never fires and the at-rest `you: N` reading is unreachable for the rest of
  the session.

### Hit boxes at 390

30 controls; **25 report under 44px tall, of which 12 are `0×0`** (the rail is collapsed — not real).
**13 real controls are under 44px:** the 38×38 menu button, `Compare the plans` 161×40, the three
ladder legend buttons **66/65/52 × 32** (the only path to a plan's figures on the ladder), two block
chips ×32, `Equipped` 326×34, five locked frame links 326×34, `Have it read your company` 314×32.

### Radii and type

Radii at both widths: `9999px`×98 · `20px`×25 · `10px`×12 · `40px`×11 · `14px`×10 · `1.5px`×8 ·
`2px`×8 · `3px`×1 · `5px`×1. **No `41px`, no `38.5px`, no `99px` — every off-token value is a 3–9px dot
or the rail's shared `<kbd>`. The radius grammar is clean on this tab.** ✓
Smallest rendered type: 9.5px ×2, 10px ×3, 10.5px ×9. Price clamp resolves to 46px at 1440, 34px at 390.

### Reduced motion

`prefers-reduced-motion: reduce` → `document.getAnimations().length === 0`. All five frame loops and the
beam stop. The recommended pill still renders. ✓

---

## BROKEN

**1 · The ladder's tick is clamped to the row's maximum, so it cannot show you being over — which is the
one thing round two built it to show.** `src/components/Tiers.tsx:85`

```ts
return (v: number) => (Math.log1p(Math.min(v, max)) / Math.log1p(max)) * span;
```

`max` is the largest **finite** value in the row. On *Ventures running in parallel* the row is
1 / 10 / ∞, so `max = 10`, and your 13 becomes `pos(10)` = 86% — **the exact pixel of Operator's notch**
(measured `cx 456.5` = `cx 456.5` at 1440; `280.4` = `280.4` at 390). A member 30% over Operator's cap is
drawn standing precisely on it. The object whose stated claim is *"the black tick is where your record
put you, and nothing on this page can move it"* moves it, and moves it in the direction that hides the
breach. Round two's own fix table said fault 13 would be closed by *"the ladder's marker, which sits past
the notch when you are over"*. It does not.
**Repro:** `/premium` → ladder → row 3 → the gold dot has a black bar through it.

**2 · The figure that triggers the limit panel, the door's count and the recommendation is a
lifetime-touch count sold as a live one.** `src/app/premium/page.tsx:101`

```ts
const myVentures = [...new Set(BRICKS.filter((b) => b.holder === ME || b.issuer === ME).map((b) => b.venture).filter(Boolean))].length;
```

No state filter, against a cap labelled **"Ventures running in parallel"**. It renders **13**, and
`src/lib/seed.ts` `VENTURE_SEED` contains **14 ventures in the entire product** — so the page asserts
the member is running 93% of every venture that exists, in parallel. Consequences, all measured on the
rendered page: the "You have reached a limit" panel fires; the Doorway prints "3 caps you are against";
and `recommended` (`page.tsx:137-139`) skips Operator because `13 < 10` is false and lands on **House at
£320**. The one computed recommendation on the page is driven by a miscounted figure and the error
points at the most expensive plan. `src/lib/network.ts:193` already derives ventures from **held**
bricks; this file does not.
**Rule 5 breach exactly as written:** a `.filter().map()` set is not a population.

**3 · Five of the eight capacities the ladder sells are enforced nowhere in the tree.**
`grep -rn "CAPS\[" src` outside `/premium` returns four call sites: `credits.ts:62` (`credits`),
`escalation.ts:173` and `:209` (`open`), `escalation.ts:226` (`blocks`), plus `blocks.ts:181`.
**`ventures`, `rooms`, `reach`, `routes` and `depth` have a number and no gate.** Round two's fix moved
those four rows *into* `CAPS` so they had one home; putting a number in the cap table does not make
anything read it, and nothing does. The page now quotes five prices for capacities that cannot be
exceeded because they cannot be reached.

**4 · Network reach is sold at £48 and given away on a tab that unlocks at stage 02.** Verified on both
rendered pages. `/premium` sells *"Network reach — one introduction out"* as the Operator row.
`/network` returns **200** for `ines` (Standard) and renders **"23 one introduction away"**, 54
`/record/*` links, and an **"Ask for an introduction"** control — and the strings *Operator*, *upgrade*
and *premium* appear **nowhere in its text**. `src/lib/network.ts` `reach()` takes no tier and
`/network/page.tsx` tests none.
⛔ Same fault class as `§AA4` and as the credits fault round two closed. Third instance.

**5 · "Routes requested a month" is a unit that does not exist.** `page.tsx:58`. Grepping the concept
across `src` returns only the two lines in this file. Nothing issues a route request, nothing counts
one, nothing refuses one. It is a ladder row with three notches, no tick, and `—` in its value column,
priced at 10 / 200 / no cap.

**6 · At rest the ladder states no plan's number at all, and its instruction cannot be followed on a
phone.** The right column reads `you: 2` … `—`; the 24 notches carry no figure; the header's third cell
reads literally **"hover a plan"**. At 390 there is no hover. The three legend buttons are 32px tall,
and tapping one (verified with `hasTouch`) both sets `lit` and scrolls `796 → 1902`, so the gesture that
produces the answer also removes it from the screen — and because focus is retained, `onBlur` never
fires and the `you: N` resting reading never comes back.
⛔ `SYSTEM-9.md` §④ rule 1 in substance: the tab's central comparison is incomplete until a pointer
arrives, and on the width where most people will see it, no pointer ever does.

**7 · Hovering a tier reflows the page and pushes the cards down.** Measured above: ladder 498.5 → 513,
`"Network reach"` row 45 → 59.5 (its 128px value column cannot hold `one introduction out`), page
4,696 → 4,710, `#plan-standard` 1,584 → 1,599 (Operator) → 1,619 (House). Sweeping the pointer across
the trio makes the trio move. `Tiers.tsx:244-261` puts a variable-width value into a fixed 128px cell
that only exists on hover.

**8 · `AnimateNumber` leaks its odometer into the document's text, and its accessible name is on a
`role=generic` span.** Measured `textContent` of the first ladder value cell on hover:
`6​+​5678901234567890123​​`; the credits row:
`2,000​+​2345678901234567890,901234567890123456734567890123456789010123456789012345678​​`.
The digit strips do carry `aria-hidden="true"` and the wrapper carries `aria-label="+4"` — but the
wrapper is a bare `<span>`, where `aria-label` is prohibited by ARIA on a generic role, and Chromium's
`accessibility.snapshot()` of that cell returned **`null`**. Copy-paste, text extraction and any AT that
ignores the label get the roll strip. Same mechanism in shared `draw.tsx` `SpringNum`: `data-figure="13"`
while `textContent` is `​​2345678901234567890456789012` — and because `walk` reads `data-figure`, it
passes. Shared; see `PROPOSED — shared`.

**9 · The three numbers the caps panel exists to alarm you about are the three least readable numbers on
the page.** `page.tsx:243` `tone={u.used >= u.cap ? "var(--color-delivered)" : undefined}`. Exactly three
elements on `/premium` carry `#f0a020`: **2**, **13**, **5**. All 18px/700 on a painted white ground
occupying 85–87% of the box → **2.15:1**. Verified twice at two device scale factors. 18px/700 is below
WCAG's large-text threshold (18.66px), so the bar is 4.5.

**10 · Three controls still put white on a mid-tone fill at 3.31:1.** Round two's fix list named
`Switch.tsx:143`, `page.tsx:169` and `Frames.tsx:61` and closed the first two.
`Frames.tsx:67-68` — `background: equipped ? "var(--color-brand)"`, `color: equipped ? "#fff"` — is
still **3.31:1**, and it is the **only live control in the entire frames section**. So is the Doorway's
`Compare the plans` (`prim.tsx` `Btn tone="brand"`) and the Engine's `ActBtn tone="brand"`.

**11 · The dark band's eyebrow is 4.14:1.** `page.tsx:379`, `--color-oink-3` on `--color-brand-deep`,
11.5px/700, painted ground 92% of the box. Round two moved the `Unlock` lines off `oink-3` and verified
them at 8.94:1; this one was missed in the same file.

**12 · Confirm green is this tab's identity colour for the free plan.** `page.tsx:43` —
`TIER_HUE.standard = STATE_HUE.verified`. Counted on the rendered page it paints **19 objects**: the
Standard icon tile, the name rule, **all eight ladder notches**, the block-limit cell, and the eight
FREE_FOREVER chips. `SYSTEM-9.md` §② lists this as an invariant a tab may not touch:
*"Confirm green means one thing — both parties ticked. It is never a general success colour and never an
accent."* On the ladder it is worse than decorative: eight green dots on eight data rows read, in this
product's own grammar, as *confirmed*.

**13 · `ScrambleText`'s re-binding suppresses nothing for the member the page is aimed at, and it
scrambles prose.** `Tiers.tsx:410` `differs = current.caps[j]?.display !== c.display`. For a Standard
member every one of the eight rows differs on Operator **and** on House — measured mid-flight, House's
eight figures all churning: `o   ap|no oon|an ca|00|,,0,10|onc t ttcntcusoon iwi|no ccn|a  aan`.
So the mechanism that was re-bound to mean something suppresses zero rows in the default state. The
sixth token there is *"two introductions out"* churning: that cell carries `className="fig"`, i.e.
`--font-mono`, which `SYSTEM-9.md` §② reserves for *"every figure, code and identifier"*. It is an
English clause, set in mono, being scrambled like a number.

**14 · 446px of nothing sits between a label and its own axis, on every row, at 1440.**
`Tiers.tsx:132,197` — `gridTemplateColumns: "minmax(0,1fr) minmax(220px, 42%) 128px"`. The label column
takes ~530px and the longest label uses ~274px. Measured off the render: labels end at ≈274 CSS px, the
rule begins at ≈720. Eight rows of two disconnected halves.
⚑ **At 390, where `globals.css:809-812` stacks the columns, the same object reads correctly.** The wide
layout is the broken one; the narrow one is the design.

**15 · The scale gives the free tier more room than everything you pay for, and on one row it asserts
something untrue.** Credits: `0 → 360` is 3% of the range and takes **60.2%** of the rule; `360 → 12,000`
is 97% of the range and takes **35.8%**. On the page whose job is to sell the gap, the gap is drawn as
the smaller half. And *Network reach* is 1 / 2 / 3 **hops** — three adjacent ordinals, not a quantity —
log-spaced to 48% / 76% / 96%, i.e. gaps of 48 / 28 / 20, which says the first hop is half the journey.
It is a category.

**16 · Confirming a purchase changes one button and nothing else on the page knows.** After
`Enter` on *Start Operator on the 1st*: the Operator CTA becomes the done state ✓, and the limit panel
still renders, the caps panel still measures against Standard's caps, all eight ladder rows are
unchanged, House still wears **"Clears every cap you are against"**, and the rail still reads
**189 credits**. Meanwhile this tab's own folder already persists a choice to `localStorage`
(`Frame.tsx:21-28` `writeFrame` + a `pantara:frame` event). The pattern exists twelve lines away and the
tier does not use it.

**17 · Two adjacent lines contradict each other.** `page.tsx:443` renders *"one project at a time"* in
the Standard cell and `page.tsx:451` renders *"You are running **2** of **1**."* directly beneath it.

**18 · The frames section is 1,441px of aisle with one open door, and you cannot tell the doors apart.**
At 390 it is **1,441px — 15.7% of a 9,175px page** — six 362×214 tiles, five locked. At 1440 the five
frames render as 54px marks whose entire difference is a breathing ring / an orbiting dot / an expanding
ring / a conic edge / a conic edge with a notch: **Halo and Pulse are indistinguishable at rest**, which
is the state in which a buyer decides. The locked pill reads `🔒 Operator` / `🔒 House` and never says
£48 or £320 — it is styled as a filter chip, not a lock.

**19 · The page states its price list twice before anything has been read.** The Doorway's `ways`
(`page.tsx:162-169`) renders Standard/Free, Operator/£48, House/£320 as three rows at 390 y≈1,100–1,550;
the same three prices reappear as cards at y 2,016 / 2,676 / 3,321.

**20 · The purchase button's accent rule reads as a stray crescent.** `Switch.tsx:190-193` puts a 5px
absolutely-positioned strip at `left:0` inside a `--r-pill` button with `overflow:hidden`. Under a
23px corner radius the visible result is a thin coloured crescent poking out of the pill's left edge,
not a rule down its side. Visible at 1440 on both paid cards.

**21 · `walk` rule 14 cannot see a single Motion+ component.** `scripts/provenance.mjs` `MECHANISMS`
holds exactly seven patterns: `@keyframes`, `animation:`, `<motion.*`, the `while*` props, the
`use*`/`animate()` calls, `<AnimatePresence`. **None matches `<AnimateNumber`, `<ScrambleText`,
`<Ticker`, `<Cursor`, `<AnimateText`, `<Typewriter` or `<Carousel`.** The animations this product
actually paid for are the only class the provenance rule is blind to. (Today `Tiers.tsx` does attribute
both of the ones it uses — the fault is that the rule would not catch it if it stopped.)

---

## PROPOSED

The whole of this section comes from one decision, and it is a correction of round two's:

> **Round two turned three posters into one instrument, and then measured the instrument on eight
> different scales. That is why the tick can sit on a notch it is three past, why the free tier
> occupies 60% of a rule, and why three adjacent hops are drawn as a decaying series.**
> **The axis should not measure a quantity. It should measure A PLAN.**

### 1 · THE SIGNATURE — THE PLAN LINE. Three walls, straight down one sheet.

Fix the three tier thresholds at the **same x on every row**. Position then means *which plan this much
of you requires*, and every one of the measured scale faults disappears at once:

- three walls become **three straight vertical lines** through all eight rows — the object you can
  recognise from across a room, and it exists nowhere else in this product;
- your tick is **never clamped**, because there is no row maximum to clamp to: past the last wall it
  stands in the open lane, visibly past it;
- an ordinal row (reach: 1/2/3 hops) and a quantity row (credits: 360/2,000/12,000) sit on the same
  sheet honestly, because the sheet is not claiming to measure either;
- and the reading the whole tab exists for becomes a single physical act:
  **run your eye down your eight ticks; the rightmost one is the plan you need.** Which is exactly what
  `recommended` already computes. The object and the recommendation stop being two separate claims.

```tsx
/* proposed — src/components/Tiers.tsx, replacing useScale() at :78-87 and the
   per-row positioning at :208-241.

   COMPOSITION SOURCE · refero style 7a8c99db-5ce7-4fa4-b491-8f1fcac18991
   (19–86): "crisp 1px horizontal rules, tight tabular alignment, full-width
   list structure... small dot markers and thin dividers as understated
   interface details"; its rule "structure content primarily in tabular or list
   formats with clear 1px solid dividers" and "do not use a pageMaxWidth; allow
   content to span the full width". Taken: the full-width ruled row where the
   rule IS the row, the dot marker as the only interface detail, tabular
   alignment. NOT taken: its 0px radius, its 490px display, its single 400
   weight, pure black on pure white.

   GROUND SOURCE · refero style a0f473eb-0310-4df5-b5f6-5bc124ad5954 (Operate):
   "digital ledger, subtle grid... a faint grid and fine ruled lines, giving it
   the look of a technical chart or archived record sheet", markers "floating
   inside the grid with an almost hand-plotted quality", elevation by thin inset
   hairline rather than shadow, density compact. Taken: the ruled ledger ground
   the walls stand on, and hairline-not-shadow. NOT taken: its greens (they
   would collide with confirm green), its inset box-shadow (this product has no
   shadow), its 12px radius, Space Mono.                                        */

/* The three walls. Fixed for the whole sheet — that is what makes them straight
   and that is the entire idea. The lane right of the last wall is reserved and
   nothing finite may enter it (refero screen 0316cb1c, Cohere spending limit:
   an explicit Unlimited that is not a filled track). */
const WALL: Record<PaidTier, number> = { standard: 0.24, operator: 0.52, house: 0.80 };
const LANE = 0.94;

/** Where a value stands, in WALL space. Between two walls it interpolates on
 *  log so 1→6 and 12→60 both read; past every finite wall it runs into the
 *  open lane and IS ALLOWED TO BE THERE. That is the whole fix to fault 1. */
function stand(v: number, caps: { id: PaidTier; value: number }[]): number {
  let ax = 0, av = 0;
  for (const c of caps) {
    const bx = WALL[c.id];
    if (!Number.isFinite(c.value)) {
      /* an uncapped wall: how far past the last finite one you are, damped */
      const over = Math.log1p(Math.max(0, v - av)) / Math.log1p(Math.max(1, av * 3));
      return Math.min(LANE, ax + (LANE - ax) * Math.min(1, over));
    }
    if (v <= c.value) {
      const t = (Math.log1p(v) - Math.log1p(av)) / (Math.log1p(c.value) - Math.log1p(av) || 1);
      return ax + (bx - ax) * Math.max(0, Math.min(1, t));
    }
    ax = bx; av = c.value;
  }
  return LANE;                      // past every wall. Draw it there.
}
```

**Row composition, taken from refero screen `85938cf9-2030-43e3-93e8-314a43541460` (TwelveLabs pricing
calculator, image opened):** label at the left, the rule running **from immediately after the label** to
a right-aligned value, one row per capability, horizontal divider beneath. That single change kills the
446px gutter (fault 14) — the rule starts where the label ends instead of at 42% of the row.

### 2 · THE CARDS STOP BEING CARDS AND BECOME THE HEADS OF THE WALLS

The three walls already stand at fixed x. Put each tier's name, price and button **on top of its own
wall**, as a column head, with the wall running down from it through all eight rows. That removes the
887px the ladder currently spends duplicating a comparison the cards then repeat (fault 19 disappears
with the Doorway `ways` strip too), and it answers the founder's *"the cards look plain"* at the root:
the card stops being a poster with a list on it and becomes **a column of one instrument**. Nothing on
this page is plain once the price is standing on the line that proves it.

At 390 the sheet keeps the stacked-row form (`globals.css:809-812`), which already reads correctly, and
the three heads become a sticky three-up strip above it.

### 3 · THE MOTION — the wall sweeps, the ticks partition, and the ticks do not move

One pointer event, one continuous line, eight simultaneous answers.

```tsx
/* MOTION SOURCE · motion://docs/react/react-svg-animation — `pathLength` 0→1,
   the line drawn end to end, on motion.theme `gentle` (0.58s, a page-level
   arrival). The notch/tick re-ink is motion.theme `ui` (0.26s, a card state).
   ⛔ COUNT IS BOUNDED (SYSTEM-9 §④.3): 3 walls + 8 ticks = 11 animated
   elements, fixed, independent of how much data the member has. One `lit`
   state in the parent — already present at Tiers.tsx:329. No per-element
   pointer handler and no geometry read in one (§④.4).                       */
```

- The lit tier's wall **draws itself top to bottom through all eight rows as one line**; the other two
  drop to `opacity 0.3`.
- Every one of your eight ticks **re-inks**: `--color-ink` where that wall clears you,
  `--color-disputed-deep` where it does not. One hover partitions your capacities into *this plan buys
  it* and *this plan still refuses you*. That is the purchase decision, drawn.
- ⛔ **Your ticks never move.** The claim survives intact, and now it survives *correctly*, because
  fault 1 is gone.
- **It reads differently reversed** (`SYSTEM-9.md` §④.2): played backwards the wall retreats leftward
  past your ticks and they turn disputed one by one — which is the downgrade, and which is exactly what
  `Switch.tsx`'s `losing` branch should show.

### 4 · THE WOW — a readout cursor over the sheet. Real installed API, unused anywhere in this product.

`motion-plus@2.12.0` is installed and ships `Cursor`, `useCursorState`, `usePointerPosition`,
`useMagneticPull`, `AnimateText`, `Typewriter` and `Carousel`. **`grep -rn` across `src` returns zero
uses of any of them.** Seven paid premium primitives, none of them on any screen.

Verified out of the installed source, not guessed:

```ts
// node_modules/motion-plus/dist/react-entry.d.ts:8-22, 44-54
type CursorProps = { follow?: boolean; center?: Point; offset?: Point;
  spring?: false | SpringOptions; magnetic?: boolean | Partial<MagneticOptions>;
  matchTextSize?: boolean };
declare function Cursor(props: CursorProps & HTMLMotionProps<"div">): ReactPortal | null;
declare function useCursorState(): CursorState;   // { type, isPressed, fontSize, targetBoundingBox, target, zone }
declare function usePointerPosition(): { x: MotionValue<number>; y: MotionValue<number> };
declare function useMagneticPull(ref, pull?): { x: MotionValue<number>; y: MotionValue<number> };
```

And the zone resolution, read out of `node_modules/motion-plus/dist/size.cursor.js`:

```js
function X(t){ let e=null; if("closest"in t){ const n=t.closest("[data-cursor-zone]");
  n instanceof HTMLElement && (e=n.dataset.cursorZone||null) } return e }
```

So: put `data-cursor-zone={row.key}` on each row of the sheet and render **one** `<Cursor>` portal for
the whole tab. The cursor becomes a small ledger slip that carries, for the row under the pointer:
its three wall values and your own, in mono, right at the pointer.

```tsx
/* MOTION SOURCE · motion-plus `Cursor` + `useCursorState().zone`, resolved from
   `[data-cursor-zone]` — verified in the installed build at
   node_modules/motion-plus/dist/size.cursor.js. Docs: motion://docs/react/react-cursor.
   ⛔ ONE element for the whole tab. It is a portal, so it is outside flow and
   CANNOT reflow the page — which is the direct fix to fault 7. */
const { zone } = useCursorState();
const row = zone ? ROW_BY_KEY[zone] : null;
<Cursor spring={{ stiffness: 400, damping: 40 }} magnetic={{ snap: 0.6, padding: 8, morph: true }}>
  {row && <span className="fig">{row.standard} · {row.operator} · {row.house} · you {row.mine ?? "—"}</span>}
</Cursor>
```

This is the whole answer to *"there can be way crazier animations when you hover"* **and** to three
measured faults at once: you never leave the rule to read a number (fault 6), nothing in flow changes so
the cards stop jumping (fault 7), and the 128px value column can go away entirely (fault 14).

⚑ It is pointer-only by definition, so **the resting state must carry the figures too** — see §5.

### 5 · AT REST, THE SHEET STATES ITS NUMBERS

`SYSTEM-9.md` §④.1 is not satisfied by a hover affordance. Print each tier's value **on its wall**, once
per row, in mono at 11.5px — the wall gives it a column to live in, which is precisely what the current
layout has no room for. The cursor and the hover partition then *emphasise* a reading that is already
complete, instead of creating one. And the header's `"hover a plan"` becomes a statement rather than an
instruction: **"Three walls. Your eight marks. The rightmost mark is the plan you need."**

### 6 · THE FIXES, CONCRETELY

| fault | fix |
|---|---|
| 1 | `stand()` above replaces `useScale()`. No `Math.min(v, max)` anywhere near a member's own figure |
| 2 | `myVentures` filters to bricks in an unfinished state, the way `network.ts:193` already does; and the label on the ladder carries its denominator — *"13 touched, 4 with work still open, 2 allowed"* |
| 3 | either `ventures`/`rooms`/`reach`/`routes`/`depth` gain a refusal in `escalation.ts` at the point of action, or they come off the price list. A number in `CAPS` that nothing reads is the same fault as a number in `page.tsx` that nothing reads, one file further in |
| 4 | `/network` gates second-degree reach on `tierOf(ME)` and the refusal names its clause; until it does, `/premium` must not sell it |
| 5 | delete the Routes row, or build the mechanism. Seven honest rows beat eight with a fiction in them |
| 6 | figures on the walls at rest (§5) + the readout cursor (§4). At 390 the legend buttons go to 44px and **lose the `scrollIntoView`** — one control, one job |
| 7 | the gap figure moves into the portal cursor; nothing in flow resizes on hover. If a gap figure must stay in flow, give the cell `min-height: 40.5px` at rest so it cannot grow |
| 8 | `AnimateNumber`'s wrapper gets `role="img"` (or the value moves to a `<data value>`), so `aria-label` is legal and `textContent` stops being the roll strip. Shared — `draw.tsx` too |
| 9 | the over-cap figure takes `--color-delivered-deep` on `--color-delivered-room`, the pattern this same file already uses at `:339` |
| 10 | `Frames.tsx:67-68` → `background: var(--color-brand)`, `color: var(--color-paper)`; and the equipped state is better carried by the outline it already has |
| 11 | `page.tsx:379` → `--color-oink-2` (8.94:1), the value round two already settled on twelve lines away |
| 12 | Standard takes a neutral — `--color-ink-3` / `--color-surface` — and confirm green goes back to meaning both parties ticked |
| 13 | `differs` compares against **the tier below this one**, not against your current plan, so each card's churn says *"this is what this step buys"*; and the reach cell loses `.fig` and `ScrambleText` — it is a sentence |
| 14 | the rule starts where the label ends (TwelveLabs row form) |
| 15 | solved by §1 — there is no quantity scale left to distort |
| 16 | the confirm writes a pending tier the way `writeFrame` writes a frame, and the page re-renders **as a preview**: walls unchanged, a second ghost tick appears where you would stand from the 1st, the limit panel gains *"cleared from the 1st"*. Follow the chain |
| 17 | *"You are running 2. Standard runs 1 at a time, so one of these was opened before the cap existed and nothing has closed it."* State the reason or fix the seed |
| 18 | frames collapse to a strip of six 54px marks under the tier heads, each animating **at the size it will actually be worn**, with the price on the lock; the section stops being 1,441px of shut doors |
| 19 | the Doorway's `ways` drops the prices and carries the three **caps you are against** instead — the only thing on this page that is about you |
| 20 | the accent becomes a 2px full-width rule *under* the pill, or the icon tile's colour. A 5px strip inside a 9999px radius is a crescent |

### 7 · NAVIGABILITY AND COPY

**Order.** doorway → **the sheet, with the three heads on it** (prices, caps and your position in one
object) → where you stand → what the money actually covers → the project limit → the frames strip.
Measured saving: the price is at y≈1,150 at 1440 and y≈1,300 at 390 instead of 1,584 / 2,016, and the
page loses the ~890px it currently spends saying the same thing twice.

**The headline hierarchy is inverted.** `page.tsx:154` sets *"Pay extra to make extra. Logical, no?"* at
`clamp(34px, 5.4vw, 78px)` and `page.tsx:155` sets **"Money buys capacity. It cannot buy a better place
in anything anybody sees."** at `clamp(15px, 1.5vw, 18px)` grey. The second sentence is the thesis of
the product and it is set as the caption of a joke. Swap them. `SYSTEM-9.md` §⑤.2 — say the mechanism,
not the flourish.

**Two lines to cut:** `"read from the record, live"` (shared, and on every doctrine door) and
`"hover a plan"` (an instruction 390 cannot obey).

---

## REFERENCES

**refero — styles (all retrieved in full with `refero_get_style`)**

| id | what it is | what it supplies | what I reject |
|---|---|---|---|
| `7a8c99db-5ce7-4fa4-b491-8f1fcac18991` | **19–86** | ⛔ **the primary new direction and the furthest thing from a glowing dark card trio.** *"crisp 1px horizontal rules, tight tabular alignment, and a full-width list structure that creates a technical, document-like rhythm"*; *"simple, singular black dots serve as purely functional icons"*; rule: *"structure content primarily in tabular or list formats with clear 1px solid dividers"*; rule: *"do not use a pageMaxWidth"*. This is the ruled sheet the ladder wants to be | its `0px` radius (forbidden by the grammar), its 490px display, its single 400 weight, `#000` on `#fff`, `store_norske_ja_light`/Montserrat |
| `a0f473eb-0310-4df5-b5f6-5bc124ad5954` | **Operate** | the **ledger ground**: *"a faint grid and fine ruled lines, giving it the look of a technical chart or archived record sheet"*, markers *"floating inside the grid with an almost hand-plotted quality"*, density **compact**, `sectionGap 42px`, `elementGap 8px`, and *"prefer subtle inset borders… do not introduce heavy drop shadows"* | its greens — `#85c093` / `#117025` / `#007010` would collide head-on with confirm green, which is fault 12; its `box-shadow` inset (this product has none and will not); its 12px radius; `cinetype`/Space Mono |
| `c0f79217-5105-4765-bf7a-8ccc9a3284c4` | **PlanetScale** — searched, read, **rejected** | monospace-everything, *"rigid tables with thin borders"* — the table-led pricing page. Rejected because a comparison table is the conventional answer and `BRIEF-4 §T` exists to stop me taking it |
| `46156b44-…` / `9844e7bf-…` / `5d141a29…` | Uniswap Cup / Suno / Ivory — the tab's existing locks | Uniswap Cup's **connector lines between stages** survive and become the walls; Suno keeps exactly one job (the brightest object is the recommended tier's beam); Ivory's *"accent as punctuation"* survives in the tier accents | Suno's haze is now doing nothing a wall could not do better |
| `654d0238-…` / `99be9294-…` | Spotify / Album Colors, via `SYSTEM-9.md` §① | the constant-chrome rule and the single-free-variable rule that this tab's gold ground obeys | — |

**refero — screens (every image below was opened)**

| id | what it is | what it supplies | what I reject |
|---|---|---|---|
| `85938cf9-2030-43e3-93e8-314a43541460` | **TwelveLabs pricing calculator** | ⛔ **the row form and the mechanism.** A full-width labelled row — label left, hairline, right-aligned value — above a **sticky summary that recomputes**: *"users enter usage estimates… and view dynamically summarized pricing totals with an upgrade prompt for a suggested plan"*. That is the honest shape of a page that computes a recommendation rather than asserting one | its grey canvas, its green footer, its two-column form/summary split at 390 |
| `40e82133-8fff-4d86-ae55-efa7f3788751` | **Lovable "Continue downgrading?"** (flow 12352, 8 steps) | ⛔ the shape of the `losing` branch and of the cancellation screen this product does not have: a bordered well headed *"Here is what will change if you downgrade:"* with one row per consequence, each **numeric and specific** — *"Monthly credit limit will decrease from 100 to 0"* — and the ghost "Keep current plan" placed **above** the destructive confirm | its red confirm (Pantara has no destructive red; `--color-disputed` is the honest token), its gradient badge, the `✕` glyph — this product has `StateMark` |
| `04bcf749-1a43-4ff2-80a3-f854d4614d63` | Lovable **"Pending Plan Change"** | the state `/premium` is missing entirely (fault 16): a plan change that has been *made* and not yet *taken effect*, visible on the page it was made from | — |
| `b15f2d6e-ac61-4fde-b28a-8604b0c821da` | **Cohere Billing & Usage** | the receipt shape: one large subtotal, then the itemised rows that make it — and the caveat carried **inside the label**, `SUBTOTAL (NOT ACCOUNTING FOR CREDITS)`, which is this product's "a figure carries its denominator" rule done by somebody else | its table chrome, its grey row fill, its tab underline |
| `0316cb1c-…` | Cohere spending limit (round two's find) | still binds: an explicit Unlimited that is **not** drawn as a filled track → the reserved `LANE` above | — |
| `b0913949-…` / `db6cfdae-…` / `96b7e344-…` | Tilda Compare Plans · Perplexity Select your plan · Teachable Plans & Pricing — searched, read, **rejected** | the three-or-four-card grid with a monthly/annual toggle. Rejected as the house answer; taking any of them is how this tab stays a poster | — |

**refero — flows**

| id | what it is | what it supplies |
|---|---|---|
| `12352` | Lovable, **Subscription Downgrade**, 8 screens | Plans → Manage → Choose → Reason → Feedback → **Review** → Submitted → **Pending**. The two states Pantara lacks are the last two |
| `13326` | MyMind, Subscription Cancellation, 5 screens | *"declines a downgrade offer… receives confirmation that the subscription will end after the current paid period"* — the paid-period tail, which `Switch.tsx`'s "it starts on the 1st" has for upgrades and not for leaving |

**Motion+ / Motion — every URI named exactly; none readable from this session**

| URI | what it supplies | status |
|---|---|---|
| `motion://docs/react/react-cursor` | ⛔ **the readout cursor.** The component itself is **already installed** — real signature at `node_modules/motion-plus/dist/react-entry.d.ts:8-22,44-54`, zone resolution verified at `dist/size.cursor.js`. Quoting its API is not paraphrase | **installed, unused anywhere in `src`** |
| `motion://docs/react/react-svg-animation` | `pathLength` 0→1 — the wall drawn top to bottom through eight rows as one line | to read before implementing |
| `motion://docs/react/react-animate-number` | the gap figure. Already in use; its DOM-text and `aria-label` problem is fault 8 | installed |
| `motion://docs/react/react-scramble-text` + `motion://examples/react/scramble-text-hover` | re-bind to the tier **below** (fix 13), and take it off prose | installed |
| `motion://docs/react/react-animate-text` | `AnimateText` — `{ children, splitBy, charClass, wordClass, lineClass, type: "char"\|"word"\|"line", variants }` at `react-entry.d.ts:110-119`. `Unlock` (`Tiers.tsx:478-502`) hand-splits words and animates colour per word; this is that, sourced | **installed, unused** |
| `motion://ui/react/pricing-tiers-morph` | digit-by-digit price morph **+ the monthly/annual toggle the product still does not have**. Round two requested the install; verified absent — `PRICE_OF` has no yearly field and there is no toggle among the 9 buttons | ⛔ **install still requested** |
| `motion://ui/react/pricing-border-beam` | the recommended tier's arc | ⛔ **landed** — ported into `Tiers.tsx:266-318` with a real provenance note, and the hand-rolled `.tier-sheen` is gone from `globals.css`. Verified: 1 Motion animation running, bound to a computed recommendation |
| `motion://examples/react/exit-animation` (MotionScore S) | the dialog mount/unmount | in use; Escape and focus verified working |
| `motion://docs/react/react-use-time` | one clock if more than one wall ever animates continuously | only if needed |

⚑ **Motion+ disclosure, passed on as the codex requires:** matching Motion+ material exists whose source
was not returned in this session — *Pricing tiers morph*, *Pricing: Recommended border beam*, demos at
`motion.dev/ui/sections/react-pricing-tiers-morph` and `…/react-pricing-border-beam`. Full source is a
Motion+ benefit (`https://motion.dev/plus`) and members get it through the Motion+ MCP server, which
**this repo has configured** — the gap is only that this session cannot resolve `motion://` URIs.

---

## SIGNATURE

> # **THE PLAN LINE.**

**Three vertical walls standing straight down one ruled sheet, and eight ink-black ticks standing
between them.** The walls are Standard, Operator and House. The ticks are you — one per capacity, each
where your own record put it.

**The claim it draws, which nothing else in this product can draw and no card layout can draw at all:
run your eye down your eight marks, and the rightmost mark is the plan you need.** Not asserted in a
badge, not computed behind a recommendation — *read off the sheet by a person, in one glance*.

Hover any wall and it sweeps top to bottom through all eight rows as a single drawn line while the other
two recede; every tick to its left inks solid, every tick still beyond it turns disputed. One pointer
event, eight capacities, and the purchase decision rendered as geometry: **this is the wall you would be
buying, and here is exactly which of your marks it still does not clear.**

**The walls move when you pay. The marks never move.** Not by hovering, not by paying, not by anything on
this page — and now that is true in the arithmetic as well as in the caption, because a mark past every
wall is drawn past every wall instead of being clamped onto one.

It is recognisable from across a room — three rules down a sheet with eight black ticks standing among
them — and it is the sentence *"money buys capacity, it cannot buy a better place in anything anybody
sees"* built as an instrument rather than printed as a headline.

---

## TWO INVENTIONS

*(`BRIEF-9.md` §④.1. Composition and choice are mine; every shape, timing and easing is sourced above.
I propose; the builder records them in `INVENTED.md`.)*

### VISUAL / MOTION — **the wall sweep and the partition**

**Bound to:** `lit` — the tier under the pointer, under keyboard focus, or named by the `#plan-*` anchor
you arrived from. One state, already present at `Tiers.tsx:329`.
**What moves:** the lit wall draws `pathLength 0 → 1` top to bottom through all eight rows
(`motion://docs/react/react-svg-animation`, `motion.theme` `gentle` 0.58s); the other two walls go to
`opacity 0.3` (`ui` 0.26s); each of your eight ticks re-inks to `--color-ink` if that wall clears it and
`--color-disputed-deep` if it does not (`ui`).
**Bounded:** 3 walls + 8 ticks = **11 animated elements, fixed**, independent of data volume
(`SYSTEM-9.md` §④.3). No per-element pointer handler; no `getBoundingClientRect` in one (§④.4).
**Correct at rest:** every wall is already drawn full height and every tick is already inked at its true
colour before anything fires. The sweep re-draws a line that is already there.
**It does not read the same reversed** (§④.2): run backwards, the wall retreats leftward past your marks
and they turn disputed one at a time — which is the downgrade, and is what `Switch.tsx`'s `losing`
branch should show. One mechanism, two directions, two opposite meanings.
**Reverse it by:** deleting the `pathLength` animation and the `lit` partition. The sheet is unchanged.

### FUNCTIONAL — **the relief list: the pricing page computes the cheapest way NOT to pay**

Nobody asked for it, and no pricing page in the references does it.

**What it is:** when `atLimit` is non-empty, the page names — before it offers a plan — the specific
objects consuming each breached cap, how many of them can be closed at no cost, and whether closing them
is enough. Every figure comes from data already loaded on this page.

> **Ventures — 13 touched, 2 allowed.** 9 of the 13 have no job of yours still open; closing those takes
> you to **4**. Operator allows 10, so **three closures clear this, and they are free.**
>
> **Rooms — 5 held, 3 allowed.** Leaving a room forfeits nothing on your record; it only closes the
> door. **There is no way under this cap that does not cost you a room.**

**Why it belongs here and nowhere else:** this is the only page in the product with both the caps and the
consumption in one place, and it is the strongest possible statement of the tab's own thesis. A pricing
page that shows you how to stop paying is the page that can be trusted about what paying buys.
**Bound to:** `atLimit.length > 0`. Against no cap, it does not render — the same rule that already
governs `recommended`.
**Reverse it by:** deleting the `relief()` selector. The limit panel still renders its denominator lines.
**Follow the chain** (`BRIEF-9.md` Lens 4): `escalation.ts`'s `Refusal` type gains a `relief` field, so
`takeRefusals`, `issueRefusals` and `makeBlockRefusals` can say the same thing at the point the cap is
actually felt — on `/market`, `/make` and `/work` — and deep-link to the exact row of the sheet
(`#cap-ventures`) rather than to `/premium`.
⛔ **It does not touch the constraint.** Nothing it computes changes a match, a search result, a board or
a queue that anybody else sees.

---

## PROPOSED — shared

*(For the co-ordinating pass. No file below was opened for writing.)*

1. ⛔ **`ROUTES.md:150-151` is still wrong for this tab, one round after it was raised.**
   `src/components/Switch.tsx` (the only two purchase buttons in the product), `src/components/Frame.tsx`
   and `src/lib/frames.ts` appear in **neither** column of the premium row. Faults 10, 16 and 20 live in
   files no tab owns.

2. ⛔ **`Doorway.tsx:270` and `:279` put `#fff` and `rgba(255,255,255,.78)` on `hue.solid`.** On
   `/premium`'s gold that is **2.60:1 and 2.60:1**, pixel-verified. It is `shape="doctrine"`'s header
   band, so it fails on every doctrine door at whatever the tab's hue is. Fix once: the band's ink is
   `hue.deep` on `hue.room`, or `--color-paper` on `--color-ink`. Round two's proposed **walk rule 17**
   (*a filled control's ink is `--color-paper` on `--color-ink`, or the hue's `deep` on the hue's `room`
   — never `#fff` on a `solid`*) would have caught all four of this round's white-on-fill hits. It is
   still not written.

3. ⛔ **`Doorway.tsx:279` hardcodes the string `"read from the record, live"` into the shared
   component**, so it appears on every doctrine door in the product. A line that appears on N tabs is at
   minimum not any tab's line, and it is a `walk` rule 15 candidate on its own terms.

4. ⛔ **`draw.tsx`'s `SpringNum` leaks the odometer into the document text, product-wide.**
   `data-figure="13"` while `textContent` is `​​2345678901234567890456789012`. `walk` reads
   `data-figure`, so it passes. Fix at the wrapper: a role that legally carries `aria-label`
   (`role="img"`), or a `<data value>` carrying the true figure.

5. ⛔ **`prim.tsx` `Btn tone="brand"` and `ActBtn tone="brand"` are `#fff` on persimmon at 3.31:1**,
   measured on this tab at `Compare the plans` and `Have it read your company`. Same fix as (2).

6. ⛔ **`scripts/provenance.mjs`'s `MECHANISMS` list cannot see any `motion-plus/react` component.**
   Seven patterns; none matches `<AnimateNumber`, `<ScrambleText`, `<Ticker`, `<Cursor`, `<AnimateText`,
   `<Typewriter`, `<Carousel`. The animations this product literally paid for are the only class rule 14
   is blind to. Add them.

7. ⛔ **Seven installed Motion+ primitives are used nowhere in the product.** `grep -rn` across `src`
   for `Cursor`, `useCursorState`, `usePointerPosition`, `useMagneticPull`, `AnimateText`, `Typewriter`,
   `Carousel` returns **zero**. The founder's complaint is that every tab is under-animated; the answer
   is sitting in `node_modules` with a licence on it. Worth naming in `SYSTEM-9.md` §④ as available
   house mechanisms, with the §④ binding rule — *available to every tab, but its BINDING must differ per
   tab* — applied.

8. ⛔ **`@motion/pricing-tiers-morph` is still not installed.** Round two requested it; verified absent
   (`PRICE_OF` has no yearly, no toggle among the 9 buttons). The product has no annual price, which is
   the single most common thing a person looks for on a pricing page.

9. ⛔ **Confirm green is being spent as a tier identity.** `page.tsx:43`. It is `/premium`'s own line to
   change, but `SYSTEM-9.md` §② states the invariant globally and something should check it:
   `STATE_HUE.verified` used anywhere that is not "both parties ticked" is a machine-checkable fault.

10. **`src/lib/progression.ts` is premium's by `ROUTES.md:150` and is the file `BRIEF-9.md` §Lens 6
    re-opens for the whole sweep.** I have proposed no change to it. Note for the co-ordinating pass:
    `/premium` reads `STAGES` twice (`page.tsx:220` and `:225`) to derive both *what opens here* and
    *what you lose*, so whatever replaces the unlock logic must keep both directions derivable from one
    table, or this tab's two lists will disagree. And the sheet in §1 makes the dependency sharper, not
    looser: each wall's head will carry what opens at it.
