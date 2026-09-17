# home — round 3

**Tab:** Home — the index · slug `home` · route `/`
**Owns:** `src/app/page.tsx` · `src/app/layout.tsx` · `src/components/MotionRoot.tsx` · `src/lib/manifest.ts`
**Read-only pass.** No source file touched, no install, no commit, no `git` write, dev server untouched.

---

## ⛔ THE FACT THAT CHANGES HOW THIS FILE MUST BE READ

**HOME WAS NEVER IMPLEMENTED IN ROUND TWO.** `ROUND-9.md:149` — the `home` row for round 2 is **blank**.
`git log --oneline -40` contains no `Round 2 · Home` commit. `src/app/page.tsx` is 356 lines and its band
heights are **byte-for-byte what round two measured**: 627 · 236 · 246 · 246 · 588 · 1,644 · 394 at 1440,
document height 4,564px at 1440 and 8,470px at 390 — the same two numbers, a day later.

**So the round-three brief's premise — "round two's faults are FIXED" — is true for twenty-one tabs and
false for this one.** Three of home's ten faults were closed *incidentally*, by the shared pass, because
another tab's agent found the same thing. The other seven are live and I measured every one today rather
than copying round two's number. **I mark them `CARRIED` and I do not re-argue them.** The new work of
this round is §NEW below and everything under `PROPOSED`.

| round-two fault | state today | evidence |
|---|---|---|
| ① `.grow-x` shorthand discarded `.drain-hot` | ✅ **CLOSED** | `globals.css:397–399`; 5 `.drain-hot`, **5 running animations**, `drain-breathe` |
| ② `StateMark` guillotined mid-word | ✅ **CLOSED** | 18 state marks measured, **0 clipped** (`scrollWidth ≤ ceil(width)` on all) |
| ⑤ the chart plotted £0 for a week that settled nothing | ◑ **HALF** | the zero is gone, the path breaks (`M287.0 18.9` mid-`d`), tooltip reads **"nothing settled · 08-29"**. But the refusal is **hover-only** and there is still no scale — see NEW-3 |
| ③ home bypasses `visibleBricks()` | ⛔ **LIVE** | `/` says **75**, `/market` says **70 open across the market**. Five apart |
| ④ two definitions of the member's own work on one screen | ⛔ **LIVE** | shelf "**13** jobs, soonest first" · rail badge "**27** My Work" · `/work` "**27** open" |
| ⑥ dead space inside the market room | ⛔ **LIVE** | **140px**, verified two ways (below) |
| ⑦ "Built beyond the seventeen" | ⛔ **LIVE** | `SURFACES.length` is **20**, the grid renders **20**, the heading still says seventeen |
| ⑧ the loop stops being a loop below 860px | ⛔ **LIVE** | at 390: **0 of 4** arrows painted, the band is **939px** |
| ⑨ eight dead imports | ⛔ **LIVE** | all eight still on `page.tsx:5,10,11,14,15` |
| ⑩ no `home` key in `SURFACE_HUE` | ⛔ **LIVE** | `palette.ts:52–79`, 20 keys, no `home`, no `welcome` |
| contrast — 44 elements under ratio | ◑ **5 LEFT** | the shared ink-ramp pass cleared 39. The five below include **the page's primary action** |

⚑ **ONE SOURCE WAS UNREACHABLE AND I AM SAYING SO RATHER THAN FILLING THE GAP.**
`ReadMcpResourceTool` is **not available to this agent** — `ToolSearch "select:ReadMcpResourceTool"`
returned *No matching deferred tools found*. So `motion://…` URIs could not be opened. This is the same
outage all twenty-two round-two agents reported and `ROUND-9.md:54–62` says the co-ordinating pass has
the tool. **Every URI below is named exactly so it can be resolved there.** For real API surface I read
the installed package — `node_modules/motion-plus/dist/react-entry.d.ts` — and every prop in the code
below is copied from it with its line. Refero was fully reachable: styles searched, one style pulled in
full, and its preview image **opened and read** rather than judged from its title.

⚑ **AND A METHOD NOTE THE CO-ORDINATING PASS SHOULD HAVE.** The shared Playwright MCP browser is being
navigated by the other tab agents mid-measurement — my first `browser_evaluate` against `/` returned
`/work`'s headings ("Inside a project", "Overdue", "This week"). **Everything below was measured from an
isolated `chromium.launch()` driven by my own script** against the repo's own `playwright@1.56.1`. A
round-four agent that trusts the shared browser will file fiction.

---

## MEASURED

*Chromium, own instance, `deviceScaleFactor` 2, `reducedMotion: "no-preference"` asserted, `networkidle`
plus 2,200ms. `/` returned **200** in 81ms. Console and page errors at both widths: **0**.*

### The page at rest

| | 1440×900 | 390×844 |
|---|---|---|
| document height | **4,564px** | **8,470px** = **10.0 phone screens** |
| horizontal overflow | 0 | 0 |
| DOM elements | 2,073 | 2,073 |
| `box-shadow` anywhere | **0** ✅ | 0 |
| radii on boxes ≥24px | **20px ×50 · 10px ×47 · 40px ×24 · 14px ×9 · 9999px ×9** — every one a platform token ✅ | same |
| distinct painted fills | 43 | — |
| links / buttons | 65 / 6 | 65 / 6 |
| targets under 44px | 9 | **8** (four are the 32×32 shelf arrows) |
| targets under 24px | 0 | **0** ✅ |
| focus ring | `3px solid #ff4d2e`, offset 2px ✅ | — |

### The vertical budget — unchanged from round two, so it is now a round-three finding

| band | 1440 | share | 390 | share |
|---|---|---|---|---|
| hero room (headline + 4 platform figures) | 627px | 13.7% | **816px** | 9.6% |
| How a job travels | 236px | 5.2% | **939px** | 11.1% |
| Waiting on you | 246px | 5.4% | 246px | 2.9% |
| Open right now | 246px | 5.4% | 246px | 2.9% |
| the market / your standing / every job | 588px | 12.9% | 944px | 11.1% |
| **Every place in Pantara** | **1,644px** | **36.0%** | **3,904px** | **46.1%** |
| **Built beyond the seventeen** | **394px** | 8.6% | **792px** | 9.4% |

> **2,038px of 4,564px at 1440 (44.7%) and 4,696px of 8,470px at 390 (55.4%) is the build report.**
> The member's own work is **246px, 5.4%**. Eight-to-one, on the first screen of every session.

### Motion, measured on the clock

`document.getAnimations()` sampled at 0ms, 1,200ms and 3,000ms after arrival — **5, 5, 5**, and every one
of them is `drain-breathe`. Nothing else on 4,564px is animating, at any moment, ever.

- The 5 breathing bars are the `Deplete` marks inside **"Waiting on you"**, which begins at **y=1,079**.
- **Above the fold — 0 to 900px at 1440, 0 to 844px at 390 — nothing moves after 580ms. Not one element.**
- 35 `.arrive` elements, all finished by ~580ms (`rise` 400ms + ≤180ms delay).
- `.lit` count: **1** — the hero's pointer light is the only pointer-reactive object on the page.
- `.hoverable` count: **30**, and all 30 do exactly one thing (below).

### What actually happens on hover — read out of computed style, not the source

| object | properties that changed | before → after |
|---|---|---|
| loop card | `transform` **only** | `none` → `matrix(1,0,0,1,0,-3)` |
| place card (Money) | `transform` **only** | `none` → `matrix(1,0,0,1,0,-3)` |
| "Built beyond" card | `transform` **only** | `none` → `matrix(1,0,0,1,0,-3)` |

`globals.css:255–256` — `.hoverable:hover { transform: translateY(-3px); }`. **Thirty objects of five
different kinds, one behaviour, and it says nothing about what any of them is.**

### The counts, measured side by side against the surfaces that own them

| figure | `/` says | the owning surface says | where |
|---|---|---|---|
| jobs open right now | **75** (hero + "See all 75" + StackBar) | **70** ("70 open across the market") | `page.tsx:41` vs `/market` |
| the member's live work | **13** ("13 jobs, soonest first") | **27** (rail badge) and **27** (`/work` "27 open") | `page.tsx:39` vs `Shell.tsx:26` vs `/work` |
| objectives | 276 = 258 + 14 + 4 | `MANIFEST.tsv` = 277 lines = **276 rows** ✅ | consistent |

### Contrast — every element's own painted ground, composited up the ancestor chain

**Five real failures.** Two more the walk-style method reports are **measurement artefacts and I checked
them**: the rail's `01` and `Home` resolve to white because the brand fill is on an absolutely-positioned
sibling — my overlay probe found `rgb(255,77,46)` sitting over both, so their true ratio is the rail's
3.31:1, not 1.00:1. **This is exactly the false-positive class `ROUND-9.md:118` warns about.**

| text | measured | size / weight | on |
|---|---|---|---|
| loop numeral **3** | **2.15:1** | 12 / 700 | `#fff` on delivered `#f0a020` |
| loop numerals **4** and **5** | **2.62:1** | 12 / 700 | `#fff` on confirm `#12b76a` |
| loop numeral **2** | **3.31:1** | 12 / 700 | `#fff` on brand `#ff4d2e` |
| ⛔ **"Browse the market"** — the page's primary action | **3.31:1** | 16 / 600 (needs 4.5) | `#fff` on brand `#ff4d2e` |
| rail active tile "Home" | **3.31:1** | 10.5 / 600 | `#fff` on brand — `Nav.tsx`, queued S7 |

Loop numeral **1** passes (white on Steel `#5f7392`). **Four of the five step numerals in "How a job
travels" are unreadable, and the fifth is the only one that is not.**

### Everything else verified

- **Every link resolves.** 53 unique hrefs, all 200 or a real redirect. No dead control on this route.
- `?s=held` lands on `/market` with an active `Held ×` chip and "36 matching now". **`?s=open` lands with
  no chip at all and "70 matching now" — the unfiltered default.** Loop card 1's click has no consequence.
- **The credits control is visible** at y=707 in a 900px viewport. Round one's fix holds here.
- The `Area` chart's tooltip works: 24 positions read cleanly, `£40.3k · 04-11` … `£68.1k · 09-12`.
- **The served HTML carries the true figure** in `data-figure` on every `SpringNum` — correct at rest.
  The arrival is `@keyframes rise … backwards` (`globals.css:282–292`), a time-based CSS keyframe, not
  observer-gated. **Standing rule 1 holds on this route.**

---

## BROKEN — NEW IN ROUND THREE

### NEW-1 · The bar headed "Every job on Pantara" is not every job, carries no total, and paints two of its five segments in the same hex

`src/app/page.tsx:48` —

```ts
const byState = (["open", "held", "delivered", "verified", "settled"] as BrickState[]).map(…)
```

`STATE_HUE` (`palette.ts:24–33`) defines **eight** states. This hardcodes **five**. `disputed`, `expired`
and `returned` are absent from a bar whose heading is the word *every*.

Measured off the rendered legend: `Open 75 · Held 36 · Delivered 18 · Both ticked 323 · Settled 925`.
**Sum 1,377, and the page never prints it.** `SYSTEM-9 §⑤3` — *a figure carries its denominator* — and
Money's own round-two invention was the rule that *"a panel itemising a figure prints its own sum out
loud"* (`ROUND-9.md:213`). It was applied to `/money` and not to the identical fault one route away.

⛔ **And `STATE_HUE.verified.solid` and `STATE_HUE.settled.solid` are both `#12b76a`.** 323 + 925 = 1,248
of 1,377 — **90.6% of the bar is one colour in two pieces separated by a 1.5px gap.** Read the rendered
bar and you cannot see where "Both ticked" ends. The legend distinguishes them; the graphic does not.

**Reproduce:** `/` at 1440, scroll to y=1,715, right column. **Shared file → S2.**

### NEW-2 · Two domain hues are spent as decoration in the hero — the exact fault `palette.ts` was amended to condemn

`src/app/page.tsx:93–96`:

```tsx
<HeroFig value={open.length}     label="jobs open right now"              hue="var(--color-brand)" />
<HeroFig value={settledValue}    label="settled and paid"                 hue="var(--color-verified)" />
<HeroFig value={withRecord}      label="people with a record"             hue="var(--color-d-it)" />   {/* Sky — the IT domain */}
<HeroFig value={edges().length}  label="confirmed working relationships"  hue="var(--color-d-fe)" />   {/* Violet — the FE domain */}
```

`SYSTEM-9 §②`: *"The twelve domain hues mean one thing — a field … A hue is never spent on decoration."*
`palette.ts:83–92` says it again, at length, in a comment written three commits ago to stop `/money`
doing this: *"a hue is never spent on decoration."* **"People with a record" is not a field. "Confirmed
working relationships" is not a field.** Two of the four largest figures on the founder's window are
painted in the colours of Protocol/IT and Finance/Economics, on the one surface whose job is to teach the
colour system.

Verified in the render (`home3-1440-a.png`): the four figures read orange · green · **sky blue** ·
**violet**, at equal 44px weight, with no hierarchy between them.

### NEW-3 · The type hierarchy is exactly inverted: the generic line is 6.0× the Pantara line

Measured at 1440: `h1` computed `font-size: 90px`; the paragraph beneath it, `15px`.

- **90px:** *"Say what you want. Take what you want. Achieve anything you want."*
- **15px:** *"Every job carries a price, a deadline and a name, and it closes only when both sides tick it."*

The second sentence is the only one of the two that could not appear on another product. `SYSTEM-9 §⑤1`
and `walk` rule 15 both forbid the first — and **rule 15 cannot catch it.** `scripts/jargon.mjs` is a
phrase blacklist and its own header says so: *"The question it cannot ask is the real one — could this
line appear on any product? — and that is still read by a person."* I am the person, and the answer is
yes. **The largest type in the product is its least Pantara sentence, and the smallest type under it is
its most.**

### NEW-4 · "Built" means two different things 29px apart

`page.tsx:231–233` renders chips reading `Built 258 · Partial 14 · Stated absent 4`. Those are
**objectives**. 29px below, twenty cards each render the word `Built` (`page.tsx:269`). Those are
**surfaces** — and `SURFACE_STATUS` has exactly one value across all twenty-one keys
(`manifest.ts:9–30`), which I confirmed on the page: `{"Built": 20}`.

**A status field with one value is not a status field.** The whole 1,644px section exists to report
honestly and its status column now reports nothing. The real signal — *which* 14 objectives are partial
and *which* 4 are absent — is compressed into a 74px five-pixel bar and a `26/31` at 10.5px, and there is
no way to find out which five.

### NEW-5 · The 1,644px card wall is a strictly worse copy of a control that never leaves the screen

`src/components/Nav.tsx:156` — the rail carries a permanent button reading **`All 20`** with `⌘K` printed
on it, which opens `Switcher.tsx`. I read it: `Switcher.tsx:6` imports **the same `SURFACES`**, `:56–57`
filters on **the same `name + plain + job`** strings, and `:163` groups by **the same `JOBS`**.

**So `/` spends 36.0% of itself at 1440 and 46.1% at 390 duplicating a control that is on every route,
keyboard-reachable, searchable, and 0px tall at rest.** The duplicate is worse than the original on every
axis except that it carries the build status — and the build status now has one value (NEW-4).

This is the answer to Lens 2's *"why is this here, and is here right?"* for the single largest object on
the page, and it is measured rather than argued.

### NEW-6 · Nothing above the fold belongs to the member

At **390** the first 844px is the hero and nothing else: I enumerated every `h1/h2/h3/a/button` whose box
intersects the first viewport and got **four** — the menu button, the `h1`, "Browse the market",
"Describe what you need". At **1440** the hero is 627px of 900 and the four figures in it are the
platform's, not the member's.

The member holds 27 open jobs, 3 overdue, £418k delivered and not yet paid (`/work`'s own opening line).
**None of it is on the first screen of the page they land on.** The page does not say their name.

### NEW-7 · `page.tsx:42` mutates the array `:54` then reads

```ts
const open   = BRICKS.filter((b) => b.state === "open");
const openNow = open.sort((a, z) => z.opens - a.opens).slice(0, 10);   // ← .sort() is in-place
…
const byDomain = DOMAINS.map((d) => ({ … value: open.filter(…).length … }));
```

`Array.prototype.sort` mutates. `open` is re-ordered by `opens` before `byDomain` reads it. Today only
counts are taken so nothing is visibly wrong — it is a latent fault sitting under a line that will
eventually take a `slice`. Named because it is two characters to fix (`[...open].sort`) and free.

### NEW-8 · The chart's refusal exists only under the pointer

Round two's shared fix landed: the series no longer draws a floor at zero, and the tooltip reads
**"nothing settled · 08-29"**. But at rest the SVG contains **zero `<text>` nodes** — I counted — and the
only labels on the whole chart are `04-04` and `09-12` outside it. So at rest a reader sees a line with
an unexplained gap in it, no y scale at all, and values that run £6.1k to £68.1k with neither bound
stated anywhere on the page.

`SYSTEM-9 §⑤4` — *a refusal states what is missing* — and standing rule 1 — *complete at rest*. **A
refusal that only appears on hover is a refusal the page has not made.** Shared file → S3, S4.

---

## PROPOSED

### ⓪ LENS 6 · The decision I am re-opening, with the evidence that closes it

Round two proposed moving the build report off `/`. **I agree, and NEW-5 makes it no longer a judgement
call:** the card wall duplicates `⌘K / All 20`, which is permanently on screen and better at the job. The
part that is NOT duplicated — per-objective honesty — is the part that has stopped working (NEW-4).

**So:** the report moves to `/index` (round two's route, kept so the co-ordinating pass gets one proposal
and not two), a single honest strip stays at the foot of `/`, and **`/index` gains the thing the card wall
never had — the 14 partial and the 4 absent, by name, from `MANIFEST.tsv`.** `src/lib/manifest.ts` is this
tab's own file, so the per-objective array lands there without a queue.

⛔ **But round two's replacement for the freed space was a column of text rows, and I am refusing that
half.** He said the front page looks **sad** and **still**. Rows of grey type on paper are quieter than
the 43 painted fills the page has now; that proposal answers "sad" with less colour and "still" with
nothing. **The freed 2,038px has to be spent on one object that is alive and is the market.**

---

### ① THE FLOOR — what `/` becomes above the fold

**Composition taken from refero style `a0f473eb-0310-4df5-b5f6-5bc124ad5954` — Operate — with its preview
image opened and read in full, not judged from the description.** It is the furthest thing in the corpus
from Pantara's wall of rounded coloured cards, and what it does is the thing this page needs: **the hero
IS the data, plotted, edge to edge.** Read off the image rather than the prose:

| what the reference does | measured off the image |
|---|---|
| the plot occupies the entire hero | ~780px of a 900px viewport, full-bleed, framed by a rounded hairline |
| the product statement is a **small** bordered panel tucked inside the field | ~230×110px, upper right, not a headline |
| **two populations drawn differently** | small hollow outlined circles scattered · a chain of larger **filled** discs |
| a ruled ground | evenly spaced vertical dotted rules across the whole field |
| a density wash behind the marks | a soft blue field, dense left, thinning right |
| the axis is named in **words** at both extremes with bracket terminals | `⌐ Chaos ⌐ ………… ⌐ Clarity ⌐`, top and bottom, tiny |
| meta labels rotated into the left margin | "Document A", "09.04.2025", "Operate" |
| **a pause control sitting on the axis rule** | `⏸` on the bottom rule — the reference itself stops its own field |

⛔ **TAKEN:** the plot-as-hero; the two-population mark system; the ruled ground; the word-named axis with
bracket terminals; the small corner panel instead of a headline; the pause control; `sectionGap 42px`;
compact density; **elevation by inset hairline, never shadow** (its own Don't: *"Do not introduce heavy
drop shadows"* — which agrees with `SYSTEM-9 §②` and with Spotify and Album Colors).

⛔ **NOT TAKEN, and the last one is the important one:** its greens (`#85c093`, `#117025`, `#e0e0e0`) —
Pantara is `--color-paper` and `--color-ink`; its `12px` radius — our grammar is 10/14/20/40/9999; its
three custom faces; its `0px` ghost buttons. **And its Imagery note says the visualization is
*"decorative, atmospheric … suggesting data and process without literal representation."* Pantara's takes
the same composition and puts REAL RECORDS in it.** That inversion is the whole point: the reference
proves the composition reads; Pantara makes it true.

#### What it plots

**Every live job the member can see, once. x = time. y = money. Colour = field. Fill = whose it is.**

| axis | from | reading |
|---|---|---|
| **x** | `until(b.deadline).days` — `seed.ts:453` gives open and held jobs `NOW + [−6, +44]` days | left edge = out of time · right edge = forty-five days out |
| **y** | `totalGbp(b.consideration)`, log scale | the whole market's price range in one height |
| **hue** | `DOMAIN_HUE[b.domain].solid` | the twelve, doing the one job they are for |
| **radius** | `b.opens` | how many people have looked |

| mark | what it is | how it is drawn |
|---|---|---|
| hollow ring | `open`, nobody has taken it | 1.5px stroke in the field's hue, no fill |
| half disc | `held` by somebody else | a semicircle filled |
| **solid disc** | **yours** — `holder === ME` or `issuer === ME` | full hue, full fill |
| solid disc with a persimmon ring | `delivered`, waiting on their tick | **pinned to x = 0 regardless of deadline** |

> ⛔ **THAT LAST ROW FOLDS ROUND TWO'S SIGNATURE INTO THIS ONE RATHER THAN COMPETING WITH IT.** A
> delivered job's clock is no longer its deadline — it is somebody else's silence. So delivered discs sit
> in a column at x = 0, ordered by days waiting, and **the left margin of the Floor *is* the Standstill.**
> One instrument, not two objects fighting for the top of the page.

⛔ **And it fixes CARRIED-③ by construction:** the Floor's population is `visibleBricks()`
(`market.ts:36–40`), so `/` and `/market` cannot print two different numbers again — the figure in the
corner panel is `floor.length`, and it is the same read the Market makes.

#### The corner panel — where the consequence spine goes

Operate puts a 230px bordered panel inside the field where a headline would be. **Pantara's carries the
one thing that costs the member most today, and the act that clears it**, drawn from data already
computed: a `delivered` job with no `approvals.issuer`, or the nearest deadline, or an open Inbox request.
Round two's spine, compressed from a full band into the reference's own corner, with the same rows and
the same consequence copy.

```tsx
/* THE FLOOR · every live job the member can see, money against time.
   SOURCE · composition: refero style a0f473eb (Operate) — the hero IS the
   plotted field; two populations, hollow and filled; a ruled ground; the axis
   named in words at both extremes; the statement as a small corner panel.
   ⛔ REJECTED from that reference: its palette, its 12px radius, its faces, and
   its premise that the visualization is decorative. This one carries records.
   SOURCE · population: visibleBricks() — lib/market.ts:36, so this figure and
   the Market's can never disagree again. */
const floor = visibleBricks().filter((b) => ["open", "held", "delivered"].includes(b.state));

<svg viewBox="0 0 1200 520" role="img"
     aria-label={`${floor.length} live jobs, by price against days remaining`}>
  {/* the ruled ground — one rule per week, --color-line, never black.
      DESIGN.md rejects the hairline TABLE; this is a chart axis, which is the
      one place a rule is the right object. */}
  {weeks.map((w) => <line key={w.x} x1={w.x} x2={w.x} y1={0} y2={520}
    stroke="var(--color-line)" strokeDasharray="2 5" />)}

  {/* the density wash: per-week column tinted by money standing in it.
      Operate's blue field, in --color-brand-soft. */}
  {weeks.map((w) => <rect key={w.x} x={w.x} width={w.w} y={0} height={520}
    fill="var(--color-brand-soft)" opacity={w.share} />)}

  {floor.map((b) => (
    <circle key={b.code}
      cx={x(until(b.deadline).days)} cy={y(totalGbp(b.consideration))} r={r(b.opens)}
      fill={mine(b) ? DOMAIN_HUE[b.domain].solid : "none"}
      stroke={DOMAIN_HUE[b.domain].solid} strokeWidth={1.5}
      className={inLastTenth(b) ? "drain-hot" : undefined} />
  ))}
</svg>
```

```
⌐ Out of time ⌐ ─────────────────────────── ⌐ Forty-five days out ⌐
```

The axis reads in **words** at both ends, from the reference. `--color-ink-2`, 11px, mono, with the
bracket terminals. **Nothing on this surface is labelled with a number a member has to decode.**

#### The motion, and it is bounded

⛔ **At rest the Floor is finished.** Every disc is at its true `cx`, `cy`, `r` and hue, server-rendered,
before a line of client code runs. That is checkable: the SVG is in the served HTML.

| mechanism | source | what it is bound to |
|---|---|---|
| **THE LAST TENTH** — a disc inside the final tenth of its own window breathes, and the **period** is its remaining fraction | `ambient` from `motion.theme.ts:61`; one driver via `useTime` — `motion://docs/react/react-use-time` and `motion://examples/react/use-time` (MotionScore **A**) | `until(b.deadline).days / totalDays < 0.1` — **5 elements today**, counted. `SYSTEM-9 §④` rule 3: count is bounded, and rule 4: **one clock, never one per element** |
| hovering a disc names it | `Cursor` — `motion://examples/react/line-graph` (MotionScore **B**). Props from `react-entry.d.ts:8–22`: `follow`, `center`, `offset`, `spring`, `magnetic`, `matchTextSize` | pointer over a disc. Replaces a hand-rolled absolutely-positioned tooltip so the readout shares the product's one feel |
| hovering a field in the legend lifts that field out | `snap` 0.14s | the other eleven hues drop to 18% opacity; the hovered one keeps full |
| a job leaving because somebody took it | `motion://examples/react/exit-animation` (MotionScore **S**) | **travels toward the rail's Market tile** — direction carries the information (`SYSTEM-9 §④` rule 2) |
| the corner panel's figure | `AnimateNumber`, `motion://docs/react/react-animate-number`. Props from `react-entry.d.ts:70–108`: `locales`, `format`, `prefix`, `suffix`, `transition`, **`trend`** | `trend={-1}` — it counts **down** as the member clears rows and can only be moved by a counterparty ticking. Reversed, it reads as debt growing, which is the test `SYSTEM-9 §④` rule 2 sets |
| **the pause control on the axis rule** | **taken directly from the Operate image**, which puts `⏸` on its own bottom rule | stops the breathing. An honest affordance the reference itself provides, and it is not a duplicate of `prefers-reduced-motion` — it is for somebody who wants to read one disc without the field moving |

---

### ② WHAT THE REST OF THE PAGE BECOMES

| band | today | proposed |
|---|---|---|
| hero | 627 / 816px of marketing headline + 4 platform figures | **THE FLOOR**, ~520px at 1440 and ~420px at 390, with the corner panel |
| How a job travels | 236 / 939px explainer, arrows gone below 860 | **keep, and make it a legend for the Floor.** Five steps that are already the Floor's four mark kinds. Below 860 the marker column becomes a continuous vertical rule with the numeral on it, so the sequence survives — CARRIED-⑧ |
| Waiting on you (13) | 246px, contradicts the rail's 27 | **keep, with its denominator**: `13 waiting on you · 27 you hold in total`. CARRIED-④ |
| Open right now | 246px | **keep.** The Floor is the shape of the market; this shelf is ten specific jobs in it. Both earn their place |
| the market / standing / every job | 588px with 140px of void | one column; `alignContent: "start"`; the StackBar gains its sum and its three missing states — NEW-1, CARRIED-⑥ |
| **Every place in Pantara** | **1,644 / 3,904px** | **→ `/index`.** NEW-5 |
| Built beyond the seventeen | 394 / 792px, heading wrong, /welcome first | **→ `/index`**, title from the data, list completed from `ROUTES.md`. CARRIED-⑦ |
| — | — | **the honest strip**, ~72px at the foot, on every session: `276 objectives · 258 built · 14 partial · 4 stated absent · 20 places · last swept 17 Sep` and `Open the build index →` |

**Net at 1440: 4,564px → roughly 2,200px, and the half that survives is the member's.**

### ③ `/index` — the build report rebuilt so it says something again

`src/lib/manifest.ts` (this tab's own file) gains the per-objective rows, generated from `MANIFEST.tsv`
the way `OBJECTIVES` already is, so the index and the manifest still cannot disagree:

```ts
/* Generated from MANIFEST.tsv. `part` → slug, `status` → the tick. The index,
   the strip and the manifest read ONE array, so they cannot diverge. */
export const OBJECTIVE_ROWS: Record<string, { n: number; objective: string; status: Status }[]> = { … };
```

Round two's composition for this page (refero screen `7957c520-682f-4b22-ba1d-d86b77ed661c`, Zendesk
Status — one row per component, a strip of ticks as history) still stands and I am not re-deriving it.
**One addition:** the strip's ticks must be **hoverable and named**, because the single thing the card
wall could never answer is *which five*. 276 ticks, none of them animating, one moving under the pointer.

### ④ Fixes this tab makes in its own files

| # | fix | file:line |
|---|---|---|
| ③ | route every count through `visibleBricks()` — hero, `See all`, `byState`, `byDomain` | `page.tsx:41,43,48,54` |
| ④ | `13 waiting on you · 27 you hold in total` | `page.tsx:140` |
| ⑥ | `alignContent: "start"`, or one column | `page.tsx:189` |
| ⑦ | `` `Built beyond the ${SURFACES.length}` ``, list completed from `ROUTES.md`, `/welcome` not first | `page.tsx:21–27,309` |
| ⑧ | the loop keeps its sequence below 860px | `page.tsx:333` |
| ⑨ | delete the eight dead imports (`priceReference`, `VENTURES`, `SOCIETIES`, `NOW`, `date`, `Panel`, `Seal`, `MemberName`) | `page.tsx:5,10,11,14,15` |
| NEW-1 | all eight states, and the bar prints its own sum | `page.tsx:48` |
| NEW-2 | the hero figures stop borrowing `--color-d-it` and `--color-d-fe` | `page.tsx:95–96` |
| NEW-3 | the mechanism sentence takes the display size; the aspiration line goes or shrinks | `page.tsx:72–81` |
| NEW-7 | `[...open].sort(…)` | `page.tsx:42` |
| contrast | loop numerals take the state's `deep` on `#fff` rather than `#fff` on `solid` (2.15 → ~7:1) | `page.tsx:117` |

---

## REFERENCES

### Refero — every id, what it supplied, and what was rejected

| id | what | how far I went | supplied / rejected |
|---|---|---|---|
| ⛔ **style `a0f473eb-0310-4df5-b5f6-5bc124ad5954`** — **Operate** | ledger-like SaaS page whose hero is a plotted data field | **full style pulled AND the 1440×900 preview image downloaded and read** | **THE PRIMARY REFERENCE and the furthest in the corpus from Pantara's card wall.** Supplied: plot-as-hero, two-population marks (hollow vs filled), the ruled ground, the word-named axis with bracket terminals, the statement as a 230px corner panel, the density wash, `sectionGap 42px`, the **pause control on the axis rule**, and its own Don't — *"Do not introduce heavy drop shadows; prefer subtle inset borders"*. **REJECTED:** every colour (`#85c093` `#117025` `#e0e0e0`), the 12px radius, `muoto`/`denim`/`cinetype`, the 0px ghost buttons, and — the important one — its Imagery note that the visualization is *decorative, "suggesting data and process without literal representation."* Pantara's carries real records |
| style `7a8c99db-5ce7-4fa4-b491-8f1fcac18991` — 19–86 | architectural archive index | reviewed | **Round two's primary. Deliberately NOT re-taken.** Its monument numeral and row rhythm answer "sad" with *less* colour than the page already has, and `DESIGN.md` rejects hairline-rule tables as default structure. Recorded so the co-ordinating pass knows it was weighed and set aside, not forgotten |
| style `b5596342-d1be-41fa-b436-87e70c9cb073` — Odin's Crow | bone-canvas ledger, *"long horizontal rules as the main structural device"* | preview read | Same objection as 19–86 and it is the same idea. Rejected for the same reason |
| style `46156b44-5f16-42f5-8257-c921ba0385c5` — Uniswap Cup | white canvas, one accent, *"live bracket system or arena scoreboard"* | preview read | Strong, and **already taken by Premium in round two** (`ROUND-9.md:330`). Taking it here would be the sameness rule 5 exists to prevent |
| style `c0ca42f7-295b-4748-b19e-0bae998fa04a` — Relate | *"utility-first domain marketplace … white information cards layered on a full-bleed field"* | preview read | The card-over-field layering is close to the Floor's corner panel. Set aside: its 0px corners and condensed display heads fight the radius grammar |
| screen `afb4cb0e-02af-484d-a559-98ab9b22dcf2` — Understory home | a real logged-in dashboard home | preview read | Negative evidence, and useful twice now: a real product's logged-in home is a short triage surface, not a marketing hero. Confirms NEW-6 |
| screen `7957c520-682f-4b22-ba1d-d86b77ed661c` — Zendesk Status | status dashboard | round two opened this in full | `/index`'s composition. Not re-derived; round two's read stands |
| screens searched, nothing taken | *"marketplace home dashboard with live order book and running clocks"*, *"scatter plot bubble chart of every listing price against time"*, *"activity feed what changed since you were last here"* · `platform: "web"` | all searched | **The screen corpus has no logged-in marketplace home that plots its own inventory.** Glassnode, Equals and Lemon Squeezy are all analyst dashboards, not member homes. Stated rather than papered over: the Floor's *composition* is Operate's; its *content model* is Pantara's own data, and nothing in the screen corpus models it |

### Motion+ — every URI named exactly, for the co-ordinating pass to resolve

*⚑ I could not open any of these. `ReadMcpResourceTool` is not available to this agent. Every prop below
is copied from `node_modules/motion-plus/dist/react-entry.d.ts` with its line number, which is the real
shipped contract of `motion-plus@2.12.0`.*

| URI | grade | API surface I verified | where it lands |
|---|---|---|---|
| `motion://docs/react/react-use-time` | — | `useTime` from `motion/react` | **one clock for the whole Floor.** `SYSTEM-9 §④` rule 4 — a MotionScore audit already found 743 spring-animated lines on one route in this product |
| `motion://examples/react/use-time` | **A** | as above | the constant-speed driver pattern |
| `motion://examples/react/line-graph` | **B** | `Cursor` — `react-entry.d.ts:8–22`: `follow`, `center`, `offset`, `spring`, `magnetic`, `matchTextSize` | the Floor's readout, and it retires `draw.tsx`'s hand-rolled absolutely-positioned tooltip |
| `motion://docs/react/react-animate-number` | — | `AnimateNumber` — `react-entry.d.ts:70–108`: `locales`, `format`, `prefix`, `suffix`, `transition`, **`trend`** (`1` up, `-1` down, fn) | the corner panel's figure, `trend={-1}` |
| `motion://examples/react/exit-animation` | **S** | mount/unmount | a disc leaving toward the rail's Market tile |
| `motion://docs/react/react-scramble-text` · `motion://examples/react/scramble-text-stagger-center` | **S** | `ScrambleText` — `react-entry.d.ts:379–441`: `active`, `delay`, `duration`, `interval`, `as` | the days-waiting figure on a delivered disc, resolving on hover. Already in the product at `Tiers.tsx:4`, so no new dependency |
| `motion://docs/react/react-ticker` | — | `Ticker` — `react-entry.d.ts:126–222`: `items`, `axis`, `velocity`, `hoverFactor`, `gap`, `loop`, `safeMargin` | the honest strip scrolls the 4 stated-absent objectives **by name** at `velocity` 18, `hoverFactor` 0 so it stops under the pointer. **Never a hand-rolled marquee** |
| `motion://examples/react/carousel-loop` | **A** | `useCarousel` → `isPrevActive` / `isNextActive` / `gotoPage` — `react-entry.d.ts:443–481` | retires `Shelf`'s hand-rolled `scrollBy`/`atStart`/`atEnd`. Shared → S10 |
| `motion://examples/react/ticker-use-ticker-item` | **A** | `useTickerItem` | named only; not needed unless the strip's items animate per-offset |

**Every duration and easing resolves by name from `motion.theme.ts`. No raw number anywhere above.**
`snap` for a legend chip · `ui` for the corner panel · `gentle` for the Floor's arrival · `lively` for the
panel's figure when a counterparty ticks · `ambient` for the last tenth.

---

## SIGNATURE

### THE FLOOR

**One plotted field, full content width, occupying the top of `/` where the marketing headline is today.
Money up, time across, twelve hues for twelve fields, and one rule that decides everything you read:
what is YOURS is filled in, and what is everybody else's is an outline.**

**Why it is recognisable from across a room:** it is the only object in Pantara with two continuous axes.
`/market` is a wall of cards. `/consensus` is a grid cartogram of tiles. `/network` is a node-link graph
with no scale on either axis. `/money` is a map of four positions. `/race` is a ladder of rungs. **Nothing
in this product plots anything against anything**, and the one surface whose job is to see across all
twenty places has, today, no view of any of them.

**The claim it draws, and it is a claim no competitor can make:** *every piece of work on this platform
has a price, a clock and a named field, so the whole market fits on two axes — and the ones that are
yours are solid.* That is the product's own first sentence, drawn instead of typed.

**Correct at rest:** every disc at its true position, radius and hue in the served HTML. Nothing is hidden
until hover; hover only *names*.

**Empty state**, obeying `SYSTEM-9 §⑤5` — *an empty state says what fills it and who fills it*:
**"No live work you can see. The floor fills when somebody posts a job in a field you work in, or opens
one inside a society you have joined."**

---

## TWO INVENTIONS OF MY OWN

*Proposed for `INVENTED.md`. Each names the condition it is bound to and how to reverse it.*

### ① VISUAL / MOTION — **THE LAST TENTH, and its period is the urgency**

**What:** a disc on the Floor whose remaining time is inside the final tenth of its own window breathes —
and the **period of the breath is its remaining fraction**. A job with four hours left breathes about six
times faster than one with two days left. One `useTime` driver, one `--period` custom property per disc,
CSS doing the rest.

**Bound to:** `until(b.deadline).days / max(1, round((b.deadline − (b.claimedAt ?? b.postedAt)) / DAY)) < 0.1`.
**Measured today: 5 elements.** The count is a property of the market, not of the page's size, and it can
never scale with data volume the way `SYSTEM-9 §④` rule 3 forbids.

**Why it is not decoration:** the product already has `drain-breathe` and it already runs (round two's
shared fix, verified above) — but everywhere it runs, it runs at one fixed 1.9s. **A constant-rate pulse
on twelve different deadlines says only "some of these are hot".** Making the rate the datum means the
Floor has a heartbeat you can read: faster is later. Reverse the mapping and the object lies. Nothing
else in Pantara encodes a quantity as a *rate*, and this is the one surface where several clocks are
visible at once, which is the only place a rate can be compared.

**Reverse it:** delete the `--period` binding and let `.drain-hot` take the theme's flat 1.9s. The Floor
is unchanged, the hot jobs still breathe, the reading is coarser.

### ② FUNCTIONAL — **DRAW A BOX**, and follow the chain all the way through

**The hole:** a member's real question is never "show me open jobs". It is *"anything in protocol work
between £20k and £80k that has to be done inside a fortnight."* That is a **rectangle** — two money bounds
and two date bounds — and **there is no way to express it anywhere in this product.** The Market's filters
are chips: a state, a field, a lens. None of them is a range, and no combination of them is a box.

**The act:** drag a rectangle on the Floor. Everything inside it is selected, live, while you drag.

**The chain, followed through as Lens 4 demands:**

1. On release the box names itself from its own bounds — **"£21k–£78k · due inside 14 days · 9 jobs"** —
   in the product's own voice, with the count as its denominator.
2. **"Open these in the Market"** hands the bounds to `/market` as a lens. The Market already renders a
   removable chip per active filter (`Held ×`, verified above), so a range lands as two chips and nothing
   new is needed there.
3. **"Keep this"** writes it into `SavedViews.tsx` — the Consensus already keeps saved views with live
   thresholds (`manifest.ts:22`). A box is a threshold pair, which is exactly what that file stores.
4. A kept box is a **standing interest**, so when a job is posted inside it, the Inbox says so — *"A job
   landed in Protocol, £34k, due in 9 days — inside the box you kept on 17 Sep"* — rendered by the
   request card the Inbox already has.
5. And the Workshop closes the loop the other way: a kept box with **nothing in it** is a demand signal.
   *"Nobody has posted work in this shape for three weeks"* → **"Post one"** → `/make`, seeded with the
   box's own bounds as the price and the deadline.

**No permissive default:** a box notifies nothing until the member presses *Keep this*. Consent is off
until said (`BRIEF-9 §③`), and the Inbox line names the box and the date it was kept, so it can always be
traced to the act that created it.

**Reverse it:** remove the drag handler. The Floor is still a complete readable plot, every disc still
opens its job, and the Market's chips are untouched.

---

## PROPOSED — shared

*Requests for the co-ordinating pass. Nothing here is touched by this tab. **S3, S4, S6, S7, S9 and S10
were raised by home in round two and are still unapplied** — re-filed with today's measurement, not
copied.*

| # | file | change | evidence, measured today |
|---|---|---|---|
| **S1** | `src/lib/palette.ts:52–79` | **Add a `home` key to `SURFACE_HUE`.** Round two proposed `{ solid: "#160c27", room: "#ece8f2", deep: "#2a1c3d", name: "Ink Violet" }` and I am endorsing that exact value so the pass gets one proposal. **New reason it is stronger:** the hero room already paints `rgb(22,12,39)` = `#160c27` = `--color-brand-deep`, so the key documents a colour the page already has rather than introducing one. ⚑ `welcome` still has no key either | `SURFACE_HUE` has 20 keys; `page.tsx:202–206` borrows `SURFACE_HUE.record`; measured hero `background-color: rgb(22, 12, 39)` |
| **S2** | `src/lib/palette.ts:28–29` | **`STATE_HUE.verified.solid` and `STATE_HUE.settled.solid` are the identical string `#12b76a`.** Any chart drawing both has two invisible boundaries. Confirm green must keep meaning "both ticked" (`SYSTEM-9 §②`), so **`settled` should take a distinct value in the same family** — settled is *paid*, which is a different fact from *agreed* | `/`'s StackBar: `Both ticked 323` + `Settled 925` = **90.6% of the bar in one colour**, separated by a 1.5px gap. Loop cards 4 and 5 likewise |
| **S3** | `src/components/draw.tsx` — `Area` | **No resting scale.** The SVG contains **0 `<text>` nodes**; the only labels are two dates outside it. Values run £6.1k–£68.1k and neither bound is stated anywhere on the page | counted in the DOM; 24 tooltip positions read |
| **S4** | `src/components/draw.tsx` — `Area` | **The refusal is hover-only.** The path breaks correctly (`… L260.9 105.1 M287.0 18.9 …`) and the tooltip says "nothing settled · 08-29" — but at rest a reader sees an unexplained gap. The break needs a resting mark and a caption | read from the path `d` and from the live tooltip |
| **S5** | `src/components/draw.tsx` — `StackBar` | **A bar that itemises prints its own sum**, which is the rule Money invented in round two (`ROUND-9.md:213`) and which was applied to `/money` and nowhere else. `StackBar` has a `total` prop and `/` does not pass it | `Open 75 · Held 36 · Delivered 18 · Both ticked 323 · Settled 925`, sum 1,377, never printed |
| **S6** | `src/app/globals.css:255–256` | **30 `.hoverable` elements on `/`, one behaviour, `translateY(-3px)`**, verified by reading computed style before and after on three different object kinds. It is the product's only hover and it says nothing about what the object is. Proposed: hover says what the object DOES — a card lifts, a row fills, a disc names itself | three hover deltas measured; `transform` was the only property that changed in all three |
| **S7** | `src/components/Nav.tsx:91,112` | The rail's **active** tile is `#fff` 10.5/600 on `#ff4d2e` = **3.31:1**. Round one recorded the rail as cleared under rule 17; the active tile was not in what it cleared | measured with the brand fill resolved from the absolutely-positioned sibling |
| **S8** | `src/components/prim.tsx` — `Btn tone="brand"` | `#fff` 16/600 on `#ff4d2e` = **3.31:1**, needs 4.5. This is the product's primary action on every surface, not only this one. It needs a darker brand fill or `--color-brand-deep` ink | `getComputedStyle` on "Browse the market": `bg rgb(255,77,46)`, `color rgb(255,255,255)`, `16px/600` |
| **S9** | `ROUTES.md` · `src/lib/progression.ts` | **`/index` is a new route** (the build report, moved off `/` — §⓪). Needs a `ROUTES.md` row under `home`. Related and still open from round one: `progression.ts` does not know `/make` exists | `ROUND-9.md:369` still `·` |
| **S10** | `src/components/Room.tsx` — `Shelf` | Replace the hand-rolled `scrollBy`/`atStart`/`atEnd` (`Room.tsx:88–123`) with Motion+ `useCarousel`, which exposes exactly `isPrevActive`/`isNextActive`/`gotoPage` (`react-entry.d.ts:443–481`, `motion://examples/react/carousel-loop`, MotionScore **A**). **And the shelf arrows are 32×32 at 390** — four of the eight sub-44px targets on the page | 20 tabs use `Shelf`; hit boxes measured at 390 |
| **S11** | `scripts/walk.mjs` rule 17 | Before rule 17 widens past the chrome, **it must resolve the painted fill including absolutely-positioned siblings.** My own ancestor-walk produced two 1.00:1 readings on the rail that are really 3.31:1, until an overlay probe found the brand fill on a sibling. `ROUND-9.md:133` already flags this; here is a second independent confirmation with the exact mechanism | two false positives reproduced and explained |
| **S12** | `scripts/jargon.mjs` | Not a fix — a note for the record. Rule 15's own header says it cannot ask the real question, and `/`'s 90px headline is the proof: *"Achieve anything you want."* passes every regex in the file. **The largest string in the product is the one the machine check cannot reach**, so a human still has to read the display type on every surface | the blacklist read in full; no pattern matches |

---

## ⚑ ONE PROCESS REQUEST

**`ROUND-9.md:149` should not stay blank through round four.** Home is the founder's window
(`CLAUDE.md §⑤6` — *"keep the dev server up on 3300 and the index honest"*), it renders on every session,
and it is the one tab whose round-two notes produced two shared fixes for other tabs and no fix for
itself. Its row is the one to fill first.
