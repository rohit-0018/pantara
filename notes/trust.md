# trust — round 3

**Route:** `/trust` (200 at both widths) · **Owns:** `src/app/trust/page.tsx`, one file, 353 lines ·
**Ground:** `SURFACE_HUE.trust` Flare `#e0402b / #fde6e2 / #8a2519` (`palette.ts:67`) — the one free
variable, per `SYSTEM-9.md` §③.1.

⛔ **SOURCE STATE, PLAINLY.** Refero was fully reachable; every id below was searched and then **opened**
(screen images rendered, styles retrieved in full, flows walked step by step). `ReadMcpResourceTool` is
still **not available in this environment** — `ToolSearch` for a resource reader returns firecrawl,
playwright and WebFetch, not `resources/read` — so `motion://` URIs could not be resolved to raw source.
`mcp__motion__search-motion-docs` and `mcp__motion-plus__search-motion-source` both work and returned the
URIs, which are cited exactly. Where code is pasted it is **verbatim from `motion.dev` via WebFetch** or
from this repo's own already-attributed CSS. **No timing, easing, curve or keyframe is invented.**

⛔ **I drove my own Playwright instance** (`node_modules/playwright`, headless Chromium, fresh context per
measurement). The shared MCP browser is being navigated by the other twenty-one agents — my first
`browser_navigate` to `/trust` returned `/analyst`'s DOM. **Any tab agent reporting numbers from the
shared browser this round should re-check them.**

---

## MEASURED

### The page, both widths

| | 1440×900 | 390×844 |
|---|---|---|
| page height | **3,191px** | **5,303px** (+66%) |
| horizontal overflow of the document | 0 | 0 |
| `<button>` on the whole page | 3 — two are chrome. **The tab has exactly one control: `File it`** | 3, same |
| `File it` at | y=1,036 (32% down) | y=**4,141 — 78% down** |
| the reason `<select>` / `<textarea>` | y=859 / 915 | y=3,964 / 4,020 |
| links | 30 | 30 |
| `box-shadow` | **0** ✅ | **0** ✅ |
| elements below 0.05 opacity at rest | **0** ✅ | **0** ✅ |
| console errors · page errors | **0 · 0** ✅ | **0 · 0** ✅ |
| animated elements | 26 — `rise` ×11, `grow-y` ×11, `grow-x` ×4, all CSS | same |
| body copy | 697 words | 669 |
| section tops | `#reports` 805 · `#frozen` 1,489 · `#restricted` 2,558 | 808 · 1,603 · 3,282 |
| H1 | 77.76px Archivo ✅ | 34px Archivo ✅ |

**Radii, identical at both widths.** `9999px` ×22 · `14px` ×18 · `10px` ×13 · `20px` ×12 · `40px` ×1 —
all token. Non-token, as `SYSTEM-9` §② asks every agent to report: **`10px 10px 0px 0px` ×4 is this
tab's own** (`page.tsx:207`, the ladder bars). `3px` ×9, `2px` ×9, `1.5px` ×6, `5px` ×1 are all ≤12px
marks in shared chrome. Round two's shared item 8 — *"the radius grammar governs elements above 16px"* —
is still the right resolution and still unmade.

### ⛔ CONTRAST — and round two's number was wrong

**Round two reported 91 failing text nodes on this tab. The true figure is 5, at both widths, and the
list is identical at both.** Round two's pass sampled below-fold elements against whatever happened to
be painted at the viewport centre; I made the same mistake on my first run and got 52 fictional
failures against grounds like `rgb(204,43,168)` that do not exist on this page.

Method, stated so it can be checked: every text node sampled **only while its element is fully inside the
viewport** (page scrolled in 540px steps, 291 elements at 1440 / 162 at 390), ground computed **twice** —
once from `document.elementsFromPoint` composited bottom-up (which catches absolutely-positioned siblings)
and once from the ancestor chain — and reported only where both agree. **Method disagreements: 0.**
The `.label` fix from round two (`globals.css`, `--room-ink-3` fallback) landed and removed 16 of them.

| ratio | needs | what | fg on painted bg | where |
|---|---|---|---|---|
| **2.05** | 3.0 | `22` — the Capped rung | `#f0a020` on `#fbf9f7` | `page.tsx:202`, **this tab** |
| **2.15** | 4.5 | `!` — the rule mark | `#ffffff` on `#f0a020` | `page.tsx:337`, **this tab** |
| **3.12** | 4.5 | `read from the record, live` | `rgba(255,255,255,.78)` on `#e0402b` | `Doorway` — shared |
| **3.31** | 4.5 | **`File it`** — the tab's only act | `#ffffff` on `#ff4d2e` | `ActBtn`/`Btn` — shared |
| **4.25** | 4.5 | `Trust` — the eyebrow | `#ffffff` on `#e0402b` | `Doorway` — shared |

Two are this tab's and both are the same fault (below). Three are shared chrome and belong to the
co-ordinating pass.

### The ladder, measured (`page.tsx:190–213`)

| rung | figure | **what the figure counts** | bar height | `k` in source |
|---|---|---|---|---|
| Flagged | **1** | **pairs** (`reciprocal.length`) — 1 pair is 2 members | 27px | `0.34` |
| Capped | **22** | **rows** (`RATE_LIMITS.length`) — 22 rows over **20** distinct members | 44px | `0.56` |
| Restricted | **1** | **members** | 61px | `0.78` |
| Removed | **1** | **members** | 78px | `1` |

Bars share a baseline at y=2,781 ✅. **The figures do not:** cell tops **2,668 · 2,651 · 2,620 · 2,602**,
a **66px spread** — unchanged from round two — because each cell is `alignContent:"end"` and the
descriptions wrap to one, two and three lines.

### Interaction, read out of the DOM

- Selected reason 3, typed *"They took the deposit on the 3rd and stopped replying on the 9th."*, clicked
  `File it`, clicked `Yes, do it`. **Afterwards:** the textarea still holds the text · the select still
  holds the reason · `document.body.innerText.includes("They took the deposit")` → **`false`** · body text
  grew by **44 characters**, which is the done string and nothing else.
- The done pill computes to `background rgb(221,246,234)` = `STATE_HUE.verified.room`, `color
  rgb(10,110,64)` = `verified.deep`. **Filing a report about somebody who failed you returns the colour
  that means "both parties ticked".**
- **After confirming, the page has zero controls.** `[...document.querySelectorAll("button")]` → the
  rail's `⌘K` and one 0×0 element. No second report, no link to the first, no undo.
- Controls per section: `#reports` **{buttons: 0, links: 0, inputs: 0}** · `#frozen` {0, 14, 0} ·
  `#restricted` {0, 2, 0} · `aside` {1, 9, 0}.
- **Tab depth to the only act: `select` at press 31, `textarea` 32, `File it` 33.** Focus rings are
  `solid 3px rgb(255,77,46)` on every stop ✅. Tab order itself is correct in DOM order — I filed it as
  broken on a first pass and it was an artefact of my own prior click; it is **not** a fault.
- Anchors: `#reports` → viewport top **76** ✅, `#frozen` → **76** ✅, `#restricted` → **267**, because
  the section starts at 2,558 and `maxScroll` is 2,291. `scroll-behavior: smooth` on `html`.
- The only hover on the tab is `Columns` (`draw.tsx:337–366`): it shows a readout containing the value
  **already printed above the column** plus the label. Hovering column 6 returns `7impersonation`.
- Column layout: left column **2,305px**, aside **1,183px** — the aside ends at y=1,988 and the grid runs
  to 3,110. **1,123px of blank paper, 49% of the grid's height.**

### The record behind the page (`node --experimental-strip-types` against the real seed)

`ME = "ines"` · 63 active members · 34 reports · 9 disputes · 12 blocked pairs · 22 rate-limit rows ·
81 admin events · 2,510 approvals · 1 restricted (`dvolkov`) · 1 removed (`roland`).

**What the record says about the person reading the page, and what the page shows her:**

| fact | on screen? |
|---|---|
| `dis-FE-0199` — **lucia raised a dispute against ines**, `evidence`, brick `FE-0199` *"Interface system from the published tokens"*, **£15,200 frozen**, opened 12 Apr | **no** — it is dispute **index 4** and `page.tsx:135` is `.slice(0, 4)` |
| `gateFor("ines", FE-0199)` → `{may:false, tierOk:false, contractOk:false, missing:"both", tier:"standard"}` | **no** — the page writes the rule as a sentence and never computes it |
| `waitingOn(FE-0199)` → holder ticked, **issuer has not**; she delivered, lucia has not confirmed | **no** |
| `mateo` **blocked ines** on 25 Aug (`by: "mateo"`) — 1 of the 12 | **no** — the panel says `12 blocks in place` |
| she filed `rep-25` (reciprocal-verification, against `claudia`, 7 Sep), now in state `restricted` | **no** |
| 0 of 81 admin rows involve her; 0 of 22 caps are hers | not stated either way |

---

## BROKEN

⛔ **Round two's B2, B3, B5, B6, B7, B8, B9, B10, B11, B12, B13, B14, B15, B16, B17, B18, B19 are all
still live in `main` as of `205de74`** — I re-verified each against the rendered page rather than
assuming. Only **B1** (the ring detector, now directional at `page.tsx:57–77`), **B4** (`.label` reads the
room) and the `DISPUTE_STATE` enum-as-prose fix have landed. I do not re-file them. Everything below is
**new**, or is a fresh measurement that changes what round two concluded.

### T1 · The one dispute the reader is a party to is the fifth row, and the page renders four. `page.tsx:135`
```tsx
{DISPUTES.slice(0, 4).map((d) => {
```
`DISPUTES[4]` is `dis-FE-0199`: **`lucia` against `ines`**, state `evidence`, **£15,200 of the viewer's
money frozen**, on a brick she holds and has already ticked. It is cut by one index.
The four that do render are `callum v ingrid`, `meridian v chidinma`, `astrid v amara`, `anand v ola` —
four disputes between strangers, on a tab whose subject is what to do when somebody fails you.
**Reproduce:** open `/trust` at 1440, scroll to `#frozen`, read four cards, none of them yours.
⚑ This is the whole Lens-6 answer in one line, and it is an accident of a `.slice()`.

### T2 · The escalation ladder's four rungs count three different things. `page.tsx:191–195`
`Flagged` counts **pairs**, `Capped` counts **rate-limit rows** (22 rows belonging to 20 members),
`Restricted` and `Removed` count **members**. They are drawn as one ascending sequence with rising bars,
which asserts that the four figures are comparable. They are not.
And the rungs are not exclusive: **`roland` is on rung 1 and rung 4 at once** — he is half of the only
flagged pair (`junia|roland`, both shares 1.00) *and* the only removed member, removed
(`content.ts:641–643`) **for that exact ring**. The ladder therefore reports a live flag against a man it
also reports as gone.
**Reproduce:** `#restricted`, read `1 · 22 · 1 · 1`; then read `roland`'s removal card twelve inches below.

### T3 · The ladder's bars are four hardcoded constants and encode no data. `page.tsx:192–195, 207`
```ts
{ n: "Flagged", v: reciprocal.length, …, k: 0.34 },
{ n: "Capped",  v: RATE_LIMITS.length, …, k: 0.56 },
{ n: "Restricted", v: restricted.length, …, k: 0.78 },
{ n: "Removed", v: removed.length, …, k: 1 },
…
<span className="grow-y" style={{ height: `${step.k * 78}px`, … }} />
```
Measured bar heights **27 / 44 / 61 / 78px** = exactly `k × 78`. The counts are **1 / 22 / 1 / 1**.
So the only chart-shaped object in the section rises smoothly left to right **while its own numbers go
down, up twenty-two-fold, and back down**. `SYSTEM-9` §④.2: *"Direction carries information… Motion that
would read identically reversed is decoration."* These bars would read identically with any data at all.
**Reproduce:** compare the four figures with the four bar heights at 1440.

### T4 · The ladder writes with four `solid`s, and it is the rule the round-two shared pass already applied everywhere else. `page.tsx:192–195, 202`
`h: "var(--color-held)"` `"var(--color-delivered)"` `"var(--color-disputed)"` `"var(--color-ink)"`, then
`color: step.h` on a 26px figure standing on **paper**. `SYSTEM-9` §②: **`solid` fills, `deep` writes.**
Measured: `#f0a020` on `#fbf9f7` = **2.05:1** against a 3.0 requirement — the worst string on the tab.
Commit `3d8f85c` *"solid fills, deep writes — applied product-wide"* missed this object. The same mistake
gives the `!` mark its 2.15:1 (`page.tsx:337`, `STATE_HUE.delivered.solid` as a fill under white text).
**Fix is four tokens:** `held.deep #a32c17` (7.0) · `delivered.deep #8f5f13` (5.9) · `disputed.deep
#8c1a34` (8.6) · `--color-ink`.

### T5 · Three of the four rungs borrow a job-state hue whose documented meaning is something else. `page.tsx:192–194`
`palette.ts:38–44` defines the meanings the whole product reads: `held` = *"Somebody is doing it now"*,
`delivered` = *"Done, waiting on the other party's tick"*, `disputed` = *"The two sides disagree. Money is
frozen"*. The ladder spends them on *flagged*, *rate-limited* and *restricted*. Amber on this page means
"capped"; amber four routes away means "delivered, waiting on a tick". A member who has learned the state
ramp is being taught a second, contradictory reading of it.

### T6 · The chart spends six DOMAIN hues on report reasons. `page.tsx:34`
```ts
hue: [hue.solid, "var(--color-d-tk)", "var(--color-d-fe)", "var(--color-d-it)",
      "var(--color-d-gr)", "var(--color-d-rs)", "var(--color-d-cm)"][i],
```
Measured on the rendered bars: `#e0402b` `#f0a020` `#8b47e0` `#31b4ee` `#7bc618` `#cc2ba8` `#5f7392`.
`SYSTEM-9` §②, the product's signature rule: *"The twelve domain hues mean one thing: a field… **A hue is
never spent on decoration.**"* A report reason is not a field. The caps `StackBar` (`page.tsx:310`) does
the same with four. **The most colourful object on the tab is the one place colour means nothing**, and it
is the first thing the eye lands on in `#reports`. It is also why the section reads like a generic
analytics dashboard rather than like Pantara.

### T7 · The chart counts 34 and the hero counts 13, and neither says which. `page.tsx:33` vs `:91`
`byReason` filters `REPORTS` with no state clause, so the seven columns sum to **all 34 reports** —
13 open, 7 restricted, 6 dismissed, 4 appealed, 4 removed. The hero, twelve inches above, reads
**`13 reports waiting on a person`**. `SYSTEM-9` §⑤.3: *a figure carries its denominator.* Neither does.
The five rows under the chart inherit the same total: `Work not delivered · 7`, of which **3** are open.

### T8 · `subjectKind` is discarded, and 29 of 34 reports are not about a member at all. `page.tsx` (never read)
Measured: `room` 12 · `message` 7 · `verification` 5 · `brick` 5 · **`member` 5**. The tab's entire
doctrine — the ladder, `restrict a member, and then remove them`, `Restriction, then removal` — is about
members, and **85% of the reports it charts are about something else.** Worse, `content.ts:583` assigns
`subject: pick(rr, HANDLES)` regardless of kind, so a report whose `subjectKind` is `"room"` names a
person as its subject. The data is incoherent and the surface hides the incoherence by never rendering
the field.

### T9 · Eleven reports claim an outcome the member record flatly contradicts. `content.ts:585`
Seven reports carry `state: "restricted"` (`rep-3, 6, 7, 15, 17, 21, 25`) and **not one of their seven
subjects is restricted**. Four carry `state: "removed"` (`rep-10, 14, 18, 26`) and **not one of their four
subjects is removed**. The only restricted member, `dvolkov`, has no report behind him; the only removed
member, `roland`, has an `ADMIN_TRAIL` row and no report either.
**The causal chain this entire tab exists to teach — report → restriction → removal — occurs zero times in
the record it is drawn from.** Including `rep-25`, which the viewer filed herself.

### T10 · Evidence appears only after the decision. `page.tsx:165`
```tsx
{d.criteria.filter((c) => c.finding === "failed").slice(0, 1).map((c) => (
```
`content.ts:597` sets `finding` only when `i % 3 === 0`, which is exactly the `decided` disputes. Measured
across all nine: the three `decided` ones render a criterion card; the six live ones — **including the
three whose state is literally called `evidence`** — render none. So the section shows you what was argued
only once arguing is over, and shows nothing at all while a disagreement is live and money is frozen.

### T11 · The frozen figure and the frozen list are two different sums, four inches apart. `page.tsx:40` vs `:135`
Hero: `£134k` = all **six** live disputes = £133,900. List: **four** cards summing **£110,500**, of which
only **£45,600** is live — the other £64,900 is on two `decided` disputes whose money has already been
released or split. Nothing on the page states that nine disputes exist, that six are live, or that four
are shown.

### T12 · The aside runs out 1,123px before the page does. Measured, not read from source
Left column **2,305px**, aside **1,183px**, both starting at y=805. The right-hand half of the grid is
**blank paper for 49% of the grid's height** at 1440. `ROUTES.md` flagged this shape as belonging to the
Wire's own pass; it is on `/trust` too and nobody has owned it.

### T13 · The section about reports contains no way to open a report. `page.tsx:104–128`
`#reports` computes to **{buttons: 0, links: 0, inputs: 0}**. Thirty-four reports are charted, five are
listed with a sentence each, and not one of them can be opened, filtered, sorted or followed. The section
is a poster. Meanwhile the only act on the tab is **33 tab presses** from the top of the document.

### T14 · The only hover on the tab restates a printed number and adds a broken word; at 390 there is no hover and three labels clip. `page.tsx:110`, `draw.tsx:337–366`
`Columns` has `showValues`, so every value is already printed above its bar. The `onPointerEnter` readout
then shows **the same number** plus `it.label` — which is `r.split("-")[0]`, so it reads `non`,
`misrepresented`, `off`, `rate`. Measured hover on column 6: `7impersonation`.
At 390 the labels are the only naming and three of them clip inside 38px cells: **`misrepresented` 77→38,
`impersonation` 71→38, `reciprocal` 49→38**. `Columns` binds `onPointerEnter` only — no keyboard path, no
touch path. On a phone the chart is seven coloured bars with four truncated words under them.

### T15 · Two sentences four inches apart say opposite things about the same rule. `page.tsx:284` vs `:287`
> `Pairs who only ever confirm each other get flagged` — *1 pair carries the mark…*
> `Two people cannot confirm each other's work.`

The first says they can and are marked for it. The second says they cannot. Both are inside one `Panel`.
The mechanism the product actually implements is the first. `walk` rule 15 cannot catch this: each line is
defensible alone.

### T16 · The act is one-shot and terminal. `page.tsx:259`
Measured above: after confirming, the tab holds **zero** controls. You cannot file a second report, you
cannot see the one you filed, there is no id, no date and no row. The `done` string —
*"Filed — a person reads it, and the row is permanent"* — asserts a row that does not exist, in a pill that
is **Confirm green**.

### T17 · The round-two ring fix is correct and **half-delivered**: the mark lands on neither wall
`page.tsx:57–77` now computes the ring directionally and returns exactly one pair — `junia|roland`,
12 ticks, both shares 1.00. Verified against the seed. But `MANIFEST.tsv:61` and `manifest.ts:12` both
claim *"the mark lands on both walls"*, and `RING_SHARE` and the whole detector live **inside
`src/app/trust/page.tsx`**, exported nowhere. Driven and counted:

```
/record/junia   200 → 0 occurrences of "reciprocal" / "carries the mark" / "flagged"
/record/roland  200 → 2 occurrences, and both are his removal reason string, not the detector's mark
```

So the mark lands on **zero** walls, and the one place it appears to is a member whose wall says it only
because he was already removed. The detector must move to `src/lib/` before the claim is true.

### T18 · No sanction on this platform carries a way out. `content.ts` · `types.ts`
`dvolkov.restricted` = `{ from, reason }`. Measured: **0 of 1 restricted members carry an end date or a
clearing condition**, and the type has no field for either. The tab's own heading is *"Restriction, then
removal"* and `MANIFEST.tsv:65` says an appeal is *"one appeal inside a stated window"* — **the window is
stated nowhere and is not a field.** Four reports are already seeded `state: "appealed"`
(`rep-8, 23, 28, 32`) and no surface in the product renders a report's state at all.

### T19 · `MANIFEST.tsv:22` still sells third-party arbitration. `MANIFEST.tsv:22`
> `The Market · 21 · Dispute resolution · built · /trust, /brick/[code] · Structured evidence against each
> criterion, **routed to a named arbitrator**, bound to release.`

`escalation.ts:5–19` states the opposite in the product's own words: *"There is no third party to appeal
to any more, because there is no third party."* Round two filed the `Meridian` seed (B18); the MANIFEST
half of the same contradiction is unfiled and is what a reader checks the build against.

### T20 · `#restricted` cannot reach its own anchor. `page.tsx:183`
The section starts at document y=2,558; the page is 3,191 with a 900 viewport, so `maxScroll` is 2,291 and
the section lands at viewport y=**267**, not the 76 the other two hit. The third of the three hero ways
behaves differently from the first two. Minor, and it disappears the moment anything is added below.

---

## PROPOSED — what this tab should BECOME

### The answer to Lens 6 first, because it is not the answer round two gave

Round two concluded *"the tab opens on YOU and the statistics move down"*. That is right and it is not
enough, because a re-ordering leaves one document. **What `/trust` actually is today is a platform
operator's moderation console that has been handed to a member.** The evidence is not an impression; it
is T1 and the table above: the page renders 34 strangers' reports, 4 strangers' disputes, 12 strangers'
blocks, 22 strangers' caps and 2 strangers' sanctions, **and zero of the six facts the record holds about
the person reading it** — including £15,200 of her own money frozen behind a dispute she is a party to.

**So the proposal is not an order, it is a split. `/trust` becomes two documents that look different on
purpose, joined by one object.**

> **A · YOUR STANDING** — narrow measure, Flare room, second person, everything about you and nothing else.
> **B · THE RECORD** — full bleed, achromatic, ruled rows, the platform's ledger, no colour and no cards.
> **Between them: THE RAIL**, which is the signature and the only thing that belongs to both.

Nothing is removed (`BRIEF-9` §Lens 2): the chart, the ladder, the caps and the blocks all stay, and every
one of them gains the half it is missing.

---

### A · YOUR STANDING — from Instagram's suspension notice, opened

**refero screen `378ad476-ceec-47cb-bbb8-fb3a522ae7b2`, flow `891` step 1 — image opened.** Its
composition is the correct worst-day shape and Pantara has none of it:

> avatar → **"We suspended your account, Olivia"** at display size, *second person and named* →
> **"180 days left to appeal or we'll permanently disable your account"** — ⛔ **a sanction with a
> countdown attached** → `Suspended on May 22, 2024` → then three headed blocks, in this order:
> **What this means · What you can do · Why this happened** → one pill.
> **No statistics anywhere on the page.**

`/trust` already writes *"What this does / What it does not do"* — but about **the form**, not about
**the person**. The move is to point that trio at the reader. For `ines` today, Band A reads:

```
Nothing is against you.                                  ← the true headline for ~61 of 63 members
One job of yours has money frozen.

  FE-0199 · Interface system from the published tokens
  £15,200 held · raised by Lucia Marchetti on 12 Apr · in evidence
  You ticked it on 9 Apr. Lucia has not.                 ← waitingOn(b), already written
  You cannot escalate this to Pantara:                   ← gateFor(ME, b), already written
    ✗ You are on Standard. Escalation needs Operator.     → /premium
    ✗ No Clerk contract was signed on this job.           → /clerk
  What you can do instead: ask Lucia to tick it · file a report · both are recorded.

  Mateo Ricci blocked you on 25 Aug. Neither of you can message, call or confirm.
  You have no cap on you. You are on no list. 0 of 81 administrative rows name you.
```

Every line is a value already computed or one `.filter()` away. **Not one of them is on the page today.**

When a member *is* restricted, the same slot carries the sanction with its exit — which is invention 2.

### B · THE RECORD — from DocuSign's Template History, opened

**refero screen `de2d22c7-3587-4504-8892-ef4dfaff91ac` — image opened.** A modal whose whole second half
is an `Activities` table: **`Time | User | Action`**, three columns, hairline rules, alternating row tint,
timestamps in a fixed-width column, **no avatars, no chips, no colour, no icons**. That is the column
contract `ADMIN_TRAIL`'s 81 rows have been waiting for since round seven, and it composes with the ruled
rhythm round two already took from 19–86 (`7a8c99db-5ce7-4fa4-b491-8f1fcac18991`, style retrieved in full:
*"paddingTop 5px, paddingBottom 8px, border-bottom 1px solid, tabular alignment, simple singular dots as
the only icon, full-bleed with strong internal alignment"*).

Expressed in Pantara: `--color-line` hairlines, `--font-mono` dates, Inter detail, a 5px dot in the event's
kind hue, **`--r-sm` on the container and nothing rounded inside it**. What is **rejected** from both: 19–86's
black, its 0px radius, its 490px numeral, its single 400 weight; DocuSign's grey chrome, its blue links and
its modal.

⛔ **And it is full-bleed, not a card.** The 1,123px of blank aside measured in T12 is exactly where the
register goes — the two-column grid stops at `#restricted` and the record runs the full width beneath it.

### The composer — the limit above the choice, the receipt after it

Round two took the reason-rows-not-a-`<select>` pattern from Threads (`1e379ea8`) and the limit-above-the-
list ordering. Both stand and neither landed. Round three adds the half round two did not have: **the
receipt**, from **refero screen `278debba-e030-4816-9e1b-25bf01a26341`, flow `891` step 5 — image opened**:

> a clock mark → **"You submitted an appeal on May 22, 2024"** — *the headline is the receipt, and it
> carries the date inside the sentence* → *"It usually takes us just over a day to review your
> information. Check back here."* → **"What happens next?"** with the outcomes enumerated, including the
> bad one.

Pantara's version returns **a report id in `--font-mono`, the date, whose desk it is on, and a link to the
row** — because a report that leaves no id is the exact opposite of *"the row is permanent"* (T16).

---

### The exact code

**P1 · `page.tsx:135` — your dispute first, and the list carries its denominator.**
```tsx
/* ⛔ THE VIEWER'S OWN DISPUTE IS NOT A ROW IN A LIST OF STRANGERS' DISPUTES.
   Measured: it was index 4 and the page sliced at 4, so £15,200 of the reader's
   own frozen money was one index past the cut. Sort by whether it is theirs,
   then by live-before-decided, then by money held. */
const mine = DISPUTES.filter((d) => d.raisedBy === ME || d.against === ME);
const rest = DISPUTES.filter((d) => d.raisedBy !== ME && d.against !== ME)
  .sort((a, z) => Number(a.state === "decided") - Number(z.state === "decided")
    || totalGbp(BRICK_BY_CODE[z.brick]!.consideration) - totalGbp(BRICK_BY_CODE[a.brick]!.consideration));
const shown = [...mine, ...rest.slice(0, 4)];
```
and the heading states the population: `` `${live.length} live · ${DISPUTES.length} in all · ${tfig(frozen)} frozen` ``.
Fixes **T1**, **T11**.

**P2 · `page.tsx:191–207` — one unit, one baseline, and bars that encode their counts.**
```ts
/* ⛔ A LADDER IS A COUNT OF PEOPLE OR IT IS NOTHING. The four rungs counted
   pairs, rate-limit ROWS and members, and drew them as one ascending sequence —
   so 1 pair, 22 rows and 1 member sat on a chart that claimed they were
   comparable. And the bar heights were the constants 0.34 / 0.56 / 0.78 / 1,
   which is a ramp that would look identical against any data at all.
   Every rung now counts DISTINCT MEMBERS, and the bar is the share of the
   platform standing on that rung. `deep` writes; `solid` is kept for the mark. */
const ringMembers = new Set(reciprocal.flatMap(([k]) => k.split("|")));
const cappedMembers = new Set(RATE_LIMITS.map((r) => r.handle));
const POP = ACTIVE.length;                                   /* the denominator, said out loud */
const RUNGS = [
  { n: "Flagged",    v: ringMembers.size,   ink: STATE_HUE.held.deep,      d: "A mark on both walls" },
  { n: "Capped",     v: cappedMembers.size, ink: STATE_HUE.delivered.deep, d: "Posting and claiming rate limited" },
  { n: "Restricted", v: restricted.length,  ink: STATE_HUE.disputed.deep,  d: "No new work. May finish what is held" },
  { n: "Removed",    v: removed.length,     ink: "var(--color-ink)",       d: "A person decided, on an undeletable row" },
];
```
Reads **2 · 20 · 1 · 1 of 63** instead of `1 · 22 · 1 · 1` of nothing. Fixes **T2**, **T3**, **T4**, **T5**.
⚑ And rungs stop double-counting: a member is drawn at the **furthest** rung they occupy, so `roland`
appears once, at Removed, and the Flagged rung reads **1 of 63** — `junia` alone.

**P3 · `page.tsx:32–35` and `:112` — the chart says what the reasons are, in the tab's own ground.**
```ts
/* ⛔ A DOMAIN HUE MEANS A FIELD (SYSTEM-9 §②). Six of them were spent on report
   reasons, which are not fields, making the loudest object on the tab the one
   place colour carries nothing. The reasons are ONE series, so they are one
   hue at seven weights of the tab's own ground — the ladder keeps the state
   ramp, and the two objects stop competing. */
const REASON_TINT = [1, .86, .72, .6, .48, .38, .3];
const byReason = (Object.keys(REASON_LABEL) as ReportReason[]).map((r, i) => ({
  label: REASON_LABEL[r],                                    /* was: r.split("-")[0] */
  value: open.filter((x) => x.reason === r).length,          /* was: all 34, beside a hero saying 13 */
  display: `${open.filter((x) => x.reason === r).length} of ${REPORTS.filter((x) => x.reason === r).length}`,
  hue: `color-mix(in oklab, ${hue.solid} ${REASON_TINT[i] * 100}%, var(--color-paper))`,
}));
```
and drop `.slice(0, 5)` at `:112`. Fixes **T6**, **T7**, and round two's **B5**/**B6** in the same edit.
At 390 the seven columns become seven full-width rows — a bar is legible at 38px, a word is not (**T14**).

**P4 · `page.tsx` — the gate computed, not described.** Both functions are written, tested by
`/brick/[code]:39`, and imported by neither line of this file:
```ts
import { gateFor, waitingOn } from "@/lib/escalation";
const g = gateFor(ME, b);      // { may:false, tierOk:false, contractOk:false, missing:"both", tier:"standard" }
const w = waitingOn(b);        // { holderTicked:true, issuerTicked:false, waitingOn:"issuer" }
```
rendered in `escalation.ts:119–129`'s existing `rule / why / clears / href` shape. Fixes round two's B10
and supplies half of Band A.

**P5 · `page.tsx:284–287` — the two sentences stop contradicting each other.**
```tsx
<Rule t="You cannot confirm your own work" d="Refused at the write, not warned about afterwards." ok />
<Rule t="Two people who only ever confirm each other are marked"
      d={reciprocal.length === 0
        ? "No pair on the platform closes jobs only with each other. That is what the mark looks for."
        : `${ringMembers.size} of ${POP} members carry the mark. It is shown on both records, and it is not a removal.`} />
```
The third sentence (`page.tsx:287`) is deleted, because it is false. Fixes **T15**.

**P6 · the register.** `ADMIN_TRAIL`'s 81 rows in DocuSign's three-column contract, in Pantara's tokens:
```tsx
<div role="table" style={{ display: "grid", gap: 0 }}>
  {ADMIN_TRAIL.slice(0, 24).map((e) => (
    <div role="row" key={e.id} style={{
      display: "grid", gridTemplateColumns: "10px 96px minmax(0,1fr) 128px",
      gap: 14, alignItems: "baseline", padding: "5px 0 8px",
      borderBottom: "1px solid var(--color-line)",
    }}>
      <span aria-hidden style={{ width: 5, height: 5, borderRadius: "50%", background: KIND_INK[e.kind] }} />
      <span className="fig ink-3" style={{ fontSize: 11.5 }}>{date(e.at)}</span>
      <span style={{ fontSize: 13, lineHeight: 1.45 }}>{e.detail}</span>
      <span className="ink-3" style={{ fontSize: 11.5 }}>{e.scope === "platform" ? "Platform" : "Room"}</span>
    </div>
  ))}
</div>
```
⛔ **It does not animate.** A ledger that animates is a ledger you distrust, and 81 staggered rows would
break `SYSTEM-9` §④.3 anyway. Fixes round two's B8 and makes `MANIFEST.tsv:66` true.

---

### Motion — and the restraint is the finding

⛔ **`lively` is forbidden on this tab and `motion://examples/react/confetti` may not appear on it.**
`motion.theme.ts:66` reserves `lively` for *"the two events that are genuinely good news"*. **Nothing on
`/trust` is good news.** A report filed, a member restricted, money frozen, a removal — an overshoot on
any of those is the interface being pleased about somebody's worst day. Round two proposed this as a
`SYSTEM-9` rule and I second it verbatim; it is still unwritten.

| what moves | when | source |
|---|---|---|
| the rail draws, once, **and stops at the last occupied rung** | arrival | `motion://docs/react/react-svg-animation` (`pathLength`). Verbatim from motion.dev: `<motion.path d={d} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} />`. In repo as `@keyframes draw-line`, `globals.css:771`, with that provenance already recorded at `:763` |
| **your pip settles onto the rail last**, after the connectors | arrival, +`stagger.relaxed` × 4 | same URI; timing `gentle` 0.58s, `motion.theme.ts:65`. ⛔ no token with overshoot |
| the reason rows arrive in order | arrival, capped at 8 | `@keyframes rise`, `globals.css:282`, sourced at `:276` |
| the composer opens and closes | on `File it` | `motion://examples/react/exit-animation` (**MotionScore S**) — already the cited source for `ActBtn.tsx:5–13` |
| **`£134k frozen` re-settles** when a dispute decides | on state change | `motion://docs/react/react-animate-number` · `motion://examples/react/number-counter` (**A**) — already wired at `draw.tsx:70–96`. ⛔ **moved off `12 blocks in place`**, which is the least consequential figure on the page and currently owns the tab's only `AnimateNumber` |
| the composer's remaining characters | on input | `motion://examples/react/characters-remaining` (**S**) |
| the register | **never** | — |

⚑ **A measured note on the one `AnimateNumber` here.** `span.display` renders a 42-character digit column
(`"​​2 3 4 5 6 7 8 9 0 1 2 …"`) into `document.body.innerText` at both widths, in a 30px box with a 44px
scroll width. Visually it rests correctly on `12` and `data-figure` is honest, so this is **not** a
rendering fault — but the accessible text of the page contains a forty-digit run. Shared (`draw.tsx:92`),
one line for the co-ordinating pass.

---

## REFERENCES

**Refero — every id searched, then OPENED. `platform: "web"` on every screen and flow call.**

| id | what it is | what it supplied · what I REJECTED |
|---|---|---|
| screen `378ad476-ceec-47cb-bbb8-fb3a522ae7b2` · flow **891** step 1 | Instagram `/accounts/suspended` — **image opened, flow walked** | **Band A and invention 2.** The worst-day composition: state at display size in the second person → **the countdown attached to the sanction** → the date → `What this means / What you can do / Why this happened` → one pill → *no statistics on the page*. **Rejected:** its centred 520px card, its blue CTA, Google Sans, and its single-column-on-white chrome — Pantara is paper with a rail |
| screen `278debba-e030-4816-9e1b-25bf01a26341` · flow **891** step 5 | Instagram "appeal submitted" — **image opened** | **The receipt.** The headline *is* the confirmation and carries the date inside the sentence; then the review window; then `What happens next?` **enumerating the bad outcome too**. **Rejected:** the illustrated clock, and its silence about *where* the record lives — Pantara returns an id and a link |
| style **`46156b44-5f16-42f5-8257-c921ba0385c5`** | **Uniswap Cup — full style retrieved. ⛔ THIS IS THE §T PICK** (`BRIEF-4.md` §T) | **The furthest thing from a warm paper marketplace in the corpus: a tournament bracket.** What is taken is one mechanism — **discrete Score Blocks joined by explicit drawn connector lines, with a single accent marking the occupied one**, and *"ui-monospace weight 700 for all numerical data, tracked -0.02em"* on a shared baseline. That is precisely what the escalation ladder needs and has never had. **Rejected, all of it:** `#f2f2f2` canvas, `#000000` ink, `#f50db4` fuchsia, Space Mono, **0px radius**, the 1.67e7px button radius, and its compact 8px rhythm. *A reference may never decide what colour this product is* |
| screen `de2d22c7-3587-4504-8892-ef4dfaff91ac` | DocuSign "Template History" — **image opened** | **The register's column contract:** `Time | User | Action`, three columns, hairline rules, timestamps in a fixed-width column, **no avatars, no chips, no colour**. **Rejected:** the modal, the grey chrome, the blue links, the `PRINT` button |
| style `7a8c99db-5ce7-4fa4-b491-8f1fcac18991` | 19–86 — **full style retrieved** (round two's §T pick, re-opened) | Its *Table Row* rhythm — 5px top, 8px bottom, 1px bottom border, tabular alignment, a plain dot as the only icon — composes with DocuSign's columns. **Rejected:** its black, its 0px radius, its 490px numeral, its single 400 weight |
| screen `1e379ea8-…` · flow **10666** (Threads report modal) | round two's find, **re-checked and still unbuilt** | Reason list as full-width rows with chevrons; **the limit stated ABOVE the list**. Cited rather than re-derived |
| screen `bd16c5dc-…` (Nextdoor `account_disabled`) | round two's Band-1 pick | **Superseded by Instagram `378ad476` for one reason I can name: Nextdoor states the rule, Instagram states the rule AND the way out, with a deadline on it.** That deadline is what T18 proves this product has no field for |
| flow **7409** · screen `376d7c36-…` (PayPal dispute) | round two's find | Start from the transaction, not a blank form; the Case ID on the confirmation. Cited, still unbuilt |

**Motion+ / Motion — URIs returned by `search-motion-docs` and `search-motion-source`.**
⛔ **`ReadMcpResourceTool` is unavailable in this environment, so these could not be resolved to raw
source. Every URI is named exactly so the co-ordinating pass can resolve it.**

| URI | MotionScore | what it supplies |
|---|---|---|
| `motion://docs/react/react-svg-animation` | — | `pathLength`. **Verbatim via WebFetch of `motion.dev/docs/react-svg-animation`:** `<motion.path d={d} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} />`. In-repo CSS equivalent with the same provenance already recorded: `@keyframes draw-line`, `globals.css:771` (comment at `:763`). **The rail and its connectors** |
| `motion://examples/react/path-drawing` | **C** | The example the docs demonstrate. Cited; the low score is why the CSS form above is preferred for a server-rendered rail |
| `motion://examples/react/use-transform` | C | Linking `pathLength` to a value. Named, **not used** — nothing on this tab should follow a pointer |
| `motion://examples/react/exit-animation` | **S** | The composer opening and closing. Already the cited source for `ActBtn.tsx:5–13` and `globals.css:603` |
| `motion://docs/react/react-animate-number` · `motion://examples/react/number-counter` | **A** | The frozen total re-settling. Already wired at `draw.tsx:70–96` |
| `motion://examples/react/characters-remaining` | **S** | The composer's remaining characters |
| `motion://ui/react/stats-live-panel` | — | Returned by `search-motion-source` for "path drawing". **Named to be REJECTED:** a live ticking engagement panel is the register's opposite, and a ledger that animates is a ledger you distrust |
| `motion://examples/react/confetti` | **S** | **Named to be REJECTED on this tab.** `SYSTEM-9` §④ offers it for press feedback; on a surface about failure it is wrong |

---

## SIGNATURE

# **THE RAIL — four notches, and your pip on it.**

Four steps exist in the doctrine — **Flagged → Capped → Restricted → Removed** — and the product draws
none of them. Today they are four disconnected bars whose figures sit **66px apart on four different
lines** (measured), whose heights are **four hardcoded constants**, and which count **three different
units**. It is not a ladder. It is four numbers standing next to a decorative ramp.

The signature is **one continuous rail** — a single stroke, left to right at 1440, top to bottom under
560 — with four notches on it, taken from Uniswap Cup's bracket grammar (`46156b44`, style retrieved in
full): **discrete blocks joined by explicit drawn connectors, with a single accent marking the occupied
one.** Its numerals sit on **one** baseline in `--font-mono` at one size; each carries its denominator
(`2 of 63`); each notch names **what it costs** beneath it and **what clears it** — because T18 proves
nothing in this product currently says either.

And the thing that makes it this tab's and nobody else's, and the claim it draws:

> ### ⛔ **Your own pip is on the rail, and the rail runs both ways.**
>
> For sixty-one of sixty-three members the pip rests **before the first notch** and reads
> **"You are not on it."** That one sentence is the entire difference between a moderation console and a
> surface a person can bear to open on the worst day of their working year.
>
> And the connectors point **in both directions**, because every notch has an exit — a cap lifts, a
> restriction clears, a flag is answered. **Nothing else in this product draws a way back from a
> sanction, and nothing else in any product I opened this round does either.** A ladder that only goes up
> is a threat. A rail that goes both ways is a rule.

The draw is `pathLength` (`motion://docs/react/react-svg-animation`, verbatim above), `gentle` 0.58s from
`motion.theme.ts:65`, **no token with overshoot**, and ⛔ **at rest the rail is whole, every notch shows
its real count, and the pip is already in its true place** — the animation only decides how it arrives.

---

## TWO DECISIONS OF MY OWN

### 1 · Visual / motion — **the connector draws only between OCCUPIED notches, and the pip settles last**

**What:** the rail's stroke terminates at the furthest rung anybody is standing on —
`removed.length ? 4 : restricted.length ? 3 : cappedMembers.size ? 2 : ringMembers.size ? 1 : 0` — so a
clean platform draws a short rail and a punitive one draws a long one. The four connectors draw in
escalation order, `stagger.relaxed` apart; **the viewer's own pip arrives after all four**, so the last
thing that moves on the object is the reader's own position on it.
**Source:** `pathLength`, `motion://docs/react/react-svg-animation`, in the repo as `@keyframes draw-line`
(`globals.css:771`) with that provenance already recorded. Timing `gentle` (`motion.theme.ts:65`).
**Bound to:** the furthest escalation rung currently occupied, recomputed per render.
**Reversed by:** removing `.draw-line` from the `<line>` and the `--delay` from the pip. ⛔ At rest the rail
is already whole, every notch already carries its real count and the pip is already placed, so removing
the animation removes nothing readable — standing rule 1 holds either way.

### 2 · Functional — **every sanction carries its exit, as a field, not as a sentence**

**What:** `Restriction` and `RateLimitHit` gain two fields — **`lifts`** (a date, when it ends by itself)
and **`clears`** (`{ what, href }`, the act that ends it sooner) — and no sanction may be written without
at least one of them. `dvolkov`'s card stops reading *"Restricted 3 Aug · Three non-delivery reports
inside one window"* and starts reading *"Restricted 3 Aug · lifts 2 Oct, or sooner when the three held
bricks are delivered and ticked · 1 of 3 done."* The rail's notches inherit it: each names what clears it.
**Why it belongs here and nowhere else:** measured, **0 of 1 restricted members carry an end date or a
clearing condition, and the type has no field for either** (T18), while `MANIFEST.tsv:65` sells *"one
appeal inside a stated window"* and the window is stated nowhere. This product's entire argument is that a
job closes when **both** sides tick — a platform whose closing act is mutual cannot let its sanctions be
the one thing with no counterparty and no end.
**Source of the pattern:** Instagram's suspension notice, refero `378ad476` / flow **891** step 1, opened:
**"180 days left to appeal or we'll permanently disable your account"** — the only line on that screen
that is about the future rather than the past, and the reason it is bearable to read.
**Bound to:** the existence of `Member.restricted` and `RateLimitHit`. A sanction with neither field set
is a build error, not a render-time fallback — **a refusal names its own clause** (standing rule 7).
**Reversed by:** dropping both fields from `types.ts`; the cards fall back to `from` + `reason`, which is
exactly today's output, and nothing else in the tree reads them.

---

## PROPOSED — shared

**Every item below is in a file `ROUTES.md` lists as read by more than one tab. I propose; the
co-ordinating pass decides once.** Round two's shared items 1 (`.label`) is **done**; items 2, 3, 4, 5, 6,
7, 8 and 9 are **all still open** — I re-verified each and do not restate them. These are new.

1. ⛔ **`src/components/ActBtn.tsx` / `src/components/prim.tsx` — `File it` measures 3.31:1.**
   White on `--color-brand #ff4d2e` is **3.31:1** against a 4.5 requirement at 14px/600. This is the
   primary action colour of the entire product, so it is not a `/trust` fault — it is on every `tone="brand"`
   button on every route. Two ways out, and the pass should pick one for everybody: raise the fill to
   `--color-brand-deep` on text-bearing buttons, or take the label to `16px/650`, which reaches 3.0 as
   large text only at 18.66px — so the fill is the honest fix.

2. ⛔ **`src/components/Doorway.tsx` — the eyebrow and the kicker fail on every doctrine head.**
   `Trust` = **4.25:1** and `read from the record, live` = **3.12:1**, both white-on-`hue.solid`. The kicker
   is `rgba(255,255,255,.78)` — a **transparent copy of the primary ink**, which `SYSTEM-9` §② forbids by
   name (*"never a transparent copy of the primary… a washed-out string cannot be contrast-checked"*).
   `shape="doctrine"` is on five tabs, so this is five failures, not one.

3. ⛔ **`src/lib/content.ts:583` — a report's `subject` must agree with its `subjectKind`.**
   Measured: 29 of 34 reports are about a room, message, brick or verification, and **all 34 name a person
   as the subject**. Pick the subject from the right population per kind, or collapse the kind to `member`.
   Eleven reports also claim `restricted`/`removed` outcomes that no member record reflects (T9) — the seed
   should write the member's sanction when it writes the report state, or not claim the state.

4. ⛔ **`src/lib/escalation.ts` — the ring detector belongs here, not in a page.**
   `RING_SHARE` and the whole computation live in `src/app/trust/page.tsx:57–77`, so
   `MANIFEST.tsv:61`'s *"the mark lands on both walls"* is false: `/record/junia` renders **0** mentions of
   it (driven and counted). Export `ringsIn(APPROVALS)` and `ringMarkFor(handle)` from `escalation.ts`,
   and let `prim.tsx:98`'s `MemberName` carry it — which is also where round two's shared item 3
   (`restricted` gets no mark) has to land. One change closes both.

5. ⛔ **`src/lib/types.ts` — `Restriction` and `RateLimitHit` need `lifts` and `clears`.** Invention 2. It
   is a type change, so it is the co-ordinating pass's, and `/record/[handle]` and `/premium` both want it.

6. ⛔ **`MANIFEST.tsv:22` still says a dispute is *"routed to a named arbitrator"*.** `escalation.ts:5–19`
   says there is no third party. Round two filed the seed half (`Meridian`); this is the documentation half
   and it is what a reader checks the build against. **Both must change in the same commit or the product
   contradicts its own manifest in the file that exists to prevent that.**

7. ⛔ **`src/components/draw.tsx:337` — `Columns` has no keyboard or touch path.** `onPointerEnter` only.
   On a phone its readout is unreachable, which is most of its information. Read by `/trust`, `/record`,
   `/money`, `/wire`. Minimum: make each column a `<button>` with `aria-pressed`, and print the label
   under the bar in full at narrow widths instead of clipping it (measured 77→38 here).

8. ⛔ **`src/components/Shell.tsx` — the rail's count badges clip at 1440.** `27` (My Work) and `25`
   (Inbox) measure `scrollWidth 31` in `clientWidth 20`. Two digits do not fit the badge. Every route.

9. ⛔ **`SYSTEM-9.md` §④ — write round two's rule, it is still unwritten.** Proposed wording, unchanged:
   *"A surface whose subject is loss, refusal, restriction or failure uses `snap`, `ui` and `gentle` only.
   `lively` and `motion://examples/react/confetti` may not appear on it."* Twenty-two agents will otherwise
   each decide for themselves whether a frozen dispute deserves a bounce.

10. ⛔ **A note on method, for the co-ordinating pass.** The shared Playwright MCP browser is being driven
    by all twenty-two agents at once — my first navigation to `/trust` returned `/analyst`'s DOM, and a
    contrast pass that samples `elementsFromPoint` while an element is below the fold produces grounds that
    do not exist on the page (it gave me 52 fictional failures against a true 5). **Both are silent.** Any
    round-three finding whose evidence is a screenshot or a contrast ratio should be re-checked against a
    private context before it is acted on.
