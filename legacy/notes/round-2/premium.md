# premium — round 2

Route `/premium`. Files owned: `src/app/premium/page.tsx` · `src/components/Tiers.tsx` ·
`src/components/Frames.tsx` · `src/lib/pricing.ts` · `src/lib/progression.ts`.
⚑ `src/components/Switch.tsx` is imported by `Tiers.tsx:6` and appears in **neither** column of
`ROUTES.md`'s premium row. It carries the only two buttons on the platform that take money. Three of
the faults below live in it. Queued to the co-ordinating pass as a `ROUTES.md` correction.

⛔ **SOURCE OUTAGE, STATED PLAINLY (rule 1b).** `mcp__motion-plus__search-motion-source` works and
returned real resource URIs, but this session has **no `ReadMcpResourceTool`**, so `motion://…` URIs
could not be resolved to source. Tried: `ToolSearch "select:ReadMcpResourceTool"` → *No matching
deferred tools found*; `ToolSearch "read mcp resource uri"` → returned firecrawl/playwright/WebFetch
only. Fallbacks tried: `WebFetch https://motion.dev/ui/sections/react-pricing-tiers-morph` → source is
behind the Motion+ wall on the public page; `mcp__shadcn__view_items_in_registries` on
`@motion/pricing-tiers-morph` and `@motion/pricing-border-beam` → **the registry resolved** (types,
descriptions, dependency lists and file counts came back) but the tool does not print file bodies;
`mcp__shadcn__get_item_examples_from_registries` → `NOT_FOUND` on `registry.json?q=…`.
**So: every Motion URI below is named exactly, and the co-ordinating pass must read it before
implementing. Nothing in PROPOSED invents a timing, an easing or a curve.** Where I quote code it is
either (a) already in this repo, or (b) the real installed `motion-plus@2.12.0` API surface read from
`node_modules/motion-plus/dist/react-entry.d.ts`, cited by line.

---

## MEASURED

*(Chromium via Playwright against the running dev server on 3300, `reducedMotion: no-preference`.)*

### At 1440 × 900, at rest

| | |
|---|---|
| page height | **4088px** (4.5 screens) · no horizontal overflow · **0 console errors, 0 page errors** |
| interactive controls on the whole page | **6 `<button>`**, 21 `<a>`. Three of the six buttons are the tier CTAs; one is a frame Equip; one is the rail's ⌘K; one is the Engine's ActBtn. |
| tier cards | `#plan-standard` 429×653 · `#plan-operator` 421×648 · `#plan-house` 429×653, all `border-radius: 40px` |
| resting transforms | standard `rotate(-0.7deg)`, operator `none`, house `rotate(+0.7deg)` (`Tiers.tsx:54`) |
| price type | 46px (`clamp(34px, 4vw, 46px)`), display face |
| section order and y | doorway h1 **169** → limit panel **~760** → "Protection you buy" **1038** → "Frames you can equip" **1435** → **"What each plan allows" 1792** → block limit 2519 → caps + rates 2902 |
| radii in use | `9999px`×93 · `20px`×24 · `10px`×18 · `14px`×13 · `40px`×5 · `41px`×3 · `38.5px`×3 · `2px`×8 · `1.5px`×8 · `3px`×1 · `5px`×1 |
| `.tier-sheen` | `conic-gradient(from 247.988deg, …)`, `animation: tier-turn 9s linear infinite`, opacity 0.84 — House only |

⚑ **`SYSTEM-9.md` §② reports `/premium` rendering a `99px` radius. It does not, at either width, any
more.** That finding is stale for this tab and can be struck. What *is* off-token here: `41px` and
`38.5px` (three each) are `calc(var(--r-room) ± 1.5px)` from the gradient-border trick — defensible, it
is one object drawn as two; `3px`/`2px`/`1.5px` are 5–9px dots and bullets — below the grammar's floor;
`5px` is the rail's `<kbd>⌘K`, shared chrome.

### What happens on hover today — the whole of it

1. The hovered card: `y: 0 → −10`, `rotate → 0`, spring `{stiffness: 260, damping: 26}` (`Tiers.tsx:52-57`).
2. The other two: `filter: saturate(0.55) brightness(0.82)` (`Tiers.tsx:55`). Measured on all three.
3. All eight figures in the hovered card churn through `ScrambleText`, `duration: 0.55` (`Tiers.tsx:123`).
4. `.tier-cta:hover { filter: brightness(1.12) }` (`globals.css:652`).

**That is the entire hover vocabulary of the tab.** There is no pointer tracking, no per-row response,
nothing that connects one card to another, and nothing that answers *"and what would that do for me?"*
— which is the only question a person hovering a price is actually asking.

### The bars under each limit row — measured fill widths, in px, track 366px

| row | Standard | Operator | House |
|---|---|---|---|
| Blocks running at once | 66 | 209 | 366 |
| Jobs open at once | 66 | 209 | 366 |
| Ventures running in parallel | 66 | 209 | 366 |
| Rooms held | 66 | 209 | 352 |
| Credits a month | 66 | 209 | 352 |
| Network reach | 66 | 209 | 352 |
| Routes requested a month | 66 | 209 | 366 |
| Decomposition depth | 66 | 209 | 366 |

**Every bar in a card is the same length.** `1` and `360` draw identically; `6` and `2000` draw
identically. The bar is `0.18 + t.heft * 0.78` — the *tier's* position, never the row's value.

### Row alignment across the three cards, at rest

`Blocks running at once` sits at y **2011.2 / 2010.6 / 2008.4** — a 2.8px spread, holding to 3.0px at
the last row. The ±0.7° tilt adds a further ~5.2px of differential between a card's left and right edge
(429 × tan 0.7°), so a label and its own value are not on one optical line either.

### Contrast, computed (WCAG relative luminance)

| pair | where | ratio | verdict |
|---|---|---|---|
| `#ffffff` on gold `#c79a18` | **"Move to Operator"**, 14px/700 | **2.60:1** | fails AA badly |
| `#ffffff` on confirm `#12b76a` | "Operator, contract signed" card, 13.5px/700 + body | **2.62:1** | fails |
| `#ffffff` on persimmon `#ff4d2e` | frame "Equipped", 12.5px/700 | **3.31:1** | fails |
| Iris `#6d4bff` on `--color-brand-deep` | **HOUSE** eyebrow 13px/700 + "WHAT OPENS HERE" 11px/700 | **3.67:1** | fails |
| `--color-oink-3 #7d7095` on brand-deep | the unlock lines **at rest**, 12.5px | **4.14:1** | fails |
| `--color-oink-2 #b9aecb` on brand-deep | "a month" | 8.94:1 | passes |
| gold `deep` on gold `room` | the tab's own correct pattern | 5.56:1 | passes |

The page already does it right once — `FREE_FOREVER` chips are `--color-verified-room` ground with
`--color-verified-deep` ink (`page.tsx:344`). Everywhere else it puts white on a mid-tone fill.

### At 390 × 844

| | |
|---|---|
| page height | **8282px ≈ 9.8 screens** · no horizontal overflow · 0 page errors |
| where the prices start | `#plan-standard` at y **3394** — **four full screens** below the top |
| tier cards | 370 / 362 / 370 wide × 675–679 tall, stacked |
| Frames | collapse to **one column**, 362×214 each, pitch 226px → the frames section alone is **~1356px**, and **five of its six tiles are locked** |
| smallest rendered type | 9.5px (×2), 10px (×3), 10.5px (×9) |
| the bars | all eight stop at an identical x — at this width it reads as a stalled loading skeleton |

### The credits control (his named test — shared chrome, reported not fixed here)

`position: static` in the rail, 72×62, bottom **619**. The rail's `scrollHeight` is **750**, so at a
viewport of 736px or less **"Log out" (bottom 736) falls below the fold** and the rail becomes a
scroller. Credits itself survives down to 620px height. Not a `/premium` file.

---

## BROKEN

**1 · The bar under every limit row is a chart that encodes nothing.** `src/components/Tiers.tsx:129`

```tsx
animate={{ scaleX: v === "no cap" ? 1 : 0.18 + t.heft * 0.78 }}
```

`t.heft` is the *tier's* index (0 / 0.5 / 1, set at `page.tsx:207`), so all eight rows of a card draw
the same width — measured above. It looks like a bar chart, it reads as a bar chart, and it carries no
information except which card you are looking at. On the tab whose thesis is *"the figures come from
the record"*, this is the worst possible object. `DESIGN.md` §"figures are drawn, not written" is being
satisfied in form and broken in substance.
**Repro:** `/premium` → scroll to "What each plan allows" → read down any card.

**2 · The current plan is hardcoded.** `src/app/premium/page.tsx:76` — `const tier = TIERS[0];`
Two lines later (`:86`) the same file reads `me?.tier` correctly for `blockAllowance`. So the page has
two answers to "which plan am I on". Consequences: `current: t.id === tier.id` (`:206`) always paints
**Standard** as "You are here"; the Doorway's `active` (`:121`) always lights Standard; and `losing`
(`:202-205`) is computed against `TIERS[0]`, so **no downgrade is ever detected** and
`SwitchTier`'s whole "what you lose" branch (`Switch.tsx:103-110`) is dead code for every member.
**Repro:** an Operator member sees "Move to Operator" on the plan they are already paying for.

**3 · "Where you stand against your caps" reads the wrong tier's caps.** `page.tsx:89-93` —
`cap: CAPS.standard.blocks` / `.open` / `.ventures` / `.rooms`, five times, literal. An Operator member
is measured against Standard's caps and told they are over a limit they are not near.

**4 · A tier is sold and not delivered: credits.** `page.tsx:44,53` sell **2000** and **12000** credits
a month. `src/lib/credits.ts:17` is `export const MONTHLY_CREDITS = 360;` and `creditsOf()` returns
`allowance: MONTHLY_CREDITS` unconditionally (`credits.ts:59`). There is no tier in that function's
signature. The rail, the Analyst and the Clerk therefore all cap a House member at 360.
*(This is the same class of fault as `§AA4 · a tier sold and not gated`.)*

**5 · The cap table is written twice.** `page.tsx:33-55` restates by hand every number that
`src/lib/escalation.ts:111-115` calls **"⛔ ONE CAP TABLE, IN ONE PLACE"**. They happen to agree today.
The four fields that are *not* in `CAPS` — credits, network reach, routes, decomposition depth — are
therefore claims with no enforcement anywhere in the tree.

**6 · The primary purchase button is illegible.** `src/components/Switch.tsx:143` —
`background: "var(--tier-accent)", color: "#fff"`, and `--tier-accent` is the tier's `solid`
(`Tiers.tsx:156`). For Operator that is gold `#c79a18` → **white at 2.60:1**. And
`globals.css:652` `.tier-cta:hover { filter: brightness(1.12) }` **lowers it further on hover**.
The product's own standing rule — *"`solid` fills. `deep` writes."* — is broken on the one control that
takes money.

**7 · House's own name fails contrast on House's own card.** `Tiers.tsx:87` and `:145` set
`color: t.accent`; for House that is Iris `#6d4bff` from `page.tsx:50` → **3.67:1** on brand-deep, at
13px/700 and 11px/700. Standard (7.17) and Operator (7.23) pass. The tier that costs £320 is the one
that is hard to read. There is no `--color-*-light` token for hue-on-dark — noted under
`PROPOSED — shared`.

**8 · The page's central claim is set at 2.62:1.** `page.tsx:169-174` — the *"Operator, contract
signed"* card is `background: var(--color-verified)` with `color: "#fff"` and body at
`rgba(255,255,255,.88)`. It is the one cell in that four-cell truth table that says *yes*, and it is
the least readable thing on the screen.

**9 · The unlock lines render their animation start value at rest.** `Tiers.tsx:184-197`. Measured
before any scroll: the words are `rgb(125,112,149)` = `--color-oink-3`, **4.14:1**, and only sharpen to
`--color-oink` on `whileInView`. With `viewport={{ once: true, amount: 0.6 }}`, a 390 viewport that
never puts 60% of a 679px card on screen leaves them muted permanently.
⛔ Direct breach of `SYSTEM-9.md` §④ rule 1 and `at-rest.mjs` rule B.

**10 · The tier dialog is not a dialog.** `Switch.tsx:71-136`. Measured: **Escape does not close it**
(`ESC_CLOSES_DIALOG false`); focus is never moved into it (`document.activeElement` stays on the
trigger button after opening *and* after Escape); there is no focus trap and no `aria-modal`. The scrim
click works. It is the only modal in the purchase path.

**11 · The Frames section offers exactly one choice, and it is "none".** `Frames.tsx:26` — five of six
frames are locked for a Standard member; the only live button on the whole section is the already-on
"Equipped" on **No frame**. Measured at 1440: 1 unlocked button of 6 tiles. And the locked tile's link
is `<Link href="#plans">` (`Frames.tsx:47`) for all five — it names the tier in the pill text but jumps
to the whole section and preselects nothing. **The chain is started and not followed through**
(BRIEF-9 Lens 4).

**12 · The at-limit sentence drops its denominators.** `page.tsx:131-132` renders, verbatim today:
> *"Blocks running is at 2 of 1, Ventures is at 12 of 2, Rooms is at 5 of 3. Operator raises it to 6, 10, 15."*

Three bare numbers in an order the reader must reconstruct, against `SYSTEM-9.md` §⑤ rule 3. And
`"is at 2 of 1"` is the page admitting the caps are not enforced anywhere.

**13 · The usage bar cannot show over-cap.** `page.tsx:281-284` —
`value: Math.min(u.used, u.cap)` and `Math.max(0, u.cap - u.used)`. A member at **12 of 2** draws
exactly the same full bar as one at **2 of 2**. Six times over is invisible.

**14 · Radius grammar.** The three buy buttons are `--r-sm` **14px** (`Switch.tsx:141`), which the
grammar reserves for *"a panel or a row"*; "You are here" and the done state are the same
(`Switch.tsx:48, :58`). `Frames.tsx` hardcodes `borderRadius: 20` (`:35`) and `10` (`:50, :60`) rather
than `--r-card` / `--r-xs`, and a button at 10px is a control-surface radius. Per Spotify's rule as
taken into `SYSTEM-9.md`: **every button is a pill or a text link.** Four buttons on this tab are
neither.

**15 · A panel that belongs to another tab.** `page.tsx:292-321`, *"What a rate looks like from settled
rows"* — six domain rate distributions. Nothing on it mentions a tier, a cap or a price of Pantara.
It is the Consensus's object sitting on the Premium page. (Do not delete — re-bind it; see PROPOSED §5.)

**16 · Eleven unused imports.** `page.tsx:1,9,10,11,12,13` — `Link`, `Refusal`, `Seal`, `Money`,
`MemberName`, `Columns`, `METERING`, `NOW`, `DAY`, `DOMAINS`, `VENTURES`. Verified by count: each
appears exactly once in the file, on its import line.

**17 · `walk` rule 14's provenance check has a loophole this tab uses twice.**
`globals.css:355` and `globals.css:449` both declare `SOURCE: hand-rolled CSS @property rotation` —
which is a description of the technique, not a source. The tab's two most visible motions (the House
sheen and the Prism/Crown frames) therefore pass a provenance audit while citing nothing.

---

## PROPOSED

The whole of this section is built from **one decision**: *money buys capacity, and capacity is a
quantity, so stop drawing three posters and draw one instrument.*

⛔ **Reference furthest from what this tab already looks like (BRIEF-4 §T).** Today it is Suno: dark
cards, neon haze, a turning conic, tilted floating media. The reference furthest from that — and the
one whose *job* actually matches this page — is **Uniswap Cup** (refero style
`46156b44-5f16-42f5-8257-c921ba0385c5`, opened in full): *"precise, data-driven … compact score blocks,
bracket lines, bold monospace numerals … engineered rather than ornamental"*, with **one** accent and
**no** shadow. Composition, rhythm, density and mark language are taken from it. Its `0px` radius,
its `#f50db4`, its `#f2f2f2` and its Space Mono are **not** taken — Pantara keeps paper, ink, gold,
Archivo/Inter/JetBrains and the five radii.
The *mechanism* comes from **Mapbox pricing** (refero screen `77b0f9bd-…`, image opened): one axis per
capability, tier thresholds marked **on the axis**, and the reader's own position read off the same
axis rather than off a card.

### 1 · THE SIGNATURE OBJECT — the capacity ladder. Replaces the three limit lists entirely.

One row per capacity, running the full width of the section. On each row: a single axis; three notches
at Standard, Operator and House; and **one marker showing where you are right now**. Not three bars in
three cards — one bar, read three ways.

The claim it draws, which no card layout can: **the notches move when you pay. The marker never
does.** Money moves the wall, never you. Hover a notch and the wall moves; the marker stays exactly
where your record put it. That is the product's central constraint, rendered as geometry instead of a
sentence.

Scale is `log(1+v)` so `1 · 6 · ∞` and `12 · 60 · ∞` both read on one axis, and `no cap` is a terminal
arrow rather than a full bar (a full bar and "no cap" are different facts and must not look identical).

```tsx
/* proposed — src/components/Tiers.tsx, replacing the per-card bar at :126-133
   COMPOSITION SOURCE · refero style 46156b44 (Uniswap Cup): score blocks on a
   shared rule, connectors between stages, monospace figures at -0.02em, one
   accent. MECHANISM SOURCE · refero screen 77b0f9bd (Mapbox pricing): one axis
   per capability with the tier thresholds marked on it.
   MOTION SOURCE · motion://docs/react/react-svg-animation — `pathLength`, for
   the axis drawing itself end to end; motion.theme `gentle`.                   */
const pos = (v: number, max: number) => Math.log1p(v) / Math.log1p(max);   // 0..1

function CapacityAxis({ label, tiers, mine, lit }: {
  label: string;
  tiers: { id: string; value: number | "∞"; accent: string }[];
  mine: number;                       // what YOU are running right now
  lit: string | null;                 // the tier being hovered, from one parent state
}) {
  const max = Math.max(...tiers.map((t) => (t.value === "∞" ? 0 : t.value)));
  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 200px", gap: 16, alignItems: "center" }}>
      <span style={{ fontSize: 13, color: "var(--color-ink-2)" }}>{label}</span>
      <span style={{ position: "relative", height: 26 }}>
        {/* the axis — one rule, at rest already full width */}
        <span style={{ position: "absolute", left: 0, right: 0, top: 12, height: 2,
                       borderRadius: "var(--r-pill)", background: "var(--color-line-2)" }} />
        {tiers.map((t) => (
          <motion.span key={t.id} aria-hidden
            initial={false}
            animate={{ scale: lit === t.id ? 1.6 : 1, opacity: lit && lit !== t.id ? 0.35 : 1 }}
            transition={UI}                               /* motion.theme `ui`, 0.26s */
            style={{ position: "absolute", top: 7, width: 12, height: 12,
                     left: `calc(${pos(t.value === "∞" ? max : t.value, max) * 100}% - 6px)`,
                     borderRadius: "var(--r-pill)", background: t.accent }} />
        ))}
        {/* YOU — never moves when a tier is hovered. That is the whole point. */}
        <span style={{ position: "absolute", top: 2, width: 3, height: 22, borderRadius: "var(--r-pill)",
                       left: `calc(${pos(mine, max) * 100}% - 1.5px)`, background: "var(--color-ink)" }} />
      </span>
    </div>
  );
}
```

Everything the ladder replaces (`Tiers.tsx:97-136`) is deleted, not moved — the numbers reappear as the
axis's own labels and in the tier's compact score block.

### 2 · Hover, made to mean something — and made "crazier" in the only way that is allowed

**One pointer event, eight simultaneous answers.** Hovering any tier's notch, name, price or CTA lights
that tier's notch **on every axis at once** and dims the other two notches everywhere — so a single
hover redraws the entire ladder as *"here is the wall you would be buying, on all eight capacities,
measured against where you actually are."*

⛔ **Bound by `SYSTEM-9.md` §④ rule 3 (count is bounded) and rule 4 (never read geometry in a pointer
handler).** One `lit` state in the `Tiers` parent, already present at `Tiers.tsx:38`; every notch is a
`motion.span` reading it. Eight axes × three notches = 24 animated elements, fixed, independent of data
volume. No per-element hover handler, no `getBoundingClientRect` anywhere.

Additions, each named to its condition:

- **The gap number.** While a tier is lit, the distance between your marker and that tier's notch prints
  as a figure — *"+54 jobs"*, *"+4 blocks"* — using `AnimateNumber` so it counts rather than swaps.
  Real installed API, `node_modules/motion-plus/dist/react-entry.d.ts:108`:
  ```tsx
  import { AnimateNumber } from "motion-plus/react";
  <AnimateNumber format={{ signDisplay: "always" }} transition={LIVELY}>
    {capOf(lit) - mine}
  </AnimateNumber>
  ```
  `lively` (0.24s, the only token allowed to overshoot) because more room is good news —
  `SYSTEM-9.md` §④.
  Doc URI for the co-ordinating pass: `motion://docs/react/react-animate-number`.
- **`ScrambleText` survives but is re-bound.** Today all eight figures churn (`Tiers.tsx:123`), which is
  noise. Churn **only the rows whose value actually differs from your current plan's** — the rows that
  are the reason to pay. A row that does not change must not move. `motion://docs/react/react-scramble-text`,
  demo `motion://examples/react/scramble-text-hover`; already installed.
- **Kill the dim.** `filter: saturate(0.55) brightness(0.82)` on the other two cards (`Tiers.tsx:55`) is
  desaturating a *comparison*. The ladder does the emphasis by geometry; the cards stay at full colour.
- **Kill the tilt.** `rotate: (i - 1) * 0.7` (`Tiers.tsx:54`) is Suno's editorial media-card trick on a
  data comparison, and it is what puts the rows 2.8px out of line with each other. Rows on one axis
  cannot be tilted relative to each other.

### 3 · Motion UI sections to install — named for the co-ordinating pass

Both confirmed present in the `@motion` registry via `mcp__shadcn__view_items_in_registries`. Source not
readable from here (see outage note).

| item | URI | what it supplies here | what it must be bound to |
|---|---|---|---|
| `@motion/pricing-tiers-morph` | `motion://ui/react/pricing-tiers-morph` — `registry:block`, 4 files, deps `motion`, `motion-plus`, `@base-ui/react` | digit-by-digit price morph + the period toggle | **the monthly/annual toggle the product does not have.** £48 → £480, £320 → £3,200. New functionality; `pricing.ts` gains `yearly` and `PRICE_OF` stays the single source (`pricing.ts:9-13`) |
| `@motion/pricing-border-beam` | `motion://ui/react/pricing-border-beam` — `registry:block`, 3 files, deps `motion` | a sourced arc-of-light around the recommended tier | ⛔ **replaces the hand-rolled `.tier-sheen`** (`globals.css:355-359`) and its unsourced provenance comment. And "recommended" is **computed, never sold**: the lowest tier that clears every cap you are currently against. If you are against no cap, **no beam** — this product does not have a "most popular" |

Also worth pulling for the ladder's arrival, already sanctioned by `SYSTEM-9.md` §④:
`motion://docs/react/react-svg-animation` (`pathLength`, axis drawn end to end, `gentle`) and
`motion://examples/react/exit-animation` (MotionScore S) for the dialog, which currently mounts
correctly and traps nothing.

### 4 · The fixes, concretely

| fault | fix |
|---|---|
| 1 | delete `Tiers.tsx:126-133`; ship `CapacityAxis` above |
| 2 | `const tier = TIERS.find((t) => t.id === (me?.tier ?? "standard")) ?? TIERS[0];` at `page.tsx:76` |
| 3 | `const C = CAPS[(me?.tier ?? "standard") as PaidTier];` then `cap: C.blocks` etc. at `:89-93` |
| 4 | `credits.ts` gains `ALLOWANCE: Record<Tier, number> = { standard: 360, operator: 2000, house: 12000 }` and `creditsOf(handle, days)` reads the member's tier. **Delete `MONTHLY_CREDITS`** so nothing can quote it again |
| 5 | `page.tsx:33-55` derives its four capped rows from `CAPS`; the four uncapped rows (credits, reach, routes, depth) either move into `CAPS` or stop being sold |
| 6 | `Switch.tsx:143` → `background: "var(--color-ink)", color: "var(--color-paper)"` (18.3:1) with the tier accent as a 3px left rule, or a `--tier-accent-deep`. Drop `.tier-cta:hover`'s brightness for a `translateY(-1px)` + accent-rule widen |
| 7 | House takes a light-on-dark variant; see `PROPOSED — shared` |
| 8 | `page.tsx:169-174` → `background: "var(--color-verified-room)"`, `color: "var(--color-verified-deep)"` (5.56:1) — the pattern the same file already uses at `:344` |
| 9 | `Tiers.tsx:195` rest variant becomes `--color-oink-2` (8.94:1). `whileInView` keeps only the accent-square fill, which carries nothing |
| 10 | `Switch.tsx`: `useEffect` on `open` → `keydown` Escape closes, focus moves to the confirm button, focus returns to the trigger on close, `aria-modal="true"` |
| 11 | a locked frame links to `#plan-operator` / `#plan-house`, and the tier card it lands on **shows the frame it was clicked from** in its "what opens here" list. Follow the chain |
| 12 | one line per breached cap, each carrying its own denominator: *"Ventures: 12 running, 2 allowed. Operator allows 10."* |
| 13 | `StackBar` gains an over-cap segment, or the row switches to the ladder's marker, which sits *past* the notch when you are over |
| 14 | `--r-pill` on `Switch.tsx:48,58,141`; `--r-card`/`--r-xs` on `Frames.tsx:35,50,60` |
| 16 | delete the eleven imports |

### 5 · Navigability — what moves, what goes, what arrives

**The order is wrong and it is the largest single fault on the tab.** At 1440 the prices are the fourth
section, 1792px down. At 390 they are 3394px down — **four screens**, behind an escalation essay and
**1356px of cosmetic frames of which five of six are locked**. A stranger asking *"what does Premium
cost"* scrolls past everything else the tab has to say first.

**New order:** doorway → **the capacity ladder + the three tiers** → what you are against right now →
what Operator actually covers (the escalation truth table) → the block limit → **frames, last**, where
a cosmetic belongs.

**Frames move and shrink.** Six 214px tiles stacked on mobile for one live control is not a section.
Collapse to a single row of six 54px marks with the equipped one lifted — the existing `Framed`
component at `Frames.tsx:40` already draws at any size — and put the whole thing in a strip under the
tiers.

**The rate panel is re-bound, not deleted** (fault 15). It becomes the answer to *"what does £48 buy
back"*: at the median settled rate in **your** fields, Operator's extra 48 open-job slots are worth
£N — and the honest counter-line beside it, *"if you fill them"*. The distribution is already computed
(`priceReference()`, `page.tsx:97`); only the framing changes. This is the one place on the tab where
the record can argue for the price instead of the page asserting it.

**Jargon.** `"Decomposition depth — 9 jobs"` is the tab's remaining AI word (`page.tsx:36,45,54`).
The mechanism in plain English: *"how many jobs one brief can be cut into — 9"*.
`"Network reach — direct only / one introduction out"` is fine and should stay; it is a mechanism.

---

## REFERENCES

**refero — styles**

| id | what it is | what it supplies |
|---|---|---|
| `46156b44-5f16-42f5-8257-c921ba0385c5` | **Uniswap Cup** — retrieved in full via `refero_get_style` | ⛔ **the primary new direction, and the reference furthest from what this tab is today.** Taken: bracket/ladder composition, connector lines between stages, compact 8px element gap, score-block density, *"`ui-monospace` for all numerical data, tracked at −0.02em"*, *"a single brand accent, used exclusively for active states and leaders"*, *"no gradients or shadows — flat, high-contrast surfaces"*. **Not taken:** its `0px` radius (forbidden by `DESIGN.md` §3), `#f50db4`, `#f2f2f2`, Space Mono, its full-bleed unconstrained layout |
| `9844e7bf-4bff-48e6-8efc-e45002ce5226` | **Suno** — the tab's existing lock (`Tiers.tsx:10`) | kept for exactly one thing: *"one vivid gradient pill is the brightest object on the page"* → the recommended tier's beam and nothing else. The haze, the tilt and the dim are dropped; they are decoration on a comparison |
| `5d141a29…` | **Tapbots Ivory** — the existing second lock (`Tiers.tsx:13`) | *"an accent used as punctuation"* — carried straight into Uniswap Cup's single-accent rule, so the two locks do not fight |
| `ac783c6e-6c2b-4663-87b3-bcd12d463b0a` | **Gumroad** — searched, read, **rejected** | warm off-white + heavy black + crisp black dividers is close to Pantara's own paper; taking it would have produced the house template, which is what §T exists to stop |
| `654d0238-…` / `99be9294-…` | Spotify / Album Colors, via `SYSTEM-9.md` §① | the constant-chrome rule and the single-free-variable rule that this tab's ground (`SURFACE_HUE.premium`, Gold `#c79a18`) obeys |

**refero — screens**

| id | what it is | what it supplies |
|---|---|---|
| `77b0f9bd-eaba-417d-89a7-d1dcd4e35283` | **Mapbox pricing** — full image opened | ⛔ **the mechanism.** One axis per capability, tier thresholds marked *on* the axis, the reader's own usage read off the same axis. This is what replaces three cards each drawing their own private bar |
| `48b87627-bbe6-415d-b314-632c38e40d95` | OpenAI ChatGPT pricing | the plan-cards-plus-comparison-table pattern — **rejected**, it is the conventional answer and it is what the tab already half-is |
| `adcc9a42-233d-4437-92f2-7fd1abc20adf` | ChatGPT upgrade modal | confirms "your current plan" must be a state on the card, not a separate badge — supports fault 2 |
| `0316cb1c-3c50-4af2-8ca1-fd84b004d901` | Cohere spending limit | a cap and its consumption in one object, with an explicit "Unlimited" that is **not** drawn as a full bar — supports fault 13 and the terminal-arrow treatment of `no cap` |
| `cb59db82-55c2-4c0f-8444-e83d5aa7a585` | Reclaim "Unlock your account" | the limit-reached panel naming the countdown inside the sentence — supports fault 12 |

**Motion+ / Motion — every URI named, none readable from this session (see outage note)**

| URI | what it supplies | status |
|---|---|---|
| `motion://ui/react/pricing-tiers-morph` | digit-by-digit price morph + period toggle | ⛔ **install requested.** `registry:block`, 4 files, deps `motion`, `motion-plus@npm:@motionplus/core`, `@base-ui/react` |
| `motion://ui/react/pricing-border-beam` | sourced arc of light on the recommended tier | ⛔ **install requested.** `registry:block`, 3 files, dep `motion`. Replaces `globals.css:355-359` |
| `motion://docs/react/react-animate-number` | the gap figure counting on hover | `AnimateNumber` already installed — real API at `node_modules/motion-plus/dist/react-entry.d.ts:108`, props `children` / `locales` / `format` / `trend` |
| `motion://docs/react/react-scramble-text` + `motion://examples/react/scramble-text-hover` | the figures that differ churning | already installed and in use at `Tiers.tsx:4,123` — re-bound, not added |
| `motion://docs/react/react-svg-animation` | `pathLength`, the axis drawn end to end | to read |
| `motion://examples/react/exit-animation` (MotionScore S) | the dialog's mount/unmount | already cited at `Switch.tsx:11`; the missing half is Escape and focus, not motion |
| `motion://docs/react/react-use-time` | one clock if the beam ever drives more than one element | to read, only if needed |
| `motion://ui/components/multi-state-button` | *(surfaced by `search-motion-docs` as Motion+ content, source withheld; public demo `https://motion.dev/ui/components/multi-state-button`)* | the tier CTA's three states — *Move to Operator* → *confirming* → *starts on the 1st* — are currently three unrelated renders (`Switch.tsx:45-65, 138-147`). Optional |

⚑ **Motion+ disclosure, as the Motion codex requires it be passed on:** matching Motion+ examples exist
whose source was not returned here — the Pricing tiers morph, the Pricing border beam and the
Multi-state button, demos at `motion.dev/ui/sections/react-pricing-tiers-morph`,
`…/react-pricing-border-beam` and `motion.dev/ui/components/multi-state-button`. Full source is a
Motion+ benefit (`https://motion.dev/plus`, a one-time payment), and members get it through the Motion+
MCP server. This repo **has** the Motion+ server configured (`components.json` `@motion` registry with a
`MOTION_TOKEN` bearer, and `search-motion-source` answered) — the gap is only that this session cannot
resolve `motion://` URIs.

---

## SIGNATURE

> ## **THE CAPACITY LADDER.**

Eight horizontal axes, one per capacity, stacked. Three notches on each — Standard, Operator, House —
and **one black marker: you**. The notches sit where money puts them. The marker sits where your record
put it.

Hover a tier anywhere on the page and all twenty-four notches answer at once: the hovered tier's notch
swells on every axis, the other two recede, and the distance from your marker to that notch prints as
a figure. **The marker does not move.** It cannot be made to move by hovering, by paying, or by
anything on this page.

That is the object, and it exists nowhere else in the product because no other tab has a claim that can
be drawn as *a wall that moves and a person who does not*. It is recognisable from across a room — a
ladder of rules with one ink-black tick standing on it — and it is the sentence
*"money buys capacity, it cannot buy a better place in anything anybody sees"* made into geometry
instead of a caption under a headline.

---

## TWO INVENTIONS

*(Per `BRIEF-9.md` §④.1: composition and choice are mine; every raw shape, timing and easing is sourced
above.)*

### VISUAL / MOTION — **the wall that moves and the mark that does not**

**Bound to:** `lit` — the tier under the pointer, keyboard focus, or the anchor you arrived from
(`#plan-operator`). One state in `Tiers`, already at `Tiers.tsx:38`.
**What moves:** every tier notch on every axis — `scale 1 → 1.6` and `opacity 1 → 0.35` for the two not
lit — plus the gap figure counting via `AnimateNumber`. Twenty-four elements, fixed count.
**What never moves:** your marker. Ever.
**Reversed, it reads differently** — which is `SYSTEM-9.md` §④ rule 2's test. Played backwards the walls
*contract* toward you, which is the downgrade, and that is exactly what the confirm dialog should show
when `losing` is non-empty (fault 2 makes that branch dead today). Same mechanism, opposite direction,
opposite meaning. Nothing here would read identically reversed.
**Sourced from:** Uniswap Cup's connector-and-score-block composition (refero `46156b44`), Mapbox's
axis mechanism (refero `77b0f9bd`), `motion.theme` `ui` 0.26s for the notches and `lively` 0.24s for
the gap figure, `AnimateNumber` from installed `motion-plus@2.12.0`.

### FUNCTIONAL — **the paid-for month, receipted against the record**

Nobody asked for it and it is the thing a paying member would actually use.

**What it is:** a member on Operator or House sees, on this page, a running receipt of what the tier
has *done* — not what it allows. Every capacity has a moment where the free plan would have refused
you, and `escalation.ts` already computes every one of those refusals
(`takeRefusals:118`, `issueRefusals:179`, `makeBlockRefusals:204`, `canTakeWork:87`). Today they fire at
the point of action and vanish.

**The mechanism:** each refusal is recorded with the cap it would have hit and the tier that cleared it.
`/premium` then prints, for the month:
> *"Operator cleared **14** refusals this month: 9 jobs you could not have taken, 3 blocks you could not
> have opened, 2 rooms. At the median settled rate in your fields those 9 jobs were £31,400 of work you
> were eligible for."*

**Why it belongs on this tab and nowhere else:** it is the only honest answer to *"should I keep
paying"*, and the tab currently answers it with a feature list. It also makes the **downgrade** honest
in the same breath — the same count run against the tier below tells you what you would start being
refused, which is the half people find out about afterwards (`Switch.tsx:24-27` says exactly this and
then cannot deliver it, because fault 2 means `losing` never populates).

**Bound to:** the member's own refusal history, per month. **Reversed:** run against the tier *below*,
the same figure becomes the cost of leaving — one function, two directions, and the second one is the
cancellation screen this product does not have yet.

⛔ **It does not touch the constraint.** A cleared refusal is capacity, never position. No count, no
figure and no line of it changes a match, a search result, a board or a queue that anybody else sees.

**Follow-on the chain demands** (BRIEF-9 Lens 4, *"if it leads to another logical piece of
functionality, add it after"*): once refusals are recorded, the refusal at the point of action
(`/market`, `/make`, `/work`) can say *"this is the 4th time this month"* and link to the exact ladder
row on `/premium` that would clear it — `#cap-blocks` rather than `#plans`. That closes the loop
between where a cap is felt and where it is sold.

---

## PROPOSED — shared

*(For the co-ordinating pass. No file below was opened for writing.)*

1. ⛔ **`ROUTES.md` is wrong for this tab.** `src/components/Switch.tsx` is imported by `Tiers.tsx:6`,
   carries the only two purchase buttons in the product, and appears in neither the "files it owns" nor
   the "shared files it reads" column of the premium row (`ROUTES.md:150-151`). Three faults above live
   in it. Assign it — it is premium's, nothing else imports it.

2. ⛔ **The palette has no hue-on-dark token, and `SYSTEM-9.md` §② states a rule that only covers the
   light case.** *"`solid` fills. `deep` writes. Text on a `room` ground is that hue's `deep`."* On
   `--color-brand-deep` the relationship inverts and there is nothing to reach for, so five surfaces
   reach for `solid` and Iris lands at **3.67:1**. Proposal: every hue gains `--color-*-lift` — the hue
   raised to ≥ 4.5:1 on `#160c27` — and §② gains the second half of its own sentence:
   **"on a dark ground, `lift` writes."** Measured: Iris needs roughly `#a48fff`; gold and confirm
   already clear it as `solid` and would alias.

3. ⛔ **White on a mid-tone fill is a product-wide fault, not a premium one.** Measured here: white on
   gold **2.60**, white on confirm **2.62**, white on persimmon **3.31**. `Switch.tsx:143`,
   `page.tsx:169`, `Frames.tsx:61` — and `Btn tone="brand"` in `prim.tsx:154` is the same pattern.
   Proposal: a single rule in `SYSTEM-9.md` §② — **a filled control's ink is `--color-paper` on
   `--color-ink`, or the hue's `deep` on the hue's `room`. Never `#fff` on a `solid`.** Machine-checkable
   and should become `walk` rule 17.

4. ⛔ **`walk` rule 14 accepts `SOURCE: hand-rolled …` as a provenance.** `globals.css:355` and `:449`
   both use it. The rule was written to make "where did this come from" answerable; a technique name is
   not an answer. Proposal: rule 14 requires a `refero` id, a `motion://` URI, or a file path — and the
   two CSS blocks above get real ones or get replaced by `@motion/pricing-border-beam`.

5. ⛔ **`ScrambleText` and the turning conic are now this tab's, and one other tab's, and will be
   everyone's by round five.** `SYSTEM-9.md` §④ lists both as house mechanisms. Suggest the language
   gains a line: **a mechanism named in §④ is available to every tab, but its BINDING must differ per
   tab** — here it binds to *the rows that differ from your plan*, which no other tab can reuse.

6. ⛔ **`src/lib/credits.ts:17` `MONTHLY_CREDITS` is a platform constant that contradicts a platform
   price.** `/premium` sells 2000 and 12000; `creditsOf()` returns 360 to every surface that draws the
   rail's credit figure. This is the same shape of fault `PRICE_OF` (`pricing.ts:1-8`) and `CAPS`
   (`escalation.ts:103-110`) were each created to close, and it is the third one. Needs fixing in one
   place, for everybody, before any tab re-states an allowance.

7. **The credits control (his named test).** Not a `/premium` file, reported for the shared pass with
   numbers: the rail's `scrollHeight` is **750px**; below a **736px** viewport height "Log out" is under
   the fold and the rail becomes a scroller. The credits tile itself (72×62, bottom 619) survives to
   620px. The fix belongs in `Shell.tsx`, not here.

8. **`src/lib/progression.ts` is premium's by `ROUTES.md:150` and is also the file `BRIEF-9.md` §Lens 6
   re-opens for the whole sweep.** I have not proposed a change to it, and no tab agent should — but
   note for the co-ordinating pass that `/premium` reads `STAGES` twice (`page.tsx:198`, `:203`) to
   derive both "what opens here" and "what you lose", so whatever replaces the unlock logic must keep
   both directions derivable from one table or this tab's two lists will disagree.
