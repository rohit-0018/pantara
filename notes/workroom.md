# workroom — round 3

**Route:** `/workroom` (HTTP 200, 831ms cold) · **Owns:** `src/app/workroom/page.tsx` (348) ·
`src/components/CallRoom.tsx` (161) · `src/components/ClerkDoor.tsx` (195)
**Ground:** `SURFACE_HUE.workroom` = `DOMAIN_HUE.RS` — Magenta `#cc2ba8` / room `#fae1f4` / deep `#7d1a67`.
**Read at 1440×900 and 390×844 against the dev server on :3300 on 2026-09-17, in an isolated Chromium
driven from `node_modules/playwright`.**

---

## ⛔ READ THIS FIRST — THE PREMISE OF MY BRIEF IS FALSE FOR THIS TAB

`notes/ROUND-3-AGENT.md` §① says *"round two's faults are fixed — every one of them, in the commits on
`main`."* **For the Workroom they are not.** Verified three ways:

```
$ git log --oneline --all -- src/app/workroom/page.tsx src/components/CallRoom.tsx src/components/ClerkDoor.tsx
2a08c5e Round 2 · the contrast debt, measured element by element      ← shared pass
d1d656b Shared chrome · the radius grammar, held by walk rule 16      ← shared pass
abb1af7 AH2/AH3 · every animation … names where it came from          ← round eight
```

Only **two** commits have touched these three files since round two's note was written, and **both are
product-wide sweeps that happen to cross this tab.** No commit names the Workroom.
`ROUND-9.md`'s grid confirms it: the row `| **The Workroom** `workroom` | | | | |` is **empty in every
one of the four round columns**, and the tab appears nowhere in *STILL TO IMPLEMENT FROM ROUND TWO*'s
landed list or in *WHAT CHANGED, PER TAB*.

**So B1–B25 from `notes/round-2/workroom.md` are, with two exceptions, still live on the rendered page.**
I have re-measured every one rather than assuming either way, because a wrong assumption in either
direction wastes a round. The two that closed did so as side-effects of shared work:

| round-2 fault | state now | evidence |
|---|---|---|
| the 2.30:1 `verified` on `verified-room` | ✅ **closed** | `ClerkDoor.tsx:176-179` now writes `--color-verified-deep` / `--color-delivered-deep`. Re-measured **5.56:1**. |
| 75 elements under 4.5:1 (68 of them `--color-ink-3`) | ✅ **closed** — and the round-2 count was right when taken | `--color-ink-3` went `#8b8291 → #6f6676` (`globals.css:33`). **Re-measured: 10 failing, not 75.** |
| the other 23 | ⛔ **all still live**, re-measured below | — |

⛔ **This is the most important thing in this file and it is a process finding, not a design one:** the
research fan-out ran and the implementation for this tab did not. Everything below assumes the builder
will work `notes/round-2/workroom.md` **and** this file together. I have not re-derived round two's
findings at length — I have marked them `[R2]` with a one-line fresh measurement and spent this round's
length on what is new and on what the tab should BECOME.

⚑ **SOURCE OUTAGE, stated per §④.** This session has **no `ReadMcpResourceTool`** — `ToolSearch
"select:ReadMcpResourceTool"` returns *"No matching deferred tools found"*, and `WebFetch` on
`https://examples.motion.dev/react/modal-shared-layout` returns metadata, not source. Every
`motion://` URI below is therefore **named exactly and never paraphrased**. Where I needed a real
contract I read the **installed** package instead — `node_modules/motion-plus/dist/react-entry.d.ts`,
`@motionplus/core 2.12.0` — and cite it with line numbers, which is verifiable.
**Refero was fully reachable**; every screen I cite below was opened as a full image, not judged from
its title.

⚑ **AND A NOTE FOR THE CO-ORDINATING PASS:** the shared Playwright MCP browser is unusable during a
22-agent fan-out. Mid-measurement another agent navigated my tab from `/workroom` to `/consensus` and I
recorded 1672px of the wrong page before I caught it. I switched to an isolated `chromium.launch()`
from the repo's own `node_modules/playwright`. Round four's brief should say so.

---

## MEASURED

### Geometry, both widths

| | 1440×900 | 390×844 |
|---|---|---|
| document | 1440 × **3556** | 390 × **5483** |
| page-level horizontal scroll | none ✅ | none ✅ |
| `box-shadow` count | **0** ✅ | 0 ✅ |
| console errors / page errors | **0 / 0** ✅ | 0 / 0 ✅ |
| `#live` top / height | 878 / **668** | 795 / 503 |
| `#upcoming` top / height | 1576 / 1280 | 1328 / 1427 |
| `#pending` top | 1576 (right rail) | **2777** — 50.6% down the page |
| `#past` top | 2930 | 4131 |
| interactive elements in `<main>` | **20** | 20 |
| `<input>` + `<textarea>` at rest | **0** | **0** |
| `input[type=range]` at rest | 0 | 0 |

### The contrast table — whole tab, both widths, and I found a bug in my own method first

Measured in the real browser: every text leaf in `<main>`, composited against its **real painted
backdrop** taken from `document.elementsFromPoint` at the glyph's own centre — the browser's own paint
stack, so an absolutely-positioned sibling cannot be missed — with the page scrolled in 0.8-viewport
steps because `elementsFromPoint` is viewport-bound.

⛔ **My first run reported `Join` at 1:1 and `A summary` at 1.05:1. Both were artefacts**: I had sliced
the stack *after* the element, discarding the element's own background. Fixed to include self, re-ran,
and **cross-checked every reading against an independent ancestor-walk**: **zero disagreements above
0.8** across 193 strings. Two methods, one answer. The arithmetic also reproduces round two's
independently-computed `#1b1420` on `#ff4d2e` = 5.44:1 exactly.

**193 distinct strings at 1440, 197 at 390. 10 failing at each width. ZERO under 3:1.**

| ratio | fg | on | n | where | verdict |
|---|---|---|---|---|---|
| **3.31** | `#ffffff` | `--color-brand` `#ff4d2e` | 2 | `Join` (CallRoom :56), `Confirm and ask them` (page :228) | ⛔ **shared** — `--color-ink` on brand is **5.44:1** |
| **3.66** | `--color-oink-3` `#7d7095` | `--color-brand-deep2` `#241640` | 1 | *"camera off — audio still going"* `CallRoom.tsx:73` | **mine to fix** |
| **3.72** | `--color-oink-3` | the off-control's `rgba(255,255,255,.05)` over `#160c27` | 1 | *"Share the job"* when off `CallRoom.tsx:157` | **mine** — and it reads as *disabled* |
| **4.14** | `--color-oink-3` | `--color-brand-deep` `#160c27` | 6 | the room's subtitle (3 nodes), *"Each control reports…"*, and both footnotes | **mine** |

⛔ **Eight of the ten are inside `CallRoom.tsx`, which this tab owns.** `--color-oink-2` `#b9aecb`
clears all three grounds and I computed each: **8.94:1** on `#160c27`, **7.90:1** on `#241640`,
**8.02:1** on `#221832`. It stays clearly secondary against `--color-oink` `#fdfbff` (18.3:1). The fix
is one token substitution in one file and it takes this tab to **2 failures, both shared**.

### The type scale — a fog of small text, and no middle at all

Every text leaf in `<main>`, by computed size. **206 nodes at 1440.**

| band | n | share |
|---|---|---|
| ≥ 24px | **5** | 2.4% |
| 16–20px | 14 | 6.8% |
| 14–15.5px | 25 | 12.1% |
| **≤ 13.5px** | **162** | **78.6%** |
| of those, ≤ 12px | **99** | 48.1% |

**Exactly one element on the page is above 30px** — the Doorway's `4` at 108px. Between 108px and 30px
there is nothing; between 30px and 16px there are 8 elements. The tab is one enormous numeral sitting on
top of a fog of 11–13px grey. There is no reading size on this surface.

### Twenty-two white rectangles

Counted at 1440: elements painted `rgb(255,255,255)` wider than 120px and taller than 40px, with
containers that merely wrap another white rect removed. **22 distinct white rounded rectangles on one
page**, eleven of them 710×70 and one 710×370, floating on a pale magenta field.

### The Doorway band is 73.4% empty — and prints its three figures twice

The `--r-room` band is **1300 × 776** at 1440. Sampling it on a 20px grid and marking a cell occupied if
any inked or filled element covers it: **1,860 of 2,535 cells carry nothing — 73.4%.** Above the *Next
thing to happen* card (top y=626) the rightmost ink reaches x=1100 against a band edge at x=1412, so a
**312px × 554px column** (≈172,790 px²) is empty magenta. That is the conservative figure — the
screenshot shows the true dead column starting nearer x=740.

And inside that band, the same three facts are printed **six times**:

| | figures | sizes | y |
|---|---|---|---|
| the `state` row | `4` `3` `4` | 108px / 30px / 30px | 284, 468 |
| the `ways` row | `4` `3` `4` | 14px × 3 | 562 |

278 pixels apart, in two different shapes, saying the same thing.

### Radii — all five tokens held, four off-grammar values

| value | count | token |
|---|---|---|
| `9999px` | 104 | ✅ `--r-pill` — **but 13 of them are not interactive** |
| `10px` · `14px` · `20px` · `40px` | 76 · 64 · 56 · 8 | ✅ |
| `2px` | 40 | ⛔ ticks and hue marks |
| `1.5px` | 24 | ⛔ |
| `3px` | 4 | ⛔ |

No `8px`, no `99px`, no `5px`. `walk` rule 16 is holding; the sub-4px values are hairline decoration
rather than shape, which is arguably outside the grammar's scope — that is a question for the
co-ordinating pass, not a fault I can settle.

### Hit boxes at 390 — all twenty are under 44px tall

| height | n | which |
|---|---|---|
| 43px | 3 | the three `ways` pills |
| 40px | 1 | *Open the job* |
| 38px | 3 | *Mic on* · *Camera on* · *Share the job* |
| 34px | 1 | the Clerk toggle |
| 32px | 8 | *Join* · four produce chips · *Confirm* · *Edit* · *See the plans* |
| **28px** | 3 | the three `MemberName` links in `#pending` |
| **18px** | 1 | *What it writes* (75×18) |

**20 of 20 under 44. 16 of 20 at 38 or less. 4 of 20 at 28 or less.** Round two named two of these; the
whole set fails.

### Focus order — and the twelve diary rows are not in it

The tab order in `<main>` is, in full:
`Coming up → Waiting on an answer → What was decided → Open the job → Join → Mic → Camera → Share →
[Clerk toggle] → A summary → A basis for a contract → Both → Something else → What it writes →
Olamide Bakare → Fiona MacLeod → Gustav Lindholm → Confirm and ask them → Edit → See the plans`

**Not one of the twelve diary items appears.** A keyboard user cannot reach a single thing in *The
diary*, because none of them is a link, a button or focusable at all.
Focus ring itself is correct: `3px solid rgb(255,77,46)`, visible on every control. ✅

### Motion at rest — one animation running, and it is showing a value that is not true

`document.getAnimations()` on the untouched page: **1 animation, `playState: "running"`, duration 3400ms,
`iterations: Infinity`.** It is `CallRoom.tsx:76-79`, the participant-tile gradient, whose `transition`
carries `repeat: Infinity` **unconditionally** while its target is the constant `0.4` when `live` is
false. Measured `opacity` on the untouched page: **0.663**.

⛔ **Standing rule ① — "no figure may display its animation start value" — is being broken by
construction here**: the tile never settles on its resting `0.4`; it loops toward it forever. The fix is
one word: `repeat: live ? Infinity : 0`.

The gradient itself is `linear-gradient(140deg, rgb(126,67,48), var(--color-brand-deep2))` — computed at
runtime from `p.handle.charCodeAt(0) * 7 % 360`. **A burnt orange that is in none of the twelve domain
hues, generated by a character code, sitting where a person's face goes.** `[R2 B20]`

### Interaction trace — every control, clicked

| control | measured |
|---|---|
| *Open the job* | ✅ `/brick/SC-0122` |
| `#live` *Join* | ✅ label → *Leave*, state line → *Live*, the dot pulses |
| *Mic on* | ✅ → *Mic off*, a `muted` pill appears (count 0 → 1) |
| *Camera on* | ✅ → *Camera off*, camera-off nodes 5 → 8 |
| **Share the job** | ⛔ label → *Sharing the job* and **nothing appears**. `input[type=range]` stays **0** `[R2 B3]` |
| Clerk toggle | ✅ — renders **already open** at rest, `aria-checked="true"` |
| a diary row, hovered with a real mouse | background `rgba(0,0,0,0)` → `rgba(0,0,0,0)`, transform `none` → `none`, **`cursor: auto`**. No response of any kind |
| an outcome card, hovered | identical: no response, `cursor: auto` |
| `#pending` | **0 buttons.** 3 anchors, all `MemberName` |
| *Ask for a call in a sentence* | **0 inputs, 0 textareas, 0 contenteditable** in the entire `<main>` |

### What the page actually contains

- **12 diary items: 11 deadlines, 1 call.** The single call is 8 days away.
- **4 outcome cards: 4 `note`, 0 `summary`, 0 `transcript`** — and two of the four carry **byte-identical
  body text** (11 Sep and 30 Aug, both *"Both of us tick it at handover…"*).
- Two diary rows carry the identical title *"State pruning under the new spec"* under `PR-0269` and
  `PR-0122`.
- The consent `StackBar` renders **one segment**: *not recorded* = 10, *both consented* = **0**.
- **13 pills at `--r-pill` that cannot be pressed**: `Ines`, `muted`, `Meera`, `requested`, `proposed`
  ×2, `note` ×4, `Google`, `Microsoft`, `Apple`. (Round two counted 10; the CallRoom's three were
  missed.)
- Two `rgba(0,0,0,.42)` fills — pure black, which `DESIGN.md` preserve-rule 5 forbids. `[R2 B21]`
- The hero renders **`11:00 Paris` · `11:00 Paris`**. `[R2 B1]` — see the screenshot; it is the first
  thing on the page at both widths.

---

## BROKEN

**Round-two faults re-measured and still live**, in one line each so they are not re-derived:
`[R2 B1]` two identical clocks in the hero · `[R2 B2]` the hero's `Join` has no handler (now non-fatal
after the shared `Btn` fix, so it ships as a dead control instead of a crash — *worse*, not better, and
`walk` rule 13 does not catch it because the branch never renders) · `[R2 B3]`/`[R2 B4]` *Share the job*
· `[R2 B5]` `#pending` has no acts · `[R2 B6]` the sentence box is a picture · `[R2 B7]` twelve rows,
zero navigation · `[R2 B8]` the room is always on screen · `[R2 B9]`/`[R2 B10]`/`[R2 B11]` the Clerk
door · `[R2 B12]` two contradicting precondition lists · `[R2 B13]` two consent models · `[R2 B14]`
dead pills · `[R2 B15]` `note` on screen · `[R2 B16]`/`[R2 B17]` the silent refusals · `[R2 B18]` the
lead figure's denominator · `[R2 B19]` an overdue deadline reads `now` · `[R2 B20]`/`[R2 B21]` the tile
· `[R2 B22]` fourteen dead imports · `[R2 B23]` truncation · `[R2 B24]` touch targets · `[R2 B25]` four
tabs share one Doorway.

**New this round:**

### N1 · The Doorway prints the same three figures twice, 278px apart, in two shapes

`src/app/workroom/page.tsx:56-65`. `state=[{4,coming up},{3,waiting on an answer},{4,held and
recorded}]` and `ways=[{Coming up,4},{Waiting on an answer,3},{What was decided,4}]` are the same three
numbers from the same three arrays. Measured: `4` at 108px (y=284), `3`/`4` at 30px (y=468), then
`4`/`3`/`4` at 14px (y=562). **Six numerals, three facts.** A reader's first question on this tab is
"why is it telling me 4 twice?", and the answer is that the Doorway takes two props that the page fills
from one source. **This will be true on every tab that passes both `state` and `ways` from the same
arrays** — see `## PROPOSED — shared`.

### N2 · Seventy-eight per cent of the tab's text is 13.5px or smaller, and there is no middle

Measured above: 162 of 206 text nodes ≤ 13.5px, 99 of them ≤ 12px, and **exactly one element above
30px**. There is no size at which a person reads this page — only a number to glance at and a fog to
squint through. `SYSTEM-9.md` §③3 makes density a tab's own statement; this is not density, it is the
absence of a decision. The diary rows are the proof: a job title, the thing the row is *about*, is
**14px** while the tab's headline is 108px.

### N3 · Twenty-two white rectangles and a hero band that is 73.4% empty

Measured above. The composition is: one enormous mostly-empty coloured band, then twenty-two white
rounded rectangles of six different sizes, each floating separately. Nothing on the page abuts anything
else. At 1440 the band alone wastes ≈172,790 px² on its right while the twelve rows below it are
squeezed into a 710px column with their titles at 14px.

### N4 · The tab has no input, and its job is to arrange things with other people

Measured: **`<main>` contains zero `<input>` and zero `<textarea>` at rest, at both widths.** A member
cannot type a time, a name, a sentence, a reason or a note anywhere on the Workroom. The one field that
exists (`ClerkDoor.tsx:130`) appears only after two clicks into a disclosure. A tab whose entire
subject is *arranging something with another person* offers a person no way to say anything.

### N5 · A call is the only first-class object in Pantara with no page

`ls src/app` — a job has `/brick/[code]`, a project has `/block/[id]`, a room has `/society/[id]`, a
venture has `/venture/[id]`, a member has `/record/[handle]`. **There is no `/call/[id]` and no route
anywhere that matches `/call`.** A call therefore cannot be linked to, cannot be returned to, cannot
carry an id in a URL, and cannot be the destination of the Inbox's `call` request row
(`content.ts:473`), which is why that row points at a brick instead. Everything a call produces —
consent, a price change, a moved deadline, a summary — is rendered as a 13.5px paragraph in a card that
leads nowhere.

### N6 · The Workroom is 92% not about calls

Measured: 11 of the 12 diary items are **job deadlines**, drawn from `BRICKS.filter(b.holder === ME)`
(`page.tsx:32`) — which is exactly what `/work` is for. The Workroom's largest section is a second copy
of another tab's content. The one genuine call row is eighth in the list, below five deadlines. This is
not a rendering fault; it is a decision, and Lens 6 says to question it. **It was taken to make the tab
look full, and it is the reason the tab has no identity.**

### N7 · Keyboard users get twelve rows of nothing

The full tab order is above: twenty stops, and not one of them is a diary item. The largest section of
the tab is unreachable without a mouse — and unreachable with one too, since `cursor: auto` and no
handler means a mouse user has nothing to click either.

### N8 · The at-rest opacity of the participant tile is 0.663 and its true value is 0.4

`CallRoom.tsx:76-79`. Measured on an untouched page. Standing rule ① breach, one word to fix. Detailed
above under *Motion at rest*.

### N9 · Three identical cards, each ending in a sentence about a control that is not there

`page.tsx:198-206`. All three pending requests take the `iAsked` branch, so all three render
*"Proposing a new time leaves the request open."* — three times, identically, under three identical
card shells, with zero buttons in the section. On the rendered screen it reads as a bug rather than as
a state. `[R2 B5]`, but the *visual* consequence — a column of three identical refrains — was not
recorded and is what a stranger sees first.

---

## PROPOSED — what this tab should BECOME

> ### **The Workroom is not a calendar. It is the ledger of what changed because two people talked.**

Everything measured above points one way. The tab borrowed `/work`'s deadlines to look full (N6),
borrowed the house Doorway to open (`[R2 B25]`), has no object of its own (N3), no page for its own
noun (N5), and no way for a person to say anything (N4). It is a container with other tabs' contents in
it. The five moves below make it the thing only it can be.

⛔ **Round two's composition proposals — the Cron day-column (P2), the row→drawer chain (P3), the
INFRINGE collided panes (P11) — are NOT superseded. They were never built.** Build them. What follows
goes further in the one direction round two did not: **the call as an object, and what it wrote.**

### P1 · `/call/[id]` — the call becomes a thing, with a before, a during and an after

**Why:** N5. **Sourced:** Maze flow **3680** (35 screens, steps read) and two of its screens opened in
full; Programa flow **13432**; Krisp screen `04d84df5` opened in full.

Three bands on one route, and the tab's twelve rows all point into it:

**BEFORE — the door and the agenda.** Take from Maze `90858786` (opened): before you join, the room is
**not** the page. You get a contained preview frame carrying **only** Mute and Stop Video, a single
consent sentence set directly above one filled **Join**, and — on the right — **who you are about to
meet**, as fields. Pantara's version: the `ClerkDoor` (already built, already good) plus the
counterparty's record fields plus **the agenda, which does not exist and should**: the open questions
on the job the call is about, pulled from the record rather than typed. A brick that is `delivered` and
unticked, a price with no confirmation, a deadline inside a week — those are the agenda, and the product
already knows them.

**DURING — the room**, gated on the call's own window (round two's P4, unchanged and still right).

**AFTER — the carbon.** See `## SIGNATURE`.

```tsx
/* src/app/call/[id]/page.tsx */
const phase = NOW < c.start - 10*60_000 ? "before"
            : NOW <= c.end + 15*60_000   ? "during" : "after";
```

Every diary row, every pending card and the hero all become `<Link href={`/call/${c.id}`}>`, which kills
N7 and `[R2 B7]` in one line, because a `<Link>` is focusable, hoverable and has a cursor.

### P2 · The diary becomes a ruled register — 19–86 `7a8c99db-5ce7-4fa4-b491-8f1fcac18991`

**Why:** N2, N3. **This is the reference furthest from what this tab is** (`BRIEF-4.md` §T): the tab is
twenty-two floating white rounded rectangles; 19–86 is a full-bleed table with **no cards, no fills and
no radius at all**, built from 1px rules, with a single monumental display element. Its own rules, quoted
from the retrieved style:

> *"Structure content primarily in tabular or list formats with clear 1px solid dividers."*
> *"Avoid shadows or complex gradients."*
> *"Do not use a `pageMaxWidth`; allow content to span the full width where appropriate."*
> *"Leverage the large display weight for dominant elements to infuse monumental scale without visual
> heaviness."*

**Taken:** the row IS a rule, not a card. Eleven 710×70 white rectangles become eleven full-width rows
separated by `1px solid var(--color-line-2)`, running the whole 1300px of the band instead of a 710px
column. The title goes to **20px**, which finally puts something between the 108px numeral and the 13px
fog. The row's four facts sit on one line at the sizes 19–86 uses for tabular data — one reading size,
not five.
**NOT taken:** its `#000000`, its `#FFFFFF`, its `0px` radius, its single 400 weight, its 24px body. The
ground stays `--color-paper`, the rules stay `--color-line-2`, the rows keep `--r-sm` on hover only, and
the three faces are unchanged. **19–86 decides the structure. It decides no colour.**

```tsx
<Link href={`/call/${c.id}`} className="wr-row">
  <span className="wr-when fig">{clock(c.start, me.off)}<em>{me.label}</em></span>
  <span className="wr-when fig">{clock(c.start, them.off)}<em>{them.label}</em></span>
  <span className="wr-what">{title}</span>          {/* 20px, 650 */}
  <span className="wr-meta">{mins} min · {subject} · {c.relation}</span>
  <DoorMark state={doorState(c)} />                 {/* both / one / neither / locked */}
</Link>
```
```css
.wr-row { display:grid; grid-template-columns:auto auto minmax(0,1fr) auto auto;
          gap:22px; align-items:baseline; padding:15px 0;
          border-bottom:1px solid var(--color-line-2); background:transparent; }
.wr-row:hover { background:var(--color-surface); border-radius:var(--r-sm); }
```

That is **eleven white rectangles deleted, twelve rows made focusable, and a reading size introduced**,
in one component.

### P3 · Deadlines leave the diary, and come back only when a call points at them

**Why:** N6. **This is a decision, not a fix, and I am taking it rather than raising it.** `/work` owns
deadlines; it counts 30 of 30 and partitions them structurally (`ROUND-9.md`, My Work · round 2). The
Workroom's diary becomes **calls only, all states** — accepted, requested, proposed, declined,
cancelled, done — which is 28 rows of real subject matter instead of 1.

A deadline earns a place on this tab under exactly one condition: **a call in the diary is about the job
it belongs to.** Then it renders as a hairline tick in the row's own gutter, at the date's position, so
you can see that Thursday's call is four days before the thing it is about is due. That is a fact only
this tab can state, and it is the second clock's argument applied to dates instead of hours.

### P4 · The pending column gets the other side of every act

**Why:** N9, `[R2 B5]`. **Sourced:** Maze flow **3680** step 14 (*End meeting confirmation*, read) and
TidyCal flow **12500**'s cancellation-reason step. Pantara already owns the verb — `ActBtn kind="decides"`
asks before it commits, because the act moves somebody else's position.

```tsx
{iAsked ? (
  <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
    <ActBtn label="Withdraw the request" kind="decides"
      ask="They see that you withdrew it and the reason you give. Nothing is written against either record."
      done="Withdrawn — the request is closed and the reason is on it" />
    <ActBtn label="Offer another time" kind="asks" placeholder="Which time suits you better?"
      done="Proposed — the request stays open until they answer, and the Clerk door reopens" />
    <ActBtn label="Ask again" kind="decides"
      ask={`${them} has had this for ${days} days. One nudge is allowed and it is visible to both of you.`}
      done="Nudged — once. There is no second." />
  </div>
) : ( …the three that already exist… )}
```

**Follow the chain (Lens 4):** offering another time **clears both Clerk answers**, because a person who
agreed to notes on Tuesday's 40-minute call has not agreed to notes on Friday's 90-minute one. That is
round two's I2 and it stands.

### P5 · The refusals that are missing — Maze `f75bff55-0d84-4a79-bfd8-a1ddec50589b` (opened in full)

**Why:** `[R2 B16]`, `[R2 B17]`, and the consent bar that renders one segment.
**What the screen actually does**, read off the image: the transcript pane is **not absent**. It is
present, filled with a tinted ground, carrying a warning glyph, the heading *"No transcription"*, and
one line naming the cause: *"No transcription is available for this recording. Check the file you
uploaded contains audio."* — and **beside it sits a manual Summary box with Cancel / Save**: the human
fallback that does not need the missing thing.

Pantara's version, using `Refusal` (imported at `page.tsx:7` and **never called**):

```tsx
<Refusal label="Why there is no transcript">
  Ten of your calls were held. On every one of them, one of you did not say yes at the door,
  so nothing was taken down. A transcript cannot be made afterwards.
</Refusal>
<ActBtn label="Ask them to agree before the next one" kind="asks"
  placeholder="Say why you want it written down" done="Asked — they answer at the door" />
```

and the `StackBar` stops being a one-part chart: when `consented === 0` it renders as a **rule with its
zero stated**, not a grey bar pretending to be a distribution.

### P6 · Eight contrast failures, one substitution, inside a file this tab owns

`CallRoom.tsx` lines 51, 73, 96, 141, 144, 157 — every `var(--color-oink-3)` becomes
`var(--color-oink-2)`. Computed: **4.14 → 8.94**, **3.66 → 7.90**, **3.72 → 8.02**. The token itself is
still wrong product-wide and stays queued as shared; this tab does not need to wait for that.

### P7 · The room stops animating a value it is not at

`CallRoom.tsx:78` — `repeat: Infinity` → `repeat: live ? Infinity : 0`. And `:79`'s
`hsl(charCodeAt…)` becomes the participant's own record hue:
`DOMAIN_HUE[MEMBER_BY_HANDLE[p.handle].field]?.solid`, which is the same colour their row wears in the
Market, the Race and the Network. A hue means a field; it never means a character code.

### P8 · Name every timing

Still true and still unfixed: `useMotionUITransition` (`motion-ui/ui-theme/index.ts:197`) is imported by
**exactly one file in the product**, and that file is the vendored Motion UI section itself
(`motion-ui/stagger-reveal/index.tsx:5`). Both of this tab's components write raw numbers — `1.6`,
`3.4`, `0.32`, `0.26`, `520/34`, `260ms`, `220ms`, `180ms`. Every one resolves to `snap` / `ui` /
`gentle` / `lively` / `ambient` from `motion.theme.ts`.

---

## SIGNATURE

> # **THE CARBON**
> **Two sheets, one act of writing. What is said in the call is typed once — on the top sheet — and the
> same line appears on the sheet beneath it as the row it became on the record.**

**The claim it draws.** The Doorway's own headline on this tab is **"Nothing gets retyped"**, set at 36px
above a page that retypes everything and writes nothing. The Carbon is that sentence as an object. A
stranger who sees two offset sheets with one line running through both understands the product's whole
argument before reading a word of it.

**What it is, exactly.**
- **The top sheet**, `--color-surface`, `--r-card`: the call. Its head is the two-lane meridian band from
  round two's signature — **that object survives, as the header, because it answers *when* and the
  Carbon answers *what changed*.** Below it, the decisions, one per line, in `--font-sans` at 15px.
- **The sheet beneath**, offset 10px down and right, `hue.room` (`#fae1f4`), `--r-card`: the record.
  Each line's landing, in `--font-mono` at 12.5px in `hue.deep` (`#7d1a67` — 7.1:1 on `#fae1f4`):
  `SC-0122 · price · £16,000 → £18,400 · both ticked 14:12`.
- **The join**: a 1px `hue.solid` rule from each line on the top sheet to its landing on the lower one.
  Eleven lines, eleven rules, and a gap where a decision landed nowhere.
- **No shadow.** Depth is the surface step — `surface` over `room` — which is exactly what
  `SYSTEM-9.md` §② takes from both of its references.

**Why this and not the Clerk's differences panel.** `/clerk` already owns the tracked-change diff
(`ClerkDoc.tsx:262-298`, `line-through` on a superseded clause) and it compares **two versions of one
document**. The Carbon is not a diff: it is **one act of writing appearing in two places**, which is a
different claim and the one this tab exists to make. Nothing else in the product is this object.

**At rest it is finished.** Both sheets, every line, every landing and every join rule are in the served
markup at their true positions for every past call. Nothing is gated on scroll, hover or an observer.
With every animation stopped the Carbon is complete and correct — §④1 by construction.

**The empty state, which is the best part.** A call that decided nothing renders the lower sheet
**blank, and says so**:

> *"Held 40 minutes on 11 Sep. Nothing was written to any record.
> If something was decided, it is not on the record and does not exist here."*

That is the Maze refusal pattern (`f75bff55`) applied to Pantara's own ethic: the object is present,
tinted, named, and carries its cause. Every other meeting product in the world flatters the meeting.
This one tells you the meeting produced nothing.

**Reversal.** Drop the `record` prop and the top sheet renders as a plain list of decisions — which is
what the tab shows today, minus the carbon. One prop.

**Where it goes:** the `after` band of `/call/[id]`; the four outcome cards in `#past`, each of which
becomes a small Carbon; and the `/brick/[code]` page, where the same landing line should appear on the
job's own record with the call's id beside it — that one crosses into the Market's files and is named,
not made.

---

## TWO INVENTIONS

*(Proposed here; the builder records them in `INVENTED.md`.)*

### I3 · VISUAL / MOTION — **THE CARRY**

**What.** The Carbon's only animation. When a decision is written **during a live call**, the line
appears on the top sheet and a copy of it travels to its row on the lower sheet, carried by a shared
`layoutId` pair, resolved as `lively` from `motion.theme.ts` — **the second of that token's two
sanctioned events, "a figure the record moved"**, and the only overshoot allowed in the product. The
join rule between the two draws itself with `pathLength` as the copy lands.

**Bound to:** `live === true` **and** a new entry in `call.wrote`. On a past call every landing is
already drawn in the served markup and nothing moves at all. The animation count is therefore the number
of decisions a human types in this session — **bounded by a person, never by data volume**, which is
§④3. It also cannot be read backwards: the direction *call → record* is the meaning, which is §④2.

**Reversed how:** delete the `layoutId` pair. Both sheets still render complete, because neither is
positioned by the animation. Under `prefers-reduced-motion` (`motion.theme.ts` sets `reducedMotion:
"calm"`) the copy appears at its landing without travelling.

**Sourced:** `motion://examples/react/modal-shared-layout` (MotionScore B) for the shared-layout pair and
`motion://examples/react/tab-select` (MotionScore B) for the keyboard-safe variant — **both named, neither
read; see the outage line.** The join rule is `motion://docs/react/react-svg-animation` (`pathLength`).
For the figures that move on the lower sheet, `AnimateNumber` — real installed contract at
`node_modules/motion-plus/dist/react-entry.d.ts:70-107`, `trend?: Trend` at `:106`, `Trend` at `:68`.
**`trend={1}` is the one that matters**: a price that was agreed only ever spins toward the agreed
figure, never past it.

### I4 · FUNCTIONAL — **A CALL THAT WROTE NOTHING SAYS SO, AND THE TAB COUNTS IT**

**The problem it fixes.** The Workroom currently cannot distinguish a call that changed the record from
a call that changed nothing. Measured: four outcome cards, all `note`, two byte-identical, and a
Doorway figure `4 · held and recorded` that counts **every** completed call as though "held" and
"recorded" were the same word. `[R2 B18]` is the denominator; this is the fact underneath it.

**What.** A call acquires `wrote: { target, field, from, to, at, by }[]`, written by the same verb
`ActBtn` already uses, carrying the call's id. Then:

- **The Carbon reads it**, and an empty array renders the refusal above.
- **`end + 24h` with an empty array closes the call as `unwritten`**, and it is filed under a fourth
  outcome kind that does not exist today. The tab's own figures become three true ones instead of one
  vague one: *`28 held · 11 wrote to a record · 17 wrote nothing`*.
- **A call whose subject job has an open question at `end` and an empty `wrote` array is surfaced once**,
  in the pending column, as *"Nothing came out of Thursday's call about `PR-0143`. The price is still
  unconfirmed. Was something decided?"* — with one `ActBtn` to write it late, carrying the call's id and
  **flagged as written after the fact**, because a record that hides when a thing was entered is a record
  you cannot trust.

**Why it is right and not merely strict.** Every meeting product on earth is built to make the meeting
look valuable. Pantara's entire argument is that **nothing counts until it is on the record and both
parties ticked it**. Applying that rule to the product's own feature — and being willing to print *"this
call produced nothing"* — is the single most Pantara-shaped thing this tab could do, and it is the
opposite of what a template would do.

**Bound to:** the `Call` record, not the component. The UI reads; it never decides.
**Reversed how:** remove the `end + 24h` check and `unwritten` never occurs — every call renders exactly
as it does today. One condition. **It cannot be reversed in the softening direction**, because a call
with an empty `wrote` array is a call that wrote nothing whether or not the tab says so.

---

## PROPOSED — shared

**For the co-ordinating pass. This tab touches none of these files.**

| # | change | round first raised |
|---|---|---|
| **S-a** | ⛔ **`Doorway.tsx` prints the same figures twice when `state` and `ways` come from one source.** Measured on this tab: `4 · 3 · 4` at 108/30/30px, then `4 · 3 · 4` at 14px, 278px below. `grep 'ways=' src/app` to find every tab doing it. Either the door's `state` row derives from something the `ways` row does not, or one of them goes. | **3 — new** |
| **S-b** | ⛔ **Round two's implementation never ran for this tab** (and `ROUND-9.md`'s grid shows the same empty row for `home`, `market`, `work`, `record`, `make`, `life`, `clerk`, `trust`, `seo`, `flows`, `welcome`). Twelve tabs have research and no build. Decide explicitly whether round three's fan-out is being run **on top of unbuilt round-two findings** — because if so, every round-three agent is measuring a page that round two already described. | **3 — new, and it is the biggest one** |
| **S-c** | The shared Playwright MCP browser cannot be used by 22 concurrent agents; my tab was navigated out from under me mid-measurement. Round four's brief should tell agents to launch their own context from `node_modules/playwright`. | **3 — new** |
| S-d | `--color-oink-3` `#7d7095` fails AA on both dark rooms: **4.14:1** on `--color-brand-deep`, **3.66:1** on `--color-brand-deep2`. `--color-oink-2` `#b9aecb` measures **8.94** and **7.90**. The ramp needs a step between them. | 2 (S3) — **not applied** |
| S-e | `#ffffff` on `--color-brand` is **3.31:1**; `--color-ink` on the same fill is **5.44:1** (computed twice, independently, two rounds apart). Every `Btn tone="brand"` in the product. | 2 (S2) — **not applied** |
| S-f | `Chip` with no `href`/`onClick` renders a `<span>` at `--r-pill` (`prim.tsx:150`). **13 on this tab alone.** §② says nothing that is not interactive is ever a pill. Decide once. | 2 (S5) — **not applied** |
| S-g | **Nothing in the product resolves a transition by name.** `useMotionUITransition` has exactly one importer and it is the vendored section itself. Proposed `walk` rule 18: fail any numeric `duration:` or literal cubic-bezier array in `src/components/**` and `src/app/**`. | 2 (S6) — **not applied** |
| S-h | `consentToRecord` and `clerk.agreed` are two booleans for one idea, seeded from independent draws (`content.ts:512`, `:514`), rendered on one screen. One must go; the survivor needs `agreedAt` per party. | 2 (S7) — **not applied** |
| S-i | The five preconditions are declared twice with different words (`page.tsx:19-22` vs `content.ts:491-494`), and the second copy still carries the retired vocabulary — *bricks*, *transfer offer*. Canonical list belongs in `taxonomy.ts`. | 2 (S8) — **not applied** |
| S-j | `--color-clerk-room` is referenced (`ClerkDoor.tsx:58`) and does not exist, so the *both agreed* state has no ground change at all — only a 2px outline. Two tabs render the Clerk. | 2 (S4) — **not applied** |
| S-k | Seed duplication is visible: two outcome cards with byte-identical bodies, two diary rows with the identical title under different codes (`content.ts:530-534` picks from a four-item array for 28 calls). | 2 (S11) — **not applied** |
| S-l | A Motion UI section for a **segmented two-state control** — needed for `Both ticked \| Waiting`, the object Pantara's argument needs and does not have. `npx shadcn add` writes shared paths so a tab may only name it. | 2 (S10) — **not applied** |
| S-m | `/brick/[code]` should show, on the job itself, the line a call wrote to it, with the call's id — the other end of the Carbon. Market's files. | **3 — new** |

---

## REFERENCES

### Refero — every id, and what each supplied or was rejected for

| id | what it is | opened | supplied / rejected |
|---|---|---|---|
| **`7a8c99db-5ce7-4fa4-b491-8f1fcac18991`** | **19–86** — architectural archive, `19-86.fr` | ⛔ **full style retrieved** | **THE PRIMARY FAR REFERENCE.** Rows as 1px rules, not cards; tabular alignment; full-bleed, no page max-width; one monumental display element carrying scale without weight; *"avoid shadows"*, *"prioritise tabular or list formats with clear 1px dividers"*. → **P2.** ⛔ **Rejected:** its `#000000`/`#FFFFFF` palette, its `0px` radius, its single 400 weight, its 24px body, its `Ash Gray` link colour. It decides the structure and no colour. |
| `4b3c372c-aff6-4608-bafb-1dde853c4805` | **mono** — `mono.frm.fm`, architectural grid | ⛔ **full style retrieved** | Corroborates 19–86 independently: *"structure layouts using visible grid lines or strong horizontal/vertical divisions rather than card elevation or soft shadows"*; *"emphasise hierarchy through font-family, weight and letter-spacing rather than colour or large size differences"* — which is the direct answer to N2. ⛔ **Rejected:** its ghosted-only buttons (Pantara's brand fill is settled), its `0px` radius, its Impact/Bebas display faces. |
| **`90858786-b2a6-4804-93f0-5a3a882df88c`** | **Maze / Zoom** — pre-join camera preview | ⛔ **full image** | **The answer to the 668px room.** Before joining, the room is a *contained preview frame* with only Mute and Stop Video, one consent sentence set directly above a single filled Join, and the counterparty's details as fields on the right. → **P1 BEFORE.** |
| **`f75bff55-0d84-4a79-bfd8-a1ddec50589b`** | **Maze** — no-transcription state | ⛔ **full image** | **The refusal pattern this tab is missing.** The pane is PRESENT, tinted, headed *"No transcription"*, carrying its cause in one line — and the human fallback (a manual Summary box with Cancel/Save) sits beside it. → **P5, and the Carbon's empty state.** |
| **`04d84df5-313f-45aa-b922-8f99a949d36a`** | **Krisp** — meeting transcript | ⛔ **full image** | The **speaker spine**: a continuous coloured vertical rail carrying avatar, name and timestamp, with each utterance to its right — two parties on one thread rather than two columns. → the Carbon's top sheet. ⛔ **Explicitly rejected: its talk-time bar**, the coloured per-speaker duration strip at the top. It is a surveillance figure, and `CallRoom.tsx:145` already states this product's rule out loud — *"Attendance and punctuality write nothing to standing."* Taking it would contradict the tab's own sentence. |
| flow **3680** | **Maze** — interview session supervision, 35 screens | steps read, 2 screens opened | The full arc the Workroom does not have: permissions → pre-join → waiting room → network status → recording controls → **end-meeting confirmation** → processing → **error state** → **no-transcription / manual summary**. The Workroom has the first and last frames and none of the middle. → **P1, P4, P5.** |
| flow **13432** | **Programa** — recording → summary, 7 screens | steps read | Setup → active → end → transcript processing → summary generation → overview. Corroborates 3680's middle. |
| flow **12500** | **TidyCal** — booking cancellation | steps read (cited by round two, re-confirmed) | The **cancellation-reason step before the state changes**. → **P4.** |
| `d93d02d9-0558-4b7c-8c5d-199d2ec72f1c` | **Acuity** — reschedule modal | metadata | A five-column day/slot grid with the timezone named once, above it. Read and **not taken**: it is a picker, and this tab's problem is not picking. |
| `0a2ccb25-…`, `cd8ff793-…` (Cal.com, Amie) | scheduling screens | metadata | Read and **rejected** — pastel time-block calendars are what this tab already resembles; §T forbids building from the nearest reference. |
| `8ac461ad`, `6e9baa82`, `bfe919de`, `707c2922` | Gt-planar, Axiom, Dovetail, Depot — dark console styles | previews | Read while looking for the far reference and **rejected as a family**: they would pull the tab toward a dark canvas, and `SYSTEM-9.md` §② fixes the ground as `--color-paper`. A tab may move its hue, never its ground. |
| `195238da` (Cron), `c082b1d8` (time2book), `4843acc3` (Programa), `3e0e7fc2` (Riverside), `3b67f96b` (INFRINGE) | round two's five | — | **Not re-opened and not superseded.** They were never built; their proposals stand alongside this round's. |

### Motion+ — URIs named exactly; source not read (see the outage line)

| URI | what it supplies | grade |
|---|---|---|
| `motion://examples/react/modal-shared-layout` | the Carry's shared-layout pair — one line, two sheets (I3) | B |
| `motion://examples/react/tab-select` | the keyboard-safe shared-layout variant (`onTap` + `whileFocus`), for the `before / during / after` band switch on `/call/[id]` | B |
| `motion://examples/react/exit-animation` | already cited by `ClerkDoor.tsx:7-13` and `CallRoom.tsx:10-16`; the pattern stays, its raw `0.32` becomes `ui` | S |
| `motion://docs/react/react-svg-animation` | `pathLength` for the Carbon's join rules and the meridian's lanes | — |
| `motion://docs/react/react-animate-number` | the landing figures on the lower sheet; the live room's elapsed minutes and credits spent | — |
| `motion://docs/react/react-use-time` | **one** driver for the *now* hairline across every meridian band, so the count stays 1 however many rows render | — |
| `motion://docs/react/react-animate-view` | moving between the three bands of `/call/[id]` | — |
| `motion://examples/react/drag-constraints` + `motion://docs/react/react-use-drag-controls` | dragging a call row to a new time inside the day column, constrained by a ref so it cannot land in the other party's hatched hours without reopening the door | A |

**Installed contracts I could read and did** — these are verifiable, not paraphrased:
`node_modules/motion-plus/dist/react-entry.d.ts` — `AnimateNumberProps` `:70-107`, `trend?: Trend` `:106`,
`Trend` `:68` (`1` = always spin up), `AnimateNumber` `:108`, `Ticker` `:222`, `ScrambleText` `:441`.
Package: `@motionplus/core 2.12.0`, real source present at `dist/framer/AnimateNumber.tsx`.
⛔ **`ScrambleText` is named here only to record that it was considered and rejected**: a figure that
churns before settling is exactly the theatre this product exists not to perform, and on a tab about
what two people agreed it would be a lie about certainty.

---

*Read at 1440×900 and 390×844 on `localhost:3300` on 2026-09-17, in an isolated Chromium launched from
the repo's own `node_modules/playwright`. Screenshots and raw measurement JSON in the session
scratchpad: `wr3-1440-top/mid/foot.png`, `wr3-390-top/mid/foot.png`, `wr-measure.json`,
`wr-interact.json`. **No source file was edited, no install was run, no commit was made, the dev server
was not touched, and this is the only file written.***
