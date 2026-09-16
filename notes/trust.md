# trust — round 2

**Route:** `/trust` · **Owns:** `src/app/trust/page.tsx` (one file) · **Hue:** `SURFACE_HUE.trust` Flare
`#e0402b / #fde6e2 / #8a2519` (`src/lib/palette.ts:70`).
Read at 1440×900 and 390×844 against the live server on 3300, with Playwright. Every number below is
measured, not estimated.

⛔ **SOURCE OUTAGE, STATED PLAINLY (BRIEF-9 §④.1b).** `ReadMcpResourceTool` is **not available in this
environment**. I called `ToolSearch` twice — `select:ReadMcpResourceTool` ("No matching deferred tools
found") and a keyword search for "read mcp resource uri" (returned firecrawl/playwright/WebFetch, not
the resource reader). So I could not resolve `motion://…` URIs to raw source. The Motion+ MCP
(`search-motion-source`) **does** work and returned the resource URIs, which are cited below. For actual
code I fell back to two sources that are real and checkable: (1) `motion.dev/docs/react-svg-animation`
fetched verbatim via WebFetch, and (2) this repo's own already-sourced CSS equivalents in
`src/app/globals.css`, each of which carries its `motion://` provenance in a comment. **I invented no
timing, no easing and no curve.** Refero MCP was fully reachable; all ids below were opened.

---

## MEASURED

### At 1440×900
| | |
|---|---|
| page height | **3,191px** |
| `<button>` elements on the whole page | **3** — and two are chrome: the rail's `⌘K All 20` and one 0×0 element. **The tab has exactly ONE control: `File it`** (`page.tsx:231`), at y=1,036 |
| links | 30 (3 are same-page anchors; 24 are `/record/*` and `/brick/*`; `/premium` ×2) |
| `Panel` cards | 21 |
| `box-shadow` | **0** ✅ |
| elements below 0.05 opacity at rest | **0** ✅ |
| console errors / page errors | **0** ✅ |
| words of body copy | 696 |
| animated elements | 26, **all CSS** (`rise` ×9, `grow-y` ×17). The only JS motion on the tab is `ActBtn`'s `AnimatePresence` and one `AnimateNumber` |
| section tops | `#reports` 805 · `#frozen` 1,489 · `#restricted` 2,558. Anchors work; `scrollMarginTop: 76` is honoured (measured `frozenTop: 76` after clicking `#frozen`) |
| H1 | 77.76px Archivo ✅ · H2 ×3 at 27px Inter |

**Radii.** Every token radius is correct and in grammar: `9999px` ×22, `20px` ×12, `14px` ×18,
`10px` ×13, `40px` ×1. Non-token radii found, as SYSTEM-9 §② asks every tab agent to report:
`3px` ×8 (9×9 and 12×12 marks), `2px` ×9 (the 3×11 chip tick, `prim.tsx:57`), `1.5px` ×6 (5×5 dots),
`5px` ×1 (`kbd.fig` ⌘K, in `Shell`), and `10px 10px 0px 0px` ×4 (the ladder bars, `page.tsx:181`).
**All but the ladder come from shared chrome, not from this tab.**

**Contrast.** **91 text nodes render below 4.5:1.** The worst are not decoration — they are the
tab's headline figures and the human sentences:

| string | fg on bg | size | ratio |
|---|---|---|---|
| `22` (Capped, the ladder) | `#f0a020` on `#fbf9f7` | 26px | **2.05** |
| `!` (the flag glyph, `page.tsx:312`) | `#fff` on `#f0a020` | 12px | **2.15** |
| `Raised by` · `Against` · `Money held` · `Decided by` ×16 | `#8b8291` on `#fce3e9` / `#ddf6ea` | 12px | **3.04** |
| `0` (Flagged, the ladder) | `#ff4d2e` on `#fbf9f7` | 26px | **3.15** |
| the actual words of each report ×5 | `#8b8291` on `#f2eeea` | 12.5px | **3.19** |
| the chart's axis labels ×7 | `#8b8291` on `#fff` | 10.5px | **3.68** |
| `File it` — the tab's only action | `#fff` on `#ff4d2e` | 14px | ~3.3 |

### At 390×844
| | |
|---|---|
| page height | **5,367px** — 68% taller than 1440 for the same content |
| above the fold | the tab title, the doctrine headline, three figures, three anchor rows. **Zero controls** |
| the reason `<select>` | y = **4,028** |
| the free-text `<textarea>` | y = **4,084** |
| the `File it` button | y = **4,205 — 78% of the way down the page** |
| the aside column begins | y = 3,189 (59% down) |
| horizontal overflow | 9 elements clip: three `SPAN` at 77>38, 49>38, 71>38 (the ladder's `26px` figures inside 85px cells) and `SPAN.display` 44>30 |
| ladder cells | four at **85px wide**, heights 127 / 158 / 175 / 193 |

### The ladder's geometry at 1440 (`page.tsx:162–190`)
Bars share a baseline at y=490 ✅ (27 / 44 / 61 / 78px tall, 168px wide each). **The figures do not.**
Cell tops: **377 · 360 · 329 · 311** — a 66px spread, because each cell is `alignContent: "end"` and the
descriptions wrap to 1, 2 and 3 lines. So the four counts — the only thing on the object a reader is
meant to compare — sit on four different lines, descending left to right, while the bars ascend left to
right. Two opposite diagonals crossing. It does not read as a ladder; it reads as noise.

### Interaction pass, recorded
- The `<select>` offers all seven reasons, correctly labelled ✅ (`page.tsx:20–28`).
- I typed *"They took the deposit and stopped replying on the 9th."*, clicked `File it`, and confirmed.
- **After confirming:** the textarea still contains my text · the select still shows my reason · the
  chart still reads `non 7` · `13 reports waiting on a person` is still 13 · **nothing anywhere on the
  page shows the report I just filed.** Screenshot: `scratchpad/shots/trust-file-done.png`.
- `#frozen` contains **0 buttons**. `#reports` contains **0 buttons and 0 links**. `#restricted`
  contains 0 buttons.
- The credits control bottom-left (`189 credits`) is present and unobstructed at both widths and after
  scrolling to the bottom. **His Lens-1 example is fixed on this tab** — confirmed, not assumed.

---

## BROKEN

### B1 · The reciprocal-pair detector can never return anything. `src/app/trust/page.tsx:42–49`
```ts
const k = [v.handle, v.counterparty].sort().join("|");          // always "a|b", a<b
...
.filter(([k, n]) => n >= 2 && pairCount.get(k.split("|").reverse().join("|")) !== undefined)
```
Keys are built from a **sorted** pair, so every key is `"a|b"` with `a < b`. The filter then looks up
`"b|a"`, which is never a key. `pairCount.get(...)` is always `undefined`, `!== undefined` is always
false, `reciprocal` is **always `[]`**.

**Proved, not inferred.** I ran the exact predicate against the real seed
(`node --experimental-strip-types`, importing `src/lib/seed.ts`): 2,499 approval rows, 816 distinct
pairs, **814 of them have ≥2 rows**, and the predicate returns **0**.

**What it puts on screen.** `page.tsx:164` renders `Flagged 0` as the first rung of the escalation
ladder, and `page.tsx:256` renders *"0 pairs currently carry the mark, and it lands on both walls."*
— **directly beside `Two people only ever confirming each other · 5` reports** (`page.tsx:84`) and
**six inches from a member struck through for a "Reciprocal verification ring, upheld on appeal"**
(`content.ts:640`). Three statements about the same mechanism, on one screen, contradicting each other.
This is the tab's own headline constraint failing in public.

**Reproduce:** open `/trust` at 1440, read the right rail beside the report chart.

### B2 · The free text you type is thrown away. `page.tsx:226–231`
The `<select>` and `<textarea>` are uncontrolled and **not connected to anything**. `ActBtn`
(`ActBtn.tsx:64–75`) reads only its own internal `v` state, which is populated only when
`kind === "asks"`. This one is `kind="decides"`, so `commit()` sets `did = done` and **never touches
the textarea or the select**. The tab's founding constraint — *"a report's REASON is a countable enum
and its free text is held separately"* — is rendered as a form that holds neither.
**Reproduce:** type in the box, file, watch the text sit there unconsumed.

### B3 · Confirm green is spent on two things that are not "both parties ticked"
SYSTEM-9 §②: *"Confirm green means one thing — both parties ticked. It is never a general success
colour and never an accent."*
- `page.tsx:111` and `page.tsx:118` paint a **decided dispute** in `STATE_HUE.verified` — room and chip.
  A dispute decided against somebody is the opposite of both parties ticking. Two of the four cards on
  screen are green.
- `ActBtn.tsx:52–57` hardcodes `--color-verified-room` / `--color-verified-deep` for **every** act's
  done-state. On this tab that means filing a report about a person who failed you returns a **green**
  pill. Shared chrome; strongest example lives here.

### B4 · `.label` ignores the room it is standing in. `src/app/globals.css:165–170` (shared)
`Panel` already does the right thing: given a `hue` it computes an opaque `--room-ink-2/3` blend
(`prim.tsx:204–207`) exactly as SYSTEM-9 §② requires. But `.label` hardcodes
`color: var(--color-ink-3)`, so every `<Label>` inside a coloured Panel renders paper-grey on a pink or
green ground. Measured: **16 strings at 3.04:1** on `/trust` alone (`Raised by`, `Against`,
`Money held`, `Decided by`, ×4 dispute cards). `.ink-2`/`.ink-3` at `globals.css:291–292` already use
the correct fallback form; `.label` was missed.

### B5 · The chart's axis labels are the enum split on a hyphen. `page.tsx:32`
```ts
label: r.split("-")[0],
```
renders **`non` · `misrepresented` · `abuse` · `off` · `reciprocal` · `impersonation` · `rate`**.
Three of the seven are meaningless words. `REASON_LABEL` — the correct human string — is defined eleven
lines above and used everywhere except the chart. `Columns`' hover readout (`draw.tsx:338`) shows
`it.label` too, so hovering shows `non` as well, and at 390 there is no hover at all.

### B6 · The highest-count reason has no row. `page.tsx:84`
`.slice(0, 5)` cuts the list after five reasons. `impersonation` is **joint-highest at 7** and
`rate-abuse` at 3 — both are charted and neither is listed. The chart and the list below it disagree
about what the tab is showing.

### B7 · Every report of a reason shows the same sentence. `page.tsx:94`
`n[0].text` takes the first matching report's text, and `content.ts:567–575` gives **every** report of a
reason the same canned string. So the surface presents one constant as if it were a specific person's
account. The constraint says free text is held separately *so it can be read*; nothing on this tab ever
reads a second one.

### B8 · `ADMIN_TRAIL` is imported and never rendered. `page.tsx:8`
The hero promises *"A person decides both, **on an undeletable row**"* (`page.tsx:63`). The 80
undeletable rows are imported on line 8 and dropped. `MANIFEST.tsv:66` marks *"Undeletable
administrative events — **built** — /societies, **/trust**"*. It is not on /trust. The record that the
whole doctrine rests on is one import away and invisible.

### B9 · Eight dead imports and one dead component
`ADMIN_TRAIL`, `BRICKS`, `ME`, `dateLong`, `NOW`, `DAY`, `Refusal`, `StateMark` each appear exactly once
in the file — on their import line. `function Fig` (`page.tsx:318–325`) is defined and never called.

### B10 · `escalation.ts` is never consulted, so the gate is prose. `page.tsx` (no import)
`gateFor(handle, brick)` (`escalation.ts:41–51`) already computes `tierOk`, `contractOk`, `may` and
`missing`. `waitingOn(brick)` (`escalation.ts:63`) already computes whose tick is absent. **/trust
imports neither.** Instead `page.tsx:241–245` writes a paragraph: *"That needs Operator and a signed
contract on the job."* The member is never told whether **they** have either, on **which** job. The most
important rule on the tab is the one thing it refuses to compute — while `/brick/[code]:39` computes it
correctly.

### B11 · Appeal exists in the types, the copy and the MANIFEST, and nowhere on the surface
`Report.state` includes `"appealed"` (`types.ts:504`) and `Dispute.state` includes `"appealed"`
(`types.ts:519`). `page.tsx:143` writes *"One appeal, to a different reviewer."* as a sentence. There is
no appeal control, no appealed state rendered, and `content.ts:597` never generates an appealed dispute.
`MANIFEST.tsv:65` already says it: **`Appeal · partial · no appeal flow is built`** — the only non-built
row on the tab.

### B12 · The tombstone is asserted and never shown. `page.tsx:284–292`
A dark panel says *"A removed message leaves a tombstone naming who removed it."* The tombstone object
is real and lives in `InboxView.tsx:158–167`; the seed has exactly one (`content.ts:365`). On the tab
whose job is to prove removal leaves a mark, the mark is a sentence with no link and no object.

### B13 · Restriction is invisible everywhere except this tab. `prim.tsx:98`
`MemberName` strikes through `m.removed` and does **nothing** for `m.restricted`. The tab's doctrine is
"restriction before removal"; the product carries removal into every surface and carries restriction
into none.

### B14 · Nine elements overflow at 390
Three ladder figures at 26px clip inside 85px cells (77>38, 49>38, 71>38) and `SPAN.display` clips 44>30.
The ladder is a four-across flex row at every width (`page.tsx:161`) with no breakpoint.

### B15 · The 12 blocks cannot be seen, and the caps are not yours
`page.tsx:265–281` renders *"12 blocks in place"* and a stacked bar of platform-wide caps that fired.
Neither is about the viewer. There is no list of who **you** blocked, no unblock, no statement of
whether **you** are capped or when it lifts. `BLOCKED_PAIRS` carries `a`, `b`, `at`, `by`; none is used.

### B16 · Motion is on the wrong figure
The only `AnimateNumber` on the tab (`SpringNum`, `draw.tsx:92`) is spent on *"12 blocks in place"* —
the least consequential figure on the page — and costs **41 digit spans** in the DOM for two digits.
The three figures in the hero (`13 reports waiting`, `£134k frozen`, `1 restricted`) are plain strings
passed to `Doorway`'s `state` prop and never move.

### B17 · The limit is stated after the commitment. `page.tsx:231` vs `page.tsx:235–248`
`File it` sits at y=1,036. *"What it does not do — it does not move money…"* sits **below** it. Threads
puts the same warning **above** the reason list (refero `1e379ea8`), before any choice is made. Here you
commit first and learn the limit afterwards.

### B18 · A third party decides four disputes. `page.tsx:133`, `content.ts:598–604`
Every decided dispute renders *"Decided by **Meridian Counsel LLP**"* — a member law firm
(`seed.ts:124`), not Pantara. `CLAUDE.md` states round three **removed third-party verification
everywhere**, replacing it with both parties ticking plus escalation gated on Operator + a signed
contract, and `ADMIN_TRAIL`'s own removal row is actor **`pantara`** (`content.ts:640`). The disputes
seed contradicts the doctrine the same page is teaching. **Raised**, and the answer I would take: a
decision is attributed to Pantara; if Meridian is Pantara's instructed counsel, the row says so.

### B19 · The doctrine hero is the same object on five tabs
`shape="doctrine"` is used by `/consensus`, `/race`, `/premium`, `/trust` and `/seo`. ROUTES.md already
names `Doorway` *"the biggest single source of tab-to-tab repetition."* /trust's hero passes **no
`actions`** — its three `ways` are same-page anchors, so the head of the tab a person reaches on their
worst day offers three scroll links and no act.

---

## PROPOSED

### The lens-6 answer first, because everything else follows from it

⚑ **The question the brief asks is the right one, and the answer is no. This tab is not designed for
the person it is for.** Measured: the page carries **13 platform-wide reports, 7 platform-wide chart
bars, 4 strangers' disputes, 12 platform-wide blocks, 22 platform-wide caps and a 4-step
platform-wide ladder — and exactly one fact about the viewer: none.** On a phone the only control is
4,205px down. A person who has just been failed by a counterparty is not browsing a moderation
dashboard; they are looking for the one thing they can do.

**The fix is a re-ordering, not a rewrite: the tab opens on YOU, and the statistics move down.**
Nothing is removed (BRIEF-9 §④.3) — the register, the ladder and the caps all stay, and gain the
detail they are missing.

**Composition, band by band, each from a reference furthest from what this product already looks like:**

**Band 1 — "Where you stand"** — from **Nextdoor `account_disabled`** (refero screen
`bd16c5dc-f84a-4e67-80d3-155fb3998ba2`, image opened). Its composition is exactly the worst-day
pattern: *state at display size → the rule quoted in full in a bordered card → "if you believe this is
in error" → **one** pill button → the alternative route.* No statistics anywhere on the page.
Taken here as: the viewer's own position, in one line, in the tab's Flare room — **"Nothing is against
you. One job of yours has money frozen."** — then the two acts (`Report somebody`, `Raise a
disagreement`) as the hero's `actions`, which `Doorway` already supports and this tab already omits.
When the viewer *is* restricted, or *does* have frozen money, the same slot carries
**incident.io**'s alert-panel-as-lead (refero style `3fcc8a86-07e5-4672-a653-756ac3a96750`, full style
opened: *"Alert states are especially prominent, often rendered in pale panels with a warm warning
mark… elevation through contrast, not shadow"*) — **its composition, never its palette, never its 0px
radius, never its Times serif.**

**Band 2 — "What is frozen"** — from **Fernand** (refero screens
`9bfe9127-775b-4fd1-8e2f-9c1100c0ef75` case list — *"thread list with resolution/status and recency,
thin dividers"*; `a428f346-e18e-4a83-aed5-edccb99ca513` case detail — *"narrow rail, wide workspace,
right sidebar for tags and related"*) and **PayPal's dispute journey** (refero flow **7409**, 15 steps,
opened). Disputes become **case rows**, yours pinned first, each carrying the job, the two parties, the
sum, **whose tick is missing** (`waitingOn`, already written) and **the gate as a live fact**
(`gateFor`, already written) instead of a paragraph.

**Band 3 — "The register"** — from **19–86** (refero style `7a8c99db-5ce7-4fa4-b491-8f1fcac18991`, full
style opened). This is the §T pick: monochrome, 0px radius, one light weight, no colour, full-bleed
ruled rows — **as far from Pantara's warm paper, 900-weight Archivo and 40px rooms as the corpus
goes.** What is taken is its *Table Row* component and its rhythm only: *"paddingTop 5px, paddingBottom
8px, border-bottom 1px solid, tabular alignment, simple singular dots as the only icon, full-bleed with
strong internal alignment."* Expressed in Pantara: `--color-line` hairlines, Inter, `--font-mono` dates,
a 5px dot in the event's kind hue, inside one `--r-sm` container. **`ADMIN_TRAIL`'s 80 rows, rendered at
last** — the object the hero's "undeletable row" has been promising. Its palette, its black, its 490px
numeral and its 0px radius are **not** taken.

**The composer** — from **Threads' report modal** (refero screen
`1e379ea8-8719-43f4-b455-01ce806d3464`, image opened; flow **10666**, opened). Its shape: *"header,
then a centred explanatory block stating the limit and the emergency route, THEN a vertical list of
uniformly sized reason rows with right chevrons and thin separators."* Two things taken: the reason list
becomes **full-width rows with a chevron** rather than a native `<select>`, and **the limit moves above
the list** (fixes B17). **Confirmation** — from **PayPal's case-filed screen** (refero
`376d7c36-4034-4b47-a719-8f2e709996b1`, image opened): a mark, *"Your case has been filed"*, **`Case ID:
PP-R-GVB-59164570` in mono**, one sentence on what happens next and where to check it, one pill.
Pantara's version returns a report id, a date, and a link to the row — because a report that leaves no
id is the opposite of "the row is permanent".

---

### The exact code

**P1 · `src/app/globals.css:165–170` — one line, and it fixes 16 strings here and every `<Label>` in a
coloured Panel product-wide.** (shared — queued below)
```css
.label {
  font-size: var(--t-label);
  font-weight: 600;
  letter-spacing: 0.01em;
  color: var(--room-ink-3, var(--color-ink-3));   /* was: var(--color-ink-3) */
}
```
`Panel` already sets `--room-ink-3` to an opaque blend (`prim.tsx:206–207`); `.ink-3` already uses this
exact fallback form (`globals.css:292`). Fixes **B4**.

**P2 · `src/app/trust/page.tsx:42–49` — the ring, computed so it can be true.**
```ts
/* ⛔ A RING IS THE ABSENCE OF A THIRD PARTY, NOT THE PRESENCE OF A SECOND.
   Count JOBS, never ticks: a closed job writes two APPROVALS rows — the
   holder's and the issuer's — so counting rows double-counts every job. And
   the threshold is exclusivity, not volume: 814 of the platform's 816 pairs
   have two or more rows between them, so "two or more" flags the whole market.
   A pair is flagged when they have closed at least RING_MIN jobs together AND
   that pair is every job either of them has closed. */
const RING_MIN = 2;
const jobsWith = new Map<string, Set<string>>();   /* "a|b"  -> brick codes */
const jobsOf = new Map<string, Set<string>>();     /* handle -> brick codes */
const put = (m: Map<string, Set<string>>, k: string, v: string) => {
  if (!m.has(k)) m.set(k, new Set());
  m.get(k)!.add(v);
};
for (const v of APPROVALS) {
  if (!v.counterparty || v.counterparty === v.handle) continue;
  put(jobsWith, [v.handle, v.counterparty].sort().join("|"), v.brick);
  put(jobsOf, v.handle, v.brick);
  put(jobsOf, v.counterparty, v.brick);
}
const reciprocal = [...jobsWith.entries()]
  .map(([k, jobs]) => {
    const [a, b] = k.split("|");
    return { a, b, together: jobs.size, aTotal: jobsOf.get(a)!.size, bTotal: jobsOf.get(b)!.size };
  })
  .filter((p) => p.together >= RING_MIN && p.together === p.aTotal && p.together === p.bTotal)
  .sort((x, z) => z.together - x.together);
```
⚑ **Measured against the real seed, this still returns 0** — no pair in `seed.ts` is anywhere near
exclusive (best share < 0.6). So the fix is two-part: the predicate here, **and one seeded ring in
`content.ts`**, because `content.ts:640` already records a member removed for a ring that the detector
says does not exist. Seeding is shared — queued below. And the empty state must obey SYSTEM-9 §⑤.4
(*a refusal states what is missing*), never a bare `0`:
```tsx
{reciprocal.length === 0
  ? "No pair has closed two jobs with each other and nothing with anybody else. That is what the mark looks for."
  : `${reciprocal.length} ${reciprocal.length === 1 ? "pair carries" : "pairs carry"} the mark, and it lands on both walls.`}
```
Fixes **B1**.

**P3 · `page.tsx:31–35` and `:84` — the chart says what the reasons are, and the list shows all of
them.**
```ts
const byReason = (Object.keys(REASON_LABEL) as ReportReason[]).map((r, i) => ({
  label: REASON_LABEL[r],                                   /* was: r.split("-")[0] */
  value: REPORTS.filter((x) => x.reason === r).length,
  hue: [...][i],
}));
```
and drop `.slice(0, 5)` at `page.tsx:84`. Seven rows, not five. Fixes **B5**, **B6**.

**P4 · `page.tsx:111, 118` — a decided dispute is not two people ticking.**
```tsx
<Panel key={d.id} hue={d.state === "decided" ? STATE_HUE.expired : STATE_HUE.disputed}>
```
`expired`/`returned` Mute `#98a2b3 / #eef0f3 / #5b6472` is the product's existing "over" hue
(`palette.ts:31–32`, `DESIGN.md`: *"expired · returned — Over"*), which is what a decided dispute is.
The **outcome** keeps its own colour on the chip — `released` → verified green is legitimate, because
released money means the work stood; `returned` and `split` are Mute and Crimson. Fixes half of **B3**.

**P5 · `ActBtn.tsx:52–57` — the done-state stops being green.** (shared — queued below)
```tsx
/* ⛔ Confirm green means ONE thing: both parties ticked (SYSTEM-9 §②). An act
   that has been recorded is not that, and on /trust it is the opposite. The
   done-state is the sunk surface with primary ink and the act's own tone as a
   3px rule — the same grammar the chip tick already uses (prim.tsx:57). */
<span style={{
  display: "inline-flex", alignItems: "center", gap: 8, minHeight: 30, padding: "5px 12px",
  borderRadius: "var(--r-pill)", background: "var(--color-sunk)", color: "var(--color-ink)",
  fontSize: 12, fontWeight: 650, maxWidth: "100%",
}}>
  <span aria-hidden style={{ width: 3, height: 11, borderRadius: 2, background: "var(--color-ink-3)", flex: "0 0 auto" }} />
  {did}
</span>
```
Fixes the other half of **B3**.

**P6 · `page.tsx:220–250` — the composer binds to its own inputs, and the limit moves above the list.**
```tsx
"use client";  /* the composer becomes its own client component; the page stays server-rendered */

const [reason, setReason] = React.useState<ReportReason>("non-delivery");
const [text, setText] = React.useState("");
const [filed, setFiled] = React.useState<{ id: string; at: number } | null>(null);
...
/* the limit BEFORE the choice — Threads (refero 1e379ea8) states it above the reason list */
<p>A report is recorded and read by a person. On a pattern it can restrict a member, and then remove
   them. It will not move money and it will not decide who was right about the work.</p>

/* the reason list as rows, not a native select — Threads (refero 1e379ea8) */
{(Object.keys(REASON_LABEL) as ReportReason[]).map((r) => (
  <button key={r} onClick={() => setReason(r)} aria-pressed={r === reason} /* …row, chevron… */>
    {REASON_LABEL[r]}
  </button>
))}

<textarea value={text} onChange={(e) => setText(e.target.value)} /* … */ />
```
and the act commits **both** halves and returns an id:
```tsx
/* ⛔ THE ENUM AND THE PROSE ARE SEPARATE FIELDS AND THEY STAY SEPARATE.
   `reason` is counted; `text` is stored beside it and never parsed. */
const file = () => setFiled({ id: `rep-${REPORTS.length + 1}`, at: Date.now() });
```
with the confirmation carrying **the id in `--font-mono`, the date, and a link to the row** — PayPal's
case-filed screen (refero `376d7c36`). Fixes **B2**, **B17**, and closes the chain BRIEF-9 §Lens 4
demands.

**P7 · The gate, computed rather than described.** Import what already exists:
```ts
import { gateFor, waitingOn, CAPS } from "@/lib/escalation";
import { ME } from "@/lib/seed";
...
const g = gateFor(ME, b);        // escalation.ts:41
const w = waitingOn(b);          // escalation.ts:63
```
and render `g.missing` as the two conditions, each with the thing that clears it — the same shape
`takeRefusals` already uses (`escalation.ts:119–129`: `rule` / `why` / `clears` / `href`):
```tsx
{!g.may && (
  <>
    <Rule ok={g.tierOk} t={`You are on ${g.tier}`} d={g.tierOk ? "Operator or above — this condition is met." : "Escalation needs Operator or above."} href="/premium" />
    <Rule ok={g.contractOk} t="A signed contract on this job" d={g.contractOk ? "Signed — this condition is met." : "No Clerk contract was signed on this job, so there is nothing to arbitrate against."} href="/clerk" />
  </>
)}
```
Fixes **B10**. Nothing new is invented — both functions are already written and already used by
`/brick/[code]:39`.

**P8 · The register.** `ADMIN_TRAIL` rendered as 19–86's ruled rows (refero `7a8c99db`, its *Table Row*:
5px top, 8px bottom, 1px bottom border, tabular alignment, a dot as the only icon), in Pantara's tokens:
```tsx
{ADMIN_TRAIL.slice(0, 24).map((e) => (
  <div key={e.id} style={{
    display: "grid", gridTemplateColumns: "10px 92px minmax(0,1fr) 120px",
    gap: 12, alignItems: "baseline", padding: "5px 0 8px",
    borderBottom: "1px solid var(--color-line)",
  }}>
    <span aria-hidden style={{ width: 5, height: 5, borderRadius: "50%", background: KIND_HUE[e.kind] }} />
    <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{date(e.at)}</span>
    <span style={{ fontSize: 13, lineHeight: 1.45 }}>{e.detail}</span>
    <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{e.scope === "platform" ? "Platform" : "Room"}</span>
  </div>
))}
```
Fixes **B8**, and makes `MANIFEST.tsv:66` true.

**P9 · The ladder, rebuilt as one rail.** Replace the four disconnected bars (`page.tsx:161–190`) with a
single continuous rail carrying four notches. The figures align on **one** baseline; the descriptions
sit under the rail, not above it, so the 66px spread cannot happen. The rail is an SVG line drawn with
`pathLength`, which this repo already has as CSS with its provenance recorded:
```css
/* src/app/globals.css:731 — already sourced from motion://docs/react/react-svg-animation */
@keyframes draw-line { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
```
and the canonical Motion form, fetched verbatim from `motion.dev/docs/react-svg-animation`:
```jsx
<motion.path
  d={d}
  initial={{ pathLength: 0 }}
  animate={{ pathLength: 1 }}
/>
```
⛔ **At rest the rail is whole and every notch carries its real count** (standing rule 1); the draw only
decides how it appears, exactly as `globals.css:245–248` already states for `draw`. Fixes **B14** too:
under 560px the rail turns vertical and the four notches stack, which removes the 85px cells that clip
the 26px figures.

**P10 · Bring the members' own rows back.** `BLOCKED_PAIRS` filtered to the viewer becomes a list with a
counterparty, a date and an `ActBtn kind="decides"` to lift it; `RATE_LIMITS` filtered to the viewer
becomes *"Your posting cap fired on 2 Sep · 40/hour · lifts in 3 hours"*, with the platform totals kept
as a second line rather than the whole panel. `CAPS` (`escalation.ts:106–110`) is the single source for
the number, so /premium and this surface cannot quote two. Fixes **B15**.

**P11 · The tombstone becomes an object.** Render the real one from `content.ts:365` using the shape
`InboxView.tsx:158–167` already has, with a link to the thread, instead of the dark panel's assertion.
Fixes **B12**.

**P12 · Housekeeping.** Delete the eight dead imports and `function Fig` (**B9**); `<select>` moves from
`--r-pill` to `--r-xs` and `<textarea>` from `--r-sm` to `--r-xs` (SYSTEM-9's grammar: 10px is *"a
control surface — an input"*); the ladder's `10px 10px 0 0` disappears with P9.

---

### Motion — and the restraint is a finding, not an omission

⛔ **`lively` is forbidden on this tab, and I would write that into SYSTEM-9.** `motion.theme.ts:66`
defines it as *"the ONLY token that keeps overshoot… for the two events that are genuinely good news."*
**Nothing on /trust is good news.** A report filed, a member restricted, money frozen behind a
disagreement, a removal — a bounce on any of them is the interface being pleased about somebody's worst
day. `motion://examples/react/confetti`, which SYSTEM-9 §④ names for press feedback, must never appear
here either. `/trust` uses `snap` (0.14s) for controls, `ui` (0.26s) for the composer's disclosure and
`gentle` (0.58s) for the rail and the register, and nothing else.

| what moves | when | source |
|---|---|---|
| the escalation rail draws, once, in the direction escalation runs, and **stops at the last occupied notch** | arrival | `motion://docs/react/react-svg-animation` (`pathLength`), already carried as `@keyframes draw-line`, `globals.css:727–731` |
| the reason rows arrive in order | arrival, capped at 8 | `@keyframes rise`, `globals.css:267–271`, sourced there |
| the composer opens and closes | on `File it` | `motion://examples/react/exit-animation` (MotionScore S) — already the source for `ActBtn.tsx:5–13` |
| the frozen total re-settles when a dispute decides | on state change | `motion://docs/react/react-animate-number` · `motion://examples/react/number-counter` (MotionScore A) — already wired at `draw.tsx:92`. **Moved off "12 blocks in place" and onto `£134k frozen`**, which is the figure that matters (fixes **B16**) |
| the composer's remaining characters | on input | `motion://examples/react/characters-remaining` (MotionScore S) |
| the register's rows | never. A ledger that animates is a ledger you distrust | — |

---

## REFERENCES

**Refero — every id below was searched and then OPENED.**

| id | what it is | what it supplies here |
|---|---|---|
| screen `bd16c5dc-f84a-4e67-80d3-155fb3998ba2` | Nextdoor `/account_disabled` — **image opened** | The worst-day composition, and the whole Lens-6 answer: *state at display size → the rule quoted in a bordered card → "if you believe this is in error" → **one** pill → the alternative route.* Zero statistics on the page. Band 1. |
| screen `1e379ea8-8719-43f4-b455-01ce806d3464` · flow **10666** | Threads "Report" modal — **image opened, flow opened** | Reason list as full-width uniform rows with right chevrons and thin separators; **the limit and the emergency route stated ABOVE the list, before any choice.** Fixes B17. Flow 10666 also gives the four-step journey: locate → menu → reason → acknowledgement. |
| flow **7409** · screen `376d7c36-4034-4b47-a719-8f2e709996b1` | PayPal "Open a transaction dispute", 15 steps — **flow opened, confirmation image opened** | The dispute journey Pantara has none of: **start from the transaction, not a blank form** · category → sub-category (a two-level enum keeps reports countable) · optional detail + attachments · **"Seller contact — asked"** (step 10) · review before submit · **confirmation carrying a Case ID**. Source of P6's id-bearing confirmation and of Invention 2. |
| style `3fcc8a86-07e5-4672-a653-756ac3a96750` | incident.io — **full style retrieved** | Alert-panel-as-lead, 40px section gap, text-dominant density, *"elevation through contrast, not shadow"*. **Composition only** — its 0px radius, Times serif, `#ff492c` and `#efefef` are all rejected. |
| style `7a8c99db-5ce7-4fa4-b491-8f1fcac18991` | 19–86 — **full style retrieved** | **The §T pick: the reference furthest from Pantara in the corpus** (achromatic, 0px radius, one 400 weight, full-bleed, no rooms). Its *Table Row* — 5px/8px padding, 1px bottom border, tabular alignment, a plain dot as the only icon — becomes the undeletable register. Its black, its 490px numeral and its 0px radius are **not** taken. |
| screens `9bfe9127-775b-4fd1-8e2f-9c1100c0ef75` · `a428f346-e18e-4a83-aed5-edccb99ca513` | Fernand — *"the calm customer support platform"* | The case-list rhythm (status + recency on thin dividers) and the case-detail three-column split (rail · workspace · related). Band 2. Chosen partly because "calm" is the correct register for this tab. |
| screens `885bb38a-0ee5-4a15-bc16-de66af5e567f` · `bb264a81-dd77-4acb-bef6-ff8f6c7bd685` · `1c303ea0-f3b3-45ac-beeb-0db47617d40e` | Coinbase "Report NFT" · Meta AI report dialog · Xbox report-a-review | Three more reason-list dialogs, triangulating the pattern: every one uses a **list of named reasons**, none uses a native `<select>`. Supporting evidence for P6. |
| flow **4255** (Enode "Reporting an issue") | long-form ticket | Category dropdowns, affected-scope radios, a dashed upload zone, one submit. The evidence-attachment half of P6. |

**Motion+ / Motion — URIs returned by `search-motion-source` and `search-motion-docs`.**
⛔ **`ReadMcpResourceTool` is unavailable here (see the note at the top), so these could not be resolved
to raw source.** Where I paste code it is either verbatim from `motion.dev` via WebFetch or from this
repo's own already-attributed CSS.

| URI | MotionScore | what it supplies |
|---|---|---|
| `motion://docs/react/react-svg-animation` | — | `pathLength`. Verbatim from motion.dev: `<motion.path d={d} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} />`. In-repo equivalent already attributed: `@keyframes draw-line`, `globals.css:727–731`. The escalation rail. |
| `motion://examples/react/path-drawing` | C | The path-draw example the docs demonstrate. Cited; low score, so the CSS form above is preferred. |
| `motion://examples/react/exit-animation` | **S** | The composer's open/close. Already the cited source for `ActBtn.tsx:5–13` and `globals.css:572`. |
| `motion://docs/react/react-animate-number` · `motion://examples/react/number-counter` | A | The frozen total re-settling. Already wired at `draw.tsx:70–96`. |
| `motion://examples/react/characters-remaining` | **S** | The composer's remaining characters. |
| `motion://examples/react/line-graph` | B | Already cited at `draw.tsx:48`; the pattern for annotating a figure in place. |
| `motion://examples/react/confetti` | — | **Named to be REJECTED on this tab.** SYSTEM-9 §④ offers it for press feedback; on a surface about failure it is wrong. |

---

## SIGNATURE

# **The Ladder — one rail, four notches, and your own notch marked.**

Four steps exist in the doctrine and the product draws none of them: **Flagged → Capped → Restricted →
Removed.** Today they are four disconnected bars whose figures sit on four different lines
(measured: 66px apart) with nothing joining them.

The signature is **one continuous rail** — a single SVG line, drawn end to end with `pathLength`,
running left to right at 1440 and top to bottom under 560 — with four notches on it. Each notch carries
its count on a shared baseline, the cost of standing there beneath it, and **the rail stops being drawn
at the last notch anybody is standing on**, so a platform with no removals draws a shorter rail than one
with removals. Direction carries information, which is SYSTEM-9's second motion rule.

And the thing that makes it this tab's and nobody else's: **your own position is marked on it.** For
almost every member the mark sits before the first notch and reads *"You are not on it."* That single
sentence is the entire difference between a moderation console and a surface a person can bear to open.
Nothing else in Pantara is a four-stop escalation rail, and a member would know it from across a room.

---

## TWO INVENTIONS

### 1 · Visual/motion — **the rail draws to the last occupied notch, and stops**
**What:** the escalation rail above. Its drawn length is not decorative: it terminates at
`removed.length ? 4 : restricted.length ? 3 : RATE_LIMITS.length ? 2 : reciprocal.length ? 1 : 0`.
**Source:** `pathLength` — `motion://docs/react/react-svg-animation`, in the repo as `@keyframes
draw-line` (`globals.css:727–731`) with that provenance already recorded. Timing `gentle` 0.58s from
`motion.theme.ts:65`. **No token with overshoot is used, deliberately.**
**Bound to:** the furthest escalation step currently occupied on the platform, recomputed per render.
**Reversed by:** removing the `.draw-line` class from the `<line>`. ⛔ At rest the rail is already whole
and every notch already shows its real count, so removing the animation removes nothing readable.

### 2 · Functional — **"Ask them first", and the tab knows whether you did**
**What:** before a `non-delivery` or `misrepresented-record` report can be filed against a counterparty
on a job, the composer states whether you have asked them on that job, and offers the act that has to
come first — a dated request to the counterparty, written onto the job's own row, visible to both sides.
If you have already asked, it says when, and the report proceeds with that fact attached; if you have
not, filing is still allowed, and the report carries *"asked: no"* so a person reading it knows.
**Why it belongs here and nowhere else:** this product's entire mechanism is that a job closes when
**both** sides tick. A platform whose closing act is mutual cannot let its first escalation step skip
the counterparty. It also converts a meaningful share of reports into resolved jobs before a person
ever has to read one.
**Source of the pattern:** PayPal dispute flow **7409**, step 10 *"Seller contact — asked"* (opened) —
the only step in that 15-step journey that is about the other party rather than the form.
**Bound to:** `reason === "non-delivery" || reason === "misrepresented-record"` **and** a job selected.
Every other reason skips it entirely — you do not ask an impersonator to explain themselves first.
**Reversed by:** deleting the gate block. The reason enum is unchanged, the free text is unchanged, and
the report still files.

---

## PROPOSED — shared

**Nine changes this tab cannot make. Every one is in a file `ROUTES.md` lists as read by more than one
tab.**

1. ⛔ **`src/app/globals.css:169` — `.label` must read the room.**
   `color: var(--room-ink-3, var(--color-ink-3));`. `Panel` (`prim.tsx:206`) and `Room` (`Room.tsx:74`)
   already publish `--room-ink-3` correctly and `.ink-3` (`globals.css:292`) already uses this exact
   fallback. **16 strings on /trust alone sit at 3.04:1 because of one missing fallback**; every
   `<Label>` inside a coloured Panel anywhere in the product has the same fault. Highest value, one line.

2. ⛔ **`src/components/ActBtn.tsx:52–57` — the done-state must stop being confirm green.**
   SYSTEM-9 §② reserves confirm green for "both parties ticked". `ActBtn` currently paints **every**
   act's acknowledgement in `--color-verified-room`/`--color-verified-deep`, on every surface. Filing a
   report about somebody who failed you should not return a green pill. Replacement in **P5**.

3. ⛔ **`src/components/prim.tsx:98` — `MemberName` must mark `restricted` as it marks `removed`.**
   Today `m.removed` gets a line-through and `m.restricted` gets nothing, so a restricted member is
   indistinguishable from anybody else on all 21 other surfaces. The tab's doctrine is *restriction
   before removal*; the product carries only the second half. Proposed: the name keeps its ink and takes
   a 3px `--color-delivered` rule before it — the tick grammar `prim.tsx:57` already uses — with the
   reason as its `title`.

4. ⛔ **`src/lib/content.ts:596–605` — seed one genuine reciprocal ring, and one appealed dispute.**
   Measured: **no pair in the seed is exclusive**, so even a correct detector (P2) prints 0, while
   `content.ts:640` records a member removed for a ring. And `state: i % 3 === 0 ? "decided" : i % 3 === 1
   ? "evidence" : "open"` can never produce `"appealed"`, though `types.ts:519` defines it and
   `page.tsx:143` promises it. Two mechanisms with no object.

5. ⛔ **`SYSTEM-9.md §④ — add a rule: `lively` and `confetti` are forbidden on surfaces about failure.**
   `motion.theme.ts:66` already says `lively` is for *"the two events that are genuinely good news"*.
   That is a per-token statement; it needs to be a per-surface rule, or twenty agents will each decide
   for themselves whether a dispute is worth a bounce. Proposed wording: *"A surface whose subject is
   loss, refusal, restriction or failure uses `snap`, `ui` and `gentle` only. `lively` and
   `motion://examples/react/confetti` may not appear on it."*

6. ⛔ **`src/components/Doorway.tsx` — `shape="doctrine"` is on five tabs** (`/consensus`, `/race`,
   `/premium`, `/trust`, `/seo`), which is the repetition ROUTES.md already names. Not a fault to fix
   inside one tab. Minimum ask from here: **a doctrine door with `actions` should render them at the
   head**, so a tab can offer an act rather than three scroll anchors.

7. ⛔ **`src/components/prim.tsx` — a `Refusal`-shaped primitive for a two-condition gate.**
   `escalation.ts:119–129` already standardises `rule` / `why` / `clears` / `href`, and
   `/brick/[code]`, `/make` and `/trust` all need to render the same Operator-plus-contract gate.
   Three surfaces currently draw it three ways; /trust draws it as a paragraph.

8. ⛔ **Non-token radii in shared chrome.** SYSTEM-9 §② asks every tab agent to report these. On
   `/trust`: `2px` ×9 (`prim.tsx:57`, the 3×11 chip tick — also at `draw.tsx:190`, `brick.tsx:60` and
   nine other files), `3px` ×8 and `1.5px` ×6 (small marks), `5px` ×1 (`kbd.fig` in `Shell`). These are
   ≤12px decorative marks, so the honest resolution is probably **to say so in SYSTEM-9** — *"the radius
   grammar governs elements above 16px; a mark at or below 12px is a shape, not a kind"* — rather than
   to force five tokens onto a 3×11 tick. Decide once, for everybody.

9. ⛔ **`MANIFEST.tsv:66` claims *Undeletable administrative events — built — /societies, /trust***.
   It is not built on /trust (**B8**). P8 makes the claim true; until then the row is wrong.

---

⚑ **One line for the co-ordinating pass, because it is the fastest win on this tab:** items **1** and
**2** above are two small edits in shared files that together fix 16 low-contrast strings and one
mis-signed colour on every surface in the product, and they cost less than an hour.
