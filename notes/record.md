# record — round 3

**Tab:** My Record · `record` · `/record` → `/record/[handle]` · `/record/[handle]/[list]`
**Ground:** `SURFACE_HUE.record = DOMAIN_HUE.IN` — solid `#0fa8a0`, room `#dcf4f3`, deep `#09625e`.
**Driven 2026-09-17 on `localhost:3300` with a private Playwright context** (the shared MCP browser is
being navigated by twenty-one other agents; every number below comes from `chromium.launch()` in my own
scratchpad, not from the shared tab). Six members opened at 1440×900 and 390×844: `ines` (own, 32
confirmed), `kasper` (143 confirmed, tier-2 face), `lucia` (a redacted row), `greta` (empty), plus
`/record/bea/followers`.

---

## ⛔ FIRST, THE ROUND-TWO STATUS, BECAUSE IT IS NOT WHAT I WAS TOLD

I was briefed that round two's faults are fixed. **One of eleven is.** I verified each in the running
build rather than in the commit log, and I am reporting the correction rather than re-filing the faults.

| round 2 | claim | state on 2026-09-17 | how I know |
|---|---|---|---|
| **B1** credential leaked / anyone could issue | **CLOSED** ✅ | `/record/lucia` prints `Compliance engagement — subject withheld · band C`; the string `CM-0220` appears nowhere in `document.body.innerText`; the panel reads *"10 public… Only they can issue it."* — and `10` is the honest denominator against 11 wall rows | commit `76698c9`, verified on the page |
| B2 wall overflow is a `<span>` | open | `"103 more confirmed rows on this wall."` — `tagName: "SPAN"`, `closest("a,button") === null` | measured |
| B3 own record speaks in third person | open | all six strings still present, incl. `<h2>Work they accepted from other people</h2>` on your own page and `You are in Greta Söderberg` in the topbar | measured |
| B4 empty record reads as active | open | see §BROKEN 8 and 9 — it is **worse** than round two described |
| B5 radius grammar on buttons | open | `Follow` = `14px`; `FollowRow` = `10px` **× 52 on one page**; `Set a picture` = `10px` | measured |
| B6 figures without denominators | open | `Where the work sits` renders 8 bars and `/\d/.test(panel.innerText) === false` |  measured |
| B7 credential chain stops at the modal | open | the dialog's complete control list is `["Close"]` | measured |
| B8 other record has one action | open | complete action list on `/record/kasper` below |
| B9 follower list unnavigable | open | `showing 48` of 53, no search, no sort, `LayerHead`'s `actions` slot still unused |
| B10 right column collapses | open, **worse** | 2,088 × 511px blank on `ines`; **3,210 × 511px on `kasper` = 1.64 million px²** |
| B11 eleven dead imports | open | `page.tsx:8–19` unchanged; `Stagger`, `StaggerItem`, `Reveal` still imported and unused |

**And the page got bigger, not smaller, since round two measured it.**

| | round 2 | now | Δ |
|---|---|---|---|
| `/record/ines` @1440 | 4,502px | **4,885px** | +383 |
| `/record/ines` @390 | 7,767px | **8,302px** (9.84 screens) | +535 |
| `/record/kasper` @390 | 9,151px | **9,046px** (10.72 screens) | −105 |

---

## MEASURED

### Shape

| view | w | scrollH | screens | elements | tabbable | buttons | links | shadows | horiz |
|---|---|---|---|---|---|---|---|---|---|
| `/record/ines` | 1440 | 4,885 | 5.43 | 1,867 | 102 | 38 | 65 | **0** | none |
| `/record/ines` | 390 | 8,302 | **9.84** | 1,867 | 92 | 38 | 65 | 0 | none |
| `/record/kasper` | 1440 | 5,536 | 6.15 | 2,015 | 73 | 3 | 71 | 0 | none |
| `/record/kasper` | 390 | 9,046 | **10.72** | 2,015 | 63 | 3 | 71 | 0 | none |
| `/record/lucia` | 1440 | 2,976 | 3.31 | 1,207 | 41 | 3 | 39 | 0 | none |
| `/record/greta` | 1440 | 1,992 | 2.21 | 665 | 27 | 3 | 25 | 0 | none |
| `/record/bea/followers` | 1440 | 3,202 | 3.56 | 1,302 | 117 | 53 | 65 | 0 | none |

All six return `200` in 1.37–1.49s (networkidle, cold). **Zero console errors, zero warnings, zero page
errors at both widths on all six.** `/record` returns `307` → `/record/ines`. `box-shadow` count is 0
everywhere — `SYSTEM-9` §② holds.

### Radius census · `/record/ines` @1440

`14px`×54 · `10px`×42 · `9999px`×27 · `3px`×18 · `20px`×11 · `2px`×7 · `1.5px`×6 · `5px`×1 · `40px`×1.
Sub-10px values are all glyph geometry inside `DomainMark`. **No stray `8px` or `99px` on this tab** —
the two `SYSTEM-9` flags do not apply here.

**But the grammar is broken on elements that actually paint.** Filtering `a[href],button` to those with
a background or a border (a raw `<a>` wrapping a styled `<div>` has no radius of its own and is a
measurement artefact — I excluded those):

| route | `9999px` | `14px` | `10px` | `0px` |
|---|---|---|---|---|
| `/record/ines` | 10 | 6 | 2 | 2 |
| `/record/kasper` | 2 | 6 | 1 | 0 |
| `/record/bea/followers` | 1 | 1 | **52** | 0 |

`/record/bea/followers` renders **52 painted controls at `--r-xs`**. `--r-xs` means *a control surface,
an input, a tile*. These are Follow buttons.

### ⛔ CONTRAST — three live failures, each verified twice

Method: for every element with a text child, take a `Range` over the text node, hit `elementsFromPoint`
at the glyph centre, slice the stack from the element downwards, composite every non-transparent layer
bottom-up. That reads absolutely-positioned siblings the way the browser paints them. **Every number
below I then re-derived by hand from the sRGB luminance formula, and checked the ground against the
token in `globals.css`.**

| where | fg | painted bg | size/weight | measured | needs | file |
|---|---|---|---|---|---|---|
| `£387k` / `£2.9m` / `£275k` — *settled to them* | `#c79a18` | `#ffffff` | 30px / 800 | **2.60:1** | 3.0 | `page.tsx:173` |
| `Followers` breadcrumb | `#0fa8a0` | `#fbf9f7` | 13.5px / 700 | **2.80:1** | 4.5 | `Layer.tsx:45` |
| `Followers 53` active pill | `#ffffff` | `#0fa8a0` | 12.5px / 600 | **2.95:1** | 4.5 | `Layer.tsx:53–54` |

All three are the **same fault**: `solid` used to write. `SYSTEM-9` §② — *"`solid` fills. `deep` writes"*
— and commit `3d8f85c` applied that product-wide and missed these. `--color-surface` is `#ffffff`
(`globals.css:19`), so the gold stat sits on pure white: `DOMAIN_HUE.CP.deep #775c0e` on white is
**6.32:1**, so the fix is a 2.4× improvement with no design change.

⛔ **AND THE FIX IS BLOCKED BY A MISSING TOKEN.** `grep -c "d-cp-deep\|d-pr-deep\|d-in-deep"
src/app/globals.css` → **`0`**. The twelve state hues have `--color-*-deep`; the **twelve domain hues do
not**. `page.tsx:173` passes a CSS var, so it cannot reach `DOMAIN_HUE.CP.deep` at all. See §SHARED 1.

Also still live and still wrong: `earnedFace` tier 2 paints the `Verdigris` chip `#0e8f6f` on
`#effafa` = **3.81:1** at 13px/600. Round two flagged the h1 (`3.53:1`, which passes the 3:1 large-text
threshold and my sweep therefore did not raise); the **chip** fails the 4.5 one. Same token, different
element — worth naming so the co-ordinating pass fixes both.

### The hero

1440: room `1300 × 410` at y=72. `h1` at x=240 w=463 → ends **x=703**. Dial at **x=1178**, 176×176.
**A 475 × 410px field of flat teal between the name block and the dial — 194,750px², the largest empty
region above the fold.** The avatar renders **twice** (y=160 size 64, y=376 size 56), 216px apart, same
red diamond — at a glance it reads as a duplicate.

390: hero is **765px tall of an 844px viewport — 90.6% of the first screen is one band.** The dial sits
at y=592; the KeyLine at y=867, i.e. **below the fold**. `Set a picture` is a black solid pill, the
single loudest control on a surface whose entire argument is that you cannot write it.

### The KeyLine

Ten cells, hairline-divided. At 1440 all ten fit (last ends x=952 of 1300). **At 390 `clientWidth 362`,
`scrollWidth 981` — cells 3 through 9 are off the right edge. Seven of ten figures, 63%, are behind a
horizontal scroll.** `scroll-snap-type: none`; the only affordance is a 30px `mask-image` fade; `::after`
content is `none`.

`jobs accepted` (`social.ts:79` — bricks **this member issued** where both ticked) sits 112px from
`people worked with` and 121px from `work confirmed`. Three adjacent counts, overlapping nouns.

### The wall

| | ines | kasper |
|---|---|---|
| rendered rows | 32 (all) | **40 of 143** |
| row height @1440 | 71px uniform | 71px uniform |
| row height @390 | **115 / 97px** (ragged) | **97 / 115px** |
| distinct left-bar colours | **1** (`rgb(18,183,106)`) | **1** |

At 1440 the row is `[4px bar][38px mark][543px title][55px date][47px money]` on a 767px row. The
longest title measured is 317px wide. **≈280px of dead space per row, 40 rows = 11,200px² of nothing,
and the date and money are stranded at the far right.**

At 390 the date column has `width: 0, height: 0` — `.hide-md` (`page.tsx:378`) removes it. **A
professional history with no dates at all on a phone.** And `81 elements on /record/ines and 64 on
/record/kasper` have `scrollWidth > clientWidth` with clipped overflow: `"Launch contract and
distribution logic"` needs 261px and gets 209; `"Lucía Fernández-Ortiz"` needs 125 and gets 87.

### The credential

| | measured |
|---|---|
| picker well | `487 × 172px`, `scrollHeight 911`, 32 children → **18.7% of its own content visible** |
| checkbox hit box | `485 × 28` @1440, `336 × 28` @390 — 32 of them |
| `Issue` at rest | `disabled: true` |
| tab index of first checkbox | **61 of 102** |
| tab index of `Issue` | **95 of 102** — only 6 stops exist after it |
| position @390 | y = **7,639** of 8,302 = **92.0% scroll depth**; `Issue` at y=7,820 = 94.2% |
| modal | `620 × 571`, `border-radius: 40px` ✅, control list = `["Close"]` |
| **Escape closes it** | **`false`** |

### The right column

| route | left col | aside | blank below the aside |
|---|---|---|---|
| `/record/ines` @1440 | y 1529 → 4805 | y 1529 → 2717 | **2,088 × 511 = 1.07M px²** |
| `/record/kasper` @1440 | y 1221 → 5456 | y 1221 → 2246 | **3,210 × 511 = 1.64M px²** |

On Kasper **59% of the grid's right half is blank paper.**

`Standing over time`: an SVG `463 × 70` containing **2 drawable nodes** and **0 hover targets**. No axis,
no scale, no readout. `Where the work sits`: 8 bars, `anyDigits === false`. `Dial`: `cursor: auto`, not
inside a link, no `<title>` — **the largest object on the page does nothing.**

### Mobile order — `/record/kasper` @390

`Work inside projects` 1310 · **`The wall` 2004 → 6772 (4,768px)** · `How you two are connected` 6798 ·
`Work they accepted` 7202 · `Standing over time` **7885** · `Where the work sits` 8101 · `The repeat
discount` 8311 · `Portable credential` 8463 · `Rooms` 8704 · `The personal card` 8828.

**Every interpretive panel on the tab lives in the last 13% of the scroll.** A reader gets 4,768px of
raw rows before one line that explains them.

### Motion inventory

`/record/ines` @1440: **13 elements with a non-`none` `animation-name`**, 85 with a transition, 47
`.hoverable`, **1 `.arrive`**, on a 4,885px page with 1,867 elements. The only hover state on the entire
tab is the shared `.hoverable:hover { transform: translateY(-3px) }` (`globals.css:255–256`); I confirmed
it on a wall row — `none` → `matrix(1,0,0,1,0,-3)`, background unchanged. `/record/greta` has **1**
animated element in total.

### Interactions, read out of the DOM

Complete action list on `/record/kasper` after removing the 40 wall rows:
**`Follow` · `61 followers` · `62 followers` · `59 following` · 4 project links.** That is everything a
visitor can do on a stranger's professional record on a hiring platform. Clicking `Follow` toggles
`Following → Follow` in place (correct); its radius is `14px` (wrong).

---

## BROKEN

**New in round three. Round two's eleven are tabulated above and not re-filed.**

### 1 · ⛔ THE CREDENTIAL CONTRADICTS ITS OWN DISCLOSURE CLAUSE, FOUR LINES APART

`src/components/Credential.tsx:174–178` prints:

> **What this document does not say** — *Nothing beyond the band: no count, no standing, no counterparties.*

`Credential.tsx:167–168`, rendered **above it inside every entry**, prints:

```tsx
<Micro>Counterparty class · {MEMBER_BY_HANDLE[b.issuer]?.kind}</Micro>
<Micro>Accepted by {MEMBER_BY_HANDLE[b.issuer]?.name ?? "—"}</Micro>
```

And `:183` prints `binds exactly these {picked.length} entries` — a count.

**Reproduce:** `/record/ines` → tick any two rows → `Issue`. The dialog's own text, verbatim from the
DOM: `… Accepted by Lucía Fernández-Ortiz … Accepted by Priya Raghunathan … What this document does not
say · Nothing beyond the band: no count, no standing, no counterparties. … binds exactly these 2
entries`.

This is the worst fault on the tab because of *where* it is. `SYSTEM-9` §standing-rule-7: **a refusal
names its own clause.** This refusal names a clause the same document breaks twice, and it does it on
the one object the product makes for people outside it. **The clause is not wrong — the entries are.**
The entries should disclose what the clause promises: band, class, date, seal. Not a name.

### 2 · `sha256:` IS SIXTEEN HEX CHARACTERS

`Credential.tsx:61`:

```tsx
const digest = `sha256:${hash(handle + picked.join("|")).toString(16).padStart(8, "0")}${hash(picked.join("|") + handle).toString(16).padStart(8, "0")}`;
```

`hash()` returns a 32-bit integer, so this is **64 bits printed as 16 hex characters and labelled
SHA-256, which is 256 bits and 64 characters.** Measured on the page: `sha256:143d2478349c5aae`.
On a document whose entire function is to be checkable, the one cryptographic claim it makes is false to
anybody who knows what the word means. Either name it honestly (`pantara:digest:…`) or widen it.

### 3 · THE DIALOG TRAPS NOBODY AND ESCAPE DOES NOTHING

`Credential.tsx:130` is `role="dialog" aria-label="Portable credential"` with no `onKeyDown`, no focus
move, no focus trap, no `aria-modal`. **Measured: after `Escape`, `document.querySelector('[role=dialog]')`
is still present.** The scrim closes on click (`:126`) and the `Close` button works; the keyboard has no
way out of the one modal in the tab.

### 4 · ⛔ THE COUNTERPARTIES' OWN WORDS ARE COMPUTED, DISCARDED, AND RENDERED NOWHERE

`Approval` carries `note: string` (`types.ts:367`) — *what the person who ticked actually wrote*.

`grep -rn "counterparty === handle" src/` returns **exactly one line in the whole codebase**:

```ts
// src/lib/standing.ts:105
const accepters = new Set(
  APPROVALS.filter((a) => a.by === "issuer" && a.counterparty === handle).map((a) => a.handle),
);
```

It maps to `.handle`, drops `.note`, drops `.at`, drops `.brick`, and takes `.size`. **58 people wrote 143
sentences about Kasper's work and the record renders the number `58`.**

Meanwhile `page.tsx:287–305` renders `APPROVALS.filter(v => v.by === "issuer" && v.handle === handle)` —
the notes **this member wrote about other people**. So the record shows the subject's own words about
strangers and none of the strangers' words about the subject.

**On the one tab whose claim is that only your counterparties can write it, the counterparties' writing
is in the data and on no surface.** This is the finding round three exists for. See §PROPOSED R1–R2.

### 5 · THE BUILD'S OWN QA SCRIPT IS SHIPPED AS A MEMBER'S PROFESSIONAL ACCEPTANCE NOTE

`src/lib/seed.ts:851–856`, `ISSUER_NOTE`:

```ts
"Accepted. The figures reproduce on our side at the stated throttle.",
"Read at 1440 and at 390. The keyboard path completes. Accepted.",
"Matches the scope hash. Accepted and released.",
```

**Reproduce:** `/record/greta`, scroll to *Work they accepted from other people*. Three consecutive rows
read *"Read at 1440 and at 390. The keyboard path completes. Accepted."*, *"Matches the scope hash."*,
*"Read at 1440 and at 390…"* — **the same sentence twice in one screenful, and it is this repository's
own acceptance criterion** (`CLAUDE.md` §⑤.2, `walk`). It is on `lucia`, `kasper` and `ines` too.

`walk` rule 15 forbids a line that could appear on another product. This line could not appear on **any**
product; it is a line from this product's build process, printed as a lawyer's sign-off.

### 6 · THE EMPTY RECORD'S ENTIRE ANALYTICAL COLUMN IS A FORMULA RUN OVER NOTHING

`/record/greta`, `aside` at y=704, height 270. It contains exactly two panels:

1. `page.tsx:331–340` — *"The k-th job for the same client counts for 1/k. **0** confirmed jobs weigh
   **0.0** once repeats are discounted, across **0** different clients."*
2. The personal card, whose `Open it` renders as a near-invisible ghost pill on the peach ground.

That is the whole right column of an empty record. The wall renders a grey glyph, one sentence, **and no
route out** — no *Find work*, no *Say what you will accept*. `/record/greta` has **one** animated
element and **27** tab stops.

### 7 · `greta`'s BAND REASON AND HER KEY LINE SAY THE OPPOSITE THING IN THE SAME WORDS

`standing.ts:113` sets `bandReason = "No accepted deliveries yet"` when `delivered === 0`.
`social.ts:79` computes `gave = BRICKS.filter(b => b.issuer === handle && both ticked)` and `:92` labels
it `jobs accepted`.

**On `/record/greta`, 378 vertical pixels apart:** `No accepted deliveries yet` and `27 · jobs accepted`.
Same participle, opposite direction, one screen. §AA4 fixed a collision of exactly this class once
already. This is not a naming preference — it is a page asserting *p* and *¬p*.

### 8 · `Rooms` RENDERS TWO IDENTICAL DEAD CHIPS

`page.tsx:349–354`. On `/record/lucia` the Rooms panel is
`The Assurance Room · England & Wales Counsel · A room that hides its roster · A room that hides its
roster`. Two visually identical non-link chips side by side. A control that does nothing, rendered twice,
is worse than one — it reads as a render bug.

### 9 · THIRTY-TWO 28px HIT TARGETS, AND A THIRD OF THE KEYBOARD PATH IS CHECKBOXES

`Credential.tsx:98–108`. 32 `<button>`s at `485 × 28` (1440) / `336 × 28` (390). **28px fails every touch
guideline.** They occupy tab stops **61–94 of 102** — 33% of the keyboard path of the whole page is one
collapsed 172px well showing 18.7% of itself.

### 10 · AT 390 THE WALL LOSES ITS DATES AND CLIPS 81 STRINGS

`page.tsx:378` — `.hide-md { display: none }` below 760px removes the date column entirely
(`width: 0, height: 0` measured). Row heights become `115px` and `97px` because `accepted by <long name>`
wraps unpredictably. 81 clipped nodes on `ines`, 64 on `kasper`.

---

## PROPOSED

> ## ⛔ THE THESIS, IN ONE SENTENCE
> **The record's claim is that the member cannot write a word of it. The surface renders the JOBS and
> hides the SIGNATURES — so round three turns it inside out: the primary object of a record is not the
> job, it is the countersignature, and the person who put it there.**

143 rows, one green bar repeated 143 times carrying zero variance, and the 58 people who made those rows
true reduced to the digit `58` inside a horizontal scroller with 63% of its cells off-screen. Their
written words are in `APPROVALS` and on no surface. Everything below follows from that.

⛔ **Provenance, stated plainly per `BRIEF-9` §④.1b: I have no `ReadMcpResourceTool` in this session**, so
I could not open the bodies of the `motion://` examples that `search-motion-source` named. I did not
paraphrase them. Every Motion API below is read from **installed source** —
`node_modules/motion-plus/dist/react-entry.d.ts` (`motion-plus@2.12.0`) and `motion@13.2.0` — and every
URI is listed exactly in §REFERENCES for the co-ordinating pass to resolve. Durations resolve by name
from `motion.theme.ts`; none is mine.

### R1 · ⛔ THE COUNTERSIGNATURE INDEX — the new primary object of the tab

**Take from: Enode, refero screen `9aba749f-03f8-4e41-a569-0a1c908cb6a8`** (opened as an image). It is the
reference furthest from this product — Pantara is 100% cards on `--color-surface`; Enode has no cards at
all. Its mechanism, exactly as drawn:

- **A group header row that carries its own count on the same line**, name at weight, count in quiet grey
  immediately beside it: `Acura  2 interventions` · `Alfa Romeo  2 interventions` · `Audi  14 interventions`.
- **Member rows at ~20px pitch with no card, no per-row background, no per-row divider.** The group
  header is the only structure on the page.
- **One column-header row in small grey caps** naming every column — appearing once, not per row.
- **Status as a small inline coloured token, not a pill**: `Live` green, `Beta` amber, a `◐2 / ⚪3` dial.
- **The export stated as a sentence directly under the title**: *"Download a CSV version of the table
  here."* — not a button.

**What is NOT taken:** its white/olive palette, its 0px radius, its left documentation nav, its
`Beta`/`Live` vocabulary. Pantara's ground, radii, three faces and twelve hues are unchanged.

Pantara's version replaces both the wall's 40-of-143 cards **and** the credential's 172px well:

```
WHO ACCEPTED THIS WORK           143 confirmed · 58 people · 2023–2026 · £2.9m
─────────────────────────────────────────────────────────────────────────────
ACCEPTER                    FIELDS        FIRST     LAST      JOBS      SETTLED
─────────────────────────────────────────────────────────────────────────────
▣ Arjun Mehta               PR RS          Sep 23    Jun 26      9       £214k
  ⊘ PR-0248  MEV policy for the appchain                Jun 26     £13.7k
  ⊘ PR-0920  Fraud window parameterisation              Apr 26     £32.1k
  ⊘ …                                                7 more, in place
▣ Kwame Asante              RS CP          Jul 25    Mar 25      4        £88k
▣ Lucía Fernández-Ortiz     TK IT          Oct 25    Oct 26      3        £39k
```

- **58 groups, not 143 cards.** A member with 143 rows gets a page that fits.
- **The repeat discount stops being a sentence.** `standingOf` already computes `weightedDelivered`
  (`standing.ts:98`) — the 1/k discount **is** the group sizes, so the index draws the mechanic that
  `page.tsx:331–340` currently writes in prose. Delete the paragraph, keep one line under the header.
- **The domain hue moves onto the accepter**, so twelve hues replace one green struck 143 times. That is
  `SYSTEM-9` §② — *a hue is never spent on decoration* — applied to the one place on this tab that spends
  one.
- **The green `Seal` is struck once per accepter, sized by count** — not printed 143 times.
- Groups sort by `jobs` / `settled` / `most recent` / `field`. All of it derives from data that already
  exists: `APPROVALS.filter(a => a.by === "issuer" && a.counterparty === handle)`.
- **The wall does not disappear** (`BRIEF-9` §④.3). It becomes the expanded state of a group, plus a
  `Every row, by date` view that keeps today's chronology. Nothing is removed.

**Motion, bounded at 58 rather than 143** (`SYSTEM-9` motion rule 3 — *an animation count that scales
with data volume is a fault*):
- A group opening is `layout`, not a re-mount — `motion://examples/react/accordion` (MotionScore C,
  *"animate accordion content using height: auto and accessible markup… shared layout animations for
  keyboard accessibility"*), resolved as `ui` 0.26s.
- Re-sorting moves rows with `layout` so direction carries the change (motion rule 2). Only rows in the
  viewport animate.
- At rest every group is closed, every count is its real count in the served HTML, every seal is struck.

### R2 · ⛔ WHAT THEY SAID — the record's missing voice (fault 4)

Each group carries the counterparty's own sentence, set as a quotation, with the date and the job code
under it. `Approval.note` already exists and is already rendered on `/brick/[code]:316` — it has simply
never been aggregated by subject.

> **▣ Arjun Mehta** · 9 confirmed · Sep 23 – Jun 26
> *"Tested each criterion against what was committed. It does what it says."* — PR-0920, 18 Apr 26

This is the strongest thing the record could show and it costs one filter. ⛔ **It is blocked on fault 5:**
shipping *"Read at 1440 and at 390. The keyboard path completes"* as a quotation from a named solicitor
would be worse than showing nothing. **Widen `ISSUER_NOTE` first** (§SHARED 5).

**Motion:** the quotation arrives with `AnimateText` from `motion-plus/react` — real, installed, and
**unused anywhere in this build**. Signature read from `react-entry.d.ts:109–118`:

```tsx
interface AnimateTextProps {
  children: string; splitBy?: string;
  charClass?: string; wordClass?: string; lineClass?: string;
  type?: "char" | "word" | "line";
  variants?: MotionProps["variants"];
}
```

`type="word"`, stagger `tight` 0.026 from `motion.theme.ts`, capped at the first line. ⛔ **At rest the
full sentence is in the served HTML** — `AnimateText` splits existing text; it does not gate it.

### R3 · ⛔ THE PROOF PAGE — a Pantara route for somebody with no Pantara account

**Take the journey from Craft, refero flow `7957` "Publish Document to Web"** (three steps, read in
full): *open the panel → **Create Link** → published state showing the **URL, `Visit Site`, `Unpublish`,
and the controls: custom URL, password, email access, **expiration**, comments** → copy, with a toast.*
**And from MonoDesk, flow `10849`** (six steps) the sixth step, which is the one that matters: *the file
is returned to its list **marked as shared, carrying an active share record***.

That is the missing half of the credential. `Issue` today produces a modal whose only control is `Close`.

1. **`Issue` is never disabled at rest.** With nothing ticked it reads **`Pick rows to issue`** in `quiet`
   tone. Ticking swaps it to `Issue 1 entry` → `Issue 7 entries` via `AnimateNumber`
   (`react-entry.d.ts:80–108`, `trend?: Trend` — *"A positive number (e.g. 1) forces digits to always spin
   upward"*; an entry is always an addition, so `trend={1}`), resolved as `lively` — the one token allowed
   to overshoot, reserved for good news, which is exactly what a seal landing is.
2. **The document then offers: `Copy the proof link` · `Download the JSON` · `What the reader sees` ·
   `Expires` · `Revoke`.** Craft's five controls, named for this product.
3. **`/proof/[digest]` is a new route** — ⛔ **the only surface in Pantara built for a person who is not on
   Pantara.** It states the subject, the entries as band/class/date/seal (fault 1 — **no names**), the
   issue date, the expiry, and *"This binds these 7 rows. It says nothing about how many others exist."*
4. **The issued register**, MonoDesk's step six: the own record lists every credential issued, its digest,
   its date, who has opened it, and `Revoke`. **A credential that cannot be withdrawn is not a credential.**
5. Fault 2: the digest is renamed or widened. Fault 3: `Escape` closes, focus moves in and returns.

**Motion for the issue moment — and it is the signature moment of the tab.** The picked rows on the index
fly into the document: `layoutId` shared-element, from **`motion://examples/react/modal-shared-layout`**
(MotionScore B — *"shared layout animations between a grid of items and a fullscreen modal"*). The rows
you ticked are literally the rows that become the document, so the motion carries the mechanism rather
than decorating it. ⛔ **Body not opened — no `ReadMcpResourceTool`. The co-ordinating pass must read that
URI before implementing.** The existing scrim/panel pair keeps its correct citation at
`Credential.tsx:12–17` (`motion://examples/react/exit-animation`, MotionScore S).

**And the document's own restraint comes from Franco Maria Ricci, refero style
`741dff45-aa42-4ed0-8379-f4992610d404`** (opened in full):

> *"Introduce Baroque Gold (#bc9c5c) **sparingly**, primarily for interactive element borders, links, or
> decorative accents to draw attention without overwhelming."*
> *"Ensure interactive elements appear as **ghost buttons or outlined elements**, rather than solid fills."*
> *"Avoid dense, information-heavy layouts; prioritize **spaciousness**."* · Section gap 48px.

**Taken:** the credential becomes the one object in Pantara that is *spacious* where every other surface
is dense — 48px between its bands against the product's 14–22px — and `Issue` becomes an **outlined
accent** control rather than a solid fill, so the seal is the only struck thing in the frame. **Not
taken:** its gold (Pantara owns `--color-gold`), Bodoni, 0px radius, 474px card padding, its ivory.

### R4 · ⛔ THE INVERSION — narrow identity left, long list right

**Take from GUSTAVO Faria ©, refero style `14c1ab6c-8462-43a1-a112-af9e07d78085`** (opened in full) —
`BRIEF-4.md` §T, and a different reference from round two's 19–86:

> *"a **narrow information column on the left** and a **long stacked work list on the right**, separated
> by subtle 1px dividers and tight vertical rhythm… compact, clipped density rather than airy
> minimalism."* · **Density: compact. Element gap: 1px. Card padding: 0px.**
> **Year Range Display** — *"Large text element… Forms a prominent visual anchor on the page"*, the range
> `2019–2025` set once at the top right.

Today `page.tsx:232` is `minmax(0,1.5fr) minmax(0,1fr)` with the 4,235px list on the **left** and 1,025px
of panels on the **right**. That is what produces **3,210 × 511px of blank paper on `/record/kasper`.**

**Invert it.** The identity, the dial, the four chosen figures, the domain shape and the standing curve
become a **sticky 380px left column**; the countersignature index takes the full remaining width.

- The blank region goes to zero, because the short column is now the *sticky* one.
- **It fixes the mobile order for free**: at 390 the narrow column stacks *first*, so the analysis arrives
  before 4,768px of rows instead of at 94% scroll depth.
- **The `2023–2026` span replaces the `14mo on Pantara` cell** and is set once at display size as the
  anchor — GUSTAVO's range, in Archivo, `--color-ink-4`. One figure, bounded, rather than round two's six
  repeating year monuments.
- 1px dividers and compact pitch collapse the wall's 71px card rows to ~34px ruled rows.

### R5 · THE KEY LINE, WHICH IS ALREADY THE BEST-COMPOSED THING ON THE TAB

Keep the hairline-divided strip — it is genuinely good at 1440. Two changes:

1. **At 390, replace the raw `overflow-x: auto` with Motion+'s `Carousel`**, real and installed
   (`react-entry.d.ts:443–470`): `snap?: "page" | "loose" | false` (*"Snap to the next or previous page of
   items"*), `page?: number`, `wheelSwipeThreshold?: number`, plus `useCarousel()` returning
   `currentPage / totalPages / isNextActive`. **`totalPages` gives the strip a "1 of 4" readout, which is
   the affordance the 30px mask fade is currently doing alone for 613px of hidden content.**
   ⛔ This is `SYSTEM-9`'s *"never a hand-rolled marquee"* rule applied to a scroller.
2. **De-collide the two "accepted"s** (fault 7 and round two's P7), in words rather than in layout:
   `jobs accepted` → **`jobs you signed off`** / `jobs they signed off` (`social.ts:92`), and
   `bandReason`'s *"No accepted deliveries yet"* → **"Nothing confirmed yet — nobody has ticked for them"**
   (`standing.ts:113`). Renaming the label is safe; changing the quantity is not.

### R6 · THE EMPTY RECORD, AND WHAT IT SHOULD SAY

Round two proposed Duolingo's ghost rows (`f6006801-e01d-4ac8-9ec8-fc2e362a3b4d`) and that still stands —
five ghosted rows in the index rhythm, real anatomy preserved, column header at full strength. Round three
adds what fault 6 exposed:

- **Delete the repeat-discount formula when `delivered === 0`** and render the `Refusal` primitive:
  *"No confirmed deliveries, so there is no repeat pattern to discount."*
- **Give the empty wall a route out** — `[Find work →] [Say what you will accept →]`, both of which already
  exist (`/market`, `/make?t=accept`).
- **Delete `Work they accepted from other people` from an empty record** — or retitle it. A member with an
  empty wall showing 8 acceptance rows reads as a rendering error, not as an empty record.
- The copy, which restates the claim at the exact moment a new member goes looking for an edit button:
  > **Nothing confirmed yet**
  > A row appears here when the other party ticks. You cannot put one here yourself.

### R7 · THE OTHER-MEMBER RECORD (round two's P8, and I am sharpening one thing)

Round two's three ranked acts — *Designate a job to them* / *Ask for a credential* / *Follow* — are right
and I am not restating them. **One change:** `Ask for a credential` should not be a message. Under B1's
fix only the subject can issue, which is correct — but it left the *request* with nowhere to land. Make
it a **standing request on the subject's own record**: `3 people have asked you for a credential` becomes
a row in the issued register (R3.4), and issuing satisfies it. That is the chain completed rather than a
message dropped into the Inbox. Craft's flow is the shape; the request is the entry point to it.

### R8 · SMALL, EXACT

| what | where | fix |
|---|---|---|
| gold stat at 2.60:1 | `page.tsx:173` | needs `--color-d-cp-deep`; see §SHARED 1 |
| `Escape` does not close the dialog | `Credential.tsx:130` | `onKeyDown`, `aria-modal`, focus move and return |
| clause contradicts entries | `Credential.tsx:167–168` | drop the counterparty name from the entry; keep band, class, date, seal |
| `sha256:` is 16 chars | `Credential.tsx:61` | rename or widen |
| 28px checkboxes ×32 | `Credential.tsx:98–108` | deleted by R1 — the index IS the picker |
| domain bars carry no figures | `page.tsx:324–326` | pass `showValues` |
| two identical dead Rooms chips | `page.tsx:349–354` | one `Refusal`: *"Two of their rooms hide their rosters. The count is 4; two of the names are not yours to read."* |
| `Open it` invisible on peach | `page.tsx:366` | `tone="solid"`, not full-width |
| `.hide-md` deletes every date @390 | `page.tsx:378` | two-line row; the date never hides on a record |
| 11 dead imports | `page.tsx:8–19` | delete, then actually use `Stagger`/`StaggerItem` for the index |
| `Dial` inert | `page.tsx:97` | make it the control that opens *how standing is computed* |
| `Standing over time` 2 nodes, 0 hover targets | `page.tsx:313` | an axis, a scale, and a readout at the pointer |

---

## REFERENCES

**refero — styles (both opened in full via `refero_get_style`)**

| id | what | what it supplied | what I rejected |
|---|---|---|---|
| `14c1ab6c-8462-43a1-a112-af9e07d78085` | **GUSTAVO Faria ©** — minimalist gallery wall | **R4's inversion**: narrow info column left, long work list right, 1px dividers, compact density, `element gap: 1px`, `card padding: 0px`; and the **Year Range Display** as the single composition anchor → the `2023–2026` span | its monochrome palette, 0px radius, 125/142px display type, `-apple-system`, the blush portrait cutout, and *"refrain from generous padding"* taken literally |
| `741dff45-aa42-4ed0-8379-f4992610d404` | **Franco Maria Ricci Editore** — ivory page, golden inscription | **R3's document**: the accent used *sparingly* and only on what matters, the **Outlined Accent Button** for `Issue` instead of a solid fill, 48px section gap so the credential is the one spacious object in a dense product | Baroque Gold `#bc9c5c` (Pantara owns `--color-gold`), Bodoni, 0px radius, 474px card padding, *"avoid solid background colors for buttons"* as a global rule |

**refero — screens (image opened)**

| id | what | what it supplied |
|---|---|---|
| `9aba749f-03f8-4e41-a569-0a1c908cb6a8` | **Enode** — Vehicle capabilities, a grouped technical table | **R1 entire.** The group header carrying its count on the same line (`Audi  14 interventions`); ~20px row pitch with no card and no per-row divider; one column-header row naming every column; status as a small inline coloured token rather than a pill; **and the export stated as a sentence under the title** rather than as a button. *Its palette, 0px radius and doc-nav are not taken.* |

**refero — flows (both read in full via `refero_get_flow` / preview)**

| id | name | what it supplied |
|---|---|---|
| `7957` | **Craft** — *Publish Document to Web* | R3's chain: open the panel → **Create Link** → the published state showing **URL · Visit Site · Unpublish · custom URL · password · email access · expiration · comments** → copy with a toast. The five controls the credential is missing, and **expiration**, which is the half of revocation nobody had named. |
| `10849` | **MonoDesk** — *Shareable Link Creation* | Step six: the object returns to its list **marked as shared, carrying an active share record**. That record is R3.4's issued register, and it is where `Revoke` lives. |

**Motion+ — and the one thing I could not do**

⛔ **This session has no `ReadMcpResourceTool`.** `mcp__motion-plus__search-motion-source` (react) named
the URIs below and returned their descriptions and MotionScores; **it does not return source, and I could
not open the bodies.** I did not reconstruct them. Every API signature below is quoted from **installed
source** in `node_modules`. **The co-ordinating pass must read these three URIs before implementing R1 and
R3:**

```
motion://examples/react/modal-shared-layout      ← R3's issue moment (MotionScore B)
motion://examples/react/accordion                ← R1's group disclosure (MotionScore C)
motion://examples/react/shared-layout-animation  ← the layoutId primitive (MotionScore B)
```

| source | read from | what it supplies |
|---|---|---|
| `AnimateNumber` | `motion-plus/dist/react-entry.d.ts:80–108` | `trend?: Trend` — *"A positive number (e.g. 1) forces digits to always spin upward, wrapping from 9 → 0"*; `suffix`, `prefix`, `format`, `transition`. R3's `Issue n entries`. |
| **`AnimateText`** | `react-entry.d.ts:109–118` | `{ children: string; splitBy?; type?: "char"\|"word"\|"line"; variants? }`. **Installed and used nowhere in this build.** R2's quotation. |
| **`Carousel`** + `useCarousel` | `react-entry.d.ts:443–482` | `snap?: "page"\|"loose"\|false`, `page?`, `wheelSwipeThreshold?`; `useCarousel()` → `currentPage / totalPages / nextPage / isNextActive / offset`. **Installed and unused.** R5's KeyLine at 390. |
| `motion://examples/react/exit-animation` | already cited at `Credential.tsx:12–17` | MotionScore S. The scrim + panel pair. R3 keeps it. |
| `motion://docs/react/react-svg-animation` | already cited at `draw.tsx:152–157` | `pathLength` / `stroke-dashoffset`, in CSS so the arc is whole before hydration. R8's axis reuses the at-rest-is-finished pattern. |
| `motion.theme.ts` | repo root | `snap` 0.14 (sort chips, group toggles) · `ui` 0.26 (group disclosure) · `gentle` 0.58 (the index arriving) · **`lively` 0.24 — the only overshoot token, and the struck seal is precisely what it is reserved for** · `stagger.tight` 0.026. `ambient` is not used on this tab; nothing on a record is perpetual. |

**Deliberately rejected:** `Ticker` (nothing on a record scrolls forever). `ScrambleText` (a record figure
that churns undercuts the claim that only a counterparty can move it). `Cursor` / `useMagneticPull` (this
is a document, not a showcase). `Curtains` (no route swap belongs inside a record). `Typewriter` (a
credential that types itself out is a credential that is not finished at rest).

---

## SIGNATURE

> ### **THE COUNTERSIGNATURE SPINE — a page made out of other people's names, that you tick to produce a document you can hand to someone outside Pantara, and that you can withdraw.**

Every other profile surface ever built is a list of things the subject did. **This one is a list of the
people who agreed.** The accepter is the row; the job is the detail inside it; the count is how many times
they came back; the green seal is struck once per person and weighted by that count, instead of being
printed 143 times carrying nothing. You read a career down a column of strangers' names and you learn, in
one glance, the only thing a stranger actually wants to know: *did the same people come back.*

And it is one object doing three jobs, which is why it is the signature and not a feature: **the spine is
the record, the spine is the picker, and the spine is the export.** You tick accepter groups on the page
you are already reading and the rows you ticked fly into the document (`layoutId`), so the motion is the
mechanism. Nothing else in this product makes an artefact for the world outside it, and nothing else in
this product could be mistaken for it from across a room — it is the only column of names where the names
are not the subject's.

**Today it does not exist.** The set of accepters is built once, at `standing.ts:105`, mapped to
`.handle`, and reduced to `.size`. **The record computes its own signature object and throws it away.**

---

## TWO INVENTIONS

### ① VISUAL / MOTION — **THE SEAL IS STRUCK ONCE PER PERSON, AND ITS WEIGHT IS THE COUNT**

**Sourced from:** Enode `9aba749f-…`'s group header with its count inline and its status as a small
coloured token rather than a pill; and Franco Maria Ricci `741dff45-…`'s rule that the accent appears
*sparingly* — *"to draw attention without overwhelming"*. Motion: `lively` 0.24s from `motion.theme.ts`,
the one token allowed to overshoot and the one reserved for *a seal landing*.

Measured today: **`.wall-row > span[aria-hidden]` has exactly one distinct background across every row on
every record — `rgb(18,183,106)`.** `--color-verified` is painted 143 times and carries zero bits. That
breaks `SYSTEM-9` §② twice over: a hue spent on decoration, and Confirm green — which *means one thing* —
used as wallpaper.

**The invention:** one `Seal` per accepter group, at `11 / 15 / 20 / 26px` for `1 / 2–4 / 5–9 / 10+`
confirmed. A column of seals down the spine then reads as *the shape of who came back* before a single
word is read — and it is the repeat discount, which `weightedDelivered` already computes and
`page.tsx:331–340` currently prints as a sentence.

**Bound to:** the group, not the row. **At rest it is finished** — every seal is at its true size in the
served HTML; `lively` fires only on a seal that lands *now*, i.e. inside the issue moment. **Count is
bounded by distinct accepters (58 at the seed's worst), never by rows (143)** — which is the exact rule
144 spring-animated wall rows would break.

**Reversed how:** size the seal by consideration instead of by count and it becomes a money chart, which
the tab already has; the claim collapses from *they came back* to *they paid*. If the founder wants money
encoded, it goes in the `SETTLED` column where it already is. Revert by making every seal 13px again.

### ② FUNCTIONAL — **THE SECOND SIGNATURE: the credential stops being a self-assertion**

B1's fix was right and it created an asymmetry nobody has closed. **Only the subject can issue** — so the
portable credential is now, formally, *a document a person writes about themselves with a hash on it*. The
hash proves nothing about the claim; it proves the bytes have not changed.

**The invention:** the accepter's existing tick **is** the second signature, and the document should say
so and let a reader test it.

> **Entry 3 of 7** · band C · £20k–£60k · confirmed 18 Apr 26
> **Countersigned.** The counterparty ticked this job on 18 Apr 26. They have not been asked to re-attest
> and they were not told this document exists.
> → *Ask the counterparty to confirm this entry* (issues a one-line challenge; their answer is yes, no,
> or silence, and **silence is shown as silence**)

**Bound to:** `Approval.by === "issuer" && counterparty === subject` — a row that has no such approval
cannot be disclosed at all, which is already true and is now *stated*. **And it is bound in the other
direction too:** a counterparty who is asked and says nothing produces no mark, no penalty and no inferred
consent. *"Nothing weaker is drawn"* is already this product's sentence (`page.tsx:279`).

**Why this is the right invention rather than more export options:** the tab's claim is *nobody can write
their own record*. The credential was the one place the product broke that claim, B1 half-fixed it by
restricting who may issue, and this finishes it by restricting what an issuance may **assert**. A
credential that can only repeat what two parties already ticked is the only kind this product is allowed
to make. **It also makes `/proof/[digest]` worth opening**, because a reader can now do something there
other than read.

**Reversed how:** remove the challenge and the entry falls back to today's one-way disclosure, losing
nothing that exists now. If counterparty fatigue is the objection, cap it at one challenge per entry per
90 days — the data for that is `Approval.at`, already present.

---

## ⛔ PROPOSED — SHARED

**Requests for the co-ordinating pass. This tab touched no file.**

1. ⛔ **`src/app/globals.css` — the twelve domain hues have no `--color-d-*-deep` token and `grep` proves
   it (`0` matches).** The state hues do (`:58–63`). This is why `page.tsx:173` paints `#c79a18` at
   **2.60:1** on white and cannot be fixed locally: it passes a CSS var and the var does not exist.
   `palette.ts` already holds every `deep` value. **Add twelve tokens, then sweep every consumer.** This is
   one change worth every tab that uses a domain hue as a figure colour.
2. ⛔ **`src/components/Layer.tsx:45` and `:53–54` — two contrast failures, measured, on 4 tabs.**
   `:45` writes `color: hue.solid` on paper → **2.80:1**. `:53–54` writes `#fff` on `hue.solid` →
   **2.95:1**. Both must use `hue.deep`. `:52` also carries `borderRadius: 10` as a raw literal on a
   `<Link>` pill, which is a grammar break and unsweepable as a number.
   `LayerHead`'s `actions` slot (`:71,92`) is still passed by no caller — a prop nobody passes is a
   decision nobody made.
3. ⛔ **`src/components/draw.tsx` — `SpringNum` leaks its odometer into the page's own text, and the
   scale is worse than round two reported.** `SpringNum`'s **non-compact** branch (`draw.tsx:88–100`) uses
   Motion+'s `AnimateNumber`, whose digit columns land in `innerText`. Measured on `/record/kasper`:
   **16 leaks**; `/record/ines`: 10; `/record/lucia`'s standing dial reads
   `9 0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1 2 3` where it should read
   `84`. The **compact** branch (`:103–109`) is clean, which is why `£275k` reads correctly two inches
   away. `Dial` already solves this on its `<svg>` at `draw.tsx:122`. **Read by 18 tabs, and it is an
   SEO/GEO fault `/seo` will care about: this is what a crawler, a screen reader and an LLM see when they
   read a Pantara record.**
4. ⛔ **`src/components/Shell.tsx:107` — "You are in".** Correct for a place, wrong for a person:
   `/record/greta` reads *"You are in Greta Söderberg"*. Same shape on `/life/[handle]`, `/venture/[id]`,
   `/society/[id]`. Request a `where?: string` prop.
5. ⛔ **`src/lib/seed.ts:851–856` — `ISSUER_NOTE` ships this repository's QA script as a member's
   professional sign-off** (fault 5), and the bio pool repeats verbatim: on **one 900px screenful** of
   `/record/bea/followers` I counted **three duplicate pairs** — *"Bridges. I have opinions about proof
   systems and they are load-bearing."* on `ravi` **and** `vera`; *"Infrastructure operator across four
   regions."* on `orrery` **and** `meridian`; *"Interface design for things with money in them."* on
   `oscar` **and** `marguerite`. Key both pools on `hash(handle + code)`. **This is the single cheapest
   change that most improves how serious the record looks, and R2 above is blocked on it.**
6. **`src/components/Follow.tsx:37,143` and `src/components/Picture.tsx:122,127` — radius grammar**, still
   open from round two. `Follow` = `14px`; `FollowRow` = raw `10` **rendered 52 times on one page**.
7. **`src/lib/social.ts:92` and `src/lib/standing.ts:113` — the "accepted" collision** (fault 7).
   `jobs accepted` → `jobs they signed off`; `"No accepted deliveries yet"` → `"Nothing confirmed yet —
   nobody has ticked for them"`. Consumed by `record` and `life`; changing the strings is safe.
8. **`src/lib/standing.ts` — the issuer record, still `raised` from round two.** Greta: **0 confirmed, 27
   signed off, band "New"**. Not an input to the score — that would make the one incorruptible figure
   inflatable. A separate band beside it. Decide once for `record`, `life`, `network`, `race`.
9. **`src/app/globals.css:88` — `--color-verdigris #0e8f6f` measured at 3.81:1 on `#effafa` at 13px/600.**
   Reaching 125 confirmed deliveries makes your chip harder to read. Round two proposed making earned
   faces a ring rather than an ink; that still stands and this is a second measurement supporting it.
10. **`src/components/Wall.tsx` is record-owned but `bandOf()` is exported from it and imported by
    `Credential.tsx:10`.** R1 rewrites both; confirm no other tab has picked up `bandOf` first.
11. **A privacy invariant worth generalising, restated because B1 proved it is a class and not an
    instance:** grep every `b.visibility` consumer and confirm each has a matching redaction path.
    `Wall.tsx:30` has one; `Credential.tsx` did not until `76698c9`.
