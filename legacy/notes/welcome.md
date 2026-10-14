# welcome — round 3

**Tab:** The Front Door · `welcome` · `/welcome` · rejected three times · `BRIEF-9.md` lens 5 names it.
**Read-only.** No source file edited, no install, no commit, dev server untouched. Every number below
came from a **private headless chromium** driven from `scratchpad/w/m1–m6.mjs`, not from the shared
Playwright MCP browser.

---

## ⛔ FIRST, THE THING THE ROUND-THREE BRIEF ASSUMES AND THAT IS NOT TRUE HERE

The brief says *"round two's faults are fixed — every one of them, in the commits on `main`."*
**On this tab they are not.** `git log --oneline -40` contains no `Round 2 · The Front Door` commit, and
`ROUND-9.md:197` still reads `| **The Front Door** \`welcome\` |  |  |  |  |` — four empty cells. Round
two's note closes with its own verdict: *"researched, `notes/welcome.md` written, **not implemented**."*

Three of round two's fourteen faults **have** closed, and I do not re-file them:

| round-2 fault | state now | measured |
|---|---|---|
| #9 the Statement kicker at `--color-ink-4` 1.99:1 | ✅ closed by the shared ink-ramp commit `f615bdd` | `Statement.tsx:77` now paints `rgb(111,102,118)` = **4.57:1** at 11px. Still under the 4.5 floor? No — 4.57 clears it. Closed. |
| white on a domain `solid` in the twelve **rail tiles** | ✅ closed | tiles now `f.room` ground + `f.deep` ink: measured 12/12 between **7.0 and 8.6:1** |
| white on a domain `solid` in the **Canvas block labels** | ✅ closed by the plate at `Canvas.tsx:174` | painted composite measured **11.57 – 16.56:1** (see MEASURED §4 — and the lens reports this as a failure, wrongly; that is BROKEN 3) |

**Everything else round two filed is still in the file, unchanged.** I re-verified each one with a fresh
measurement rather than restating it, and the verification table is at the end of BROKEN. The body of
this note is the **eight faults round two did not find** and the composition that replaces the hero.

⛔ **AND ONE SOURCE IS UNREACHABLE, SAME AS ROUND TWO.** `ReadMcpResourceTool` is **not in this agent's
tool set** (`ToolSearch "ReadMcpResource"` → no match; the keyword search returns nothing), so **no
`motion://` URI was dereferenced.** `mcp__motion-plus__search-motion-source` returns the URIs correctly
and nothing else. Every Motion+ API quoted below is therefore **copied verbatim from the installed
package** (`node_modules/motion-plus/dist/*.d.ts`, `package.json:17` → `motion-plus@npm:@motionplus/core@^2.12.0`)
and is real source. Where I name a `motion://` example I have named it exactly and **not** paraphrased
its code. This is now a two-round outage across every tab agent and it belongs in the co-ordinating pass
(round two raised it as S6; it was not fixed).

---

## MEASURED

### 1 · Geometry — 1440 × 900 and 390 × 844, at rest

| band | top | height | % of page |
|---|---|---|---|
| `<header>` | 0 | 80 | 1.5% |
| `Canvas` hero | 80 | **774** | 14.6% |
| `Statement` | 854 | **1800** | **34.1%** |
| the twelve-field rail | 2654 | 676 | 12.8% |
| amber "Five states" | 3330 | 631 | 11.9% |
| ink "The refusals" | 3962 | 602 | 11.4% |
| the close | 4564 | 656 | 12.4% |
| `<footer>` | 5220 | 64 | 1.2% |
| **total** | | **5284** | |

390 × 844 → **7220px**. `scrollWidth - clientWidth = 0` at both widths: no horizontal overflow.
HTTP **200**. **Zero console errors and zero page errors** at both widths.

### 2 · Interactive inventory — and this is a finding on its own

| | 1440 | 390 |
|---|---|---|
| `<a>` | 47 | 47 |
| `<button>` | **0** | **0** |
| `<input>` / `<textarea>` / `<select>` | **0** | **0** |

**Nothing on the front door can be operated. It can only be followed.** Forty-seven links and not one
control. `walk` rule 13 (a control that does nothing cannot be shipped) audits `<button>` elements, so
on this page it can never fire.

### 3 · Motion — `document.getAnimations()` = **0**, 1.4s after `networkidle`, at both widths

Every mechanism and when it fires:

| mechanism | file | fires |
|---|---|---|
| `cv-in` block grow | `globals.css:551,557` | once, ≤420ms + ≤304ms stagger, then never |
| `StaggerReveal` copy | `Canvas.tsx:200` | once on mount |
| `.arrive` foot figures | `Canvas.tsx:235` | once on mount |
| `Drift` parallax | `Canvas.tsx:267` | scroll 80→934 only |
| `Statement` word colour | `Statement.tsx:48` | scroll 854→2654 |
| `.cv-block:hover` | `globals.css:562` | `filter: brightness(1.08)` — computed `filter` before hover is `none`; on `#c79a18` the delta is invisible |
| `.rail-tile:hover` | `globals.css:564` | `translateY(-3px)` + `brightness(1.06)` |

**3,600px of the page — 68% — carries no mechanism at all.** `MarkLoop` (`Mark.tsx:34`), the one
animation that is Pantara's identity, is not on the front door; `page.tsx:108` uses the static `MarkGrid`.

### 4 · Contrast — computed from the PAINTED PIXEL, not from an ancestor walk

`npm run contrast -- /welcome` reports **7 strings below floor**. I re-derived every one of them two
ways — exact alpha compositing in node, and sampling the actual rendered PNG with `sharp` — because two
of them are wrong.

**a · The clipped hero wordmark. The lens is RIGHT and this is the fault left open for me.**
`Canvas.tsx:155` paints `#fff` over twelve opaque `solid` fills. White against each:

| | PR | SC | FE | TK | IN | LE | RS | DS | GR | CM | CP | IT |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| white on `solid` | 4.55 | 4.52 | 5.15 | **2.15** | **2.95** | 9.58 | 4.69 | **2.22** | **2.11** | 4.82 | **2.60** | **2.36** |

**Six of twelve fail the 3:1 large-text floor.** "Pantara" is 218.88px and has **17 copies** (one ink base
at 17.13:1 + twelve clipped); "Meet" is 51.84px with **14**. And "Meet" sits entirely inside the Capital
gold block — so **the first word on the front door of the company is painted at 2.60:1.**

**b · The same ink, inverted, is the key to the fix.** `--color-ink` `#1b1420` on the same twelve:

| | PR | SC | FE | TK | IN | LE | RS | DS | GR | CM | CP | IT |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| ink on `solid` | 3.95 | 3.98 | 3.49 | 8.35 | 6.11 | **1.88** | 3.84 | 8.09 | 8.51 | 3.73 | 6.91 | 7.62 |

**White clears 3:1 on six hues. Ink clears 3:1 on eleven — every hue except Navy.** No single ink serves
twelve grounds, and no token swap fixes it, because the two failure sets are complements. That is the
proof that this is a composition problem, and PROPOSED §P1 is the composition.

**c · `75 right now` — 3.73:1, and it is the `solid`/`deep` rule broken in a THIRD direction.**
`page.tsx:218` writes the count in `hue.solid` on a `--color-ink` card. Measured on ink:
Open `#5f7392` **3.73**, Held `#ff4d2e` 5.44, Delivered `#f0a020` 8.35, Both-ticked/Settled `#12b76a` 6.86.
`SYSTEM-9.md` §② covers `solid` on a `room`. **It says nothing about a hue on INK, and on ink neither
`solid` nor `deep` works — the `room` does: `#eaeef5` on ink is 15.46:1.** Raised as S4 below.

**d · TWO OF THE SEVEN REPORTED FAILURES ARE NOT REAL.** See BROKEN 3.

### 5 · Targets at 390 — `walk` rule 5

Twelve hero bars (`Canvas.tsx:88–95`) measure **25 × 46**; eleven are 25px wide against a 32px floor.
The twelfth is **50px** because of the precedence bug at BROKEN 8. `.nav-wide` is `display:none` under
700px (`globals.css:579`), so **"Market" and "How it holds" measure 0 × 0** — the tab's own stated
invention, *"the door is navigable without an account"* (`page.tsx:56`), is dead at 390.

### 6 · Radius histogram — clean, with one absence

At 1440, on elements ≥2px: `10px` ×76 · `14px` ×48 · `20px` ×48 · `9999px` ×44. **Zero off-token corners**
— `walk` rule 16 passes. But **`--r-room` 40px appears zero times**, while the page has two full-bleed
bands of one colour (amber `page.tsx:195`, ink `page.tsx:227`). `SYSTEM-9.md`'s grammar says 40px *means*
"a room". The page has rooms and does not say so.

### 7 · Text density per screenful, 1440

| screen | y | text elements | 
|---|---|---|
| 0 | 0 | 52 |
| 1 | 900 | 50 |
| **2** | **1800** | **0** |
| 3 | 2700 | 54 |
| 4 | 3600 | 26 |
| 5 | 4500 | 5 |

**Screen 2 contains zero text-bearing elements.** A full 900px of the company's front door with nothing
in it. (Screenshot `s1800-1440.png` confirms: one sticky paragraph, ~55% empty paper. Screen 0's raw
area figure is meaningless — thirteen overlapping copies of a 219px headline sum past 100% — so I am
reporting only the zero, which is unambiguous.)

### 8 · At rest with JavaScript disabled — **PASS at both widths**

The served HTML paints the mark, the nav, "Meet Pantara", all twelve blocks at full size (`cv-in` uses
`backwards` fill), the copy, both CTAs and all four figures. `nojs-1440.png`. **Every proposal below
keeps this and each one says how.**

---

## BROKEN

### 1 · ⛔ TWO OF THE TWELVE FIELDS HAVE NO WORK IN THEM, AND BOTH ARE SOLD AS DOORS — `page.tsx:75–85, 142, 152`

**Reproduce:** load `/welcome` at 1440, read the last two rail tiles and the two smallest hero blocks.

```
11  Growth       £0   0 open      aria-label="Growth — 0 jobs open"        →  /market?d=GR
12  Compliance   £0   0 open      aria-label="Compliance — 0 jobs open"    →  /market?d=CM
```

Directly above them, `page.tsx:142–143`:

> **"Twelve fields, and a price in each"**

and `page.tsx:146`: *"Every colour on this page is a field. Open one and you are in its market."*
**The heading is false for two of twelve, on the page that prints it.** Two hero blocks (`GR` 4,237px²,
`CM` 6,278px²) and two rail tiles are `<Link>`s into an empty result, and the tiles announce the emptiness
in the same breath as the heading denies it. `SYSTEM-9.md` §⑤ rule 5: *an empty state says what fills it
and who fills it.* These say `£0`.

**This is new. Round two measured Growth at "£53.1k · 4 open"** — the seed has moved since, which means
the fault is not a one-off: **any field can empty at any time and the page has no rendering for it.**

### 2 · ⛔ THE CLIPPED WORDMARK IS IN REGISTER AT REST AND DESTROYS ITSELF AT 200px OF SCROLL — `Canvas.tsx:149–156` + `Canvas.tsx:267–280`

Round two called this "shreds on the first scroll notch" without numbers. Here are the numbers, taken by
reading each clipped glyph's `getBoundingClientRect()` against the ink base glyph's:

| scrollY | `Drift` transform range | dy of the white copy vs the ink glyph | spread |
|---|---|---|---|
| 0 | `none` on all twelve | **0.0 on all twelve** | **0** |
| 200 | −6.20 … −27.91 | −6.2 … −27.9 | **21.7px** |
| 480 | −20.67 … −93.04 | −20.7 … −93.0 | **72.3px** |

The ink glyph's cap box is **188.2px** tall. At 480 the worst block's white fragment is displaced by
**49% of the cap height** — half a letter. The word is a doubled glyph soup by the second scroll notch.

⛔ **And round two got the diagnosis half wrong, which matters for the fix:** the clip math is *exact* at
rest (dx 0, dy 0, twelve of twelve, font-size 218.88px in both layers). **The at-rest failure is not
registration, it is contrast** — MEASURED §4a. So the hero has two independent faults that happen to
share one mechanism, and any patch that fixes only the drift leaves 2.11:1 on the front door.

### 3 · ⛔ THE CONTRAST LENS REPORTS TWO FAILURES THAT ARE NOT THERE, AND IT IS ONE HUNDREDTH OF AN ALPHA AWAY — `scripts/contrast.mjs:62` vs `Canvas.tsx:174`

`npm run contrast -- /welcome` prints:

```
  2.15:1  needs 4.5   13px   1 failing  "Mechanism & Tokenomics"
  2.15:1  needs 4.5  11.5px  1 failing  "8 open"
  2.95:1  needs 4.5   13px   1 failing  "Infrastructure"
  2.95:1  needs 4.5  11.5px  1 failing  "6 open"
```

**All four are false.** The probe's `painted()` accepts a background only when
`a.length < 4 || +a[3] > 0.75` (`contrast.mjs:62`). The label plate landed at
`background: "rgba(22,12,39,.74)"` (`Canvas.tsx:174`) — **0.74, one hundredth under the threshold** — so
the walk steps straight past the plate and calls the block's hue the ground.

Verified two ways. Exact alpha compositing: `0.74×(22,12,39) + 0.26×(240,160,32)` → `(78,50,37)`, white
on that = **11.57:1**. And sampled out of the rendered PNG with `sharp` at the plate's own coordinates:
`[78,50,37]` → **11.62:1**. All seven plates, painted:

| SC | PR | TK | RS | LE | IN |
|---|---|---|---|---|---|
| 14.59 | 14.24 | **11.62** | 14.49 | 16.56 | **13.05** |

Two fixes, and the second is the right one:
- **`Canvas.tsx:174`: `.74` → `.78`.** One character. The plate goes to 11.9:1 and the lens sees it.
- ⛔ **`contrast.mjs` should COMPOSITE a translucent layer rather than skip it.** The 0.75 gate exists so a
  faint tint is not mistaken for a ground; the correct behaviour is to composite it onto whatever is
  behind and keep walking. As written, **any correct fix built on a translucent plate is invisible to the
  lens, and any fix at 0.76 passes it while being barely darker than one at 0.74.** Shared tooling — S1.

### 4 · ⛔ A HUE IS USED AS TYPE ON INK, AND THE SYSTEM HAS NO RULE FOR IT — `page.tsx:218`

```tsx
<span className="fig" style={{ fontSize: 14, fontWeight: 700, color: hue.solid }}>{n} right now</span>
```

on a `background: "var(--color-ink)"` card (`page.tsx:210`). `Open` is Steel `#5f7392` = **3.73:1** at
14px/700 — under 4.5 and not large text. The other four clear it (5.44, 8.35, 6.86, 6.86) which is why
this reads as a one-off rather than a rule: **it is a rule, and the rule is missing.**
`SYSTEM-9.md` §② states `solid` fills and `deep` writes *on a room*. On **ink**, `deep` is worse than
`solid` and the only member of the triple that works is `room`: `#eaeef5` on ink = **15.46:1**. Raised S4.

### 5 · ⛔ THE FRONT DOOR HAS NO CONTROLS AT ALL — whole file

0 `<button>`, 0 `<input>`, 0 `<select>` at both widths (MEASURED §2). Forty-seven links. A stranger
cannot filter, sort, search, price, compare or answer anything; the only verbs are *follow a link* and
*scroll*. This is the mechanical reading of *"sad and still"* — **the page is a poster with hyperlinks**,
and PROPOSED §P2 and INVENTION ② are the answer to it.

### 6 · ⛔ 900 PIXELS OF THE FRONT DOOR CONTAIN NOTHING — `Statement.tsx:61`

`minHeight: "200vh"` for one 43-word paragraph. Screenful 2 (y 1800–2700) holds **zero** text elements
(MEASURED §7). And the sentence it spends 1,800px on is the hero's sentence said again:
`Canvas.tsx:208` *"A market for work. Every job is a row with a price, a deadline and two names, and
nothing counts until both of you tick it."* → `page.tsx:135` *"Pantara is a market for work where every
job is one row — a price, a deadline, a test and two names… When it is done you both tick…"*
**34% of the page is the hero, retyped, one word at a time.**

### 7 · ⛔ THE AMBER AND INK BANDS ARE ROOMS AND DO NOT SAY SO — `page.tsx:195, 227`

Both are full-bleed bands of one colour with **0px** corners. `SYSTEM-9.md`'s radius grammar reserves
`--r-room` 40px for exactly that and it is used **zero times on this page** (MEASURED §6). Either the
grammar means a room is 40px, in which case the door breaks it twice, or full-bleed bands are outside the
grammar, in which case the grammar should say so. It is the one page a stranger reads the grammar from.

### 8 · OPERATOR PRECEDENCE IN THE 390 HERO — `Canvas.tsx:91` *(round two #6, re-measured, still open)*

```tsx
flex: `${1 + i === 1 ? 2 : 1} 1 0`,
```

`(1 + i) === 1` is true only at `i === 0`. Measured at 390: computed `flex` is `2 1 0px` on the **first**
bar and `1 1 0px` on the other eleven; widths **50px** and **25px**. It is also why eleven of twelve
targets miss the 32px floor.

### 9 · "THE BUSIEST FIELD" IS STILL THE WRONG FIELD — `page.tsx:185`, sorted at `page.tsx:85`

Rendered, verbatim: `"You are now entering ( Capital ) — the busiest field on the record today 12 / 12"`.
Capital has **6** open jobs; Protocol Engineering has **16**. Capital is the most *valuable*
(£4.56m against £510k). And `12 / 12` is a figure with no meaning — twelve of twelve fields exist.
`SYSTEM-9.md` §⑤ rule 3: *a figure carries its denominator.*

### 10 · `ticks` STILL NEVER PAINTS — `page.tsx:134` + `Statement.tsx:88`

`accentWords={["ticks","both","record"]}`; the matcher strips non-letters from each word, so the copy's
`"tick,"` → `"tick"`, which is not `"ticks"`. Confirmed on the rendered page at y=1800: `both` and
`record` are `--color-brand`; **`tick` is plain ink.** The product's whole argument is the one accent
that does not fire.

### 11 · SIX OF TWELVE BLOCKS STILL SAY NOTHING, INCLUDING THE BIGGEST CLAIM — `Canvas.tsx:163`

`{s.x >= 55 && s.w >= 9 && (…)}`. Measured `labelled` per block: SC, PR, TK, RS, LE, IN **yes**;
**CP, FE, DS, IT, GR, CM no.** `Canvas.tsx:31` claims *"the largest block on the page is the busiest
field on the record"* — the largest block is Capital at 63,725px² and **it is one of the six that carries
no name and no figure.** `SYSTEM-9.md` §②: *a hue is never spent on decoration.* Six are.

### 12 · THE TREEMAP CLAIM IS STILL FALSE — `Canvas.tsx:30–33`, `SLOT` at `:47–60`

Measured painted areas against the value rank the comment claims they encode:

| rank by £ | field | £ open | painted px² | |
|---|---|---|---|---|
| 1 | Capital | 4.56m | 63,725 | |
| 2 | Security & Audit | 789k | **70,631** | ⛔ larger than rank 1 |
| 3 | Protocol Eng. | 510k | 23,123 | |
| 4 | Mechanism & Tok. | 270k | **23,857** | ⛔ larger than rank 3 |
| 5 | Front End | 230k | 17,263 | |
| 6 | Research & Data | 179k | **18,414** | ⛔ larger than rank 5 |
| 11 | Growth | 0 | 4,237 | |
| 12 | Compliance | 0 | **6,278** | ⛔ larger than rank 11 |

Four inversions including the first, and the scale is fiction: Capital is **∞×** Growth in value and
**10×** in area. `Canvas.tsx:273`'s `const big = 29 * 21` is also wrong — the largest slot is 675, so the
biggest block's drift rate clamps instead of resolving.

### 13 · "FIVE STATES, AND NO OTHERS" IS FALSE, AND THE PAGE CONTRADICTS IT 600px LOWER — `page.tsx:87, 200`

`BRICK_STATES.slice(0,5)` against eight in `types.ts:19–23`. Rendered counts: Open **75**, Held **36**,
Delivered **18**, Both ticked **323**, Settled **925** — 1,377 jobs shown, and the reader has no way to
know what fraction that is. `disputed`, `expired`, `returned` are hidden, and `page.tsx:92` then asserts
*"there is no third party to appeal to"* while `palette.ts:41` glosses `disputed` as *"The two sides
disagree. Money is frozen."* On a page headed **"The refusals are the product"**, a false absolute is the
most expensive line on it.

### 14 · THE REST, RE-VERIFIED — round two's open items, confirmed present, not re-argued

| r2 # | file:line | verified today |
|---|---|---|
| #3 | `Statement.tsx:61` | see BROKEN 6 |
| #5 | `Canvas.tsx:163` | see BROKEN 11 |
| #8 | `page.tsx:114` | `"Sign in"` → `href="/"`. `/signin` **404**, `/login` **404**, `/` **200**. The control still lies. |
| #11 | `page.tsx:239,245` | four 28×28 `aria-hidden` squares painted `rgb(224,43,84)`, `rgb(15,168,160)`, `rgb(139,71,224)`, `rgb(199,154,24)` — SC, IN, FE, CP as pure decoration |
| #12 | `src/app/page.tsx:22` *(shared)* | index still says *"the bricks assemble into the mark as you scroll"* — no such mechanism exists |
| #13 | `page.tsx:262,270` | "Six answers" hard-coded twice; `SYSTEM-9.md` §⑥ re-decides onboarding at **ten** |
| #14 | `Shell.tsx:77` *(shared)* | "Log out" → `/welcome`, so this page greets a departing member with "Meet Pantara" |

---

## PROPOSED — what this tab should BECOME

⛔ **THE BOUNDARY.** Composition, rhythm, row grammar and motion below come from named references.
**Palette, the three faces, the five radii and the mark are Pantara's and are untouched.** No reference
colour appears anywhere in this proposal. That is the rule the first two builds broke.

⛔ **§T — THE FURTHEST REFERENCE.** This page is: *a light poster carrying scattered flat rounded colour
blocks, a monumental wordmark clipped through them, then four stacked bands of rounded card grids.*
The furthest thing from a poster is **a board**: no hero, no composition — rows, rules, and figures, where
the content is the layout. Round two reached for a workflow canvas and a jobs grid; both are still card
grids. A board is not.

> ### DECISION A — the hero stops being a picture of the market and becomes the market's BOARD.
> ### DECISION B — every row is drawn as TWO rules, because every job has two parties. (SIGNATURE)

---

### P1 · ⛔ THE BOARD REPLACES THE CANVAS — `Canvas.tsx`, full rewrite; `SLOT`, `Head`, `Drift` all deleted

**Source — the monument over the ruled table:** **refero style `7a8c99db-5ce7-4fa4-b491-8f1fcac18991`
(19–86), pulled in full.** Quoted from the reference: *"crisp 1px horizontal rules, tight tabular
alignment, and a full-width list structure that creates a technical, document-like rhythm… The oversized
'19-86' dominates the composition like a typographic monument, floating over the grid with dramatic scale
but no visual weight beyond pure black ink."* Its Do's, taken: *"Structure content primarily in tabular
or list formats with clear 1px solid dividers"*, *"leverage the large display weight for dominant display
elements to infuse monumental scale"*, and its **Table Row** component: `paddingTop: 5px`,
`paddingBottom: 8px`, `border-bottom: 1px`.
**NOT taken:** its `#000000`/`#FFFFFF` achromatic palette, its **0px radius**, its single 400 weight, its
`store_norske_ja_light`, its 490px display size, its *"do not use a pageMaxWidth"*.

**Source — the row grammar of a live board:** **refero screen `8095e63c-eb42-4ca7-88fc-f35cabdaf6ed`
(Kraken Markets), image opened at full size.** What it supplies: *a rank column as the leftmost cell; an
identity cell carrying a per-asset mark; then every numeric column right-aligned in tabular figures; a
change column where the sign owns the colour; and a persistent strip above the board showing a handful of
the same rows in miniature. Row height ~24px. **The table is the page** — there is no hero.*
**NOT taken:** its near-black ground, its purple row banding, its red/green loss-gain pair (**this
product has no loss colour, and confirm green means one thing only**), its 0px corners, its pagination.

**What lands.**

```
                                                                   ┌─ the monument, ink on paper, 17.13:1
     ╭──────────────────────────────────────────────────────────╮  │   ONE ink, ONE ground, always
     │  PANTARA                                                 │ ←┘   It crosses RULES, never a fill.
     │  ──────────────────────────────────────────────────────  │
     │  #  FIELD                    OPEN    £ OPEN   SETTLED    │ ← 19–86's table header cell
     │ ═══════════════════════════════════════════════════════  │
     │  01 Protocol Engineering ▇▇▇▇  16    £510k       211     │ ← the rule IS the hue (a rule is a FILL)
     │  02 Front End            ▇▇▇   10    £230k       168     │
     │  …                                                       │
     │  11 Growth               ▇      0    —       "nobody has posted in Growth for 14 days.
     │  12 Compliance           ▇      0    —        Post the first one."  ← BROKEN 1, answered
     ╰──────────────────────────────────────────────────────────╯
```

- **The wordmark never crosses a fill again.** It sits above the rules on `--color-paper`, in
  `--color-ink`, at **17.13:1, on every pixel, at every width.** BROKEN 2's contrast half is deleted
  structurally, not patched, and MEASURED §4b is why a patch could not have worked.
- **The twelve hues move from fills into RULES**, where `solid` is legal by `SYSTEM-9.md` §② —
  *"a hue's `solid` is for fills, marks and rules"*. A row rule at 1300 × 6px is **7,800px²** per hue, so
  `walk` rule 12 (≥200px², ≥8 of 12 at 1440) passes **12/12 with 39× headroom**, at both widths.
- **The rule's LENGTH is that field's share of open value** — the treemap claim of `Canvas.tsx:30`,
  finally delivered, in one dimension where a bar is honest and a rectangle was not (BROKEN 12).
- **The headline stops being "Meet Pantara".** `SYSTEM-9.md` §⑤ rule 1 — *no line that could appear on
  any other product* — and **"Meet Pantara" is the most replaceable line it is possible to write.** The
  monument keeps the wordmark (it is the mark, not a line of copy); the sentence under it becomes the
  mechanism, which no competitor can print:

  > **Nobody closes a job alone.**
  > *Two ticks, or it is not on your record.*

  Archivo, `clamp(44px, 7.2vw, 108px)`, `lineHeight: 0.92`, `letterSpacing: -0.04em` — `DESIGN.md`'s
  compressed display, unchanged.
- **One composition serves both widths.** A board narrows by dropping columns, which is what boards do;
  the 390 hero's nameless 46px barcode (`Canvas.tsx:87–96`) and its precedence bug (BROKEN 8) both go,
  and both heroes stop sitting in the DOM at once.

**At rest / no-JS:** the twelve rows, their rules at their real lengths, their figures and the two-rule
seams all render in the served HTML. Motion only re-draws what is already drawn. This is the same
guarantee the page passes today (MEASURED §8) and it is the reason the board is server-rendered markup
rather than a canvas.

---

### P2 · ⛔ THE BOARD IS OPERABLE — the answer to BROKEN 5

**Source:** Kraken's filter row above the table (same screen, opened). What it supplies: *the board's
controls sit in one row directly above the header row and re-read the board in place; nothing navigates.*

- **Column sort.** `#`, `OPEN`, `£ OPEN`, `SETTLED` are `<button>`s. Clicking re-orders the twelve rows
  **in place**, and the rows travel to their new ranks (see P4). Today's sort is hard-coded to `z.gbp -
  a.gbp` (`page.tsx:85`) and is the reason BROKEN 9 exists; make it a control and the label
  *"the busiest field"* becomes true whenever `OPEN` is the active column, and reads
  *"the field with the most money open"* under `£ OPEN`. **One control closes a copy fault.**
- **Every row is a `<Link>` to `/market?d=XX` (verified 200), so the board is navigable with JS off** —
  the sort is an enhancement on top of a working list, never a gate.

---

### P3 · ⛔ REAL JOBS, ABOVE THE FOLD — the band that replaces the 1,800px sentence (BROKEN 6)

Today a stranger can read the entire front door and never see one job. Under the board, the eight newest
`BRICKS.filter(b => b.state === "open")`, as rows in the same grammar — not cards:

`code · title · the field's hue as the row's left rule · £ price in JetBrains · deadline · the
acceptance test`. The acceptance test is the thing no competitor's listing has and it is the line to
lead with. `→ /brick/[code]`, `"See all 75 open" → /market`.

`Statement.tsx`'s 200vh stage collapses to the height of its own sentence. **~1,300px recovered**, and
the page stops saying the same thing twice. Keep the scroll-resolve mechanism — it is correct, it is
sourced, and `Statement.tsx:18–23`'s at-rest note is one of the better comments in the repo — but bind it
to **one real settled job disassembling into its parts** rather than to a paragraph on blank paper.
(Round two named `motion://ui/react/scroll-spotlight` for this. **I could not dereference it.** It must be
installed and restyled by the co-ordinating pass to the `stagger-reveal` standard — S3.)

---

### P4 · ⛔ THE BOARD MOVES BECAUSE THE RECORD MOVED — every mechanism sourced, every one bounded

⛔ **No `motion://` URI was dereferenced (see the header).** Everything marked **VERBATIM** is copied from
the installed package and is real source.

**a · The figures.** `AnimateNumber` — **VERBATIM, `node_modules/motion-plus/dist/react-entry.d.ts`:**

```ts
type AnimateNumberProps = Omit<HTMLMotionProps<"span">, "children"> & {
    children: number | bigint | string;
    locales?: Intl.LocalesArgument;
    format?: Omit<Intl.NumberFormatOptions, "notation"> & { … };
    transition?: ComponentProps<typeof MotionConfig>["transition"];
    suffix?: string; prefix?: string;
    /** 1 — always spin upward · -1 — always down · 0/undefined — auto */
    trend?: Trend;
};
```

`trend={1}` on `£ OPEN` and `SETTLED`: **on this product those figures only ever go up**, so the spin
direction is information, not decoration (`SYSTEM-9.md` §④ rule 2). `transition` resolves `lively` by
name from `motion.theme.ts` — whose stated job is *"a figure the record moved"*. At rest `AnimateNumber`
renders the real value as text. `motion://docs/react/react-animate-number` · `motion://examples/react/number-counter` (MotionScore A) — **named, not dereferenced.**

**b · The rank change.** When a sort re-orders the board, rows travel to their new positions rather than
teleporting: Motion's layout animation, `layout` on each row inside a `LayoutGroup`, resolving `ui`
(0.26s). **Count is bounded at twelve, fixed, not data-scaled** (§④ rule 3).

**c · The split-flap, and it is the tab's one piece of theatre.** `ScrambleText` —
**VERBATIM, `react-entry.d.ts`:**

```ts
type ScrambleTextOwnProps<T extends ElementType> = {
    children: string;
    as?: T;
    /** Whether the scramble animation is active. When true, characters scramble
     *  according to delay/duration. When false, characters reveal (with stagger
     *  offsets preserved). @default true */
    active?: boolean;
    /** Delay before each character starts scrambling. number (seconds) or stagger() */
    delay?: number | StaggerFunction;
    /** How long each character stays scrambled before revealing. @default 1 */
    duration?: number | StaggerFunction;
    /** Seconds between random character switches while scrambling. @default 0.05 */
    interval?: number;
    /** Characters to use for scrambling. @default "ABCDEFGHIJ…0123456789" */
    chars?: string | string[];
    onComplete?: () => void;
};
```

A field name **re-settles like a departures board only when that row's rank actually changes**, with
`chars` restricted to the letters already in the twelve field names, `interval: 0.045`, `duration:
stagger(0.02)`. ⛔ **`active` defaults to `true`, which would scramble on mount and put a start value on
the front door** — so it is mounted `active={false}` and driven by a rank-change effect. That is the
at-rest rule applied to a Motion+ default, and it is worth writing into the component's comment.
`motion://docs/react/react-scramble-text` — **named, not dereferenced.**

**d · The strip above the board** — Kraken's ticker bar, built from `Ticker`
(**VERBATIM in `react-entry.d.ts`**: `items`, `axis`, `velocity`, `hoverFactor`, `gap`, `align`, `offset`,
`fade`, `loop`, `safeMargin`, `as`). `src/components/Ticker.tsx:1–30` already records the house's four
reasons never to hand-roll a marquee and is the restyle standard. `velocity={22} hoverFactor={0.12}
fade={48}`, `ambient` from `motion.theme.ts`. See INVENTION ①.
`motion://docs/react/react-ticker` — **named, not dereferenced.**

**e · REJECTED, and recorded so the next round does not re-search it.** `useCurtains`
(`node_modules/motion-plus-dom/dist/curtains.d.ts`, read in full) is a page-transition primitive whose
contract is *"animate the overlay in until it fully occludes the viewport"*. **Occluding the front door
is standing rule 1 broken by definition.** Not used here, and it should not be used on any first paint.

---

### P5 · the correctness list — every line has a measurement above it

| # | file:line | change |
|---|---|---|
| a | `page.tsx:142` | "Twelve fields, and a price in each" is false for two of twelve. Either the heading carries its denominator — *"Twelve fields. Ten have work in them today."* — or the empty rows say what fills them (BROKEN 1) |
| b | `Canvas.tsx:174` | `rgba(22,12,39,.74)` → `.78`. One character; the correct fix stops reading as a failure (BROKEN 3) |
| c | `page.tsx:218` | `color: hue.solid` on ink → `hue.room` (3.73 → 15.46:1) (BROKEN 4) |
| d | `page.tsx:185` | *"the busiest field"* on a list sorted by money. Make the sort a control (P2) and the sentence reads the active column |
| e | `page.tsx:188` | `12 / 12` means nothing → the totals the page already computes: `75 open · £7.2m` |
| f | `page.tsx:134` | `"ticks"` never matches `"tick,"` → use `"tick"`, or stem both sides |
| g | `page.tsx:114` | `"Sign in"` → `/` with no credential step; `/signin` is 404. Build the step or delete the control |
| h | `page.tsx:87,200` | `.slice(0,5)` + *"and no others"* → **"Five ways it ends well. Three ways it does not"**, with `STATE_MEANS` verbatim for `disputed`/`expired`/`returned`, and refusal #1 (`page.tsx:92`) rewritten so the page stops contradicting itself |
| i | `page.tsx:239,245` | four decorative hue swatches — bind each refusal to the field it protects and label it, or delete them |
| j | `page.tsx:262,270` | "six answers" hard-coded twice; read the count from onboarding |
| k | `globals.css:579` | `.nav-wide{display:none}` kills the page's own navigation invention at 390 — collapse, do not delete |
| l | `page.tsx:195,227` | two full-bleed one-colour bands at 0px where the grammar says a room is 40px (BROKEN 7) |
| m | `page.tsx:108` | the header uses static `MarkGrid`; `MarkLoop` (`Mark.tsx:34`) plays *asked → confirmed → cleared* and is the identity in motion. It belongs on the door more than anywhere |

---

## REFERENCES

### refero

| id | kind | state | what it supplied | explicitly NOT taken |
|---|---|---|---|---|
| **`7a8c99db-5ce7-4fa4-b491-8f1fcac18991`** — 19–86 | style | **pulled in full** | the monument over a ruled table; 1px rules as the only structure; tabular alignment; the Table Row (5px/8px/1px) and Table Header Cell (12px/1px); *"structure content primarily in tabular or list formats"* | `#000000`/`#FFFFFF`, **0px radius**, single 400 weight, `store_norske_ja_light`, 490px display, *"do not use a pageMaxWidth"* |
| **`8095e63c-eb42-4ca7-88fc-f35cabdaf6ed`** — Kraken Markets | screen | **image opened, full** | rank-first rows; per-row identity mark; right-aligned tabular figures; one filter row above the header row that re-reads in place; a miniature strip of the same rows above the board; **the table IS the page** | near-black ground, purple row banding, the red/green loss-gain pair, 0px corners, pagination |
| `2465f692-…` OpenSea · `a36fc971-…` Rarible | styles | previewed | considered for the dense-board direction and **rejected**: both are dark consoles, and the failure mode this page was rejected for twice is inheriting a reference's ground | everything |
| `a0f473eb-…` Operate | style | previewed | **rejected again** — its ledger-grid hero is the terminal `DESIGN.md` overruled in v1. Round two recorded this; confirming so round four does not re-search it | everything |
| `654d0238-…` Spotify · `99be9294-…` Album Colors | styles | via `SYSTEM-9.md` §① | chrome monochrome / content supplies colour; one free variable per tab. **The board is exactly this**: the chrome is rules and ink, the twelve hues are the content | Spotify's dark canvas and greens; Album Colors' 0px and Helvetica |
| `5bc5e717` Composer · `3b1f007e` Raw Materials · `137e85e2` Pop Manifesto | styles, round 1 | in `Canvas.tsx:28–44` | **P1 retires Composer's scattered-block hero** — it is the direct cause of BROKEN 2, 11 and 12. Raw Materials' numbering survives as the board's `#` column; Pop Manifesto's saturated field survives as the TK room | — |

### Motion+ — ⛔ NOT ONE `motion://` URI WAS DEREFERENCED

`ReadMcpResourceTool` is absent from this agent's tool set for the second round running.
**VERBATIM** below means copied from the installed package and is real source.

| source | state | supplies |
|---|---|---|
| `node_modules/motion-plus/dist/react-entry.d.ts` — `ScrambleTextOwnProps` | **VERBATIM, quoted in P4c** | `active`, `chars`, `interval`, `delay`, `duration` — the split-flap, **and the `active: true` default that would break the at-rest rule** |
| `…/react-entry.d.ts` — `AnimateNumberProps` | **VERBATIM, quoted in P4a** | `trend`, `format`, `transition` |
| `…/react-entry.d.ts` — `TickerProps` | **VERBATIM** (`items` `axis` `velocity` `hoverFactor` `gap` `align` `offset` `fade` `loop` `safeMargin` `as`) | the strip above the board |
| `…/react-entry.d.ts` — `CursorProps`, `MagneticOptions`, `useMagneticPull` | **VERBATIM**, read | **rejected for this tab**: `Cursor` renders a portal and a board is a reading surface, not a playground |
| `node_modules/motion-plus-dom/dist/curtains.d.ts` — `CurtainsOptions`, `CurtainEffect` | **VERBATIM**, read in full | **rejected, P4e** — *"animate the overlay in until it fully occludes the viewport"* is standing rule 1 broken by definition |
| `src/components/Ticker.tsx:1–30` | in-repo | the house's restyle standard and its four reasons never to hand-roll a marquee |
| `motion.theme.ts` | in-repo | `snap` the sort controls · `ui` the rank travel · `gentle` the board's arrival · `lively` the figures and the seal · `ambient` the strip |
| `motion://docs/react/react-animate-number` · `motion://examples/react/number-counter` (MotionScore A) | **named, NOT dereferenced** | P4a |
| `motion://docs/react/react-scramble-text` | **named, NOT dereferenced** | P4c |
| `motion://docs/react/react-ticker` | **named, NOT dereferenced** | P4d |
| `motion://docs/react/react-svg-animation` (`pathLength`) | **named, NOT dereferenced** | the Double Rule closing — SIGNATURE |
| `motion://ui/react/scroll-spotlight` | **named, NOT dereferenced — install required** | P3 |
| `motion://ui/react/hero-editorial-stagger` | **already installed** at `src/components/motion-ui/stagger-reveal/` | the new headline's stagger; `splitText` at `stagger-reveal/index.tsx:79` |

---

## SIGNATURE

# ⛔ THE DOUBLE RULE

**The one object that makes this tab recognisable from across a room, and that exists nowhere else in
the product.**

A job on Pantara is one row that **two people have to close**. `types.ts:107` holds it literally:

```ts
approvals: { issuer?: number; holder?: number };
```

Nothing in the build draws it. `Mark.tsx` has the grid, `brick.tsx` has the card, `block.tsx` has the
elbows — none of them shows the *join*.

> **Every row on this board is drawn as TWO hairlines, not one.**
> The upper rule is the issuer's. The lower rule is the holder's.

```
  03  Protocol Engineering   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━     issuer
                             ┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄                       holder    ← open: a gap of paper
  ...
  SETTLED                    ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━    ← closed: ONE rule
```

- **The gap IS the product.** Two rules apart means work that is not finished; one rule means it is.
  A stranger reads the state of the entire market off the *thickness of the lines* before reading a word.
- **At rest it is drawn at its real value.** The two rules and the gap are in the served HTML with JS off.
  There is no start value and no reveal that gates it.
- **One tick alone does nothing.** `approvals.issuer` present and `approvals.holder` absent → the upper
  rule takes the field's hue, the lower stays `--color-line`, **and the gap does not close.** That is
  *"neither side can tick for the other"* made physical instead of asserted (`page.tsx:92`).
- **When both are present the two rules close into one**, once, on `lively` — `motion.theme.ts`'s only
  token allowed to overshoot, whose stated job is *a seal landing when both parties have ticked*. Confirm
  green is spent here and, per `SYSTEM-9.md` §②, **only** here. Drawn with `pathLength`
  (`motion://docs/react/react-svg-animation` — named, not dereferenced).
- **It scales.** Hero scale on the twelve field rows; **a 12px glyph on every job row** in P3 and on every
  brick card in the product. A stranger learns the grammar at full size and then reads it small for the
  rest of their life on the platform.
- **It breaks no grammar.** It is a rule, not a pill, a card, a panel or a room — so it takes no radius
  token and cannot violate the radius rule the way twelve rounded blocks can.
- **It carries the hue legally.** A rule is a fill, and `SYSTEM-9.md` §② says a hue's `solid` is for
  *"fills, marks and rules"*. The hue leaves the letterforms, where it was illegal on six of twelve
  grounds, and moves into the rules, where it is legal on all twelve. **The signature and the contrast fix
  are the same decision.**

**Why this and not round two's Seam.** Round two proposed *The Seam* — the same claim, drawn once, at hero
scale, as a broken rule with two tick heads. It was right and it was never built. The Double Rule keeps
its argument and makes it the **grammar of every row on the page** rather than one hero object: the Seam
is what the Double Rule looks like at the moment it closes. A hero object can be rebuilt a fourth time
and rejected a fourth time. **A grammar cannot, because by the time you have read four rows you already
know it.**

---

## TWO DECISIONS OF MY OWN

### ① VISUAL / MOTION — **THE STRIP: WHAT CLOSED IN THE LAST HOUR, ALWAYS RUNNING**

**A perpetual strip directly above the board — Kraken's miniature ticker bar over its table — carrying
real settled jobs, where each item's WIDTH is its consideration and its COLOUR is its field, each ending
in a Double Rule already closed.** Money is drawn, never written (`DESIGN.md` §"Complaint 1").

**The claim it draws:** *the record does not stop.* It is the only thing on the page that never stops, and
a stranger can say why in one sentence. `document.getAnimations()` on the front door is **0** today; this
is the mechanism that makes it non-zero for a reason.

- **Bound to:** `BRICKS.filter(b => b.state === "settled")`, newest first — **925 real rows**, the figure
  the page already prints. `Ticker` props are quoted verbatim in P4d.
- **Hovering slows the strip (`hoverFactor={0.12}`) and opens the item**: the two names, the price, the
  test it passed. Proof that jobs actually close here, running, all the time.
- **Count is bounded:** one `Ticker`, one clock, regardless of 925 rows (`SYSTEM-9.md` §④ rule 3).
- **Condition it is bound to:** there are settled jobs to show. Under nine in the window, the strip does
  not run and says so — *"nothing settled in the last hour"* — which is `page.tsx:95`'s own refusal
  finally demonstrated rather than asserted.
- **Reverse in one commit:** `<Ticker items={items} … />` → `<div style={{display:"flex"}}>{items}</div>`.
  The items are identical; only the motion goes. **That reversal is also the no-JS rendering**, so the
  at-rest state and the reversal are the same object.

### ② FUNCTIONAL — **THE OTHER SIDE: ONE BOARD, TWO READINGS**

`CLAUDE.md`'s first line is *"anyone can ask for anything and anyone can offer anything in return."*
**The front door has one door.** Its two CTAs are "Get started" and "Look around first", and neither asks
the only question that matters on arrival: *which side are you on?*

**A two-state switch above the board — `I need something` · `I can do something` — that does not navigate.
It re-reads the same twelve rows.**

| column | `I can do something` (default) | `I need something` |
|---|---|---|
| the figure | **open jobs** in the field | **people** with settled work in the field |
| the money | **£ open** — what is on the table | **median settled price** at your size |
| the rule's length | share of open value | share of settled value |
| the row's link | `/market?d=XX` | `/market?d=XX&side=issue` |
| the refusal | — | *"Under nine settlements in Introductions, so there is no price"* — `page.tsx:95`'s clause, fired by the read (standing rule 7: **a refusal is a condition on the read**) |

- **Zero new data.** `BRICKS`, `MEMBERS`, `standingOf`, `totalGbp` are all already imported by
  `page.tsx:5–11`.
- **Condition it is bound to:** both sides of the market are non-empty. If one side of a field has nothing,
  that row states it in that reading — which is also the only honest rendering of BROKEN 1.
- **Reverse in one commit:** delete the switch, default to `I can do something`. The board is unchanged.
- **At rest / no-JS:** the server renders `I can do something` complete and correct; the switch is two
  real `<Link href="/welcome?side=…">`s that become an in-place re-read once JS is present. Nothing is
  gated.
- **Motion:** the switch resolves on `snap` (0.14s); the figures cross with `AnimateNumber`
  `trend={0}` on `lively`; **the refusal does not animate at all** — a refusal that arrives with a
  flourish is a refusal nobody believes.
- **And it chains, because §Lens 4 says do not build half a mechanism:** the switch's answer is carried
  into `/onboarding` as the **"the fields you BUY in"** question that `SYSTEM-9.md` §⑥ calls *"the missing
  half"* — answered before the form opens, with its payoff already on screen.

---

## PROPOSED — shared

*Nothing below is applied by this tab. `ROUTES.md` grants no write access and I have taken none.*

| # | file | change | why it cannot be done inside this tab |
|---|---|---|---|
| **S1** | `scripts/contrast.mjs:62` | ⛔ **the lens skips a translucent layer instead of compositing it**, and it produced four false failures on this page (BROKEN 3) one hundredth of an alpha from the threshold. Composite `rgba` layers onto what is behind them and keep walking. As written, a correct fix built on a plate is invisible to the lens and a worse fix at `.76` passes it | shared tooling, and it now affects every tab's numbers |
| **S2** | `scripts/walk.mjs:382` | rule 12 asserts the door **paints** ≥8 hues (it paints 12). Propose the inverse too — **no painted hue on the door may be unlabelled** — which would have caught BROKEN 11 (six of twelve naming nothing) and the four decorative swatches automatically | `walk` is shared |
| **S3** | install | `npx shadcn@latest add` for **`motion://ui/react/scroll-spotlight`** (P3), restyled to the `stagger-reveal` standard — every Tailwind utility and shadcn token stripped, and the section's `visibility:hidden`-until-fonts removed for the reason at `Canvas.tsx:193–199` | installs write shared component paths |
| **S4** | `SYSTEM-9.md` §② | ⛔ **the `solid`/`deep` rule has a third case and the file has two.** §② covers a hue on a `room`. Measured here: on **ink**, `deep` is worse than `solid` and only `room` works (`#eaeef5` on ink = 15.46:1 against Steel `solid` at 3.73). And **white on `solid` is legal for six hues and illegal for six** (2.11–2.95 vs 4.52–9.58). Propose: *"`solid` fills. `deep` writes on a room. `room` writes on ink. Type over a `solid` fill sits on a plate — the fill is the content's colour, the plate is the chrome."* Marked **`raised`** | `SYSTEM-9.md` is never opened for writing by a tab |
| **S5** | tooling | ⛔ **`ReadMcpResourceTool` was absent from this agent's tool set for the SECOND round running.** Round two raised it (its S6) and it was not fixed. If twenty-two agents ran without it again, **every tab's Motion+ research in rounds two and three is URI-level only.** `WebFetch` is gated by Motion+ membership, so there is no workaround from inside a tab | affects all twenty-two tabs |
| S6 | `src/app/page.tsx:22` | the index still describes `/welcome` as *"the bricks assemble into the mark as you scroll"* — untrue since the second rejection. Standing rule 6: the index is the founder's only window | owned by **Home** |
| S7 | `src/components/Shell.tsx:77` | "Log out" → `/welcome`, so the front door is also the just-left-your-record page and greets a returning member with "Meet Pantara". Propose `/welcome?out=1` and a returning state | shared, 22 tabs |
| S8 | `src/lib/progression.ts` | `/welcome` is in no progression and its only inbound links are S6 and S7. It needs a row, if only to say it is the one surface that is never unlocked | the sweep's scope |
| S9 | `ROUND-9.md:197` | ⛔ **the row is empty and round two's implementation never ran on this tab.** The round-three brief's premise — *"round two's faults are fixed, every one of them"* — is false here, and eleven of fourteen are still in the file | the co-ordinating pass owns the grid |

---

### ROUND-9 row (for the co-ordinating pass to write, not me)

`| **The Front Door** \`welcome\` | R2, R3 | | | |` — researched twice, `notes/welcome.md` written twice,
**implemented zero times.** The contrast item the brief left open is answered in P1 and it is not a token
swap: white clears 3:1 on six of the twelve hues and ink clears it on eleven, so no single ink can serve
the clipped wordmark. **The board takes the word off the fills entirely.**
