# onboarding — round 3

Route `/onboarding` · owns `src/app/onboarding/page.tsx` (62 lines) and `src/components/Onboard.tsx` (346 lines).
Ground today: `SURFACE_HUE.onboarding` = Confirm `#12b76a` / room `#ddf6ea` / deep `#0a6e40` (`palette.ts:69`).

Everything below was driven on the rendered page against the dev server on 3300, in **isolated browser
contexts** (`browser.newContext()`, never the shared tabs — twenty-one agents are on this browser), at
**1440×900 and 390×844**, walking all six steps, with storage cleared, with storage forged, with storage
*refused*, with two tabs open on one draft, with `prefers-reduced-motion: reduce`, and leaving to
`/market` and returning. Screenshots: `.playwright-mcp/ob3-1440-s1.png`, `ob3-1440-s6.png`,
`ob3-390-s1.png`, `ob3-390-s6.png`.

⛔ **TWO OF MY OWN MEASUREMENTS WERE ARTEFACTS AND I CAUGHT BOTH BEFORE FILING.** ① My first contrast
probe reported the Doorway's `fact` line as pure black at 18.4:1. It is not: Chrome returns
`color(srgb 0.254 0.570 0.424)` for a `color-mix()` and my `rgba(...)` regex did not match it, so the
parser fell back to black. Re-parsed, it is `#41916c` at **3.35:1**. ② My first probe measured the active
step chip at **1.05:1** because I started the painted-background walk at the element's *parent*; started
at the element itself it is **17.13:1**. Every number below comes from the corrected parser, which
handles `rgb()`, `rgba()` and `color(srgb …)` and composites translucent layers down to the nearest
opaque ancestor.

---

## MEASURED

### Round two's three fixes: two hold, one is inert

| round-two fault | state, measured today |
|---|---|
| **B1 · persistence** | ✅ **holds.** `localStorage["pantara.onboarding.v1"]` is written on every change (`Onboard.tsx:72-76`) and read on mount (`:56-71`). Left to `/market`, returned: step and answers restored. ⚠️ but see **R3-5, R3-6, R3-7, R3-8** — the fix opened four new doors |
| **B2 · clears computed from the live answers** | ⛔ **correct in shape, DEAD in practice.** See **R3-1**. The bar now reads all five clauses and can still never return a room |
| **B4 · the step gate** | ✅ **holds at the control** (`:120-124`, `reachable = i <= firstUnanswered`) ⛔ **and is bypassed by the storage it now writes.** See **R3-8** |

### The shared doorway fix landed, and it is a real improvement

| | round 2 | **round 3, measured** |
|---|---|---|
| Doorway band, 1440 | 816px (239px empty) | **480px**, `y=72→552`, `#ddf6ea`, `--r-room` 40px |
| Doorway band, 390 | 706px | **455px**, `y=72→527` |
| first question `h2`, 1440 | `y=1095` | **`y=759`** — above the 900px fold ✅ |
| first question `h2`, 390 | `y≈1120` | **`y=864` in an 844 viewport — still 20px below the fold, on every one of the six steps** ⛔ |
| document height 1440, s1→s6 | 1417 … 2032 | **1116 · 1117 · 1138 · 1390 · 1247 · 1540** |
| document height 390, s1→s6 | 1469 … 2562 | **1230 · 1420 · 1456 · 1517 · 1642 · 2168** |
| horizontal overflow | none | none — `scrollWidth 1429 ≤ innerWidth 1440`; `390 = 390` |
| console errors / page errors | none | **none, at either width, on any of the six steps, including the forged-storage load** |
| HTTP | 200 | **200**, 30ms |

### Contrast, from each element's own painted ground

| element | fg | painted bg | ratio | size/weight |
|---|---|---|---|---|
| doorway `h1` | `#0a6e40` | `#ddf6ea` | **5.56** | 74/800 ✅ |
| doorway figures `6 · 10 · 4` | `#0a6e40` | `#ddf6ea` | **5.56** | 34/700 ✅ |
| **doorway `fact` line** | `#41916c` | `#ddf6ea` | **3.35** | 16.5/400 ⛔ |
| **doorway figure labels** | `#41916c` | `#ddf6ea` | **3.35** | 12/400 ⛔ |
| **eyebrow `JOINING`** | `#41916c` | `#ddf6ea` | **3.35** | 11.5/700 ⛔ |
| question `h2` | `#1b1420` | `#ffffff` | 17.99 | 24/700 ✅ |
| `why` copy · promise line | `#5c5265` | `#ffffff` | 7.37 | 14 / 12.5 ✅ |
| active step chip | `#fbf9f7` | `#1b1420` | 17.13 | 13/600 ✅ |
| disabled `Next` / `Back` | `#6f6676` | `#f2eeea` | **4.74** | 14/600 — the primary action, one point over the line |
| **input placeholder `yourname`** | ink at `.5α` → `#868185` | `#f2eeea` | **3.31** | 17/400 ⛔ — and it is the field's only label |
| **progress bar, "left" segment** | `#f2eeea` | track `#f2eeea` | **1.00** | ⛔ |
| **empty `Dial` ring** | stroke `#f2eeea` | well `#f2eeea` | **1.00** | 96×96, 11px stroke ⛔ |

`--room-ink-2` is `color-mix(in srgb, <deep> 74%, <room>)` (`Room.tsx:57-59`). On this tab's hue that is
`#41916c` → **3.35:1**. I computed the mix that clears AA: **74% → 3.35 · 85% → 4.08 · 92% → 4.68.** It
is above `walk` rule 17's 3.0 floor, so nothing fails today; it is a colour decision to re-take, and it
is on **every Doorway on every tab**.

### Radius census, per step (1440)

`40px ×1` · `20px ×2–6` · `14px ×0–6` · `10px ×1` · `9999px ×11–23` — all tokens.
Non-token: **`2px` ×1–12** (the 3×11px hue ticks in `Chip`/`StateMark`) and **`4px` ×1** at step 1 only.
Round two's `3px` and `5px` are gone. The `2px` ticks are under `walk` rule 16's 24px floor so they are
not reported; round two's `--r-tick` proposal (its S4) still stands.
⛔ The three step-6 `Stat` tiles render at **14px** (`Onboard.tsx:339`) and are small wells, which the
grammar puts at `--r-xs` 10px.

### Type census, per step (nodes carrying a text child, inside `main`)

| | s1 | s2 | s3 | s4 | s5 | s6 |
|---|---|---|---|---|---|---|
| Inter | 18 | 21 | 31 | 23 | 32 | 32 |
| JetBrains | 4 | 3 | 15 | 3 | 3 | 3 |
| **Archivo (display)** | **1** | **1** | **1** | **1** | **1** | **67** |

The display face appears **exactly once** on five of six steps — the doorway `h1` — and **67 times** on
the sixth, because `SpringNum`'s digit reel is `.display`. Every question heading is 24px **Inter**
(`Onboard.tsx:329`). *The face the product uses to mean "this matters" is never used on a question.*

### Hit targets at 390 — not one control on this tab reaches 44px

| step | controls under 44px | the smallest |
|---|---|---|
| 1 | 4 of 4 | step chip 71×**32**, input 256×**32**, Back 69×40, Next 144×40 |
| 3 | 17 of 17 | 14 field chips at **32px**, over **8 rows**, a 342px block |
| 5 | 19 of 19 | 12 consent chips at **32px**, each row of 4 wrapping to **2 lines** |
| 6 | 8 of 8 | six step chips at **32px** |

The handle `<input>` is 32px tall inside a 52px pill (`Onboard.tsx:138-141`), so the control's own target
is 32 and the 52 belongs to a `<span>`.

### Interaction, read out of the DOM

- **Enter in the handle field does nothing.** Filled `kirill`, pressed Enter, `h2` still `Claim a handle`. No `<form>`, no `onKeyDown`.
- **Tab order from the input:** `input → Next → <a href="/"> → rail links (Home, Market, My Work, Inbox, Wire…)`. Focus reaches the primary action (better than round two, where it escaped to `BODY`) and then leaves the flow entirely.
- **Chip hover** is `background-color 0.12s cubic-bezier(.16,1,.3,1)` — the `snap` feel, correct.
- **`prefers-reduced-motion: reduce` is honoured**: `.arrive` computes to `animation-duration: 1e-05s`.
- **The step transition has zero travel.** The step wrapper's inline style is `--rise: 0px`
  (`Onboard.tsx:132`) against `.arrive { animation: rise .4s }`, so all six steps enter as a bare
  0.4s opacity fade with no direction. `AnimatePresence` is imported (`Onboard.tsx:4`) and used **0** times.
- **Dead imports, JSX-usage counted:** `Onboard.tsx` — `Link`, `AnimatePresence`, `H`, `Money`, `DomainMark` (0 each). `page.tsx` — `Room`, `Label`, `H`, `Panel`, `Btn`, `Chip`, `SpringNum` (0 each). Unchanged since round two.

---

## BROKEN

### R3-1 · `src/components/Onboard.tsx:93` — the room-clearing mechanism round two built can never fire. This is the most valuable line on the tab.

```tsx
if (s.bar.capital.length && (!capital || !s.bar.capital.includes(capital))) return false;
```
`s.bar.capital` holds **ids** — `["1m-10m", "over-10m"]` (`seed.ts:202`). `capital` holds a **display
string**, because `Onboard.tsx:201` retypes the six labels by hand:
```tsx
{["None declared", "Under £50k", "£50k – £250k", "£250k – £1m", "£1m – £10m", "Over £10m"].map((c) => (
```
`["1m-10m","over-10m"].includes("£1m – £10m")` is `false` for every input, so **`clearsFor` is
permanently empty.**

**Reproduced, measured:** answered `kirill` → `A person` → fields `Protocol Engineering` + `Capital` →
capital `£1m – £10m`. That is **first-cheque's bar exactly** (`minDelivered 0, minStanding 0,
capital ["1m-10m","over-10m"], domains ["CP"], entityKind null`). Result: `localStorage.capital ===
"£1m – £10m"`; the lime panel at `Onboard.tsx:307-320` **did not render at step 4, 5 or 6**; the step-6
`Stat` read **`0` rooms you already clear** (`data-figure="0"`, screenshot `ob3-1440-s6.png`).

So the tab's one payoff — *his own illustration, societies suggested on the spot* — is a panel that has
never once appeared, and a figure that is structurally always zero. Round two closed B2 and left B6
open; B6 **is** B2's failure mode. `CAPITAL_BAND_LABEL` already exists at `types.ts:6` and is imported by
four other surfaces. Onboarding, the place the band is *asked*, is the only file that retypes it.

### R3-2 · `Onboard.tsx:109-112` + `draw.tsx:177-184` — the progress bar at step one is one flat strip at 1.00:1.

```tsx
{ label: "left", value: STEPS.length - complete, hue: "var(--color-sunk)" }
```
on a track that is also `background: "var(--color-sunk)"` (`draw.tsx:177`). **Measured at step 1:** the
`done` segment is **0px wide**; the `left` segment is 1238px of `rgb(242,238,234)` on a track of
`rgb(242,238,234)` = **1.00:1**. An 8px full-width strip that is visually a divider. It is the only
progress indicator on the first screen a stranger meets.

### R3-3 · `Onboard.tsx:251-254` + `draw.tsx:125` — the empty dial is still invisible, and now with a number.

Well `background: var(--color-sunk)`; `Dial`'s track `stroke="var(--color-sunk)"`. **Measured on the
rendered page:** a 96×96 `<svg role="img" aria-label="No record yet">` containing exactly one `<circle>`,
`stroke rgb(242,238,234)`, `stroke-width 11px`, on a painted ground of `#f2eeea` — **1.00:1**. Visible in
`ob3-1440-s6.png`: the well contains the words "No record" and nothing else. Round two's B5, unchanged.
*`DESIGN.md`'s first principle — "a rate is a ring, where v1 wrote a number, v2 draws it" — fails on the
only figure this tab draws.*

### R3-4 · `Onboard.tsx:296-300` — the last step's primary action is a dead grey pill that never says why.

```tsx
? <Btn tone="brand" href="/market" disabled={!canNext}>Go to your Market</Btn>
```
`Btn` with `href` **and** `disabled` falls through to the `<button>` branch (`prim.tsx:189`), so at step 6
the exit renders as `BUTTON · disabled=true` with its label unchanged. Steps 1–5 swap the label to
**"Answer this first"** (`:299`); step 6 does not. **Measured:** at step 6 with `finishedBy === null`,
`Go to your Market` is disabled and no refusal string exists anywhere on the page. SYSTEM-9 §⑤.4 — *a
refusal states what is missing.*

### R3-5 · `Onboard.tsx:72-76` — two open tabs silently overwrite one another's answers. **New fault, created by round two's fix.**

There is one writer per tab, no `storage` event listener, and last-write-wins.
**Reproduced in one browser context with two pages:**
1. Tab A: handle `alpha` → Next → `A person`. Stored: `{handle:"alpha", kind:"person", step:1}`.
2. Tab B opens `/onboarding` → restores to `Step 2 of 6`, handle `alpha`. Both tabs now hold the same draft in React state.
3. Tab A goes back to step 1 and types `bravo`. Stored: **`{handle:"bravo", step:0}`**.
4. Tab B clicks `A company` — one click, on a different question. Stored: **`{handle:"alpha", kind:"organisation", step:1}`**.
5. Tab A's input still reads `bravo` on screen. The record says `alpha`. Neither tab tells anybody.

A member who opens the joining flow twice — which is what a person does when they want to check
something — loses answers with no warning and no way to know.

### R3-6 · `Onboard.tsx:106` — the promise still renders in a browser that refuses storage.

> *"Leave now and this browser brings you back to this step."*

**Reproduced** with `localStorage` replaced by a throwing stub before first paint (private mode, Safari
partitioned storage, ITP, a locked-down enterprise profile). Measured: the flow still works — the
`try/catch` at `:69` and `:75` does its job and there are **no page errors** — but
`promiseStillRendered: true`. The sentence is unconditional. Round two's own proposal P1 said *"If
storage is refused, the sentence at :54 must not render. Silence is the honest state."* That half was
not implemented, so the one browser where the claim is false is the one browser that still makes it.

### R3-7 · `Onboard.tsx:56-71` — the served HTML is always step one, and a returning member watches it change.

The restore is a post-mount effect, which is right — but nothing covers the gap.
**Measured**, navigating `/market → /onboarding` with a step-6 draft stored, polling `main` every 25ms
from `waitUntil: "commit"`:

```
  17ms   "Step 6 of 6" ✗   —   rendered: "Step 1 of 6 · Handle"
 167ms   "Step 6 of 6" ✓
```

**150ms of the wrong step, every return visit.** Standing rule 1 says a surface is complete and correct
at rest before anything fires; here the resting state is a state the member is not in. Nothing in the
served HTML says "restoring", so it reads as the product having forgotten them, then remembering.

### R3-8 · `Onboard.tsx:67` — the stored step is honoured unconditionally, which reopens round two's B4 through the door round two opened.

```tsx
if (typeof v.step === "number") setStep(Math.max(0, Math.min(STEPS.length - 1, v.step)));
```
Clamped to the range, checked against nothing else. **Reproduced:** set
`localStorage["pantara.onboarding.v1"] = '{"step":5,"handle":"","kind":null,"picked":[],"capital":null,"consent":{},"finishedBy":null}'`
and reload. Measured result:

- step line: **`Step 6 of 6 · Your first screen`**
- heading: **`Your first screen is already full`** over `0 jobs waiting in your fields` and `None confirmed deliveries`
- chip rail simultaneously reports only **`Handle`** reachable — *the rail and the panel disagree on the same screen*
- `Go to your Market`: disabled

Also note `consent: {}` → `Object.values({}).every(Boolean)` is **`true`**, so an empty consent object
reads as *all three consents given*. The gate lives on the control (`:120-124`) and not on the state, so
any state that does not come through that control is unguarded. A hand-edited record is the loud case;
a `v1` record written by a future build with different steps is the quiet one.

### R3-9 · `Onboard.tsx:20` vs `Onboard.tsx:181-187` — "Capital" is two different controls on one screen.

`STEPS[3] = "Capital"` (the capital *band* question) and `DOMAINS[10].name = "Capital"` (the *field*,
"Investment settled through the same object as work"). **Measured at step 3, 1440:** a `SPAN` reading
`Capital` at `y=659, x=463` and a `BUTTON` reading `Capital6` at `y=903, x=375` — **244px apart, same
word, unrelated meanings**, one of them a live control that adds a field and one a step marker. I hit
this myself: a scripted click on `/^Capital/` jumped the flow to step 4.

### R3-10 · `Onboard.tsx:181-187` — closed fields are live controls, and `d.open` is received and never read.

`page.tsx:57` sends `open: d.open`. `Onboard.tsx:25` types it. Nothing reads it.
**Measured:** `Growth` and `Compliance` render as `<button>`s identical to the other ten but for a `0`
count; clicking Growth wrote `picked: ["PR","CP","GR"]` to storage. `GR` is `open: false`
(`taxonomy.ts:18`) and `CM` is `open: false, requiresCredential: "fca"` (`:19`). The doorway three
inches above says **"10 fields open at launch"**. A member can declare a field the Market has no lens
for, and the tab contradicts its own figure to let them.

### R3-11 · `Onboard.tsx:182` — declaring a field destroys the one thing the hue is for.

```tsx
<Chip hue={picked.includes(d.id) ? undefined : DOMAIN_HUE[d.id]} active={picked.includes(d.id)} …>
```
**Measured before → after:**

| chip | unpicked | picked |
|---|---|---|
| Protocol Engineering | `#e4ecfd` / `#1a3f8f` | **`#1b1420` / `#fbf9f7`** |
| Capital | `#f8f0d9` / `#775c0e` | **`#1b1420` / `#fbf9f7`** |
| Growth | `#edf8dd` / `#4a760f` | **`#1b1420` / `#fbf9f7`** |

SYSTEM-9 §②: *"the twelve domain hues mean one thing — a field."* This is the exact moment a member
states which hue is theirs, and the interface answers by taking it away and painting them black. Round
two's B8, unchanged, and it is the single cheapest visual fix on the tab.

### R3-12 · `Onboard.tsx:262-279` — two cards, one sentence, printed twice, and the chain still ends in the wrong place.

Both finish cards carry the identical string **"The record notes which of the two it was."**, 12px apart
(`ob3-1440-s6.png`). `finishedBy` is written to storage and read by nothing except `done[5]`. Both
answers lead to the same `href="/market"` — and *"Post your first ask"* is composed in the Workshop
(`/make`), not the Market. Round two's B9, unchanged: a choice with no consequence, ending at the wrong
door.

### R3-13 · `Onboard.tsx:138-141` — the handle is still not a field.

Measured on the rendered input: `id: null`, `name: null`, `aria-label: null`, `maxLength: -1`,
`autocomplete: ""`, no `<label>`, no `<form>`. Enter does nothing. 51 characters accepted. No uniqueness
check — `pantara`, the House's own handle in `MEMBER_BY_HANDLE`, is accepted in silence and renders the
House's derived mark as yours, under copy that says *"You claim it once and it cannot be transferred."*
The only naming text the control has is a placeholder at **3.31:1**.

### R3-14 · `Onboard.tsx:158-176` — the consent step is still three ad-hoc chip rows, and "Anyone" is still first in all three.

Measured: `fieldset` **0** · `[role=radiogroup]` **0** · `[aria-checked]` **0**. The three rows read
`["Anyone","People we both know","One room","Only me"]` ×2 and
`["Anyone","People we both know","One room","Nobody"]`. At 390 each row wraps to two lines, so the most
permissive option is the first tab stop and the top-left of every row. State is correct — all three start
`null` and `:233-237` refuses to advance, and that refusal is still the best-written thing on the tab —
but *"no permissive default"* is a layout rule too, and the layout is the opposite of the rule.

### R3-15 · `palette.ts:69` — **the whole tab is painted in Confirm green, the one colour SYSTEM-9 says means exactly one thing.**

```ts
onboarding: { solid: "#12b76a", room: "#ddf6ea", deep: "#0a6e40", name: "Confirm" },   // palette.ts:69
verified:   { solid: "#12b76a", room: "#ddf6ea", deep: "#0a6e40", name: "Confirm", label: "Both ticked" },  // palette.ts:28
```
Byte-for-byte identical. SYSTEM-9 §② "WHAT NEVER VARIES": *"Confirm green means one thing — both parties
ticked. It is never a general success colour and never an accent."*

Measured consequence: **480px of Confirm room at 1440 and 455px at 390** on the one surface in the
product where nothing has been confirmed by anybody, plus `Onboard.tsx:124` painting an *answered* step
chip with `STATE_HUE.verified` and `:269-270` painting the chosen finish card with
`STATE_HUE.verified.room`. Three different meanings, one green, inside 700px (`ob3-1440-s6.png`).

And the comment at `palette.ts:83-92` shows round nine already caught this exact fault on `/money` —
*"`/money` painted cash with Confirm green — the colour SYSTEM-9 §② says means one thing"* — and fixed it
**fourteen lines below the onboarding entry that is the same violation.** Nobody looked up.

### R3-16 · smaller, all measured

- **`page.tsx:53` — "4 rooms open on a stated bar" carries no denominator.** Four societies have a `bar`; **three of them require a record** (`assurance` 6 delivered / 62 standing, `ew-counsel` 3 / 55, `the-bench` 12 / 70) and are unreachable by definition on day one. Only `first-cheque` is open to a new member. SYSTEM-9 §⑤.3.
- **The question is 20px below the fold at 390 on all six steps** (`h2` top `y=864`, viewport 844), behind 612px of chrome: doorway 455 + step card ~157.
- **The step rail costs three rows at 390** and, at step 3, sits 244px above a field chip with the same label (R3-9).
- **The three `Stat` tiles are 14px radius** (`:339`); the grammar makes a small well `--r-xs` 10px.
- **`complete` counts answered steps, not position** (`:83`), so answering 1–3 and going back to 1 still shows a 3/6 bar. Defensible — but the bar carries no denominator and no label, so nobody can tell which it is.
- **Dead imports unchanged**: `Link`, `AnimatePresence`, `H`, `Money`, `DomainMark` in `Onboard.tsx`; `Room`, `Label`, `H`, `Panel`, `Btn`, `Chip`, `SpringNum` in `page.tsx`. `domains[].gloss` is still sent and never shown — the one-line explanation of each field (`taxonomy.ts:10-21`) that would make the Fields question answerable by a stranger.

---

## PROPOSED

**The tab's problem in one sentence: it is six forms behind a rail, on a green that means something
else, and it tells the member what their answers will do instead of showing them.** Round two's answer
was a better wizard. Round three's is that *it should stop being a wizard at all and become the place
where the member watches themselves being made.*

### P0 · The composition: the question on the left, the member on the right

**Taken from Mercury's post-onboarding screen (refero `53e21254-313a-4460-bd4b-1fab74cacd49`, opened in
full).** What it actually does, read off the image:

- a **wide left column carrying one live step** and the remaining steps collapsed to a single numbered row each — not a rail of jumpable chips;
- a **narrow right card, `Application timeline`**, holding a vertical dotted rail: `Apply · Received Mar 29` (past, in ink) → `In review · Approx. 1 day` (present, marked) → `Account ready` (future, greyed but **visible**) — *the future states are shown and are not pretended to be reachable*;
- **a time estimate attached to the current state**, which is the only line on the screen that reduces anxiety;
- a `Questions?` block pinned under the timeline, so help never moves;
- and **no hero at all.** The eyebrow is the account name in 10px caps, the heading is one line, and the first control is 150px from the top.

**Taken from Mode (refero style `980966ef-e661-439d-8858-4cefe1e0451a`, retrieved in full) — this is
§T's furthest reference**, because Pantara is light paper, centred, hero-led and card-chromed, and Mode
is none of those:

> *"Do not center-align blocks of text or sections; maintain the left-aligned, stacked, and alternating patterns."*
> *"Do not apply drop shadows to cards or elements; the system relies on solid color blocks and borders for separation."*
> *"Do not use generic gray backgrounds; always default to either canvas or paper."*
> section gap **56px** · card padding **32px** · element gap **12px** · display 72px at `-2.16px` tracking, line-height 1.1.

**Taken:** the left-aligned stacked rhythm, the 56/32/12 spacing triplet, elevation by solid colour block
only, and the refusal of a generic grey ground. **Not taken:** its `#043f2e` forest canvas, its
chartreuse, its Grenette serif, its 16px radius — DESIGN.md and SYSTEM-9 §② own all four.

Applied in Pantara's tokens:

```
1440                                                      390
┌──────────────────────────────────┬───────────────┐      ┌──────────────────────┐
│ JOINING · step 3 of 8            │               │      │ [ THE PLATE, 1 row ] │  sticky, 64px
│                                  │   THE PLATE   │      ├──────────────────────┤
│ What do you work in?             │   (sticky)    │      │ JOINING · 3 of 8     │
│ …one line of why…                │               │      │ What do you work in? │
│                                  │   the member  │      │ …                    │
│ [ the twelve fields, as objects ]│   as they are │      │ [ fields ]           │
│                                  │   so far      │      │                      │
│ ← Back            Continue · 22 → │               │      │ ← Back    Continue → │
└──────────────────────────────────┴───────────────┘      └──────────────────────┘
      max 720px, left-aligned          300px                 full width
```

- **The Doorway is not used on this tab.** A doorway announces a place you have arrived at; onboarding is a place you are moving *through*. Round two asked for a `shape="step"` archetype (its S1) and got a shorter `ask` instead — measured above, the question is still below the fold at 390. Replace it here with a **64px head**: mark, `JOINING`, `step n of 8`, and the `Save and leave` control. That puts the first question at roughly `y=150` at both widths and removes the only reason this tab scrolls before it asks anything.
- **The step rail is deleted**, which kills R3-9 by construction and returns 157px at 390 and three rows of chrome. Position is carried by the head's `n of 8` and by the plate, which cannot be clicked ahead because it is not a control.
- **Section gap 56, card padding 32, element gap 12** (Mode), and every question left-aligned in a 720px measure. Nothing on this tab is centred any more — which is also how it stops looking like the other twenty-one tabs while using only their tokens.

### P1 · The ground: the member's own hues, and Confirm green leaves this tab

Fixes **R3-15**, and it is the SYSTEM-9 §① mechanism applied rather than a new colour.

> *Spotify: "the chrome is monochrome and never varies. The CONTENT supplies every colour on the screen."*

**Onboarding is the only tab in the product with no content of its own.** Before the member answers,
there is nothing here but questions. So:

- **Before the fields question, the tab is paper and ink.** No tinted room, no hue. That is honest — the member has declared nothing — and it is instantly distinctive against twenty-one tinted tabs.
- **From the moment a field is declared, the ground is `DOMAIN_HUE[picked[0]].room`,** and the plate carries a tick of every declared hue. Declare Protocol Engineering and the surface turns azure; add Design and a peach tick joins it. *The one free variable per tab is spent by the member instead of by the designer — which is exactly SYSTEM-9's licence, used somewhere nobody has used it.*
- **The rail tile and the mark stay ink on paper**, permanently. Onboarding is the one entry in the rail that is not a place.

No new hex. Every value already exists in `palette.ts`. `SURFACE_HUE.onboarding` is deleted rather than
recoloured, because any fixed hue on this tab is a claim about a member who has not made one yet.

⚑ **This is a change to a shared file, so it is queued below, not assumed.**

### P2 · The eight questions, and every one of them pays off in the plate

SYSTEM-9 §⑥ already decided the data. Today six are asked and only two pay off (fields, and the handle's
derived mark). Proposed, with the figure each one moves — the figure is the payoff, and the plate is
where it lands:

| # | asked | what moves, live, in the plate |
|---|---|---|
| 1 | the handle | the mark, derived **+ the collision verdict** — Invention ① |
| 2 | person or company | the plate's silhouette switches; the line *"an entity check at your first settlement, not now"* appears or goes |
| 3 | **the fields you work in** | **`n` open jobs**, and the hue ticks; the ground takes the first hue |
| 4 | **the fields you buy in** *(§⑥'s missing half)* | **`n` jobs you could issue** |
| 5 | capital band *(as a `CapitalBand` id)* | **the rooms this opens — and the rooms it does not, each with its failed clause printed** |
| 6 | **when you need to be paid** *(§⑥, new)* | **`n` open jobs designated to you**, falling as the window tightens |
| 7 | consent | the three sentences that will be true about you, written out in full |
| 8 | the first screen | the actual Market rows, rendered as `brick.tsx` cards |

§⑥'s remaining questions — jurisdiction, credentials, smallest/largest job — **cannot pay off here**, so
§⑥'s own rule moves them to where their consequence lives (the Clerk's form set, the gate on a
credentialled category, the Workshop's acceptance declaration) and onboarding says so in one line. That
is §⑥ obeyed, not dodged.

### P3 · The four correctness fixes, at their source

**R3-1 + R3-10 — store ids, render labels, and read `open`.**
```tsx
import { CAPITAL_BAND_LABEL, type CapitalBand } from "@/lib/types";

const [capital, setCapital] = React.useState<CapitalBand | null>(null);

{(Object.keys(CAPITAL_BAND_LABEL) as CapitalBand[]).map((band) => (
  <button type="button" key={band} onClick={() => setCapital(band)} …>
    <span>{CAPITAL_BAND_LABEL[band]}</span>
    {capital === band && <Seal size={18} />}
  </button>
))}
```
Six strings stop being retyped, four other surfaces stay in step, `Onboard.tsx:93` starts returning
`true`, the lime panel renders for the first time, and the step-6 figure stops being structurally zero.
A `walk` check is worth having: **any literal matching `/£\d+k? – £/` outside `types.ts` is drift**
(round two's S6 — still unimplemented, and R3-1 is what it costs).

For `open`: render all twelve so the taxonomy stays honest, but a closed field is a `Chip` with **no
`onClick`** — `prim.tsx` already falls back to a `<span>` — carrying its own state, `Opens later`, and
its `gloss`, which the member has never been shown.

**R3-1 (second half) — one bar evaluator returning the failed clauses.** Round two proposed `clearsBar`
in `src/lib/society.ts` (its S5) and it was not built; R3-1 is the second fault caused by not building
it. It should return `{ clears, failed[] }` so the capital question can print **both** lists:

> **£1m – £10m opens** → First Cheque
> **and does not open** → The Assurance Room · *6 confirmed deliveries, you have none*
>  The Bench · *standing 70, you have no record yet*

*The refusal naming its own clause is the payoff.* SYSTEM-9 §⑤.4, and it turns the most abstract question
on the tab into the most concrete one.

**R3-2 — the bar's "left" segment is not the track colour.** Either `hue: "transparent"` for the
remainder, or the track drops to `--color-line`. And at zero the bar should say what it is: `0 of 8
answered`, not an invisible strip.

**R3-3 — `Dial` takes a `track` prop**, defaulted to `--color-sunk`, so an empty dial in a sunk well can
paint `--color-ink-4`. And the caption gains its second half — SYSTEM-9 §⑤.5, *an empty state says what
fills it and who fills it*: **"Both of you tick a delivery and this ring gets its first arc."**

### P4 · The persistence contract, written down

Fixes **R3-5, R3-6, R3-7, R3-8**. Four faults, one contract:

```tsx
/* ⛔ ONE DRAFT, ONE WRITER, AND THE PAGE NEVER CLAIMS MORE THAN THE BROWSER GAVE IT. */
const KEY = "pantara.onboarding.v2";           // v2: v1 records carry a display-string capital (R3-1)

const [store, setStore] = React.useState<"unknown" | "kept" | "refused">("unknown");

/* R3-6 · the promise is rendered from THIS, never unconditionally.
   store === "kept"    → "Leave now and this browser brings you back to this step."
   store === "refused" → "This browser will not keep anything, so finish in one go."
   store === "unknown" → nothing. Silence is the honest resting state.            */

/* R3-8 · the stored step is a REQUEST, not a fact. It is clamped by the same gate
   the chips use, so no state can exist that the controls could not have produced. */
const restoredStep = Math.min(draft.step, firstUnansweredOf(draft));

/* R3-5 · the other tab is a real event and it gets an answer.
   Do not silently merge and do not silently lose: say so, and let them choose.   */
React.useEffect(() => {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY || !e.newValue) return;
    setConflict(JSON.parse(e.newValue));     // → "Another tab moved on to Fields. [Take that] [Keep this]"
  };
  addEventListener("storage", onStorage);
  return () => removeEventListener("storage", onStorage);
}, []);
```

**R3-7 — the served HTML stops lying without a spinner.** The resting state is the head plus question 1,
which is correct and complete. When a draft is found, the plate does not *appear at* step 6 — it
**deals up to it**: the answered cards stack in, one per 40ms, using P5's stack, and the member watches
their own record being restored rather than watching the page change its mind. The restoration becomes
the most reassuring 400ms in the product instead of its least honest 150ms.

### P5 · Motion, every piece sourced, every piece directional

⛔ **I have no `ReadMcpResourceTool` in this session** (`ToolSearch "read mcp resource uri"` returns
nothing; there is no `resources/read`), so the `motion://` URIs below could not be resolved to their file
bodies. Every one was **found** through `mcp__motion-plus__search-motion-source` and
`mcp__motion__search-motion-docs`, and is named exactly so the co-ordinating pass can read it. I have not
paraphrased any source I could not read; the API signatures quoted are from the packages installed in
this tree.

**① The step transition — `motion://examples/react/clerk-card-stack` (MotionScore S).** The codex
describes it as *"the verification step of a custom Clerk flow. Submitting the email stacks a
one-time-code card up over the sign-in card, with `AnimatePresence` `popLayout` dimming the card
behind it."* That is a **sign-up flow**, not a photo deck, and it is the right answer to R3's dead
transition: each answered question **stacks behind** the new one, so the member can see the pile of what
they have said; `Back` un-stacks it. Direction carries which way you moved (SYSTEM-9 §④ rule 2), and it
finally uses the `AnimatePresence` that has sat imported and unused at `Onboard.tsx:4` since round two.
*Round two rejected `motion://ui/react/card-stack` with "a wizard is not a deck" — correct about that
one, and this is a different object: Clerk's is a wizard, and it is graded S.*
Resolve by name: `ui` 0.26s (`motion.theme.ts:58`). Replaces the `--rise: 0px` fade at `:132`.

**② The handle counter — `motion://examples/react/characters-remaining` (MotionScore S).**
*"Creating a character counter with spring animations."* Exactly R3-13's missing cap: 24 characters, the
remainder in mono, springing as it falls. One source, one fault, closed.

**③ The consequence figure — `AnimateNumber`, `motion://docs/react/react-animate-number`, demonstrated
at `motion://examples/react/number-counter` (A).** Already shipped in this tree at `draw.tsx:88-100`,
and its resting text is the true figure in the served HTML.
⛔ **And the piece round two did not have: `motion://examples/react/number-trend` (A)** — *"using
AnimateNumber's `trend` prop to control spin direction."* Bind `trend` to the sign of the change, so an
answer that **narrows** the designated set spins the digits **down** and one that widens it spins them
**up**. The direction is the information. This is what makes Invention ② readable at a glance.

**④ The seal landing on an answered question — `motion://examples/react/copy-button` (A)**, which the
codex describes as *"icon swap, blur transitions, and `pathLength` checkmark draw"*. The check **draws**
rather than pops. `lively` 0.24s (`motion.theme.ts:60`) — the one token allowed to overshoot, and a
question answered is one of its legitimate uses.

**⑤ The first arc on the empty dial — `motion://docs/react/react-svg-animation`, `pathLength`.** When
R3-3's track becomes visible, the caption's promise gets a demonstration: hover the dial and a ghost arc
draws to where the first confirmed delivery would put it, then retreats. It shows what fills the empty
state, which is the rule.

**⑥ The ground taking the member's hue (P1).** A `backgroundColor` animation on the room, `gentle` 0.58s
(`motion.theme.ts:59`) — a room-level arrival, which is what the token is for. One property, one
element, compositor-safe, bounded at one animation regardless of how many fields are picked (§④ rule 3).

**⑦ Nothing renders a start value.** The plate's rows are the real rows in the served HTML, the figures
rest at their true values, the stack's top card is at its resting transform, and the bar's resting width
is its true width. Measured `prefers-reduced-motion` already collapses `.arrive` to `1e-05s`; every
Motion piece above takes `{ duration: 0 }` under `useReducedMotion`, as `draw.tsx:88-100` already does.

⚑ **REQUIRED MOTION+ DISCLOSURE.** Several matches are Motion+ content whose source was not returned
inline: *Clerk: Card Stack* (S), *Characters remaining* (S), *Number counter* (A), *Number formatting*
(A), *Number trend* (A), *Radix: Slider with AnimateNumber* (A), *Copy Button* (A), *Tilt card* (A),
*Card stack* (A), and the Motion UI items *Coverflow*, *Testimonials card stack*, *Stats: Scroll-in
counters*, *Stats: Live engagement panel*, *Page transitions: Mask wipe*, *Navigation: Mega menu*. Their
demo pages are public (`https://examples.motion.dev/react/…`, `https://motion.dev/ui/…`); full source is
a Motion+ benefit (`https://motion.dev/plus`, a one-time payment) delivered through the Motion+ MCP
server. This repo already has `motion-plus` installed and `MOTION_TOKEN` set, so the gap is the missing
resource reader in **this session**, not the membership.

---

## REFERENCES

**refero — styles** (`refero_get_style`, retrieved in full)

| id | taken | rejected |
|---|---|---|
| **`980966ef-e661-439d-8858-4cefe1e0451a` · Mode, "Deep Forest Data Lab"** — **§T's furthest reference this round** | the left-aligned stacked rhythm and its explicit ban on centring; section gap **56** / card padding **32** / element gap **12**; elevation by solid colour block with **no shadow**; *"do not use generic gray backgrounds"* | its `#043f2e` forest canvas, `#c8f169` chartreuse, Grenette serif, 16px radius, and its two-typeface system — DESIGN.md and SYSTEM-9 §② own all of those |
| `c00d3961-a100-4c22-91fe-75f6e488e579` · Pipe, "Blackrock and Molten Orange" | the discipline of **one accent and nothing else** — *"maintain the Molten Orange as the sole brand accent"* — read as corroboration for P1: one colour on this tab at a time, and the member chooses it. Also its honest contrast note (*"avoid white on the orange, 5.6:1"*), which is the habit R3's contrast table is keeping | the black canvas, the 8px button radius, the single 400 weight |

**refero — screens** (`platform: "web"`, image OPENED in full)

| id | what it supplied |
|---|---|
| **`53e21254-313a-4460-bd4b-1fab74cacd49` · Mercury, post-onboarding** ✔ opened | **the reference of the round.** The narrow sticky right card holding a vertical dotted state rail — past in ink, present marked, **future visible and greyed** — with a **time estimate on the current state** and a fixed `Questions?` block beneath it; steps as numbered collapsed rows rather than a jumpable rail; **no hero at all**, first control 150px from the top. The whole of P0 and the shape of the plate |
| `9f8b84b1-3c56-4e79-8485-7a6e2e94f74e` · PayPal, *"Before we start, which describes you best?"* (flow 7417, step 3 of 20) | the entity question as three stacked cards each carrying **the consequence in the card** (*"so we can present the correct tax forms later"*), which is what step 2 here is reaching for; and the single centred black `Continue` with no `Back` beside it |
| `5ec1eeda-5709-463a-8a5a-62d840dbdf54` and `d8930ed2-3c3e-41c4-9898-5d08d71b509b` · Mailchimp setup | a **thin top progress bar with a back arrow and a `Skip`** — the precedent for a progress indicator that is a line, not a card containing a line, and for `Skip` as a first-class control on a question that cannot pay off yet (§⑥'s "moved to where the consequence lives") |
| `2f182a1e-5ab5-4872-bbe2-39bd674f31f2` · Monarch Money, map-accounts | the onboarding step that shows **the member's own real objects with their own progress bars** as the body of the question, rather than abstract labels — corroborates P2's "the figure is the payoff" |
| `a467ac0d-e546-44c8-a094-87ef80c2eadf` · Stage.so role selection | a single white card on a full black field with a 10px wordmark and nothing else. **Rejected** — the product is paper and ink (SYSTEM-9 §②) — but it is the cleanest proof that a joining screen needs no hero, no rail and no chrome |
| `c91ca562-11f8-4cb3-a37b-3438ef51bb6e` · Airbnb host visibility | round two's reference, re-opened as a listing only. Its segmented bottom progress and persistent `Save & exit` still stand; P0 keeps `Save and leave` and drops the bottom bar in favour of Mercury's side rail, because this tab has something to *show* in that space and Airbnb does not |

**refero — flows** (`platform: "web"`)

| id | what it supplied |
|---|---|
| flow **7417** · PayPal *Creating business account*, 20 screens | the entity/tax-classification question placed **third**, before anything is asked that depends on it — which is why P2 keeps person-or-company at 2 |
| flow **1419** · Klarna *Account creation & onboarding*, 11 screens | ends at *"Purchases dashboard — empty state"*. **The negative result and it is the point:** the reference products end onboarding in an empty room. Pantara's whole claim is that it does not, and R3-1 is currently making it end in one anyway (`0` rooms, `None` deliveries) |
| flow **4874** · Contra *Create a Service Listing*, 15 screens | a guided multi-step form that **validates each step in place** and ends by showing the published object in the member's own profile — the "the thing you made is now the thing that exists" ending P2's step 8 wants |
| flow **9690** · Mapbox *Get Started Preferences*, 2 screens | a blocking modal that enables `Submit` only when every field is valid. **Rejected as a model** — a modal cannot show a consequence — but it is the cleanest statement of the gate this tab needs at the state level (R3-8) |

**Motion+ / Motion** — `motion://` URIs named exactly; **source bodies not readable in this session**

| uri | grade | what it supplies |
|---|---|---|
| `motion://examples/react/clerk-card-stack` | **S** | the answered questions stacking behind the live one, `AnimatePresence popLayout`. The step transition (R3 §P5①) |
| `motion://examples/react/characters-remaining` | **S** | the springing character counter. The handle cap (R3-13) |
| `motion://examples/react/number-trend` | A | `trend` — spin direction as information. Invention ② |
| `motion://examples/react/number-counter` · `motion://docs/react/react-animate-number` | A | `AnimateNumber`, already installed and used at `draw.tsx:88-100` |
| `motion://examples/react/copy-button` | A | `pathLength` checkmark draw. The seal on an answered question |
| `motion://docs/react/react-svg-animation` | — | `pathLength`. The empty dial's ghost arc (R3-3) |
| `motion://docs/react/text-animation` | — | split text; the plate's rows printing |
| `motion://examples/react/card-stack` · `motion://ui/react/testimonials-stack` · `motion://ui/react/coverflow` · `motion://ui/react/tilt-card` | A | **rejected.** A fanned, draggable, tilting deck is a gallery. The member's record is not a toy, and a tilt would put motion on the one object that must read as a document |
| `motion://docs/react/react-use-curtains` · `motion://ui/react/mask-wipe` | B | **rejected.** A curtain hides the page during a transition; standing rule 1 says the surface is complete at rest, and a wipe between two questions hides the answer just given |

---

## SIGNATURE

# THE PLATE.

**One object, 300px wide, pinned beside the question, and it has two faces.**

The front is **you, as the product will hold you**, built out of the components every other surface
already uses — so it is not a preview, it is the object:

```
┌────────────────────────────────┐
│  ⌐▨                            │   the derived mark (Avatar, 44px)
│  @kirill                       │   mono, the handle as it will be keyed
│  A person · no entity check yet│
│  ▌PR  ▌CP                      │   a 3×11 tick per declared field, in its own hue
│  £1m – £10m                     │   the band, as an id, rendered by CAPITAL_BAND_LABEL
│  ────────────────────────────  │
│  Seen by: one room             │
│  Reachable by: nobody          │
│  ────────────────────────────  │
│  1 room opens   3 stay shut    │
│  22 jobs in your fields        │   AnimateNumber, trend-bound
│  Paid within 30 days           │
└────────────────────────────────┘
```

It is **empty at step 1 and fills downward** — not a progress bar, the actual thing being made. Nothing
on it is invented: the mark comes from `Avatar`, the ticks from `DOMAIN_HUE`, the band from
`CAPITAL_BAND_LABEL`, the figures from the same predicates `/market` uses. A member can see, before they
have agreed to anything, exactly what the product will know about them — which is the opposite of every
sign-up they have ever done.

**The back is the receipt** — round two's STUB, kept, because it was the right idea in the wrong
container. One line per answer, in the hue of the thing it moved, each carrying what the answer **gained
and what it cost**:

```
  ⌐ PR · CP          +22 open jobs          —2 rooms you no longer clear
  ⌐ £1m – £10m       +1 room                —nothing
  ⌐ Paid within 30d  14 designated to you   —4 jobs that pay in 60
```

**One control flips it** — `motion://examples/react/clerk-card-stack`'s stacking, applied to two faces of
one card instead of two cards. A receipt and an identity are the same object seen from opposite sides,
and nothing else in this product is a two-faced card.

At 390 the plate collapses to a **single sticky 64px row** under the head: mark, handle, hue ticks, and
the one figure that last moved. It never leaves the screen, and it is the only thing on this tab that
does not scroll.

**And it does not submit. It lands.** The final action is not `Go to your Market`; it is
`Take your first job` (or `Post your first ask`, routed to `/make`), and as the route changes the plate
**flies to the topbar** and becomes the avatar that sits there on every other screen — the same object,
the same mark, in its permanent home. The member does not get told their account was created. They watch
it take its seat.

*Why it draws a claim:* nothing else on the platform is an object you assemble and then watch become part
of the chrome. From across a room, this tab is the one where a card is being built on the right while a
question is being asked on the left.

---

## TWO DECISIONS OF MY OWN

### ① VISUAL / MOTION — the handle collides in public, and the collision is a face

*Round two proposed this and it was not built; I am keeping it, and adding the part that makes it a
motion decision rather than a validation message.*

Today `pantara` — the House's own handle — is accepted in silence (R3-13) and renders the House's mark as
yours. Proposed: **the mark is the check.** As the string is typed, the derived grid builds; the instant
it matches a row in `MEMBER_BY_HANDLE`, the grid **resolves into that member's actual mark** and their
name prints beneath it in the ink they earned (`earnedFace(standingOf(handle).delivered)`,
`prim.tsx:89`), with:

> **Taken.** Cadence Partners has held @cadence since 2024. A handle is never transferred.

You do not read that it is taken. You see **whose it is**, in their colour. Harder to argue with, and it
costs nothing the product does not already compute.

- **Bound to:** `MEMBER_BY_HANDLE[handle]` and `standingOf(handle)` — both already imported by `prim.tsx`. No new data, no request.
- **Motion:** the resolve is `ui` 0.26s (`motion.theme.ts:58`); the **free** verdict, and only the free one, lands on `lively` 0.24s — a claimed handle is one of the two genuinely good events this product has. Source: the glyph-swap-and-draw of `motion://examples/react/copy-button` (A).
- **Reversed how:** delete one character and the foreign mark dissolves back to your own derived grid on the same curve, the name unprints, the refusal goes. The check is continuous and has no submit — which is also how `Enter` stops being a dead key (R3-13): there is nothing to submit because the verdict is already on screen.

### ② FUNCTIONAL — `Continue · 22 ↓ 4`, and the four are real jobs you can get back

The `Continue` button carries the live count of open jobs that would be designated to this member right
now, recomputed from every answer so far, with **the delta of the last answer beside it** — spinning down
via `trend` when an answer narrowed the set and up when it widened it
(`motion://examples/react/number-trend`, A).

The invention is the second half, which no reference had and nothing in this product does: **the delta is
a control.** Press it and a strip opens showing **the bricks that dropped out**, as real `brick.tsx`
cards, each labelled with the clause that excluded it:

> `PROTO.BRIDGE · £18k` — **excluded: pays in 60 days, you asked for 30**

Every product shows what an answer gains. None shows what it costs. Showing the cost as the actual
objects — not a number — lets the member decide the trade was wrong and widen the answer on the spot.

- **Bound to:** the diff between the designated set before and after the last mutation of `{picked, buys, capital, payWithin}`, computed from `BRICKS` with the same predicate `/market` uses, so the figure and the Market can never disagree.
- **Reversed how:** the strip carries one control — `Widen to 45 days` — which re-applies the previous answer; the counter springs back up and the four bricks fly back in. **The cost of an answer is always one click from being undone, which is the only thing that makes showing it kind rather than cruel.**
- **Follows the chain:** the same predicate then seeds the Workshop's acceptance-declaration floor and ceiling (§⑥) instead of the guess taken from an empty record, and `payWithin` becomes the Market's opening filter instead of a question asked and forgotten.

---

## PROPOSED — shared

**S1 · `palette.ts:69` — `SURFACE_HUE.onboarding` is `STATE_HUE.verified`, byte for byte.** R3-15. The
same fault was found and fixed on `/money` fourteen lines below it in the same file. **Decide once:**
either onboarding loses its fixed hue entirely (P1 — the member's declared hues become the ground, the
rail tile stays ink) or it takes a hue that is not a state and not a domain. ⛔ **And the general rule
worth adding to `SYSTEM-9` §② and to `walk`: no `SURFACE_HUE` value may equal any `STATE_HUE` value.**
That is three lines of script and it would have caught both.

**S2 · `Room.tsx:57-59` — `--room-ink-2` is `color-mix(<deep> 74%, <room>)` and lands at 3.35:1 on this
tab's hue.** It is the colour of every Doorway's `fact` line, every figure label and every eyebrow, on
every tab. Measured mixes: **74% → 3.35 · 85% → 4.08 · 92% → 4.68.** Above `walk` rule 17's 3.0 floor, so
nothing fails; below AA, so nobody with ordinary eyes reads it comfortably. **Proposed:** replace the
fixed 74% with a per-hue constant chosen to clear 4.5:1, or move small secondary text on a room to `deep`
outright. One decision, twenty-two tabs.

**S3 · `Doorway.tsx` still has no `shape="step"`.** Round two asked for it (S1); the band was shortened
instead. Measured: the first question is above the fold at 1440 now, and **still 20px below it at 390 on
all six steps**. A flow needs a head, not a door — 64px, eyebrow, `n of m`, and the leave control.
`/make?t=accept` and every future wizard inherit the same fault.

**S4 · `draw.tsx:125` — `Dial`'s empty track is `var(--color-sunk)` and cannot be placed on a sunk
ground.** It is placed on one here and renders at **1.00:1**. Proposed: a `track` prop. Round two's S3,
unbuilt, now with the measurement.

**S5 · `src/lib/society.ts` — the one bar evaluator returning `{ clears, failed[] }`.** Round two's S5,
unbuilt. **R3-1 is the second fault it would have prevented** — onboarding, `/societies`, `/society/[id]`
and `/life/[handle]` each read a bar their own way, and the one that evaluates it in the member's own
answers evaluates it against the wrong type.

**S6 · a `walk` rule for retyped label constants.** `CAPITAL_BAND_LABEL` exists at `types.ts:6` and is
imported by four surfaces; onboarding retypes all six strings and that is exactly R3-1. Any literal
matching `/£\d+k? – £/` outside `types.ts` should fail. Round two's S6, unbuilt, and it has now cost a
whole mechanism.

**S7 · `--r-tick: 2px`.** `Chip` (`prim.tsx:137`), `StateMark` (`prim.tsx:57`) and `StackBar`'s legend
(`draw.tsx:190`) all hard-code `borderRadius: 2` on 3px-wide marks. Measured 1–12 occurrences per step
here. `walk` rule 16 ignores anything under 24px, so the grammar simply does not describe what the
product draws. Round two's S4.

**S8 · `src/lib/progression.ts` — onboarding is in the rail forever.** A member passes through it once.
Nothing in the file expresses "consumed". A `once: true` flag is the smallest honest thing. Round two's
S7 — and it is a lens-6 question the co-ordinating pass owns, not a tab.

**S9 · a Motion UI section this tab wants installed** (a tab agent may not run `npx shadcn add`):
**none this round.** The two mechanisms that matter — `motion://examples/react/clerk-card-stack` and
`motion://examples/react/characters-remaining` — are *examples*, not sections, so they are source to read
and adapt rather than a package to install. `AnimateNumber` (`motion-plus/react`) is already in the tree
and already used at `draw.tsx:88-100`.

**S10 · one drafting contract for the whole product, not just this tab.** `Frame.tsx` already keeps an
equipped frame in `localStorage`; this tab now keeps a six-answer draft; the Workshop and the Wire
composer will both want one. R3-5, R3-6, R3-7 and R3-8 are four faults of one missing shape: **a version
key, a `kept | refused | unknown` state that copy is rendered from, a `storage` listener that surfaces a
conflict instead of swallowing it, and a rule that restored state is re-validated by the same gate the
controls use.** Write it once, in `src/lib/`, before the next surface copies this one.
