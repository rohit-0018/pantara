# welcome — round 2

**Tab:** The Front Door · `welcome` · `/welcome` · rejected three times · `BRIEF-9.md` Lens 5 names it.
**Read-only pass.** No source file edited, no install, no commit, dev server untouched.

⛔ **ONE SOURCE WAS UNREACHABLE AND I AM SAYING SO RATHER THAN FILLING THE GAP.**
`mcp__motion-plus__search-motion-source` returned the `motion://…` URIs correctly, but
**`ReadMcpResourceTool` is not in this agent's tool set** (confirmed: `ToolSearch "select:ReadMcpResourceTool"`
→ *"No matching deferred tools found"*, and a keyword search for it returns nothing), so I could not
dereference a single `motion://` URI. I then tried `WebFetch` on the public pages —
`https://motion.dev/docs/react-ticker` returned *"Ticker is exclusive to Motion+ members"* and
`https://examples.motion.dev/react/hold-to-confirm` returned no source.
**What I did instead, and it is real source, not taste:** `motion-plus` is installed in this repo
(`package.json:17` — `"motion-plus": "npm:@motionplus/core@^2.12.0"`), so every Motion+ API quoted below
is copied verbatim from `node_modules/motion-plus/dist/react-entry.d.ts`. Where I name a Motion UI
*section* I have named it and **not** guessed at its code — the co-ordinating pass has the resource tool
and must dereference it before building. Every refero id below was pulled or opened by me.

---

## MEASURED

### Geometry — 1440 × 900, at rest, nothing scrolled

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

390 × 844: **7220px**. `scrollWidth === clientWidth` at both widths — no horizontal overflow.

- **The hero is shorter than the viewport.** `minHeight: min(86vh, 900px)` → 774px in a 900px window
  (`Canvas.tsx:122`). The front door never fills one screen at the most common laptop size.
- **34% of the page is one sentence.** `Statement.tsx:61` sets `minHeight: "200vh"` for a single 43-word
  paragraph that is *already said in the hero* (see BROKEN #3).

### Motion inventory — measured, not described

`document.getAnimations()` 1.2s after `networkidle` at 1440: **`0`**.
Every mechanism on the page and when it fires:

| mechanism | file | fires |
|---|---|---|
| `cv-in` block grow | `globals.css:524` | once, ≤420ms + ≤304ms stagger, then never |
| `StaggerReveal` copy | `Canvas.tsx:191` | once on mount |
| `.arrive` foot stats | `Canvas.tsx:226` | once on mount |
| `Drift` parallax | `Canvas.tsx:258` | scroll 80→934 only (`offset: ["start start","end start"]`) |
| `Statement` word colour | `Statement.tsx:48` | scroll 854→2654 |
| `.cv-block:hover` | `globals.css:531` | `filter: brightness(1.08)` — invisible on a saturated fill |
| `.rail-tile:hover` | `globals.css:533` | `translateY(-3px)` + `brightness(1.06)` |

**Nothing else on the page moves, ever.** The rail's twelve tiles, the five state cards, the four
refusal cards, the close and the footer — 3,600px, 68% of the page — carry **no mechanism at all**.
The `MarkLoop` glyph (`Mark.tsx:34`), the one animation that *is* Pantara's identity, is not used here;
the header uses the static `MarkGrid` (`page.tsx:108`).

### Colour — `walk` rule 12 PASSES

`PR SC FE TK IN LE RS DS GR CM CP IT` = **12/12** domain hues painted at ≥200px², at **both** 1440 and 390.
`walk` rule 16 (radius grammar): **0 off-token corners** at both widths. Both hard constraints are met
today and every proposal below keeps them.

### Contrast — 31 distinct failures under 3.0:1 at 1440, 19 at 390

| ratio | px | what | where |
|---|---|---|---|
| **1.99:1** | 11 | "What this is" — `--color-ink-4` `#b8b1bd` on paper | `Statement.tsx:77` |
| **2.11:1** | 21/15/12 | "Growth" · "£53.1k" · "4 open" — white on GR `#7bc618` | `page.tsx:154` |
| **2.15:1** | 21/15/12 | "Mechanism & Tokenomics" · "£270k" · "8 open" on TK `#f0a020` | `page.tsx:154` |
| **2.22:1** | 21/15/12 | "Design" · "£80.1k" · "3 open" on DS `#ff9159` | `page.tsx:154` |
| **2.36:1** | 21/15/12 | "Introductions" · "£4.8k" · "2 open" on IT `#31b4ee` | `page.tsx:154` |
| **2.60:1** | 21/15/12 | "Capital" · "£4.56m" · "6 open" on CP `#c79a18` | `page.tsx:154` |
| **2.95:1** | 21/15/12 | "Infrastructure" · "£78.7k" · "5 open" on IN `#0fa8a0` | `page.tsx:154` |
| 2.11–2.60 | 219 | the clipped white **"Pantara"** inside the lime/amber/peach/sky/gold/teal blocks | `Canvas.tsx:155` |

**Six of the twelve field tiles are unreadable.** This is `ROUND-9.md`'s per-tab contrast debt in its
purest form and it is the *inverse* of the round-one fault: round one fixed `solid`-written-on-`room`;
this page writes **white on `solid`**, and six of twelve hues are too light to carry it.

### Targets — `walk` rule 5, the 390 pass

Twelve hero links measure **25 × 46** at 390 (`Canvas.tsx:89`, the spectrum bar). Eleven are 25px wide
against a 32px floor. The twelfth (`CP`) is 50px because of the bug at BROKEN #6.

### At rest, JavaScript disabled — 1440 and 390

**PASS, and this is the one thing the page has never got wrong.** With `javaScriptEnabled: false` the
served HTML paints the full hero: the mark, the nav, "Meet Pantara", all twelve blocks at full size
(`cv-in` uses `backwards` fill so the resting transform is the finished one), the copy, both CTAs and
all four figures. 390 the same. Screens: `nojs1440-top.png`, `nojs390-top.png`.
**Every proposal below must keep this and each one says how.**

### 390 specifically

- `.nav-wide` is `display: none` under 700px (`globals.css:548`), so at 390 **"Market" and "How it holds"
  measure 0 × 0**. The tab's own stated invention — *"the door is navigable without an account"*
  (`page.tsx:56`) — is dead on the width where most first visits land. Only "Sign in" and "Join" survive.
- The twelve fields arrive as a **46px nameless barcode**. No name, no figure, no field on any of them.
- The rail then renders the same twelve fields as **twelve full-width 148px cards ≈ 1,900px of one
  repeated shape**, 26% of the mobile page.
- The hero ends at y≈610 in an 844px viewport: **234px of blank paper before the first scroll.**

### DOM cost

The wide and narrow heroes are **both always in the DOM** (one `display:none`). That is 24 field links,
two `/onboarding` links and two `/market` links. On top of that the clip trick renders the headline
**thirteen times** — once in ink (`Canvas.tsx:126`) and once inside each of the twelve blocks
(`Canvas.tsx:155`), each at `clamp(68px, 15.2vw, 232px)`.

---

## BROKEN

### 1 · ⛔ THE BRAND NAME SHREDS ON THE FIRST SCROLL NOTCH — `Canvas.tsx:258-271` + `Canvas.tsx:149-156`

**Reproduce:** load `/welcome` at 1440×900, scroll **200px**, look at the headline. Screenshot:
`scratchpad/shots/drift-200.png`.

The white copies of "Pantara" are rendered **inside each block** (`Canvas.tsx:149`), and `Drift` translates
the block (`Canvas.tsx:268`). The ink copy underneath is static and scrolls with the page. So the instant
you scroll, every white fragment slides *out of register* with the ink glyph it is supposed to be
recolouring, and the word reads as `Pant⌐r⌐` — a doubled, mangled glyph soup. At 200px of scroll the most
important word on the front door of the company is illegible.

`Canvas.tsx:40-42` states this as intent — *"The letters underneath stay put, so the crossing between type
and colour changes as you descend."* It is not a crossing. A crossing needs one set of letterforms; this
is two, offset. **The one piece of motion the page has is actively destroying its own headline.**

### 2 · ⛔ "FIVE STATES, AND NO OTHERS" IS FALSE, AND THE PRODUCT CONTRADICTS IT TWICE — `page.tsx:87,194`

```
const flow = BRICK_STATES.slice(0, 5).map(...)     // page.tsx:87
…
Five states, and no others                          // page.tsx:194
```

`src/lib/types.ts:26` defines **eight**: `open, held, delivered, verified, settled, disputed, expired,
returned`. `palette.ts:36` glosses all eight. The `.slice(0, 5)` silently truncates the three a stranger
most needs — and one of them, **`disputed`**, is contradicted 600px lower by refusal #1
(`page.tsx:92`): *"there is no third party to appeal to."* There is: `STATE_MEANS.disputed` =
*"The two sides disagree. Money is frozen."*

On a page whose own headline is **"The refusals are the product"**, a false absolute is the single most
expensive line on it.

### 3 · ⛔ THE SAME SENTENCE IS PRINTED TWICE, 900px APART, AND THE SECOND COSTS 1,800px OF SCROLL

`Canvas.tsx:199` — *"A market for work. Every job is a row with a price, a deadline and two names, and
nothing counts until both of you tick it."*
`page.tsx:135` — *"Pantara is a market for work where every job is one row — a price, a deadline, a test
and two names… When it is done you both tick…"*

`Statement.tsx:61` gives the second copy a `200vh` stage. **1,800px — 34% of the page — is spent
repeating the hero one word at a time.** Scroll to y=420 and you get a screen that is ~60% empty paper
(`scratchpad/shots/drift-420.png`); scroll to 854 and the whole viewport is blank until the sticky
sentence centres. *This band is the literal shape of "sad and still".*

### 4 · ⛔ THE STATED INVENTION DOES NOT DO WHAT IT SAYS — `Canvas.tsx:30-33, 46-60, 264-266`

> *"the slots are ordered by area and the fields are assigned to them by real open volume, so the largest
> block on the page is the busiest field on the record."*

Measured against `SLOT` (`Canvas.tsx:47-60`), `w × h` in percent²:

| rank | field | open £ | slot area | |
|---|---|---|---|---|
| 1 | Capital | £4.56m | 609 | |
| 2 | Security & Audit | £789k | **675** | ⛔ **larger than rank 1** |
| 3 | Protocol Engineering | £510k | 221 | |
| 4 | Compliance | £326k | **228** | ⛔ larger than rank 3 |
| 5 | Mechanism & Tokenomics | £270k | 165 | |
| 6 | Front End | £230k | **176** | ⛔ larger than rank 5 |
| 11 | Growth | £53.1k | 40.5 | |
| 12 | Introductions | £4.8k | **60** | ⛔ larger than rank 11 |

Four inversions out of twelve, including the first. And the *scale* is fiction: Capital is **950×**
Introductions in value; its block is **10×**. It is not a treemap, it is a fixed arrangement with hues
permuted into it. `Drift`'s `const big = 29 * 21` (`Canvas.tsx:264`) is also wrong — the largest slot is
675, so the biggest block's drift rate clamps rather than resolving.

### 5 · ⛔ SIX OF TWELVE HERO BLOCKS ARE COLOUR SPENT ON DECORATION — `Canvas.tsx:163`

```tsx
{s.x >= 55 && s.w >= 9 && (   // Canvas.tsx:163
```

Labels render on slots 1,2,3,5,6,7 only. **Gold (Capital — the *largest block on the page*), amber
(Mechanism & Tokenomics), peach (Design), teal (Infrastructure), lime (Growth) and sky (Introductions)
carry no name and no figure.** `SYSTEM-9.md` §②: *"A hue is never spent on decoration."* Six are. And the
one the rule most needs — the biggest block, which the comment claims is the market's headline fact — is
the one that says nothing.

### 6 · OPERATOR-PRECEDENCE BUG IN THE 390 HERO — `Canvas.tsx:91`

```tsx
flex: `${1 + i === 1 ? 2 : 1} 1 0`,
```

`1 + i === 1` parses as `(1 + i) === 1`, true only at `i === 0`. So the **first** bar is double width and
every other is equal — visible at 390 (`m390-00.png`: the gold bar is 50px, the other eleven are 25px).
Whatever was meant (`i === 1 ? 2 : 1`, presumably), this is not it, and it is also why eleven targets
fail the 32px floor.

### 7 · "THE BUSIEST FIELD" IS THE WRONG FIELD — `page.tsx:179`, `page.tsx:85`

`fields` sorts by `z.gbp - a.gbp` (`page.tsx:85`), then `page.tsx:179` prints
*"You are now entering ( Capital ) — the busiest field on the record today"*.
Capital has **6** open jobs. Protocol Engineering has **16**. Capital is the most *valuable*; Protocol
Engineering is the *busiest*. Same error is written into the `Canvas.tsx:32` comment.

### 8 · "SIGN IN" IS NOT A SIGN-IN — `page.tsx:114`

```tsx
<Link href="/">Sign in</Link>
```

Clicking "Sign in" drops a stranger straight into the logged-in index with no credential step. There is
no `/signin` route. Either the control lies or the product has no sign-in; on a front door that argues
the record is permanent and attributable, this is the worst possible control to leave decorative.
(`walk` rule 13 only catches dead `<button>`s — the page has **zero** `<button>` elements, so nothing
audits this.)

### 9 · THE KICKER IS 1.99:1 IN THE FILE THAT FIXED 1.99:1 — `Statement.tsx:77`

`Statement.tsx:25-31` carries a correct, explicit note that `--color-ink-4` at `#b8b1bd` on paper is
~1.9:1 and is therefore a start value — and fixes the *words*. Eight lines later the *kicker* is set to
`color: "var(--color-ink-4)"` at 11px. Measured: **1.99:1**. The fault survives inside its own fix.

### 10 · ONE OF THREE ACCENT WORDS NEVER FIRES — `page.tsx:134` + `Statement.tsx:88`

`accentWords={["ticks", "both", "record"]}`. The matcher is
`accentWords.includes(w.replace(/[^A-Za-z]/g, ""))`. The text contains `"tick,"` → `"tick"`, which is not
`"ticks"`. **`ticks` — the product's whole argument — is the one accent that never paints.**

### 11 · DECORATIVE HUE SQUARES ON THE REFUSALS — `page.tsx:233,239`

```tsx
const tint = [DOMAIN_HUE.SC, DOMAIN_HUE.IN, DOMAIN_HUE.FE, DOMAIN_HUE.CP][i].solid;
…
<span aria-hidden style={{ width: 28, height: 28, borderRadius: "var(--r-xs)", background: tint }} />
```

Four domain hues — Security & Audit, Infrastructure, Front End, Capital — used as `aria-hidden` swatches
that mean nothing. Same violation as #5, and here it is unambiguous: they are literally decoration.

### 12 · THE INDEX LIES ABOUT THIS TAB — `src/app/page.tsx:22` *(shared file — see PROPOSED — shared)*

> *"The front face … The bricks assemble into the mark as you scroll."*

The bricks do not assemble into the mark. That was the monolith/Assembly, deleted two rebuilds ago
(`Canvas.tsx` header, `page.tsx:49`). Standing rule 5 says the index is the founder's only window; it is
currently describing a page that has not existed since the second rejection.

### 13 · "SIX ANSWERS" IS ABOUT TO BE WRONG — `page.tsx:256,264`

*"Six answers and you have a record"* and the CTA *"Start with six answers"*. `SYSTEM-9.md` §⑥ re-decides
onboarding at **ten** questions. `/onboarding` currently renders *"Six answers, and none of them are
decoration"* (verified, 200). The number is hard-coded in two places on this page and will be wrong the
moment the co-ordinating pass lands §⑥. Flagging the coupling, not the number.

### 14 · THE LOGGED-OUT STATE DOES NOT EXIST — `Shell.tsx:77` *(shared file)*

The rail's "Log out" points at `/welcome`. So this page is *also* the page you land on having just left
your own record — and it greets you with **"Meet Pantara"**.

---

## PROPOSED

⛔ **THE BOUNDARY, HELD.** Structure, composition, rhythm, motion and code below come from references,
named at the mechanism each supplies. **Palette and type come from Pantara and are unchanged** — paper,
ink, the twelve domain hues, confirm green, Archivo / Inter / JetBrains, and the five radius tokens.
No reference's colours appear anywhere in this proposal. That is the rule the first two builds broke.

⛔ **§T — TWO DECISIONS OF MY OWN, AND THE FURTHEST REFERENCE.** This page currently is: *a light canvas
carrying scattered flat rounded colour blocks with a monumental static wordmark through them, followed by
four stacked bands of rounded card grids.* The reference furthest from that is not another poster page —
it is **a page whose content is a running machine with connected parts and real rows in it**. Both
decisions follow from that:

> **DECISION A — the hero stops being a wordmark composition and becomes the market, running.**
> **DECISION B — the front door shows real jobs, above the fold, as rows you can read and open —
> not twelve abstract colour blocks that summarise them.**

---

### P1 · ⛔ REPLACE THE HERO. `Canvas.tsx` — full rewrite of `cv-wide`

**Source — composition and shape:** **refero screen `73fd997a-41ba-4b97-943b-af1a7d852eea`** (fal.ai
workflow canvas, **image opened at full size**). What it supplies and I am taking: *white cards with a
thin border laid out left-to-right on a dotted ground; each card exposes small square **ports** on its
left and right edges; between ports run **coloured bezier edges, each edge the colour of the data
travelling it**; the whole composition reads as a machine you are watching run rather than a picture.*
**What is NOT taken:** its dark-on-dotted ground, its purple CTA, its 6px corners, its monospace chrome.

**Source — the rule that the layout IS the progression, and mono for every figure:** **refero style
`46156b44-5f16-42f5-8257-c921ba0385c5`** (Uniswap Cup, **pulled in full**). Its own words, quoted from
the reference: *"Sections are defined by large, explicit bracket lines … creating a high-energy,
competitive rhythm. Content is arranged in a clear, hierarchical grid, following the logical flow of a
tournament, with dense informational blocks positioned adjacent to connection lines."* And its Do:
*"Employ `ui-monospace` for all numerical data and critical, precise labels."*
**What is NOT taken:** Fuchsia Flare `#f50db4`, Midnight Ink `#000000`, its `#f2f2f2` canvas, its **0px
radius** — this product's radius grammar is law and 0px does not exist in it (`DESIGN.md` §3).

**What lands.** The hero becomes **one real job crossing the page, left to right, through the states it
actually has** — five cards on a ribbon, with `SLOT`'s twelve scattered rectangles deleted:

```
open ──▶ held ──▶ delivered ──▶ both ticked ──▶ settled
```

- Each card is `--r-card` (20px) on `--color-surface`, and carries a **port** on each edge:
  a `--r-xs` square filled with the **domain hue of the job currently on that edge**.
- The connector between two cards is that same hue. Direction is meaning, per `SYSTEM-9.md` §④ rule 2:
  work travels one way and the edge only ever animates that way.
- The card's figure (`n right now`) is `AnimateNumber` (Motion+, installed — see P5), in JetBrains.
- **The headline moves under the ribbon and stops being a wordmark.** `HEAD = "Pantara"` and the word
  "Meet" go. `SYSTEM-9.md` §⑤ rule 1 — *"No line that could appear on any other product"* — and
  **"Meet Pantara" is the most replaceable line it is possible to write.** Replace with the mechanism,
  which no other product can print:

  > **Nobody closes a job alone.**
  > *Two ticks, or it is not on your record.*

  Archivo, `clamp(44px, 7.2vw, 108px)`, `lineHeight: 0.92`, `letterSpacing: -0.04em` — DESIGN.md's
  compressed display, unchanged.

**This deletes BROKEN #1, #4 and #5 outright** — no clipped duplicate headline, no fixed slots claiming
to be a treemap, no unlabelled colour.

**At rest / no-JS:** the five cards, the five figures and the five connectors render in the served HTML
at their real values with the connectors already drawn. Motion only re-draws what is already there.

---

### P2 · ⛔ REAL JOBS ABOVE THE FOLD — a new band, replacing the twelve-tile rail (`page.tsx:139-186`)

**Source:** **refero screen `f3f667b2-4cc9-40c4-889c-2c3c682771e8`** (Deezer Jobs, **image opened at full
size**; and `DESIGN.md` already locks Deezer as the navigation authority, so this is inside the lock).
What it supplies: *the public page's content **is the inventory**. One heavy condensed title, a single
filter row directly beneath it, then immediately a three-column grid of real listings — each card a title,
a category pill, and right-aligned meta. No hero image. Nothing is summarised.*
**What is NOT taken:** its monochrome, its hairline-on-white cards, its 8px radius.

**What lands.** The twelve nameless tiles become **twelve field chips + eight actual open jobs**:

- A single row of twelve `--r-pill` chips, one per field, each carrying its hue as a **6px dot** and its
  live count — `Protocol Engineering · 16`. Chips are pills because they are interactive
  (`SYSTEM-9.md` radius grammar). Selecting one filters the grid **on the page**, without navigating.
- Below it, a three-column grid of real `BRICKS.filter(b => b.state === "open")` rows at `--r-card`, each
  showing: title · the field's hue as a left rule · `£` price in JetBrains · deadline · and the
  **acceptance test**, which is the thing no competitor's listing has. Card → `/brick/[code]` (verified
  200). "See all 84 open" → `/market`.
- **This answers Lens 2 directly.** Today a stranger leaves the front door never having seen one job.

**Reversible in one commit:** drop the grid, keep the chip row.
**At rest / no-JS:** the grid is server-rendered with the unfiltered set; the chip row is a set of real
`<Link href="/market?d=XX">`s that become in-page filters only once JS is present — so with JS off every
chip still navigates. **Rule 12 survives**: twelve chips × a hue dot + twelve hue left-rules + the hero
ports keep all twelve solids painted well over 200px².

---

### P3 · ⛔ TELL THE TRUTH ABOUT EIGHT STATES — replaces `page.tsx:188-218`

Fixes BROKEN #2. `BRICK_STATES.slice(0, 5)` goes. The band becomes **"Five ways it ends well. Three ways
it does not."** — the five on the ribbon, then the three the product currently hides, each with its
`STATE_MEANS` gloss verbatim from `palette.ts:36`:

- `disputed` — *"The two sides disagree. Money is frozen"* — and refusal #1 (`page.tsx:92`) is rewritten
  in the same pass so the page stops contradicting itself: *"Neither side can tick for the other. If you
  disagree, the money freezes where it is and nobody releases it by paying."*
- `expired` — *"The deadline passed and nobody took it"*
- `returned` — *"Handed back to the market"*

Ground: keep the TK amber room (`page.tsx:189`) — ink on `#f0a020` measures fine and it is the page's one
saturated room. The three failure states sit on `--color-ink` cards inside it, exactly as the five do now
(`page.tsx:204`), so the surface-step elevation rule is unchanged.

---

### P4 · ⛔ FIX THE SIX UNREADABLE TILES WITHOUT LOSING THE COLOUR — `page.tsx:151-169`

The tempting fix — swap `f.hue` for `f.room` — would drain the page and threaten `walk` rule 12. Take
Spotify's rule instead, which `SYSTEM-9.md` §① already names as this product's own: **the chrome is
monochrome, the content supplies the colour.**

```tsx
/* NOW — page.tsx:153-157 */
<Link … style={{ background: f.hue, color: "#fff", … }}>

/* PROPOSED — the tile keeps the full solid; the type moves onto an ink plate inside it */
<Link … style={{ background: f.hue, borderRadius: "var(--r-card)", padding: 6, … }}>
  <span style={{
    background: "var(--color-ink)", color: "var(--color-paper)",
    borderRadius: "var(--r-xs)", padding: "10px 12px 12px",
    display: "grid", gap: 4, alignSelf: "end",
  }}>
    <span className="display" style={{ fontSize: 19, letterSpacing: "-0.02em" }}>{f.name}</span>
    <span className="fig" style={{ fontSize: 14, fontWeight: 700 }}>{mfig(f.gbp)} · {f.n} open</span>
  </span>
</Link>
```

Measured consequence: every label goes from **2.11–2.95:1 → ~15:1**, the hue keeps 100% of its area, and
the elevation is a surface step, never a shadow (`SYSTEM-9.md` §②). Same treatment removes the
2.11–2.60:1 clipped-headline failures because P1 deletes the clip entirely.
Also: `Statement.tsx:77` `--color-ink-4` → `--color-ink-2` (1.99:1 → 7.4:1), which is what line 31 of the
same file already decided for the words.

---

### P5 · ⛔ THE FIGURES MOVE BECAUSE THE RECORD MOVED — Motion+ `AnimateNumber`

**Source: verbatim from `node_modules/motion-plus/dist/react-entry.d.ts:70-108`** (installed —
`package.json:17`). `SYSTEM-9.md` §④ names this exact mechanism for "a figure that changed".

```ts
type AnimateNumberProps = Omit<HTMLMotionProps<"span">, "children"> & {
    /** The number to display. Accepts `number`, `bigint`, or numeric `string`. */
    children: number | bigint | string;
    /** Locale(s) for `Intl.NumberFormat`. e.g. `"en-US"`, `["de-DE", "en-US"]`. */
    locales?: Intl.LocalesArgument;
    format?: Omit<Intl.NumberFormatOptions, "notation"> & { … };
    /** Override the animation transition. Applies to `y` (digit spin), `width` (resize), and `opacity`. */
    transition?: ComponentProps<typeof MotionConfig>["transition"];
    suffix?: string;
    prefix?: string;
    /** 1 — always spin upward · -1 — always down · 0/undefined — auto · (old,new)=>number */
    trend?: Trend;
};
```

Applied to the four foot figures (`Canvas.tsx:220-230`) and the ribbon's five counts, with
`trend={1}` on `settled and paid` — **money only ever goes up on this product**, so the digits only ever
spin up, and the direction is information rather than decoration (`SYSTEM-9.md` §④ rule 2).
`transition` resolves `lively` by name from `motion.theme.ts:60`, which is exactly the token's stated
job: *"a figure the record moved."*
**At rest:** `AnimateNumber` renders the real value as text; the spin only fires on a change. The
`data-figure` attribute already on `Canvas.tsx:227` (which `at-rest.mjs` check C reads) is preserved.

---

### P6 · ⛔ DELETE THE 1,800px SENTENCE AND GIVE THE STICKY BAND SOMETHING TO DRIVE

`Statement.tsx`'s stage (`minHeight: "200vh"`) is 34% of the page spent repeating the hero (BROKEN #3).
Two options, and I am taking the second:

1. delete the section outright — recovers 1,800px;
2. **keep the sticky mechanism and bind it to something worth watching.**

**Source: Motion UI component `motion://ui/react/scroll-spotlight`** — *"Copy lines that brighten as they
cross a reading band, **driving a sticky product visual**."* That is precisely the missing half: today the
band has copy brightening and **nothing to drive**.
⛔ **I could not dereference the URI** (see the header note), so **the co-ordinating pass must install it**
— `npx shadcn@latest add` writes into `src/components/motion-ui/`, which a tab agent may not run. The
existing `src/components/motion-ui/stagger-reveal/` proves the install path works and shows the restyle
standard (`Canvas.tsx:184-190`).

**What it drives, and this is mine:** one real settled job, disassembled. As the four lines cross the
reading band, the sticky visual beside them builds that job's row — the price lands, the deadline lands,
the test lands, then **the two ticks land and the row seals**. Four lines, ~1,100px, and the band is
finally *showing* what the words say. Cut from 1800 to ~1100px; the page loses ~700px and gains its only
explanatory sequence.
**At rest:** the row renders complete and sealed, and all four copy lines render at `--color-ink-2`
(≥7:1) — the resolve sharpens, it never switches on. That rule is already correctly stated at
`Statement.tsx:18-23` and must survive the rewrite.

---

### P7 · ⛔ THE CLOSE STOPS BEING A DEAD SCREEN — `page.tsx:249-279`

Today: a headline, a paragraph, two pills, 50% empty right half, **zero mechanisms**, then a 64px footer.
**Source: Motion UI section `motion://ui/react/footer-sticky-reveal`** — *"a sticky under-page footer
that fades and scales in as scroll uncovers it."* ⛔ Same caveat: **URI not dereferenceable from this
agent; the co-ordinating pass installs and restyles it.** It answers the exact fault — the last 720px of
the front door currently has nothing happening in it.

And the CTA itself becomes the product's own act — see TWO INVENTIONS and the SIGNATURE below.
Copy fix while in there: `page.tsx:256,264` hard-codes "six answers" twice; read the count from
`progression`/onboarding rather than typing it (BROKEN #13).

---

### P8 · ⛔ HOVER THAT IS WORTH HAVING — Motion+ `useMagneticPull` / `Cursor`

`globals.css:531` gives twelve saturated blocks a `brightness(1.08)` hover, which on `#c79a18` is
invisible. **Source: verbatim from `node_modules/motion-plus/dist/react-entry.d.ts:8-54`** (installed):

```ts
type CursorProps = {
    follow?: boolean;
    center?: Point;
    offset?: Point;
    spring?: false | SpringOptions;
    magnetic?: boolean | Partial<MagneticOptions>;
    matchTextSize?: boolean;
};
type MagneticOptions = { morph: boolean; padding: number; snap: number };

declare function useMagneticPull(ref: React.RefObject<HTMLElement | null>, pull?: number): {
    x: MotionValue<number>;
    y: MotionValue<number>;
};
```

**Bound to:** the twelve field chips in P2 and the five ribbon cards in P1. `useMagneticPull(ref, pull)`
where `pull` is set by the field's **open count** — a field with 16 open jobs pulls harder than one with
2. The magnetism is then a reading of the market, not a flourish, and it satisfies §④ rule 2 (it would
not read identically reversed: pulling *away* would be wrong).
⛔ `Cursor` renders a **portal** — it must not be mounted on this page without checking it against the
rail-free layout; propose `useMagneticPull` first, `Cursor` only if the co-ordinating pass wants it
product-wide.
**Count is bounded** (§④ rule 3): 12 + 5 = 17 subscriptions, fixed, not data-scaled.

---

### P9 · the small correctness list

| # | file:line | change |
|---|---|---|
| a | `Canvas.tsx:91` | `` `${1 + i === 1 ? 2 : 1} 1 0` `` → the bar's flex basis should be the field's **share of open value**, which is the treemap claim actually delivered in one dimension where it works. Also raises every 390 target off 25px. |
| b | `page.tsx:179` | *"the busiest field"* → *"the field with the most money open"*, or sort by `n` and keep the word. Same in the `Canvas.tsx:32` comment. |
| c | `page.tsx:182` | `12 / 12` means nothing — replace with `84 open · £7.2m` (the real totals the page already computes). |
| d | `page.tsx:114` | "Sign in" → `/` is not a sign-in. Either build the step or say what it does. |
| e | `page.tsx:134` | `accentWords` `"ticks"` never matches `"tick,"` — strip-compare or use `"tick"`. |
| f | `page.tsx:233,239` | delete the four decorative hue swatches, or bind each refusal to the field it most protects and label it. |
| g | `globals.css:548` | `.nav-wide { display: none }` under 700px kills the page's own navigation invention at 390. Collapse the two links into the header rather than deleting them. |
| h | `Canvas.tsx:81-120` / `122` | both heroes are always in the DOM. Once P1 lands, one composition should serve both widths. |
| i | `page.tsx:108` | the header uses static `MarkGrid`; `MarkLoop` (`Mark.tsx:34`) exists, plays *asked → confirmed → cleared*, and is the identity in motion. It belongs on the door more than anywhere else. |

---

## REFERENCES

### refero — every id, and what each supplies

| id | kind | state | mechanism taken | explicitly NOT taken |
|---|---|---|---|---|
| `73fd997a-41ba-4b97-943b-af1a7d852eea` | screen (fal.ai workflow) | **image opened, full** | left-to-right connected cards with **square ports** on their edges and **coloured edges whose colour is the data travelling them**; the composition reads as a machine running | its dotted dark canvas, its purple CTA, its 6px corners |
| `f3f667b2-4cc9-40c4-889c-2c3c682771e8` | screen (Deezer Jobs) | **image opened, full** | the public page **is the inventory**: one heavy condensed title, one filter row, then real listings immediately — title, category pill, right-aligned meta | its monochrome, its hairline-on-white cards, its 8px radius |
| `46156b44-5f16-42f5-8257-c921ba0385c5` | style (Uniswap Cup) | **pulled in full** | *"the logical flow of a tournament, with dense informational blocks positioned adjacent to connection lines"*; **monospace for every figure and every precise label** | Fuchsia Flare `#f50db4`, Midnight Ink `#000000`, Canvas White `#f2f2f2`, **0px radius** |
| `a0f473eb-0310-4df5-b5f6-5bc124ad5954` | style (Operate) | pulled in full | considered and **rejected**: its ledger-grid hero is the terminal `DESIGN.md` overruled in v1. Recorded so the next round does not re-search it | everything |
| `654d0238-ed16-49d7-b0af-562a3f1b2cd1` | style (Spotify) | via `SYSTEM-9.md` §① | *chrome monochrome, content supplies colour* → the ink label-plate inside the coloured tile (P4) | its dark canvas, its greens |
| `5bc5e717` (Composer) · `3b1f007e` (Raw Materials) · `137e85e2` (Pop Manifesto) | styles, round 1 | already in `Canvas.tsx:28-44` | **P1 retires Composer's scattered-block hero.** Raw Materials' numbered tiles survive in P4; Pop Manifesto's saturated field survives as the TK room in P3 | — |

### Motion+ — URIs named, and what is verbatim vs. what must still be dereferenced

⛔ **`ReadMcpResourceTool` is not available to this agent, so no `motion://` URI was dereferenced.**
Everything marked **VERBATIM** is copied from the installed package and is real source.

| source | state | supplies |
|---|---|---|
| `node_modules/motion-plus/dist/react-entry.d.ts:70-108` — `AnimateNumberProps` | **VERBATIM, quoted in P5** | figures that move because the record moved; `trend`, `format`, `transition` |
| `…/react-entry.d.ts:8-54` — `CursorProps`, `MagneticOptions`, `useMagneticPull` | **VERBATIM, quoted in P8** | magnetism whose strength is a field's open count |
| `…/react-entry.d.ts:126-222` — `TickerProps` | **VERBATIM, quoted in INVENTIONS** | `velocity`, `hoverFactor`, `gap`, `fade`, `axis`, `safeMargin`, `loop`, `align` |
| `src/components/Ticker.tsx:1-67` | **real in-repo usage** | the house's own restyle standard for `Ticker`, and its four stated reasons for never hand-rolling a marquee |
| `motion://docs/react/react-ticker` | named, **not dereferenced** (Motion+ gated on the public page) | the perpetual tape |
| `motion://examples/react/hold-to-confirm` (MotionScore B) | named, **not dereferenced** | press-and-hold drives a progress `MotionValue` that drives several other values — the mechanism for the SIGNATURE |
| `motion://ui/react/scroll-spotlight` | named, **not dereferenced — install required** | copy lines brightening across a reading band **driving a sticky product visual** (P6) |
| `motion://ui/react/footer-sticky-reveal` | named, **not dereferenced — install required** | the close and footer stop being a dead 720px (P7) |
| `motion://ui/react/hero-editorial-stagger` | **already installed** at `src/components/motion-ui/stagger-reveal/` | the headline stagger, reused for P1's new headline; `splitText` at `stagger-reveal/index.tsx:79` |
| `motion.theme.ts:57-61` | in-repo | `snap` chips · `ui` filters · `gentle` the ribbon · `lively` the figures and the seal · `ambient` the tape |

**Sections I am naming for the co-ordinating pass to install:**
`motion://ui/react/scroll-spotlight` and `motion://ui/react/footer-sticky-reveal`. Both must be restyled
to Pantara exactly as `stagger-reveal` was — every Tailwind utility and shadcn token stripped, and the
section's `visibility: hidden`-until-fonts removed, for the reason already written at `Canvas.tsx:184-190`.

---

## SIGNATURE

# ⛔ THE SEAM

**The one object on this page that exists nowhere else in the product, and that a member would recognise
from across a room.**

A job on Pantara is one row that **two people have to close**. Nothing in the build draws that. `Mark.tsx`
has the grid, `brick.tsx` has the card, `block.tsx` has the elbows — none of them shows the *join*.

**The Seam is a rule broken in the middle, with a tick head at each end.**

```
holder ──────────✓    ✗    ✓────────── issuer          ← open: two halves, a gap between them
holder ──────────✓════════✓────────── issuer          ← sealed: the halves meet, once
```

- **At rest it is OPEN** — two `--color-ink` half-rules, each ending in a tick head, with a visible gap.
  Both heads and both names are legible in the served HTML with JS disabled. The gap is the product.
- **One tick alone does nothing.** Tick the holder's head and its half turns `--color-verified`; the gap
  does not close. That is the whole argument made physical: *"Neither side can tick for the other."*
- **When both heads are ticked the two halves travel toward each other and meet**, once, on `lively`
  (`motion.theme.ts:60` — the only token allowed to overshoot, and its stated job is *"a seal landing when
  both parties have ticked"*). Confirm green is spent here and, per `SYSTEM-9.md` §②, **only** here.
- It renders at **hero scale once** on the front door, and as a **20px glyph on every job row** in P2, so
  a stranger learns the grammar at full size and then reads it small for the rest of the page.
- **It is not a pill, not a card, not a room** — it is a rule with two heads, so it takes no radius token
  and breaks no grammar. Nothing else in Pantara is this shape.

**Why this and not a nicer object:** the three rejections have all been of *compositions*. A composition
can be rebuilt a fourth time and rejected a fourth time. The Seam is not a composition — it is the
product's single irreducible claim drawn as a shape, and it is the thing that would go on the side of the
building.

---

## TWO INVENTIONS

### ① VISUAL / MOTION — **THE TAPE OF WHAT IS FINISHED**

**A perpetual horizontal tape of real settled jobs, where each item's WIDTH is its consideration and its
COLOUR is its field.** Money is drawn, never written (`DESIGN.md` §"Complaint 1"). The tape is the only
thing on the page that never stops — and it never stops for a reason a stranger can state: *the record
does not stop.*

**Source — `TickerProps`, VERBATIM from `node_modules/motion-plus/dist/react-entry.d.ts:126-222`:**

```ts
interface TickerProps<TagName extends keyof HTMLElements = "div"> {
    items: react__default.ReactNode[];
    /** The axis along which the ticker scrolls. @default "x" */
    axis?: "x" | "y";
    /** The velocity of the ticker scroll in pixels per second. Defaults to 50. */
    velocity?: number;
    /** Factor by which the velocity is multiplied when the ticker is hovered. Defaults to 1. */
    hoverFactor?: number;
    /** The gap between ticker items in pixels. Defaults to 10. */
    gap?: number;
    align?: "start" | "center" | "end" | "stretch";
    /** An optional MotionValue to control the ticker's offset externally. */
    offset?: MotionValue<number>;
    /** The length of the fade at each end of the container. @default 0 */
    fade?: number | `${number}%`;
    loop?: boolean;
    safeMargin?: number;
    as?: TagName;
}
```

`src/components/Ticker.tsx:1-30` already records why this component and never a hand-rolled marquee — it
clones only what the container needs, it stops for keyboard focus, `hoverFactor` slows rather than
freezes, and it honours reduced motion untold. Use the same settings family:
`velocity={22} hoverFactor={0.12} fade={48} gap={2}`, `ambient` from `motion.theme.ts:61`.

- **Bound to:** `BRICKS.filter(b => b.state === "settled")`, newest first — 913 real rows.
  Each item: a block whose **width = `totalGbp(b.consideration)` scaled**, filled with `DOMAIN_HUE[b.domain].solid`,
  carrying the settled date in JetBrains and the **Seam glyph, sealed**.
- **Hovering an item slows the tape and opens its row**: the two names, the price, the test it passed.
  The one thing a stranger cannot get anywhere else is *proof that jobs actually close here*, and this is
  that proof, running, all the time.
- **Reversed in one commit:** replace `<Ticker items={items} … />` with `<div style={{display:"flex"}}>{items}</div>`.
  The items are identical; only the motion goes. **That is also the no-JS rendering**, so the at-rest
  state is the reversal — the tape is complete and legible before it ever moves.
- **Count is bounded:** one `Ticker`, one clock, regardless of 913 rows.

### ② FUNCTIONAL — **THE DOORWAY: PRICE YOUR JOB BEFORE YOU HAVE AN ACCOUNT**

**One line in the hero: *"Say what you want."* Type it. The page answers from the real record, live,
before you sign anything.**

Nobody asked for this. It is the strongest possible argument for the account, and it is `SYSTEM-9.md` §⑥'s
own rule — *"every answer pays off before the next question"* — moved to **before** the first question.

You type a job and the page answers, from `BRICKS`, `MEMBERS` and `standingOf` — no model, no guess:

- **which field it landed in**, and the chip lights in that field's hue;
- **the median settled price in that field** — and where the record is thin, it *refuses*:
  *"Under nine settlements in Introductions, so there is no price"* (`page.tsx:95`'s own refusal,
  finally demonstrated instead of asserted);
- **how many members already clear it** — *"11 people have settled work in Security & Audit at this size"*;
- **how long it took the last three** — drawn as three Seams on a timeline, not written.

Then the chain follows, because §Lens 4 says do not build half a mechanism:
**"Post it" → `/onboarding` with the field, the price band and the size already answered** — three of the
ten §⑥ questions filled in before the form opens, and the member sees the first two payoffs on arrival.

- **Bound to:** `lib/seed.ts`, `lib/taxonomy.ts` (domain match), `lib/fmt.ts` (`totalGbp`), `lib/standing.ts`.
  All already imported by `page.tsx:5-11`. No new data.
- **Reversed in one commit:** replace the input with the current `Get started` pill. The answer panel is
  derived, so it disappears with it.
- **At rest / no-JS:** the panel renders **server-side, pre-filled with one real worked example** — a real
  open job, its real field, its real median, its real clearers. A stranger with JS off reads a complete,
  true answer; JS only makes it *theirs*. The box is never empty and never a start value.
- **Motion:** the field chip resolves on `snap` (0.14s); the median figure lands with `AnimateNumber`
  `trend={0}` on `lively`; the refusal, when the record is thin, does not animate at all — a refusal that
  arrives with a flourish is a refusal nobody believes.

---

## PROPOSED — shared

*Nothing below is applied by this tab. `ROUTES.md` grants no write access and I have taken none.*

| # | file | change | why it cannot be done inside this tab |
|---|---|---|---|
| S1 | `src/app/page.tsx:22` | the index describes `/welcome` as *"The bricks assemble into the mark as you scroll."* — **untrue since the second rejection**; the monolith and the Assembly were deleted (`Canvas.tsx:49`). Standing rule 5: the index is the founder's only window and it is currently describing a page that does not exist. | owned by **Home** |
| S2 | `src/components/Shell.tsx:77` | the rail's **"Log out" points at `/welcome`**, so the front door is also the just-logged-out page and greets a returning member with "Meet Pantara". Propose `/welcome?out=1` and a returning state on this tab. | shared, 21 tabs |
| S3 | `src/app/globals.css:21-24` + `:169` | **`--color-ink-4` `#b8b1bd` measures 1.99:1 on paper and is used as *type*** here (`Statement.tsx:77`) and in `globals.css:169`. It is not a text colour anywhere. Propose barring it from `color:` product-wide and widening `walk` rule 17 to catch it — today rule 17 is scoped to `.rail, header` (`walk.mjs:127`) so this page's 31 failures are invisible to the gate. | `globals.css` is inherited by every tab |
| S4 | `SYSTEM-9.md` §② | **add the missing half of the `solid`/`deep` rule.** §② covers text on a `room`. It says nothing about text on a `solid`, and **six of the twelve hues cannot carry white** (measured: GR 2.11, TK 2.15, DS 2.22, IT 2.36, CP 2.60, IN 2.95). Propose: *"White on `solid` is legal for six hues and illegal for six. Type over a `solid` fill sits on an ink or paper plate — the fill is the content's colour, the plate is the chrome."* Taken from Spotify, already cited in §①. Marked **`raised`**, and P4 builds inside it either way. | `SYSTEM-9.md` is never opened for writing by a tab |
| S5 | install | `npx shadcn@latest add` for **`motion://ui/react/scroll-spotlight`** (P6) and **`motion://ui/react/footer-sticky-reveal`** (P7), restyled to Pantara to the `stagger-reveal` standard. | installs write into shared component paths |
| S6 | tooling | **`ReadMcpResourceTool` was absent from this agent's tool set**, so no `motion://` URI could be dereferenced by any round-two tab agent configured the way I was, and `WebFetch` is gated by Motion+ membership. If twenty agents ran without it, **every tab's Motion+ research is URI-level only.** Worth checking before round three. | affects all twenty tabs |
| S7 | `src/lib/progression.ts` | already queued in `ROUND-9.md`, restated with evidence: `/welcome` is in no progression, and the only inbound links are the index card (S1) and the logout control (S2). §Lens 6 re-opens the unlock logic; the front door needs a row in whatever replaces it, if only to say it is the one surface that is never unlocked. | the sweep's own scope |
| S8 | `scripts/walk.mjs:388` | rule 12 currently checks `/welcome` paints ≥8 hues. It passes 12/12. Propose it also assert the inverse — **that no painted hue on the door is unlabelled** — which would have caught BROKEN #5 (six of twelve blocks naming nothing) and #11 (four decorative swatches) automatically. | `walk` is shared tooling |

---

### ROUND-9 row (for the co-ordinating pass to write, not me)

`| **The Front Door** \`welcome\` | R | | | |` — researched, `notes/welcome.md` written, **not implemented.**
