# consensus — round 2

**Tab:** The Consensus · routes `/consensus`, `/consensus/prices`, `/consensus/views`, `/consensus/limits`
**Owns:** `src/app/consensus/page.tsx` · `src/app/consensus/[view]/page.tsx` · `src/components/Spread.tsx` ·
`src/components/Cartogram.tsx` · `src/components/SavedViews.tsx` (and reads `src/lib/consensus.ts`, shared).
**Read-only pass.** Every figure below was read off the rendered page at 1440 and 390 on `localhost:3300`,
not off the source. Screenshots and probes in the session scratchpad.

---

## MEASURED

### Page geometry, rendered

| route | 1440 scrollH | 390 scrollH | body text | h-overflow |
|---|---|---|---|---|
| `/consensus` | 2215px | 3127px | 2151 chars | none (1440/1440) |
| `/consensus/prices` | 1551px | **4780px** | 2252 chars | none |
| `/consensus/views` | **900px** (= the viewport, exactly) | 893px | **841 chars** | none |
| `/consensus/limits` | 1238px | 2685px | 2497 chars | none |

`/consensus/views` ends at **y≈595 in a 900px viewport**. Two-fifths of the page at 1440 is empty paper.
It is the sparsest surface in the tab by a factor of three and the only one that does not fill a screen.

### What the record actually holds, as printed

- **913** settlements in the distribution · **84** unclaimed · **0** fields too thin to price.
- 12 fields, **all 12 priced**, n from **19** (Compliance) to **107** (Protocol Engineering).
- Spread axis: **£400** cheapest settled → **£1.03m** dearest. Medians £441k (Capital) → £3.1k (Introductions).
- Blocks: **24** running or finished, **2** closed, **0** stalled. `medianDays` correctly refused (2 < THIN).
- Bands: 5 / 6 / 13 blocks; closed share **0% · 0% · 15%**.
- Fill by shape: **6 · 5.5 · 6** days.
- Demand `shrunk` across all 12 fields: **0.02 → 0.15**, market mean **0.06**.

### DOM and motion

- `/consensus` renders **961 elements at `9999px` radius** — 913 settlement circles + 12 medians + 12
  density bands. Off-token radii on the tab: **`2px` ×12** (`Spread.tsx:93`, the field swatch),
  **`1.5px` ×2** (`prim.tsx` `H`'s `MarkRule`, shared), `3px`/`5px` (Shell topbar, shared).
- At rest with JS disabled: `913 / 84 / 0` and every median render their true values. **Correct at rest, confirmed.**
- `prefers-reduced-motion: reduce` at 120ms: `.sp-row > div` opacity `1`, transform `none`. **Correct.**
- Console: **zero errors** on all four routes at both widths.
- Total motion on the tab: the Spread's 420ms `rise` stagger, `.sp-band` `scaleY(1.35)` on row hover,
  `SpringNum`, and the `Area` crosshair. **`/consensus/limits` has no motion at all beyond page arrival.**

### Contrast (the audit `ROUND-9.md` requires each tab to run over itself)

**57 elements under 3:1 across the four routes.**

| route | count | the worst, and what it is |
|---|---|---|
| `/consensus` | **23 @ 1.99:1** | every one of the 11 Spread axis labels (`£500` … `£1.00m`) and **every field's sample size** (`87 settled`, `19 settled` …) — `--color-ink-4` `#b8b1bd` on paper |
| `/consensus/prices` | **31** | the `£` on every price at **2.15–2.95:1**; every trend note (`speeding up by 1.7`) at 2.09:1; the LayerBar count badge at 2.18:1 |
| `/consensus/views` | 2 | **`watching` at 2.09:1** — the resting state of a saved view is the least legible string on its own page |
| `/consensus/limits` | 1 | LayerBar count badge 2.18:1 |

⛔ **And the 34px headline prices fail their own large-text bar.** `/consensus/prices` writes each median in
`h.solid` on white: Gold **2.60:1** · Sky 2.36:1 · Peach 2.22:1 · Amber 2.15:1 · Lime **2.11:1** · Teal 2.95:1.
Six of twelve headline figures are under 3:1. `SYSTEM-9.md` §② states the rule verbatim — *`solid` fills,
`deep` writes* — and `Spread.tsx:127` already obeys it (`color: h.deep`). The price cards do not.

---

## BROKEN

### B1 · ⛔ The caption contradicts the chart, across two routes — the named fault, and it is here

`src/lib/consensus.ts:161-166` prints the refusal
> **"Why is Growth and Compliance empty?"** … *"They are not absent from the market; they are not open yet."*

`/consensus/prices` prices both: **Growth £13.0k, median of 82** and **Compliance £51.7k, median of 19**, each
under a chip reading *"not open yet"*. The Spread draws 82 and 19 circles for them. **101 settlements in two
fields the tab calls empty.** A category that has never opened cannot hold 82 settled jobs.

Reproduce: open `/consensus/limits`, read card 5; open `/consensus/prices`, read cards 3 and 11.

(Grammar too: `Why is Growth and Compliance empty?` — compound subject, singular verb, from
`DOMAINS.filter(d => !d.open).map(d => d.name).join(" and ")` at `consensus.ts:161`.)

### B2 · ⛔ The refusal machinery is real in the code and invisible on the screen

`thin` is **0**. Not one of the four "no figure" branches ever renders:

| branch | file:line | renders |
|---|---|---|
| Spread: *"under three settlements — no figure is printed"* | `Spread.tsx:133-137` | never |
| price card: *"Too thin to price"* | `[view]/page.tsx:109-115` | never |
| band card: *"No figure"* | `consensus/page.tsx:125-131` | never |
| fill-shape: `f.thin` → 0% bar | `consensus/page.tsx:172` | never |

The Doorway therefore prints **`0` · fields too thin to price** (`consensus/page.tsx:63`) while the paragraph
beside it promises *"A field under three settlements is left blank"* (`consensus/page.tsx:88`). **The single
constraint that makes this surface worth anything is asserted in prose and demonstrated nowhere.**

⚑ B1 and B2 have one fix and it is in the one module — see P1.

### B3 · ⛔ `settledSeries()` prints £0 for a week with no settlements, and twelve charts draw it

`src/lib/consensus.ts:222-240`. `quantile([], 0.5)` returns `0` (`consensus.ts:66`), so an empty week yields
`{ value: 0, n: 0 }`. The row **carries `n`** and both pages throw it away:

```
consensus/page.tsx:40      spark: settledSeries(d.id, 14).map((s) => s.value),
[view]/page.tsx:62         spark: settledSeries(d.id, 14).map((s) => s.value),
```

Measured off the rendered `path.area-line` on `/consensus/prices`: Capital's 14 weeks plot
`y = 35,35,35,35,28,35,5,35,35,35,35,35,35,32` where **35 is the zero floor**. Ten of fourteen weeks are £0.
Every sparkline on the page reads *"the price of this field collapsed to zero for ten weeks and spiked twice."*
It is not a price trend; it is an artefact. **The module that exists so a drawing and its sentence cannot
disagree is itself drawing a figure it does not have** — and `settledSeries` is also read by `/`, `/wire` and
`/market`, so the same zero is plotted on four tabs.

Compounding it: the twelve sparklines carry **no caption, no axis and no value at rest** — `Area`'s `name` prop
is passed (`[view]/page.tsx:149`) and nothing renders it. A stranger cannot tell what the line is.

### B4 · ⛔ The fill-by-shape caption asserts a difference its own chart refutes

`consensus/page.tsx:158-181`. Caption: *"A brick with people waiting behind it does not fill like one that
stands alone."* Chart: **6 days · 5.5 days · 6 days.** Bars at 100% / 91.7% / 100% of one another. They fill
identically, and the one drawn *shorter* (faster) is "Inside a project" — the opposite of what the sentence
implies. Scaled from zero, three near-identical values make three near-identical bars: the chart carries
no information whatever.

Also: the three bars are `--color-open` (steel), `hue.solid` and `--color-delivered` (amber) —
`consensus/page.tsx:173`. Amber means *delivered, waiting on a person* everywhere else in the product and
steel means *nobody holds it*. Two state hues spent on shape categories. `SYSTEM-9.md` §②: *a hue is never
spent on decoration.*

### B5 · ⛔ That chart does not exist at all below 680px

`src/app/globals.css:687`
```css
@media (max-width: 680px) { .cons-fill { grid-template-columns: minmax(0,1fr) auto !important; row-gap: 6px !important; } }
```
The row is `190px | bar | 92px` (`consensus/page.tsx:167`). Collapsing to two columns puts the bar in an
`auto` column with no intrinsic width. Measured `grid-template-columns` at 680 and at 390:
**`585.375px 0px`** and **`300px 0px`** — the bar's computed width is **`0px`** at both, inner fill `0px`.
At 390 the panel is three labels and three numbers with nothing between them.

### B6 · ⛔ Twelve cards, twelve links, and every one of them leads nowhere

`[view]/page.tsx:95` — each field card links to `/consensus?d=${d.id}`. The root page reads `focus` at
`consensus/page.tsx:24` and spends it on **`hue` and nothing else**; `series` (line 32) and `rows` (lines 35-41)
are computed from it and never rendered.

Measured: **`document.body.innerText` at `/consensus?d=CP` is byte-identical to `/consensus`.** Clicking
"Capital" on a page full of prices destroys your context and shows you the same page in a different colour.

And the reset that would undo it never appears: `[view]/page.tsx:87` renders "All fields" only when `focus`
is set on `/consensus/prices`, which nothing links to. Dead control, dead branch, twelve dead links.

### B7 · ⛔ The grid cartogram named in this tab's charter is dead code

`Cartogram` is imported at `consensus/page.tsx:7` and `[view]/page.tsx:7` and **rendered on neither route.**
`regulatoryReach()` is computed at `consensus/page.tsx:30` and `[view]/page.tsx:55` and consumed nowhere; it
is imported by no other file in the product (checked across `src/`). Meanwhile:

- `/consensus/limits` card 2 says *"…so **this map** draws the brick's jurisdiction and not the holder's"* —
  a refusal about a drawing that is not on the page.
- The "One computation" panel lists `regulatoryReach()` as one of the six functions this surface reads.

`Cartogram.tsx` is also painted for a dark room it no longer has (`rgba(246,246,247,…)`, `--color-oink*`
throughout), so restoring it means giving it a ground.

### B8 · ⛔ "the same six functions" is false in the file that renders the eleventh

`[view]/page.tsx:194-204`: *"This page, the Market's price reference and the Analyst's pricing read the same
six functions"* — then lists six, one of which (`regulatoryReach`) is rendered nowhere, and omits
`spread()`, `blockMarket()` and `fillByShape()`, all three of which the root page renders. `consensus.ts`
exports **eleven**. The manifest of the one computation disagrees with the computation.

### B9 · ⛔ "Saved views" are not saved, cannot be deleted, and notify nobody

`src/components/SavedViews.tsx:23` — plain `useState` with two seeded rows. Measured:

- Press **Follow** twice → **two identical rows**, both accepted (`localStorage` empty, key is
  `${domain}-${metric}-${i}`, line 71).
- **Reload → both added rows are gone.** The page's own promise, `[view]/page.tsx:32`: *"Write a condition
  once … and it is answered against the record **every time you open this**."* It is not.
- **No delete.** Buttons on the page: the rail's `All 20`, one unnamed, and `Follow`. Rows only accumulate.
- Therefore `AnimatePresence`'s `exit` (line 72) **can never fire**. Motion that no state reaches.
- Switch the metric to *median days to claim* and the value box keeps **40000**: the row reads
  *"Protocol Engineering · median days to claim passes above 40000"*. Accepted silently. No unit, no `£`,
  no clamp, no label on the input.
- **Nothing is notified.** "Follow" writes no row to the Inbox, no link back to the field, no history of
  when the threshold was last crossed. A chain started and abandoned mid-mechanism.

### B10 · ⛔ "pin" survives on two surfaces and there is still no pin

`[view]/page.tsx:29-32` carries a comment saying §AA4 fixed exactly this. It fixed the comment.
Still rendered today: `consensus/page.tsx:68` → *"Your saved views · **12** · you can pin"*, and
`[view]/page.tsx:73` → *"**12** fields you can pin"*. There is no pin control anywhere on the tab, and
**12 is the count of priced fields, not of saved views (2)** — the LayerBar pill for `views` shows `12` from
`count()` at `[view]/page.tsx:68`, so the tab's navigation advertises a quantity the page does not contain.

### B11 · ⛔ Two of the four front doors go to the same place, and three show the same number

`consensus/page.tsx:65-70`: *"What a field pays"* → `/consensus/prices`, *"How fast it gets taken"* →
`/consensus/prices`. Two doors, one destination, and there is no "how fast" section on that page — it is a
`Cell` inside each card. Figures printed: **12 · 12 · 12 · 6**. The counts are decoration.

### B12 · The Spread's own faults, at width

- **≤760px every median label overlaps its field name.** `globals.css:614` makes
  `.sp-cell > span:first-child` static and full-width below 760; the absolutely-positioned `£x` label at
  `top: 3` (`Spread.tsx:125-129`) then sits inside its box. Measured `collide: true` on **all 12 rows at 760,
  600 and 390**. At 390 it resolves visually by luck of the `margin-top: 18px` on line 615; at 600–760 it does not.
- **913 data points whose only affordance is `title=`.** `Spread.tsx:112` — the OS tooltip, ~1s delay,
  unstyled, unreachable on touch, `aria-hidden`, no `tabindex`. Each point knows its brick code
  (`CP-0304 · £49.1k`) and `/brick/CP-0304` returns **200**. The point does not link to it.
- The row link goes to `/market?d=CP` — correct and good — but it means the whole distribution is one
  destination: you cannot open the £1.03m outlier you just found.
- `Spread.tsx:93` `borderRadius: 2` — not one of the five platform radii.

### B13 · A rate computed from five rows, on a surface whose whole argument is n ≥ 3

`consensus.ts:305` computes `closedShare` for every band regardless of how many have closed. Bands 1 and 2
print **"0% of them have closed"** under a StackBar that is 100% one colour, from 5 and 6 blocks with zero
events. `medianDays` in the same function is refused for exactly this reason (`consensus.ts:283-285`:
*"two closed projects is not a duration"*). Two closed projects is also not a closure rate.

### B14 · Dead imports and dead compute on both routes (`force-dynamic`, so it re-runs per request)

`consensus/page.tsx`: `Link`, `Room`, `Shelf`, `H`, `Chip`, `Refusal`, `Empty`, `Money`, `DomainMark`,
`Area`, `Columns`, `Cartogram`, `SavedViews`, `DOMAIN_HUE`, `gbp`, `compact` — imported, unused.
`series` (32), `reach` (30), `rows` (35-41) — computed, unrendered. `rows` alone runs
`settledSeries(d.id, 14)` **twelve times** = twelve 26-week scans of `BRICKS`, discarded, on every request.
`Big` (191) and `Cell` (200) — dead functions.
`[view]/page.tsx`: `Room`, `Shelf`, `Columns`, `StackBar`, `Cartogram`, `Money`, `Empty`, `Refusal`,
`compact` unused; `reach` (55), `series` (53), `settled` (52) computed and unrendered.

### B15 · Naming collision worth one line

`src/app/market/page.tsx:306` renders a different component also called `<Spread>` with a different prop
shape (`p25/median/p75/low/high/hue`). Two `Spread`s in one product.

---

## PROPOSED

### P1 · ⛔ THE ONE CHANGE THAT MAKES FIVE SURFACES HONEST — exclude closed categories from the distribution

Both B1 and B2 come from one thing: the seed settles work in categories the product says have never opened.
Make the module refuse them. In `src/lib/consensus.ts`, at the four places that filter settled bricks
(`priceReference` :74, `spread` :253, `fillVelocity` :113, `demandTemperature` :36):

```ts
import { DOMAIN_BY_ID } from "./taxonomy";
/* A category that is not open yet has no market, so it has no price. The record
   holds rows in it; the DISTRIBUTION does not, and the surface says how many. */
const priceable = (d: DomainId) => DOMAIN_BY_ID[d].open;
```
and gate the settled set on it. **What that does, with no other edit:**

| surface | before | after |
|---|---|---|
| Doorway stat (`consensus/page.tsx:63`) | `0` fields too thin to price | **`2`** |
| Spread (`Spread.tsx:133`) | branch never renders | two rows print *"under three settlements — no figure is printed"* |
| price cards (`[view]/page.tsx:109`) | branch never renders | Compliance and Growth print *"Too thin to price"* |
| limits card 5 | a false sentence | **a true one** |
| LayerHead on `/prices` | `12` fields with enough settlements | `10 of 12` |

Then rewrite the refusal (`consensus.ts:161-166`) so it carries its own denominator, per `SYSTEM-9.md` §⑤.3:

```ts
{
  question: `Why can I see ${DOMAINS.filter(d => !d.open).length} categories that are not open?`,
  why: `${DOMAINS.filter((d) => !d.open).map((d) => d.name).join(" and ")} are listed because the taxonomy holds them, and priced at nothing because the market does not. A category is opened when its deliverables are objectively verifiable and demand exists — not before, and not to make a grid look full.`,
  missing: "category — staged expansion, no distribution",
}
```

⚑ **Marked `raised`**, per standing rule 4: whether the seed should also stop generating settled rows in
closed categories is a data decision the co-ordinating pass owns. Either way, the module must be the thing
that refuses, so the refusal is one line and not twelve.

### P2 · ⛔ Teach the one module to say "no figure this week", and stop four tabs drawing £0

`src/lib/consensus.ts:222-240` — return the refusal instead of a zero:

```ts
export function settledSeries(domain: DomainId | null, weeks = 26) {
  const out: { label: string; value: number | null; n: number }[] = [];
  /* … unchanged … */
    out.push({
      label: new Date(hi).toISOString().slice(5, 10),
      /* ⛔ A week with no settlement has no median. Zero is a price and this is
         not one — the same floor the rest of this module holds. */
      value: rows.length ? Math.round(quantile(vals, 0.5)) : null,
      n: rows.length,
    });
  return out;
}
```
and give `Area` (`src/components/draw.tsx:229`) a null-aware path so a gap is a gap:

```tsx
// values: (number | null)[]
const real = values.map((v, i) => [v, i] as const).filter(([v]) => v !== null) as [number, number][];
const max = Math.max(...real.map(([v]) => v!), 1), min = 0, span = max - min || 1;
const segs: string[] = [];
let run: string[] = [];
values.forEach((v, i) => {
  if (v === null) { if (run.length > 1) segs.push(run.join(" ")); run = []; return; }
  const [x, y] = pt(v, i); run.push(`${run.length ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`);
});
if (run.length > 1) segs.push(run.join(" "));
const line = segs.join(" ");
```
Then caption it, because a chart with no caption is what B3's second half is:
```tsx
<Area values={spark} height={40} hue={h.solid} flat money
      name={`${d.name} · median settled per week, 14 weeks`} />
/* and render `name` as a <figcaption> with the count of weeks that had none:
   "5 of 14 weeks settled nothing — those weeks are a gap, not a zero" */
```
⛔ This is a shared file and a shared function; it is listed again under **PROPOSED — shared**.

### P3 · `/consensus/prices` — rebuild it as a ruled index, not a 4×3 card grid

**Reference furthest from what this product looks like: 19–86** (refero `7a8c99db`, full style opened).
Pantara's default is rounded cards on pale grounds; 19–86 is *"full-width list structure, crisp 1px
horizontal rules, tight tabular alignment, small dot markers, an oversized typographic monument, no colour,
no shadow, no softness."* Take its **composition** — a ruled index with a header row — and express it in
Pantara's tokens. Structure taken verbatim from the style's own component spec:

> **Table Row** — `paddingTop: 5px`, `paddingBottom: 8px`, `border-bottom: 1px solid` …
> **Table Header Cell** — `paddingBottom: 12px`, `border-bottom: 1px solid` …

In Pantara: the rule is `--color-line-2`, the ink is `--color-ink`, the dot marker is the field's
`solid` (already the Spread's vocabulary at `Spread.tsx:93`), figures are JetBrains, the monument is the
one Archivo number. One row per field:

```
●  Capital            ▁▃▅█▅▃▁▁▁▁▁▁       £441k     87 settled     7 days     ▸ watch
   ────────────────────────────────────────────────────────────────────────────────
```

**The per-field object inside each row is a distribution histogram, taken from Deel Salary Insights**
(refero screen `c3df9b2e`, image opened). Deel's mechanism: a field of pale bars with **exactly three
darkened bars anchored and labelled `LOW $59K · MEDIAN $116K · HIGH $177K`**. It reads in one glance and it
is honest about shape in a way a 8px quartile strip (`[view]/page.tsx:122-137`) is not. Pantara already
holds every point — `SpreadRow.points` (`consensus.ts:243`) — so this is computable today:

```tsx
/* Deel Salary Insights (refero c3df9b2e): the distribution as bars, with LOW,
   MEDIAN and HIGH the only three filled. Pale bars are the rest of the field. */
function Distribution({ points, p25, median, p75, low, high, hue }: …) {
  const BINS = 14;
  const lo = Math.log10(Math.max(1, low)), hi = Math.log10(Math.max(10, high));
  const bins = Array(BINS).fill(0);
  for (const p of points) bins[Math.min(BINS - 1, Math.floor(((Math.log10(p.gbp) - lo) / (hi - lo)) * BINS))]++;
  const peak = Math.max(...bins, 1);
  const anchor = (v: number) => Math.min(BINS - 1, Math.floor(((Math.log10(v) - lo) / (hi - lo)) * BINS));
  const [a, m, z] = [anchor(low), anchor(median), anchor(high)];
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${BINS}, 1fr)`, gap: 3, alignItems: "end", height: 46 }}>
      {bins.map((n, i) => (
        <span key={i} style={{
          height: `${Math.max(6, (n / peak) * 100)}%`, borderRadius: "var(--r-xs)",
          /* ⛔ `solid` fills — SYSTEM-9 §②. The three anchors are the fill; the
             rest of the field is the same hue at 22%. */
          background: [a, m, z].includes(i) ? hue.solid : `color-mix(in srgb, ${hue.solid} 22%, var(--color-sunk))`,
        }} />
      ))}
    </div>
  );
}
```
with the three anchors labelled beneath in `h.deep` — `£1.6k LOW · £3.1k MEDIAN · £9.4k HIGH` — which
fixes six of the contrast failures by construction.

**And the ordering, taken from Mercury Insights** (refero screen `7cd48d88`, image opened): one tab row
above one ranked list — *Source / Category / GL Code*. Pantara's four:

```
What it pays  ·  How fast it fills  ·  Open per filled  ·  How many settlements
```
Twelve cards that can only be read in one order become one index with four. `DO NOT REMOVE FUNCTIONALITY`
is honoured: every figure on today's card survives into the row; the sparkline moves inline; the "not open
yet" chip becomes the row's refusal (P1).

Mercury also demotes the pence (`$1,000,000` `.00` smaller and lighter) — do the same with the denominator,
so `£441k` and `87 settled` are **one figure** rather than a headline at 800 weight beside a count at 1.99:1.

### P4 · Fix the fill-by-shape chart by putting all three on one track — Mercury's segment bar

Mercury's bars are **segments positioned along one shared track**, not bars grown from zero: each row's
segment sits where its share falls in the running total, so eight rows read as one distribution. Applied to
6 / 5.5 / 6 days, a 0.5-day difference becomes a visible offset instead of an invisible length. Replace
`consensus/page.tsx:163-182` with a shared axis of **0 → max days**, a caret per shape, and a caption that
says what the chart says:

```tsx
/* The caption must be computed, never asserted. */
const gap = Math.max(...fills.map(f => f.medianDays)) - Math.min(...fills.map(f => f.medianDays));
<span>
  {gap < 1
    ? <>All three shapes fill within <span className="fig">{gap.toFixed(1)}</span> of a day of each other. Waiting on another brick does not, on this record, slow a job down.</>
    : <>A brick with people waiting behind it takes <span className="fig">{gap.toFixed(1)}</span> days longer.</>}
</span>
```
⛔ **That is the fix for the fault this tab has had before**: the sentence is derived from the same numbers
the drawing is, so it cannot contradict it. Do the same for every caption on the tab.

Colours: drop `--color-open` and `--color-delivered`. One measure, one hue — `SURFACE_HUE.consensus`
at three densities, with the slowest at full `solid`.

And the container: `globals.css:687` must not collapse the track to a zero-width column. A single
full-width track element with three absolutely-placed carets has no grid to collapse.

### P5 · `/consensus/views` — the Stocktwits watch column, and a saved view that plots itself

**Reference: Stocktwits Watchers** (refero screen `f75df97a`, image opened). Ranked table, sparkline per
row, right-aligned figures, and **the last column is a single watch toggle per row**. That is the "pin"
this tab has promised twice (B10) and never built. Two changes and the promise is kept:

1. **Put the watch toggle on the price index (P3).** Watching a field from the row you are reading it in is
   the entire interaction; a separate page with three `<select>`s is not.
2. **A saved view must draw itself.** Today a threshold is three words and a 2px left border. It should be
   the field's `settledSeries` with a **dashed rule at the threshold**, so *crossed* and *approaching* are
   visible rather than asserted. The data already exists and is already imported.

Stocktwits' other steal: **rows it cannot show are still present and still ranked** (`Upgrade to Edge` in
place of the figure). That is exactly the register for the thin fields from P1 — the row exists, ranked,
with the reason where the number would be. The refusal becomes part of the ranking rather than a footnote.

Also on this page: replace the three raw `<select>` elements (`SavedViews.tsx:49-59`, `sel` at :103) — they
render the browser's own chevron and are the least designed control on the tab — with the product's own
`Chip`/popover, already built in `FilterBar.tsx`. Add a delete on each row (which is also the only thing
that makes the `AnimatePresence` exit at `SavedViews.tsx:72` real). Persist to `localStorage` under one key
so the page's own sentence becomes true. Guard duplicates.

**Follow the chain** (Lens 4): a crossed threshold must arrive somewhere. `lib/outside.ts` and `InboxView`
already exist — a triggered view writes one Inbox row naming the field, the measure, the threshold, and the
value that crossed it, linking back to `/consensus/prices#<field>`.

### P6 · `/consensus/limits` — make the refusal a drawing, not six cards

Six paragraphs in six cards is the most text-per-pixel on the tab and its only motionless surface. Two moves:

1. **Merge the duplicate.** Cards 1 and 6 are the same refusal twice (`events table — absent` /
   `events table — does not exist`), and the hard-coded seventh at `[view]/page.tsx:173-177` is what makes
   the count 6. Five distinct questions, counted as five, everywhere.
2. **Draw the record's edge.** The page claims the record runs out and never shows where. A single figure —
   twelve fields on one axis of `n`, with the `THIN = 3` line drawn across it and everything below it blank —
   would make the tab's whole argument visible in one object. After P1 that figure has two fields under the
   line and ten above, which is the first time this page has had anything to draw.
3. **Rewrite "the same six functions"** (B8) as the eleven the module exports, generated from the module
   rather than typed — a list of function names typed by hand next to a module is a manifest that will
   drift again.

### P7 · Restore the cartogram, or delete it and its sentence

`regulatoryReach()` and `Cartogram.tsx` are 122 lines and a whole computation nobody sees (B7).
`Cartogram` is painted for a dark ground, and the Doorway on `/consensus` is `tone="dark"` — so the natural
home is a dark room on the root page, directly under the Spread: *where the unclaimed work is*, beside
*where the settled money landed*. Its refusal on `/consensus/limits` then describes a drawing that exists.
If it is not restored, card 2's *"this map draws…"* must lose the word "map".

### P8 · The dead links (B6), and where each should go

- Field card / index row → `/consensus/prices?d=<id>` (same page, filtered in place), **not** `/consensus`.
  Then "All fields" at `[view]/page.tsx:87` finally renders and the whole branch comes alive.
- A Spread point → `/brick/<code>` (**200**, confirmed). The £1.03m outlier is one click from its own page.
- The two duplicate doors (B11) → *"How fast it gets taken"* becomes the `fill` ordering of the index:
  `/consensus/prices?by=fill`.

### P9 · Contrast, cleared for this tab

- `--color-ink-4` (`#b8b1bd`, **1.99:1** on paper) carries the Spread axis and every sample size. Denominators
  are load-bearing on this tab above all others. Move them to `--color-ink-3` (`#8b8291`) at minimum;
  better, attach them to the figure (P3) so they inherit its weight.
- Every price on `/consensus/prices` moves from `h.solid` to `h.deep` — `Spread.tsx:127` already does it.
- `watching` on `/consensus/views` at 2.09:1 — the resting state must be readable; only *triggered* earns
  emphasis, and it should earn far more than a 2px rule (P5).

---

## REFERENCES

**refero** — all four opened; the two styles pulled in full.

| id | what it is | what it supplies here | what is NOT taken |
|---|---|---|---|
| style `7a8c99db-5ce7-4fa4-b491-8f1fcac18991` | **19–86** — architectural archive | the composition for `/consensus/prices`: a full-bleed ruled index, header cell `padding-bottom: 12px` + 1px rule, row `padding 5px/8px` + 1px rule, dot markers as the only glyph, one monumental figure as the anchor. **The reference furthest from this product**, which is 20px rounded cards on tinted grounds | its 0px radius, its pure black on pure white, its single 400 weight, its 490px display, `store_norske_ja_light` |
| style `46156b44-5f16-42f5-8257-c921ba0385c5` | **Uniswap Cup** — bracket arena | the head-to-head: two compact blocks connected by a rule, monospace numerals for every figure, and **one accent filling only the block that wins a measure** (`Active Team Score Element`). Its 8px element gap for the comparison rows | its fuchsia, its 0px corners, its `#f2f2f2` canvas, Space Mono |
| screen `c3df9b2e-3012-4825-8f83-ec71d05fd807` | **Deel — Salary Insights** (image opened) | the per-field object: a distribution as pale bars with exactly **three** filled and labelled anchors, `LOW / MEDIAN / HIGH`; and the one-row pill bar of refine controls above the chart; and a provenance sentence bound to the chart beneath it | its cornflower hero, its 3d coin illustration, its centred marketing rhythm |
| screen `f75df97a-f431-41d6-a5dc-5cd43f4ea17d` | **Stocktwits — Watchers** (image opened) | the ranked table whose **last column is a one-click watch toggle**; sparkline inside the row; and **rows that cannot be shown are still present and still ranked**, with the reason where the figure would be | its red/green P&L palette, its dark rail, its 100-row density |
| screen `7cd48d88-09e4-4744-86c4-472c1cce0303` | **Mercury — Insights, "Money in"** (image opened) | **segments positioned along one shared track** rather than bars grown from zero (the fix for B4); one tab row over one ranked list (the four orderings for P3); the demoted decimal so a figure and its denominator read as one thing | its violet, its white card-on-grey elevation |
| style `a0f473eb-…` | **Operate** — already the Spread's source, cited in `Spread.tsx:13-27` | unchanged: dotted vertical rules, outlined circles, the density band, bracketed `⊦ ⊣` end-caps | its greens |

**Motion+**

⛔ **`ReadMcpResourceTool` is not available to this agent**, so `motion://…` URIs could not be resolved to
source. `mcp__motion-plus__search-motion-source` **worked** and named the examples; the source below was
read instead from the **installed package, `motion-plus@npm:@motionplus/core@2.12.0`**, which is the same
code. Two searches returned nothing at all: `"animated chart bar graph data visualization"` and
`"cursor follow annotation tooltip"` — both replied *"Nothing in the Motion codex matched…"*. Nothing below
is filled in from taste; every API is quoted from the shipped `.d.ts` or the shipped bundle.

| uri / file | what it supplies |
|---|---|
| `motion://examples/react/line-graph` (named by search; MotionScore B) | *"An SVG line graph that uses **Cursor** and **AnimateNumber** to display changes in data points as an animated cursor annotation."* — the mechanism for the Spread's 913 points |
| `node_modules/motion-plus/dist/react-entry.d.ts:7-24` | the real `Cursor` contract |
| `node_modules/motion-plus/dist/size.cursor.js` | the real zone resolution, quoted below |
| `node_modules/motion-plus/dist/react-entry.d.ts:70-108` | `AnimateNumber`, including `trend` |
| `motion://docs/react/react-scramble-text` | `ScrambleText` — already in `SYSTEM-9.md` §④ for a figure churning to settle on hover |

**`Cursor`, verbatim from `react-entry.d.ts`:**
```ts
type CursorProps = {
    follow?: boolean;
    center?: Point;
    offset?: Point;
    spring?: false | SpringOptions;
    magnetic?: boolean | Partial<MagneticOptions>;
    matchTextSize?: boolean;
};
declare function Cursor({ follow, center, offset, spring, magnetic, matchTextSize, children, style, ...props }: CursorProps & HTMLMotionProps<"div">): react.ReactPortal | null;
declare function useCursorState(): CursorState;
// CursorState = { type, isPressed, fontSize, targetBoundingBox, target, zone }
```
**How a zone is resolved, verbatim from the shipped bundle `size.cursor.js`:**
```js
function X(t){ let e=null; if("closest" in t){ const n=t.closest("[data-cursor-zone]");
  n instanceof HTMLElement && (e = n.dataset.cursorZone || null) } return e }
```
So `data-cursor-zone` on an ancestor is read into `useCursorState().zone`, and `.target` is the element
under the pointer. **One portal for 913 points**, which is also the only way to satisfy
`SYSTEM-9.md` §④ rule 3 (*count is bounded*) — a tooltip per point would be 913 elements.

**`AnimateNumber.trend`, verbatim:**
```ts
/** - `1` — always spin upward (9 wraps to 0)
 *  - `-1` — always spin downward
 *  - `(oldValue, newValue) => number` — custom function */
trend?: Trend;
```

---

## SIGNATURE

**THE SPREAD stays, and it becomes readable.** `src/components/Spread.tsx` — 913 outlined circles, one per
settled job, on a log axis from £400 to £1.03m, each field's median filled and labelled in its own hue, the
middle half behind it as a band, the axis capped `⊦ … ⊣`. Nothing else in this product looks like it and
nothing else in this product *could*: it is the only surface that draws every row instead of a summary of
them, and it is the tab's whole argument in one object.

It is already the signature. What it is missing is the thing that makes a signature worth having:
**right now you cannot read a single one of the 913 marks.** The three changes that finish it —

1. The **Motion+ `Cursor`** annotation (above), so the pointer carries `CP-0304 · £49.1k · Capital` and the
   circle under it fills. One portal, sourced, bounded.
2. **The point links to its brick.** `/brick/CP-0304` is a live 200. The outlier is one click from its page.
3. **Two rows print "under three settlements — no figure is printed"** once P1 lands — so the refusal that
   is the tab's entire claim is *visible inside the tab's signature object*, not asserted in a paragraph
   above it. A blank row on a chart of 913 points is the most persuasive thing this product could draw.

---

## TWO INVENTIONS

### ① Visual / motion — **THE SETTLEMENT LANDS**

*Bound to:* a brick moving to `settled`. *Reversed:* a dispute freezing one.

Today a settlement enters the distribution silently and the page is identical before and after. The Spread
is a plot of **events**, and an event is the one thing a plot of events never shows.

When the record gains a settlement, its circle **arrives on the axis**: it enters at the field's median,
travels along the log axis to its own price, and the field's median marker and band re-lay themselves
around it — `x` only, no fade, because the horizontal distance *is* the information (this job settled well
above / below its field). The median figure re-spins with

```tsx
<AnimateNumber trend={(old, val) => Math.sign(val - old)}>{median}</AnimateNumber>
```
so the digits **spin up when the field's price rose and down when it fell**. `SYSTEM-9.md` §④ rule 2 —
*motion that would read identically reversed is decoration* — is satisfied literally: reverse this and it
reads as the opposite fact. It resolves on `lively`, the only token allowed to overshoot and the one
`motion.theme.ts` reserves for *"a figure the record moved"* — which is exactly what this is.

A dispute runs it backwards: the circle travels back out and the band closes over the gap.
Under `prefers-reduced-motion` the circle is simply there, as everything on this tab already is.

⛔ **At rest it is finished.** Every circle is at its true price in the served HTML, before any JS —
verified with JS disabled today, and this must not change it.

### ② Functional — **THE HEAD-TO-HEAD**

*Bound to:* selecting two fields. *Reversed:* deselecting one returns the index to its ranking.

Nobody stands in front of this tab wanting to know what Capital pays. They want to know **whether to take
the Legal job or the Front End job** — and the surface that exists cannot answer a comparison at all: no
sort, no filter, no selection, and twelve links that lead to the same dead page.

Tick two rows in the index and they bracket against each other, taken from **Uniswap Cup's** `Team Score
Block` / `Active Team Score Element` — two compact monospace blocks connected by a rule, with the accent
filling only the block that **wins each measure**:

```
LEGAL  £18.7k ██  ·  6.0 days  ·  0.08 open per filled  ·  91 settled
                  ▏
FRONT END  £26.1k ██ ·  6.0 days  ·  0.08 open per filled  ·  94 settled
           ▲ pays £7.4k more            ▲ same                ▲ deeper by 3
```
Every figure comes from the same six rows the index already prints, so a comparison cannot disagree with
the page it was made on — which is the whole doctrine of `lib/consensus.ts` applied to a question the
module could always answer and the surface never asked.

**And the chain is followed** (Lens 4): a comparison is a decision, so it carries its consequences —
*open jobs in each right now* (`/market?d=`), *what a project of this size costs in each*
(`blockMarket()`, already computed and already on the page), and a **Watch both** that writes both
thresholds at once through P5. A member arrives asking "which of these two", and leaves with the answer,
the work, and a standing alert. Nothing on this tab does that today; nothing on any other tab could.

---

## PROPOSED — shared

*Requests for the co-ordinating pass. Nothing here is touched by this agent.*

| # | file | change | why |
|---|---|---|---|
| S1 | `src/lib/consensus.ts:222-240` | `settledSeries()` must return `value: number \| null`, `null` for a week with no settlement, instead of `0` | It is printing a figure it does not have — the one thing this module exists to prevent. Read by `/`, `/wire`, `/market` **and** `/consensus`, so the £0 is plotted on four tabs. See **B3**. |
| S2 | `src/components/draw.tsx:229-244` | `Area` must accept `(number \| null)[]` and break the path at a gap; and it must render its `name` prop as a `<figcaption>` | Today `name` is accepted and discarded, so twelve charts on `/consensus/prices` and every other `Area` in the product carry no caption. |
| S3 | `src/components/draw.tsx:70` | `SpringNum`'s prefix uses `var(--room-ink-3)` with **no fallback**, so outside a `Room` the `£` inherits the figure's `tone` | Measured on `/consensus/prices`: the `£` at **2.15:1 – 2.95:1** on white, twelve times. Affects every `SpringNum` with a prefix in the product. |
| S4 | `src/app/globals.css:23-24` | `--color-ink-4` `#b8b1bd` is **1.99:1** on paper and is used for sample sizes and axis labels | `SYSTEM-9.md` §⑤.3 makes the denominator load-bearing. A token that cannot pass 3:1 must not be reachable for text; either raise it or give the product a `--color-denom`. 23 hits on `/consensus` alone. |
| S5 | `src/app/globals.css:687` | `.cons-fill`'s `max-width: 680` two-column collapse gives the bar a computed width of **`0px`** | Measured `grid-template-columns: 300px 0px` at 390. The chart does not exist on mobile. See **B5**. |
| S6 | `src/components/Layer.tsx:56` and `:63` | raw `borderRadius: 10` on the sibling pills, and the count badge at **2.18:1** on the active pill | Not a platform token; and the count is unreadable on every layer page in the product, not only this one. |
| S7 | `src/components/prim.tsx` (`H` → `MarkRule`) | renders a **`1.5px`** radius | `SYSTEM-9.md` §② asks every tab agent to report any radius that is not one of the five. Found on `/consensus/prices` and `/consensus/limits`. |
| S8 | `src/lib/consensus.ts:293-311` | `blockMarket()` computes `closedShare` with no `THIN` floor, while `medianDays` two lines below refuses for exactly that reason | *"Two closed projects is not a duration"* — nor a rate. See **B13**. |
| S9 | `src/lib/consensus.ts` + `src/app/market/page.tsx:306` | two different components named `Spread` with different prop shapes | Rename one. See **B15**. |
| S10 | `src/lib/consensus.ts` | `regulatoryReach()` has **no consumer anywhere in `src/`** while `/consensus/limits` lists it as one of the six functions this surface reads | Either the cartogram comes back (**P7**) or both the function and the claim go. See **B7**, **B8**. |
| S11 | `src/lib/taxonomy.ts` + the seed | `DOMAINS` marked `open: false` nonetheless hold **101 settled bricks**, which is what makes the tab's refusal false | The distribution fix is **P1** and lives in `lib/consensus.ts`; whether the *seed* should stop generating them is a data decision. Marked **`raised`**. |

### Round row, for `ROUND-9.md`

`consensus` · round 2 · **R** — researched, `notes/consensus.md` written, no source file touched.
