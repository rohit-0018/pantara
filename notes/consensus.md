# consensus — round 3

**Tab:** The Consensus · `/consensus` · `/consensus/prices` · `/consensus/views` · `/consensus/limits` — all **200**.
**Owns:** `src/app/consensus/page.tsx` · `src/app/consensus/[view]/page.tsx` · `src/components/Spread.tsx` ·
`src/components/Cartogram.tsx` · `src/components/SavedViews.tsx` (reads `src/lib/consensus.ts`, shared).
**Read-only pass. No source file touched.**

⛔ **The shared Playwright browser was being driven by other tab agents mid-measurement** (my tab was
navigated to `/societies` under me). Everything below was re-taken in a private headless Chromium driven
from `node_modules/playwright`, four routes × two widths, so no figure here is contaminated by another
agent's navigation. Scripts and screenshots are in the session scratchpad.

---

## ① WHAT ROUND TWO CLOSED, AND WHAT IT DID NOT

Round two filed **B1–B15** and **S1–S11**. Two commits landed for this tab (`5a0f690`, `d30efc9`) plus
three shared ones. **Measured today, four of round two's faults are closed and eleven are still on the
rendered page.** I do not re-file the closed four. I re-file the eleven only where I have a *new*
measurement, and everything in `## BROKEN` below is either new or newly-quantified.

| round-2 id | state today | evidence |
|---|---|---|
| B1 caption contradicts the chart | ✅ **closed** | `/limits` card 5 now reads *"Why can I not post in Growth or Compliance?"*; `/prices` prices neither |
| B2 refusal branches never render | ✅ **closed** | both `closed` branches render on the Spread and on the price cards |
| B3 `settledSeries` plots £0 | ✅ **closed at the module** — ⛔ **and it broke the drawing.** See **R1** | `SeriesPoint.value` is `number \| null`; `Area` breaks the path |
| B12a Spread label collision | ⚑ **overstated by round two.** Real overlap is **2–3px**, not a label-over-label collision | §MEASURED |
| B4 · B5 · B6 · B7 · B8 · B9 · B10 · B11 · B13 · B14 · B15 | ⛔ **all still live** | each re-measured below |

---

## MEASURED

### Geometry, rendered, private browser

| route | 1440 scrollH | 390 scrollH | body text @1440 | h-overflow | console |
|---|---|---|---|---|---|
| `/consensus` | 2215px | 3149px | 2301 ch | none | **0 errors** |
| `/consensus/prices` | 1608px | 4856px | 2693 ch | none | 0 |
| `/consensus/views` | **900px — exactly the viewport** | 893px | **823 ch** | none | 0 |
| `/consensus/limits` | 1238px | 2786px | 2665 ch | none | 0 |

`/consensus/views` still ends at **y≈595 in a 900px viewport**: 305px of empty paper below the last row
and 823 characters on the whole page. **It is 3.3× sparser than the next-sparsest surface on the tab**
and it is the only route in the tab that does not fill one screen. Round two measured 841 characters. It
has got *smaller*.

### Controls

| route | `<a>` | `<button>` | `<input>` | `<select>` |
|---|---|---|---|---|
| `/consensus` | 27 | 2 | 0 | 0 |
| `/consensus/prices` | 26 | 2 | 0 | 0 |
| `/consensus/views` | 14 | 3 | 1 | **3** |
| `/consensus/limits` | 14 | 2 | 0 | 0 |

⛔ **`/consensus/prices` is 26 links, two buttons and not one control that sorts, filters, selects or
compares.** It is a page of twelve prices you may only read in one order.

### What the record prints, today

- Doorway: **925** settlements in the distribution · **75** unclaimed · **2** fields with no figure.
- Spread: **812** circles. Sum of the twelve rows = 812. *(Both counted off the DOM; they agree.)*
- 10 fields priced, n from **61** (Infrastructure) to **107** (Protocol Engineering). Medians £3.1k → £441k.
- Axis **£400 → £1.03m**.
- Blocks: **24** running or finished · **2** closed · **0** stalled · `medianDays` correctly refused.
- Bands: 5 / 6 / 13 blocks · closed share **0% · 0% · 15%**.
- Fill by shape: **6.0 · 4.5 · 6.0** days. *(Round two measured 6 / 5.5 / 6. The middle value moved.)*
- 10 domains `open: true`, 2 `open: false`. **Every open domain has n ≥ 61.**

### Contrast — computed from the element's own painted background

⛔ **My first pass reported 57 failures on `/consensus` at 390 and zero at 1440.** That was an artefact:
`getBoundingClientRect` is viewport-relative, so for any element below the fold my sample point clamped
onto the fixed dark rail and every string "failed" at 1.05:1 against `rgb(22,12,39)`. **Re-run with
`scrollIntoView({block:'center'})` before sampling, and the paint stack trusted only when it actually
contains the element, the two widths agree exactly.** These numbers are the second measurement:

| route | checked | fails | under 3:1 |
|---|---|---|---|
| `/consensus` | 120 | **0** | 0 |
| `/consensus/prices` | 156 | **11** | 11 |
| `/consensus/views` | 26 | 2 | 2 |
| `/consensus/limits` | 46 | 1 | 1 |

Identical at 1440 and 390. **Round two's 23 failures on `/consensus` are genuinely gone** — the shared
ink-ramp commit (`f615bdd`) worked. What remains:

| string | ratio | bar | ink | ground |
|---|---|---|---|---|
| `£38.2k` + its `£` (Mechanism) | **2.15** | 3 | `rgb(240,160,32)` amber solid | `rgb(255,255,255)` |
| `£19.3k` + `£` (Design) | **2.22** | 3 | `rgb(255,145,89)` peach solid | white |
| `£3.1k` + `£` (Introductions) | **2.36** | 3 | `rgb(49,180,238)` sky solid | white |
| `£441k` + `£` (Capital) | **2.60** | 3 | `rgb(199,154,24)` gold solid | white |
| `£15.3k` + `£` (Infrastructure) | **2.95** | 3 | `rgb(15,168,160)` teal solid | white |
| `watching` (`/views`) | **2.09** | 4.5 | `#b8b1bd` `--color-ink-4` | white |
| LayerBar count badge | **2.18** | 4.5 | `srgb .864 .880 .927` | `rgb(39,64,139)` |

### Radius census

| radius | count `/consensus` | what it is |
|---|---|---|
| `9999px` | **856** | 812 circles + 10 medians + 10 bands + pills |
| `2px` | **12** | ⛔ `Spread.tsx:93` — the field swatch. Not a platform token |
| `1.5px` | 2 (on `/prices`, `/limits`) | ⛔ `prim.tsx` `H` → `MarkRule`. Shared |
| `3px` · `5px` | 1 each | ⛔ Shell topbar / `KBD.fig`. Shared |

### Motion inventory (running animations, `document.getAnimations()`)

| route | running | what |
|---|---|---|
| `/consensus` | **2** | shared chrome only. The Spread's 420ms `rise` is over before you look |
| `/consensus/prices` | 14 | 12 × `draw-line` 1000ms + 2 chrome |
| `/consensus/views` | **2** | chrome only |
| `/consensus/limits` | **2** | chrome only |

⛔ **Count is bounded — 812 circles animate nothing, which is correct per `SYSTEM-9` §④ rule 3. But the
tab's signature object has no motion at all, and two of four routes have none.**

### At rest, JS disabled

`/consensus` 2301 ch · `/prices` 2693 ch · `/views` 823 ch — **byte-identical to the JS-enabled figures.**
Every median, every circle position and both seeded saved-view rows are in the served HTML. **Standing
rule 1 holds on this tab and any proposal below must keep it holding.**

### A number that looked impossible, and is not

`prefers-reduced-motion: reduce` raises the count of elements with a non-zero CSS `transition-duration`
on `/consensus` from **25 to 1247**. That is `globals.css:212-217`'s standard reset —
`* { transition-duration: 0.01ms !important }` — and `1e-05s` is not `0s`, so my predicate counted it.
**Verified twice and it is NOT a fault.** Recorded here so the next agent does not re-file it.

---

## BROKEN

### 1 · ⛔ THE HEADLINE FIGURE COUNTS 113 ROWS THE TAB SPENT A WHOLE COMMIT EXCLUDING

`src/app/consensus/page.tsx:46` · `:61`

```tsx
const settled = BRICKS.filter((b) => b.state === "settled");          // 925
…
{ figure: String(settled.length), label: "settlements in the distribution" },
```

**The Doorway prints `925 · settlements in the distribution`. The Spread, 700px below it, draws `812`.**
The 113 missing rows are Growth's and Compliance's, and `d30efc9`'s own commit message is the reason:

> *"they are kept out of the **distribution**, because a price is a claim about a market and there is no
> market in a category nothing can be posted to."*

"Distribution" became a defined term in that commit. **The largest figure on the tab uses it for the set
that commit exists to exclude.** The paragraph between the two says *"One outlined circle per settled
job"* — so the page states the identity and then breaks it by 113.

**Reproduce:** open `/consensus`. Read `925`. Count `document.querySelectorAll('.sp-row span[title]').length` → `812`.

⚑ This is the exact fault class round two closed (a figure contradicting the drawing beside it), re-opened
by the fix. It is the single most important line on this tab.

**Fix:** the figure is `sp2.rows.reduce((s, r) => s + r.n, 0)`, and it carries its denominator —
`812 of 925 · settlements in the distribution` with `113 in categories that are not open` as the third stat.

---

### 2 · ⛔ TWO CONTRADICTING REFUSALS ON THE SAME ROW, TWICE OVER

`src/components/Spread.tsx:96` vs `:138-145`

Growth's row and Compliance's row each render **both** of these, ~200px apart, at both widths:

```
Growth  ● too thin to price                 not open yet — no distribution
```

Line 96 reads `r.thin`, and `consensus.ts:105` sets `thin: settled.length < THIN` on a gated array — so a
**closed** field is always also `thin: true`. The label beside the field name therefore says the field has
fewer than three settlements. **Growth holds 82 settled rows and Compliance 19.** One of the two strings
on that row is false, and it is the one printed in the field's own name-plate.

**Reproduce:** `/consensus`, last two rows of the Spread. Visible in `root-1440.png`.

**Fix:** line 96 must branch on `closed` first, exactly as line 138 does —
`r.closed ? "not open yet" : r.thin ? "too thin to price" : \`${r.n} settled\``. Better: `priceReference`
and `spread` should not conflate the two at all; `thin` should mean *n < THIN among priceable rows*.

---

### 3 · ⛔ THE GATING WAS APPLIED TO TWO OF THE FOUR FUNCTIONS THAT NEEDED IT

`src/lib/consensus.ts` — `priceable()` at `:83` is called at `:94` (`priceReference`) and `:305`
(`spread`). It is **not** called in `demandTemperature()` `:29-52`, `fillVelocity()` `:150-169`, or
`settledSeries()` `:267-283`. Round two's P1 named all four.

The consequence is printed, verbatim, on `/consensus/prices`:

```
GROWTH                                   not open yet
No price, because there is no market
This category is listed because the taxonomy holds it and priced at nothing because the
market does not…
Open per filled   0.00   pulled toward 0.06
Days to be taken  7      slowing by 0.1
                  ╲  ← and a green sparkline, drawn
```

**A card that says "there is no market" then prints a market temperature, a fill velocity, a trend and a
price series for the same field.** Compliance the same: `0.01` and `6 days, speeding up by 0.3`.

⛔ *"Days to be taken: 7"* in a category **nothing can be posted to**. There is nothing to be taken.

**Reproduce:** `/consensus/prices`, cards 11 and 12. Visible in `prices-1440.png`.

---

### 4 · ⛔ THE DOORWAY SAYS `12 FIELDS TIMED` ON THE LINE UNDER `10 OF 12 WITH A DISTRIBUTION`

`src/app/consensus/page.tsx:71-73`

```
What a field pays        10 of 12   fields with a distribution   → /consensus/prices
How fast it gets taken   12         fields timed                 → /consensus/prices
Your saved views         10         you can pin                  → /consensus/views
What it cannot tell you  6          questions it refuses         → /consensus/limits
```

Four faults in four lines:

1. **`12` is `velocity.length`** — the ungated `fillVelocity()` of fault 3. The tab contradicts itself
   between two adjacent rows of the same list.
2. **Two doors, one destination.** Rows 1 and 2 both go to `/consensus/prices`, and there is no
   "how fast" section there — it is a `Cell` inside each card.
3. **`10 · you can pin`** — `10` is priced fields. Saved views are **2**. There is no pin control anywhere
   on the tab. `[view]/page.tsx:73` prints the same claim again as `10 fields you can pin`, and the
   LayerBar pill prints `10` for a page that holds two rows. Round two filed this as B10; the comment at
   `[view]/page.tsx:29-32` says §AA4 fixed it. **It fixed the comment.**
4. **`6` is inflated by a duplicate.** See fault 8.

---

### 5 · ⛔ TWELVE CARDS, TWELVE LINKS, AND `?d=` IS STILL BYTE-IDENTICAL

`src/app/consensus/[view]/page.tsx:95` → `/consensus?d=${d.id}`.
`src/app/consensus/page.tsx:24` reads `focus` and spends it on `hue` (`:25`) and nothing else. `series`
(`:32`) and `rows` (`:35-41`) are computed from it and never rendered.

**Measured:** `document.body.innerText` at `/consensus?d=CP` vs `/consensus` — both **2301 characters**,
**first differing index `-1`**. Not "similar". Identical.

So: **twelve dead controls on the page that prices twelve fields**, and each one destroys your context to
show you the same page. Standing rule 6 — *a control that does nothing cannot be shipped*.

And the reset that would undo it never appears: `[view]/page.tsx:87` renders `All fields` only when
`focus` is set on `/consensus/prices`, which **nothing in the product links to**. Dead control, dead
branch, twelve dead links, one unreachable button.

**Reproduce:** `curl -s localhost:3300/consensus?d=CP` and `curl -s localhost:3300/consensus`, diff.

---

### 6 · ⛔ OF TWELVE SPARKLINES, FIVE DRAW NOTHING AND SEVEN DRAW DISCONNECTED FRAGMENTS

`src/app/consensus/[view]/page.tsx:158` · `src/components/draw.tsx:229-330`

Round two's S1/S2 landed: a week with no settlement is `null` and `Area` breaks the path. **The module is
now honest and the drawing is now incoherent.** Read off `prices-1440.png`:

| field | what the 40px chart area renders |
|---|---|
| Capital · Research & Data · Design · Legal · Infrastructure | **nothing at all — 40px of empty white** |
| Security & Audit · Mechanism · Protocol Eng. · Front End · Introductions · Growth · Compliance | one or two floating diagonal strokes |

`SYSTEM-9` §⑤.4: *"A refusal states what is missing. Never 'no data'."* **A blank 40px box states
nothing.** It reads as a chart that failed to render, and five of twelve cards carry one.

Compounding it: `name` is passed (`:158`, `` `${d.name} · settled` ``) and `Area` renders it **only inside
the hover tooltip** (`draw.tsx:317`). At rest there is no caption, no axis, no label and no value. A
stranger cannot tell what the line is, or that the gaps are the point.

**Fix, and it is small:** the chart states its own gaps. Under each `Area`, in `--color-ink-3`:
`5 of 14 weeks settled nothing — those are gaps, not zeros`, computed from `SeriesPoint.n`, which every
caller still discards. And where **every** week is null, the chart is replaced by that sentence rather
than left blank.

---

### 7 · ⛔ THE FILL-BY-SHAPE CAPTION IS REFUTED BY ITS OWN CHART, AND MORE SHARPLY THAN IN ROUND TWO

`src/app/consensus/page.tsx:166` · `:170-187`

> *"A brick with people waiting behind it does not fill like one that stands alone."*

Measured today: **Stands alone 6.0 · Inside a project 4.5 · Had something before it 6.0.**

The two shapes the sentence contrasts are **identical to one decimal place**. The one that differs —
*Inside a project*, 1.5 days faster — is the category the sentence does not mention. Round two measured
6 / 5.5 / 6; the gap has grown and the sentence is now wrong in a *second* way, because a reader who
checks will find the claimed difference is exactly zero.

**And the colours spend two state hues on shape categories** (`:179`):
`--color-delivered` (amber) for *waiting*, `--color-open` (steel) for *solo*, `hue.solid` for *block*.
Amber means **delivered, waiting on a person** everywhere else in the product; steel means **nobody holds
it**. `SYSTEM-9` §②: *a hue is never spent on decoration.* On screen the two 6.0-day bars are drawn in
**different colours and the same length** — which reads as "these differ" about two values that do not.

**Fix:** the caption is computed from the same array the bars are, so it cannot disagree:

```tsx
/* ⛔ The caption is derived from the drawing's own numbers. A sentence typed
   beside a chart is a second source of truth and this tab has been bitten by
   that twice. */
const d = fills.map(f => f.medianDays);
const gap = Math.max(...d) - Math.min(...d);
{gap < 1
  ? <>All three shapes fill within <span className="fig">{gap.toFixed(1)}</span> of a day of each other.
      On this record, waiting on another brick does not slow a job down.</>
  : <>Work inside a project is taken <span className="fig">{gap.toFixed(1)}</span> days sooner than work
      that stands alone.</>}
```

One measure, one hue: `SURFACE_HUE.consensus` at three densities, slowest at full `solid`.

---

### 8 · ⛔ `/limits` ASKS THE SAME QUESTION TWICE, COUNTS IT TWICE, AND ITS HEADLINE RULE FIRES NOWHERE

`src/lib/consensus.ts:196-200` and `src/app/consensus/[view]/page.tsx:182-186`

```
Card 1 · "Which policy events moved this category?"              → events table — absent
Card 6 · "Can a dated policy event be placed against this        → events table — does not exist
          demand series?"
```

**Same missing table, asked twice, answered twice, counted as two.** The count `6` is
`refusals().length + 1` — the `+ 1` is the hard-coded sixth card. Five distinct refusals, printed as six,
on both the Doorway (`page.tsx:74`), the LayerHead (`[view]/page.tsx:71`) and the LayerBar pill (`:68`).

**And the page's own headline describes a rule that never triggers.** `[view]/page.tsx:34`:

> *"A field with too few settlements is not priced. It is marked thin and left blank."*

Measured: all **10** open domains have n ≥ **61**. `THIN = 3` fires for **zero** fields. The two fields
that *are* blank are blank because they are **closed**, which is a different fact the page does not state.
**The surface named "Where the record runs out" leads with the one constraint that does not bind.**

**Fix:** the fact is the true one — *"Two of twelve categories are not open, so they have no distribution
whatever the record holds in them. No open category is under the three-settlement floor; the floor is
stated because it binds the moment one is."*

---

### 9 · ⛔ "THE SAME SIX FUNCTIONS" — THE MODULE EXPORTS THIRTEEN AND ONE OF THE SIX IS RENDERED NOWHERE

`src/app/consensus/[view]/page.tsx:204-213`

The panel lists six, of which `regulatoryReach()` is consumed by **no rendered element in `src/`**
(checked: imported at `page.tsx:9` and `[view]/page.tsx:9`, called at `:30` and `:55`, result discarded).
It omits `spread()`, `blockMarket()` and `fillByShape()` — all three of which the root page renders — plus
`typePrice()`, `typeSettlements()`, `comparables()` and `demandSignal()`, which the Market and the Analyst
read. **`grep -c "^export function" src/lib/consensus.ts` → 13.**

A manifest of a module, typed by hand next to the module, is a manifest that will drift again. Generate it.

---

### 10 · ⛔ THE CARTOGRAM IS DEAD CODE AND A REFUSAL ON `/limits` DESCRIBES IT AS IF IT WERE ON SCREEN

`src/components/Cartogram.tsx` (122 lines) is imported at `page.tsx:7` and `[view]/page.tsx:7` and
**rendered on neither route**. Meanwhile `/limits` card 2 reads:

> *"…so **this map** draws the brick's jurisdiction and not the holder's."*

**There is no map on this page, on this tab, or in this product.** A refusal about a drawing that does not
exist is not a refusal; it is a claim the reader cannot check. Standing rule 7 — *a refusal names its own
clause* — and this one names a clause on nothing.

`Cartogram.tsx` is also painted for a dark room it no longer has (`rgba(246,246,247,…)`, `--color-oink*`
throughout), so restoring it means giving it a ground. **Restore it into the dark Doorway's register on
`/consensus`, or delete the component, the function and the word "map".** It cannot stay as it is.

---

### 11 · ⛔ SAVED VIEWS: NOT SAVED, NOT DELETABLE, NOT NOTIFIED, AND IT ACCEPTS 109 YEARS

`src/components/SavedViews.tsx:23` — plain `useState`. Reproduced end to end today:

| act | result |
|---|---|
| press **Follow** twice | **two byte-identical rows**, both accepted |
| reload | **both added rows gone.** `Object.keys(localStorage)` → `[]`, `sessionStorage` → `[]` |
| look for a delete | **none.** The page's only controls are 3 `<select>`, 1 `<input>`, 1 `Follow` |
| switch metric to *median days to claim*, keep `40000` | row reads **`Protocol Engineering · median days to claim passes above 40000 · now 7 · watching`** |

The page's own promise, `[view]/page.tsx:32`: *"…and it is answered against the record **every time you
open this**."* It is not. **40,000 days is 109 years**, accepted silently against a field whose real value
is 7, with no unit, no clamp and no label — all four `<select>`/`<input>` have `aria-label` **null**.

Two consequences nobody has noticed:
- `AnimatePresence`'s `exit` (`:72`) **can never fire**, because no state path removes a row. Motion no
  state reaches — `SYSTEM-9` §④ rule 2.
- **Nothing is notified.** No Inbox row, no link back to the field, no record of when a threshold was last
  crossed. `lib/outside.ts` and `InboxView` both exist. A chain started and abandoned mid-mechanism.

And the three `<select>`s render the **browser's native chevron and grey gradient** — visible in
`views-1440.png`. They are the only un-designed controls on the tab, on the emptiest page in the product.

---

### 12 · ⛔ A RATE FROM FIVE ROWS WITH ZERO EVENTS, TWO LINES BELOW A REFUSAL FOR EXACTLY THAT REASON

`src/lib/consensus.ts:371` — `closedShare: rows.length ? closed / rows.length : 0`, no `THIN` floor.
`:385` — `medianDays: spans.length >= THIN ? … : 0`, floored.

On screen, in one paragraph block:

```
24 blocks are running or finished. 2 closed entirely, WHICH IS TOO FEW TO SAY HOW LONG ONE TAKES.
…
Three to four bricks  £124k  median across 5   [ empty bar ]  0% of them have closed
Five to six           £210k  median across 6   [ empty bar ]  0% of them have closed
```

**The page refuses a duration computed from 2 and prints a rate computed from 5 with zero events, eight
inches apart.** `blockMarket`'s own doc comment (`:345-347`) states the principle: *"two closed projects is
not a duration."* Two closed projects is not a closure rate either.

And visually the two `0%` StackBars are **100% one colour and indistinguishable from a bar that failed to
render** — the reader cannot tell "nothing has closed" from "this is broken".

---

### 13 · ⛔ THE FILL CHART IS 0px WIDE AT 390 — ROUND TWO'S S5, RE-MEASURED, UNCHANGED

`src/app/globals.css:722`

```css
@media (max-width: 680px) { .cons-fill { grid-template-columns: minmax(0,1fr) auto !important; … } }
```

The row is `190px | bar | 92px` (`page.tsx:173`). Collapsing to two columns puts the bar in an `auto`
column with no intrinsic width. **Measured `getComputedStyle().gridTemplateColumns` at 390: `"300px 0px"`.
Bar width `0px`. Inner fill `0px`. All three rows.** At 390 the panel is three labels and three numbers
with nothing between them.

### 14 · Dead imports and dead compute, on `force-dynamic` routes so they re-run per request

`page.tsx`: `Link`, `Room`, `Shelf`, `H`, `Chip`, `Refusal`, `Empty`, `Money`, `DomainMark`, `Area`,
`Columns`, `Cartogram`, `SavedViews`, `DOMAIN_BY_ID`, `THIN`, `gbp`, `compact` — imported, unused.
`reach` (`:30`), `series` (`:32`), `rows` (`:35-41`) — computed, unrendered. **`rows` alone runs
`settledSeries(d.id, 14)` twelve times — twelve scans of 925 bricks, discarded, on every request.**
`Big` (`:197`) and `Cell` (`:206`) — dead functions.
`[view]/page.tsx`: `Room`, `Shelf`, `Columns`, `StackBar`, `Cartogram`, `Money`, `Empty`, `Refusal`,
`compact` unused; `reach` (`:55`), `series` (`:53`), `settled` (`:52`), `thin` (`:50`) computed, unrendered.

### 15 · Two components named `Spread`

`src/components/Spread.tsx` and `src/app/market/page.tsx:306`, different prop shapes. Still both there.

### 16 · Off-token radius, owned by this tab

`Spread.tsx:93` — `borderRadius: 2` on the field swatch, **×12 on `/consensus`**. `SYSTEM-9` §② names five
radii and 2px is not one. It is a 8×8px mark, so `--r-xs` (10px) reads as a circle; the honest fix is to
make it `--r-pill` and let it be the same mark the median is, at a smaller size.

---

## PROPOSED — what this tab should BECOME

> **Today the Consensus is a place you *read* a price. It should be the instrument you consult before you
> commit a number.** Nobody stands in front of it wanting to know what Capital pays. They are about to
> quote £30k for a Protocol Engineering job and they want to know **whether that is cheap or dear, and by
> how many jobs.** The module can answer that today. No surface asks.

### P1 · ⛔ THE DEPTH LADDER — the signature object, and the answer to the question people actually have

**Reference: Kraken's trading terminal, refero screen `bdd92902-cabb-42ec-b425-88e6f00b2d96`, image
opened at full size.** It is the reference **furthest** from this product — a dark-chromed, six-column,
0px-radius, red/green terminal at 9px type against Pantara's paper, three faces and 20px cards — and its
centre panel does something nothing in Pantara does:

> **price runs down a VERTICAL axis; the cumulative quantity fills outward from the middle to left and
> right; the two filled staircases meet in the centre; and the mid price is printed LARGE in the gap
> between them** (`16507.2 USD`, refero's own read: *"a large depth chart with a green shaded buy side and
> a red shaded sell side… separated by a central mid-price label in bold black text"*).

**WHAT IS TAKEN:** the vertical price axis, the two cumulative fills meeting at the middle, and the median
set large in the gap between them.
**WHAT IS NOT TAKEN:** its red/green — **confirm green means one thing in this product and it is not
"cheap"** (`SYSTEM-9` §②) — its dark chrome, its 0px corners, its 9px type, its six-decimal density.

Applied to Pantara, per field, from `SpreadRow.points` which already exists:

```tsx
/* THE DEPTH LADDER — reference: Kraken trading terminal (refero screen
   bdd92902-cabb-42ec-b425-88e6f00b2d96, image opened). Its depth chart runs
   price DOWN a vertical axis and fills the cumulative quantity outward from the
   middle, with the mid printed large in the gap. Taken: that geometry. NOT
   taken: its red/green — confirm green means "both parties ticked" here and
   nothing else — its dark ground, its 0px corners.

   One measure, one hue: the field's own `solid`, below the median at 100% and
   above it at 38%, because the two sides are the same fact seen from opposite
   ends and a second hue would say they are not. */
function DepthLadder({ points, median, hue, name }: {
  points: { gbp: number; code: string }[]; median: number; hue: Hue; name: string;
}) {
  const ROWS = 18;
  const lo = Math.log10(Math.max(1, points[0].gbp));
  const hi = Math.log10(Math.max(10, points[points.length - 1].gbp));
  const bin = (v: number) => Math.min(ROWS - 1, Math.floor(((Math.log10(v) - lo) / (hi - lo)) * ROWS));
  const mid = bin(median);
  const counts = Array(ROWS).fill(0);
  for (const p of points) counts[bin(p.gbp)]++;
  /* cumulative OUTWARD from the median, which is what makes it a depth chart
     and not a histogram: each row says "this many settled at or beyond here". */
  const cum = counts.map((_, i) =>
    i <= mid ? counts.slice(0, i + 1).reduce((s, n) => s + n, 0)
             : counts.slice(i).reduce((s, n) => s + n, 0));
  const peak = Math.max(...cum, 1);
  return (
    <figure style={{ display: "grid", gap: 0, margin: 0 }}>
      {counts.map((n, i) => (
        <div key={i} style={{ display: "grid", gridTemplateColumns: "72px minmax(0,1fr) 46px",
                              gap: 10, alignItems: "center", height: 16 }}>
          <span className="fig" style={{ fontSize: 10.5, textAlign: "right",
                color: i === mid ? hue.deep : "var(--color-ink-3)" }}>{mfig(10 ** (lo + ((i + .5) / ROWS) * (hi - lo)))}</span>
          <span style={{ height: 10, borderRadius: "var(--r-xs)",
                width: `${(cum[i] / peak) * 100}%`,
                /* ⛔ solid FILLS — SYSTEM-9 §② */
                background: i <= mid ? hue.solid : `color-mix(in srgb, ${hue.solid} 38%, var(--color-sunk))` }} />
          <span className="fig" style={{ fontSize: 10.5, color: "var(--color-ink-3)" }}>{n || ""}</span>
        </div>
      ))}
      <figcaption style={{ fontSize: 11.5, color: "var(--color-ink-3)", paddingTop: 6 }}>
        {name} · {points.length} settlements. Each bar is how many settled at that price or beyond it.
      </figcaption>
    </figure>
  );
}
```

**And the thing that makes it an instrument rather than a picture — YOU PUT YOUR OWN NUMBER ON IT.**
One input above the ladder: *"I am about to quote"*. Type `30000` and a rule lands on the ladder at your
price with the only sentence on this tab a person will repeat out loud:

```
£30,000  ·  dearer than 41 of 107 settled Protocol Engineering jobs.
           68 settled above you. The median is £34.9k.
```

Every figure is a `filter().length` over `SpreadRow.points` — **already computed, already on the page,
already server-rendered.** Nothing is invented and nothing is fetched.

⛔ **At rest it is finished.** The ladder renders at its true widths in the served HTML with no input; the
rule appears only once a number is typed. Verified today that this tab serves complete HTML with JS off,
and this must not change that.

### P2 · The four faults that are one fix at the module

Faults **1, 2, 3** are one change: `priceable()` must gate `demandTemperature`, `fillVelocity` and
`settledSeries` as it already gates `priceReference` and `spread`, and `thin` must stop meaning `closed`.

```ts
/* ⛔ ROUND THREE · `thin` and `closed` were still conflated: a closed field has
   an EMPTY gated array, so `settled.length < THIN` made it thin as well, and
   the Spread's name-plate then printed "too thin to price" about a field
   holding 82 settled rows. Two facts, two flags, and `thin` is only ever a
   statement about a field that IS priceable. */
thin: priceable(d.id) && settled.length < THIN,
closed: !priceable(d.id),
```

With that one edit and fault 1's denominator, **five printed contradictions on this tab close at once**:
the 925/812 gap, the double refusal on two Spread rows, Growth's demand figure, Growth's fill velocity,
and Growth's sparkline.

### P3 · `/consensus/prices` — one ruled index, four orderings, two selectable rows

Twelve equal cards can only be read in one order and cannot be compared. **Replace them with one ruled
index** — `Fonts In Use`, refero style `470e5fb7-8e29-4b30-acc5-fb2907d86b51`, full style opened: *"a
carefully cataloged library of type specimens… relentless focus on content… tight spacing… labels and
metadata sit directly beneath"*, `columnGap: 20px`, `rowSpacing: 30px`, `sectionGap: 30px`, density
**compact**. Its structural move is the one to take: **the specimen is the row, and the metadata hangs off
it** — no card, no frame, no equal-height grid full of dead space.

In Pantara's tokens: hairline `--color-line-2` between rows, the dot marker at `--r-pill` in the field's
`solid`, figures in JetBrains, one Archivo median per row.

```
●  Protocol Engineering   ▁▃▅█▇▅▃▁▁·▁▁▁   £34.9k   107 settled   7 days   0.11 open/filled   ○ watch
   ──────────────────────────────────────────────────────────────────────────────────────────────
```

Four orderings above it, which the module can answer today and the surface never asks:
**What it pays · How fast it fills · Open per filled · How many settlements.** That also retires fault 4's
duplicate door: *"How fast it gets taken"* becomes `/consensus/prices?by=fill`.

**Tick two rows and they bracket** — the head-to-head round two proposed and nothing has built, now with a
ladder each, side by side, so the comparison is a *shape* comparison and not two medians. A member
arrives asking "Legal or Front End", and leaves with the answer, the open jobs in each (`/market?d=`), and
a standing threshold on both.

⛔ **`DO NOT REMOVE FUNCTIONALITY` is honoured:** every figure on today's card survives into the row; the
sparkline moves inline and gains the caption fault 6 needs; the "not open yet" chip becomes the row's
refusal. **Not lost, relocated.**

### P4 · `/consensus/views` — the sparsest page in the product becomes the one that *watches*

823 characters and 305px of empty paper is not a page. Three changes and it is one:

1. **The watch toggle moves onto the index row (P3).** Watching a field from the row you are reading it in
   is the whole interaction; a separate page with three native `<select>`s is not. That is also the "pin"
   the tab has promised in three places and never built.
2. **A saved view draws itself.** Today a threshold is three words and a 2px left border. It should be the
   field's `settledSeries` with a **dashed rule at the threshold**, so *crossed* and *approaching* are
   visible rather than asserted — and the data is already imported on that page.
3. **A crossed threshold arrives somewhere.** `lib/outside.ts` and `InboxView` exist. A triggered view
   writes one Inbox row naming the field, the measure, the threshold and the value that crossed it,
   linking to `/consensus/prices#<field>`. **That is the missing half of the mechanism, not a feature.**

Plus: persist under one `localStorage` key so the page's own sentence becomes true; guard duplicates;
add a delete (which is also the only thing that makes the `AnimatePresence` exit real); replace the three
native `<select>`s with the product's own `Chip`/popover, **already built in `FilterBar.tsx`**; label the
input and unit it — `£` for price, `days` for fill, clamped to the field's observed range.

### P5 · `/consensus/limits` — draw the edge instead of describing it

Six paragraphs in six cards is the most text-per-pixel on the tab and it is one of two routes with **zero
motion and zero drawing**. Three moves:

1. **Merge the duplicate** (fault 8). Five refusals, counted as five, in all three places.
2. **Draw the record's edge.** One figure: twelve fields on one axis of `n`, the `THIN = 3` line ruled
   across it, everything below it blank, and the two closed fields **present, ranked, with the reason
   where the number would be.** That single object makes the tab's whole argument visible — and it is the
   first time this page has had anything to draw. The rule sits at 3 and the nearest field is at 61, which
   is itself the honest answer to "where does the record run out": *nowhere yet, and here is the margin.*
3. **Generate the function manifest from the module** (fault 9) rather than typing thirteen names beside it.

### P6 · The motion this tab does not have

Two of four routes run **two** animations, both shared chrome. The tab's signature object — 812 marks —
answers the pointer with the **operating system's `title` tooltip**: ~1s delay, unstyled, `aria-hidden`,
and **unreachable on touch entirely**. 812 data points, zero of them reachable at 390.

| where | mechanism | source |
|---|---|---|
| a Spread point, and a Depth Ladder row | **one** `Cursor` portal carrying `CP-0304 · £49.1k · Capital`, the mark under it filling | `motion://examples/react/line-graph` (MotionScore **B**) — *"an SVG line graph that uses **Cursor** and **AnimateNumber** to display changes in data points as an animated cursor annotation"* |
| the quote rule dragged down the ladder | `useTransform` linking the drag to the cumulative fill's `pathLength`, so the count re-reads as you move | `motion://examples/react/use-transform` (MotionScore **C**) — *"linking SVG path length to a drag gesture"* |
| a median that moved | `AnimateNumber` with `trend`, resolved on `lively` | `motion://docs/react/react-animate-number` |
| a saved view crossing | the row's rule landing, `lively`; the row re-ordering, `ui` | `motion://examples/react/exit-animation` (MotionScore **S**) |

⛔ **One portal for 812 points is the only construction that satisfies `SYSTEM-9` §④ rule 3** (*count is
bounded*). A tooltip per point would be 812 elements.

⛔ **I have no `ReadMcpResourceTool`, so none of the `motion://` URIs above could be resolved to source.**
They are named exactly so the co-ordinating pass can resolve them, and **nothing above is paraphrased from
a description**: the contracts below are quoted from the installed package,
`motion-plus@npm:@motionplus/core 2.12.0`, which is the same code.

```ts
// node_modules/motion-plus/dist/react-entry.d.ts:8-21
type CursorProps = {
    follow?: boolean; center?: Point; offset?: Point;
    spring?: false | SpringOptions;
    magnetic?: boolean | Partial<MagneticOptions>;
    matchTextSize?: boolean;
};
declare function Cursor({ … }: CursorProps & HTMLMotionProps<"div">): react.ReactPortal | null;

// :26-39 — CursorState carries `target`, `targetBoundingBox` and `zone`,
// so `data-cursor-zone` on the Spread resolves the annotation for every mark.

// :88-106 — AnimateNumber.trend
/** - `1` — always spin upward (9 wraps to 0)
 *  - `-1` — always spin downward (0 wraps to 9)
 *  - `(oldValue, newValue) => number` — custom function */
trend?: Trend;
```

`AnimateNumber` and `Ticker` are already imported in this product (`draw.tsx:5`, `Ticker.tsx:4`,
`Tiers.tsx:4`), so `Cursor` is the only new surface area.

---

## REFERENCES

| id | what it is | what it supplied | what was REJECTED, and why |
|---|---|---|---|
| **screen `bdd92902-cabb-42ec-b425-88e6f00b2d96`** | **Kraken trading terminal** (image opened at full size) | ⛔ **the Depth Ladder.** Price down a vertical axis, cumulative quantity filling outward from the middle, the two staircases meeting, and the mid printed large in the gap between them. The reference furthest from this product on the tab | its **red/green** — confirm green means *both parties ticked* and nothing else (`SYSTEM-9` §②); its `#f4f4f4`+dark chrome; its 0px radii; its 9px type; its six-decimal order-book density; its buy/sell form |
| **style `470e5fb7-8e29-4b30-acc5-fb2907d86b51`** | **Fonts In Use** — typographic archive (full style opened) | the ruled specimen index for `/consensus/prices`: *"a carefully cataloged library"*, density **compact**, `columnGap 20px`, `rowSpacing 30px`, `sectionGap 30px`, metadata hanging directly off its specimen rather than boxed beside it | its **2px** radius on every interactive element — this product's radius grammar says `9999px` means *you can act on this*; its `#000`/`#fff`; `#999999` buttons; BentonSansRE / RelayCond — three faces, no fourth |
| style `b5596342-…` | **Odin's Crow** | ⚑ **opened and REJECTED for this tab.** *"long horizontal rules as the main structural device… hairline dividers, flat fields"* is close to what round two already took from 19–86, and §T is explicit that the *furthest* reference wins. Recorded so the next round does not re-derive it | all of it |
| style `a0f473eb-…` | **Operate** | unchanged — already the Spread's cited source at `Spread.tsx:13-27` | its greens |
| screens `c3df9b2e` · `f75df97a` · `7cd48d88` · style `46156b44` | Deel · Stocktwits · Mercury · Uniswap Cup | **round two's, not re-derived.** P3's index and the head-to-head still stand on them | — |

**Motion+** — ⛔ **no `ReadMcpResourceTool` in this agent.** `mcp__motion-plus__search-motion-source`
resolved the example and returned its URI but the resource itself could not be read. URIs named exactly:
`motion://examples/react/line-graph` · `motion://examples/react/use-transform` ·
`motion://docs/react/cursor` · `motion://docs/react/react-animate-number` ·
`motion://examples/react/exit-animation` · `motion://docs/react/react-scramble-text`.
Real source read instead from `node_modules/motion-plus/dist/react-entry.d.ts` (quoted above).

⚑ **Motion+ disclosure:** matching Motion+ examples exist whose source was not available here —
**Line graph** (`https://examples.motion.dev/react/line-graph`), **Cursor: Follow / Multi-follow /
Magnetic target / Floating target / Custom content**, **Number trend / counter / formatting**, and the
**Usage pricing calculator** Motion UI section (`https://motion.dev/ui/sections/react-pricing-usage-slider`,
which is a draggable slider driving live animated figures — the closest shipped thing to P1's quote rule).
Those demo pages are public. Full source is a Motion+ benefit (https://motion.dev/plus, a one-time
payment), and members get it through the Motion+ MCP server — this session's client exposes
`search-motion-source` but no resource reader, so the URIs are named rather than inlined.

---

## SIGNATURE

⛔ **THE SPREAD STAYS AND THE DEPTH LADDER IS BORN FROM IT.**

`src/components/Spread.tsx` is already the one object on this tab that exists nowhere else in the product
and could not: **812 outlined circles, one per settled job, on a log axis from £400 to £1.03m, each
field's median filled and labelled in its own hue, the middle half behind it as a band, the axis capped
`⊦ … ⊣`.** It is the only surface in Pantara that draws every row instead of a summary of them.

**What it claims, and what it cannot yet support:** *"One outlined circle per settled job."* Today that
claim is false by 113 (fault 1), two of its rows contradict themselves (fault 2), and **not one of the 812
marks can be read** — the only affordance is an `aria-hidden` `title` attribute that never fires on touch.

The ladder is the Spread seen from the side, for one field, and it draws the claim the Spread only
gestures at: **how many settled below this number, how many above, and where yours would land.** Together
they are the tab's whole argument as two objects — the market from above, and your own number inside it —
and neither could sit on any other tab in this product.

**A blank row on a chart of 812 points is the most persuasive thing this product could draw.** Growth and
Compliance already print theirs. Fault 2 is the reason they print the wrong sentence, and it is four lines
to fix.

---

## TWO DECISIONS OF MY OWN

### ① VISUAL / MOTION — **THE QUOTE RULE**

*Bound to:* a member typing a number into the Depth Ladder's one input.
*Reversed:* clearing the input; the rule leaves and the ladder is exactly what it was.

A price reference that cannot be asked a question is a table. Type `£30,000` and a hairline rule in
`--color-ink` lands across the ladder at your price, and the two cumulative fills **re-weight around it**
— the side you are cheaper than darkens to `solid`, the side you are dearer than stays at 38%. The count
beside it re-spins with

```tsx
<AnimateNumber trend={(old, val) => Math.sign(val - old)}>{below}</AnimateNumber>
```

so **the digits spin up as your quote climbs past more jobs and down as it falls back**. `SYSTEM-9` §④
rule 2 is satisfied literally: reverse this animation and it states the opposite fact. It resolves on
`lively` — the token `motion.theme.ts` reserves for *"a figure the record moved"* — and the rule's travel
is driven by `useTransform` off the drag position (`motion://examples/react/use-transform`), one motion
value, not one per row.

⛔ **At rest there is no rule and the ladder is complete.** Under `prefers-reduced-motion` the rule is
simply *there* at its new position, as everything on this tab already is.

### ② FUNCTIONAL — **THE QUOTE, AND THE CHAIN AFTER IT**

*Bound to:* a number entered on any field's ladder.
*Reversed:* clearing it returns the ladder to the field's own distribution.

Lens 4 asks what belongs *after* an interaction. A quote is a decision, so it carries its consequences,
each from a function this module or its neighbours already export:

| after you type a number | where it comes from |
|---|---|
| *"dearer than 41 of 107 settled"* | `SpreadRow.points.filter()` — already on the page |
| *"3 open jobs in this field are asking less than you"* → `/market?d=PR` | `BRICKS` open rows, already imported |
| *"a project of this size settles at £210k across 5 bricks"* | `blockMarket()` — **already computed and already rendered on `/consensus`** |
| *"work like this is taken in 7 days"* | `fillVelocity()` |
| **Watch this level** | writes the threshold through P4 and lands in the Inbox when it is crossed |

**Nobody can do any of that on this tab today, and no other tab in this product could.** The Market shows
you what is open; the Analyst prices a draft; only the Consensus holds every settled row, and it is the
only place the question *"is my number reasonable"* can honestly be answered.

⛔ **And the refusal comes with it, unprompted.** Type a number for Growth and the ladder does not appear:
*"Growth is not open to new work, so there is no distribution to place your number in — whatever the
record holds in it."* Standing rule 7: the wall is a condition on the read, not a caption over a read that
already happened.

---

## PROPOSED — shared

*For the co-ordinating pass. Nothing here was touched by this agent.*

| # | file | change | why |
|---|---|---|---|
| **S1** | `src/lib/consensus.ts:29` `:150` `:267` | `priceable()` must gate `demandTemperature`, `fillVelocity` and `settledSeries` as it already gates `priceReference` `:94` and `spread` `:305` | Round two's P1 named four sites; two were done. Growth prints *"there is no market"* and then a market temperature, a fill velocity and a price series. **Fault 3.** `settledSeries` is also read by `/`, `/wire` and `/market` |
| **S2** | `src/lib/consensus.ts:105` `:319` | `thin: priceable(d.id) && settled.length < THIN` | A closed field's gated array is empty, so `thin` is true for it, so `Spread.tsx:96` prints *"too thin to price"* about a field holding 82 settled rows. **Fault 2** |
| **S3** | `src/components/draw.tsx:229-330` | `Area` must render `name` as a resting `<figcaption>`, and must state its own gaps from `SeriesPoint.n` rather than drawing 40px of nothing | Round two's S2 landed its null half only. **Five of twelve sparklines now render nothing at all, with no caption saying why.** Affects every `Area` in the product. **Fault 6** |
| **S4** | `src/app/consensus/[view]/page.tsx:128` — `tone={h.solid}` | `tone={h.deep}`, as `Spread.tsx:127` already does | ⛔ **This is the answer to the open question recorded in `3d8f85c`'s commit message.** That commit says *"solid fills, deep writes — applied product-wide"*, then *"43 failures remain… the next step is to read the computed background of one failing element per route in the browser instead of guessing at a pattern."* **I did that for this tab: the ground is plain `rgb(255,255,255)` and the ink is `h.solid`.** It *is* solid-on-surface — the sweep's grep missed it because the site is a `tone=` prop on `SpringNum`, not a `color:` declaration. **10 of this tab's 11 remaining failures, 2.15:1 to 2.95:1** |
| **S5** | `src/components/SavedViews.tsx:90` | `--color-ink-4` used as **text** for `watching`, at 2.09:1 | `globals.css:34` now declares it *"⛔ MARKS, RULES AND DISABLED. NEVER TEXT."* The product's own stated rule, broken in this tab's file. It is the last text use of ink-4 on the tab |
| **S6** | `src/app/globals.css:722` | `.cons-fill`'s two-column collapse gives the bar a computed width of **`0px`** | Measured `grid-template-columns: "300px 0px"` at 390, all three rows. Round two's S5, unchanged. **Fault 13** |
| **S7** | `src/components/Layer.tsx` count badge | 2.18:1 on the active pill | Unreadable on **every** layer page in the product, not only this tab's three. Round two's S6 |
| **S8** | `src/components/prim.tsx` `H` → `MarkRule` | renders **`1.5px`** radius | `SYSTEM-9` §② asks every tab agent to report any radius outside the five. Found on `/prices` and `/limits`. Round two's S7 |
| **S9** | `src/lib/consensus.ts:371` | `closedShare` has no `THIN` floor, while `medianDays` fourteen lines below is floored for exactly that reason | *"Two closed projects is not a duration"* — nor a rate. Printed eight inches apart on one screen. **Fault 12.** Round two's S8 |
| **S10** | `src/lib/consensus.ts:172` + `src/components/Cartogram.tsx` | `regulatoryReach()` has **no rendered consumer in `src/`**, and `/limits` card 2 says *"this map draws…"* about a drawing that does not exist | Restore into the dark Doorway's register (it is painted for `--color-oink*` and needs a ground), or delete the component, the function and the word "map". **Fault 10.** Round two's S10 |
| **S11** | `src/components/Spread.tsx` and `src/app/market/page.tsx:306` | two components named `Spread`, different prop shapes | Rename one. Round two's S9 |
| **S12** | `src/lib/seed.ts` | `DOMAINS` marked `open: false` still hold **113 settled bricks**, and every open domain has **n ≥ 61**, so `THIN = 3` fires for **zero** fields | ⛔ **The constraint the whole tab is built to demonstrate never triggers on real data.** `/limits` leads with it. Either the seed thins one category, or `/limits` stops leading with a rule that does not bind. **Marked `raised`** — it is a data decision, not a surface one. **Fault 8** |

---

### Round row, for `ROUND-9.md`

`consensus` · round 3 · **R** — researched, `notes/consensus.md` written, no source file touched.
Four of round two's faults closed, eleven still live and re-measured, **three new** (the 925/812
denominator, the double refusal on one row, the gating applied to two of four functions), one round-two
finding corrected as overstated (B12a), and one alarming number verified as a measurement artefact and
NOT filed.
