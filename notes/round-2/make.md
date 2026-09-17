# make — round 2

**Tab:** The Workshop · `/make` · `/make?t=accept` · `/block/[id]`
**Ground:** `SURFACE_HUE.make` = Umber `#8a5a2b` / room `#f4e8dc` / deep `#4f3117` (`src/lib/palette.ts:73`)
**Existing locks:** `/make` from Zapier "Create a new action" (refero screen `37c85124-b9fa-4fc8-9e68-772f0e21ffcd`, re-opened this pass) · `/block/[id]` graph from Relume sitemap (`145ca264-cc15-4524-b4dd-654353986088`)

⚑ **SOURCE REACHABILITY, STATED BEFORE ANYTHING ELSE (rule 1b).** `ReadMcpResourceTool` is **not available in this session** — `ToolSearch` for `select:ReadMcpResourceTool` returned "No matching deferred tools found", and a keyword search for resource-reading tools returned only firecrawl/playwright/WebFetch. So I could **not** resolve `motion://…` URIs to full source. What I did instead, and what is therefore genuinely verified: `mcp__motion-plus__search-motion-source` returned the URIs and their one-line contracts (listed under REFERENCES), and **Motion+ is installed in this tree** — `node_modules/motion-plus` is `@motionplus/core@2.12.0` — so every API I cite below is verified from local typings or a runtime export check, not from memory:
- `AnimateNumber` — `node_modules/motion-plus/dist/react-entry.d.ts:108`, already imported and used in this repo at `src/components/draw.tsx:5,92`.
- `Reorder.Group` / `Reorder.Item` — verified at runtime: `node -e "require('motion/dist/cjs/react.js').Reorder"` → `object [ 'Group', 'Item' ]`. Also `useDragControls`, `useTime`, `LayoutGroup` all present.
- Refero MCP was fully reachable; every id below was searched and the four screen images were opened.

---

## MEASURED

All figures from Playwright against the running dev server on :3300, 2026-09-16.

### `/make` (cut = "run wide", the default)

| | 1440×900 | 390×844 |
|---|---|---|
| document height | **2,940px** | **5,754px** |
| horizontal overflow | none | none |
| `h1` "Make the work" | 52px | 30px |
| buttons / links / inputs | 16 / 16 / 26 | same |
| `input[type=range]` | **7** (native, `accentColor` only) | 7, each **322px wide** |
| `box-shadow` count | 0 ✓ | 0 ✓ |
| job-row height | ~74px | **321px** ×9 → the table alone is **~2,880px**, half the page |
| `.mk-head` (the column labels) | shown | **`display:none`** (`globals.css:684`) |
| targets under 32px | "Take it out" ×9 at **17px** | same ×9 |

- **Radii census at `/make`:** `9999px`×23, `10px`×22, `2px`×20, `14px`×11, `20px`×7, `1.5px`×2, `3px`×1, `5px`×1, `40px`×1. The four non-tokens (`2px`, `1.5px`, `3px`, `5px`) all sit on marks under 24px so `walk` rule 16 does not catch them, but SYSTEM-9 §② asks every tab to report them and here they are.
- **The three cuts, as rendered:** One brick — 2 weeks · 1 at once · **£309,000**. In order — 20 weeks · 1 at once · £281,000. Run wide — 9 weeks · 3 at once · £281,000.
- `CutGlyph` (`MakeDesk.tsx:276`) draws each cut as **13×6px bars in a 34px box**. On the "One brick" card it is a single 13px dash.

### `/make?t=accept`

| | 1440 | 390 |
|---|---|---|
| document height | 1,679px | 3,478px |
| left column (form) | **1,469px** tall × 732px | full width |
| right column ("Designated to you") | **767px** tall × 542px | below the whole form |
| **dead right column** | **702px — 48% of the page height has an empty right half** | n/a |
| ranges / buttons | 3 / 32 | same |

- **The clause chips repeat:** across 6 designated rows — `the field` ×6, `the size` ×6, `paid in something you take` ×6, `nothing in the way` ×4, `inside a project` ×1, `pays up front` ×1. **18 of the 24 chips are identical and discriminate nothing.**
- At 390 the `.mk-split` collapses to one column and the **form renders first**, so the payoff — the six jobs the declaration catches — sits ~3,000px below the questions.
- `"Kept in this browser only"` renders at **`opacity: 0.62`** on `--color-ink-3` (`Accept.tsx:139-145`).

### `/block/BL-0130`

| | 1440 | 390 |
|---|---|---|
| document height | 2,676px | 4,318px |
| dep-graph canvas | 1,364px inside a **1,252px** scroller — 112px hidden | 1,364px inside a **314px** scroller — **1,050px hidden, 77% of the graph** |
| `<button>` inside `<main>` | **0** | **0** |
| links / svg | 37 / 28 | same |
| band figures | Ready 1 · Waiting 4 · In hand 1 · Closed 2 of 8 · Worth £892,920 | same |

- The graph panel at 390 shows **one and a half nodes of eight**, the second cut mid-word ("Foundatio… / constitutio…"), behind a fade mask that makes the truncation look deliberate. There is no scrollbar, no count, no affordance.
- `PayTiming` at BL-0130: On delivery £46.2k (amber) · On confirmation £185k (green) · **On a schedule £661k rendered in `--color-ink-4`** — the largest share of the money drawn in the product's "over / nothing" grey.
- Tab order at `/make` puts **"Take it out" before the price slider and the timing select** in every row.

---

## BROKEN

### B1 · The primary button of the tab is a no-op. `src/components/MakeDesk.tsx:66-71`
Reproduce: open `/make`, replace the objective with *"I want to build an onchain insurance pool for cargo losses in six weeks."*, press **Cut it into jobs**. Measured: the nine rows are byte-identical before and after (`JSON.stringify(before) !== JSON.stringify(after)` → `false`). The only observable change is the line "Cut once." The handler rewrites **only** `rows.one` — and the default pick is `shapes[2]`, the parallel cut, so nothing the member can see moves.

```ts
const recut = () => {
  const title = ask.trim().replace(/^I want to /i, "").replace(/\.$/, "");
  if (title) setRows((m) => ({ ...m, one: m.one.map((r) => ({ ...r, title })) }));
  setCuts((n) => n + 1);
};
```
The comment above it argues this is honest because re-cutting must not invent rows. Correct premise, wrong conclusion: the honest answer is not "change nothing", it is **"say what it could not do"** — see P1.

### B2 · The one-brick cut contradicts itself inside one viewport. `src/lib/making.ts:83-92` + `MakeDesk.tsx:78, 228, 237-243`
Reproduce: `/make` → click **One brick**. Rendered simultaneously:
- the cut card: **£309,000**
- the single job row: **"No price"** / "2 settled, too thin to price"
- the tiles: **Total £309,000 · 1 job** and **No price yet 1 · under three settlements**
- the callout: *"One row has no price… the total above **does not include it**."*

It is that row. `making.ts:88` sets `openingPrice: Math.round(sum(rows) * 1.1 / 500) * 500` while inheriting `rows[0].typeCode = PROTO.SOL.CORE`, which `priced()` marks `thin`. `total` at `MakeDesk.tsx:78` sums `openingPrice` unconditionally; `thin` at line 77 counts the same row. **SPEC "The Workshop" §2 — the flagship rule of this tab — is stated and broken two elements apart.** And **`Post the brick` is enabled** for it: you can post a job at a price the page says does not exist.

### B3 · "Running 2 of 1 blocks". `src/app/make/page.tsx:53-56` and `MakeDesk.tsx:193`
`ME = "ines"` (`seed.ts:143`), tier `standard`, `BLOCK_LIMIT.standard = 1` (`blocks.ts:180`), and she owns **two** open blocks. So the top-right chrome reads *"Running **2** of **1** blocks"* and the callout repeats *"You are running 2 of 1 blocks."* `make/page.tsx:37` even filters the `running` refusal out — `.filter((r) => !r.rule.includes("running"))` — because the callout already says it, so the "2 of 1" phrasing is the one that ships. Either the seed is wrong or the copy needs a shape for "over".

### B4 · The tab states an escape route it does not build. `MakeDesk.tsx:194-195, 266`
> *"You can still post any of these jobs one at a time as solo bricks."*

Measured: `solo-post control exists? false`. The primary 48px **Post the block** is `disabled` with `cursor: not-allowed`, and there is no per-row post, no "post the ready ones", nothing. The member is told what to do and given no control to do it. This is `walk` rule 13 inverted — not a dead control, a **live promise with no control at all**.

### B5 · The declaration saves and nothing in the product reads it. `src/lib/accept.ts:66` + `Accept.tsx:61` + `make/page.tsx:40-41`
Reproduce: `/make?t=accept` → turn **Protocol** off → **Save what you accept** → reload.
- count before: *"…catches **9** open jobs"*
- after toggling Protocol off: **9**
- after saving: **9**
- **after a full reload: 9**, designated rows still 6, while the Protocol chip correctly reads back as OFF from `localStorage`.

So after one save the page renders a declaration **without** Protocol beside a count and a list computed **with** it. The cause: `count` and `designated` are server props from `defaultAcceptance(ME)` (`make/page.tsx:39-41`), and every other consumer does the same — `analyst/page.tsx:56-57`, `record/[handle]/page.tsx:148`. `grep` for the event `writeAcceptance` fires:

```ts
window.dispatchEvent(new CustomEvent("pantara:accept", { detail: a }));   // accept.ts:66
```
**Zero listeners exist** (`Nav.tsx` listens for `pantara:rail`, `Picture.tsx` for `pantara:picture`/`pantara:frame`; nothing for `pantara:accept`). SPEC §8 requires *"A live count of what the declaration catches is shown beside the form"*. It is not live, and SPEC §9's storage promise is the only half that works.

### B6 · 77% of the block page's headline object is off-screen and nothing says so. `src/components/block.tsx:266, 308-314`
`NODE_W = 184, COL_GAP = 52` are fixed constants with no narrow-width variant, so BL-0130's six ranks compute `W = 1364`. Measured scroller client width: 1,252 at 1440 (112px hidden) and **314 at 390 (1,050px hidden)**. The mask at lines 312-313 fades the cut edge so the truncation reads as styling rather than as "there are six more jobs to the right".

### B7 · A project page with no verb. `src/app/block/[id]/page.tsx` (whole file)
Measured: **zero `<button>` elements inside `<main>`**, 37 links. The band says *"Ready now 1 · can be taken today"* and there is no way to take it, designate it, message the holder, or open the room. SPEC "The Workshop" §4 makes the ordering *"the part nobody can reconstruct afterwards"* and this is where it lives — read-only.

### B8 · A closed step is described as "open now". `src/app/block/[id]/page.tsx:134, 150-154`
`const free = rows.every((b) => readiness(b).state !== "waiting")` is true for a step whose rows are all **closed**, so Step 1 ("1 of 1 closed") and Step 2 ("1 of 1 closed", LE-0234 = *Both ticked*) both render *"Everything these waited on has closed. **They are open now**."* A finished step needs its own line.

### B9 · Nine sub-32px destructive targets, first in the tab order. `MakeDesk.tsx:366-369`
`Take it out` is a bare `<button>` with `padding: 0` → **17px tall** at both widths (`walk` rule 5). It is also reached **before** the price slider and the timing select when tabbing a row, so a keyboard user meets the destructive control second. There is no undo and no way to add a row back — measured `any undo control? false`.

### B10 · Mobile strips the labels off the only table in the tab. `src/app/globals.css:683-685`
```css
.mk-row, .mk-head { grid-template-columns: 28px minmax(0,1fr) !important; row-gap: 10px !important; }
.mk-head { display: none !important; }
.mk-row > :nth-child(n+3) { grid-column: 2; }
```
At 390 a row renders as: `TK ⏎ TOKEN.MECH ⏎ median of 8 settled · … ⏎ Take it out ⏎ £47.1k ⏎ nothing on signing ⏎ On confirmation ⏎ the rest of it ⏎ #1`. The dependency — the thing the Workshop exists to preserve — is a bare **`#1`** with no label, and 321px of height per row.

### B11 · Selecting a field deletes its colour. `src/components/prim.tsx:125-133` (**shared**)
```tsx
...(active || tone === "solid"
  ? { background: "var(--color-ink)", color: "var(--color-paper)" }
  : … hue ? { background: hue.room, color: hue.deep } : …)
```
`active` wins over `hue`, so on `/make?t=accept` the five fields the member **works in** render black and the seven they do **not** render in their domain hue. The twelve hues are the product's one piece of information-bearing colour (SYSTEM-9 §②) and this surface inverts them.

### B12 · Secondary ink rendered as a transparency. `src/components/Accept.tsx:139-145`
`animate={{ opacity: saved ? 1 : 0.62 }}` on a string already coloured `--color-ink-3`. SYSTEM-9 §② is explicit: *"Secondary ink is an OPAQUE blend… never a transparent copy of the primary. A washed-out string cannot be contrast-checked."*

### B13 · Two smaller ones
- `src/app/make/page.tsx:3` imports `MemberName` and never uses it. `tsc --noEmit` is clean; it is a tidy, not an error.
- `src/app/make/page.tsx:42` calls `myBlocks(ME)` and uses only `mine.owned`. `mine.holding` — the blocks the member is working **inside** — is computed and discarded, so the Workshop never shows them.
- `src/lib/surfaces.ts:30` files `make` under `job: "Find work"`. Finding work is the Market's job; this is where work is **made** and where you say what reaches you.

---

## PROPOSED

### The argument for going further than the Zapier lock — from the lock itself

I re-opened `37c85124-b9fa-4fc8-9e68-772f0e21ffcd` at full size. The current build took its band, its heavy-bordered prompt with the control inside the field's bottom edge, its candidate-card row, its hairline-divided config sections and its "Draft not yet saved" foot. **It dropped three things that are in the reference and that are exactly what is missing:**

1. **`+ Add Input Field`** — Zapier's per-row table can *add*. Pantara's can only "Take it out" (B9).
2. **`Build all`** — a secondary action beside the card row, for the case the single choice does not cover. Pantara's equivalent is the solo-brick path it promises and does not build (B4).
3. **The per-row drag handle (`⠿`) and `Edit`/`Delete` pair** — reorder, which for this product *is the dependency order*.

So the lock is not contradicted; it is under-taken. The two references below extend it where it stops: Zapier configures a **thing**, and the Workshop configures a **sequence in time with money on it**, which Zapier has no vocabulary for.

### P1 · `/make` — "The jobs" stops being a table and becomes the tab's signature object

**Reference, furthest first.** `0a4e0de6-bdc5-4f19-b898-d69226ddd5c2` (Clipchamp editor, image opened) and `4c88646d-64eb-4756-ad02-0055f60b5f87` (Wrike Gantt, image opened). Nothing in Pantara looks remotely like either — this product has no time axis anywhere, and an NLE timeline is the furthest thing in the library from a paper wall of rounded cards. **What is taken is composition and rhythm only:**

| taken | from | becomes |
|---|---|---|
| a ruler strip sitting directly above the lanes, with banded week columns | Wrike (`W 29 / 24–30 Jul`) + Clipchamp (`0 · :10 · :20`) | a **week ruler** across the draft, in `--font-mono` at 11px |
| bars positioned along the ruler, length = duration | Wrike | each drafted brick is a bar: x = its rank in the chain, width = its weeks |
| orthogonal dependency connectors between bars | Wrike | reuse `TieDraw` from `src/components/blockdraw.tsx` — the Workshop and `/block/[id]` finally draw the *same* object |
| multi-lane stack, tracks named on the left | Clipchamp | lanes = concurrency. "Run wide" is 3 lanes; "in order" is 1 |
| a clip's grab handles at both ends; dragging an end changes its extent | Clipchamp | **the up-front share is the filled head of the bar.** Drag the boundary = the `upfront` slider. Kills all 7 native `input[type=range]` |
| a **ghost track** at the foot: `+ Add text` / `+ Add audio` | Clipchamp + Zapier's `+ Add Input Field` | **`+ Add a job`** — fixes B9's one-way table |
| a playhead: one thin line with a round head crossing every track | Clipchamp | the **money line** — drag it to week *n* and every figure in "What it comes to" answers *"by week n you will have paid £X of £Y"* |

**Palette and type stay Pantara's.** Bars carry the twelve `DOMAIN_HUE[d].solid`; the ruler is `--color-line`; the lane ground is `--color-sunk`; radii are `--r-xs` on bars and `--r-pill` on the drag handles. Neither reference's colour decides anything — Clipchamp's purple and Wrike's pastels are not taken.

**Nothing is removed.** Title edit moves inline into the left 200px job list (Wrike's task pane); `Take it out` becomes a 32px control on the bar (fixes B9); the four timings become four pills under the bar instead of a native `<select>` — the only native select on the tab, and `--r-pill` is the platform's statement that a thing is interactive; the slider becomes the trim handle.

**Motion, all named.** `Reorder.Group axis="y"` on the job list; dropping a row rewrites `dependsOn` for the sequence cut and the elbows redraw. Verified present in this tree:

```tsx
import { Reorder } from "motion/react";     // Reorder.Group / Reorder.Item — runtime-verified

<Reorder.Group axis="y" values={draft} onReorder={(next) => setRows((m) => ({ ...m, [pick]: next }))}>
  {draft.map((r) => (
    <Reorder.Item key={r.seq} value={r} transition={UI}>
      …
    </Reorder.Item>
  ))}
</Reorder.Group>
```
Source: `motion://docs/react/react-reorder` and `motion://examples/react/reorder-grid` (MotionScore B). `UI` resolves by name from `motion.theme.ts` (`ui`, 0.26s) — no raw duration.

### P2 · `/make` — **the cut bar**, and what re-cutting looks like

Replace `CutGlyph` (`MakeDesk.tsx:276-298`, three 13×6px bars nobody can read) with **one continuous bar, cut three ways**. The same nine segments, in the same nine domain hues, rearranged:

- **One brick** — one unbroken bar, one lane.
- **In order** — nine segments end to end on **one** lane. Visibly 9× as long in time.
- **Run wide** — the same nine segments redistributed onto **three** lanes. Visibly one third as long.

Each card carries its own arrangement at rest (SYSTEM-9 motion rule 1 — no start values), and picking a cut animates each segment from one arrangement to the other with a shared `layoutId` keyed on `r.seq`. **That is the "block assembling from its bricks" event.** The codebase already does shared-layout in exactly this way — `src/components/Nav.tsx:98`, `<motion.span layoutId="rail-lit" />` — so this is the product's own established mechanism, not a new one.

It satisfies motion rule 2 (*it means something or it is not shipped*): sequence→parallel **collapses leftward**, parallel→sequence **stretches rightward**. Reversed it would assert the opposite fact about duration, so the direction carries information.

**Count is bounded** (motion rule 3): the segment count is the draft length, which the tab caps at a block's size — not data volume.

### P3 · `/make` — fix B1 and B2 together, because they are the same fault

The tab's argument is *"every price from settled rows, and where a type has settled under three times the row carries no price"*. Both bugs are the surface failing to honour its own refusal.

**B1 — make the cut real, or say what it could not do.** Pressing **Cut it into jobs** with different text must either re-decompose or state its refusal in the SYSTEM-9 §⑤.4 form:
> *"The Analyst cut this from nine settled decompositions in Protocol Engineering. It has none for cargo insurance, so the nine jobs below are the old cut. Ask the Analyst for a new one — 3 credits."*

…with a live link to `/analyst`. It also closes a chain that is currently half-built: the band says *"Pantara Analyst · 3 credits a cut"* and no metering row is written and the Analyst is not linked. Either meter it (SPEC "Premium" §12) or stop charging in copy.

**B2 — a thin row contributes nothing to a total, including when it is the only row.**
```ts
// MakeDesk.tsx:78 — now
const total = draft.reduce((t, r) => t + r.openingPrice, 0);
// proposed
const priceable = draft.filter((r) => !(r.gap || prices[r.typeCode]?.thin));
const total = priceable.reduce((t, r) => t + r.openingPrice, 0);
```
and in `making.ts:83-92` the one-brick cut must not inherit a `thin` type code and then claim a rounded sum. Either it carries **no price** (and its card says *"no price — one person carrying all of it has settled under three times"*, which is a **true and interesting** fact about the market, not an error), or it is priced off a type that has actually settled. Today it does both.

### P4 · `/make` — draw the comparables instead of writing them

`median of 8 settled · TK-0927 · TK-0822 · TK-0500` is a figure with a denominator (good, SYSTEM-9 §⑤.3) and is not drawn (DESIGN.md complaint 1: *"Where v1 wrote a number in a sentence, v2 draws it and deletes the sentence."*).

Draw the eight settlements as eight ticks on a 120px axis, the median marked, **and this row's price as a draggable pin on it** — so a member can see they are asking at the 80th percentile of what this type has ever settled at, and move it. A thin row draws the axis with its two ticks and the refusal beside it.

Motion source: `motion://examples/react/number-radix-slider` — *"AnimateNumber and a slider to animate numbers labelling a slider input"*, MotionScore A. The figure uses the component already in this repo:
```tsx
import { AnimateNumber } from "motion-plus/react";      // node_modules/motion-plus/dist/react-entry.d.ts:108
<AnimateNumber
  format={{ style: "currency", currency: "GBP", maximumFractionDigits: 0 }}
  locales="en-GB"
  transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 160, damping: 24 }}
>{r.openingPrice}</AnimateNumber>
```
That block is lifted verbatim from this repo's own `src/components/draw.tsx:92-96`, which is itself the Motion+ source already adapted to Pantara's formatter rule.

**Also request from the co-ordinating pass:** `motion://ui/react/pricing-usage-slider` — *"a usage-based pricing calculator with a draggable slider, live animated prices and tier breakpoints"*. That is precisely the Workshop's price pin + total. A tab agent may not run `npx shadcn add @motion/…`, so this is a request, not an act.

### P5 · `/make` — build the escape route the tab already promises (B4)

Beside the disabled **Post the block**, a second, enabled control: **`Post 7 of them as solo bricks`** — the rows that are priced and not waiting on another row — with one line of consequence: *"Posted separately they lose their order. Nobody reading them will know #4 waits on #1."* That is Zapier's **`Build all`** slot, and it makes the block cap a **choice** rather than a wall. It also turns `/premium`'s upsell into something a member meets at the point of the limit, which SPEC "Premium" §13 requires.

Chain it: posting solo bricks should land on `/market?mine=1` or `/work`, and the block cap line should name which block is using the slot (`makeBlockRefusals` already composes exactly that sentence at `escalation.ts:210-216` and `make/page.tsx:37` throws it away).

### P6 · `/make?t=accept` — make the count live, and fill the 702px of dead column

**The fix for B5 is one move:** compute the count and the list on the client from the live `a`, not from the server's `seeded`.
```tsx
// Accept.tsx — replace the frozen `count` prop
const count = React.useMemo(() => designatedCount(a), [a]);
const rows  = React.useMemo(() => designatedFor(a, 8), [a]);
```
`designatedCount` and `designatedFor` in `src/lib/accept.ts` are pure functions over `BRICKS` with no server dependency — they already run in the browser today via `readAcceptance`. The server keeps rendering the seeded count so the page is **correct at rest**; the client replaces it after mount, exactly as `Accept.tsx:44` already does for the form itself. The figure becomes an `AnimateNumber` so a chip toggle **moves** it, and the list re-filters with `layout` + `AnimatePresence` so a job that no longer matches **leaves** rather than vanishing.

Then the same pass must delete the `pantara:accept` dead event or give it listeners — `/analyst:56-57` and `/record/[handle]:148` both print counts from `defaultAcceptance` and should print the member's actual declaration.

**The 702px of dead column** is filled by the thing that is missing anyway — see P7 — and the panel becomes `position: sticky; top: …` so the consequence stays beside the question the whole way down. ⚑ Check `walk` rule 1 when implementing: the sticky must not land inside an `overflow` ancestor.

**And on mobile, invert the order.** At 390 the form renders first and the payoff is 3,000px down. SYSTEM-9 §⑥'s rule — *every answer pays off before the next question* — makes the count and the three top matches the **first** thing on the phone, with the form under it.

### P7 · `/make?t=accept` — the near misses (this is the functional invention; see below)

`clausesMet` (`accept.ts:75-102`) currently returns `null` on the first failure and throws the reason away. Return **the first failing clause** instead, and the surface gains its missing half: the jobs that *nearly* reached you, each with the single clause that stopped it and a control to relax exactly that clause.

### P8 · `/block/[id]` — the graph must fit, the page must have a verb, and the copy must be true

1. **B6.** In `block.tsx`, make `NODE_W`/`COL_GAP` responsive (e.g. 148/36 under 900px, 120/28 under 520px) and add a **fit** toggle that scales the whole canvas to the panel width. Whichever is chosen, the panel must state the shape it is showing — *"6 ranks · 8 jobs · drag to see the rest"* — because a masked edge is not an affordance. This is shared chrome (`block.tsx`, read by 4 tabs), so it is queued below, not proposed as a Workshop edit.
2. **B7.** Put acts in the band: **`Take one of the 1 ready`** · **`Designate the ready ones to me`** (reads the acceptance declaration — the two halves of this tab finally touching) · **`Open the room`** (`/workroom`). A project page that cannot be acted on is a report.
3. **B8.** Three step states, not two: *"Nothing comes before these"* / *"Everything these waited on has closed — open now"* / **"Finished. 1 of 1 closed."** / *"Waiting on step n."*
4. **"Your part in it"** when you hold none is a 300px empty box next to a full panel. Replace it with **"Who is holding it"** — the eight holders, their standing, and how many of the eight are strangers to you. `lib/network.ts` and `lib/standing.ts` already hold that and nothing on the page shows it.
5. **`PayTiming`'s `on-schedule` in `--color-ink-4`** (`block.tsx:157`) paints £661k of £892k in the colour that means *over/nothing*. Queued as shared.

### P9 · The progression question — my answer

**`/make` should go into `src/lib/progression.ts` at stage `02 · CHECKED`**, beside `market`, `work`, `money` and `network`, with the note *"say what work reaches you, and cut an objective into jobs"*.

The reasoning, in order:
1. **The acceptance half is the direct continuation of onboarding.** SYSTEM-9 §⑥ says onboarding's *"fields you work in"*, *"the smallest job worth your week"* and *"when you need to be paid"* seed **"the Workshop's acceptance declaration"**. A place that consumes onboarding's answers cannot be unlocked three stages after onboarding. It must be reachable the moment a member can be in the market at all — which is `checked`.
2. **The making half is not a new capability at stage 02.** Stage 02 already grants `work` — *"take a job, or issue one"*. Issuing a solo brick is the Workshop's own base case. The Workshop is a **better tool for a power a member already has**, not a new power.
3. **The thing that genuinely gates the Workshop is not a stage — it is the block allowance, and that is a tier.** `blockAllowance` caps `standard` at one block. That is the honest gate, it is already enforced at the point of action (SPEC §5), and it is invisible to `progression.ts` because the file has **no vocabulary for "reachable, but capped"** — its only two states are reached and not reached.

So the change I would make is **two lines, not one**:
```ts
// progression.ts — stage "checked"
{ slug: "make", note: "say what reaches you, and cut an objective into jobs" },

// and the missing third axis, on the Stage/place shape:
capped?: { at: Tier; what: string };   // e.g. { at: "operator", what: "one block at a time" }
```
`capped` lets a stage-02 place say *"you can be here; posting a block is one at a time until Operator"* at the place itself, instead of the product quietly disabling a 48px button (B4) and leaving `/premium` as the only surface where the cap is legible. That is the same question LENS 6 opens about the unlock model generally: *reachability* and *capacity* are two different facts and the file currently has one field for both.

⛔ `progression.ts` is owned by **Premium** and is the sweep's own scope (`BRIEF-9.md` §Lens 6), so this is a request for the co-ordinating pass, not an edit. When it lands, `ROUTES.md` is regenerated and `surfaces.ts:30`'s `job: "Find work"` is corrected in the same commit.

---

## REFERENCES

**Refero — opened this pass**

| id | what it is | what it supplies here |
|---|---|---|
| `37c85124-b9fa-4fc8-9e68-772f0e21ffcd` | Zapier, "Create a new action" — **the existing lock, image re-opened full** | Confirms the band / prompt-with-inner-control / candidate-card row already taken. **Also supplies the three things the build dropped: `+ Add Input Field` (P1's ghost lane), `Build all` (P5's solo-brick path), the per-row drag handle (P1's `Reorder`).** Not contradicted — under-taken. |
| `0a4e0de6-bdc5-4f19-b898-d69226ddd5c2` | Clipchamp editor, **image opened** | The furthest reference from this product in the library. Supplies: ruler strip above the lanes · multi-lane track stack · clip trim handles at both ends (→ the up-front drag) · the playhead crossing every track (→ the money line) · **named ghost tracks that exist before anything is on them** (→ `+ Add a job`). Its purple, its dark chrome and its soft shadows are not taken. |
| `4c88646d-64eb-4756-ad02-0055f60b5f87` | Wrike Gantt, **image opened** | Week-banded time ruler with alternating weekend columns · left task pane aligned to right timeline · **orthogonal dependency connectors with arrowheads between bars** · the full-height "today" line. Its pastel bars and its teal are not taken. |
| `145ca264-cc15-4524-b4dd-654353986088` | Relume sitemap — **the existing lock** for `DepGraph` | Already supplies the ranked columns and orthogonal elbows. P8.1 changes only its *sizing*, not its geometry. |
| `46156b44-5f16-42f5-8257-c921ba0385c5` | Uniswap Cup — **full style retrieved** | The mechanism, not the look: *"large bracket structures… dense informational blocks positioned adjacent to connection lines… compact score blocks… ui-monospace for all numerical data, tracked at -0.02em."* A bracket is a dependency tree read left to right. Confirms the direction for P1/P2: **connectors are structural, numerals are monospace, information blocks sit ON the connector geometry.** ⛔ Explicitly **not** taken: its 0px radius, its `#f50db4`, its black-on-`#f2f2f2`, its 8px density. DESIGN.md forbids 0px radius and this product is paper and ink. |
| `2ba60270-e9a3-4e36-8c53-6f4d73277718` · `fbe42104-bab9-4fe4-84fe-038145e2ce31` | Wrike hierarchy+timeline · Pixso quarter board | Read for triangulation; both confirm the left-list/right-time split. Nothing additional taken. |

**Refero flows (platform: web)** — `refero_search_flows "creating a project brief and posting it to freelancers"`:

| flow | what it supplies |
|---|---|
| **4887 · Contra, "Apply to Job with Portfolio Links"** (6 steps) | The counterpart journey to `/make?t=accept`. Its step 6 is *"Discover / Applied confirmation"* — **the application ends where the member can see it landed.** Pantara's declaration ends nowhere: you press Save and the page contradicts itself (B5). P6 gives it its step 6. |
| **10463 · Manus, "Create project with connectors"** (7 steps) | *"Create button disabled until a name is entered… connector choices clearly reflected before finalizing."* The pattern Pantara inverts: its Post button is disabled for a reason the member **cannot act on**, with no reflection of what posting would do. P5. |
| **10843 · MonoDesk, "Create Project with New Client"** (10 steps) | Ends at *"Project Created — Workspace & List Updated"*. Pantara's `setPosted(true)` swaps the button for a green pill and navigates nowhere; "Blocks you are running" below it does not gain a card. The chain stops one step short. |

**Motion+ — URIs returned by `mcp__motion-plus__search-motion-source` (platform: react).** ⚑ The URIs could **not** be resolved to full source — `ReadMcpResourceTool` is unavailable (stated at the top). Each is named with the contract the search returned, and every API is verified locally.

| URI | what it supplies | local verification |
|---|---|---|
| `motion://docs/react/react-reorder` · `motion://examples/react/reorder-grid` (MotionScore B) | drag-to-reorder; `Reorder.Group` auto-detects the axis and manages each `Reorder.Item` | `Reorder` → `{ Group, Item }` at runtime from `motion/react` |
| `motion://docs/react/react-animate-number` · `motion://examples/react/number-counter` (A) | per-digit travel to a new value, `Intl` formatting | `AnimateNumber` at `motion-plus/dist/react-entry.d.ts:108`; in use at `src/components/draw.tsx:92` |
| `motion://examples/react/number-radix-slider` (A) | AnimateNumber labelling a slider input — P4's price pin | same package |
| `motion://ui/react/pricing-usage-slider` | *"draggable slider, live animated prices, tier breakpoints"* — **request for the co-ordinating pass to install**, a tab agent may not run `npx shadcn add` | not installed; `src/components/motion-ui/` currently holds `stagger-reveal` and `ui-theme` only |
| `motion://docs/react/react-svg-animation` (`pathLength`) | the dependency elbows, drawn end to end, resting at 1 | already implemented in `src/components/blockdraw.tsx` — P1 reuses `TieDraw` rather than writing a second one |
| `motion://docs/react/react-animate-presence` | the existing cross-fade at `MakeDesk.tsx:180-188`; P6's exiting designated rows | in use |
| shared-layout (`layoutId`) for P2 | one bar becoming nine segments | the product's own precedent: `src/components/Nav.tsx:98`, `layoutId="rail-lit"` |

All timings resolve by name from `motion.theme.ts` — `snap` for a chip, `ui` for a reorder or a cut switch, `gentle` for the cut bar rearranging, `lively` only for a figure the record moved. No raw duration is proposed anywhere above.

---

## SIGNATURE

> ## **THE CUT BAR.**

**One objective, drawn once as a continuous bar, and the three cuts are three ways of cutting the same bar.** One unbroken length on one lane; nine segments end to end on one lane; the same nine segments on three lanes and a third as long. The segments carry the twelve domain hues, so the bar is simultaneously *how long this takes*, *how many people it needs at once*, and *which fields the objective spends itself on* — three facts in one object, read without a word.

It is the tab's, and nothing else in the product can have it: the Market has no time axis, My Work has no alternatives, `/block/[id]` has the graph but not the *choice*. Today the tab has **no signature object** — `CutGlyph` is 13×6px bars in a 34px box, and `DepGraph` belongs to `block.tsx`, shared with three other tabs — which by SYSTEM-9 §③.4 means the Workshop has not finished a round. The cut bar is its answer, and it is the thing a member would recognise from across a room.

---

## TWO INVENTIONS

### ① VISUAL / MOTION — **the re-cut**

**What:** switching cuts animates each of the nine segments from one arrangement of the cut bar to the other, on a shared `layoutId` keyed on `r.seq`.
**Bound to:** the `pick` state at `MakeDesk.tsx:58` — nothing else can trigger it, and it fires exactly once per choice. Count is the draft length, bounded by a block's size, never by data volume (motion rule 3).
**At rest:** each of the three cards renders its own arrangement complete in the served markup; the served page shows the chosen cut's bar at its true length. No element renders a start value (motion rule 1).
**Reversed:** sequence→parallel **collapses the bar leftward** onto three lanes and the "weeks" figure falls 20→9. parallel→sequence **stretches it rightward** onto one lane and the figure rises 9→20. Played backwards it would assert the opposite fact about duration and concurrency — so the direction carries the information, which is motion rule 2 satisfied rather than claimed.
**Reduced motion:** `motion.theme.ts` is `reducedMotion: "calm"` — the segments cross-fade into position rather than travelling, and both arrangements stay true.

### ② FUNCTIONAL — **the near-miss ledger**

**What:** `/make?t=accept` shows what your declaration **caught** and nothing about what it **refused**. Today `clausesMet` (`accept.ts:75-102`) returns `null` on the first failing clause and discards the reason. Return the clause instead, and the page gains its missing half: the jobs that reached the last gate and stopped, each with the single clause that stopped it —

> **Adversarial simulation, 10k runs · TK-0262 · £20.9k · 25 days**
> **Stopped by:** *pays on a schedule*, which you do not take.
> `Take this timing too →`  *(+3 jobs · £61k)*

**Bound to:** each clause in the member's own declaration, one control per clause. Taking the timing relaxes exactly that clause and the live count (P6) moves as it does — so the member sees what a refusal is costing them **in jobs and in money**, which is the only honest way to price a preference.
**Reversed:** tightening a clause shows the inverse before it is saved — *"turning Protocol off loses 4 of your 9, including £52.3k that matched on every other clause"*, **by name**, with an undo. A declaration you can only loosen is a filter; a declaration whose every clause states its own cost in both directions is a negotiation with the market, which is what SPEC §7's *"every clause is a refusal as much as a preference"* actually means.

**Why it belongs to this tab and nowhere else:** the Market shows you what exists; the Workshop is the only surface where a member states what they will not take. The near misses are the product's own argument turned around — the market answering back.

---

## PROPOSED — shared

Queued for the co-ordinating pass. **No file below was touched.**

| # | file | change | why it cannot be a tab edit |
|---|---|---|---|
| S1 | `src/lib/progression.ts` | add `{ slug: "make", note: "say what reaches you, and cut an objective into jobs" }` to stage `checked`; add `capped?: { at: Tier; what: string }` to the place shape (see P9) | owned by Premium; `BRIEF-9.md` §Lens 6 reserves it for the co-ordinating pass; changing it mid-sweep changes what the sweep iterates. `ROUTES.md` regenerates after. |
| S2 | `src/components/prim.tsx:125-133` | `Chip`: when `hue` is given **and** `active`, fill with `hue.solid` and white text rather than `--color-ink`, so a selected field keeps its colour (B11) | read by 21 tabs |
| S3 | `src/components/prim.tsx:154-190` | `Btn`: accept `pressed?: boolean` → `aria-pressed`. The On/Off pair (`Accept.tsx:57-58`) and the three cut cards are toggles a screen reader cannot read as toggles | read by 21 tabs |
| S4 | `src/components/block.tsx:266, 308-314` | `DepGraph`: responsive `NODE_W`/`COL_GAP` + a fit-to-width toggle + a stated shape (`"6 ranks · 8 jobs · drag →"`). **77% of it is off-screen at 390** (B6) | read by 4 tabs — Market, Societies, My Work and the Workshop all render it |
| S5 | `src/components/block.tsx:157` | `PayTiming`: `on-schedule` must not be `--color-ink-4`. On BL-0130 that grey carries **£661k of £892,920** — the largest share, painted in the colour that means *over/nothing* | read by 4 tabs |
| S6 | `src/lib/accept.ts:66` | `pantara:accept` is dispatched and has **zero listeners** anywhere in `src/`. Either wire `/analyst:56-57` and `/record/[handle]:148` to the saved declaration, or delete the event | read by 3 tabs |
| S7 | `src/lib/surfaces.ts:30` | `make`'s `job` is `"Find work"`. Finding work is the Market's job; this is where work is made | the index reads it |
| S8 | **install** `motion://ui/react/pricing-usage-slider` | P4's price pin and the up-front drag. `npx shadcn@latest add @motion/…` writes into `src/components/motion-ui/`, which a tab agent may not touch | shared component path |
| S9 | `src/app/globals.css` | a shared rule for the **week ruler** and **lane** primitives P1 introduces, if the co-ordinating pass judges the timeline reusable by `/work` and `/money` (both render time and neither draws it) | `globals.css` is inherited by every tab |
| S10 | note for the sweep | radii seen on this tab that are not one of the five tokens: `2px` (×20), `1.5px` (×2), `3px` (×1), `5px` (×1). All on marks under 24px, so `walk` rule 16 (which measures at ≥24px) does not catch them. Reported per SYSTEM-9 §②, not proposed as a fix |
