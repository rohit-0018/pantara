# wire — round 3

Read first: `notes/ROUND-3-AGENT.md`, `BRIEF-9.md`, `SYSTEM-9.md`, `ROUTES.md`, `DESIGN.md`, `CLAUDE.md`,
`notes/round-2/wire.md`. Measured on the running dev server at `http://localhost:3300/wire` with
Playwright driven from a script in the scratchpad (not the shared MCP browser — twenty-one agents are on
one server), at **1440×900** and **390×844**, on 2026-09-17. **Nothing in the tree was changed.**

⛔ **ONE SOURCE IS PARTLY UNREACHABLE AND I AM SAYING SO RATHER THAN FILLING THE GAP.** I have
`mcp__motion-plus__search-motion-source`, and it answered — but **this agent has no `ReadMcpResourceTool`**
(checked twice through `ToolSearch`), so the `motion://` URIs it returns resolve to nothing I can read.
Every URI is named exactly in REFERENCES for the co-ordinating pass to resolve. I did **not** paraphrase
an example I could not read. What I did instead: read the real installed package,
`node_modules/motion-plus` (`@motionplus/core@2.12.0`), and cite `dist/react-entry.d.ts` by line for
every prop I use. refero was fully reachable; three styles and one screen image were opened in full.

---

## ⓪ ROUND TWO'S LEDGER — TWO OF TWELVE CLOSED, AND THE NOTE I WAS HANDED IS WRONG ABOUT THE REST

I was told round two's faults are fixed. **Measured, two of the twelve are.** This matters more than any
new finding, because the next round will be told the same thing.

| r2 | fault | state today | evidence |
|---|---|---|---|
| 1 | flank does not follow you down | ✅ **CLOSED** | `globals.css:791` · pins at `top:74` from scrollY 299 to the end; 812px visible at every sample |
| 2 | composer button had no handler | ✅ **CLOSED** | `Composer.tsx:168–175` · typed one line, clicked, `article` 42 → 43, zero console errors |
| 3 | flank deleted below 1100px | ⚠️ **HALF** — `display:none` is gone, but see BROKEN 1: it now sits at **y = 11 677 of a 12 901px page** |
| 4 | reply count opens no replies | ❌ **OPEN** · `PostCard.tsx:138` | clicked the count on the one post that has one: a compose box opened, the reply itself never rendered; count stayed `1` after sending |
| 5 | fabricated "seen" figure | ❌ **OPEN** · `PostCard.tsx:154` | still `p.replies * 37 + p.post.likes.length * 11 + 42` |
| 6a | tape delta is job-to-job | ❌ **OPEN** · `wire.ts:125` | still `▼81.2 ▼49.2 ▼66.7 ▼69.0 ▼89.0 ▼91.6 ▲295.0 ▲150.8 ▲143.5` |
| 6b | confirm green spent on "up" | ❌ **OPEN** · `Ticker.tsx:49` | computed `rgb(18,183,106)` on six of twelve tape items |
| 7 | brick card has no field colour | ❌ **OPEN** · `PostCard.tsx:348,353` | stripe is `--color-seal`/`--color-ink-4`, chip is `--color-sunk`; `BlockAttachment.tsx:316` three lines away uses `DOMAIN_HUE[...].solid` |
| 8 | `borderRadius: 0` on a control | ❌ **OPEN** · `Composer.tsx:161` | audience `<select>` |
| 9 | 21 dead imports in the route | ❌ **OPEN** · `page.tsx:4,8,10,14,17,18,19,21,22` | plus `chartDomains` (`:101`) still computed and never rendered |
| 10 | duplicate seed copy | ❌ **OPEN AND FAR WORSE THAN REPORTED** | see BROKEN 2 — **21 of 42 posts** |
| 11 | flank ~160 tab stops from the top | ❌ **OPEN, AND WORSE** | measured **261 of 274** stops at 1440; **251 of 264** at 390 |
| 12 | Hot bricks is not hot | ❌ **OPEN** | see BROKEN 5 |

**Round two's ten shared requests: one landed.** `S1` (the ink ramp) is genuinely fixed — `ink-4` and
`ink-3` no longer appear anywhere in my sub-AA list, and round two's "40 sub-AA nodes" is now 36, none of
them `ink-*`. `S2`–`S7` are untouched; `S2` in particular is re-raised below with a stronger case.

---

## ① MEASURED

### 1440 × 900, at rest

| | |
|---|---|
| HTTP | `/wire` **200** · `?lens=following` 200 · `?lens=trending` 200 · `?lens=global` 200 · `?lens=nonsense` **200, silently serves Everything** |
| document height | **10 295px** · viewport 900 · `overflow-x` **0** |
| `<main>` | 1356 × 10 235 at x=84 |
| `.wire` | 1300 × 9 982 at x=112 · `grid-template-columns: 620px 330px` · gap 22 · `justify-content:center` |
| feed `<section>` | 620 × 9 982 at **x=276** |
| `.wire-flank` | 330 × **812** at x=918 · `position: sticky` · `top: 74px` · `max-height: 812px` · `overflow-y: auto` · **`scrollHeight` 1 144** |
| the tape | 1300 × 44 at **x=112** — 1300 wide above two columns that occupy 972 and start 164px to its right |
| dead margin | **164px each side** (1356 − 972 − 2×… ), unchanged from round two |
| sticky chrome | topbar 60 + page header 81 = **141px = 15.7%** of the viewport, permanently |
| content | 42 `<article>` · 160 `<button>` · 115 `<a>` · 202 `<svg>` · 2 784 nodes |
| console / page errors | **none**, at rest and through every interaction I drove |

### The flank now pins — verified at eight scroll positions

| scrollY | flank top | visible px | inner scrollTop |
|---:|---:|---:|---:|
| 0 | 233 | 667 | 0 |
| 133 | 100 | 800 | 0 |
| 299 → 2 247 | **74** (pinned) | **812** | **0** |

The named fault is genuinely gone. **A new one arrived with the fix:** `scrollHeight` 1 144 against
`clientHeight` 812 means **332px of the column is behind an inner scroll**, and `.noscroll` sets
`scrollbar-width: none`, so nothing on screen says so. Panel offsets inside the flank: Breaking 0–128,
Hot bricks 142–369, Worth following 383–680, **Notifications 694–1 144**. At 1440×900 you see **118px of
a 450px Notifications panel** and the affordance to reach the rest is invisible.

### 390 × 844

| | |
|---|---|
| document height | **12 901px** · `overflow-x` **0** |
| `.wire` | one 362px column at ≤1100px |
| `.wire-flank` | `position: static`, **`top` of the flank = y 11 677 → 90.5% of the way down the document**. You must scroll **10 933px** to see the first pixel of it. At every sample from scrollY 0 to 1 936 its visible height is **0**. |
| sticky chrome | topbar 60 + header **127** = **187px = 22.2% of the viewport** before a post |
| h1 | 26px, 221px wide |
| lens row | scroller 358 wide, `scrollWidth` **455**, `scrollLeft` **0** — the **active** lens ("Everything") spans x 296→441 and is **clipped by 67px** at rest, and nothing scrolls it into view |
| tap targets | **226 controls under 24×24 at BOTH widths** |

### The four primary actions on every post are 16 × 16

| control | size | count |
|---|---|---:|
| `quote` | **16 × 16** | 42 |
| `reply` (no count) | **16 × 16** | 40 |
| `offer to fill` | **16 × 16** | 20 |
| `Like this` | **24 × 12** / 31 × 12 | 39 |

WCAG 2.2 AA §2.5.8 floor is 24 × 24; iOS HIG is 44 × 44. **`walk` rule 5 cannot see any of them** —
`scripts/walk.mjs:223–225` only counts a `<button>` as a control when it paints a background or a border
(`styledAsControl`), and `PostCard.tsx:293–303` renders a transparent `<svg>` button. The rule and the
fault have coexisted for three rounds.

### Contrast — recomputed from each element's own painted stack

Ancestors walked the way the browser paints, alpha composited, `color-mix` handled. **36 sub-AA text
nodes at 1440, in 13 distinct colour/ground/size combinations.** The `ink-3`/`ink-4` debt round two
reported is gone. What is left is the Wire's own:

| n | ratio | what it is | where |
|--:|---:|---|---|
| 12 | **4.14 : 1** | `--color-oink-3` `#7d7095` at 9.5px on `--color-brand-deep` `#160c27` | every brick code in the tape, `Ticker.tsx:52` |
| 5 | **3.31 : 1** | `--color-brand` at 13px/650 | the house author name on Pantara's posts |
| 3 | **3.31 : 1** | `--color-brand` at 11px/600 | the like tally when you have liked |
| 2 | **3.31 : 1** | white on `--color-brand` at 13px/700 | the "Say something" CTA, `Composer.tsx:81` |
| 1 | **2.60 : 1** | `#c79a18` (CP `solid`) at **14px / 800** on white | ⛔ **the Hot-bricks mention figure, `WireFlank.tsx:80`** |
| 2 | **2.15 : 1** | white on TK `solid` `#f0a020` at 135.9px | the post image letters, `PostCard.tsx:129` |
| 2 | **2.36 : 1** | white on IT `solid` `#31b4ee` | same |
| 2 | **2.60 : 1** | white on CP `solid` `#c79a18` | same |

⛔ `WireFlank.tsx:80` passes `r.hue`, which `page.tsx:87` sets to `DOMAIN_HUE[b.domain].solid`, **as a
text colour**. That is `SYSTEM-9.md` §② verbatim — *"`solid` fills. `deep` writes."* — broken on the one
figure the panel exists to show. And `walk` rule 17 cannot see it either: `scripts/walk.mjs:128` scopes
the whole contrast rule to `el.closest(".rail, header")`. The 135.9px image letters are *large* text, so
their floor is 3:1, and 2.15 / 2.36 / 2.60 all fail even that.

### Radius

Every non-zero computed radius at 1440:
`1px ×42 · 2px ×42 · 3px ×68 · 5px ×1 · 10px ×43 · 14px ×36 · 20px ×5 · 40px ×1 · 9999px ×29`

Restricted to controls that actually paint something (a background or a border):

| control | radius | should be |
|---|---|---|
| lens tabs ×3 (`page.tsx:128`) | **10px** | `--r-pill` |
| Hot-window buttons ×3 (`WireFlank.tsx:42`) | **10px** | `--r-pill` |
| "Say something" CTA (`Composer.tsx:81`) | **10px** | `--r-pill` |
| audience `<select>` (`Composer.tsx:161`) | **0px** | a radius that exists |
| object `<select>` (`Composer.tsx:118`) | 9999px | ✅ fixed since round two |

**29 pills on the whole route, and not one of them is a control a member reaches for.** They are avatar
frames, dots and the `.tape-pulse`. Every 9999px on `/wire` marks something you cannot act on, and every
control you can act on is 10px or 0. That is the radius grammar exactly inverted.

### The tape — twelve prints, and what they say

`▲5.5 · ▼81.2 · ▼49.2 · ▼66.7 · ▲295.0 · ▼69.0 · ▼89.0 · ▼91.6 · ▲10.8 · ▲150.8 · ▲143.5 · ▲90.7`

Nine of twelve moves exceed ±49%. Six print in **confirm green**. Cause unchanged at `wire.ts:125`:
`prev` is *the previous settled job in the same domain*, so a £4.6k job after a £55k job prints −91.6%.
Two jobs are not two prints of one instrument.

### The feed — and this is the round's central measurement

| | |
|---|---:|
| rendered | 42 of 112 (`page.tsx:50`), **no next page, no "load more", no infinite scroll** |
| posts carrying a job | 23 · a project 3 · a chart 1 |
| **posts carrying nothing at all** | **15 of 42** |
| job codes inside post prose, all 42 bodies | **5** |
| `@handles` inside post prose, all 42 bodies | **0** |
| post heights | min 111 · median **236** · max 401 |
| **posts whose body is a verbatim copy of another post's** | **21 of 42** |
| lens counts | Following 72 · Trending 112 · Everything 112 — and all three render 42 |
| Trending order | 27, 26, 25, 24, 23, 22, 22, 22, 20, 20 — ✅ correct, no time in the rank |

### The ages of the 42 posts, in order

`4m · 7h · 1d×5 · 2d×5 · 3d×5 · 4d×6 · 5d×7 · 6d×7 · 1w×3`

⛔ **The tab is called "What just happened". Two of its forty-two posts are from today. The median post
is four days old, and there is no date boundary anywhere in 9 982px of column.**

### Breaking

`breaking()` slices to eight (`wire.ts:215`). It returns **three**, and I clicked every dot to read them:

`£68k settled on CP-0115 — 4d` · `£111k went back to the market — 5d` · `£60k settled on TK-0297 — 1w`

A panel headed **Breaking**, with a pulsing live dot (`WireFlank.tsx:112`), rotating every 5.2s
(`:100`), whose freshest item is **four days old** and which has **three** items to rotate between.

### Hot bricks — the three-window control, driven

| window | rows returned | top row |
|---|---:|---|
| 15 min | **1** | FE-0129 · **1 mention** |
| 4 hours | **1** | FE-0129 · **1 mention** — byte-identical to 15 min |
| 24 hours | **2** | FE-0129 · 1 mention, then CP-0185 · 1 mention |

Three buttons, three paragraphs of copy explaining why there are three windows, and the extreme ends of
the control differ by **one row**. Every row reads "1 mention". The panel calls itself *most referenced*.

### Keyboard

274 focusable elements at 1440. **The first element inside `.wire-flank` is tab stop 261.** At 390 it is
stop 251 of 264. The `<aside>` is after all 42 posts in DOM order (`page.tsx:184`).

### What the platform actually holds — measured off `/consensus/prices`, 200

`CP median of 87 · SC 67 · TK 96 · PR 107 · RS 62 · FE 94 · DS 81 · LE 91 · IN 61 · IT 66` = **812
settlements**, ten of twelve fields priced. `seed.ts:450` posts every brick `NOW − 3…420 days`.
**≈812 settlements over ≈420 days ≈ 1.9 a day ≈ 1.1 per field-week.** That number decides the shape of
everything in PROPOSED, and I checked it before I drew anything.

---

## ② BROKEN

### 1 · At 390 the right column is not hidden any more — it is 10 933px away — `globals.css:798–801`

```css
@media (max-width: 1100px) {
  .wire { grid-template-columns: minmax(0,1fr) !important; }
  .wire-flank { position: static; max-height: none; overflow: visible; }
}
```

Reproduce: `/wire` at 390×844, read the whole page. Breaking, Hot bricks, Worth following and
Notifications begin at **document y 11 677 of 12 901** and are invisible at every scroll position a
person reaches in a session. *Not deleted* is not *reachable*. The round-two fix moved a fault; it did
not close one. The rule the fix was written to satisfy — nothing is removed by a media query — is
satisfied in the DOM and defeated in the render.

### 2 · Half the feed is the same eight sentences — `src/lib/content.ts`

Measured on one page load of the Everything lens: **21 of 42 post bodies are a verbatim copy of another
post's body on the same screen.**

| repeats | positions in the feed | opening words |
|--:|---|---|
| **5×** | 18, 19, 21, 27, 32 — **18 and 19 are adjacent** | *"I can fill this. Three comparable deliveries on my wall…"* |
| 3× | 3, 5, 7 | *"Need a reorg-tolerant indexer at depth 128…"* |
| 3× | 8, 25, 37 | *"The escrow contract is not upgradeable and Pantara does not hold a key…"* |
| 2× | 0, 9 | *"Anyone with a public uptime record across four jurisdictions?"* |
| 2× | 12, 33 | *"Cut this out of a thread with two people who had already agreed the scope…"* |
| 2× | 15, 22 | *"The criteria on this are the clearest I have read this month…"* |
| 2× | 17, 35 | *"Gas golf is a tax on readability…"* |
| 2× | 28, 38 | *"Watched a £40k brick sit open for 31 days…"* |

Round two reported this as *"two consecutive posts carry the identical sentence"*. It is eight sentences
across half the feed, two of them side by side. A member scrolling 10 000px reads the same offer five
times from five different people. **Nothing on this tab reads as generated more loudly than this**, and
it is the first thing a stranger would notice.

`content.ts` is shared, so the seed is the co-ordinating pass's (PROPOSED — shared, S3). **The Wire also
needs its own guard**, because a feed that will print the same body twice is broken regardless of who
wrote the rows — see P6.

### 3 · The four actions on every post are 16 × 16 — `src/components/PostCard.tsx:293–303`

```tsx
<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden style={{ display: "block" }}>
```

102 of them at 390. No padding, no hit-box expansion, no `::before` target. Reproduce: `/wire` at
390×844, try to hit `quote` on any post. `walk` rule 5 is blind to them for the reason quoted in
MEASURED, so this has survived every sweep.

### 4 · The tab's headline is falsified by its own timestamps — `src/app/wire/page.tsx:121`

`<h1>What just happened</h1>` over a column whose median post is 4 days old and whose only two
same-day items are the first two. There is **no date rule, no day marker and no "today" boundary** in
9 982px. Nothing on the page tells a reader that they crossed from Tuesday into last week. This is not
a copy problem — it is the missing structural axis of a chronological surface.

### 5 · Breaking is four days old and has three items — `src/lib/wire.ts:184–216`, `WireFlank.tsx:100,112`

Numbers in MEASURED. Three faults compounding:
`:193` gates settlements at `gbp > 40_000`, and eight of twelve field medians are **under** £40k
(`/consensus/prices`: TK £38.2k, PR £34.9k, RS £27.1k, FE £26.1k, DS £19.3k, LE £18.7k, IN £15.3k,
IT £3.1k) — so eight fields can essentially never break. `:215` slices to 8 and gets 3. And
`WireFlank.tsx:112` paints a `.tape-pulse` live dot over the result.

### 6 · Hot bricks' three windows are one window — `src/lib/wire.ts:92–113`

15 min and 4 hours return identical single rows; 24 hours adds one. `hotBricks` filters `refs > 0`
(`:103`), so one mention is a leaderboard. The empty-case refusal exists (`WireFlank.tsx:59`); the *thin*
case — which is the case, every time — has none. `SYSTEM-9.md` §⑤.4 requires one.

### 7 · 332px of the right column is behind an invisible scrollbar — `globals.css:791–797`

Numbers in MEASURED. `overflow-y: auto` + `.noscroll`'s `scrollbar-width: none` + `fScrollTop` that
never leaves 0 through the whole page scroll = five of seven notification rows that exist, render, and
cannot be found. The round-two fix chose `max-height` over trimming the column; the column was not
trimmed.

### 8 · A lens that does not exist is served as if it did — `src/app/wire/page.tsx:44`

```tsx
const lens = (one(sp, "lens") ?? "global") as Lens;
```

`/wire?lens=nonsense` → **200**, the Everything feed, the Everything tab lit, no refusal. An `as`
assertion is not validation. `SYSTEM-9.md` §⑤.4 and the standing rule *"a refusal names its own clause"*.

### 9 · The thread rule runs from every avatar to nothing — `PostCard.tsx:70`, `page.tsx:60`

`repliesTo(post.id)` is called, `.length` is kept, the rows are thrown away. **Only 2 of 42 posts show a
reply count at all, and both read `1`.** Clicking the count opens a compose box (measured: the article's
text grew 249 → 298 chars, all of it the composer). After sending, the written row appears — correct —
and the count beside the glyph stays `1`. Meanwhile 42 of 42 posts draw a 2px vertical rule down from
the avatar that leads to nothing.

### 10 · The "seen" figure is arithmetic wearing a measurement's clothes — `PostCard.tsx:154`

```tsx
<Views start={p.replies * 37 + p.post.likes.length * 11 + 42} />
```

Confirmed against the render: the first six posts read **153, 87, 87, 54, 54, 153**. Two pairs of
unrelated posts show identical view counts because the formula has two inputs and eleven is a factor of
one of them. `react.tsx:70–93` then adds exactly one on intersection. Round two called this fabricated;
what it also is, is *visibly* fabricated.

### 11 · The tape spends confirm green and prints job-to-job deltas — `wire.ts:125`, `Ticker.tsx:49`

`Ticker.tsx:33–36` states, in a comment, *"No colour is spent on up and down, because colour on this
product means one thing: both parties ticked the work."* Thirteen lines later `:49` sets
`color: up ? "var(--color-verified)" : "var(--color-brand)"`. Measured: `rgb(18,183,106)` on six items.
Both halves of round two's finding are intact.

### 12 · The reference card is grey in the same card the project card is coloured — `PostCard.tsx:348,353`

`BrickAttachment` stripe = `--color-seal` or `--color-ink-4`; domain chip = `--color-sunk` /
`--color-ink-3`. `BlockAttachment` (`:316`) = `DOMAIN_HUE[b.domain].solid`. `DOMAIN_HUE` is imported at
`PostCard.tsx:9` and used by one of the two. A project on the Wire wears its field; a **job** — the thing
this platform is made of — does not.

### 13 · Twenty-one dead symbols and one dead computation — `src/app/wire/page.tsx`

Unused: `Fig, Money, H, Chip, Btn, Refusal, MemberName, Seal` (`:4`), `BrickCompact` (`:8`),
`LineChart, StackedBars, Bar` (`:10`), `ACTIVE` (`:14`), `neighbours, other, verticals` (`:17`),
`settledSeries` (`:18`), `STATE_HUE` (`:19`), `date` (`:21`), `DOMAIN_BY_ID` (`:22`). `chartDomains`
(`:101`) is computed on every request and never rendered, which also makes `demandTemperature()`
(`:97`) dead work on a `force-dynamic` route.

### 14 · The composer posts, and nothing else moves — `Composer.tsx:57–59`

Measured: post lands at the top, card renders, composer collapses, zero errors. ✅ But the lens counts
read **72 / 112 / 112 before and after**, `posted` is local component state (`:57`), and "Take it down"
or a reload erases it. Six declared acts — `cut`, `quote`, `offer`, `verify` — all produce the same
local card with a different sentence under it. The act picker is still six labels for one behaviour.

### 15 · The tape is 1300px wide above 972px of columns — `page.tsx:144–145`

Measured: tape `x=112 w=1300`; feed starts at `x=276`. Neither aligned nor deliberately full-bleed —
it stops 28px short of `main` on each side and overhangs the columns by 164px on each side. One of the
two, not both.

---

## ③ PROPOSED — WHAT THIS TAB SHOULD BECOME

### The thesis, in one line

**A wire service has three registers and this tab has one.** The *tape* (what printed), the *board*
(where the market is), the *copy* (what people said). `/wire` is 9 982px of copy with a tape bolted on
top and no board at all — which is why its headline asks a question its 42 posts cannot answer. Round
three builds the board and hangs the other two off it.

### P1 · THE DAY BOARD — the signature object, and the reason it is a board and not a feed

Source, opened in full as an image: **Bloomberg Live, refero screen `ce1eb55d-49f9-41c3-bace-0b3dade075c4`.**
What is on that screen is not a feed. It is a **12-row × 11-column SEASONAL PERFORMANCE matrix with an
`Avg` column**, sitting dead centre, mono figures, one cell per period, read at a glance — flanked by a
time-stamped headline list on the right and a market stack on the left. The centre of a live financial
page is a *grid of numbers*, and the prose is the sidebar.

⛔ **AND I CHECKED THE GRANULARITY AGAINST THE DATA BEFORE DRAWING IT, WHICH CHANGED THE DESIGN.** My
first instinct was 12 fields × 24 hours. `seed.ts:450` posts every brick `NOW − 3…420 days`, and
`/consensus/prices` says the platform holds **812 settlements**. That is **≈1.1 settlements per
field-week** — a 24-hour board would be 99% empty and I would have shipped a fault. The measured answer
is **12 fields × 13 weeks — one quarter** — at roughly one event per cell.

```
        w−12  w−11  w−10  w−9  w−8  w−7  w−6  w−5  w−4  w−3  w−2  w−1  now      quarter
  CP    ███   ·     ██    ███  ·    ██   ███  ·    █    ███  ██   ·    ███      12 · £5.3m
  SC    ·     ██    ·     █    ██   ·    ·    ███  ██   ·    █    ██   ·         9 · £641k
  TK    ██    ███   ██    ·    ·    █    ██   ██   ·    ███  ·    █    ██       14 · £533k
  …
        ────────────────────────────────────────────────────────────────
  wk     6     9     4     7    5    8    11   6    9    12   7    5    8      97 · £9.1m
```

- **A cell is one field in one week.** Its fill is that field's `DOMAIN_HUE.solid` at an opacity set by
  the count; **no colour is ever spent on up or down**, because `SYSTEM-9.md` §② says a hue means a field
  and nothing else. An empty cell is `--color-sunk`, and **an empty cell is content** — it is the only
  place in the product that tells you where the market is thin, which is the one thing both sides need.
- **Every margin carries a denominator.** Row: `12 · £5.3m`. Column: the week's platform total. That
  satisfies the standing rule natively instead of by caption.
- **Twelve hues at once.** Only `/welcome` currently paints the whole palette on one screen — `walk`
  rule 12 checks exactly that, on the door alone. The Board is the second place, and it earns it.
- **It is a control, not a picture.** Click a cell → the feed below filters to that field in that week,
  and the h1's subtitle becomes `SC · week of 18 Aug · 3 settled`. Click a row label → that field's
  quarter. Click a column → that week across all twelve. **The 42-of-112 ceiling (BROKEN, r2-9) stops
  being a truncation and becomes a selection with a stated extent.**
- **It replaces nothing.** The tape stays; it is the same data at print resolution. Hot bricks folds
  into the Board's hottest cell (P7) and its 330px is given back.

⛔ **At rest it is finished.** Every cell renders its true fill and its true figure in the served
markup. Nothing waits for a scroll, an observer or a hover to become readable.

**Composition and rhythm, from the reference furthest from what this tab is** (`BRIEF-4.md` §T):

| taken | from | expressed in Pantara |
|---|---|---|
| the centre of a live market page is a matrix, not a feed | Bloomberg Live `ce1eb55d` (image opened, full) | the Board leads; the feed becomes what is under it |
| a stacked, motionless quote block per instrument, with the figure and the move | same — the DOW/S&P/NASDAQ/RUS/TSX/VIX stack | the tape's twelve items become the Board's row margins; the scrolling tape keeps its own band |
| **no `pageMaxWidth`; content spans the full width, with strict internal alignment** | **19–86, style `7a8c99db-5ce7-4fa4-b491-8f1fcac18991`** (retrieved in full) | the **164px of dead margin on each side** is where the Board goes. It is full-bleed; the feed below it stays at 620 |
| tabular rows: `padding-top 5px`, `padding-bottom 8px`, 1px bottom rule, one face, one weight | 19–86, "Table Row" / "Table Header Cell" | the Board's rows and the datelines in P2 |
| **mono for every numeral, tracked `-0.02em`; sans for labels only** | **Uniswap Cup, style `46156b44-5f16-42f5-8257-c921ba0385c5`** (retrieved in full) | `.fig` is already JetBrains; add the tracking and the rule that a figure is never set in Inter |
| the accent is a **background** on the active cell, never a text colour | Uniswap Cup, "Active Team Score Element" | this is the fix for `WireFlank.tsx:80` stated as a principle instead of a patch |
| 8px element gap, 48px section gap, compact density | Uniswap Cup, Layout tokens | the Board's cell gap and the band rhythm |

**Not taken:** Bloomberg's black ground, its red/green, its serif, its video, its subscription bar.
19–86's 0px radius, its Montserrat, its 490px type, its achromatic palette. Uniswap Cup's fuchsia, its
0px radius, its Space Mono, its `#f2f2f2` canvas. **The palette, the three faces, the five radii and the
mark are Pantara's and are not mine to move.**

### P2 · THE DATELINE — the missing axis (INVENTION 2, full statement below)

Cut the feed with one **full-bleed rule per calendar day**, carrying that day's own figures:

```
──── TUE 15 SEP ──────────────  4 settled · £312k · 2 returned · 11 opened ────
```

It is the Board's column, repeated as a landmark. Nine of them over the 42 posts, at the ages measured
above. Clicking one scrolls the Board to that week. It costs nothing at rest, it converts 9 982px of
undifferentiated column into nine readable days, and it makes the h1 true — you can finally see that
"just" means *four minutes* for one post and *a week* for three.

### P3 · The tape tells the truth — `wire.ts:118–136`, `Ticker.tsx:49`

```ts
/* A move is against the field's own recent settlements, not against whichever job
   happened to settle before it. Under three settlements there is no series, so
   there is no move — SYSTEM-9 §⑤.4: a refusal states what is missing. */
const series = settled.filter((x) => x.domain === b.domain).slice(0, 6).map(totalGbp);
if (series.length < 3) { out.push({ ...row, delta: null, thin: series.length }); continue; }
const median = [...series].sort((a, z) => a - z)[Math.floor(series.length / 2)];
```

Print the thin case as `TK · £6.5k · 2 settlements, so there is no move`. Then delete
`var(--color-verified)` from `Ticker.tsx:49` and set **both** directions to `var(--color-oink)`, leaving
`▲`/`▼` and the sign to carry direction — which is what the file's own comment at `:33–36` already
promises. And align the tape to the grid or run it to the viewport edge; not the present neither.

### P4 · The reply count opens the replies — `page.tsx:60`, `PostCard.tsx:138`

`repliesTo(post.id)` is already called. Pass the rows:

```tsx
replies: repliesTo(post.id).map((r) => ({ id: r.id, author: r.author, at: r.at, body: r.body })),
```

Render them hung off the thread rule `PostCard.tsx:70` already draws, on the `AnimatePresence` height
collapse the file already uses at `:157–173` (`motion://examples/react/exit-animation`, MotionScore S —
transcribed correctly in this repo at `PostCard.tsx:16–22`, so there is a working local precedent). And
move the count when a reply is written. **Only 2 of 42 posts have a reply**, so the honest second half of
this is seed work: a feed where nobody answers anybody is not a wire, it is a noticeboard.

### P5 · The four actions become touchable — `PostCard.tsx:293–303`

Keep the 16px glyph — it is the right optical size — and give it a 32px hit column, the way
`WireFlank.tsx:117–121` already reasons about its 5px dot: *"Visual size and target size are two
different measurements and only one of them is for the eye."* That comment is correct and the same file
that wrote it is one import away from 102 controls that ignore it.

### P6 · The Wire refuses to print the same body twice — `src/lib/wire.ts:11–23`

```ts
/* A feed that prints one sentence five times is not a feed. The record may hold
   duplicates; the READ does not have to serve them. Bound to exact body equality,
   so it can never hide a post that says something different. */
const seenBody = new Set<string>();
const distinct = readable.filter((p) => !seenBody.has(p.body) && (seenBody.add(p.body), true));
```

and say so under the feed, where the honest line already lives: `Showing 42 of 112 · 21 hidden as exact
repeats of a post above`. **This is a guard, not the fix** — the fix is real bodies in `content.ts` and
that belongs to the co-ordinating pass (S3). But the guard is the Wire's, because the Wire is what
prints them.

### P7 · Hot bricks folds into the Board — `WireFlank.tsx:23–90`, `wire.ts:92–113`

Measured: three windows, one row of difference, every row "1 mention". ⛔ **Nothing is removed without
something better.** What replaces it is strictly more: the Board's hottest cell already answers *what is
moving* with a real count and a real denominator, and the panel's three windows become the Board's own
zoom (`quarter · month · week`). Until that lands, add the thin refusal the empty case already has:
*"Two jobs were named in the last fifteen minutes. That is not a ranking."*

### P8 · Breaking earns its pulse — `wire.ts:184–216`

Drop the flat `gbp > 40_000` gate (`:193`), which silences eight of twelve fields whose medians are
below it, and replace it with **a move against that field's own median** — the same series P3 builds.
`£3.1k settled in IT` is not breaking; **`£11k settled in IT, three times the field's median`** is, and
it is true. Then either the pulse goes, or the strip says its own age: `newest · 4d` beside the dot.
A live mark over a four-day-old story is the same class of claim as the fabricated "seen" figure.

### P9 · The radius grammar, and the lens row at 390

| file:line | today | should be |
|---|---|---|
| `page.tsx:128` | lens tab `--r-xs` | `--r-pill` |
| `WireFlank.tsx:42` | Hot-window button `--r-xs` | `--r-pill` |
| `Composer.tsx:81` | "Say something" CTA `--r-xs` | `--r-pill` |
| `Composer.tsx:161` | audience `<select>` `0` | `--r-xs` (it is a control surface) |
| `Composer.tsx:129,154` | textareas, no radius | `--r-xs` |
| `PostCard.tsx:346` | brick card, no radius | `--r-sm` |
| `PostCard.tsx:108` | outside-event box, no radius | `--r-sm` |
| `PostCard.tsx:382` | chart box, no radius | `--r-xs` |

And at 390 the scroller must put the active lens on screen: `scrollLeft` is 0 and the active tab is
clipped by 67px. `el.scrollIntoView({ inline: "center", block: "nearest" })` on mount, or
`scroll-snap-align` plus an initial `scrollLeft` computed on the server-rendered active index.

### P10 · The flank, finished — `globals.css:791–801`, `page.tsx:184`

1. **Trim it below the viewport.** 1 144px into 812px is what forced the invisible inner scroll.
   Notifications (450px, `page.tsx:222–245`) duplicates `/inbox` — cut it to three rows and a link, and
   the column lands near 780 and pins with no inner scroll at all.
2. **Move the `<aside>` above the `<section>` in DOM order** and re-order visually with `order`. That
   takes the flank from tab stop 261 to roughly 12 and costs nothing.
3. **At 390, the Board is the answer.** The flank's panels stop being a column that has nowhere to go
   and become rows under the Board, at the top of the page — where they are on screen in the first
   viewport instead of 10 933px down.

### P11 · The lens refuses what it cannot serve — `page.tsx:44`

```tsx
const raw = one(sp, "lens");
const lens: Lens = LENSES.some((l) => l.id === raw) ? (raw as Lens) : "global";
const badLens = raw !== undefined && raw !== lens;
```

and when `badLens`, print the refusal above the feed naming the clause:
*"There is no lens called `nonsense`. This is Everything. The three that exist are Following, Trending
and Everything."*

### P12 · Delete the dead — `page.tsx:4,8,10,14,17,18,19,21,22,97,101`

Twenty-one symbols and one computation, measured in BROKEN 13. `demandTemperature()` runs on every
request of a `force-dynamic` route to feed a variable nothing reads.

---

## ④ REFERENCES

### refero

| id | kind | what it supplied | what was REJECTED and why |
|---|---|---|---|
| `ce1eb55d-49f9-41c3-bace-0b3dade075c4` — **Bloomberg Live** (**image opened, full**) | screen | **the primary composition source for P1.** The centre of a live market page is a 12×11 matrix of period figures with an `Avg` column, not a feed; a motionless stacked quote block per instrument; a time-stamped headline list as the *sidebar*; a "Next in 0:39" counter on the rotating panel | its black canvas, its red/green up-down colour (forbidden by `SYSTEM-9` §②), its serif, its live video, its subscription bar. Its ▶ headline glyph — this product's marks are in `icons.tsx` |
| `7a8c99db-5ce7-4fa4-b491-8f1fcac18991` — **19–86** (**style retrieved in full**) | style | *"do not use a `pageMaxWidth`; allow content to span the full width"* — which is what pays for the Board in the 164px of measured dead margin. Table Row at `padding-top 5px / padding-bottom 8px / 1px bottom rule`, and the rhythm of the datelines in P2 | its 0px radius (`DESIGN.md`: *0px does not exist in this system*), Montserrat, its 490px display, its strictly achromatic palette, its single 400 weight |
| `46156b44-5f16-42f5-8257-c921ba0385c5` — **Uniswap Cup** (**style retrieved in full**) | style | *"use `ui-monospace` for all numerical data, tracked `-0.02em`"*; **"Active Team Score Element" — the accent is a BACKGROUND, never a text colour**, which is `solid` fills / `deep` writes arriving from outside; 8px element gap, 48px section gap, compact density; the score-block grid | Fuchsia Flare, `#f2f2f2` canvas, 0px radii, Space Mono, its pill with 16px padding on all four sides |
| `f05b92a1-bb81-43ae-90a2-07f45b4aa5d9` — Stocktwits stream | screen | read and **deliberately not built from**: three columns, ticker across the top, feed in the middle, lists on the right. It is what `/wire` already is, so under `BRIEF-4.md` §T it is the wrong reference — the closest one, which is how seventeen surfaces converged on a template |
| `8095e63c-eb42-4ca7-88fc-f35cabdaf6ed` — Kraken markets | screen | corroborates that a dense sortable market table is a legitimate primary object; rejected as the *lead* because a table has no time axis and the Wire's whole missing dimension is time |

Round two's seven refero ids (X `ab125478`, `390dbf8c`; Stocktwits `f8832e12`; Rox `3c19be0b`; Threads
`31790fb9`, flow 10657; Hashnode `83122445`; Verge `678bb1b2`; Monocle `01655bce`) stand and are not
re-litigated. **P6a of round two — the inline coloured token — is still right and still unbuilt**, and my
measurement sharpens it: **5 job codes and 0 handles in 42 post bodies.**

### Motion+ — URIs found, and the honest state of each

⛔ `search-motion-source` and `search-motion-docs` both answered. **`ReadMcpResourceTool` is absent from
this agent**, so no example body was read. Props below come from the real installed package,
`node_modules/motion-plus` (`@motionplus/core@2.12.0`), cited by line.

| URI | what it is for here | state |
|---|---|---|
| `motion://examples/react/number-trend` | **MotionScore A.** The Board's margin totals and the tape's figures. `trend` controls spin direction — `1` up, `-1` down, or `(old, new) => number`. **Verified at `node_modules/motion-plus/dist/react-entry.d.ts:67, 87–105`**; `format` is `Intl.NumberFormatOptions` minus scientific/engineering (`:78–81`), so `{ style:"currency", currency:"GBP", notation:"compact" }` gives `£5.3m` with no hand-rolled formatter | URI only; API read locally |
| `motion://examples/react/number-counter` | MotionScore A. The lens counts, which today do not move when you post (BROKEN 14) | URI only |
| `motion://examples/react/line-graph` | MotionScore B. `Cursor` + `AnimateNumber` as an annotation that follows the pointer across a chart — the exact mechanism for the Board's crosshair readout. `CursorProps` at `react-entry.d.ts:8–22`; `useCursorState()` returns `targetBoundingBox` (`:26–44`), which is how a crosshair snaps to a cell **without reading geometry in a pointer handler** (`SYSTEM-9` §④ rule 4) | URI only; API read locally |
| `motion://examples/react/exit-animation` | MotionScore S. Already transcribed correctly in this repo at `PostCard.tsx:16–22`, `WireFlank.tsx:8–13`, `Composer.tsx:8–14`. The reply thread in P4 copies the local precedent | in the tree |
| `motion://docs/react/react-ticker` | in use at `Ticker.tsx:4` with the reasoning written out at `:9–31`. `TickerProps` at `react-entry.d.ts:126+`. **Do not touch it** | in the tree |
| `motion://examples/react/scroll-linked-with-spring` | MotionScore A. `useScroll` + `useSpring` — the dateline's sticky day-stamp | URI only |
| `motion://docs/react/react-layout-animations` | shared-element `layoutId`, for a cell expanding into the field-week it selects | URI only |
| `motion://docs/react/react-animate-number` · `motion://docs/react/react-animate-view` · `motion://docs/react/react-animate-presence` | the three docs the codex returned for React | URI only |

**Motion+ disclosure, as the server requires it:** matching Motion+ examples exist and their source was
not returned inline here. They are *Number trend*, *Number counter*, *Number formatting*, *Price
switcher*, *Radix: Slider with AnimateNumber*, *Line graph*, *Scroll-linked animations*, *Scroll-linked
spring animation*, *Scroll Image Reveal*, *Scroll word reveal*, *Element scroll-linked animation*,
*CTA: Signup with celebration*, *Usage pricing calculator*, *Mask wipe*, *Scroll zoom reveal*,
*Screenshot scroll reveal*, *Feature bento*. Demo pages are public at
`https://examples.motion.dev/react/<name>` and `https://motion.dev/ui/sections/<name>`. Full source is a
Motion+ benefit (`https://motion.dev/plus`, a one-time payment, not a subscription) and members get it
through the Motion+ MCP server. **This repo has Motion+** — `motion-plus` is installed and four
components import from it — so the gap is this agent's missing resource reader, not the membership.
Whoever implements P1 should read the URIs above with a client that has one.

---

## ⑤ SIGNATURE

> # **THE DAY BOARD.**

**Twelve fields down, thirteen weeks across, full-bleed in the 164px this tab currently wastes on each
side. Each cell is what settled in that field that week, painted in that field's own hue at an opacity
that is the count. Every row ends in its quarter total; every column ends in its week's. An empty cell
stays empty, and the empty cells are the point.**

It is recognisable from across a room because it is the only thing in the product that is **twelve hues
at once, arranged in time**. It draws this claim, and only this claim: *this is where the market moved,
and this is where it did not.*

Why it is the Wire's and nobody else's — three measurements, not three opinions:

1. **No other tab has a time axis to spend.** The Consensus aggregates over all time (a cartogram), the
   Market shows what is open now (a wall), the Race is a ladder, the Network a graph, Money a cascade.
   The Wire is the only chronological surface in the build, and it currently has **no date marker in
   9 982px**. A board is what a chronological surface looks like when you can see all of it.
2. **It is the only object that answers the h1.** *"What just happened"* over 42 posts with a median age
   of 4 days is a question with no answer on the page. Thirteen weeks × twelve fields is an answer.
3. **It is sourced, and its granularity was measured before it was drawn.** Bloomberg Live's
   SEASONAL PERFORMANCE matrix (refero `ce1eb55d`, image opened in full) is the composition; 19–86's
   *"do not use a pageMaxWidth"* is what pays for the width; Uniswap Cup's mono-for-every-figure and
   accent-as-background are the treatment. And the bucket is a **week** rather than an hour because
   `/consensus/prices` says the platform holds 812 settlements and `seed.ts:450` spreads bricks over 420
   days — **1.1 per field-week.** An hourly board would have been 99% empty and I would have shipped it
   if I had not checked.

⚑ **AND I AM OVERRULING ROUND TWO'S SIGNATURE, WHICH IS LENS 6'S WHOLE JOB.** Round two proposed **THE
PYLON** — a rotated "THE WIRE" wordmark filling with read-progress. It is not built. It should not be:
a read-progress figure on a 10 000px column measures *how far down you have scrolled*, which the
scrollbar already reports, and it attaches that meaningless number to the same 164px the Board needs. It
is decoration with a figure bolted on — `SYSTEM-9.md` §④ rule 2's exact test: **reversed, a fill bar
reads identically; the Board does not.** The Verge's rotated wordmark is a real reference and a real
mechanism; it is simply the wrong mechanism for a surface whose fault is that it has no axis.

⚑ Also deliberately not the tape: `Tape.tsx` already ships on `/market`, so the tape cannot be this
tab's signature.

---

## ⑥ TWO DECISIONS OF MY OWN

### 1 · Visual and motion — **THE CROSSHAIR READ**

Hovering or focusing any cell on the Day Board lights **its whole row and its whole column at once**,
and the two totals in the margins re-read to the hovered cell's row-total and column-total.

- **What it is for:** a matrix's one failure is that a cell has no context — `3` means nothing until you
  know the field settled 12 this quarter and the platform settled 6 that week. The crosshair supplies
  both, in the margins that are already there, without a tooltip and without moving anything.
- **How it moves:** one `LitContext` at the Board root holding `{row, col}`; every cell reads it. Lit
  cells take `snap` 0.14s from `motion.theme.ts` and stagger outward from the hovered cell by
  `stagger.tight` 0.026s, so the light visibly **travels along the row in time order** — left is older,
  right is now — and along the column top to bottom. The two margin figures use `AnimateNumber` with
  `trend={(old, val) => Math.sign(val - old)}` (`react-entry.d.ts:87–105`) so a figure that falls spins
  down, and `format: { style:"currency", currency:"GBP", notation:"compact" }` (`:78–81`). One driver,
  one provider — never one per cell. Count is bounded by `12 + 13 = 25` lit cells, never by data volume.
  The pointer→cell mapping comes from `useCursorState().targetBoundingBox`
  (`react-entry.d.ts:26–44`), **not from reading geometry in a pointer handler** (`SYSTEM-9` §④ rule 4).
- **Bound to:** a cell's `data-field` / `data-week` pair. It cannot light a field that is not on the
  board and it cannot light the wrong week.
- **Reversed how:** pointer or focus leaves → the light drains **back toward the cell you came from**,
  in reverse order, and the margins return to the true day totals. It reads differently backwards, which
  is `SYSTEM-9` §④ rule 2's test. Under `prefers-reduced-motion` the lit state is an instant
  border-colour change with no travel and the figures swap without spinning. **It is pure enhancement:
  at rest every cell carries its fill and its figure, and every margin carries the real total**, so
  switching the whole mechanism off removes nothing a reader needs.

### 2 · Functional — **THE DATELINE**

A wire service stamps every story with a dateline. The Wire's feed spans four minutes to one week with
**no date boundary anywhere in 9 982px** — measured, and the reason its headline is false.

One **full-bleed rule per calendar day**, carrying that day's own figures from the record:

```
──── TUE 15 SEP ─────────────────  4 settled · £312k · 2 returned · 11 opened ────
──── MON 14 SEP ─────────────────  nothing settled · 6 opened ────────────────────
```

- **Bound to:** `post.at` crossing a local midnight. A day with no posts prints no rule. Every figure is
  a count of rows that exist, and a day where nothing settled **says so** rather than printing a zero —
  `SYSTEM-9` §⑤.4.
- **Why it is the Wire's and nothing else's:** it is the Day Board's column re-drawn as a landmark, so
  the two objects are one mechanism at two resolutions; clicking a dateline scrolls the Board to that
  week and clicking a Board column scrolls the feed to that dateline. It gives the sticky flank
  something to register against. And it makes the tab's own headline checkable: you can see, without
  reading a timestamp, that *"just"* means four minutes for one post and a week for three.
- **The chain it starts, which belongs in the same pass:** once the feed has day boundaries it has a
  **boundary you have read to**. That is the high-water mark round two asked for, and it is now
  structural rather than bolted on: the newest dateline you crossed is stored, and on your next visit the
  rule above it reads `↑ new since Tuesday · 14 posts · 1 named a job you hold`. **No permissive
  default** (`SYSTEM-9` §⑥): the mark is off until a member turns it on, the copy says what it stores
  before it stores anything, and turning it off writes a row.
- **Reversed how:** `?flat=1` drops every rule and the posts are unchanged underneath; the high-water
  mark is dismissible in one click and resettable, and the reset writes a row.

---

## ⑦ PROPOSED — SHARED

Six requests for the co-ordinating pass. **None of these is edited here.**

### S1 · `src/lib/palette.ts:62` — the Wire's ground is still the disputed colour *(re-raised from round two, stronger)*

```ts
SC:        { solid: "#e02b54", room: "#fce3e9", deep: "#8c1a34", name: "Crimson" },              // :11
disputed:  { solid: "#e02b54", room: "#fce3e9", deep: "#8c1a34", name: "Crimson", label: "Disputed" }, // :30
wire:      DOMAIN_HUE.SC,                                                                          // :62
```

Byte-identical, all three. Measured on the rendered page: the Wire's rail tile, its icon plate and its
active lens tab all compute to `rgb(224,43,84)` — **the colour whose own label is *"The two sides
disagree. Money is frozen"*** (`palette.ts:42`). `SYSTEM-9.md` §③ makes a tab's ground its **one free
variable**; the Wire's is spent on a state and a field at the same time. The file already solves this
four times over — `make` is Umber *because nothing else on the platform is brown*, `seo` Jade, `flows`
Amethyst, `trust` Flare. **The tab that publishes what happened needs a hue nothing else uses**, and it
needs it more than any other tab, because P1 puts all twelve field hues on its own screen at once — a
ground that is also a field hue will be indistinguishable from the SC row of its own Board.

### S2 · `scripts/walk.mjs:223–225` — rule 5 cannot see an icon button

`styledAsControl` requires a background or a border, so a transparent `<svg>` button is not a control.
Measured on `/wire` at 390: **102 controls at 16×16 and 39 at ≤24×12, and rule 5 reports none.** They are
the four primary actions on every post. Widen it: a `<button>` with an `aria-label` and a pointer
handler is a target whether or not it paints. (Keep the 5px-dot exemption `WireFlank.tsx:117–121`
already reasons about correctly — the *wrapper* must be 32px, not the mark.)

### S3 · `src/lib/content.ts` — 21 of 42 posts are eight sentences

Numbers in BROKEN 2. The seed is shared and the fix is not the Wire's to make. It also wants a rule of
its own: **no two posts readable in one lens may share a body**, and it should fail the build, because a
reader finds this in four seconds and no existing check does.

### S4 · `scripts/walk.mjs:128` — rule 17 is scoped to the chrome, and the product has moved on

`el.closest(".rail, header")` was the right call when the body produced three thousand false positives
from `solid`-on-`room`. Round two's `solid`/`deep` pass largely closed that — measured on `/wire`, the
`ink-3`/`ink-4` debt is gone and only **36 sub-AA nodes in 13 combinations** remain, all of them real.
The gate can widen to the body now, and the first thing it will catch is `WireFlank.tsx:80` at **2.60:1**
— a `solid` used as text, on the Wire's own panel, which is the exact rule the gate was deferred *for*.

### S5 · `motion.theme.ts` — still no token for "something arrived that you did not ask for" *(re-raised)*

`lively` is reserved for the two good-news events; `ui` is for a disclosure a member opened. A post
landing while you read, a dateline gaining a count, a Board cell incrementing — unrequested, must be
noticed, must not be celebrated. P1, P2 and `/inbox`, `/workroom`, `/race` all need it. Add a sixth named
transition, or rule explicitly that unrequested arrivals take `ui` with `travel.enter` and write the
ruling into `SYSTEM-9.md` §④ so twenty-two tabs do not each decide it privately.

### S6 · `ROUTES.md` and the round-two ledger — the completion marker is lying

Ten of twelve round-two faults on this tab are open, and the note handed to round three said they were
fixed. `notes/<tab>.md` marks *that an agent finished*, not *that the work landed*. Before round four
fans out, the co-ordinating pass should either implement the open findings or mark them open in
`ROUND-9.md`, because three rounds of agents re-measuring the same twelve faults is the most expensive
thing this method can do.
