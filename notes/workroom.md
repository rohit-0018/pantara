# workroom — round 2

**Route:** `/workroom` · **Owns:** `src/app/workroom/page.tsx` (348) · `src/components/CallRoom.tsx` (161) · `src/components/ClerkDoor.tsx` (193)
**Ground:** `SURFACE_HUE.workroom` = `DOMAIN_HUE.RS` — Magenta `#cc2ba8` / room `#fae1f4` / deep `#7d1a67`.
**Read at 1440×900 and 390×844 against the running dev server on :3300, with every control clicked.**

⛔ **ONE SOURCE OUTAGE, STATED PER `BRIEF-9.md` §④1b.** The `motion-plus` MCP returns its example
URIs (`motion://examples/react/…`) as **resource_link** items, and this session has **no
`ReadMcpResourceTool`** — I searched for it with `ToolSearch "select:ReadMcpResourceTool"` and got *"No
matching deferred tools found"*. So every Motion+ URI below is **named and attributed but its source
body is not pasted**, because pasting it would mean reconstructing it from a description, which §④1b
forbids. The co-ordinating pass has that tool; read the URIs there. Refero was fully reachable —
`refero_search_styles`, `refero_search_screens`, `refero_search_flows`, `refero_get_style` and
`refero_get_screen_image` all returned, and every screen cited below was **opened as a full image**.

---

## MEASURED

### The contrast table — required, whole tab, both widths

Measured in the real browser: every leaf text node's computed colour composited against its real
effective background (walking ancestors and flattening alpha), WCAG 2.1 relative luminance.
**75 elements under 4.5:1 at 1440. 74 at 390** (the one difference is the Shell's `⌘K`, which is
desktop-only). **Exactly one element is under 3:1**, and it is the one round one flagged.

| ratio | foreground | on ground | n @1440 | n @390 | where | verdict |
|---|---|---|---|---|---|---|
| **2.30** | `--color-verified` `#12b76a` | `--color-verified-room` `#ddf6ea` | **1** | **1** | `ClerkDoor.tsx:176-179` — *"Meera agreed too"*, 12px/650 | ⛔ **the §② violation. `solid` written on `room`.** |
| 3.19 | `--color-ink-3` `#8b8291` | `--color-sunk` `#f2eeea` | 14 | 13 | pending cards, the price well, `⌘K` | fails AA |
| 3.31 | `#ffffff` | `--color-brand` `#ff4d2e` | 2 | 2 | `Btn tone="brand"` — *Join*, *Confirm and ask them* | fails AA |
| 3.51 | `--color-ink-3` | `--color-paper` `#fbf9f7` | 3 | 3 | the three diary band labels | fails AA |
| 3.66 | `--color-oink-3` `#7d7095` | `--color-brand-deep2` `#241640` | 1 | 1 | *"camera off — audio still going"* | fails AA |
| 3.68 | `--color-ink-3` | `--color-surface` `#ffffff` | **49** | **49** | every `Label`, every diary sub-line, every date, every *"Attached to…"* | fails AA |
| 3.72 | `--color-oink-3` | the off-control's `rgba(255,255,255,.05)` over `#160c27` | 1 | 1 | *"Share the job"* when off | fails AA **and reads as disabled** |
| 4.14 | `--color-oink-3` | `--color-brand-deep` `#160c27` | 4 | 4 | the four `CallRoom` footnotes | fails AA |

**The fix for the 2.30 row, computed:** `--color-verified-deep` `#0a6e40` on `#ddf6ea` = **5.56:1**.
The same class of fault is latent one line above it: `--color-delivered` `#f0a020` on
`--color-delivered-room` `#fdf0db` = **1.91:1** — that is the `Waiting on Meera` branch of the same
badge, and it is *worse* than the one that was measured. `--color-delivered-deep` `#8f5f13` on the same
ground = **4.89:1**.

⚑ **The other seven rows are a SHARED token problem, not a Workroom one** — `--color-ink-3` is under
4.5:1 on every ground in the product (3.19 / 3.51 / 3.68) and `--color-oink-3` on both dark rooms
(3.66 / 4.14). Queued below under `## PROPOSED — shared`, not fixed here.

### Geometry, both widths

| | 1440 | 390 |
|---|---|---|
| document | 1440 × 3710 | 390 × 5681 |
| page-level horizontal scroll | none | none |
| `#live` (the dark room) top / height | 878 / **668** | 795 |
| `#upcoming` (the diary) top | 1576 | 1328 |
| `#pending` (*waiting on an answer*) top | 1576 (right rail) | **2975** |
| `#past` top | 3085 | 4329 |
| box-shadows | **0** ✅ | 0 ✅ |
| console errors / page errors | **0** ✅ | 0 ✅ |

⛔ **At 390 the three things waiting on YOUR answer sit at y=2975 of 5681 — past the twelve-row diary
and past a 668px video room.** At 1440 they are in the right rail beside the diary. The mobile stack
order is `Doorway → CallRoom → diary → pending → analyst → relations`, which puts the only items that
are *blocked on you* below everything that is merely *informational*.

### The radius audit — §② asks every tab to report what is not one of the five

| value | count | token? | where |
|---|---|---|---|
| `9999px` | 34 | ✅ `--r-pill` | but **10 of them are not interactive** — see BROKEN B14 |
| `20px` | 14 | ✅ `--r-card` | |
| `14px` | 26 | ✅ `--r-sm` | |
| `10px` | 22 | ✅ value, ❌ **hard-coded** | `ClerkDoor.tsx:65` `borderRadius: 10`, `:108` `borderRadius: 10` — the number, not `var(--r-xs)` |
| `40px` | 2 | ✅ `--r-room` | the Doorway's Room and the CallRoom |
| **`5px`** | 1 | ⛔ off-grammar | Shell `⌘K` key cap |
| **`3px`** | 2 | ⛔ off-grammar | |
| **`2px`** | 10 | ⛔ off-grammar | `page.tsx:247` the relation ticks; `prim.tsx:137` the Chip's hue tick |
| **`1.5px`** | 6 | ⛔ off-grammar | |

No `8px` and no `99px` on this route — the two faults §② names from `/wire` and `/market` are **not**
present here.

### Motion inventory — what actually moves on this tab

Six mechanisms, and **not one of them resolves a transition by name**:

| where | what | timing written | source named? |
|---|---|---|---|
| `CallRoom.tsx:43-44` | live dot opacity keyframes | `duration: 1.6` raw | yes (header comment) |
| `CallRoom.tsx:77-78` | participant tile gradient breathe | `duration: 3.4` raw, `repeat: Infinity` **even when not live** | yes |
| `CallRoom.tsx:104-105` | share panel height collapse | `0.32`, `[0.16,1,0.3,1]` raw | yes |
| `CallRoom.tsx:129` | a written row sliding in | no transition at all | yes |
| `ClerkDoor.tsx:85` | the toggle knob | `spring 520/34` raw | no |
| `ClerkDoor.tsx:96,126` | two disclosure collapses | `0.32` / `0.26`, `[0.26,.02,.23,.94]` raw | yes |
| `ClerkDoor.tsx:60,68,83,111,139` | five CSS transitions | `260ms`, `220ms`, `180ms` raw | no |

**`useMotionUITransition(name)` exists** at `src/components/motion-ui/ui-theme/index.ts:197` and returns
a spread-ready transition. **Two files in the entire product import it**, and both are the vendored
Motion UI section itself. Neither of this tab's components does.

**`SpringNum` is imported at `page.tsx:10` and used only inside `Fig` at `page.tsx:341`, which is never
called.** There is not one animated figure on the Workroom. **`Deplete` is imported at `page.tsx:10`
and never used at all** — on a surface whose diary is eleven deadlines.

### Hover and pointer — measured, not assumed

| element | background before → after hover | transform | changed |
|---|---|---|---|
| a diary row (`page.tsx:137`) | `rgba(0,0,0,0)` → `rgba(0,0,0,0)` | `none` → `none` | **no** |
| a note card in `#past` | unchanged | `none` | **no** |

**Twelve diary rows and four outcome cards have zero pointer response of any kind.**

### Interaction trace — every control on the tab, clicked

| control | expected | measured |
|---|---|---|
| Doorway → *Open the job* | `/brick/IN-0164` | ✅ works |
| Doorway → *Join* (`page.tsx:89`) | join the call | **never renders** — and would **throw** if it did, see B2 |
| `#live` → *Join* | room goes live | ✅ label → *Leave*, dot pulses, text → *"Live"* |
| `#live` → *Mic on* | mute me | ✅ label → *Mic off*, a `muted` pill appears on my tile |
| `#live` → *Camera on* | camera off | ✅ label → *Camera off*, tiles reading *camera off* go 1 → 2 |
| `#live` → *Share the job* | the job opens, live for both | ⛔ **label flips to *Sharing the job* and NOTHING appears.** `input[type=range]` count stays **0** |
| ClerkDoor toggle | open the door | ✅ (renders **already open** at rest — `aria-checked="true"`) |
| ClerkDoor → *Something else* | a task field | ✅ textarea 676×62, badge → *"Waiting on your instruction"* |
| typing in the task field | badge resolves | ✅ → *"Meera sees this instruction before the call opens, word for word."* |
| ClerkDoor → back to *A summary* | field goes | ✅ textarea count → 0 |
| `#pending` → *Accept* / *Propose another time* / *Decline* | answer the request | ⛔ **zero buttons exist in `#pending`.** Measured: `#pending button` → `[]` |
| *Ask for a call in a sentence* | type a sentence | ⛔ **there is no input.** The sentence and the parsed card are hard-coded strings |
| any diary row | open the job / the call | ⛔ **none of the twelve is a link or a button.** `#upcoming` holds **1 anchor** (*What it writes* → `/clerk`) and **5 buttons** (all inside one ClerkDoor) |
| *Google* / *Microsoft* / *Apple* | connect a calendar | ⛔ `Chip` with no `href`/`onClick` renders a `<span>` (`prim.tsx:150`). Three pills, nothing behind them |

**Rendered content counts at rest:** 12 diary items — **11 deadlines, 1 call.** 4 outcome cards — **4
`note`, 0 `summary`, 0 `transcript`.** The consent StackBar renders **one segment**: *not recorded 10*,
`both consented` = 0.

---

## BROKEN

### B1 · The two clocks show the same city twice — on the hero, at both widths

`src/app/workroom/page.tsx:88`

```tsx
<TwoClocks at={next.at} a={myTz} b={next.kind === "call" ? (TZ[...] ?? TZ.US) : myTz} />
```

When `next.kind === "deadline"` the second zone is **`myTz`**. The hero renders **`11:00 Paris` ·
`11:00 Paris`**, twice over, at 1440 and at 390. *Two clocks on every time* is the premise of this tab
and the first thing a member sees is the premise failing. A deadline has no counterparty, so the second
clock is not merely duplicated — it is meaningless.
**Repro:** open `/workroom`. It is above the fold at both widths. Screenshot: `wr-1440-top.png`,
`wr-390-top.png`.

### B2 · The hero's `Join` is a dead control that would crash the page in development

`src/app/workroom/page.tsx:89`

```tsx
{next.kind === "call" ? <Btn tone="brand">Join</Btn> : <Btn href={`/brick/${next.brick.code}`}>Open the job</Btn>}
```

`Btn` (`prim.tsx:185-188`) **throws** when it has no `href`, no `onClick` and is not a submit:

```
Error: Btn "Join" has no href, no onClick and is not a submit — it would render as a control that does nothing.
```

Today `diary[0]` happens to be a deadline, so the branch never runs and nothing is seen. **The moment
the next thing on a member's calendar is a call rather than a deadline, `/workroom` throws in
development and ships a dead button in production.** It is not a hypothetical: it is the primary path
of the tab's own hero.
**Repro:** give any accepted call a `start` earlier than the earliest held/delivered deadline in
`CALLS`/`BRICKS` seeding (`content.ts:486-551`) and reload.

### B3 · `Share the job` does nothing whenever the call is not about a brick

`src/components/CallRoom.tsx:95` toggles `sharing`; `:102` gates the panel on `sharing && brickCode`.
`brickCode` comes from `page.tsx:39`:

```tsx
const liveBrick = liveCall?.subjectKind === "brick" ? BRICK_BY_CODE[liveCall.subject] : undefined;
```

The live call on the rendered page is `subjectKind: "venture"` (subject `pellucid`), so `brickCode` is
`undefined`. **Measured: clicking it flips the label to *Sharing the job* and the panel, the price
slider and the write-to-the-record button never appear.** Two of the three subject kinds a call can
have — `venture` and `society` — get a control that reports a state it is not in.
Walk rule 13 does not catch it because the button *has* an `onClick`.
**Repro:** open `/workroom`, scroll to *In the room*, click *Share the job*. `input[type=range]` count
stays 0. Screenshot: `wr-callroom-share-1440.png`.

### B4 · The button also says the wrong noun

`CallRoom.tsx:95` says *"Share the job"* while `:52` — eight lines above it, in the same header —
already says *"This call is attached to the **venture** it is about"*. The label is hard-coded to one
of three subject kinds.

### B5 · `Waiting on an answer` is a section that promises action and offers none

`src/app/workroom/page.tsx:198-206`. The three `ActBtn`s only render on the `!iAsked` branch. Measured
on the rendered page: **`#pending button` → `[]`**. All three cards fall to `:205`:

> *"Proposing a new time leaves the request open."*

— a sentence about a control that is not there. And the requester's side has **nothing at all**: you
cannot withdraw, cannot nudge, cannot change the time, cannot cancel. Three cards, one chip each, no
way out. Screenshot: `wr-1440-scrolled.png` (right rail).

### B6 · `Ask for a call in a sentence` is a picture of a feature

`src/app/workroom/page.tsx:215-236`. The "input" at `:218` is a `<div>` containing the literal string
`"@pantara set up 30 minutes with Ravi on Thursday morning about PR-0143"`. The four parsed rows at
`:223-226` are hard-coded `<Row k v>` pairs — *Ravi Subramanian*, *Thu 17 Sep, 09:00*, *30 minutes*,
*PR-0143*. There is no field, no parser, and Ravi is not in the member's pending list.
**`Confirm and ask them` is live and would send a request nobody composed.** This is the same class of
fault the commit *"Rule 13 · a control that does nothing cannot be shipped"* was written to end, and it
survived because the dead part is the *input*, which rule 13 does not look at.

### B7 · Twelve rows of content, zero navigation

`src/app/workroom/page.tsx:137-158`. A deadline row prints `Deadline · SC-0122` and does not link to
`/brick/SC-0122`. A call row prints `Call with Meera Pillai` and opens nothing. Measured: **1 anchor and
5 buttons in the whole `#upcoming` section**, and all six belong to one `ClerkDoor`. There is no call
detail surface anywhere in the product.

### B8 · The dark video room is always on screen, whether or not there is a call

`src/app/workroom/page.tsx:38` `const liveCall = upcoming[0] ?? mine[0];` and `:111` renders `CallRoom`
whenever that is truthy. On the rendered page the room shown is **eight days away** and it occupies
**668px of a 900px viewport** with two video tiles, a mic button, a camera button and a share button.
The state line says *"Not joined"*, which is not the same claim as *"there is no call now"*. The most
prominent object on the tab is a room that cannot be entered.

### B9 · The Clerk door is detached from the call it belongs to

`src/app/workroom/page.tsx:161-171` renders `ClerkDoor` as a **sibling** of the diary row, in the same
flat `gap: 10` stack. Measured row heights down `#upcoming`: `70, 70, 70, 70, 70, 70, 70, 70, **370**,
70, 70, 70`. A 370px block with a toggle sits between identical 70px rows with no indentation, no
connector and no shared container. Nothing on screen says it belongs to *Call with Meera Pillai*
directly above it. Screenshot: `wr-1440-scrolled.png`.

### B10 · The door is painted in another place's colour

`ClerkDoor.tsx:59,66,81,138` all use **`--color-d-le`** — LE Navy `#27408b`, which is the Legal domain's
hue and the Consensus tab's ground. **The Clerk's own hue is `SURFACE_HUE.clerk` = `DOMAIN_HUE.CM`
Steel** (`palette.ts:66`). §② says a hue means one field and is never spent on decoration; here the
Clerk wears Legal's.

### B11 · `--color-clerk-room` does not exist

`ClerkDoor.tsx:58`:

```tsx
background: both ? "var(--color-clerk-room, var(--color-surface))" : "var(--color-surface)",
```

`grep -n "clerk-room" src/app/globals.css` returns nothing. The fallback always wins, so the
*both-agreed* state has **no ground change at all** — only a 2px outline. Measured on the rendered
door: `outline: rgb(39, 64, 139) solid 2px` over an unchanged white. The one moment the tab exists to
express is expressed by a hairline.

### B12 · The five preconditions are written twice, differently, and the two lists contradict on screen

`src/app/workroom/page.tsx:19-22`:

```tsx
const RELATIONS = [
  "a room you are both in", "an invitation between you", "a message in either direction",
  "jobs you both hold in one venture", "a standing offer to hand something on",
];
```

`src/lib/content.ts:491-494`:

```ts
const RELATIONS = [
  "a shared society", "an invitation", "a message in either direction",
  "bricks held by both in one venture", "a standing transfer offer",
];
```

The panel at `:240-253` says **"There are exactly five"** and lists the first set. The card at `:196`
prints *"Allowed because of **a shared society**."* from the second. **The reason given for a specific
call is not one of the five reasons the tab says exist.** And the second list is the product's old
vocabulary — *bricks*, *transfer offer* — which Lens 2 has asked to be removed for six rounds.

### B13 · Two incompatible consent models, both on screen, never reconciled

`types.ts:467` `consentToRecord: Record<string, boolean>` and `types.ts:474-481` `clerk.agreed:
Record<string, boolean>` are seeded from **two independent random draws** (`content.ts:512` and `:514`).
The StackBar labelled *"Recording, and who agreed to it"* (`page.tsx:283-286`) counts
`consentToRecord`. The door that says *"Meera agreed too"* reads `clerk.agreed`. A member can see the
Clerk **on** for a call and the recording bar say that call was **not recorded**. One product, one
tick, two booleans.

### B14 · Ten pills you cannot press

§② is explicit: *"`9999px` — you can act on this. Nothing that is not interactive is ever a pill."*
`Chip` with no `href` and no `onClick` renders a `<span>` at `--r-pill` (`prim.tsx:150`). This tab
renders **ten** of them: 3 calendar providers (`page.tsx:296`), 4 note kinds (`:266`), 3 request states
(`:192`). The silhouette rule that `DESIGN.md` borrowed from Spotify — *"a reader can tell what is
clickable by silhouette alone"* — is false on this surface.

### B15 · `note` is on screen as a word

`page.tsx:266` `<Chip>{n.kind}</Chip>` renders the raw enum: **`note`**, four times, lowercase. It is
the database's word, not a person's.

### B16 · The consent bar is a one-segment stacked bar

`page.tsx:283-286`. Measured: *both consented* = **0**, *not recorded* = **10**. The chart is 100% grey
with one legend entry, under a sentence claiming *"Transcribed on consent from both parties."* A
stacked bar with one part is not a chart, and the zero is not stated — §⑤4 requires a refusal to name
what is missing.

### B17 · `What came out of the calls` refuses silently

`page.tsx:262`. Four cards render, all `note`. Zero summaries, zero transcripts, because
`content.ts:536` only writes them when both parties consented and none of mine did. **Nothing on the
surface says so.** A member sees four notes where the tab promised consent-gated transcripts and has no
way to learn that the reason is a missing yes. Two of the four cards carry **identical body text**
(11 Sep, brick `CM-0234`, and 30 Aug, society `reorg`).

### B18 · The lead figure and its destination disagree

`page.tsx:62` — *"Coming up · **4** · on the calendar"*, linking to `#upcoming`, whose heading is *The
diary* and which contains **twelve** items. `4` is `upcoming.length` (calls only); the diary is calls
**and** deadlines. §⑤3: a figure carries its denominator.

### B19 · An overdue deadline will read `now`, filed under `Today or tomorrow`

`page.tsx:32` admits deadlines back to `NOW - 3*DAY`; `:132` bands on `days <= 1 → "Today or tomorrow"`
and `:156` prints `days <= 0 ? "now"`. A deadline two days past renders as **`now`** under **`Today or
tomorrow`**. No such row is present at the current `NOW` (`taxonomy.ts:3` = 2026-09-12T09:00Z), so this
is latent — but the filter deliberately admits the rows that trigger it.

### B20 · The other party's tile is a randomly hue-rotated gradient

`CallRoom.tsx:79`:

```tsx
background: `linear-gradient(140deg, hsl(${(p.handle.charCodeAt(0) * 7) % 360} 45% 34%), var(--color-brand-deep2))`
```

A colour derived from a character code, outside the twelve domain hues, sitting where a person's face
goes. §② — *a hue means one thing: a field* — and `CLAUDE.md` §④ — *a reference may never decide what
colour this product is*; nor may `charCodeAt`. It also breathes forever: `:77-78` sets
`repeat: Infinity` **even when `live` is false**, animating to a static `0.4`.

### B21 · Pure black, twice

`CallRoom.tsx:82` and `:83` — `background: "rgba(0,0,0,.42)"` on the name and `muted` pills.
`DESIGN.md` preserve-rule 5: *"Never use pure black anywhere in the system."*

### B22 · Fourteen unused imports and one dead function

`page.tsx:1-15` imports `Link`, `Room`, `Shelf`, `Refusal`, `Empty`, `Money`, `Seal`, `DomainMark`,
`StateMark`, `Deplete`, `VENTURES`, `SOCIETIES`, `until`, `ago` — **none is referenced in the body**.
`Fig` (`page.tsx:341-348`) is declared and never called, and it is the **only** consumer of
`SpringNum`. The tab imports the product's deadline bar and its figure-spring and renders neither.

### B23 · Text truncation at 390 in the diary

Eleven elements at 390 have `scrollWidth > clientWidth` inside a 199px column (worst: 437 → 199). They
are `overflow: hidden` + `text-overflow: ellipsis` (`page.tsx:145`), so there is no page scroll — but
*"Call with Meera Pillai"* and every job title are cut mid-phrase on every mobile row. The page-level
document width is exactly 390, so **no horizontal scroll fault** (unlike `/consensus`).

### B24 · Touch targets under 32px

`ClerkDoor.tsx:185` *What it writes* → 75×**18**. `MemberName` links in `#pending` → 146×**28**.

### B25 · The Workroom opens exactly like three other tabs

`grep 'shape=' src/app`: `shape="state"` is used by **`/workroom`, `/work`, `/money`, `/flows`.** Four
tabs share one Doorway archetype, one composition and one rhythm. `BRIEF-4.md` §T and `SYSTEM-9.md` §③2
both bind here and both are being missed: this tab's composition is inherited, not decided.

---

## PROPOSED

Every composition below is taken from a reference opened in full, and every reference is the one
**furthest** from what this tab already looks like: the tab today is a flat stack of equal-height white
pills floating in a pale field. **Cron's day-timeline** (proportional blocks, hatched dead time, a rule
across the grid) and **INFRINGE's collided panes** (hard-abutted vertical panels, no soft gaps, type as
a graphic block) are the opposite of that in both structure and density. Palette and type stay
Pantara's — RS Magenta ground, Archivo display, Inter UI, JetBrains figures.

### P1 · The 2.30:1 fix, and the 1.91:1 one beside it — `ClerkDoor.tsx:172-180`

Take, exactly:

```tsx
<span style={{
  display: "inline-flex", alignItems: "center", gap: 8, height: 30, padding: "0 12px",
  borderRadius: "var(--r-xs)", fontSize: 12, fontWeight: 650,
  background: theyAgreed ? "var(--color-verified-room)" : "var(--color-delivered-room)",
  color:      theyAgreed ? "var(--color-verified-deep)" : "var(--color-delivered-deep)",
}}>
```

Two words changed. `#12b76a → #0a6e40` takes it **2.30 → 5.56**; `#f0a020 → #8f5f13` takes the other
branch **1.91 → 4.89**. Both tokens already exist (`globals.css:48-53`). Same substitution at `:142`,
where `--color-verified` is written on `--color-surface` (3.02:1) — use `--color-verified-deep` (7.83:1).

### P2 · THE DIARY BECOMES A DAY COLUMN WITH TWO GUTTERS — *Cron* `195238da-e0d4-4020-abea-d06b9775ace1`

**Why:** the twelve rows today are identical 70px pills that throw away the two facts the tab is about —
**how long a thing is** and **what time it is for the other person**. Cron draws a day as a proportional
grid where an event's *height is its duration*, unavailable time is a diagonal hatch, and a single hard
rule crosses the whole grid at *now*. Structurally it is the furthest thing from a list.

**Take, precisely:**
1. **Height = duration.** A 30-minute call is half the height of a 60-minute one. A deadline is not a
   block but a **full-width rule** across the column with its code in the gutter — Cron's black now-line
   used for the thing that has no duration.
2. **The hatch.** Cron fills non-bookable time with a diagonal stripe. Here it carries the second clock:
   hours outside the *other party's* 08:00–19:00 local window are hatched. A call at 18:00 Paris that is
   21:00 Dubai **sits visibly inside the hatch**. Two clocks, drawn, not written.
3. **The coloured left edge**, 3px, the job's `DOMAIN_HUE[b.domain].solid` (which `page.tsx:140` already
   computes and then buries inside a 40×40 tile).
4. **Cron's band header**, *"December 2023"* set large with *Day / Today* beside it — replaces the three
   bare `Label`s (*Today or tomorrow* / *This week* / *Later*) with a real date, per B18.

Hatch, in Pantara tokens, no new colour:

```css
.wr-asleep {
  background-image: repeating-linear-gradient(
    135deg,
    color-mix(in srgb, var(--color-ink) 7%, transparent) 0 2px,
    transparent 2px 7px);
}
```

**Motion:** the now-rule is the *only* thing that moves perpetually, and it moves off **one** driver —
`motion://docs/react/react-use-time` — so §④3 (*count is bounded*) holds no matter how many rows render.

### P3 · A row opens a call — *time2book* `c082b1d8-ab65-424b-81a0-bad7433be423`

**Why:** B7 — twelve rows, no navigation, and no call detail surface exists in the product.

**Take, precisely,** from the opened image: the right drawer that carries *Service* in a tinted card,
then *Date* and *Time* as a two-up, then **a segmented pair `Attending 0 | Cancelled 0`**, then an empty
state that names who fills it, then **one full-width destructive action at the foot** (*Cancel
booking*).

The segmented pair is the one to take hardest: **`Both ticked | Waiting`** is Pantara's whole argument
and it has no object anywhere on this tab. A call's drawer should show, as a pair of segments:
*who has agreed to the Clerk* and *who has accepted the time* — the two consent facts of B13, finally
side by side in one place instead of in two unreconciled booleans.

Also take the row metadata line: Cron/time2book both run `⏱ 40 min · 📍 place · 👤 0/8` as one 12px
line of icon+fact pairs. A Pantara diary row carries the same shape: `30 min · PR-0143 · £18,400 ·
allowed by an invitation` — four facts, one line, instead of today's one.

### P4 · The room only exists when there is a room — `page.tsx:38,111` and `CallRoom.tsx`

**Why:** B8. Gate on the call's own window, not on the array being non-empty:

```tsx
const inWindow = (c: Call) => NOW >= c.start - 10 * 60_000 && NOW <= c.end + 15 * 60_000;
const openCall = mine.find((c) => c.state === "accepted" && inWindow(c));
```

When `openCall` is undefined the 668px dark block is replaced by the tab's **door state** — the next
call, its two clocks, its five-precondition line, and its Clerk door — which is what a member actually
needs when no call is running, and which is where the Clerk door belongs anyway (B9).

**Take from Riverside** `3e0e7fc2-ded8-46d5-96df-1251d2f35364` (opened in full) for the live room only:
the control cluster is **bottom-centred**, every control is a **circle with its name set beneath it**
(*Start · Mic · Cam · Speaker · Script · Share · Leave*), and exactly one control is a filled pill in a
different colour. Today's controls are three text pills jammed to the left edge with ~1000px of empty
dark to their right (measured) — Riverside's cluster fills that width with meaning and fixes B3's
neighbour at the same time. **Take its composition and its labelling; take none of its purple.** The
one filled pill is `--color-brand` for *Join* and `--color-disputed-room`/`--color-disputed-deep` for
*Leave*.

**And take Programa's elapsed clock** (`4843acc3`, opened in full): `01:23:11` beside a record dot in
the top bar. The Workroom's room has **no clock at all** — on a tab whose subject is time, in a product
that charges **per minute** for the Clerk (`content.ts:745`). The live figure should be
`AnimateNumber` — `motion://docs/react/react-animate-number` — showing minutes elapsed **and the credits
spent so far**, so the price in the door and the price in the room are the same number.

### P5 · Share whatever the call is about — `CallRoom.tsx:95,102,113`

**Why:** B3, B4. The subject is already typed three ways; carry all three:

```tsx
const subjectWord = subjectKind === "brick" ? "the job" : subjectKind === "venture" ? "the venture" : "the room";
…
<Ctrl on={sharing} onClick={() => setSharing((s) => !s)}
      labelOn={`Sharing ${subjectWord}`} labelOff={`Share ${subjectWord}`} />
…
{sharing && (brickCode ?? subject) && ( … )}
```

and drop the price slider for non-brick subjects rather than the whole panel — a venture shares its
wall, a society shares its door. **A control may not report a state it is not in.**

### P6 · The door wears the Clerk's own colour, and belongs to its call

**Why:** B9, B10, B11. Replace every `--color-d-le` in `ClerkDoor.tsx` with the Clerk's hue, and give
the both-agreed ground the token it is already asking for:

```tsx
import { SURFACE_HUE } from "@/lib/palette";
const CLERK = SURFACE_HUE.clerk;               // DOMAIN_HUE.CM — Steel
…
background: both ? CLERK.room : "var(--color-surface)",
outline:    both ? `2px solid ${CLERK.solid}` : "none",
…
<span style={{ background: both ? CLERK.solid : "var(--color-sunk)", color: both ? "#fff" : "var(--color-ink-3)" }}>
```

`#eaeef5` as the both-agreed ground with `#3a475a` text is **7.4:1**, and the state finally changes the
*colour of the object* rather than a hairline. And bind it structurally: the row and its door go in one
`borderRadius: var(--r-card)` container so the 70/370/70 rupture (B9) becomes one card that grew.

### P7 · The sentence box becomes a sentence box — `page.tsx:215-236`

**Why:** B6. It is a `<textarea>`, and the parsed card is derived from what is typed:

```tsx
const [said, setSaid] = React.useState("");
const parsed = parseCallRequest(said);   // { who, when, minutes, about } | null
```

At rest, before a word is typed, it renders the **example** as placeholder text and the card shows
`Refusal` — which is already imported at `page.tsx:7` and never used — naming what is missing:
*"Say who, and roughly when. The job is optional; without one the call is not attached to anything and
nothing it decides can be written."* `Confirm and ask them` is `disabled` until `parsed` is non-null.
**Chain it (Lens 4):** a parsed request checks the five preconditions live and, if none holds, the card
refuses with all five named — which is exactly what `page.tsx:252` already promises in prose
(*"A refusal names all five"*) and never does.

### P8 · Draw the deadlines — `page.tsx:137`, using the import already there

**Why:** B22. `Deplete` (`draw.tsx:202`) warms as it empties — held → delivered-amber under a quarter →
disputed-red past the date — and pulses in its final tenth via `.drain-hot` (`globals.css:368`,
`1.9s` = the `ambient` token). Eleven deadline rows and not one bar:

```tsx
<Deplete elapsed={NOW - d.brick.start} total={d.brick.deadline - d.brick.start}
         overdue={d.at < NOW} height={4} />
```

At rest it is already at its true width — §④1 holds by construction.

### P9 · The refusals that are missing — `page.tsx:262` and `:283`

**Why:** B16, B17. Two empty states, both required by §⑤4/§⑤5:

- Under the consent bar, when `consented === 0`:
  *"No call of yours has been transcribed. Ten were held; on each one, one of you did not say yes at
  the door."*
- In `What came out of the calls`, a fourth card kind — **the one that is not there** — stating per call
  which side's yes is missing, with the *"Ask them again"* act beside it. A locked object a member can
  see and act on is worth more than a card that silently does not render.

**Take the tab strip from Programa** `4843acc3`: *Overview · Notes · Transcript · Attach file*. The
transcript is a **tab that exists and is locked**, not a card that fails to appear. And take its
**`Decisions 3` / `Tasks 0`** counted, individually flagged lines with `+ Add decision…` — the Workroom
renders a call's whole outcome as one 13.5px paragraph (`page.tsx:269`) when every decision in it is an
object that the product already knows how to write to a record.

### P10 · The chain nobody can start: cancel, reschedule, withdraw — flows `6311` and `12500`

**Why:** B5. `time2book` flow **6311** (opened): *schedule list → booking details → confirmation modal
asking **this occurrence or the series** → toast → the row returns marked `cancelled`*. `TidyCal` flow
**12500** adds the step that matters most here: **a cancellation reason**, captured before the state
changes.

Pantara already has the verb: `ActBtn kind="decides"` (`ActBtn.tsx:29`) asks before it commits, exactly
because the act changes somebody else's position. So:

```tsx
<ActBtn label="Withdraw the request" kind="decides"
  ask="They see that you withdrew it and the reason you give. Nothing is written against either record."
  done="Withdrawn — the request is closed and the reason is on it" />
<ActBtn label="Move it" kind="asks" placeholder="Which time suits you better?"
  done="Proposed — the request stays open until they answer, and the Clerk door reopens" />
```

**Follow the chain to its end (Lens 4):** moving a call **clears both Clerk answers**, because a person
who agreed to notes on Tuesday's call has not agreed to notes on Friday's. That is stated as invention
I2 below and it is the mechanism, not a sentence.

### P11 · The composition: collided panes, not floating pills — *INFRINGE* `3b67f96b-…` (full style opened)

**Why:** B25, and *"certain tabs are repetitive."* INFRINGE's rules, quoted from the style:

> *"Refrain from excessive use of visual padding around content blocks; adopt a dense, tightly packed
> layout where elements abut each other."*
> *"Section rhythm is driven by alternating high-contrast panels … with content blocks frequently
> appearing side-by-side rather than in a single column."*
> *"Maintain a stark visual hierarchy through dramatic changes in font size and background color,
> rather than subtle elevation or spacing."*

**Taken:** the diary column and the *waiting on you* column **abut** — one shared edge, no 22px gutter,
no independent white cards floating on paper. The day column runs full-bleed to the room's edge. Band
headers are set at display scale against the RS ground rather than as 12px grey `Label`s at 3.51:1.
Density goes up; the count of separate white rectangles goes down from 20 to 3.
**NOT taken:** its `#ffff01`, its `#000000`, its `0px` radius, its Archivo-Black-for-everything. Pantara
keeps `--r-card`/`--r-sm`/`--r-pill`, paper, ink and the RS ground. INFRINGE decides the *rhythm*; it
decides no colour.

### P12 · Mobile order — `page.tsx:314`

`@media (max-width: 1040px)` collapses the two columns and leaves the DOM order, so `#pending` lands at
y=2975 (measured). The block that is **blocked on you** comes second at 390, directly under the door:

```css
@media (max-width: 1040px) {
  .wr-grid { grid-template-columns: minmax(0,1fr) !important; }
  .wr-grid > .wr-answer { order: -1; }
}
```

### P13 · Name every timing — both components

`useMotionUITransition` already exists (`motion-ui/ui-theme/index.ts:197`) and this tab uses **none** of
the five names. Every raw number listed in MEASURED resolves:

```tsx
const ui = useMotionUITransition("ui");          // the two disclosures (0.32 → 0.26)
const snap = useMotionUITransition("snap");      // the produce pills, the Ctrl toggles
const lively = useMotionUITransition("lively");  // the seal landing when both agree
const ambient = useMotionUITransition("ambient");// the live dot, the now-rule
```

and `CallRoom.tsx:77-78` stops animating when `live` is false rather than looping to a constant.

---

## REFERENCES

### Refero — every id, opened as stated

| id | what it is | opened | what it supplies |
|---|---|---|---|
| `195238da-e0d4-4020-abea-d06b9775ace1` | **Cron** — availability / day timeline | ⛔ **full image** | **The primary far reference.** Height-proportional event blocks; diagonal-hatch fill for time that is not yours; one hard rule across the full grid width at *now*; 3px coloured left edge per event; the `4PM → 4:30PM · 30 mins` hold pattern; a plain-sentence proposal (*"Would 30 mins today Mon Dec 25, 4-4:30 PM (UTC) work for you?"*) with copy-to-clipboard. → **P2** |
| `c082b1d8-ab65-424b-81a0-bad7433be423` | **time2book** — booking details drawer | ⛔ **full image** | The row → drawer chain; the object in a tinted card at the top; Date/Time two-up; **the `Attending 0 \| Cancelled 0` segmented pair**; an empty state naming who fills it; one full-width destructive act at the foot; day headers as *"Tomorrow · Saturday, Jul 5"*; rows carrying four facts on one icon+fact line. → **P3, P10** |
| `4843acc3-b6b6-474e-b80e-b59e85b5bdba` | **Programa** — completed meeting overview | ⛔ **full image** | The `01:23:11` elapsed clock with a record dot; **Overview / Notes / Transcript / Attach file** as tabs so a locked transcript is *present and locked*; **`Decisions 3` / `Tasks 0`** as counted, individually flagged objects with `+ Add decision…`; a *"How's the summary quality? 👍 👎 · Retry summary"* correction loop. → **P4, P9** |
| `3e0e7fc2-ded8-46d5-96df-1251d2f35364` | **Riverside** — recording studio | ⛔ **full image** | Bottom-centred control cluster; circular controls with the name set *beneath* each; exactly one filled pill in a different colour among neutrals; the session identity carried in a top status bar. → **P4.** Palette explicitly rejected. |
| `739ecbdb-0adc-4ee3-99f3-82cb7355684d`, `b6545539-4cb8-45e8-afd2-fbf66d3bc865` | Riverside, two more studio states | metadata | Corroborate the control-bar composition across layout states. |
| `dd2ac0d5-a188-46f4-9ce8-370c94f030ec` | **Reclaim AI** — cancel-meeting modal | metadata | *Never mind / Cancel meeting* as the destructive pair, with an optional note to the other party. → **P10** |
| `31ea26de-be60-467f-8b2a-4d57fa3c5b37`, `b0f91707-579d-4db3-ba7d-36a97984d188` | **Amie** — week calendar | metadata | Pastel time blocks and a small floating bottom control bar; read and **rejected** — too close to what this tab already is. |
| `3b67f96b-34e8-4143-85cb-ac7ce82ba271` | **INFRINGE** — style, *Graphic Brutalism* | ⛔ **full style retrieved** | Composition and density only: collided panes, no soft gaps, alternating panels, hierarchy by scale and ground rather than elevation, type as a graphic block. → **P11.** Its `#ffff01`, `#000000` and `0px` radius are rejected outright. |
| `86016c71-d8a8-4627-9bc9-ac6371106605` | **Riptype Foundry** — style | preview | Thin divider lines and narrow columns as an alternative rhythm; not taken. |
| `137e85e2-b40c-4bca-bde4-8a0afeb15ccd` | **The Pop Manifesto** — style | preview | Already spent: it is the source of `Doorway`'s `doctrine` archetype (`Doorway.tsx:41-45`). Not reusable as this tab's difference. |
| flow **6311** (`time2book`, 5 screens) | class cancellation from a schedule | steps read | list → details → *this one or the series* → toast → the row marked cancelled. → **P10** |
| flow **12500** (`TidyCal`, 6 screens) | booking cancellation | steps read | adds the **cancellation-reason** step before the state changes. → **P10** |
| flow **13432** (`Programa`, 7 screens) | meeting recording → summary | steps read | setup → active recording → **end** → transcript processing → summary generation → overview. The Workroom has the first and the last and none of the middle. |
| flow **6995** (`Voicenotes`, 8 screens) | join and record a meeting | steps read | Recording status is a **persistent, visible state on the note itself** through recording → processing → transcribing, not a one-off toast. → **P9** |

### Motion+ — URIs named, source not pasted (see the outage note at the top)

| URI | what it supplies here | grade |
|---|---|---|
| `motion://docs/react/react-use-time` | **one driver** for the now-rule crossing both lanes of the meridian and for the live dot. §④3: the count stays 1 however many rows render. | — |
| `motion://docs/react/react-animate-number` | the elapsed-minutes and credits-spent figures in the live room (P4); the diary's *in Nd*; the door's `{estimate} credits`. | — |
| `motion://examples/react/number-counter` · `number-formatting` · `number-trend` | `AnimateNumber` in use — `number-trend`'s `trend` prop is the one that matters: credits spent only ever counts **up**. | **A** |
| `motion://examples/react/exit-animation` | already cited by `ClerkDoor.tsx:7-13` and `CallRoom.tsx:10-16`; the pattern stays, its raw `0.32` becomes `ui`. | **S** |
| `motion://examples/react/drag-constraints` + `motion://docs/react/react-use-drag-controls` | **drag a call block to a new time inside the day column** (P2/P10) — constraints given by a ref to the column, so a call cannot be dragged into the other party's hatched hours without the door reopening. | **A** |
| `motion://examples/react/line-graph` | the pointer-follows-and-annotates readout, for the meridian's hour scrub. | **B** |
| `motion://examples/react/todo-list` | `Reorder` with animated ticks and strikethrough — the shape for *Decisions* as objects (P9). | **B** |
| `motion://examples/react/modal-shared-layout` | `layoutId` from a diary row to its opened call drawer (P3) — the row you clicked *is* the panel you land on, which is `DESIGN.md`'s stated between-places rule. | **B** |
| `motion://docs/react/react-svg-animation` (`pathLength`) | the meridian's two lanes and the hatch boundary drawing themselves once on arrival. | — |
| `motion://docs/react/react-animate-view` (`AnimateView`) | moving between *Overview / Notes / Transcript* (P9). | — |

⚑ **Motion+ disclosure, as the MCP requires:** matching Motion+ examples exist whose source was not
returned to this session — **Modal: Shared layout** (grade B, demo `https://examples.motion.dev/react/modal-shared-layout`)
and **Accordion** (grade C, demo `https://examples.motion.dev/react/accordion`). Full source for these
is a Motion+ benefit (`https://motion.dev/plus`, a one-time payment), and members get it through the
Motion+ MCP server. This repo **is** a member — `MOTION_TOKEN` is set and `search-motion-source`
resolved — the gap is only that this agent has no `ReadMcpResourceTool` to read the returned URIs.

---

## SIGNATURE

> # **THE MERIDIAN**
> **One horizontal band per time, split into two lanes — yours above, theirs below — and the call is a
> single block that crosses both at the same x, because it is one moment.**

Nothing else in the product is this object and nothing else needs it. It is the tab's whole premise,
drawn instead of written, and it kills B1 by construction.

**What it is, exactly.** A `--r-sm` band, full width of its column. Two stacked 18px lanes. Each lane is
that participant's 24 hours: their working window drawn in **their own record's domain hue at `solid`**,
their sleeping hours filled with the P2 hatch, and a 1px tick every six hours. The call is one solid
block of `hue.solid` spanning its real duration, **at the same horizontal position in both lanes** —
which is the point: one moment, two readings. Under the block, in each lane's own gutter, that lane's
local time in `--font-mono`. A hairline crosses both lanes at *now*, off one `useTime`.

So a call at 18:00 Paris / 21:00 Dubai does not print two numbers a reader has to subtract. **It shows a
block sitting inside the lit part of your day and the dark part of theirs, and a member knows in a
glance that they are asking somebody to take a call after dinner.**

**Why this and not a clock face.** `DESIGN.md` complaint 1: *"Where v1 wrote a number in a sentence, v2
draws it and deletes the sentence."* Today's `TwoClocks` (`page.tsx:319-330`) is two written numbers, it
is 3.19–3.68:1, and half the time it writes the same city twice. The meridian deletes the sentence.

**At rest it is finished** (§④1): every lane, every hatch band, every block and both gutter times are in
the served markup at their true positions. The `pathLength` draw and the moving now-hairline are the
only things that animate, and the band is complete and correct with both stopped.

**Reversal / degradation.** If both parties share an offset, the second lane **collapses** and the band
renders as one lane with one time — so the *Paris / Paris* of B1 is not a bug to avoid but a state the
object cannot enter. If the counterparty's jurisdiction is unknown, the lower lane renders hatched
end-to-end with *"Tallinn — working hours not declared"*, which is a refusal that names what is missing
(§⑤4) rather than a guessed `TZ.US`, which is what `page.tsx:88` and `:186` do today.

**Where it goes:** the hero, replacing `TwoClocks`; every diary call row; the pending cards; and the
live room's top bar, where it carries the elapsed marker.

---

## TWO INVENTIONS

### I1 · VISUAL / MOTION — *the meridian's single hairline, and the tab's only perpetual motion*

**What.** One 1px rule, `--color-ink` at 40%, crossing **both** lanes of every meridian on the page at
the current instant, driven by **one** `useTime` (`motion://docs/react/react-use-time`) mapped to the
day's fraction. Not one timer per band — one clock, every band subscribing. Where the rule crosses a
hatched lane it inverts to `--color-paper`, so *now* is legible whether the moment is somebody's
afternoon or somebody's night.

**Bound to:** it renders **only** when the band's day is today. On a band for next Thursday there is no
*now* to draw, so there is no hairline and no subscription. That is the condition, and it means the
animation count is `min(1, bands-showing-today)` — bounded by definition, which is §④3.

**Reversed how:** delete the `<Meridian now>` prop. Every band still renders complete — lanes, hatch,
block, both times — because none of them is positioned by the driver. Under `prefers-reduced-motion`
the rule is drawn at its correct position and does not move; `motion.theme.ts` sets `reducedMotion:
"calm"`, and a member who asked for less motion still gets to see where *now* is.

**Sourced:** `motion://docs/react/react-use-time` for the driver, `motion://docs/react/react-svg-animation`
(`pathLength`) for the one-time lane draw, `ambient` (1.9s) from `motion.theme.ts` for the crossing
marker's breath. No raw duration, no invented easing.

### I2 · FUNCTIONAL — **THE DOOR LOCKS TEN MINUTES BEFORE THE CALL, AND MOVING THE CALL CLEARS BOTH ANSWERS**

**The problem it fixes.** `ClerkDoor.tsx:73` *asserts* the constraint in prose — *"It cannot be started
once the call has."* — and nothing in the product enforces it. The toggle is `React.useState` local to
one component (`:41`), it writes nothing, it is reversible at any instant including during the call, and
there is no deadline by which the other party must answer. **The tab's central rule is a sentence.**

**What.** The door acquires a **closing time**: `call.start - 10 * 60_000`.

- **Before it**, either side may set or clear their answer freely. The door shows the time it closes and
  a `Deplete` bar draining to it — the component already exists (`draw.tsx:202`) and already pulses in
  its final tenth (`.drain-hot`), which is precisely the state that wants a member's eye.
- **At it**, whatever both sides have said is frozen. `on = agreed[a] && agreed[b]`, permanently, for
  this call. The toggle becomes a read-only state carrying the instant it locked and who had said yes.
  **A member who did not answer has, by mechanism, not consented** — which is the correct default and
  the one §⑥ of `SYSTEM-9.md` demands (*"Consent is off until said"*).
- **A locked custom instruction is shown to both sides, word for word,** and cannot be edited — which is
  what `:145` already promises (*"it cannot change once it has"*) and does not deliver.

**And the second half, which is the part that makes it true rather than merely strict:** **moving or
re-proposing a call clears both answers and reopens the door.** A person who agreed to notes on
Tuesday's forty-minute call about `PR-0143` has not agreed to notes on Friday's ninety-minute call about
`PR-0143`. The consent is to *that* call, and changing the call destroys it.

**Bound to:** the `Call` record, not the component. `clerk.closesAt`, `clerk.lockedAt`,
`clerk.agreedAt: Record<string, number>`. The UI reads; it never decides. Moving the call writes
`clerk.agreed = {}` and `clerk.lockedAt = undefined` in the same transaction as the new `start`.

**Reversed how:** set `closesAt` to `Infinity` and the door behaves exactly as it does today — open
until the call starts, freely reversible. One field. **It cannot be reversed in the direction that would
soften the constraint**, because the default with no answer is `false` and always was.

⛔ **Nothing in either invention lets the Clerk be switched on mid-call, and nothing makes it on by
default.** Both harden the door: I2 gives the *never on by default* rule a mechanism instead of a
sentence, and it extends the rule to the case the current code silently gets wrong — a call whose time
changed after both sides said yes.

---

## PROPOSED — shared

**For the co-ordinating pass. No file below is touched by this tab.**

### S1 · `--color-ink-3` fails AA on every ground in the product — `globals.css:23`

`#8b8291` measures **3.19:1** on `--color-sunk`, **3.51:1** on `--color-paper`, **3.68:1** on
`--color-surface`. **68 of this tab's 75 sub-4.5 elements are this one token**, and it is the default
secondary ink for all 22 tabs — `prim.tsx`'s `Label`, `Doorway`, `Room`, `brick`, every date, every
denominator. Darkening to roughly `#6f6675` clears 4.5:1 on white while staying clearly secondary
against `--color-ink-2` `#5c5265` (7.38:1). **This is the single highest-value change available to the
whole product and no tab can make it.**

### S2 · `#ffffff` on `--color-brand` is 3.31:1 — `prim.tsx:174`

Every `Btn tone="brand"` and every `Chip tone="brand"`/`"house"` in the product. `--color-ink`
`#1b1420` on `#ff4d2e` is **5.44:1**. Either darken the brand for fills that carry text, or set the
label to ink. The brand is settled (`CLAUDE.md` §②) so this is a **text-colour** decision, not a palette
one — which is exactly why it belongs to the co-ordinating pass.

### S3 · `--color-oink-3` fails on both dark rooms — `globals.css:31`

`#7d7095` is **4.14:1** on `--color-brand-deep` and **3.66:1** on `--color-brand-deep2`. Every dark room
in the product uses it for its explanatory lines. `--color-oink-2` `#b9aecb` is **7.89:1** on
`--color-brand-deep2`; the ramp needs a step between them.

### S4 · `--color-clerk-room` is referenced and does not exist — `ClerkDoor.tsx:58`

Either add it to `globals.css` or delete the fallback. Right now the *both parties agreed* state has no
ground. **Decide it once, because two tabs render the Clerk** (`/clerk` and `/workroom`).

### S5 · `--r-pill` says *interactive* and the `Chip` primitive contradicts it — `prim.tsx:150`

`Chip` with no `href`/`onClick` renders a `<span>` at `--r-pill`. The rule at §② is *"Nothing that is
not interactive is ever a pill."* This tab renders **10** such pills; across 22 tabs it is the most
frequent breach of the radius grammar in the product. **Decide:** either a fact-chip drops to
`--r-sm`/`--r-xs`, or §② is amended to say the pill means *"a discrete fact or act"*. It cannot stay
both.

### S6 · Nothing in the product resolves a transition by name

`useMotionUITransition` exists at `motion-ui/ui-theme/index.ts:197`. **Two files import it**, and both
are the vendored Motion UI section. Every Pantara component — including both of this tab's — writes raw
durations and eases. §④ says *"Resolve by NAME from `motion.theme.ts`. Never write a raw duration or
easing"*, and `walk` rule 14 checks **provenance**, not **tokenisation**, so nothing catches it.
**Proposed:** a `walk` rule 18 that fails any numeric `duration:` or literal cubic-bezier array in
`src/components/**` and `src/app/**`.

### S7 · Two consent models for one idea — `types.ts:467` and `:474-481`

`consentToRecord` and `clerk.agreed` are seeded independently (`content.ts:512`, `:514`) and rendered on
the same screen as if they were one fact (B13). **One of them must go**, and the surviving one needs
`agreedAt` per party for I2. This crosses `/workroom`, `/clerk`, `/trust` and `/premium`, so no tab can
decide it.

### S8 · The five preconditions are declared twice with different words

`page.tsx:19-22` and `content.ts:491-494` (B12). The canonical list belongs in **`taxonomy.ts`**, in the
member-facing wording, and both sites should read it. The `content.ts` copy also carries the retired
vocabulary (*bricks*, *transfer offer*) that Lens 2 has asked to remove for six rounds.

### S9 · Four tabs open with `shape="state"`

`/workroom`, `/work`, `/money`, `/flows` (B25). `Doorway` offers three archetypes for 22 surfaces, so
convergence is structural. **Proposed:** the `walk` sameness rule should measure the **door** separately
from the page, since a member sees the door first and `walk` rule 11 explicitly does not catch it
(`Doorway.tsx:22-26` says so).

### S10 · A Motion UI section this tab wants installed

`npx shadcn@latest add @motion/…` writes into shared component paths, so per §① a tab may only name it.
**Named:** whatever section the co-ordinating pass finds for a **segmented two-state control** — needed
for the `Both ticked | Waiting` pair from `c082b1d8` (P3), which is the object Pantara's whole argument
needs and does not have. Tell this tab where it lands.

### S11 · Seed duplication is visible on the rendered page

Two outcome cards carry byte-identical bodies (B17) and two diary rows carry the identical title *"State
pruning under the new spec"* under different codes. `content.ts:530-534` picks from a four-item array
for 28 calls, and `BRICKS` reuses titles across codes. Not this tab's file, and it makes every list in
the product look broken.

---

*Read at 1440×900 and 390×844 on `localhost:3300` on 2026-09-16. Screenshots in the session scratchpad:
`wr-1440-top`, `wr-1440-scrolled`, `wr-1440-full`, `wr-390-top`, `wr-390-full`, `wr-390-pending`,
`wr-callroom-rest-1440`, `wr-callroom-live-1440`, `wr-callroom-share-1440`, `wr-past-1440`,
`wr-custom-1440`. No source file was edited, no install was run, no commit was made, and the dev server
was not touched.*
