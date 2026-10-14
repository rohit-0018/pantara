# seo — round 2

**Tab:** SEO & GEO · `/seo` (House only) · `/seo?preview=1` · owns exactly one file,
`src/app/seo/page.tsx` (235 lines).
**Read on the rendered page at 1440×900 and 390×844 against the dev server on :3300, 2026-09-16.**
Seed `NOW` 2026-09-12, `ME` is `ines`, business is `Ostium Hydration`, 8 markets, 4 gaps, 12 draft jobs.

⚑ **ONE THING THE WRITER SHOULD KNOW BEFORE READING ANY OF THIS: `isHouse()` RETURNS FALSE FOR `ines`.**
`seed.ts:143` sets `ME = "ines"`; `ines` is a person built in the `PEOPLE` loop at `seed.ts:107`, whose
tier is `chance(rr, 0.3) ? "operator" : "standard"`. The only `tier: "house"` member in the seed is
`pantara` itself (`seed.ts:87`). **So the surface the founder sees at `/seo` is the gate, and the tab
itself is reachable only by typing `?preview=1`, which nothing on the gate mentions.** Everything below
that concerns the tab body was read at `/seo?preview=1`.

⚑ **RE-MEASURED AT `f615bdd` — two shared commits landed while this file was being written, and both
touch it.** Everything below is the state at that commit; where a figure moved, the earlier one is kept
beside it so the change is legible.

- **`f615bdd` "the ink ramp had four inks and only two were readable"** darkened `--color-ink-3`
  `#8b8291 → #6f6676` and retired `--color-ink-4` as a text ink, moving 86 uses. **It applied
  PROPOSED — shared 1 below, which is therefore already done, and it took this tab from 34 elements
  under 3:1 to 18.** The 18 that remain are the per-tab `solid`-on-ground decisions its own commit
  message queues to each tab's round — they are P4 and P5 here.
- **The shared Doorway shrink to `clamp(360px, 62svh, 560px)`** was applied to `Doorway.tsx:88`, the
  **`ask`** archetype only. `StateDoor` (`:190`) and **`DoctrineDoor` (`:277`)** still carry
  `calc(100dvh - var(--topbar) - 220px)`. **`/seo` uses `doctrine`**, so its door is still 663px in a
  900px viewport and its first market row is still at **y 981**, unchanged. ⛔ **Three of the twenty-two
  agents reported this fault and the fix reached one of three archetypes** — this belongs in the next
  shared pass, not in this tab.
- `--room-ink-2` was **not** given a root fallback; `.label` got a scoped one (`globals.css:185`).
  **BROKEN 5 below still reproduces exactly**, re-checked at `f615bdd`:
  `getPropertyValue('--room-ink-2')` → `""`, computed colour `rgb(74,118,15)`, identical to its parent.

---

## MEASURED

### The two routes, at rest, before any scroll

| | `/seo` (the gate) | `/seo?preview=1` (the tab) |
|---|---|---|
| page height 1440 | **900px** — exactly one viewport | 3524px |
| page height 390 | 844px | 5895px |
| the gate room ends at | **y 470** — 430px of empty paper below it, 48% of the viewport | — |
| text nodes scanned | 30 | 190 |
| ⛔ `<button>` elements in `<main>` | 0 | **0** |
| ⛔ `<input>` / `<select>` / `<textarea>` | 0 | **0** |
| ⛔ `[aria-expanded]` / `[role=tab]` / `<details>` | 0 | **0** |
| anchors in `<main>` | 2 | **11, to 5 unique hrefs** |
| unique hrefs | `/premium` `/analyst` | `/premium` ×1 · `/flows` ×2 · `/analyst` ×1 · **`/make` ×4** · **`/market` ×3** |
| horizontal overflow | none | none |
| console errors / warnings | none | none |

> ⛔ **THE WHOLE TAB IS ELEVEN LINKS AND NOTHING ELSE.** No control, no filter, no sort, no
> disclosure, no scan, no dismiss, no reprice. Twelve draft jobs and eight markets, and the only thing
> a member can do on any of them is leave the page. `Btn`'s dev-time throw (`prim.tsx:185`) cannot catch
> this, because the fault is not a dead control — it is **no control at all**.

### Vertical budget, 1440 — you cannot see a figure without scrolling

Unchanged at `f615bdd` — the shared Doorway shrink landed on `ask` only and `/seo` is `doctrine`.

| | y |
|---|---|
| Doorway room (DoctrineDoor) | `0 → 663` in a 900px viewport |
| §"Every market, read this month" heading | 843 |
| ⛔ **first market row** | **981** |
| §"What the Analyst found" heading | 1527 |
| first gap card | 1624 |
| the two closing Panels | 3079 |

At 390 the first market row is at **y 1116** and the first gap at **y 1851**.

### The market table — bar geometry, 1440

Bar cell 820px wide, starts x 352. Median tick at x 664 = 38.0% exactly. Verified across all eight rows.

| market | visibility | bar width | bar ends | `%` label spans | covers the median tick? |
|---|---|---|---|---|---|
| India | 4% | 33 | 385 | 392–413 | no |
| Brazil | 11% | 90 | 442 | 449–477 | no |
| **United States** | 36% | 295 | 647 | **654–682** | ⛔ **YES** (tick 664–666) |
| **South Africa** | 37% | 303 | 655 | **662–690** | ⛔ **YES** |
| Japan | 50% | 410 | 762 | 769–797 | no |
| Germany | 63% | 518 | 870 | 877–905 | no |
| United Kingdom | 65% | 532 | 884 | 891–919 | no |
| UAE | 65% | 536 | 888 | 895–923 | no |

The longest bar reaches x 888 of a cell that runs to x 1172 — **284px, 35% of the bar column, is dead
track on every row.**

### ⛔ The market table at 390 — the bar column is zero pixels wide

Measured on `.seo-row` child 2, all eight rows:

| cell | x | width |
|---|---|---|
| market name | 18 | 102 |
| ⛔ **the bar** | 136 | **0** |
| searches | 152 | 108 |
| month on month | 276 | 96 |

`fill.width = 0`, `track.width = 0`, `tick.width = 2`. The `%` label (x 143 → 164) is `overflowsCell:
true` and sits **inside the Searches column's box**. The header cell "Visibility against the 38% median"
wraps to five lines and overflows across "Searches", which is not visible at all.

**What a phone actually shows is a 2px black dash with a coloured percentage beside it, eight times.**
The median mark is present; the thing it is a mark *against* is not.

### ⛔ CONTRAST — every element under 3:1, both widths

Measured with a real compositor walk (opacity flattened against the resolved painted ground), identical
at 1440 and 390 except where noted. **18 elements under 3:1 on `/seo?preview=1` at `f615bdd`** — it was
34 before that commit, and the sixteen it removed were all `--color-ink-4` text.

**⛔ Every one of the 18 that remain is the same fault: a `solid` used where a `deep` belongs.**
`SYSTEM-9.md` §② already states the rule for text ON a `room`; none of these is on a room, which is why
none of them was caught. See P4, P5 and PROPOSED — shared 3.

| ratio | size / weight | colour on ground | text | source |
|---|---|---|---|---|
| **2.05** | 11.5 / 750 | `#f0a020` on `#fbf9f7` | `36%` `37%` | `page.tsx:104` (`tint` = `--color-delivered`) |
| **2.11** | 12.5 / 650 | `#ffffff` on `#7bc618` | `Open the project` ×3 (GR lime) | `page.tsx:198` |
| **2.22** | 12.5 / 650 | `#ffffff` on `#ff9159` | `Open the project` (DS peach) | `page.tsx:198` |
| **2.27** | 11.5 / 650 | `#12b76a` on `#f2eeea` | `Posted · it is in the Market` ×5 | `page.tsx:194` |
| **2.36** | 12.5 / 650 | `#ffffff` on `#31b4ee` | `Post it at £6.8k` (IT sky) | `page.tsx:198` |
| **2.50** | 13 / 700 | `#12b76a` on `#fbf9f7` | `▲ 7%` ×2, `▲ 3%`, `▲ 4%` | `page.tsx:109` |
| **2.89** | 10.5 / 700 | `#ffffff` on jade + 22% white | `FOUND ON ITS OWN` ×2 (on the jade header) | `page.tsx:137` |

And the band from 3:1 to its own AA threshold, which is still failing — **22 elements**:

| ratio | needs | text | source |
|---|---|---|---|
| 3.05 | 4.5 | `read from the record, live` — white at 78% on jade | `Doorway.tsx` DoctrineDoor strip |
| 3.13 | 4.5 | `£320 a month` on the gate's jade strip | `HouseGate.tsx:20` |
| 3.31 | 4.5 | `See what House opens` · `Ask it about a market` — white on `--color-brand` | `prim.tsx:173` |
| 3.34 / 3.62 | 4.5 | `1w` `6d` — white at 85% on jade / crimson | `page.tsx:140` |
| 3.43 | 4.5 | `FOUND ON ITS OWN` / `FOUND IN A CONVERSATION` on the crimson header | `page.tsx:137` |
| 3.82 | 4.5 | `50%` `63%` `65%` `65%` — jade `solid` as text | `page.tsx:104` |
| **4.02** | 4.5 | ⛔ **every gap headline**, white 15.5/700 on jade `#0e8f7a` ×2, plus the door's eyebrow | `page.tsx:132` |
| 4.31 | 4.5 | `4%` `11%` — `--color-disputed` as text — and `▼ 6%` `▼ 2%` `▼ 6%` `▼ 1%` ×4 | `page.tsx:104`, `:109` |

⚑ **The 4.31 rows are new to this list, not new to the page.** `f615bdd` cleared the noise above them
and they are what was underneath: `--color-disputed` `#e02b54` is a legal *fill* and a marginal *ink*.
`--color-disputed-deep` `#8c1a34` measures **8.65:1**.

**The gate route is clean under 3:1 (0 findings) and has four elements between 3.13 and 4.02.**

### What the ink ramp change did and did not reach, on this tab

| string | was | is now | source |
|---|---|---|---|
| `Asia` `Europe` `North America` … ×8 | `#b8b1bd` **1.99** | `#6f6676` **5.21** | `page.tsx:89` |
| `after DR-0001` ×4 | `#b8b1bd` on sunk **1.81** | `#6f6676` on sunk **4.74** | `page.tsx:189` |
| `searches a month you miss` ×4 | `#b8b1bd` on white **2.09** | `#6f6676` on white **5.47** | `page.tsx:150` |
| the four column headers | `#8b8291` **3.51** | `#6f6676` **5.21** | `page.tsx:75` |
| `It wrote one project — …` ×4 | `#8b8291` **3.68** | `#6f6676` **5.21** | `page.tsx:162` |
| every posted card's `why` | `#8b8291` on sunk **3.19** | `#6f6676` on sunk **4.74** | `page.tsx:187` |
| ⛔ every **unposted** card's `why` | `var(--room-ink-2)`, invalid | **unchanged — still invalid** | `page.tsx:187`, BROKEN 5 |

### What the deep tokens would give, measured

All twelve of these still stand at `f615bdd` — the ink-ramp commit changed the neutral ramp and left
every `solid`-as-ink alone, which is exactly what its own message says it deferred to each tab.

| today | ratio | with the `deep` token | ratio |
|---|---|---|---|
| `--color-verified` `#12b76a` on paper | 2.50 | `--color-verified-deep` `#0a6e40` | **6.03** |
| `--color-verified` on sunk | 2.27 | `--color-verified-deep` on sunk | **5.48** |
| `--color-delivered` `#f0a020` on paper | 2.05 | `--color-delivered-deep` `#8f5f13` | **5.24** |
| `--color-disputed` `#e02b54` on paper | 4.31 | `--color-disputed-deep` `#8c1a34` | **8.65** |
| jade `solid` `#0e8f7a` on paper | 3.82 | jade `deep` `#075347` | **8.55** |
| white on jade `solid` | 4.02 | white on jade `deep` | **8.98** |
| white on GR `#7bc618` | 2.11 | white on GR deep `#4a760f` | **5.40** |
| white on DS `#ff9159` | 2.22 | white on DS deep `#a3522b` | **5.53** |
| white on IT `#31b4ee` | 2.36 | white on IT deep `#1c6b8f` | **5.92** |
| ~~`--color-ink-4` on paper~~ | ~~1.99~~ | **done in `f615bdd`** — now `--color-ink-3` `#6f6676` | **5.21** |
| ~~`--color-ink-4` on sunk~~ | ~~1.81~~ | **done in `f615bdd`** | **4.74** |
| `--color-ink-3` `#6f6676` on sunk, at 11px | 4.74 | `--color-ink-2` where the line must be read (the `after` chain) | **6.38** |

### Motion at first paint (`waitUntil: domcontentloaded`, before any timer)

| element | computed at first paint |
|---|---|
| `.seo-row .grow-x` ×8 | `matrix(0.14,0,0,1,0,0)` then **`matrix(0,0,0,1,0,0)` ×7** — width `0` |
| `.seo-gap` #1 | `opacity 0.49`, `translateY 7.7px` |
| `.seo-gap` #2, #3, #4 | **`opacity 0`**, `translateY 10px` |

`.seo-row, .seo-gap { animation: rise 420ms … backwards }` at `globals.css:636` with
`--delay` up to `280ms` (rows) and `240ms` (gaps); `.grow-x` at `globals.css:741` is `700ms … backwards`.
**Worst case the fourth gap is fully invisible for 240ms and the last bar is zero-width for 980ms**,
while the `%` label, the median tick and the Searches figure are all already at their final values.

### Interaction states

| | measured |
|---|---|
| `.seo-row` cursor | `auto` · `closest('a')` = null — **the row is not a link** |
| `.seo-row` hover | `background-color 170ms` → `rgb(242,238,234)` |
| ⛔ the bar track on hover | `rgb(242,238,234)` — **identical to the hovered row ground; the track disappears** |
| ⛔ the `%` label on hover | keeps `rgb(251,249,247)` — a paper rectangle floating on a sunk row |
| the median tick's affordance | a native `title=` attribute, ×8. Invisible on touch, unstyleable, ~1s delay |
| keyboard | 11 tabs of shell chrome before the first content link. Market rows and gap cards are not focusable |

### Radii rendered at rest

`20px`×7 · `9999px`×26 · `40px`×1 · `14px`×15 · `10px`×19 — the five tokens — **plus `4px`×8 and
`1.5px`×4.**
`4px` is the `%` label's chip (`page.tsx:105`, `borderRadius: 4`), not a token. `1.5px` ×4 is
`MarkRule`'s 3px dots resolving `50%`, which is a circle and is fine.
**Round one's `99px` finding does not reproduce on this tab.**

⛔ **22 of the 26 pills are not interactive.** 4 are `Btn`/`Link`. The other 22: 16 bar tracks and fills
(`page.tsx:92`, `:95`), 4 `found on its own` / `found in a conversation` chips (`:138`), 2 `one block`
chips (`:169`). `SYSTEM-9.md` §② says *"Nothing that is not interactive is ever a pill."*

### Content duplication

12 draft cards across 4 gaps. **4 distinct card designs and 2 distinct price sets:**

| gap | drafts | prices |
|---|---|---|
| India (1,980,000 searches) | 4 | £18.0k · £46.0k · £12.5k · £9.4k |
| Brazil (640,000 searches) | 4 | **£18.0k · £46.0k · £12.5k · £9.4k** |
| United States (1,240,000) | 2 | £11.2k · £6.8k |
| South Africa (88,000) | 2 | **£11.2k · £6.8k** |

Titles differ only by the substituted market name. **A market-entry plan for India — a 1.98m-search
market — is priced at the same £18,000 as one for Brazil at 640k, and the same coverage job costs
£11,200 in the United States at 1.24m searches and in South Africa at 88k.** `house.ts:100-110` writes
`gbp` as a literal per spec and never multiplies it by anything.

### The figures that are consistent (checked, they hold)

`4%` India visibility · `872k` = 673k+173k+25k+880 = 871,880 lost, exact · `4` gaps · `7` unposted of
12 drafts · `12 credits` = `PRICE.seoScan` · `189 left` = `creditsOf().left` · every `measure` string
matches its market. **The arithmetic on this tab is honest. It is the presentation that is not.**

---

## BROKEN

Ordered by how much of the tab each takes out. Every one reproduced on the rendered page.

### 1. ⛔ At 390 the visualisation does not exist — `page.tsx:73` and `:87`

```
gridTemplateColumns: "minmax(0,220px) minmax(0,1fr) 108px 96px", gap: 16
```
At 390 the row's content box is 354px. `108 + 96 + (3 × 16) = 252`, leaving 102px for two flexible
tracks; `minmax(0,220px)` takes all of it and `minmax(0,1fr)` resolves to **0**.

**Reproduce:** `/seo?preview=1` at 390 →
`document.querySelector('.seo-row').children[1].getBoundingClientRect().width` → `0`. All eight.

Consequences, all measured: eight bars of zero width · eight tracks of zero width · the median tick
stacked on the fill at the same x · the `%` label overflowing into the Searches column · the header
label wrapping to five lines and covering the "Searches" header. **The section is titled "Visibility
against the 38% median" and on a phone there is no visibility, no median and no comparison.**

### 2. ⛔ The `%` label occludes the median tick at 36% and 37% — `page.tsx:97-106`

The comment at `:100-101` claims this was solved:
> *"the label sits over the median tick at 34-37%, so it carries the page's own ground rather than
> colliding"*

**It does not solve it — it hides the tick.** Measured: label 654→682 fully contains tick 664→666 for
the United States; 662→690 contains 664→666 for South Africa. Two of the eight rows lose the only mark
the whole section is built around, and the two that lose it are exactly the two nearest the median —
the two where the comparison matters most.

Worse, the label's ground is `--color-paper` `#fbf9f7` while the track it sits on is `--color-sunk`
`#f2eeea` and the hovered row is also `#f2eeea`. **On hover it is a visible paper-coloured rectangle on
a sunk row.**

### 3. ⛔ The gate promises a read and offers no way to read — `HouseGate.tsx:26-29`

> *"It is not on your plan, so the figures are not shown — **but nothing about what it does is a secret,
> and you can read all of it before you decide.**"*

The two controls on that screen go to `/premium` and `/analyst`. **`?preview=1` exists, `at-rest.mjs`
and `walk.mjs` both walk `/seo?preview=1`, and nothing in the product links to it.** The only
`preview=1` anchor anywhere in `src/` is `life/page.tsx:56` — *"Look at it first"*. The sentence is a
claim the screen contradicts three lines below itself.

And the gate is 470px of content in a 900px viewport: **430px, 48% of the first screen, is empty paper.**

### 4. ⛔ Three bricks are in the Market waiting on a brick that is still a draft

Rendered, India gap, `/seo?preview=1` at 1440, y≈1780:

| card | after | state |
|---|---|---|
| DR-0001 `Launch sports drinks into India — market entry plan` | — | draft, `Open the project` |
| DR-0002 `Athlete partnerships in India, four signed` | `after DR-0001` | **`Posted · it is in the Market`** |
| DR-0003 `Search and answer-engine coverage for India` | `after DR-0001` | **`Posted · it is in the Market`** |
| DR-0004 `Localised pack and label for India` | `after DR-0001, DR-0002` | **`Posted · it is in the Market`** |

Cause: `house.ts:113` rolls `posted: chance(r, 0.25)` independently per brick, with no reference to
`after`. The header eighteen pixels above says *"It wrote one project — Enter India, 4 bricks in
order"* and the four cards under it say the order was ignored. **§AG8's whole argument is that a block
exists so the order is not lost, and the seed loses it.**

### 5. ⛔ `var(--room-ink-2)` is undefined inside every draft card — `page.tsx:187`

```
color: d.posted ? "var(--color-ink-3)" : "var(--room-ink-2)"
```
`--room-ink-2` is set by `Room.tsx:74` and `Panel` (`prim.tsx:204`). **The draft card is a bare `<div>`
with `background: dh.room` and is inside neither.** Measured at runtime on the India entry-plan card:

```
getPropertyValue('--room-ink-2')  →  ""
getComputedStyle(el).color        →  "rgb(74, 118, 15)"   // = #4a760f, GR deep
parentElement color               →  "rgb(74, 118, 15)"   // identical
```

The declaration is invalid at computed-value time, `color` falls back to `inherit`, and the `why` line
renders in **exactly the same ink as the card title above it** at 11.5px. The secondary/primary
distinction the line was written for does not exist. It looks deliberate and it is a silent failure.

⛔ **And there is a second instance one line down, at `page.tsx:189`:**
```
color: d.posted ? "var(--color-ink-3)" : "var(--room-ink-3)"
```
Same fault, on the `after DR-0001` dependency line — the one thing a block exists to communicate. On a
**posted** card it resolves and measures 4.74:1; on an **unposted** card it is invalid and the chain
prints at the card's full `deep`, indistinguishable from the title.

⚑ **This is why the fault is dangerous rather than merely wrong: the two branches of one ternary fail
in opposite directions**, so the same string is too quiet on half the cards and too loud on the other
half, and neither reads as a bug. `f615bdd`'s ink sweep moved the resolvable branch and could not see
the other one, because a regex cannot evaluate a custom property.

### 6. ⛔ `--color-disputed` and `--color-delivered` are spent on things that are not states

`palette.ts` / `STATE_MEANS` define these as brick states: disputed = *"The two sides disagree. Money is
frozen"*, delivered = *"Done, waiting on the other party's tick"*. `SYSTEM-9.md` §② forbids exactly
this for confirm green and the argument is identical for the other five.

On this tab: `page.tsx:80` paints a bar crimson below 12% visibility and amber below 38%; `page.tsx:132`
paints a gap header crimson for `wide` and amber for `open`. **A market you are absent from is not a
frozen dispute and a market slightly below the median is not awaiting somebody's tick.**

And the third branch is worse: `hue.solid` — jade, the tab's own identity colour — means **both**
*"this market is fine"* (Japan 50%, Germany 63%, UK 65%, UAE 65%) **and** *"the Analyst found a gap
here and wrote work for it"* (the United States and South Africa headers). One colour, two opposite
meanings, 400 pixels apart.

### 7. ⛔ Seven CTAs, one destination each, none carrying an identity — `page.tsx:197`

```
<Link href={g.shape === "block" ? "/make" : "/market"} …>
```
Four anchors to bare `/make`, three to bare `/market`. Every "Open the project" button in the build
goes to the same Workshop index; every "Post it at £X" goes to the same Market index. `/block/[id]`
exists (`src/app/block/[id]/`), `g.blockName` exists, `d.code` exists, and **none of the three reaches
the href.** A member who clicks "Post it at £11.2k" lands on 1,468 unrelated jobs.

### 8. ⛔ At first paint the tab is blank where its figures are

See MEASURED. Seven of eight bars at `scaleX(0)`, three of four gap cards at `opacity: 0`, for up to
980ms and 660ms respectively, while the labels that describe them are already final.

`SYSTEM-9.md` §④ rule 1: *"AT REST IT IS FINISHED. No element renders a start value… a bar's resting
width is its real width."* `globals.css:730` claims of these very keyframes: *"Every one rests at its
FINISHED value, so the served bar is already its real width."* **The served HTML does carry the real
width; the painted first frame does not, because `animation-fill-mode: backwards` overrides it.**

The specific defect, independent of the rule: **the `%` label does not travel with its bar.** For 700ms
the page shows `65%` floating over an empty track. Motion that contradicts its own datum.

### 9. The market rows offer an affordance they do not have — `globals.css:637-638`

`.seo-row:hover { background: var(--color-sunk) }` on a `<div>` with `cursor: auto`, no `href`, no
handler, no focus. Eight rows that light up under the pointer and do nothing. This is the same class of
fault as commit `c3442fb` *"Rule 13 · a control that does nothing cannot be shipped"* — `walk` rule 13
reads React props on `<button>`, so a hover-styled `<div>` walks straight past it.

### 10. The tab describes an action it does not offer — `page.tsx:217`

> *"A full read of every market is **12 credits**… You have **189** left."*

There is no control on this page that spends them. The only thing that can run a read is the `read-seo`
step inside a flow (`house.ts:150`), and the panel's one button goes to `/flows`. The page is a price
list for a button that does not exist.

### 11. Two non-token radii, and 22 non-interactive pills

`4px` on the `%` label chip (`page.tsx:105`). Pills listed in MEASURED. The `one block` chip
(`page.tsx:169`) additionally paints `--color-brand-deep` ink violet on a jade tab — the only brand-dark
object on the surface, on a chip that cannot be clicked.

### 12. Dead space and uneven weight

- The left Panel "What a scan costs": card 365px, content 131px → **234px, 64% of the panel, is empty**,
  because `auto-fit` matches it to the 317px Refusal panel beside it.
- The gate at 1440: 430px of empty paper.
- Every bar row: 284px of unused track.
- 12 draft cards in `repeat(auto-fill, minmax(268px, 1fr))` — India and Brazil get four columns, the
  United States and South Africa get two cards in a four-column grid and leave half the row empty.

### 13. The tab is named for two channels and measures one

"SEO & GEO". `Market` (`house.ts:29-37`) carries one `visibility` number. Answer engines appear only
inside a draft job's prose (*"No answer-engine citation found in the last ninety days"*) and in the
title of one brick. **There is no figure anywhere on the tab for the G in its name**, so the headline
"Search and answer engines, read against what Ostium Hydration sells" is half-sourced.

### 14. The two sections do not know about each other

The market list is sorted worst-first; the gap list is sorted by `lost` desc. Four of the eight markets
produced a gap and **nothing in the table says which four.** A member reads eight rows, scrolls, and
reads four headlines that repeat the same numbers in prose (`Read from 4% of 1,980,000 monthly searches,
against a median of 38%` is the row above, written out).

### 15. `page.tsx:94` — arithmetic that cancels

```
width: `${m.visibility * 100 / 0.9 * 0.9}%`
```
`/0.9*0.9` is identity. It is a removed design decision left in the file, and it reads as if the bar is
scaled to a 90% ceiling when it is not.

### 16. The region label carries nothing — `page.tsx:89`

`Asia` `Europe` `North America`… at 10.5px. Round one measured it at **1.99:1**; `f615bdd` moved it to
`--color-ink-3` and it is **5.21:1** now, so the contrast half is closed.

**The other half is not, and it is the real one:** nothing on this tab groups by region, sorts by it,
filters by it or aggregates it. It is a second line under every market name carrying no information at
all, at the exact position where the percentage's denominator would go. A darker grey makes an empty
line easier to read. See P3 — the line becomes `of 2.0m searches`, which is `SYSTEM-9.md` §⑤.3.

---

## PROPOSED

Every change below names the measurement it answers. Composition and choice are mine; every shape,
timing and easing is sourced in REFERENCES.

### P1 · THE MEDIAN WALL — eight dashes become one object

**Answers:** BROKEN 2, 6, 14, and it is the SIGNATURE.

The median is the entire proposition of this tab and it is currently eight disconnected 22px dashes
inside 48px rows, two of which are covered by a label. Rows are contiguous, so the fix is one property:
give each tick the row's own vertical padding and the eight ticks meet.

`page.tsx:97-99`, replace:

```tsx
<span aria-hidden title={`the median competitor, ${Math.round(MEDIAN * 100)}%`} style={{
  position: "absolute", left: `${MEDIAN * 100}%`, top: 0, bottom: 0, width: 2, background: "var(--color-ink)",
}} />
```

with:

```tsx
{/* ── THE WALL ─────────────────────────────────────────────────────────
    Eight ticks at one x with 26px of nothing between them read as eight
    dashes. The row's padding is 13px top and bottom, so extending each
    tick by exactly that makes it meet its neighbour and the eight become
    one continuous rule down the whole list — the median as a wall the
    bars are measured against, not a mark repeated eight times.
    COMPOSITION · refero style 7a8c99db (19–86): a full-width list whose
    entire structure is 1px rules and tabular alignment, where the rule IS
    the page. Structure taken; the ink is Pantara's --color-ink. */}
<span aria-hidden style={{
  position: "absolute", left: `${MEDIAN * 100}%`, top: -13, bottom: -13,
  width: 2, background: "var(--color-ink)", zIndex: 1,
}} />
```

The `title=` attribute is dropped — it is invisible on touch and unstyleable (BROKEN 9). The wall is
labelled once, above the list, in the header row instead of eight times invisibly:

```tsx
{/* the wall is named once, at the top, where it starts */}
<span style={{ position: "relative" }}>
  <span aria-hidden style={{ position: "absolute", left: `${MEDIAN * 100}%`, bottom: 0, top: 14, width: 2, background: "var(--color-ink)" }} />
  <span className="fig" style={{
    position: "absolute", left: `calc(${MEDIAN * 100}% + 7px)`, bottom: 2,
    fontSize: 10.5, fontWeight: 700, letterSpacing: "0.02em", color: "var(--color-ink)", whiteSpace: "nowrap",
  }}>the median competitor · 38%</span>
</span>
```

### P2 · THE VOID — draw the shortfall where it is missing

**Answers:** BROKEN 2, 6, 12, 14.

The `%` label stops floating. The distance between where a bar stops and where the wall stands is filled
with a flat tint of the market's own severity, and **the searches lost are printed inside it**. The
absence becomes the object with area; the finding occupies the space it describes.

`page.tsx:91-107`, the bar cell, replaced whole:

```tsx
<span style={{ position: "relative", display: "block", height: 22 }}>
  {/* the track */}
  <span aria-hidden style={{ position: "absolute", inset: "8px 0", borderRadius: "var(--r-pill)", background: "var(--color-sunk)" }} />

  {/* ── THE VOID · what is missing, drawn at the size it is ────────────
      Elevation by flat surface step, never a shadow — DESIGN.md's Wise
      lock and SYSTEM-9 §②. The fill is the severity's own hue mixed into
      paper so it sits BELOW the bar in the surface ladder while carrying
      the same colour, which is how a reader knows the two are one figure. */}
  {short && (
    <span aria-hidden style={{
      position: "absolute", left: `${m.visibility * 100}%`, right: `${100 - MEDIAN * 100}%`,
      top: 8, bottom: 8, background: `color-mix(in srgb, ${tint} 16%, var(--color-paper))`,
    }} />
  )}

  {/* the bar. It rests at its real width; see P7 for the mount. */}
  <span aria-hidden className="grow-x" style={{
    position: "absolute", left: 0, top: 8, bottom: 8, width: `${m.visibility * 100}%`,
    borderRadius: "var(--r-pill)", background: tint, transformOrigin: "left center",
  }} />

  {/* the wall — P1 */}

  {/* the figure, inside the void it measures, and only where it fits.
      SYSTEM-9 §② — `solid` fills, `deep` writes. `ink` is the deep of the
      same severity that fills the bar; measured 8.65 / 5.24 / 8.55 : 1
      against the 4.31 / 2.05 / 3.82 the solid was giving. */}
  {short && (MEDIAN - m.visibility) * 100 > 14 && (
    <span className="fig" style={{
      position: "absolute", left: `${m.visibility * 100}%`, right: `${100 - MEDIAN * 100}%`,
      top: 0, bottom: 0, display: "grid", placeItems: "center",
      fontSize: 10.5, fontWeight: 750, letterSpacing: "-0.02em", color: ink, zIndex: 2,
    }}>{compact(Math.round(m.searches * (MEDIAN - m.visibility)))}</span>
  )}

  {/* the percentage, at the bar's own end, outside the void, never on the wall */}
  <span className="fig" style={{
    position: "absolute", left: `calc(${Math.max(m.visibility, MEDIAN) * 100}% + 8px)`, top: 2,
    fontSize: 11.5, fontWeight: 750, color: ink, zIndex: 2,
  }}>{Math.round(m.visibility * 100)}%</span>
</span>
```

`left: calc(max(visibility, MEDIAN)% + 8px)` is the whole fix for BROKEN 2: a short market's label sits
**past the wall**, never on it, and a market above the median sits past its own bar end as it does now.
No background chip is needed, so the `4px` non-token radius goes with it (BROKEN 11).

And the two inks, at `page.tsx:80`:

```tsx
/* SYSTEM-9 §② · `solid` fills, `deep` writes. Measured on the rendered page
   2026-09-16: the solid as text gave 4.31 / 2.05 / 3.82 : 1. */
const tint = m.visibility < 0.12 ? "var(--color-disputed)"      : short ? "var(--color-delivered)"      : hue.solid;
const ink  = m.visibility < 0.12 ? "var(--color-disputed-deep)" : short ? "var(--color-delivered-deep)" : hue.deep;
```

### P3 · THE ROW AT 390

**Answers:** BROKEN 1, 16.

A phone gets four columns, not four columns crushed. The bar is the point of the row so it is the only
track that may not collapse; the region line (BROKEN 16) and the search volume trade places.

`globals.css`, under the existing `.seo-row` block at line 636 — **this is a shared file, so it is
queued for the writer, not made here**:

```css
/* ── /seo · the market list ────────────────────────────────────────────────
   MEASURED 2026-09-16: the inline template minmax(0,220px) minmax(0,1fr)
   108px 96px gave the bar column 0px at 390 and all eight bars vanished, on
   the one section named for the comparison it was drawing. The bar track is
   the only one here that may not collapse. */
.seo-grid {
  display: grid;
  grid-template-columns: minmax(0, 110px) minmax(80px, 1fr) 56px 52px;
  gap: 10px;
  align-items: center;
}
@media (min-width: 720px) {
  .seo-grid { grid-template-columns: minmax(0, 220px) minmax(240px, 1fr) 108px 96px; gap: 16px; }
}
```

At 390 that is `110 + 96 + 56 + 52 + 30 = 344` inside the measured 354px content box, giving the bar a
real 96px — enough to separate 4% from 38% from 65%. `page.tsx:73` and `:87` then carry
`className="seo-grid"` and drop their inline `gridTemplateColumns` and `gap`.

The region line at `page.tsx:83` is replaced by the figure a phone loses when the Searches column
narrows:

```tsx
<span style={{ display: "grid", gap: 2, minWidth: 0 }}>
  <span style={{ fontSize: 13.5, fontWeight: 650 }}>{m.name}</span>
  {/* was m.region — 1.99:1 at round one, 5.21:1 since f615bdd, and a string
     nothing on this tab groups, sorts or filters by at either ratio. The
     denominator the percentage is a percentage OF is worth the line instead;
     SYSTEM-9 §⑤.3, a figure carries its denominator. */}
  <span className="fig" style={{ fontSize: 10.5, color: "var(--color-ink-2)" }}>
    of {compact(m.searches)} searches
  </span>
</span>
```
`--color-ink-2` on paper measures **7.02:1**. The point is not the ratio — `f615bdd` already took the
region line to 5.21:1 — it is that the line now carries the denominator the percentage beside it is a
percentage OF.

### P4 · EVERY REMAINING CONTRAST FAULT, BY LINE

**Line numbers and ratios verified against `f615bdd`.** The neutral ramp is already fixed; everything
left is a `solid` standing in for a `deep`, which is the set that commit deliberately left to this tab.

| line | today at `f615bdd` | change to | from → to |
|---|---|---|---|
| `page.tsx:104` | `color: tint` | `color: ink` (P2) | **2.05** / **3.82** / **4.31** → 5.24 / 8.55 / 8.65 |
| `page.tsx:109` | `--color-verified` / `--color-disputed` | `--color-verified-deep` / `--color-disputed-deep` | **2.50** / **4.31** → 6.03 / 8.65 |
| `page.tsx:132` | `hue.solid` gap header | severity as depth — see P5 | **4.02** → 8.98 |
| `page.tsx:137` | `rgba(255,255,255,.22)` chip | `rgba(255,255,255,.92)` ground, `hue.deep` text | **2.89** / **3.43** → 8.55 |
| `page.tsx:140` | `rgba(255,255,255,.85)` `1w` | `rgba(255,255,255,.95)` | **3.34** / **3.62** → 3.9; on P5's deep ground → 7.8 |
| `page.tsx:187` | `var(--room-ink-2)` (undefined) | see P6 | invalid → 4.9 |
| `page.tsx:189` | `--color-ink-3` `after DR-0001`, 11px on sunk | `--color-ink-2`; and see P8, where it stops being a caption and becomes structure | 4.74 → 6.38 |
| `page.tsx:194` | `--color-verified` `Posted` | `--color-verified-deep` | **2.27** → 5.48 |
| `page.tsx:198` | `background: dh.solid, color: "#fff"` | `background: dh.deep` | **2.11** / **2.22** / **2.36** → 5.40 / 5.53 / 5.92 |
| `Doorway.tsx` doctrine strip | white at 78% | white at 92% | **3.05** → 3.6; the strip wants `hue.deep` — shared |
| `prim.tsx:173` | white on `--color-brand` | — | **3.31**, shared, not this tab's to decide |

**Already closed by `f615bdd`, listed so round three does not re-open them:** `page.tsx:75` headers
3.51 → 5.21 · `page.tsx:89` region 1.99 → 5.21 · `page.tsx:150` 2.09 → 5.47 · `page.tsx:162` 3.68 →
5.21 · `page.tsx:187` posted branch 3.19 → 4.74.

### P5 · THE SEVERITY HUES STOP BORROWING STATE MEANINGS

**Answers:** BROKEN 6.

`--color-disputed` means money is frozen and `--color-delivered` means somebody owes a tick. Neither is
what a search-visibility shortfall is. And jade cannot mean both "fine" and "a gap".

The tab has exactly one free variable (SYSTEM-9 §③.1) and it is its ground. Use its **depth** instead of
borrowing other palettes:

```tsx
/* ── SEVERITY IS DEPTH IN THIS TAB'S OWN HUE, NOT A BORROWED STATE ─────────
   --color-disputed means "the two sides disagree, money is frozen" and
   --color-delivered means "waiting on a person's tick" (palette.ts,
   STATE_MEANS). A market nobody can find you in is neither. And hue.solid
   was simultaneously the "this market is fine" bar and the "narrow gap"
   header — one colour, two opposite meanings, 400px apart.
   Jade at three depths instead: the further you are from the median, the
   deeper the ground. One variable, monotone, and it is this tab's own. */
const SEVERITY = {
  wide:   { fill: "var(--color-brand-deep)", ink: "var(--color-oink)" },   // invisible
  open:   { fill: hue.deep,                  ink: "#fff" },                // behind
  narrow: { fill: hue.solid,                 ink: "#fff" },                // just behind
};
```

Measured: `--color-oink` `#fdfbff` on `--color-brand-deep` `#160c27` is far past AA; white on jade deep
`#075347` is **8.98:1** against today's 4.02:1 on jade solid. And the wide gap — the one his worked
example is about — becomes the only ink-violet object on the tab, which is what "invisible" should look
like on a paper product.

The bar tint follows the same three steps, so a row and its gap header are visibly the same finding for
the first time (BROKEN 14).

### P6 · `--room-ink-2` GETS A ROOT FALLBACK

**Answers:** BROKEN 5, and the same fault in every hand-rolled tinted card in the product.

`globals.css`, in the `:root` block — **shared file, queued:**

```css
/* A tinted card that is not a <Room> or a <Panel> inherits no --room-ink-*,
   so `color: var(--room-ink-2)` is invalid at computed-value time and falls
   back to inherit — which silently paints secondary text in the PRIMARY ink.
   Measured on /seo's draft cards 2026-09-16: getPropertyValue → "", computed
   colour identical to the parent's. A root fallback makes the failure mode
   "slightly wrong" instead of "invisible". */
:root { --room-ink-2: var(--color-ink-2); --room-ink-3: var(--color-ink-3); }
```

Inside this tab, `page.tsx:187` and `page.tsx:189` then state their own ink explicitly rather than
depending on a cascade they are not in:

```tsx
/* :187 — the why line */
color: d.posted ? "var(--color-ink-3)" : `color-mix(in srgb, ${dh.deep} 88%, ${dh.room})`,
/* :189 — the dependency chain. It is the one thing a block exists to keep, so
   it takes ink-2 on the posted branch rather than ink-3, and the card's own
   deep on the tinted branch. Neither branch may resolve to `inherit`. */
color: d.posted ? "var(--color-ink-2)" : dh.deep,
```
⚑ **Both branches of both ternaries must be checked, not just the one a regex can see** — that is the
lesson of BROKEN 5's second instance.
⚑ **Measured, and it is a shared finding:** the 74% blend `Room.tsx:59` and `prim.tsx:205` use fails
4.5:1 on **eleven of the twelve domain hues** (3.01 GR · 3.02 DS · 3.03 TK · 3.18 IT · 3.28 CP · 3.60 IN
· 4.18 CM · 4.35 PR · 4.37 SC/RS · 4.40 FE; only LE clears at 5.33). At 88% GR reaches 4.0 and `deep`
itself is 4.90. See PROPOSED — shared.

### P7 · THE BAR AND ITS FIGURE MOVE TOGETHER, OR NEITHER MOVES

**Answers:** BROKEN 8.

The defect is not that the bar animates; it is that the `%`, the void figure and the wall are all final
while the bar is at zero. Two options, and I take the first:

**Take it.** The label rides the bar. `AnimateNumber` counts 0 → the real percentage over the same
700ms, and the void's lost-searches figure counts the opposite way, 872k → its own share, so the two
figures converge on the same frame the bar lands.

```tsx
"use client";
/* MOTION SOURCE · AnimateNumber, motion://docs/react/react-animate-number,
   demonstrated at motion://examples/react/number-counter (MotionScore A) and
   motion://ui/react/stats-counters. The bar itself keeps the existing
   `grow-x` keyframe (globals.css:733), which globals.css:726 already sources
   to motion://docs/react/react-svg-animation — pathLength expressed as a
   scale. Duration and easing resolved by name: `gentle` 0.58s from
   motion.theme.ts, because a whole list arriving is a page-level arrival.
   Count is bounded at 8 + 8, never with data volume (SYSTEM-9 §④ rule 3). */
```

**Or refuse it** — drop `backwards` from `.seo-row`, `.seo-gap` and `.grow-x` and let the list simply be
correct at 0ms. `SYSTEM-9.md` §④ rule 1 read literally requires this. **The two readings contradict each
other and this is a shared decision, not mine** — see PROPOSED — shared.

Either way, one thing is not optional: **the `%` label must not be at 65% while its bar is at 0.**

### P8 · THE BLOCK GETS ITS ORDER DRAWN

**Answers:** BROKEN 4, 7, 12, and it is the FUNCTIONAL half of the second invention.

Four cards side by side in a flex grid, with the order written in the quietest ink on the page — 4.74:1
on a posted card and, on an unposted one, an invalid custom property that renders it identical to the
title (BROKEN 5) — is four loose postings wearing a label that says they are not. The order is the only thing
§AG8 says a block exists to keep, so it is the only thing that should be impossible to miss.

**Composition taken from Uniswap Cup, refero style `46156b44-5f16-42f5-8257-c921ba0385c5`**, whose own
agent guide reads: *"two Team Score Blocks aligned vertically, connected by a line… Active Team Score
Element uses the accent for background, with contrasting text to signify prominence… bracket lines in
the accent against the canvas, creating a high-energy rhythm."* Taken: **the connector and the single
lit block.** Not taken: its fuchsia, its 0px radius, its compact 8px grid.

```tsx
{/* ── THE ORDER, DRAWN ──────────────────────────────────────────────────
    COMPOSITION · refero style 46156b44 (Uniswap Cup): score blocks joined
    by connector lines, with exactly one block carrying the accent as its
    ground to say which one is live. Taken as structure. Palette is
    Pantara's twelve domain hues and this tab's jade.
    MOTION SOURCE · the connector is drawn end to end with pathLength,
    motion://docs/react/react-svg-animation; `ui` 0.26s from motion.theme.ts,
    staggered in dependency order so the line travels the way the work does.
    It reads differently reversed — reversed it is the block being withdrawn. */}
```

Rendered: the bricks lay out in `after` order, each joined to its prerequisite by a 2px elbow in the
severity ink. Exactly one brick is **lit** — the first whose every `after` is posted. Every brick behind
an unposted prerequisite is `--color-sunk` with its blocker named in `--color-ink-2` (6.38:1) — a
resolvable token on both branches, not `var(--room-ink-3)` — and its button says what is actually true:

```tsx
const ready = d.after?.every((c) => postedByCode[c]) ?? true;
…
{d.posted ? (
  <span style={{ fontSize: 11.5, fontWeight: 650, color: "var(--color-verified-deep)" }}>Posted · it is in the Market</span>
) : ready ? (
  <Link href={g.shape === "block" ? `/block/${g.id}` : `/brick/${d.code}`} className="seo-post" style={{
    …, background: dh.deep, color: "#fff",
  }}>{g.shape === "block" ? `Start with this brick` : `Post it at ${mfig(d.gbp)}`}</Link>
) : (
  <span style={{ fontSize: 11.5, fontWeight: 650, color: "var(--color-ink-2)" }}>
    waits on {d.after!.filter((c) => !postedByCode[c]).join(" and ")}
  </span>
)}
```

Note the hrefs: `/block/${g.id}` and `/brick/${d.code}` instead of bare `/make` and `/market`
(BROKEN 7). Both routes exist.

And the seed stops contradicting itself — `house.ts:104-121`, **shared file, queued:**

```ts
/* §AG8 · A BRICK CANNOT BE IN THE MARKET BEFORE THE BRICK IT WAITS ON.
   `posted: chance(r, 0.25)` rolled independently per brick, so DR-0002,
   DR-0003 and DR-0004 all rendered "Posted · it is in the Market" beside
   "after DR-0001" while DR-0001 was still a draft — a contradiction
   eighteen pixels tall, under a header claiming four bricks in order. */
const postedCodes = new Set<string>();
for (const [i, s] of specs.entries()) {
  n += 1;
  const code = `DR-${String(n).padStart(4, "0")}`;
  const after = !wide || i === 0 ? [] : i === 3 ? [drafts[0].code, drafts[1].code] : [drafts[0].code];
  const posted = after.every((c) => postedCodes.has(c)) && chance(r, 0.25);
  if (posted) postedCodes.add(code);
  drafts.push({ code, title: s.t, domain: s.d, gbp: s.gbp, why: s.why, posted, after });
}
```

### P9 · A PRICE THAT POINTS AT A NUMBER

**Answers:** BROKEN 12 (duplication) and the file's own opening rule.

`house.ts:9-12` states: *"NOTHING HERE INVENTS A FIGURE IT CANNOT POINT AT."* £18,000 is the same for
India at 1.98m searches and Brazil at 640k. **Shared file, queued:**

```ts
/* the honesty rule this file opens with, applied to its own prices. The
   literal gbp per spec was identical in every market, so a market-entry
   plan cost the same in a 1,980,000-search market and a 640,000-search one
   — a figure that moves with nothing is a figure pointing at nothing.
   It now names the shortfall it is bought to close. */
const scale = Math.min(1.7, Math.max(0.45, lost / 420_000));
…
gbp: Math.round((s.gbp * scale) / 100) * 100,
```

and the card prints the link out loud, replacing a duplicated `why` line:

```tsx
<span className="fig" style={{ fontSize: 11, color: "var(--color-ink-2)" }}>
  priced against {compact(g.lost)} searches
</span>
```

### P10 · THE SCAN YOU CAN ACTUALLY RUN

**Answers:** BROKEN 10. This is the FUNCTIONAL invention; the full chain is in TWO INVENTIONS.

The panel at `page.tsx:215-223` keeps its price and gains the control it is pricing:

```tsx
<Btn onClick={runRead} tone="brand" disabled={cr.left < PRICE.seoScan}>
  Read every market now · {PRICE.seoScan} credits
</Btn>
{cr.left < PRICE.seoScan && (
  <span style={{ fontSize: 12, color: "var(--color-ink-2)" }}>
    {PRICE.seoScan - cr.left} credits short. The read is not run on part of the markets.
  </span>
)}
```
The refusal branch is written the way `SYSTEM-9.md` §⑤.4 requires — what is missing, by name and figure.

### P11 · THE GATE LINKS TO THE THING IT PROMISES

**Answers:** BROKEN 3. `HouseGate.tsx` is shared — **queued**, and it fixes `/flows` in the same edit.

```tsx
export function HouseGate({
  name, hue, what, tier = "house", preview,
}: { …; preview?: string }) {
  …
  {preview && (
    <Link href={preview} style={{ …, background: "rgba(255,255,255,.62)", color: hue.deep, … }}>
      Read it on a worked example
    </Link>
  )}
```
`page.tsx:24` then passes `preview="/seo?preview=1"`, matching the pattern `life/page.tsx:56` already
uses. The sentence *"you can read all of it before you decide"* becomes true.

**And the composition behind it, taken from refero screen `6242a54e-98c1-4fe9-98b9-723c07331f06`
(SAVEE, "Premium only"), image opened:** the locked notice sits **over the real surface**, not instead
of it — you can see the boards you are being refused. Pantara cannot blur a fabricated dataset without
breaking its own honesty rule, but it can do the honest version of the same move: **the gate renders the
worked example's structure underneath, at rest and readable, with the notice over it.** That is the
430px of empty paper (BROKEN 3) filled with the only thing that belongs there.

### P12 · SEO AND GEO BECOME TWO FIGURES

**Answers:** BROKEN 13. `house.ts` — **queued.**

```ts
export interface Market {
  …
  /** share of searches in this market that find you at all, 0–1 */
  visibility: number;
  /** ⛔ the G in the tab's name. Share of ANSWER-ENGINE responses in your
      categories that cite you at all, 0–1. The tab was called SEO & GEO and
      carried one number; answer engines appeared only inside a draft job's
      prose. A channel the tab is named for gets a figure or the name goes. */
  cited: number;
}
```

Rendered as a second, thinner mark on the same bar — one wall, two values, so the reader learns the
row's grammar once and the comparison between the two channels is the finding. Where `cited` is 0 the
row prints the refusal rather than a zero: *"no answer-engine citation found in ninety days"*, which is
already the exact sentence `house.ts:107` writes into a draft job.

### P13 · SMALL, EXACT

- `page.tsx:94` — delete `/ 0.9 * 0.9`.
- `page.tsx:105` — the `borderRadius: 4` chip goes with P2; the last non-token radius on the tab.
- `page.tsx:137`, `:169` — the two chip families lose `--r-pill` and take `--r-xs` (10px), because
  neither is interactive (`SYSTEM-9.md` §②). The bar track and fill keep their capsule — see
  PROPOSED — shared, which asks for that to be written down once.
- `globals.css:637-638` — `.seo-row:hover` either becomes a real destination (P14) or the hover goes.
  A row that lights and does nothing is the fault commit `c3442fb` was named for.
- The two closing Panels: the left one is 234px of air. Give it the scan control from P10 and the
  running total of what this month's reads have cost, and the two panels balance on content rather than
  on `auto-fit`.

### P14 · THE ROW EARNS ITS HOVER

Each market row becomes a link to `/analyst?q=…` seeded with the market and its own figures — the tab's
Doorway already offers *"Ask it about a market"* as a single undirected button to `/analyst`. Eight rows,
eight questions already written:

```tsx
<Link href={`/analyst?ask=${encodeURIComponent(`Why am I in ${Math.round(m.visibility*100)}% of ${m.name} searches against a median of 38%?`)}`} className="seo-row" …>
```
That is the chain BRIEF-9 Lens 4 asks for: the hover already exists, it already implies a destination,
and the destination is one the product already has.

---

## REFERENCES

⚑ **One line the brief asked for:** I have `search-motion-source` and it returned the `motion://` URIs
below, but **I have no tool that resolves a `motion://` URI into source** — no `resources/read` is
exposed to me. So the URIs are named exactly and the co-ordinating pass resolves them. **No timing,
easing or curve below is invented; every one is either resolved by name from `motion.theme.ts` or left
for the writer to pull.**

⚑ **And the disclosure the Motion server requires:** matching Motion+ examples exist whose source was
not returned to me — **Number counter** (https://examples.motion.dev/react/number-counter),
**Number formatting** (…/number-formatting), **Number trend** (…/number-trend), **Line graph**
(…/line-graph), **Radix: Slider with AnimateNumber** (…/number-radix-slider), **Copy Button**
(…/copy-button), **Cursor: Follow / Magnetic target** (…/cursor-follow, …/cursor-magnetic). Those demo
pages are public. Full source is a Motion+ benefit (https://motion.dev/plus, a one-time payment, not a
subscription) and Motion+ members get it through the Motion+ MCP server. `motion-plus@2.12.0` is already
in `package.json`, so `AnimateNumber` is installed in this repo.

### refero — styles

| id | what it is | what it supplies here | what is NOT taken |
|---|---|---|---|
| `46156b44-5f16-42f5-8257-c921ba0385c5` | **Uniswap Cup** — white canvas, monospace figures, bracket structures, one accent | **P8, the whole block.** Its own guide: *"two Team Score Blocks aligned vertically, connected by a line"* · *"Active Team Score Element uses Fuchsia Flare for background… to signify prominence"* · *"sections are defined by large, explicit bracket lines… creating a high-energy rhythm"*. The connector and the single lit block. **This is the reference FURTHEST from what this tab looks like** — it is hard-edged, compact and competitive where the tab is soft, spacious and pastel | its fuchsia, its `0px` radius, its `#f2f2f2` canvas, its 8px density, `ui-monospace` for headlines |
| `7a8c99db-5ce7-4fa4-b491-8f1fcac18991` | **19–86** — architectural blueprint, *"crisp 1px horizontal rules, tight tabular alignment, and a full-width list structure"*, a typographic monument, *"small dot markers and thin dividers"* | **P1, the median wall.** The rule as the page's structure rather than as decoration between rows, and the discipline that a list's alignment is the drawing | its pure black on pure white, its `0px` radius, its 490px display, its single 400 weight, its achromatic palette |
| `a0f473eb-0310-4df5-b5f6-5bc124ad5954` | **Operate** — *"a dense, abstract data landscape… scattered outlined circles, a flowing band, a trail of light markers, all floating inside the grid with an almost hand-plotted quality"*, ledger feel, *"elevation through inset borders, never shadow"* | the argument for **P2's void**: a data field where the plotted marks and the empty grid are one image, so absence has area. And its *"elevation… not shadow"* rule agrees with DESIGN.md's Wise lock | ⛔ **its palette above all** — Operate is a pale-green system and this tab is jade. Nothing chromatic taken. Also not its 12px radius, its inset box-shadows, its three custom faces |
| `99be9294-9ab4-4533-8e44-ccc274dc99ab` | **Album Colors** — already the `SYSTEM-9.md` §① lock | re-read to check P5 against it: severity as depth in the tab's own hue is *one free variable*, which is exactly what the lock permits. P5 would be illegal if it introduced a fourth colour | — |

**Also searched and rejected, with the reason, because a rejected reference is a decision:**
`8ae30fcd` Mapbox and `48165b3b` Felt — both dark cartographic command-centres; the geography is
tempting for a tab called GEO but both are built on a near-black void and this product is paper.
`4979a54a` PamPam — see the screen note below. `ac175951` San Rita — topographic overlays, but its
whole effect is photographic and this product has no photography.

### refero — screens (both images opened)

| id | what it is | what it supplies |
|---|---|---|
| `6242a54e-98c1-4fe9-98b9-723c07331f06` | **SAVEE, "Premium only"** — a small white notice centred on the member's own real, dimmed boards | **P11.** The mechanism is *the locked thing is visible behind the lock*. Pantara's gate shows the real surface replaced by 430px of empty paper. Taken: the notice sits OVER the surface. Not taken: the blur and the dimming overlay — Pantara has no shadow and cannot blur a fabricated dataset honestly, so the worked example is shown at rest and labelled as a worked example |
| `648569b5-149d-4767-8e75-4225e4cafe24` | **PamPam** — a flat two-tone world: landmasses as one cream shape on one saturated field, no terrain, no labels, no shadow | evidence that a world map can live inside this product's rules — flat colour, no gradient, no shadow. **I did not propose one**, because `Cartogram.tsx:9-14` already argues the opposite case for this product and reusing it would put two tabs on the same object (`walk` rule 11). Recorded so round three does not re-derive it. ⚑ Worth knowing: `Cartogram.tsx`'s `GRID` already contains **all eight** of this tab's markets — US, GB, DE, IN, BR, AE, JP, ZA |

### Motion+ — exact URIs, unresolved

| mechanism | URI | where it goes |
|---|---|---|
| a figure counting to its value | `motion://docs/react/react-animate-number` | **P7** — the `%` rides its bar; **P2** — the void's lost-searches figure |
| the counter examples | `motion://examples/react/number-counter` (MotionScore **A**) · `motion://examples/react/number-formatting` (**A**) · `motion://examples/react/number-trend` (**A**) | `number-trend`'s `trend` prop is the one that matters: ▲ and ▼ should spin in opposite directions, which is `page.tsx:109` given a meaning |
| tabular animated figures in a stats block | `motion://ui/react/stats-counters` | the Doorway's four figures, which are static today |
| a live figure with a path-drawn sparkline and a trend delta | `motion://ui/react/stats-live-panel` | **P10** — what the scan's result looks like when it lands |
| a line drawn end to end | `motion://docs/react/react-svg-animation` (`pathLength`) | **P8**, the block connector. Already the cited source of `grow-x` at `globals.css:726` |
| linking a path's length to a value | `motion://examples/react/use-transform` (MotionScore **C**) | the connector's draw bound to the brick's readiness rather than to a timer |
| an annotation that follows the pointer across a chart | `motion://examples/react/line-graph` (MotionScore **B**, uses `Cursor` + `AnimateNumber`) · `motion://docs/react/cursor` | **P14** — the market row's hover becomes a reading, not a tint |
| something mounting / unmounting | `motion://examples/react/exit-animation` (**S**) | the scan's result replacing the old table |
| rows changing order | `motion://docs/react/react-reorder` · `motion://examples/react/reorder-items` (**B**) · `motion://examples/react/animate-view-reorder` (**B**) | when a scan moves a market across the wall, the row travels to its new rank instead of teleporting |
| a figure churning to settle | `motion://docs/react/react-scramble-text` | the scan running, over the figures it is about to replace |
| many things off one clock | `motion://docs/react/react-use-time` | one driver for the eight bars, never eight (SYSTEM-9 §④ rule 3) |
| the arrival spring | `--spring-arrive` in `globals.css:114`, generated by Motion+ `generate-css-easing` at 0.4s / bounce 0.18 | already in the build; P7 uses it rather than a new curve |

**Durations and easings resolved by name from `motion.theme.ts` only:** `snap` 0.14s (chips), `ui` 0.26s
(the connector, a card state), `gentle` 0.58s (the list arriving), `lively` 0.24s (**only** where the
news is good — a market crossing the wall upward), `ambient` 1.9s (unused here; nothing on this tab
should breathe).

---

## SIGNATURE

> ## **THE MEDIAN WALL, AND THE VOIDS CUT OUT OF IT.**

One continuous 2px ink rule, floor to ceiling, standing at 38% down the whole market list. Eight bars
grow from the left toward it. **The bars that do not reach it leave a void** — a flat panel of the
market's own severity filling the exact distance between where the bar stops and where the wall stands —
**and the searches lost are printed inside that void, occupying the space they describe.**

Markets past the wall have no void and print nothing. The eye reads one object: a wall with four bites
taken out of it, the biggest bite at the top.

It exists nowhere else in this product because no other tab has a proposition that can be drawn as
*a line you either reach or you do not, and the size of the failure is the size of the hole*. My Work
draws what you hold; the Race draws where you stand on a ladder; the Consensus draws what a price is.
**This tab is the only one whose subject is an absence, and it is currently drawing that absence as
empty track — 284px of nothing on every row at 1440 and 100% of nothing at 390.**

It is recognisable from across a room: one black vertical rule and a column of coloured stubs pointing
at it, with numbers living in the gaps. It is legible at rest with no motion at all — the wall is a
`background`, the void is a `background`, the figures are text. And it answers the round-one contrast
finding structurally rather than cosmetically: the region label — 1.99:1 at round one, darkened to
5.21:1 by `f615bdd`, and carrying no information at either ratio — is deleted, because the void now
carries what that line never did.

---

## TWO INVENTIONS

*(Per `BRIEF-9.md` §④.1: composition and choice are mine; every raw shape, timing and easing is sourced
in REFERENCES.)*

### VISUAL / MOTION — **the two figures that converge on the wall**

**Bound to:** `m.visibility` against `MEDIAN`, per row. Nothing else.

**What moves.** The bar grows left to right with the existing `grow-x`, 8 elements, fixed count. Riding
its right edge, the percentage counts **0 → 4%** via `AnimateNumber`. Inside the void, the lost-searches
figure counts the other way, **872k → 673k** — the market's own share of the total the Doorway already
prints. Both land on the same frame the bar lands.

**What never moves.** The wall. It is at 38% at 0ms and at 38% forever. Nothing on the page can move it
— not a scan, not a hover, not a purchase.

**Why it is not decoration (SYSTEM-9 §④ rule 2).** Played backwards it reads as *a market retreating
from the median and a void opening*, which is precisely the ▼ month-on-month state that `page.tsx:109`
currently writes as a crimson arrow at 2.50:1. **Same mechanism, reversed, opposite meaning** — so the
trend column stops being a caption and becomes the animation itself: a market that fell this month
plays the void opening; one that rose plays it closing, with `lively` 0.24s, the one token allowed to
overshoot and the one reserved for good news only.

**It fixes the fault it replaces.** Today the label is final while the bar is at zero for up to 980ms
(BROKEN 8). Here the figure cannot be final before the bar is, because it is the same animation.

**Sourced from:** `AnimateNumber` — `motion://docs/react/react-animate-number`, `trend` prop from
`motion://examples/react/number-trend`; the bar's keyframe unchanged at `globals.css:733`, itself
sourced to `motion://docs/react/react-svg-animation`; composition from refero `7a8c99db` (the rule as
structure) and `a0f473eb` (absence with area); `gentle` 0.58s and `lively` 0.24s by name from
`motion.theme.ts`. One `useTime` driver for all eight (`motion://docs/react/react-use-time`), never
eight clocks.

### FUNCTIONAL — **the read you can run, and the diff it returns**

Nobody asked for it, and it is the thing a member paying £320 a month would actually use.

**The fault it starts from is measured:** the page prints *"A full read of every market is 12 credits…
You have 189 left"* and contains **zero buttons**. It is a price list for a control that does not exist,
and the only thing that can spend those credits is a flow on a different tab.

**The mechanism.** A `Read every market now · 12 credits` control. It debits `creditsOf()` and — this is
the invention — **it does not return a table. It returns a diff.** The previous read's figures are kept,
so what comes back is:

> *India **4% → 3%**, down 1 point on 1,980,000 searches. **19,800 more searches you now miss.**
> Japan **48% → 50%**, and it crossed the median: the gap the Analyst wrote for Japan is withdrawn.
> Six markets did not move. 12 credits spent, 177 left.*

**Every clause names the number it was read from**, which is the constraint this tab already states in
its own subheading and applies only to the gaps.

**The chain, followed through as Lens 4 demands.**
1. A market that crosses the wall downward **writes a gap**, which writes drafts, which are already this
   tab's second section. Nothing new is invented — the whole pipeline is `house.ts:93-141`.
2. A market that crosses the wall upward **withdraws** its gap and says so, and any of its drafts that
   are already in the Market get flagged rather than silently orphaned. **This half does not exist
   anywhere in the product**: gaps are only ever created.
3. A withdrawn gap whose bricks are posted produces the honest question the product currently never
   asks: *"Brazil crossed the median. Three jobs are live in the Market for a gap that closed. Keep
   them, or return them?"* — and `returned` is already a brick state in `palette.ts` with its own hue
   and its own sentence, *"Handed back to the market"*.
4. The scheduled version of the same button already exists: `house.ts:150`, `kind: "read-seo"`, cost
   `PRICE.seoScan`, on the flow named *"Where we are invisible, post the work"*. **The button and the
   flow step become one function**, so the price on this tab and the price in the flow canvas can never
   drift.

**Reversed:** run the same diff against the **best** market instead of the median and it becomes the
opposite report — *"what you are doing in the UK that you are not doing in India"* — which is the
question the Analyst is asked on the Doorway and currently answers with an undirected link.

⛔ **It invents no figure.** Every number in the diff is a difference between two numbers already in the
record, and a market with no previous read prints the refusal rather than a delta: *"first read; there
is nothing to compare it to."* That is `SYSTEM-9.md` §⑤.4 and `page.tsx:230-232`'s own third refusal,
honoured by the new mechanism rather than contradicted by it.

---

## PROPOSED — shared

Seven, each with the measurement behind it. None made here.

**1 · ✅ APPLIED IN `f615bdd` WHILE THIS FILE WAS BEING WRITTEN — recorded, not re-proposed.**
*`--color-ink-4` `#b8b1bd` is not a text token and was used as one: 1.99:1 on `--color-paper`, 1.81:1 on
`--color-sunk`, 2.09:1 on `--color-surface`; 14 strings on this tab alone, including the one line a
block exists to communicate.* It is now declared marks-rules-disabled, `--color-ink-3` was darkened to
`#6f6676`, and this tab went from 34 elements under 3:1 to 18.
⚑ **One thing left over, and it is small:** `--color-ink-3` at `#6f6676` measures **4.74:1 on
`--color-sunk`**, which clears AA for body but is thin at the 11px this tab uses it at (`page.tsx:189`,
the dependency chain). Not a fault — a note that ink-3 on sunk at 11px is the ramp's remaining edge, and
anything load-bearing at that size wants ink-2. Worth one line in §②.
⚑ **And `walk` still has no rule for it**, so the 86 uses can come back one file at a time. Propose a
rule that fails `--color-ink-4` in any `color:` position.

**2 · ⛔ `--room-ink-2`'s 74% BLEND FAILS AA ON ELEVEN OF THE TWELVE DOMAIN HUES.**
`Room.tsx:59` and `prim.tsx:205` both compute `color-mix(in srgb, ${deep} 74%, ${room})`. Measured
against each hue's own room: **GR 3.01 · DS 3.02 · TK 3.03 · IT 3.18 · CP 3.28 · IN 3.60 · CM 4.18 ·
PR 4.35 · SC 4.37 · RS 4.37 · FE 4.40 · LE 5.33.** Only LE clears 4.5. At 85% the same blend gives
3.67–7.32 and still fails six. This is the *"secondary ink is an OPAQUE blend… never a transparent
copy"* rule in `SYSTEM-9.md` §② working exactly as written and landing below AA anyway, on every tinted
card in the product. Propose: the blend goes to 88% and the six hues that still fail take `deep` itself.

**3 · ⛔ `SYSTEM-9.md` §② SAYS `solid` FILLS AND `deep` WRITES — AND IS SILENT ON WHITE *ON* A SOLID,
WHICH IS WHERE THE WORST RATIOS ON THIS TAB ARE.**
Measured, white on each `solid`: **GR 2.11 · TK 2.15 · DS 2.22 · IT 2.36 · CP 2.60 · IN 2.95** all fail
3:1; PR 4.55, SC 4.52, RS 4.69, CM 4.82, FE 5.15, LE 9.58 pass. Propose a third clause: *a `solid` may
be a fill under white only where white clears 4.5:1 on it; the six that do not take `deep` as the fill.*
White on their deeps measures 5.40–6.32. **This is the single highest-count contrast fault in the
product and it is currently legal.**

**4 · THE RADIUS GRAMMAR HAS NO ROW FOR A TRACK.** §② says *"Nothing that is not interactive is ever a
pill"*; 22 of this tab's 26 pills are not interactive, and 16 of those are bar tracks and fills, where
`9999px` is obviously right — a capsule is what a bar is. Propose a sixth row: **`9999px` on a
non-interactive element is legal for a TRACK or a BAR and for nothing else**, and every chip that is not
a control drops to `--r-xs`. Otherwise the rule is broken 22 times on one tab and everybody learns to
ignore it.

**5 · ⛔ §④ RULE 1 AND THE SHIPPED MOUNT PATTERN CONTRADICT EACH OTHER, AND TWENTY TABS WILL EACH
RE-LITIGATE IT.** *"AT REST IT IS FINISHED. No element renders a start value."* Measured at first paint
on `/seo?preview=1`: seven of eight `.grow-x` bars at `scaleX(0)`, three of four `.seo-gap` at
`opacity: 0` — caused by `animation-fill-mode: backwards`, which is in the shared `.grow-x`,
`.grow-y` and `.seo-row/.seo-gap` rules and therefore in most of the product. `globals.css:730` even
claims the opposite in a comment: *"Every one rests at its FINISHED value."* **Decide once:** either a
mount animation is exempt and §④ says so in one sentence, or `backwards` is removed from the shared
rules. Note `at-rest.mjs` check A only reads the served HTML, which is correct — so nothing currently
catches this.

**6 · `--room-ink-2` / `--room-ink-3` NEED A `:root` FALLBACK.** A tinted card that is not a `<Room>` or
a `<Panel>` inherits nothing, the declaration is invalid at computed-value time, and `color` silently
falls back to `inherit` — painting secondary text in the primary ink. Measured on this tab's draft cards:
`getPropertyValue('--room-ink-2')` → `""`, computed colour identical to the parent. One line in
`:root` turns a silent failure into a mild one, everywhere.

**7b · ⛔ THE DOORWAY SHRINK REACHED ONE OF THREE ARCHETYPES.**
`Doorway.tsx:88` now reads `minHeight: clamp(360px, 62svh, 560px)` for `ask`, with a comment citing
three round-two agents who measured the fault independently. **`StateDoor` (`:190`) and `DoctrineDoor`
(`:277`) still carry `calc(100dvh - var(--topbar) - 220px)`.** Measured on `/seo?preview=1` at
`f615bdd`: the door is **663px in a 900px viewport** and the first market row is at **y 981** —
identical to before the commit, because `/seo` passes `shape="doctrine"`. Every `doctrine` and `state`
surface in the product is in the same position. One clamp, copied twice.

**7 · `HouseGate` SHOULD TAKE A `preview` HREF, AND `progression.ts` SHOULD KNOW `ines` IS NOT HOUSE.**
`/seo` and `/flows` are the two gated tabs; `at-rest.mjs` and `walk.mjs` both walk their `?preview=1`
routes; nothing in `src/` links to either. `/life` already has the pattern (`life/page.tsx:56`). Two
lines in `HouseGate.tsx` fix both tabs. ⚑ **And the founder's own account cannot reach either tab's
body** — `ME = "ines"` is a `PEOPLE`-loop member whose tier is `standard` or `operator`, never `house`,
so *"his only window"* onto two whole surfaces is a gate. Whether that is deliberate is a decision
somebody should take on purpose rather than by seed.
