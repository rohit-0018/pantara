# seo — round 3

**Tab:** SEO & GEO · `/seo` (the gate) · `/seo?preview=1` (the tab) · owns one file, `src/app/seo/page.tsx`
(246 lines).
**Measured on the rendered page against the dev server on :3300 at `f793332`, 2026-09-17, at 1440×900
and 390×844, in a browser instance of my own** — the shared Playwright browser was being driven by other
tab agents mid-call and navigated my tab to `/analyst` under me, so every number below comes from
`playwright` driven directly out of `node_modules`. Both routes `200`. **Zero console errors, zero page
errors, zero horizontal overflow, at both widths, on both routes.**

---

## ⓪ WHAT ROUND TWO CLOSED, AND WHAT IT DID NOT — checked, not assumed

**CLOSED. Verified at HEAD. Not re-filed, not re-argued.**

| round-two fault | what landed | measured now |
|---|---|---|
| **BROKEN 3** · the gate promised a read and offered no way to read | `HouseGate.tsx:57-63` takes `preview`; `page.tsx:24` passes `/seo?preview=1` | the gate carries **3** links, the third `Look at it first` → `/seo?preview=1`, 48px tall, at both widths |
| **BROKEN (contrast)** · `tint` used as 11.5px text, and the trend arrows as 13px text | `page.tsx:80-85` splits `tint` / `tintInk`; `:116` takes the `-deep` states | `4%` `11%` now **8.65:1**, `36%` `37%` **5.24**, `50%`→`65%` **8.55**, `▲7%` **6.03**, `▼6%` **8.65**. All clear AA |

⚑ **And the ink ramp from `f615bdd` held.** Every string it moved is still at its new value: region
labels 5.21, column headers 5.21, `after DR-0001` on a posted card 4.74, `searches a month you miss`
5.47.

**NOT CLOSED.** Round two filed fourteen proposals. **Two were implemented.** The other twelve are not
partial — they are untouched, and every one of them reproduces at `f793332` on the rendered page. I have
re-measured each rather than re-asserting it, and where the number moved I say so. §② below is the
state now, not round two's state.

---

## MEASURED

### The two routes, at rest

| | `/seo` (gate) | `/seo?preview=1` (tab) |
|---|---|---|
| page height 1440 / 390 | **900** / 844 | **3524** / 5839 |
| the room ends at (1440) | **y 472** — then 428px of empty paper, **47.6% of the first screen** | — |
| the room ends at (390) | y 568 — then 276px, 32.7% | — |
| text nodes in `<main>` | 12 | 213 |
| ⛔ `<button>` in `<main>` | 0 | **0** |
| ⛔ `<input>` / `<select>` / `<textarea>` | 0 | **0** |
| ⛔ `[aria-expanded]` / `[role=tab]` / `<details>` / `[role=button]` | 0 | **0** |
| anchors in `<main>` | 3 | **11**, to 5 unique hrefs |
| unique hrefs | `/premium` `/analyst` `/seo?preview=1` | `/premium` ×1 · `/flows` ×2 · `/analyst` ×1 · **`/make` ×4** · **`/market` ×3** |

> ⛔ **A YEAR AFTER ROUND TWO SAID IT, THE TAB IS STILL ELEVEN LINKS AND NOTHING ELSE.** Eight markets,
> four findings, twelve drafted jobs, £172,900 of work on the page, a stated price of 12 credits and a
> stated balance of 189 — and **not one control**. No button, no field, no filter, no sort, no
> disclosure, no scan, no dismiss. `walk` rule 13 reads React props on `<button>`; a page with zero
> buttons walks past it clean.

### Vertical budget at 1440 — you still cannot see a figure without scrolling

| | y |
|---|---|
| Doorway (`shape="doctrine"`) | **154 → 817, 663px** in a 900px viewport |
| §"Every market, read this month" | 843 |
| ⛔ **first market row** | **981** |
| §"What the Analyst found" | 1527 |
| first gap card | 1624 |
| the two closing Panels | 3079 |

At 390 the first row is at **y 1060**, the first gap at **y 1795**.

⚑ **The shared Doorway clamp still reaches one archetype of three.** `Doorway.tsx:88` clamps `ask` to
`clamp(360px, 62svh, 560px)`. `StateDoor` and `DoctrineDoor` still carry
`calc(100dvh - var(--topbar) - 220px)`. `/seo` is `doctrine`, so its door measures 663px — **identical
to round two, to the pixel.** Three round-two agents found this independently. It is not this tab's to
fix and I am not proposing it again except as one line in *PROPOSED — shared*.

### The market list, 1440 — bar geometry, all eight rows

Bar cell 820px wide from x 352. Median tick at x 663.6, width 2.

| market | vis | fill ends | `%` label spans | covers the tick? | dead track right of the bar |
|---|---|---|---|---|---|
| India | 4% | 384.8 | 391.8–412.9 | no | **787.2px (96%)** |
| Brazil | 11% | 442.2 | 449.2–476.9 | no | 729.8 |
| **United States** | 36% | 647.2 | **654.2–681.9** | ⛔ **YES** | 524.8 |
| **South Africa** | 37% | 655.4 | **662.4–690.1** | ⛔ **YES** | 516.6 |
| Japan | 50% | 762 | 769–796.7 | no | 410 |
| Germany | 63% | 870.2 | 877.2–904.9 | no | 301.8 |
| United Kingdom | 65% | 884.2 | 891.2–918.9 | no | 287.8 |
| UAE | 65% | 888.3 | 895.3–923 | no | **283.7px (34.6%)** |

**The row is 65px tall and the bar inside it is 6px** (`inset: "8px 0"` on a 22px span). On screen the
list reads as eight hairlines in a field of paper, and **the narrowest dead track on any row is 284px.**

### ⛔ The bar column is still exactly zero pixels wide at 390

`.seo-row` child 2, all eight rows: `x 136, width 0`. `track.width 0`, `fill.width 0`, `tick.width 2`.
The `%` label sits at x 143–170.7, **inside the Searches column's box** (x 152, w 108).

The four header cells are all **83px tall — five wrapped lines each** — because
`Visibility against the 38% median` is wrapping inside a 0px track. On the rendered screen the header
reads `THE / 38% / MEDIAN` and **the word "Searches" is not visible at all**, while the column under it
still prints `2.0m`.

**What a phone shows is a 2px black dash, eight times, immediately left of a coloured percentage.**
It reads as a bullet point. Nothing on screen says it is a median.

### ⛔ First paint — and it is worse than round two measured

Captured with an init-script snapshot on the first `requestAnimationFrame` after `DOMContentLoaded`,
then again at 150 / 400 / 900ms. **This is not round two's "seven of eight bars and three of four
gaps".**

| t | rows (8) | gap cards (4) | bars (8) |
|---|---|---|---|
| **first frame, 147ms** | **opacity 0 ×8** | **opacity 0 ×4** | **scaleX(0), width 0px ×8** |
| 150ms | 0.9998 · 0.9963 · 0.9788 · 0.9178 · 0.7109 · 0 · 0 · 0 | 0.9998 · 0.9788 · 0.7109 · **0** | 25.4 · 62.8 · 173.5 · 133.5 · 100.3 · **0 · 0 · 0** |
| 400ms | **1 ×8** | **1 ×4** | 82%–98% of final |
| ~1044ms | 1 | 1 | final |

⛔ **At the first painted frame the entire content of the tab is invisible.** Not one element — the
market list and the findings list, together, all twelve rows and cards. `animation-fill-mode: backwards`
on `.seo-row, .seo-gap` (`globals.css:667`) and `.grow-x` (`:776`) overrides the served value at paint
time.

And the second half is the sharper one: **from 400ms to 1044ms every row is fully opaque and its bar is
not finished.** At t=400 the UAE row prints `65%` beside a bar 441.2px long in an 820px cell — a bar
drawing **53.8%**. For 644ms the tab shows a figure and a bar that disagree, on the one surface whose
entire job is that comparison.

⚑ `globals.css:766-767` states of these keyframes: *"Every one rests at its FINISHED value, so the
served bar is already its real width."* The served HTML does. **The first painted frame does not.**
`at-rest.mjs` check A reads the served HTML, which is why nothing catches this.

### ⛔ Contrast — measured twice, by two independent implementations

I wrote a compositing walker (flattens text alpha and every painted layer at the glyph, using the
browser's own `elementsFromPoint` stack, sampled at three x per run and taking the worst). **I got it
wrong twice before it was right** — first by skipping each element's own background, then by failing to
parse `color(srgb …)` — and both mistakes produced spectacular false positives (`ratio 1.00` on five
readable strings). Nothing below is filed until it survived both fixes.

Then `f793332` landed `scripts/contrast.mjs` while I was working. **Cross-checked against it. The two
agree on every string except four, and on those four the shared lens is wrong — see *PROPOSED — shared 1*.**

**Under 3:1 on the tab — and every one of them is a call to action:**

| ratio | size | text | ground | source |
|---|---|---|---|---|
| **2.11** | 12.5/650 | `Open the project` ×3 | GR solid `#7bc618` | `page.tsx:205` |
| **2.22** | 12.5/650 | `Open the project` ×1 | DS solid `#ff9159` | `page.tsx:205` |
| **2.36** | 12.5/650 | `Post it at £6.8k` | IT solid `#31b4ee` | `page.tsx:205` |

> ⛔ **THE TAB HAS SEVEN CALLS TO ACTION AND ALL SEVEN FAIL AA. FIVE OF THE SEVEN ARE UNDER 3:1.**
> The two that "pass" 3:1 are `Post it at £11.2k` on RS solid at **4.69**, still under 4.5. There is not
> one button on this surface a person with ordinary eyesight can read at its stated size.
> `page.tsx:205` is `background: dh.solid, color: "#fff"` — the exact line round two's P4 named.

**3:1 to AA, on the tab (13 strings):**

| ratio | text | ground | source |
|---|---|---|---|
| 3.05 | `read from the record, live` — white at **.78** | jade solid | `Doorway.tsx`, doctrine strip |
| 3.31 | `See what House opens` · `Ask it about a market` | `--color-brand` | `prim.tsx:173` — shared |
| **3.43** | `found on its own` · `found in a conversation` — white on `rgba(255,255,255,.22)` over crimson | `page.tsx:145` |
| 3.62 | `1w` `6d` — white at **.85** | `--color-disputed` | `page.tsx:147` |
| 4.02 | `SEO & GEO` eyebrow · the two jade gap headlines (15.5/700) · `found on its own` on jade | jade solid | `page.tsx:139` |
| 4.11 | the Doorway's `fact` (18px) and **all four state labels** | `--room-ink-2` = `color-mix(74%)` on jade room | `Room.tsx:59` — shared |
| 4.52 | the two crimson gap headlines | `--color-disputed` | `page.tsx:139` |

**On the gate (2 strings):** `House only` **4.02** and `£320 a month` **3.13** (white at .8 on jade solid).

⚑ **What the `deep` tokens would give, computed from the palette, not guessed:**
white on GR deep `#4a760f` **5.40** · DS deep `#a3522b` **5.52** · IT deep `#1c6b8f` **5.92** ·
RS deep `#7d1a67` **9.48** · jade deep `#075347` **8.97** · disputed deep `#8c1a34` **9.15**.
⛔ And the half-measure does not work: white at **.92** on jade solid measures **3.66**, still under AA.
The strip wants `deep`, not more alpha.

### ⛔ `--room-ink-2` is still undefined, and the ternary still fails in both directions

`getPropertyValue('--room-ink-2')` at `:root` → **`(EMPTY AT ROOT)`**. A draft card is a bare `<div>`
inside neither a `<Room>` nor a `<Panel>`, so `page.tsx:194`/`:196` are invalid at computed-value time
and fall back to `inherit`. Measured on every card:

| card | `why` colour | title colour | same? | `after` colour | ratio |
|---|---|---|---|---|---|
| India DR-0001, unposted | `rgb(74,118,15)` | `rgb(74,118,15)` | ⛔ **identical** | — | 4.90 |
| India DR-0002, posted | `rgb(111,102,118)` | `rgb(92,82,101)` | distinct | `rgb(111,102,118)` | 4.74 |
| Brazil DR-0006, unposted | `rgb(74,118,15)` | `rgb(74,118,15)` | ⛔ **identical** | ⛔ **identical** | 4.90 |
| Brazil DR-0008, unposted | `rgb(163,82,43)` | `rgb(163,82,43)` | ⛔ **identical** | ⛔ **identical** | 4.83 |
| US / ZA unposted | `rgb(125,26,103)` / `rgb(28,107,143)` | same | ⛔ **identical** | — | 7.74 / 5.19 |

**Seven of the twelve cards print their secondary line, and the dependency chain a block exists to keep,
in exactly the same ink as the title.** Contrast is fine. The hierarchy does not exist. It looks
deliberate, which is why nobody has caught it in three rounds, and a regex cannot evaluate a custom
property so `f615bdd`'s ink sweep could not see it.

### ⛔ The block still contradicts itself, four times

Read off the rendered cards:

| gap | brick | `after` | state |
|---|---|---|---|
| India | DR-0001 entry plan | — | **draft** |
| India | DR-0002 athlete partnerships | after DR-0001 | ⛔ **Posted · it is in the Market** |
| India | DR-0003 answer-engine coverage | after DR-0001 | ⛔ **Posted** |
| India | DR-0004 localised pack | after DR-0001, DR-0002 | ⛔ **Posted** |
| Brazil | DR-0005 entry plan | — | draft |
| Brazil | DR-0006 partnerships | after DR-0005 | draft ✓ |
| Brazil | DR-0007 coverage | after DR-0005 | ⛔ **Posted** |
| Brazil | DR-0008 pack | after DR-0005, DR-0006 | draft ✓ |

`house.ts:119` rolls `posted: chance(r, 0.25)` per brick with no reference to `after`. Eighteen pixels
above, the header says *"It wrote one project — Enter India, 4 bricks in order"*. **On screen the one
card you can act on is the only one the other three did not already jump ahead of.**

### Interaction, measured out of the DOM

| | measured |
|---|---|
| `.seo-row` | `cursor: auto` · `closest('a')` null · `tabIndex −1` · no handler |
| `.seo-row:hover` | `transition: background-color .17s` → **`rgb(242,238,234)`** |
| ⛔ the bar track under it | **`rgb(242,238,234)`, before and after** — identical. The track vanishes into the hovered row |
| ⛔ the `%` label | keeps `rgb(251,249,247)` — a paper rectangle floating on a sunk row |
| the tick's only affordance | a native `title=` (`page.tsx:102`) ×8 — invisible on touch, unstyleable |
| `.seo-post:hover` | `translateY(-1px)`, `filter: brightness(1.1)`; background unchanged |
| **keyboard** | **11 stops of shell chrome before the first content link.** Stops 12–22 are the 11 anchors. Market rows and gap cards are not focusable at all |

### Touch targets at 390

All eleven anchors: `169×32` · `215×40` · `175×40` · `298×34` ×7 · `314×32`.
**Not one reaches 44px. Seven of them are 34px.**

### Radii and pills

`14px`×23 · `9999px`×34 · `10px`×20 · `20px`×7 · `40px`×1 — the five tokens — **plus `4px`×8**
(`page.tsx:110`, the `%` chip; the only non-token radius this tab owns) and `1.5px`×4 (`MarkRule`'s 3px
dots resolving `50%` — a circle, fine). `3px`×1 and `5px`×1 are shell chrome and appear on the gate too.

⛔ **22 of the 34 pills are not interactive** — 16 bar tracks and fills, 4 `found on its own` chips,
2 `one block` chips. `SYSTEM-9.md` §② : *"Nothing that is not interactive is ever a pill."*
The `one block` chip is additionally `--color-brand-deep` on `--color-oink` — **the only ink-violet
object on a jade tab, on a chip you cannot click.**

### Figures, checked

Honest: `4%` India · `673k + 173k + 25k + 880 = 871,880`, rendered `872k` · `4` gaps · `7` unposted of
12 · `12 credits` = `PRICE.seoScan` · `189` = `creditsOf().left` · every `measure` string matches its
row. **The arithmetic is right. Three of the labels on top of it are not** — see BROKEN 2, 3 and 6.

---

## BROKEN

Ordered by how much of the tab each takes out. Every one reproduced on the rendered page at `f793332`.
Where round two filed it, I say so — the fault is re-filed because it is live, with a new measurement,
not re-argued.

### 1. ⛔ The tab has no controls at all — `page.tsx`, whole file

0 buttons, 0 inputs, 0 disclosures, 0 focusable content rows. Eleven anchors, four of which go to bare
`/make` and three to bare `/market`. **The one thing a member can do with any figure on this surface is
leave the page.** *(Round two, MEASURED. Nothing landed.)*

### 2. ⛔ The Doorway's headline figure is the wrong quantity by 4.4× — `page.tsx:57`

```tsx
{ figure: compact(lostTotal), label: "monthly searches you never appear in" }
```
`lostTotal` = Σ `gap.lost` = **871,880**, and `house.ts:99` defines `lost` as
`searches × (0.38 − visibility)` — **the shortfall against the median, in the four markets below it.**

The searches you never appear in is `Σ searches × (1 − visibility)` over all eight markets. Computed
from the seed constants and the rendered bar widths (India .040, Brazil .110, US .360, ZA .370,
Japan .500, Germany .632, UK .649, UAE .654):

`1,900,800 + 569,600 + 793,600 + 55,440 + 152,500 + 142,784 + 144,612 + 33,216 = **3,792,552**`

**The tab prints `872k` under a label that names `3.8m`.** It is the second-largest figure on the
surface, it is in the Doorway, and `house.ts:15-18` opens with *"NOTHING HERE INVENTS A FIGURE IT CANNOT
POINT AT"*. This one points at a different figure than the one it is standing under. **New in round
three.**

### 3. ⛔ The trend column prints a percentage of a percentage as if it were points — `page.tsx:116-118`

`trend: Number(((r() - 0.45) * 0.3).toFixed(3))` is **a proportional change on last month's visibility.**
The column header says `MONTH ON MONTH` and the cell says `▲ 7%`, 124px to the right of a cell that says
`4%` meaning *share of searches*. India's `▲ 7%` means it moved from 3.74% to 4.0%. A reader of the row
`India · 4% · 2.0m · ▲ 7%` will read "up seven points" — an eleven-point market.

**Two different kinds of percent, printed identically, in adjacent columns, with no unit on either.**
`SYSTEM-9.md` §⑤.3: *a figure carries its denominator.* Neither of these does. **New in round three.**

### 4. ⛔ `house.ts:97` takes a slice where it means a filter, and `:99` fabricates when it misses

```ts
for (const m of ms.slice(0, 4)) { …
  const lost = Math.round(m.searches * (0.38 - m.visibility > 0 ? 0.38 - m.visibility : 0.04));
```
Today the four worst markets happen to be exactly the four below the median (4, 11, 36, 37 against
50, 63, 65, 65), so `slice(0,4)` coincides with `filter(m => m.visibility < MEDIAN)` **by luck of one
`mulberry` draw, not by rule.**

One seed value the other way and the fifth market falls below 38% and gets no finding at all, or the
fourth rises above it and the `: 0.04` branch **invents a 4% shortfall for a market that has none** and
writes two priced jobs to close it. A branch whose only purpose is to fabricate a figure, one rng draw
from firing, in the file whose opening comment forbids exactly that. **New in round three.**

### 5. ⛔ At 390 the visualisation does not exist — `page.tsx:73`, `:88`

`minmax(0,220px) minmax(0,1fr) 108px 96px`, gap 16, inside a 354px content box:
`108 + 96 + 48 = 252`, leaving 102px, which `minmax(0,220px)` takes entirely. The `1fr` track resolves
to **0**, all eight rows, at HEAD. Consequences all measured above: eight zero-width bars, eight
zero-width tracks, the tick stacked on the fill, the `%` overflowing into Searches, the header wrapping
to five lines and hiding the word "Searches".
*(Round two BROKEN 1. Nothing landed. Re-measured identical.)*

### 6. ⛔ The `%` label still swallows the median tick at 36% and 37% — `page.tsx:105-111`

Measured: label 654.2→681.9 contains tick 663.6→665.6 (United States); 662.4→690.1 contains it (South
Africa). The label carries `zIndex: 2`; the tick carries `zIndex: auto`. **The two rows nearest the
median are the only two where the median mark is destroyed, and they are the two where the comparison
is the finding.** The comment at `:105-106` claims this arrangement solves the collision. It causes it.
*(Round two BROKEN 2. Nothing landed.)*

### 7. ⛔ `--room-ink-2` / `--room-ink-3` undefined in every draft card — `page.tsx:194`, `:196`

See MEASURED. `(EMPTY AT ROOT)`; seven of twelve cards print the `why` line and the `after` chain in the
card title's own ink. The ternary's two branches fail in opposite directions — too quiet on the posted
half at 4.74, too loud on the unposted half — so neither reads as a bug.
*(Round two BROKEN 5. Nothing landed. Re-measured card by card.)*

### 8. ⛔ Three bricks are in the Market waiting on a brick that is still a draft — `house.ts:119`

Four contradictions, listed in MEASURED. *(Round two BROKEN 4. Nothing landed.)*

### 9. ⛔ Seven CTAs, all failing AA, five under 3:1 — `page.tsx:205`

`background: dh.solid, color: "#fff"`. Measured 2.11 ×3, 2.22, 2.36, 4.69 ×2.
*(Round two P4's `page.tsx:198` row. Nothing landed. The single worst contrast fault on the tab and it
is on every button it has.)*

### 10. ⛔ Seven CTAs, one destination each — `page.tsx:203`

```tsx
<Link href={g.shape === "block" ? "/make" : "/market"} …>
```
`/block/[id]` exists, `g.id` exists, `g.blockName` exists, `d.code` exists, `/brick/[code]` exists, and
**none of the five reaches the href.** A member who clicks `Post it at £11.2k` lands on the Market
index. *(Round two BROKEN 7. Nothing landed.)*

### 11. ⛔ The whole tab renders its animation start value at first paint — `globals.css:667`, `:776`

All eight rows and all four gap cards at `opacity: 0`, all eight bars at `scaleX(0)`, on the first
painted frame. Then a 644ms window in which every row is opaque and its bar is not finished.
*(Round two BROKEN 8, and worse than it measured.)*

### 12. ⛔ `--color-disputed` and `--color-delivered` still carry the tab, and jade means two opposite things

`page.tsx:84` paints a bar crimson below 12% and amber below 38%; `:139` paints a gap header crimson for
`wide` and amber for `open`. `palette.ts` `STATE_MEANS`: disputed = *"The two sides disagree. Money is
frozen"*; delivered = *"Done, waiting on the other party's tick"*.

**And on the rendered screen the consequence is bigger than the token argument.** The two largest
coloured objects on the tab are two full-bleed crimson bands, 1300×45 each. The tab's own hue —
`SURFACE_HUE.seo` jade — appears on the bars of **Japan, Germany, the UK and the UAE: the four markets
that need nothing.** Jade also heads the two narrow gaps. So the tab's identity colour simultaneously
means *"nothing to do here"* and *"the Analyst wrote work for this"*, and the colour a stranger sees
first is a state token borrowed from the Market.

`SYSTEM-9.md` §③.1 gives a tab exactly one free variable and it is its ground. **This tab is not using
its own.** *(Round two BROKEN 6. Nothing landed. The visual evidence is new.)*

### 13. ⛔ The tab states a price for an action it does not offer — `page.tsx:224-225`

> *"A full read of every market is **12 credits** … You have **189** left."*

Zero controls on the page can spend them. The only thing that runs `read-seo` is a flow step
(`house.ts:167`) and the panel's one link goes to `/flows`. **A price list for a button that does not
exist.** *(Round two BROKEN 10. Nothing landed.)*

### 14. ⛔ £18,000 of work written to recover 880 searches a month

`house.ts` writes `gbp` as a literal per spec and never multiplies it by anything. Measured on the page:

| gap | searches lost / month | jobs written | total |
|---|---|---|---|
| India | **673,200** | 4 | £85,900 |
| Brazil | **172,800** | 4 | £85,900 |
| United States | **24,800** | 2 | £18,000 |
| **South Africa** | **880** | 2 | **£18,000** |

South Africa is a gap of **880 searches a month — 10,560 a year** — and the tab proposes **£18,000** of
work against it, the same £18,000 it proposes for the United States at 28× the volume, and India's
1.98m-search plan costs the same £18,000 as Brazil's 640k one.

⚑ And the refusal panel three sections down says *"A market under a thousand monthly searches … is left
unread rather than given a percentage."* **There is a floor on reading and no floor on recommending.**
*(Round two BROKEN 12/P9 found the duplication. The 880-against-£18,000 ratio is new, and it is the
version that cannot be defended.)*

### 15. ⛔ `Market.versus` is computed and never read — `house.ts:32`, `:85`

```ts
versus: Number((vis - 0.38).toFixed(3)),
```
`grep -rn versus src` → four hits, all declarations. **The distance from the median — the single
quantity this entire tab exists to show — is computed in the model, stored on every market, and read by
nothing.** `page.tsx:79` recomputes `m.visibility < MEDIAN` inline instead. **New in round three.**

### 16. The tab is named for two channels and measures one

`Market` carries one `visibility`. "GEO" appears only inside two draft-job strings
(`house.ts:106`, `:110`). **There is no figure anywhere on the tab for the G in its name**, so the
Doorway's *"Search and answer engines, read against what Ostium Hydration sells"* is half-sourced.
*(Round two BROKEN 13. Nothing landed.)*

### 17. The market rows offer an affordance they do not have — `globals.css:668-669`

Eight rows that light to `--color-sunk` under the pointer, on a `<div>` with `cursor: auto`,
`tabIndex −1`, no href and no handler. And the hover tint is the **same colour as the bar track**, so
hovering a row deletes the thing the row is drawn against. *(Round two BROKEN 9. Nothing landed.)*

### 18. Dead space, still

Left Panel `What a scan costs`: card **365px**, content **131px** → **234px, 64% empty**, because
`auto-fit` matches it to the 317px Refusal panel. The gate: 428px. Every bar row: ≥284px.
Twelve cards in `repeat(auto-fill, minmax(268px, 1fr))` — India and Brazil fill four columns, the US and
South Africa put two cards in a four-column grid.

### 19. The two sections do not know about each other

The gap section is **1552px of a 3524px page — 44%** — and its first line is the row above it, written
out in prose. Row: `India · 4% · 2.0m`. Card: *"Read from 4% of 1,980,000 monthly searches, against a
median of 38%."* Same three numbers, 640px apart. And **nothing in the table says which four of the
eight markets produced a finding.**

### 20. `page.tsx:99` — arithmetic that cancels

`width: \`${m.visibility * 100 / 0.9 * 0.9}%\`` — `/0.9*0.9` is identity, a removed decision left in the
file, reading as if the bar were scaled to a 90% ceiling.

---

## PROPOSED

**What this tab should BECOME: it is a report about eight markets and it should be an instrument for
one.** Every change names the measurement it answers. Composition is taken from the references in
REFERENCES; nothing here is invented.

### P1 · THE WALL, AND THE SECOND WALL — the signature

**Answers:** BROKEN 5, 6, 12, 15, 19.

Round two's wall was right and it never landed: eight 22px dashes at 26px intervals become **one
continuous 2px ink rule** by giving each tick the row's own 13px padding (`top: -13, bottom: -13`), so
the eight meet and the median becomes a wall running the height of the list. The `title=` goes; the wall
is named **once**, in the header row, at the x where it starts.

**Round three adds the half that makes it a signature rather than a repair: a SECOND wall, hairline and
in `--color-ink-3`, at your own best market's value.**

```tsx
{/* ── THE TWO WALLS ─────────────────────────────────────────────────────
    The solid wall is the field: MEDIAN, 38%, and nothing on this page can
    move it — not a scan, not a hover, not a purchase.
    The hairline wall is YOU: ms[ms.length - 1].visibility, 65% in the UAE.
    Between them is the distance you have already travelled once.
    m.versus (house.ts:32) is finally the thing being drawn: it is computed
    on every market and read by nothing today.
    COMPOSITION · refero style 7a8c99db (19-86): the 1px rule as the page's
    structure rather than as decoration between rows. Ink is Pantara's. */}
```

Rendered: two verticals down an eight-row list. India's bar is not merely short of a median — it is
short of **you**, and the gap between the two walls is the same distance in every row, which is what
makes it readable as a claim rather than as a chart. Both values are already in the data; nothing is
invented.

### P2 · THE VOID, AND WHAT IT PRINTS

**Answers:** BROKEN 2, 6, 18, 19.

The distance from where a bar stops to where the solid wall stands is filled with a flat tint of the
market's own severity, and **the searches lost are printed inside it** — the absence becomes the object
with area, and the finding occupies the space it describes.

```tsx
{/* ── THE VOID · what is missing, drawn at the size it is ────────────────
    Elevation by flat surface step, never a shadow (DESIGN.md's Wise lock,
    SYSTEM-9 §②): the severity's own hue mixed into paper, so it sits below
    the bar in the surface ladder while carrying the same colour.
    COMPOSITION · refero style a0f473eb (Operate): a plotted field where the
    marks and the empty grid are one image, so absence has area. Its palette
    is NOT taken — Operate is pale green and this tab is jade. */}
{short && (
  <span aria-hidden style={{
    position: "absolute", left: `${m.visibility * 100}%`, right: `${100 - MEDIAN * 100}%`,
    top: 8, bottom: 8, background: `color-mix(in srgb, ${tint} 16%, var(--color-paper))`,
  }} />
)}
```

And the `%` label stops floating over the wall — **one line is the whole of BROKEN 6:**

```tsx
left: `calc(${Math.max(m.visibility, MEDIAN) * 100}% + 8px)`,
```

A short market's label sits past the wall; a market above the median sits past its own bar end as now.
No chip is needed, so `borderRadius: 4` goes with it and the tab's last non-token radius with it.

### P3 · THE ROW OPENS, AND THE SECOND SECTION FOLDS INTO IT

**Answers:** BROKEN 1, 17, 19 — and it is the largest structural change proposed.

The findings section is 44% of the page and its first line is the row above it. **So the market row
becomes the finding.** Eight rows; the four with a gap carry a disclosure; opening one shows the
headline, the `measure` sentence, the `lost` figure and the bricks, in place.

```tsx
{/* a real control, not a styled div: <button aria-expanded> so it is
    focusable, announced, and caught by walk rule 13 if it ever stops doing
    anything. Today the row lights under the pointer and does nothing —
    globals.css:669 — which is the fault commit c3442fb was named for.
    MOTION · `ui` 0.26s from motion.theme.ts for the disclosure; the panel's
    own arrival is `gentle` 0.58s. Count is bounded at 8. */}
```

⛔ **The trade, stated because it removes something:** the standalone gap list goes, and with it the
ability to scan four findings without touching a row. That is paid for by **the strip in P4**, which
puts all four findings on one line above the list, and by the row itself carrying a severity mark, so
which four markets produced a finding is visible in the table for the first time. Page height drops
from 3524 to roughly 1500 at 1440.

If the co-ordinating pass would rather not fold, the minimum is the other half of the same chain:
`.seo-row` becomes a `<Link>` to `/analyst?ask=…` seeded with the market and its own figures — the
Doorway already offers *"Ask it about a market"* as one undirected button, and there are eight
questions already written.

### P4 · THE STRIP — eight markets on one line, above the list

**Answers:** BROKEN 19, and it pays for P3.

```
IN 4% ▾  BR 11% ▾  US 36% ▾  ZA 37% ▾  ·  JP 50%  DE 63%  UK 65%  AE 65%   4 below the wall
```

**COMPOSITION · refero screen `692dc0f8-854f-4e61-b520-e0784704fbb0` (Kraken, Markets — image opened):**
a compact ticker strip carrying the same instruments as the table below it, above a dense table whose
every column header is itself a control. Taken: **the strip as a summary of the table's own rows**, the
sort caret living in the header, and right-aligned numerics with a signed delta. Not taken: its greys,
its 0px radius, its zebra rows, its red/green gain-loss semantics (confirm green is spoken for), its
eleven-rows-in-300px density.

The strip is one line at 1440 and scrolls horizontally in its own box at 390 — the one place on this tab
where horizontal scroll is correct, because it is a strip.

### P5 · THE ROW AT 390

**Answers:** BROKEN 5.

`globals.css` — **shared file, queued:**

```css
/* ── /seo · the market list ──────────────────────────────────────────────
   MEASURED 2026-09-17 at f793332: the inline template
   minmax(0,220px) minmax(0,1fr) 108px 96px gives the bar column 0px at 390
   and all eight bars vanish, on the one section named for the comparison it
   is drawing. The bar track is the only column here that may not collapse. */
.seo-grid { display: grid; grid-template-columns: minmax(0,104px) minmax(96px,1fr) 52px 48px;
            gap: 10px; align-items: center; }
@media (min-width: 720px) {
  .seo-grid { grid-template-columns: minmax(0,220px) minmax(240px,1fr) 108px 96px; gap: 16px; }
}
```

`104 + 96 + 52 + 48 + 30 = 330` inside the measured 354px box, giving the bar a real **96px** — enough
to separate 4% from 38% from 65%, and enough for both walls.

### P6 · THE REGION LINE FINALLY DOES SOMETHING — it groups, it does not repeat

**Answers:** BROKEN 19, and it overrules round two's P3.

Round two proposed deleting `m.region` and printing `of 2.0m searches` instead. **I disagree, and the
better answer came from a reference.** `m.region` is dead because nothing groups by it — so group by it.

**COMPOSITION · refero screen `9aba749f-03f8-4e41-a569-0a1c908cb6a8` (Enode, Vehicle capabilities —
image opened):** rows grouped under a bold group header that carries a count (*"Audi · 14
interventions"*). Taken: **the group header as a subtotal line.**

```
ASIA          2 markets · 2,285,000 searches · 27% of them find you
  India       4%  ▍…
  Japan      50%  ▍…
```

The region stops being a repeated word under eight names and becomes four subtotal rows a member can
actually act on — *"Asia is 2.3m searches and you are in 27% of them"* is a sentence the tab cannot say
today. The denominator round two wanted is in the group header, where it is said once instead of eight
times.

### P7 · SEO AND GEO BECOME TWO MARKS ON ONE TRACK

**Answers:** BROKEN 16.

```ts
export interface Market {
  …
  /** share of searches in this market that find you at all, 0–1 */
  visibility: number;
  /** ⛔ the G in the tab's name. Share of answer-engine responses in your
      categories that cite you at all, 0–1, or null where it was not read.
      The tab was called SEO & GEO and carried one number; answer engines
      appeared only inside two draft-job strings. A channel a tab is named
      for gets a figure or the name goes. */
  cited: number | null;
}
```

Drawn as a **hollow notch on the same track as the filled bar** — one wall, two values, so the reader
learns the row's grammar once and the distance between the two marks is the finding.

⛔ **And where `cited` is `null` the row draws a distinct grey ring and prints
`not read` — never `0%`.** That mark is taken from the Enode screen, where an unknown capability draws a
grey outline circle rather than an empty cell: *the honest empty is a mark, not a blank.* It is also
already this product's own rule (`SYSTEM-9.md` §⑤.4, and the tab's own third refusal panel), drawn for
the first time instead of written.

### P8 · EVERY CTA TAKES ITS `deep`, AND EVERY CTA GETS A DESTINATION

**Answers:** BROKEN 9, 10.

```tsx
/* SYSTEM-9 §② · `solid` fills, `deep` writes — and white ON a solid is the
   same fault with the tones swapped. MEASURED at f793332: all seven calls
   to action on this tab fail AA and five are under 3:1 — 2.11 (GR ×3),
   2.22 (DS), 2.36 (IT), 4.69 (RS ×2). On the deeps: 5.40, 5.52, 5.92, 9.48. */
<Link
  href={g.shape === "block" ? `/block/${g.id}` : `/brick/${d.code}`}
  className="seo-post"
  style={{ …, background: dh.deep, color: "#fff" }}
>{g.shape === "block" ? (ready ? "Start with this brick" : "Open the project") : `Post it at ${mfig(d.gbp)}`}</Link>
```

Both routes exist (`src/app/block/[id]/`, `src/app/brick/[code]/`). And at 390 the height goes 34 → 44.

### P9 · THE BLOCK GETS ITS ORDER DRAWN, AND THE SEED STOPS CONTRADICTING IT

**Answers:** BROKEN 8, and it is the functional half of INVENTION 2.

Today four bricks sit side by side in four different domain hues — lime, lime, grey, peach — so §AG8's
"4 bricks in order" renders as four unrelated jobs from four fields, and the order is carried only by an
11px line in an invalid custom property. The order is the one thing a block exists to keep, so it is the
one thing that should be impossible to miss.

**COMPOSITION · refero style `46156b44-5f16-42f5-8257-c921ba0385c5` (Uniswap Cup):** score blocks joined
by connector lines, with exactly one block carrying the accent as its ground to say which is live.
Taken: **the connector and the single lit block.** Not taken: its fuchsia, its 0px radius, its 8px grid,
its monospace headlines.

Rendered: the bricks lay out in `after` order joined by a 2px elbow; exactly one is lit — the first
whose every `after` is posted; a brick behind an unposted prerequisite is `--color-sunk` and its button
says what is true:

```tsx
const ready = d.after?.every((c) => postedByCode[c]) ?? true;
…
) : (
  <span style={{ fontSize: 11.5, fontWeight: 650, color: "var(--color-ink-2)" }}>
    waits on {d.after!.filter((c) => !postedByCode[c]).join(" and ")}
  </span>
)
```

And `house.ts:113-124`, **shared file, queued:**

```ts
/* §AG8 · A BRICK CANNOT BE IN THE MARKET BEFORE THE BRICK IT WAITS ON.
   `posted: chance(r, 0.25)` rolled independently per brick, so DR-0002,
   DR-0003, DR-0004 and DR-0007 rendered "Posted · it is in the Market"
   beside "after DR-0001" / "after DR-0005" while those were still drafts —
   four contradictions, each eighteen pixels tall, under a header claiming
   four bricks in order. */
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

### P10 · SEVERITY BECOMES DEPTH IN THE TAB'S OWN HUE

**Answers:** BROKEN 12.

```tsx
/* ── SEVERITY IS DEPTH IN THIS TAB'S OWN HUE, NOT A BORROWED STATE ───────
   --color-disputed means "the two sides disagree, money is frozen" and
   --color-delivered means "waiting on a person's tick" (palette.ts,
   STATE_MEANS). A market nobody can find you in is neither. And hue.solid
   was simultaneously the "this market is fine" bar and the "narrow gap"
   header — one colour, two opposite meanings, 400px apart, and on the
   rendered screen the two biggest objects on a jade tab were crimson.
   Three depths of one hue instead. SYSTEM-9 §③.1: a tab's ground is its
   one free variable, and this tab was not using its own. */
const SEVERITY = {
  wide:   { fill: "var(--color-brand-deep)", ink: "var(--color-oink)" },  // invisible
  open:   { fill: hue.deep,                  ink: "#fff" },               // behind
  narrow: { fill: hue.solid,                 ink: "#fff" },               // just behind
  past:   { fill: "var(--color-ink-3)",      ink: "#fff" },               // past the wall — it is not news
};
```

Measured: white on jade deep `#075347` = **8.97** against today's 4.02 on jade solid. `--color-oink` on
`--color-brand-deep` is far past AA. And the fourth row is the one that matters: **a market past the
wall stops being jade** and goes neutral, so the tab's own hue means one thing — *this is where the work
is* — and the eye lands on the four rows the page exists for.

The bar tint and the gap header take the same three steps, so a row and its finding are visibly the same
object for the first time.

### P11 · THE READ YOU CAN RUN, AND THE PRICE THAT POINTS AT A NUMBER

**Answers:** BROKEN 1, 13. Full chain in INVENTION 2.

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

And per row, inside P3's disclosure: **`Read India alone · 2 credits`**, where 2 is
`Math.ceil(PRICE.seoScan / MARKETS.length)` — derived from the one price constant, never a second
literal, so the tab and the flow canvas can never quote different numbers.

The left Panel is 234px of air (BROKEN 18); this is what belongs in it, together with what this month's
reads have cost, so the two panels balance on content rather than on `auto-fit`.

### P12 · THE GATE SHOWS THE INSTRUMENT IT REFUSES

**Answers:** BROKEN — the gate's 428px of empty paper at 1440 and 276px at 390.

**COMPOSITION · refero screen `6242a54e-98c1-4fe9-98b9-723c07331f06` (SAVEE, "Premium only"):** the
locked notice sits **over the member's own real surface**, not instead of it.

Pantara cannot blur a fabricated dataset without breaking its own honesty rule, so it does the honest
version: **the gate renders the eight-row list at rest underneath, with every figure replaced by the
refusal rather than dimmed** — the wall in place, the row names in place, and where `4%` would be, the
clause: *"not on your plan"*. You see the instrument and not the reading. `SYSTEM-9.md` §⑤.4 and the
standing rule that *a wall is a condition on the READ*, drawn instead of captioned. That fills 428px
with the only thing that belongs in it.

### P13 · SMALL, EXACT

- `page.tsx:99` — delete `/ 0.9 * 0.9`.
- `page.tsx:110` — `borderRadius: 4` goes with P2. Last non-token radius on the tab.
- `page.tsx:145`, `:176` — the two chip families lose `--r-pill` for `--r-xs`; neither is interactive.
  `:176`'s `--color-brand-deep` goes with it — it is the only ink-violet object on a jade tab.
- `page.tsx:102` — the `title=` attribute goes with P1. It is invisible on touch, ~1s delayed, and
  unstyleable; the wall is labelled once in the header instead of eight times invisibly.
- `page.tsx:116` — the trend cell prints its unit: `▲ 0.3 pt` and `−1 pt on 1,980,000` (BROKEN 3).
- `page.tsx:57` — the Doorway figure becomes `3.8m` under *"monthly searches you never appear in"*, or
  keeps `872k` under *"searches a month you are short of the median"*. Either, not the current pair
  (BROKEN 2).
- `house.ts:97` — `slice(0, 4)` → `filter((m) => m.visibility < MEDIAN)`; `:99`'s `: 0.04` branch
  deleted, because with the filter it is unreachable and while it is reachable it fabricates (BROKEN 4).
- `house.ts` prices scale with the gap they close: `Math.min(1.7, Math.max(0.45, lost / 420_000))`, and
  the card prints `priced against 673k searches` — so £18,000 cannot sit under 880 (BROKEN 14).
- `globals.css:669` — the `.seo-row:hover` tint must not be `--color-sunk`, because that is the track's
  own colour and the hover currently deletes the bar's background.

---

## REFERENCES

⚑ **The one line the brief asks for: I have `search-motion-source` and it returns `motion://` URIs, but
I have no tool that resolves a `motion://` URI into source** — no `resources/read` is exposed to me
(I searched the deferred-tool list; the nearest matches are `WebFetch` and `originkit`, neither of which
resolves `motion://`). **So the URIs below are named exactly and the co-ordinating pass resolves them.
No timing, easing or curve below is invented: every one is resolved by name from `motion.theme.ts` or
left for the writer to pull.**

⚑ **And the disclosure the Motion server requires:** matching Motion+ examples exist whose source was
not returned to me — **Number trend** (https://examples.motion.dev/react/number-trend), **Number
counter** (…/number-counter), **Number formatting** (…/number-formatting), **Engagement stats**
(…/number-engagement-stats), **Radix: Slider with AnimateNumber** (…/number-radix-slider), **Line graph**
(…/line-graph), **Follow pointer with spring** (…/follow-pointer-with-spring). Those demo pages are
public. Full source is a Motion+ benefit (https://motion.dev/plus — a one-time payment, not a
subscription), and Motion+ members get it through the Motion+ MCP server. `motion-plus@2.12.0` is
already in `package.json`, so `AnimateNumber` is installed in this repo.

### refero — screens, both images opened

| id | what it is | what it supplies | what is NOT taken |
|---|---|---|---|
| **`692dc0f8-854f-4e61-b520-e0784704fbb0`** | **Kraken · Markets.** A ticker strip of the same instruments above a ten-column table; `#` and a star column; every header a sort control with a direction caret; two delta columns, absolute and proportional; filter dropdowns; pagination | **P4 (the strip), P3 (the header as a control), BROKEN 3's fix (two delta columns, each with its unit).** ⛔ **This is the reference FURTHEST from what this tab looks like** (`BRIEF-4.md` §T): it is a live instrument at eleven rows per 300px where the tab is a 663px doorway above eight 65px rows with no control at all — and it is literally a markets table, so the composition transfers without translation | its greys, its 0px radius, its zebra striping, its red/green gain-loss semantics (confirm green is spoken for in this product), its coin glyphs, its density |
| **`9aba749f-03f8-4e41-a569-0a1c908cb6a8`** | **Enode · Vehicle capabilities.** A near-white capability matrix; rows grouped under a bold header carrying a count; every cell a small labelled status token — a coloured dash plus a word, a ring plus a numeral, a tick — **and a distinct grey outline where a value is unknown** | **P6 (the group header as a subtotal, which gives `m.region` a job instead of deleting it) and P7 (`cited: null` draws a grey ring and prints `not read`, never `0%`).** Status is a mark *and* a word, never a colour alone | its olive accent, its 0px radius, its sidebar, its CSV affordance |
| `6242a54e-98c1-4fe9-98b9-723c07331f06` | **SAVEE, "Premium only."** The locked notice over the member's own real boards | **P12.** The mechanism is *the locked thing is visible behind the lock* | the blur and the dimming overlay — Pantara has no shadow and cannot honestly blur a fabricated dataset, so the worked example renders at rest with its figures replaced by the clause |

### refero — styles

| id | what it is | what it supplies | what is NOT taken |
|---|---|---|---|
| `7a8c99db` | **19–86** — *"crisp 1px horizontal rules, tight tabular alignment, a full-width list structure"* | **P1.** The rule as the page's structure, not decoration between rows | its pure black on white, 0px radius, 490px display, single 400 weight, achromatic palette |
| `46156b44` | **Uniswap Cup** — *"score blocks aligned vertically, connected by a line… the active block uses the accent for background to signify prominence"* | **P9.** The connector and the single lit block | its fuchsia, 0px radius, `#f2f2f2` canvas, 8px density, monospace headlines |
| `a0f473eb` | **Operate** — *"a dense, abstract data landscape… all floating inside the grid"*, *"elevation through inset borders, never shadow"* | **P2.** A field where the plotted marks and the empty grid are one image, so absence has area | ⛔ **its palette above all** — Operate is pale green and this tab is jade. Also its 12px radius, its inset shadows, its three custom faces |
| `99be9294` | **Album Colors** — the `SYSTEM-9.md` §① lock | re-read to test P10: severity as depth in the tab's own hue is *one free variable*, which is what the lock permits. P10 would be illegal if it added a fourth colour — it removes two | — |

**Searched and REJECTED, with the reason, because a rejected reference is a decision:**
**`8ac461ad` Gt-planar** — *"void-black canvas, thin hairline borders, small boxed labels, command-line
instrumentation, 0px radius"*. Opened in full and it is the single furthest style from this product in
the whole search. Rejected: its entire mechanism is **1px white borders on black as the definition of an
interactive element**, and this product forbids both the canvas and the border-as-affordance (elevation
is a surface step). Taking its composition without its borders leaves nothing. ·
**`980966ef` Mode, `0528b40d` Cron, `11d3e58a` Linear Changelog** — all dark command-centres, and this
product is paper. · **`cde2f25f` ldd** — cream canvas and a terminal display face, tempting for a
figures tab, rejected because it would introduce a fourth face. · **`8ae30fcd` Mapbox / `48165b3b` Felt
/ `648569b5` PamPam** — round two already recorded that `Cartogram.tsx` argues the opposite case for this
product and that reusing it would put two tabs on one object (`walk` rule 11). Not re-derived.

### Motion+ — exact URIs, unresolved

| mechanism | URI | where it goes |
|---|---|---|
| a figure counting to its value | `motion://docs/react/react-animate-number` | INVENTION 1 — the `%` rides its bar; the void's figure counts the other way |
| the counter examples | `motion://examples/react/number-counter` (A) · `motion://examples/react/number-formatting` (A) · `motion://examples/react/number-engagement-stats` (**S**) | `number-engagement-stats` is the closest shape to a row: figures animating beside a bar, at MotionScore S |
| spin direction carrying sign | `motion://examples/react/number-trend` (A) — the `trend` prop | BROKEN 3's fix: ▲ and ▼ spin in opposite directions, so the trend column stops being a caption |
| a line drawn end to end | `motion://docs/react/react-svg-animation` (`pathLength`) | P9's connector. Already the cited source of `grow-x` at `globals.css:761` |
| an annotation reading a value under the pointer | `motion://examples/react/line-graph` (B, uses `Cursor` + `AnimateNumber`) · `motion://docs/react/cursor` · `motion://examples/react/follow-pointer-with-spring` (A) | P3 — the row's hover becomes a reading rather than a tint |
| something mounting / unmounting | `motion://examples/react/exit-animation` (**S**) | P3's disclosure, and the scan's result replacing the old row |
| many things off one clock | `motion://docs/react/react-use-time` | one driver for eight bars, never eight (SYSTEM-9 §④ rule 3) |
| a figure churning to settle | `motion://docs/react/react-scramble-text` | the scan running, over the figures it is about to replace |
| a strip that scrolls forever | `motion://docs/react/react-ticker` | P4's strip at 390 — **never a hand-rolled marquee** (SYSTEM-9 §④) |
| the arrival spring | `--spring-arrive`, `globals.css:120`, generated by Motion+ `generate-css-easing` at 0.4s / bounce 0.18 | already in the build; INVENTION 1 uses it rather than a new curve |

**Durations resolved by name from `motion.theme.ts` only:** `snap` 0.14s (a chip, a sort caret) ·
`ui` 0.26s (P3's disclosure, P9's connector) · `gentle` 0.58s (the list arriving) · `lively` 0.24s
(**only** where the news is good — a market crossing the wall upward) · `ambient` 1.9s unused here;
nothing on this tab should breathe. Stagger `tight` 0.026 for eight rows.

---

## SIGNATURE

> ## **TWO WALLS, AND THE VOIDS BETWEEN THEM.**

**One continuous 2px ink rule floor-to-ceiling at 38% — the field. A hairline rule at 65% — you, at your
best. Eight bars growing from the left toward them. The bars that do not reach the first wall leave a
void: a flat panel of the market's own severity filling the exact distance between where the bar stops
and where the wall stands, with the searches lost printed inside it.**

Markets past the wall have no void, print nothing, and go neutral grey — they are not news. The eye
reads one object: **a wall with four bites taken out of it, the biggest at the top, and a second line
saying the distance has already been travelled once.**

**The claim it draws:** *there is a line, you are on one side of it, and the size of the failure is the
size of the hole.* And then the second wall makes it an argument rather than a verdict: *you cleared it
in the United Arab Emirates.*

It exists nowhere else in this product because no other tab's subject is an absence. My Work draws what
you hold; the Race draws where you stand on a ladder; the Consensus draws what a price is; the Network
draws who reaches whom. **This tab is the only one whose subject is a thing that is not there — and it
is currently drawing that absence as empty paper: 284px minimum on every row at 1440, and 100% of the
column at 390.**

It is recognisable from across a room: two verticals and a column of coloured stubs pointing at them,
with numbers living in the gaps. **It is legible at rest with no motion at all** — the walls are
backgrounds, the voids are backgrounds, the figures are text — which is the only way it can answer
BROKEN 11 rather than inherit it.

---

## TWO INVENTIONS

*(Composition and choice are mine; every raw shape, timing and easing is sourced in REFERENCES.)*

### VISUAL / MOTION — **the two figures that converge on the wall**

**Bound to:** `m.visibility` against `MEDIAN`, per row. Nothing else. **Reverse it** by deleting the
`AnimateNumber` wrapper at `page.tsx:107`: the figures go back to static text and the bar keeps
`grow-x`. Nothing else depends on it.

**What moves.** The bar grows left to right on the existing `grow-x` keyframe — 8 elements, fixed count,
one `useTime` driver. Riding its right edge the percentage counts **0 → 4%**. Inside the void the
lost-searches figure counts the other way, **872k → 673k** — the market's own share of the total the
Doorway prints. Both land on the frame the bar lands.

**What never moves.** The solid wall. It is at 38% at 0ms and at 38% forever: not a scan, not a hover,
not a purchase can move it. That is the point of drawing it as a wall.

**Why it is not decoration** (SYSTEM-9 §④ rule 2). Played backwards it reads as *a market retreating
from the median and a void opening* — which is exactly the ▼ month-on-month state that `page.tsx:116`
currently writes as an arrow with no unit (BROKEN 3). **Same mechanism, reversed, opposite meaning**, so
the trend column stops being a caption and becomes the animation: a market that fell this month plays
the void opening; one that rose plays it closing, at `lively` 0.24s — the one token allowed to overshoot
and the one reserved for good news.

**It fixes the fault it replaces.** Today the `%` is final while its bar is at 53.8% of its own value,
for 644ms (BROKEN 11). Here the figure **cannot** be final before the bar is, because it is the same
animation.

**Sourced from:** `AnimateNumber` — `motion://docs/react/react-animate-number`; the `trend` prop from
`motion://examples/react/number-trend`; the figure-beside-a-bar shape from
`motion://examples/react/number-engagement-stats` (MotionScore S); the bar's keyframe unchanged at
`globals.css:768`, itself sourced to `motion://docs/react/react-svg-animation`; one clock from
`motion://docs/react/react-use-time`; composition from refero `7a8c99db` (the rule as structure) and
`a0f473eb` (absence with area); `gentle` 0.58s and `lively` 0.24s by name from `motion.theme.ts`.

### FUNCTIONAL — **the read you can run, and the diff it returns**

**Bound to:** `PRICE.seoScan` and `creditsOf()`. **Reverse it** by deleting `runRead` and the control at
`page.tsx:224`; the panel returns to a price list. The seed's previous-read column is additive and
nothing else reads it.

Nobody asked for it, and it is the thing a member paying £320 a month would actually use.

**The fault it starts from is measured:** the page prints *"A full read of every market is 12 credits …
You have 189 left"* and contains **zero buttons**. It is a price list for a control that does not exist,
and the only thing that can spend those credits lives on a different tab.

**The mechanism.** A `Read every market now · 12 credits` control, and `Read India alone · 2 credits`
inside each row. It debits `creditsOf()` and — this is the invention — **it does not return a table. It
returns a diff.** The previous read's figures are kept, so what comes back is:

> *India **4% → 3%**, down 1 point on 1,980,000 searches. **19,800 more searches you now miss.**
> Japan **48% → 50%**, and it crossed the wall: the finding the Analyst wrote for Japan is withdrawn.
> Six markets did not move. 12 credits spent, 177 left.*

**Every clause names the number it was read from**, which is the rule this tab already states in its own
subheading and currently applies only to the gaps.

**The chain, followed through as Lens 4 demands.**
1. A market crossing the wall **downward** writes a finding, which writes drafts. Nothing new is
   invented; the whole pipeline is `house.ts:93-142`.
2. A market crossing **upward withdraws** its finding and says so, and any of its bricks already in the
   Market are flagged rather than silently orphaned. ⛔ **This half exists nowhere in the product:
   findings are only ever created.**
3. A withdrawn finding whose bricks are posted asks the question the product currently never asks:
   *"Brazil crossed the wall. Three jobs are live in the Market for a gap that closed. Keep them, or
   return them?"* — and `returned` is already a brick state in `palette.ts` with its own hue and its own
   sentence, *"Handed back to the market"*.
4. The scheduled version of the same button already exists: `house.ts:167`, `kind: "read-seo"`, cost
   `PRICE.seoScan`, on the flow *"Where we are invisible, post the work"*. **The button and the flow
   step become one function**, so the price on this tab and the price in the flow canvas can never
   drift.

**Reversed**, it is the opposite report: run the diff against your **best** market instead of the median
and it answers *"what you are doing in the UAE that you are not doing in India"* — which is the question
the Doorway's `Ask it about a market` link asks and does not answer, and it is what P1's second wall
draws.

⛔ **It invents no figure.** Every number in the diff is a difference between two numbers already in the
record, and a market with no previous read prints the refusal rather than a delta: *"first read; there
is nothing to compare it to."*

---

## PROPOSED — shared

Five. Each with the measurement behind it. None made here.

### 1 · ⛔ `scripts/contrast.mjs` UNDER-REPORTS EVERY TRANSLUCENT FILL AND EVERY TRANSLUCENT TEXT

**This is the most useful thing I found, and I only found it by cross-checking my own numbers against
the lens that landed at `f793332` while I worked.** The lens is right about the two traps its own
header comment names — `color(srgb …)` channels and positioned-sibling fills — and I hit both
independently before I read it. It has two more.

**`contrast.mjs:58-62`:**
```js
const painted = (node) => {
  const c = getComputedStyle(node).backgroundColor;
  const a = c.match(/[\d.]+/g);
  return a && (a.length < 4 || +a[3] > 0.75) ? c : null;
};
```
⛔ **Any background with alpha ≤ 0.75 is treated as absent**, and the walk continues to the ancestor. A
chip painted `rgba(255,255,255,.22)` over a coloured band is scored against the band.

**`contrast.mjs:89`:** `lum(cs.color)` reads the text colour's RGB and **ignores its alpha entirely**, so
`rgba(255,255,255,.78)` is scored as pure white.

Both make the lens report a ratio **higher** than reality. Measured on this tab, the two implementations
side by side:

| string | `contrast.mjs` | composited truth | cause |
|---|---|---|---|
| `found on its own` | 4.02 | **3.43** | the `rgba(255,255,255,.22)` chip is dropped |
| `£320 a month` (/seo) | 4.02 | **3.13** | text alpha .8 ignored |
| `read from the record, live` | 4.02 | **3.05** | text alpha .78 ignored |
| `1w` `6d` | **not reported at all** | **3.62** | text alpha .85 ignored → scores 4.52 on crimson and passes |

Both are one-line fixes: composite a translucent background onto what is under it instead of discarding
it, and composite the text colour onto its resolved ground before taking luminance. **Until they land,
every `rgba(255,255,255,.x)` chip and every faded-white line in the product is invisible to the lens**,
and the product has a lot of both.

⚑ And a third, smaller: `if (el.children.length) continue;` skips any element with mixed content, so a
`<span>Read from <b>4%</b> of…</span>` is never scored.

### 2 · ⛔ `--room-ink-2` / `--room-ink-3` STILL HAVE NO `:root` FALLBACK

Measured at `f793332`: `getPropertyValue('--room-ink-2')` at `:root` → **empty**. Round two proposed one
line and it did not land. A tinted card that is not a `<Room>` or a `<Panel>` inherits nothing, the
declaration is invalid at computed-value time, and `color` silently falls back to `inherit` — painting
secondary text in the **primary** ink. On this tab that is seven of twelve cards, including the
dependency chain a block exists to keep.

```css
:root { --room-ink-2: var(--color-ink-2); --room-ink-3: var(--color-ink-3); }
```

One line turns a silent failure into a mild one, everywhere. ⚑ And `walk` should fail any
`var(--room-ink-*)` used outside a `<Room>`/`<Panel>` subtree — the fallback makes the failure survivable,
a rule makes it findable.

### 3 · ⛔ `SYSTEM-9.md` §② SAYS `solid` FILLS AND `deep` WRITES, AND IS SILENT ON WHITE *ON* A SOLID — WHICH IS WHERE EVERY BAD RATIO ON THIS TAB NOW IS

Round two raised this and it did not land. **The evidence is now much sharper: after two rounds of
contrast work, the only strings under 3:1 on this entire tab are its seven call-to-action buttons, and
all seven are white on a `solid`.** Measured white-on-solid across the twelve domain hues:
GR 2.11 · TK 2.15 · DS 2.22 · IT 2.36 · CP 2.60 · IN 2.95 all fail 3:1; PR 4.55, SC 4.52, RS 4.69,
CM 4.82, FE 5.15, LE 9.58 pass 3 and only LE clears 4.5.

Propose a third clause: **a `solid` may be a fill under white only where white clears 4.5:1 on it; every
other hue takes `deep` as the fill.** White on their deeps measures 5.40–9.48.

⛔ And a half-measure does not work: white at **.92** on jade solid measures **3.66**, still under AA.
The Doorway's doctrine strip wants `hue.deep`, not more alpha.

### 4 · THE RADIUS GRAMMAR HAS NO ROW FOR A TRACK

§② says *"Nothing that is not interactive is ever a pill."* 22 of this tab's 34 pills are not
interactive and 16 of those are bar tracks and fills, where `9999px` is obviously right — a capsule is
what a bar is. Propose a sixth row: **`9999px` on a non-interactive element is legal for a TRACK or a
BAR and for nothing else**, and every chip that is not a control drops to `--r-xs`. Otherwise the rule
is broken 22 times on one tab and everyone learns to ignore it.

### 5 · ⛔ §④ RULE 1 AND THE SHIPPED MOUNT PATTERN CONTRADICT EACH OTHER, AND IT IS NOW MEASURED AT FULL SEVERITY

*"AT REST IT IS FINISHED. No element renders a start value."* Measured on the first painted frame of
`/seo?preview=1` at `f793332`: **every row, every gap card and every bar at its start value — the whole
content of the tab, invisible.** Cause is `animation-fill-mode: backwards` in the shared `.grow-x`,
`.grow-y` and `.seo-row/.seo-gap` rules, and therefore in most of the product. `globals.css:766` claims
the opposite in a comment.

**Decide once**, because twenty tabs will otherwise each re-litigate it: either a mount animation is
exempt and §④ says so in one sentence, or `backwards` comes off the shared rules. Note `at-rest.mjs`
check A reads the served HTML, which is correct and is why nothing currently catches this.

⚑ And one thing is not optional either way: **a figure may not be final while the bar it describes is
not.** For 644ms this tab prints `65%` beside a bar drawing 54%.

### 6 · THE DOORWAY CLAMP REACHED ONE ARCHETYPE OF THREE

`Doorway.tsx:88` clamps `ask` to `clamp(360px, 62svh, 560px)`. `StateDoor` and `DoctrineDoor` still carry
`calc(100dvh - var(--topbar) - 220px)`. Measured at `f793332`: `/seo` is `doctrine`, its door is
**663px** in a 900px viewport and its first market row is at **y 981** — unchanged from round two, to
the pixel. Every `doctrine` and `state` surface in the product is in the same position. One clamp,
copied twice.
