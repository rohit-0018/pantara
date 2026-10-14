# home — round 2

**Tab:** Home — the index · slug `home` · route `/`
**Owns:** `src/app/page.tsx` · `src/app/layout.tsx` · `src/components/MotionRoot.tsx` · `src/lib/manifest.ts`
**Read-only pass.** No source file touched, no install, no commit, dev server untouched on 3300.

⚑ **ONE SOURCE WAS UNREACHABLE AND I AM SAYING SO RATHER THAN FILLING THE GAP.**
`ReadMcpResourceTool` is **not available to this agent** — it is not in my tool list and
`ToolSearch "select:ReadMcpResourceTool"` and `ToolSearch "read mcp resource uri"` both returned no
match. So I could not open `motion://…` resource URIs. `mcp__motion-plus__search-motion-source` works
and returned the URIs, names, APIs and MotionScore grades, which are cited below. **For real source I
read the installed package instead** — `node_modules/motion-plus/dist/react-entry.d.ts`, which is the
actual shipped API surface of `AnimateNumber`, `ScrambleText`, `Ticker`, `Cursor` and `Carousel`. Every
prop in the code below is copied from that file, not remembered. Refero was fully reachable: styles,
screens and flows all answered, and two screen images were opened in full.

---

## MEASURED

*Chromium via Playwright against `http://localhost:3300/`, `deviceScaleFactor` 2, full scroll, both
widths. `prefers-reduced-motion` explicitly asserted `false` in the animation run so nothing below is
the reduced-motion rendering.*

### The page, at rest

| | 1440×900 | 390×844 |
|---|---|---|
| document height | **4,564px** | **8,470px** (10.0 phone screens) |
| horizontal overflow | none | none |
| DOM elements | 1,965 | 1,965 |
| console errors / warnings | **0** | 0 |
| `box-shadow` anywhere | **0** ✅ (SYSTEM-9 §② holds) | 0 |
| fonts in use | inter 955 · jbmono 553 · archivo 456 | same |
| radii census | 9999px ×61 · 10px ×52 · 20px ×50 · 2px ×37 · 40px ×24 · 14px ×9 · 1.5px ×6 · 5px ×1 | same |

⚑ **The non-token radii are NOT a rule-16 violation and I am not reporting them as one.**
`scripts/walk.mjs:392–403` counts only elements ≥24px, precisely so a 2px corner on an 11px mark is not
called drift. Every stray value above is on a sub-24px mark (`page.tsx:265` status tick, `prim.tsx:57`
StateMark rule, `Shell.tsx:119` ⌘K cap). Checked so the co-ordinating pass does not chase it.

### The vertical budget — this is the single biggest finding on the tab

| section | 1440 | share | 390 | share |
|---|---|---|---|---|
| hero room (marketing headline + 4 platform figures) | 627px | 13.7% | 816px | 9.6% |
| How a job travels | 236px | 5.2% | **939px** | 11.1% |
| Waiting on you | 246px | 5.4% | 246px | 2.9% |
| Open right now | 246px | 5.4% | 246px | 2.9% |
| market chart · your standing · every job | 588px | 12.9% | 944px | 11.1% |
| **Every place in Pantara** | **1,644px** | **36.0%** | **3,904px** | **46.1%** |
| **Built beyond the seventeen** | **394px** | 8.6% | **792px** | 9.4% |

> **The build report is 2,038px of 4,564px at 1440 — 44.7% of the page — and 4,696px of 8,470px at 390,
> 55.4%, which is 5.6 phone screens of scroll.** The member's own work — the one shelf headed
> "Waiting on you" — is **246px, 5.4%.** The first screen a logged-in member sees spends eight times as
> much of itself reporting on the software's construction as on the member.

### Motion, measured

- **35 `.arrive` elements**, all finished by ~580ms (`rise` 400ms + max 180ms delay).
- `document.getAnimations()` at 600ms: **3**. At 3,000ms: **0**.
- **After 580ms nothing on `/` moves again. Ever.** No ambient, no ticker, no loop, no idle motion at
  all. 30 `.hoverable` elements give `translateY(-3px)` on hover and that is the complete interactive
  motion inventory of the founder's home screen. *This is the mechanical answer to "the front page looks
  sad and still".*
- `.lit` count: 1 (the hero's pointer light). It is the only pointer-reactive object on 4,564px.
- 5 `.drain-hot` elements exist and **0 of them are animating** — see BROKEN ①.

### Contrast — `walk` rule 17 run over this tab

**44 elements under their required ratio.** Worst, with the measured values:

| text | measured | size / weight | colour on ground |
|---|---|---|---|
| `/welcome` `/market/cut` `/money/owed` `/consensus/prices` `/record/bea/followers` | **2.09:1** | 11 / 400 | `--color-ink-4 #b8b1bd` on `--color-surface #fff` |
| loop numeral `3` | **2.15:1** | 12 / 700 | `#fff` on delivered `#f0a020` |
| loop numerals `4` `5` | **2.62:1** | 12 / 700 | `#fff` on confirm `#12b76a` |
| `⌘K` | 3.19:1 | 10.5 / 400 | `--color-ink-3` on `--color-sunk` |
| "out of 100" · "78–96 at 90%" | 3.21:1 | 11 / 600, 10.5 / 400 | `--color-ink-3` on IN room |
| **"Browse the market"** — the page's primary action | **3.31:1** | 16 / 600 | `#fff` on brand `#ff4d2e` |
| loop numeral `2` | 3.31:1 | 12 / 700 | `#fff` on brand |
| every `<Label>` — "Find work", "Do the work", … | 3.51:1 | 12 / 600 | `--color-ink-3 #8b8291` on paper |
| shelf subs — "17 jobs, soonest first", "most looked at this week" | 3.51:1 | 13.5 / 400 | same |

⚑ The rail's active tile also measures **3.31:1** (white 10.5/600 on `#ff4d2e`). That is `Nav.tsx:91,112`,
not this tab — but `ROUND-9.md` records the rail as cleared under rule 17 and the active tile was not in
the list it cleared. Flagged, not claimed.

### Counts that disagree with the rest of the product — measured side by side

| figure | home says | the owning surface says | where |
|---|---|---|---|
| jobs open right now | **84** | **78** ("Open now · 78 listings") | `/` hero + loop card 1 vs `/market` |
| the member's live work | **17** ("Waiting on you · 17 jobs") | **30** (rail badge) and **30** (`/work`: "30 open") | `/` vs `Shell.tsx` vs `/work` |
| objectives | 276 = 258 built + 14 partial + 4 absent | `MANIFEST.tsv` holds **276 data rows** ✅ | consistent |

### Other verified facts

- **Every link on the page resolves.** All 53 unique hrefs status-checked: 52×200, `/record` 307 →
  `/record/ines`. No dead control.
- `?s=` loop links genuinely filter the Market (`held`, `verified`, `settled` each land with an active
  removable chip). **`?s=open` lands with no chip at all**, because open is the Market's default — so
  loop card 1 is the one card whose click produces no visible consequence.
- Shelf arrows work; left arrow is correctly `disabled` at rest on both shelves.
- **The credits control is visible at 620px, 700px and 900px viewport heights.** Round one's fix holds on
  this route. Lens 1's first worked example is genuinely closed here.
- The Area chart's hover readout **does** work: 24 tooltips read cleanly, `£27.0k · 04-04` …
  `£68.1k · 09-12`.
- 21 surface cards render. **All 21 say "Built".** The status field — the entire point of the section —
  now has one value.

---

## BROKEN

### ① The deadline never breathes — a CSS cascade collision kills the product's only ambient motion

`src/app/globals.css:368` — `.drain-hot { animation: drain-breathe 1.9s var(--ease-out) infinite; }`
`src/app/globals.css:741` — `.grow-x { animation: grow-x 700ms var(--ease-out) backwards; … }`

`src/components/draw.tsx:212` puts **both classes on the same element**:

```tsx
<div className={`grow-x${hot || overdue ? " drain-hot" : ""}`}
```

Same specificity (one class each), and `.grow-x` is **373 lines later in the sheet**, so its `animation`
*shorthand* wins outright and `drain-breathe` is never applied. The keyframe exists and is correct
(`globals.css:369`); it simply never runs.

**Reproduce:** load `/` at 1440, `prefers-reduced-motion: no-preference`, wait 3s, then
`document.querySelectorAll('.drain-hot').length` → **5** and
`[...document.querySelectorAll('.drain-hot')].reduce((n,e)=>n+e.getAnimations().length,0)` → **0**.

This is the one mechanism `SYSTEM-9.md §④` names for the `ambient` token — *"a deadline breathing"* — and
it has never run, on any surface that uses `Deplete`: `/`, `/work`, `/market`, `/brick/[code]`.
**Shared file → queued below.**

### ② `StateMark` is clipped mid-word in every "Waiting on you" tile

`src/components/Room.tsx:167–170` (Tile head) with `src/components/prim.tsx:44–58` (StateMark).

Measured on the six state-bearing tiles at 1440:

| label | rendered width | content width | what you read |
|---|---|---|---|
| Delivered | 43px, 42px, 39px | **74px** | "Deliv" |
| Disputed | 40px, 39px | **71px** | "Disp" |
| Held | 33px, 32px, 30px | **49px** | "Hel" |

`StateMark` carries `flex: "0 1 auto"` and `overflow: "hidden"` with a comment at `prim.tsx:47–49`
stating *"the meaning is what gives way first — never the state."* The label span inside is
`flex: "0 0 auto"; whiteSpace: nowrap` inside that `overflow: hidden` box, so when the chip shrinks the
state name is **guillotined with no ellipsis**. The chip's own stated contract is violated: the state is
exactly what gives way. Cause on this tab is `Tile`'s head — a two-line-clamped title with no
`minWidth: 0` and default `flex-shrink: 1` wins the space negotiation against the mark.

**Reproduce:** `/` at 1440, "Waiting on you" shelf, first six tiles. **Shared files → queued below.**

### ③ The index reports 84 open jobs; six of them the member cannot see

`src/app/page.tsx:41` — `const open = BRICKS.filter((b) => b.state === "open");`

`src/lib/market.ts:36–40` defines the gate the rest of the product uses:

```ts
export function visibleBricks(): Brick[] {
  const rooms = myRooms();
  return BRICKS.filter((b) =>
    b.visibility === "public" || (b.society && rooms.includes(b.society)) || b.issuer === ME || b.holder === ME);
}
```

Home bypasses it. Same bypass at `page.tsx:43` (`settled`), `:48–52` (`byState`, which feeds the
"Every job on Pantara" StackBar) and `:54–58` (`byDomain`, which feeds "Open work by field").

**Reproduce:** `/` hero reads **84 jobs open right now**; `/market` reads **Open now · 78 listings**. Two
surfaces, one question, six jobs apart — and the six are jobs inside societies the member has not joined,
i.e. the honest index is counting work as available that the member is walled out of.

### ④ Three definitions of "my work", on one screen, at one time

- `src/app/page.tsx:39` → `holder === ME && ["held","delivered","disputed"]` → **17**
- `src/components/Shell.tsx:26` → `holder === ME && !["settled","returned","expired"]` → **30**
- `/work` header → **"30 open"**

The rail badge reads **30** and the shelf 246px to its right reads **"17 jobs, soonest first"**. Commit
`AA4 · the counts that contradicted each other` fixed exactly this class of fault in `Shell.tsx` and left
the index out of the sweep. Home's 17 is arguably the right *semantic* set for a shelf called "Waiting on
you" — 13 `verified` jobs are waiting on money, not on the member — but it carries no denominator, so it
reads as a contradiction rather than a distinction. `SYSTEM-9 §⑤3`: *a figure carries its denominator.*

### ⑤ The market chart plots £0 for a week that had no settlements

`src/app/page.tsx:46` → `settledSeries(null, 24)`; `src/lib/consensus.ts:200–216`; `consensus.ts:65–70`:

```ts
function quantile(sorted: number[], q: number): number {
  if (!sorted.length) return 0;      // ← a week with no settlement becomes £0
```

Measured series, read from the chart's own tooltip at 24 pointer positions:
`… £11.9k · 08-15 · £6.1k · 08-22 · **£0 · 08-29** · £59.5k · 09-05 · £68.1k · 09-12`.

`SYSTEM-9 §⑤4` forbids precisely this: *"A refusal states what is missing. Never 'no data' — 'under three
settlements, so there is no price.'"* The Consensus already refuses correctly (`priceReference()` carries
`thin: settled.length < THIN`). The index draws the hole as a floor.

**And the axis is mislabelled.** `settledSeries` returns the **median settled price** per week. The
heading is *"The market, over six months"* and the tooltip suffix is *"settled that week"* — both read as
volume. A viewer sees a 10× cliff at the right edge and concludes the market exploded; it means one
expensive job settled. `settledSeries` also returns `n`, the count behind each point, and
`page.tsx:193` throws it away.

### ⑥ 140px of dead space inside the market room, at every desktop width

`src/app/page.tsx:189` — `gridTemplateColumns: "minmax(0,1.35fr) minmax(0,1fr)"`, default `align-items:
stretch`. Measured at 1440: the `.home-2` grid is 1,300×588; the left Room is **588px tall with 352px of
content and 48px padding** → 492px of content box for 352px of content. The right column (standing dial
+ StackBar) sets the height. Visible as a white void below the "Open work by field" bars in every
screenshot. **Repro:** `/` at 1440, scroll to "The market, over six months".

### ⑦ "Built beyond the seventeen" is neither seventeen nor complete — on the section whose only job is honesty

`src/app/page.tsx:307–328`, list at `:21–27`.

- The heading says **seventeen**. `SURFACES` holds **20** and the grid above renders **21** cards.
- The list holds **5** route families. `ROUTES.md` names at least these with no objective behind them
  and none is listed: `/block/[id]` · `/venture/[id]` · `/society/[id]` · `/brick/[code]` ·
  `/life/[handle]` · `/record/[handle]` · `/make?t=accept`.
- `/welcome` is listed first as "The front face" — the surface the founder has rejected three times.
- The five cards are `--color-surface` white with no hue, no icon and no status mark, so they read as a
  different product from the 21 cards 40px above them.
- Their route strings measure **2.09:1** (BROKEN, contrast table above).

### ⑧ The state loop stops being a loop at ≤860px

`src/app/page.tsx:333` — `@media (max-width: 860px) { .loop-arrow { display: none; } }`

The arrows at `page.tsx:118–122` are the only thing that says these five cards are a *sequence*. Below
860px they vanish and the section becomes five unrelated colour blocks; below 520px it becomes one
column **939px tall** to carry five two-digit numbers. The heading still says "How a job travels" and
nothing on screen travels.

### ⑨ Eight dead imports in the page

`src/app/page.tsx` imports and never uses: `priceReference` (`:14`), `VENTURES`, `SOCIETIES` (`:10`),
`date` (`:15`), `Panel`, `Seal`, `MemberName` (`:5`), `NOW` (`:11`). Each appears exactly once in the
file — on its import line. Not user-visible; it is evidence the file has been edited round after round
without a closing pass, and `priceReference` in particular is the refusal mechanism BROKEN ⑤ needs and
is already sitting imported at the top of the file, unused.

### ⑩ Home is the only tab in the product with no ground of its own

`src/lib/palette.ts:52–79` — `SURFACE_HUE` has a key for all 20 surfaces. **There is no `home` key.**
`page.tsx:202,204,206` borrows `SURFACE_HUE.record`; `page.tsx:246` borrows every *other* tab's hue for
its cards. `SYSTEM-9 §③1` grants each tab exactly one free variable — its ground — and home is the one
tab that does not exercise it. That is the mechanical reason the index reads as a directory of other
places rather than as a place.

---

## PROPOSED

### ⓪ LENS 6 FIRST — should `/` be a build-status index at all? No. And here is where the reporting goes.

**The founder's instruction is explicit, so I am taking it and marking it `raised` rather than asking.**

**What `/` is today, honestly stated:** a marketing hero it does not need (the value proposition, on a
screen you only reach *after* signing in, duplicating `/welcome` which owns it), followed by a small
member dashboard, followed by **44.7% of the page reporting on the software's construction to an
audience of one person.**

**The case against keeping it as-is** is not that build status is uninteresting — it is that it has
stopped carrying information. All 21 surfaces read "Built". The status field has one value. A report with
one value is a decoration of honesty, not honesty. Meanwhile the real signal — 14 partial and 4 absent
objectives — is compressed into a 74px bar and a `26/31` in 10.5px type, and you cannot find out *which*
five.

**The case against turning `/` into a second `/work`** is that `/work` already exists and is better at
it: it opens with "Which one bites first · 3 overdue · £305k delivered, not yet paid · £320k at risk if
you do nothing." Home must not duplicate that.

> ### ⛔ WHAT HOME SHOULD BE: **the only surface that sees across all 21 places, ranking everything the platform is holding for you by what it costs you to ignore today — and naming which place each thing lives in.**

`/work` holds bricks. `/money` holds money. `/inbox` holds messages. `/societies` holds probe windows.
`/workroom` holds the diary. **Nothing holds the union, and the union is what a person actually opens in
the morning.** One ordered spine; each row states the consequence, the clock, the place it lives, and the
one act that clears it. That is a home page no competitor has, it is built entirely from data already
computed in `src/lib/`, and it makes home a *router of consequence* rather than a *directory of places* —
which is also the direct answer to Lens 2's "the point of each tab must be instinctively clear."

> ### ⛔ AND THE INDEX STAYS HONEST — THIS IS THE CONSTRAINT AND HERE IS EXACTLY HOW IT IS MET

**Nothing stops being reported. The reporting gets better and moves to where it can be bigger.**

1. **A permanent honest strip at the foot of `/`, on every session, ~72px.** Not a link a founder has to
   remember — a line he cannot avoid: `276 objectives · 258 built · 14 partial · 4 stated absent · 21
   places · last swept 16 Sep` and `Open the build index →`. One line carries the same claim the
   1,644px card wall carries today.
2. **`/index` — the full report, rebuilt as a status page** (see ② below), owned by this tab. It gains
   per-objective granularity the card wall never had: which 14 are partial, which 4 are absent, by name,
   from `MANIFEST.tsv`.
3. **The four platform figures** (84 open · £62.4m settled · 59 with a record · 803 relationships) move
   to `/welcome`, which is the surface whose job is to state the size of the market to a stranger, and to
   `/index`. They are not a member's figures and they are not a member's morning question.

⚑ **Queued to the co-ordinating pass, not decided here:** `/index` is a new route and `ROUTES.md` must
gain the row. Marked `raised`.

---

### ① THE CONSEQUENCE SPINE — home's new first screen

**Composition taken from refero style `7a8c99db-5ce7-4fa4-b491-8f1fcac18991` (19–86), which is the
furthest reference in the corpus from what Pantara looks like** — full-bleed uncontained rows, one
oversized numeral as a typographic monument, tight tabular alignment, small dot markers, and *nothing*
card-shaped. Pantara today is a wall of rounded coloured cards; this is rule and row. Its own words:
*"the oversized '19-86' dominates the composition like a typographic monument, floating over the grid…
content below flows in a list-like fashion… small dot markers act as understated interface details."*

⛔ **Taken:** the monument numeral, the full-width row rhythm, the dot marker, tabular alignment of the
figure column, the `Do` rule *"leverage the large display weight for dominant display elements to infuse
monumental scale without visual heaviness"*.
⛔ **NOT taken** — and this matters, because `DESIGN.md` rejects *"hairline-rule tables as the default
structure"* and v1 was overruled for reading as a terminal: its monochrome, its `0px` radius, its
1px-black-rule-per-row, its single 400 weight. **Rows are separated by space and a dot, not by a hairline.
One hairline per group, at `--color-line`.** Palette and type stay Pantara's.

```tsx
/* THE MONUMENT · one figure, and it is the only figure on this surface allowed
   to be enormous. It is the sum of what the platform is holding for you that a
   named person could release today.
   SOURCE · composition: refero style 7a8c99db (19–86), the display monogram.
   SOURCE · motion: AnimateNumber, motion-plus/react — props verified against
   node_modules/motion-plus/dist/react-entry.d.ts:68–105. */
import { AnimateNumber } from "motion-plus/react";

<AnimateNumber
  className="display display-tight"
  style={{ fontSize: "clamp(64px, 11vw, 190px)", lineHeight: 0.84, color: "var(--color-oink)" }}
  locales="en-GB"
  format={{ style: "currency", currency: "GBP", maximumFractionDigits: 0, notation: "compact" }}
  transition="lively"          /* the one token allowed to overshoot — it only ever falls */
  trend={-1}                   /* it counts DOWN as you clear rows; never up */
>
  {frozenTotal}
</AnimateNumber>
```

**`trend={-1}` is the decision, not a default.** The digits are forced to spin downward whatever the
delta, because on this surface the number going down is the good news and the direction is the message.
`SYSTEM-9 §④` rule 2: *motion that would read identically reversed is decoration.* Reversed, this reads
as debt growing.

**The row.** One per unresolved thing, ordered by consequence, not by time:

```tsx
/* A SPINE ROW. Marker · what · where it lives · the clock · the figure · the act.
   Composition: refero 7a8c99db "Table Row" — the row IS the object, aligned on a
   tabular figure column. Expressed in Pantara tokens: no 0px corners, no black
   rules, the marker carries the owning surface's SURFACE_HUE. */
<Link href={row.href} className="spine-row">
  <span aria-hidden style={{ width: 9, height: 9, borderRadius: "var(--r-pill)",
                             background: SURFACE_HUE[row.place].solid, flex: "0 0 auto" }} />
  <span style={{ fontSize: 15, fontWeight: 600, letterSpacing: "-0.02em", minWidth: 0,
                 overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{row.what}</span>
  <span style={{ fontSize: 12, color: "var(--color-ink-2)" }}>{row.consequence}</span>
  <span className="fig" style={{ fontVariantNumeric: "tabular-nums", textAlign: "right" }}>{row.clock}</span>
  <Money v={row.gbp} />
  <ActBtn …>{row.act}</ActBtn>
</Link>
```

```css
/* Rows separated by space and a marker, NOT by a rule per row. One rule per group.
   `--color-line` only, never black — DESIGN.md rejects the hairline table. */
.spine-row {
  display: grid; align-items: center; gap: 16px;
  grid-template-columns: 9px minmax(0,1fr) auto 64px 92px auto;
  padding: 14px 0 15px;                 /* 19–86: 5px/8px, doubled for Pantara's density */
  border-radius: var(--r-sm);
  transition: background-color var(--d-fast) var(--ease-out);
}
.spine-row:hover { background: var(--color-sunk); }
.spine-group + .spine-group { border-top: 1px solid var(--color-line); margin-top: 26px; padding-top: 26px; }
@media (max-width: 720px) { .spine-row { grid-template-columns: 9px minmax(0,1fr) auto; row-gap: 6px; } }
```

**What feeds the rows**, all of it already computed and none of it new data:

| row kind | source | consequence stated |
|---|---|---|
| delivered, issuer has not ticked | `BRICKS` where `holder===ME && state==="delivered"`, `approvals.issuer` undefined, `deliveredAt` | `£X frozen · Lucía has held it 9 days` |
| deadline inside its final tenth | `until(b.deadline)` + `Deplete` | `£X returns to the market in 2 days` |
| overdue | `until().overdue` | `£X at risk · 4 days over` |
| open request in the Inbox | `REQUESTS.filter(r => r.state === "open")` | `Someone is waiting on an answer` |
| society probe window closing | `lib/societies` probe window | `The ten-question window shuts in 3 days` |
| credits about to run out | `creditsOf()` | `189 left · the Analyst stops at 0` |

### ② `/index` — the build report, rebuilt as a status page

**Composition taken from refero screen `7957c520-682f-4b22-ba1d-d86b77ed661c` (Zendesk Status), image
opened in full.** Its mechanism: *"service health rows with 90-day color-coded incident timelines"* — one
row per component, a strip of one tick per unit of history, a state word right-aligned, a disclosure
chevron left, a legend, and resolved incidents listed underneath. Thirteen services fit in roughly 700px.

**Mapped onto Pantara, this is strictly more honest than the card wall it replaces:** the strip's ticks
are not days, they are **that surface's own objectives** — 276 ticks across 21 rows, green/amber/grey,
each one hoverable and named. Today a member sees `26/31` and cannot discover which five. `MANIFEST.tsv`
already holds every row.

`src/lib/manifest.ts` gains the per-objective array (this tab owns that file, so no queue needed):

```ts
/* Generated from MANIFEST.tsv — `part` maps to slug, `status` to the tick.
   The index, the strip and the manifest read one array, so they cannot disagree. */
export const OBJECTIVE_ROWS: Record<string, { n: number; objective: string; status: Status }[]> = { … };
```

```tsx
/* THE STRIP. 276 ticks, and NONE of them animates.
   SYSTEM-9 §④ rule 3: an animation count that scales with data volume is a
   fault. The strip is complete at rest; only the tick under the pointer moves. */
<div className="strip" role="img" aria-label={`${o.built} of ${rows.length} objectives built`}>
  {rows.map((r) => (
    <span key={r.n} title={`${r.n} · ${r.objective} — ${r.status}`}
      style={{ background: r.status === "built"   ? "var(--color-verified)"
                        : r.status === "partial" ? "var(--color-delivered)"
                        :                          "var(--color-ink-4)" }} />
  ))}
</div>
```

```css
.strip { display: flex; gap: 2px; height: 26px; }
.strip > span { flex: 1 1 0; min-width: 2px; border-radius: 2px;
                transition: transform var(--d-fast) var(--ease-out); transform-origin: bottom; }
.strip > span:hover { transform: scaleY(1.28); }   /* one tick, on demand */
```

### ③ Fixes this tab can make in its own files

| # | fix | file:line |
|---|---|---|
| ③ | route every count through `visibleBricks()` | `page.tsx:41,43,48,54` |
| ④ | state the denominator: `17 waiting on you · 30 you hold in total` | `page.tsx:140` |
| ⑤ | pass `n` through and refuse a thin week by name: `no settlement that week, so there is no median` — `priceReference()`'s `thin` pattern, already imported at `page.tsx:14` | `page.tsx:193` |
| ⑤b | rename the section to what it plots: **"What a job settled for, week by week"**, with the median stated | `page.tsx:192` |
| ⑥ | `alignContent: "start"` on the `.home-2` children, or make it a single column | `page.tsx:189` |
| ⑦ | title from the data — `` `Built beyond the ${SURFACES.length}` `` — and complete the route list from `ROUTES.md` | `page.tsx:21–27, 309` |
| ⑧ | keep the sequence readable below 860px: the marker column becomes a continuous vertical rule with the numeral on it, so the loop stays a loop | `page.tsx:333` |
| ⑨ | delete the eight dead imports | `page.tsx:5,10,11,14,15` |
| contrast | `--color-ink-3 → --color-ink-2` on every `<Label>` and shelf sub (3.51 → 7.1:1); loop numerals to the state's `deep` on `#fff` rather than `#fff` on `solid`; route strings `--color-ink-4 → --color-ink-2` | `page.tsx:125,128,156,160,273,284,320,323` |

---

## REFERENCES

### Refero — every id, and what each supplies

| id | what | opened | supplies |
|---|---|---|---|
| **style `7a8c99db-5ce7-4fa4-b491-8f1fcac18991`** — 19–86 | architectural-archive index | **full style pulled** | **The primary reference, and the FURTHEST from Pantara in the corpus.** The monument numeral, the full-width row rhythm, the dot marker, tabular figure alignment, "Table Row" padding 5/8px, "Display Monogram". **Palette, 0px radius, single-weight type and black rules explicitly NOT taken.** |
| **screen `7957c520-682f-4b22-ba1d-d86b77ed661c`** — Zendesk Status | status dashboard | **image opened, full** | `/index`'s whole composition: one row per component, a strip of ticks as history, state word right-aligned, chevron left, legend above, resolved list beneath. 13 rows in ~700px. |
| screen `ea3a1b09-ff29-484e-9dc2-0918493405a4` — Understory Home | logged-in home dashboard | **image opened, full** | Negative evidence, and useful: a real product's logged-in home is a *checklist of what is unfinished*, ~380px, with no marketing hero and no platform statistics. Confirms the hero on `/` is a duplicate of the front door. |
| style `3fcc8a86-07e5-4672-a653-756ac3a96750` — incident.io | status-dashboard SaaS | preview read | The state-legend-above-rows convention and *"alert states rendered in pale panels"* — which is how the 14 partial objectives should read, on a pale `delivered` ground, not as an amber sliver. |
| style `11d3e58a-87d7-4a9a-bbf5-720f4fd3ffc6` — Linear Changelog | changelog | preview read | *"entries as stacked sections separated by thin borders"* — the grouping rhythm for `/index`'s round-by-round history. Its dark canvas and 8px rounding not taken. |
| style `e8ec7aaa-65ae-418c-a31b-8365266eac77` — Index | editorial index | preview read | The index-capsule label treatment; considered and set aside as too close to 19–86. Recorded so the co-ordinating pass knows it was weighed. |
| flow `12728` · flow `12694` — Understory | home dashboard entry | searched, `platform:"web"` | Flow search for post-login triage returned mostly signup and settings journeys; **nothing in the flow corpus models "returning member triages their morning".** Stated rather than papered over — the spine's ordering logic is derived from Pantara's own data model, not from a flow reference. |

### Motion+ — every URI, and what each supplies

*⚑ Resource URIs listed by `search-motion-source` but NOT openable — `ReadMcpResourceTool` is not
available to this agent (see the note at the top). Props below are copied from the installed package,
`node_modules/motion-plus/dist/react-entry.d.ts`, which is the real shipped source.*

| URI / API | MotionScore | supplies | where it lands |
|---|---|---|---|
| `motion://docs/react/react-animate-number` · `AnimateNumber` (`react-entry.d.ts:68–105`) | — | `locales`, `format`, `prefix`, `suffix`, `transition`, **`trend`** | The monument. `trend={-1}` forces the digits downward so the direction carries the meaning. |
| `motion://examples/react/line-graph` — *"an SVG line graph that uses Cursor and AnimateNumber to display changes in data points as an animated cursor annotation"* (APIs: AnimateNumber, Cursor, AnimatePresence, MotionConfig, variants) | **B** | The readout pattern already cited at `draw.tsx:45–53`. Its `Cursor` half is unused here: the Area chart's readout is a hand-rolled absolutely-positioned span (`draw.tsx:274–292`). | Replace that span with `Cursor` (`react-entry.d.ts:13–23`: `follow`, `offset`, `spring`, `matchTextSize`) so the chart readout shares the product's one feel. |
| `motion://docs/react/react-scramble-text` · `motion://examples/react/scramble-text-hover` · `ScrambleText` (`react-entry.d.ts:379–441`: `active`, `delay`, `duration`, `interval`, `as`) | **S** | Text that churns to a value on hover. | The days-held figure on a Standstill segment. `active` is bound to hover; `duration` short so it settles, never loops. Already in the product at `Tiers.tsx:4`, so no new dependency. |
| `motion://docs/react/react-ticker` · `Ticker` (`react-entry.d.ts:120–200`: `items`, `axis`, `velocity`, `hoverFactor`, `gap`, `loop`, `safeMargin`) | — | *"a 2.1kb component that scrolls by time, drag or scroll position, cloning only the items it needs"* | The honest strip at the foot of `/` scrolls the 4 stated-absent objectives by name at `velocity` 18, `hoverFactor` 0 so it stops under the pointer and can be read. **Never a hand-rolled marquee** (`SYSTEM-9 §④`). Already in the product at `Ticker.tsx:4` and `Tape.tsx:5`. |
| `motion://examples/react/carousel-loop` · `Carousel` (`react-entry.d.ts:443–469`) | **A** | `snap: "page"`, `wheelSwipeThreshold`, `useCarousel` → `isNextActive`/`isPrevActive` | Retire `Shelf`'s hand-rolled `scrollBy` + `atStart`/`atEnd` (`Room.tsx:88–123`) in favour of `useCarousel`, which already exposes exactly those two booleans. *Named, not claimed — `Room.tsx` is shared, so it is queued below.* |
| `motion://examples/react/exit-animation` | **S** | mount/unmount | A spine row leaving when it is cleared. The row must **travel off toward the rail tile of the place it lived in** — direction carries the information (`SYSTEM-9 §④` rule 2). |

**Every token resolved by name from `motion.theme.ts`. No raw duration or easing anywhere above.**
`snap` for the strip tick · `ui` for a spine row's hover and exit · `gentle` for the monument's arrival ·
`lively` for the monument falling · `ambient` for the deadline breathing, once BROKEN ① is fixed.

---

## SIGNATURE

### THE STANDSTILL

**One horizontal band, full content width, sitting directly beneath the monument — and the monument's
figure is exactly the sum of this band.**

One segment per counterparty who is sitting on a tick of yours. **Segment width = money frozen in that
person's hands.** Segment fill = **days held**, walking from `held` persimmon through `delivered` amber
to `disputed` crimson as the days pass — the product's existing state ramp, used here to colour *time*
rather than *state*, which is the one place in Pantara it means something new. Segments are ordered
longest-held first, so the band reads left-to-right as *"who has been silent longest."*

**Why nothing else in the product is this, and why it can only live here.** Pantara's whole argument is
that a job closes only when both parties tick. The entire economy is therefore gated on *other people
pressing a button* — and there is not one object anywhere in the product that draws that. `/work` draws
your deadlines. `/money` draws your positions. `/network` draws confirmed relationships. **The Standstill
is the only object in Pantara whose axis is somebody else's inaction**, and it is unmistakable from across
a room because it is the one full-width band on paper with no cards in it.

At rest it is complete: every segment at its true width, every colour at its true age, the monument at
its true total. Hover a segment and it lifts 3px, the name, the job, the figure and the days resolve
beside it with `ScrambleText`, and the nudge appears. Nothing is hidden until hover; hover only *names*.

Empty state — and it obeys `SYSTEM-9 §⑤5`, *an empty state says what fills it and who fills it*:
**"Nobody is holding a tick of yours. The band fills when you deliver and the other party has not yet
agreed."**

---

## TWO INVENTIONS

### ① VISUAL / MOTION — **the monument falls, and it is the only figure on the surface that moves**

**What:** one `AnimateNumber` at `clamp(64px, 11vw, 190px)` in Archivo at `font-stretch: 84%`, carrying
the total money frozen in other people's hands. `trend={-1}` and `transition="lively"`.

**Bound to:** `sum(gbp)` over every brick where `holder === ME`, `state === "delivered"` and
`approvals.issuer` is undefined. It moves **only** when a counterparty ticks — nothing else on the
platform can change it.

**Why it is not decoration:** it has exactly one direction. Digits forced downward mean the only thing
that can animate this figure is somebody agreeing with you. Reverse the sign and the object is
meaningless, which is the test `SYSTEM-9 §④` rule 2 sets. And it is the **one** figure permitted to be
enormous on this surface — the 19–86 monument rule — so the page has a single focal point instead of the
four equal-weight hero statistics it has today, none of which is about the member.

**Reverse it:** delete the `AnimateNumber` wrapper and print `money(frozenTotal)`. The monument stays,
static and correct; nothing else changes. At rest, before any client code runs, the server has already
rendered the true figure.

### ② FUNCTIONAL — **NUDGE THE TICK**, and follow the chain all the way through

**The hole:** every job on Pantara closes when both parties tick. A member can deliver, be right, and sit
frozen indefinitely because one named person has not pressed one button — and **there is currently no act
anywhere in the product that does anything about it.** `/work` tells you £305k is delivered and not yet
paid. It does not let you ask.

**The act:** each Standstill segment and each `delivered` spine row carries one button — *"Ask Lucía to
tick it"*.

**The chain, followed through as Lens 4 demands:**

1. The nudge writes a request into `THREADS`/`REQUESTS`, which `/inbox` already renders as *"requests as
   one answerable card"* — no new Inbox surface needed.
2. That card carries the job, the delivery date, the figure, and **two acts: tick it, or dispute it.**
   Not one — an unanswerable nudge is harassment; a nudge with a refusal attached is a question.
3. *Tick it* writes `approvals.issuer`, the brick flips to `verified`, the seal strikes, the Standstill
   segment leaves toward the rail's Money tile, and the monument falls.
4. *Dispute it* opens the existing delivery dispute in `/trust` with the money frozen — the mechanism
   already built and listed in `manifest.ts:12`.
5. `verified` moves the member's Race position and their standing dial. Both already recompute.

**Rate-limited, and the limit is stated rather than enforced silently** — `SYSTEM-9 §⑤4`: one nudge per
job per 72 hours, and the button reads its own state: *"You asked Lucía 2 days ago · you can ask again in
22 hours."* A refusal that states what is missing.

**No permissive default:** the nudge is an act the member takes, never a reminder the platform sends on
their behalf. Consent is off until said (`BRIEF-9 §③`).

**Reverse it:** delete the nudge act from the row and the segment. The Standstill still draws, still
names who is holding what and for how long, and still links to the job. The mechanism degrades to
information, which is where it is today.

---

## PROPOSED — shared

*Requests for the co-ordinating pass. Nothing here is touched by this tab.*

| # | file | change | evidence |
|---|---|---|---|
| S1 | `src/app/globals.css:368, 741` | **`.grow-x`'s `animation` shorthand overrides `.drain-hot`'s.** Split `drain-hot` onto a wrapper, or replace the shorthand with longhands, or move `.drain-hot` after `.grow-x`. **The `ambient` token's only named mechanism has never run, on any route.** | BROKEN ① — 5 `.drain-hot` elements, 0 animations, measured |
| S2 | `src/components/prim.tsx:44–58` | `StateMark` must not guillotine the state name. Give the chip `flex: "0 0 auto"` at `size="sm"`, or give the label `textOverflow: "ellipsis"` and let the meaning drop first, which is what the comment at `:47–49` already promises. Affects 21 tabs. | BROKEN ② — "Deliv", "Disp", "Hel", widths measured |
| S3 | `src/components/Room.tsx:167–170` | `Tile`'s head needs `minWidth: 0` on the title and `flexShrink: 0` on the mark. Affects 17 tabs. | BROKEN ② |
| S4 | `src/lib/palette.ts:52–79` | **Add a `home` key to `SURFACE_HUE`.** Home is the only tab with no ground, and `SYSTEM-9 §③1` gives every tab exactly one. Proposed: derive from `--color-brand-deep #160C27`, which already exists and which no tab owns — `{ solid: "#160c27", room: "#ece8f2", deep: "#2a1c3d", name: "Ink Violet" }`. **Marked `raised`: `room` and `deep` are derivations of an existing brand token, not new brand colours (`CLAUDE.md §②` holds).** ⚑ `welcome` has no key either. | BROKEN ⑩ |
| S5 | `src/lib/consensus.ts:65–70, 200–216` | `settledSeries` should return `thin` alongside `n` the way `priceReference` does, so **no caller can draw a zero for a week that had no settlements.** Five surfaces read this function. | BROKEN ⑤ — `£0 · 08-29` read from the live tooltip |
| S6 | `src/components/draw.tsx:229–292` | `Area` needs a resting scale — at minimum the max value at the top of the plot. A chart whose only scale appears on hover carries nothing at rest (`SYSTEM-9` standing rule: correct at rest). And its tooltip `borderRadius: 10` at `:289` should be `var(--r-xs)`. | MEASURED — 24 tooltips read; no axis rendered |
| S7 | `src/components/Room.tsx:88–144` | Replace `Shelf`'s hand-rolled `scrollBy`/`atStart`/`atEnd` with Motion+ `useCarousel`, which exposes `isPrevActive`/`isNextActive` and `gotoPage` (`react-entry.d.ts:443–481`). Source: `motion://examples/react/carousel-loop`, MotionScore **A**. `Arrow`'s `borderRadius: 10` at `:133` → `var(--r-xs)`. | 20 tabs use `Shelf` |
| S8 | `src/components/Nav.tsx:91, 112` | The rail's **active** tile measures **3.31:1** (white 10.5/600 on `#ff4d2e`). `ROUND-9.md` records the rail as cleared under rule 17; the active tile was not in the cleared list. | MEASURED |
| S9 | `ROUTES.md` · `src/lib/progression.ts` | **`/index` is a new route this tab proposes** (the build report, moved off `/`). It needs a `ROUTES.md` row under `home`. Related, and already queued by round one: `progression.ts` still does not know `/make` exists. | PROPOSED ⓪ |
| S10 | `src/app/globals.css:239–240` · shared hover | 30 `.hoverable` elements on `/` all do the same `translateY(-3px)`. It is the product's only hover and it says nothing about what the thing is. Proposed to the co-ordinating pass: **hover should say what the object DOES** — a card lifts, a row fills, a segment names itself. Improvement, not triage, so it is a request rather than a fix. | MEASURED — 30 identical |
