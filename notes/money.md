# money — round 2

Tab `money` · routes `/money`, `/money/[view]` with seven views (`owed · owing · held · settled ·
assets · cascade · pending`). Read at 1440×900 and 390×844 on the running dev server, plus the library
driven directly through `jiti` so every figure below is the real computed value and not a reading off a
screenshot.

⛔ **The constraint held throughout: Pantara is outside the flow of funds.** Nothing below proposes a
balance, a wallet, a withdrawal, a payout button or a figure the platform could move. Everything
proposed reads contracts it cannot reach and states what they say. Where a proposal adds an ACT, the act
sends a message to the other party — it never moves money.

---

## MEASURED

### Page sizes

| route | 1440×900 | 390×844 |
|---|---|---|
| `/money` | **5,573px** — 6.2 viewports | **9,139px** — 10.8 viewports |
| `/money/settled` | 2,082px | 4,864px |
| `/money/pending` | 2,049px | 2,215px |
| `/money/held` | 1,402px | 3,060px |
| `/money/owed` | 1,354px | 3,060px |
| `/money/owing` | 1,008px | 2,008px |
| `/money/assets` | **900px** — does not fill the viewport | 1,684px |
| `/money/cascade` | **900px** — 280px of content, then 250px of blank paper | 882px |

- No console errors and no page-level horizontal scroll on any of the eight routes at either width.
- The "overflow" hits at 390 are all inside `LayerRail`'s own `overflow-x:auto` scroller. `LayerRail.tsx:13`
  centres the active pill on mount and it works — measured, `/money/assets` at 390 arrives with the rail
  scrolled 409px. **Not a fault.**

### Controls

**63 interactive elements on `/money`. 62 are links. One is a button: "Produce the export."**
No input, no filter, no sort, no date control, no toggle, no act, nowhere in the tab. Money is currently
a document you read, not a place you do anything.

The three Unwound cards (`page.tsx:317-327`) are the only rows in the whole tab with **no destination at
all** — no link, no brick code, no counterparty, no date.

### Radii rendered on `/money` at 1440

`14px ×53 · 9999px ×48 · 10px ×36 · 2px ×31 · 1.5px ×16 · 20px ×11 · 40px ×1 · 3px ×1 · 5px ×1`

All strays are under 24px so `walk` rule 16 passes. The grammar break is semantic, not numeric — see
BROKEN 23.

### Every figure the tab states, computed

```
positionOf("ines")   owed 895,420 · owing 1,315,760 · held 1,403,300 · settled −66,340 · net −486,680
timingOf("ines")     held 692,700 · released 358,780 · outstanding 689,520 · upfront 68,700
                     owingHeld 1,780,400   ← computed, never rendered
                     owingOutstanding 574,560 ← computed, never rendered
upfrontMarket()      12 jobs · 75,835 upfront · 5,866,740 total · share 0.01293 (renders as "1%")
cascadeOf(CP-0143)   total 660,600 → holder 643,486 (97.4%) · platform 17,114 (2.59%)
deferredPositions    13 rows, 855,890 total
unwindings           3 rows · disputeHolds 2 rows
exportRows           153 settlement rows · 23 counterparties with release rows
```

**Ten distinct top-level money totals are stated on one page**, plus a per-asset grid of 24 more, plus
a stack-bar legend of 6 more. A new user cannot say which adds to which, and the page never says.

### The data behind the tab that the tab does not render

`SETTLEMENTS` holds **153 rows for `ines`, spanning 2023-08-05 → 2026-10-05 across 34 months** —
109 holds, 38 releases, 6 refunds, each with `at`, `from`, `to`, `asset`, `gbp`, `frozenPrice`
(`types.ts:373`). `NOW` is 2026-09-12.

**Not one date from that set appears anywhere in the Money tab.** The only date rendered on `/money` is
"since 30 May 26" inside a dispute card. A tab about money has no time axis at all — no history, no
when, no next.

### Empty paper

`.money-grid` (`page.tsx:233`) at 1440 measures **1300 × 1588**. Its two children measure
**697 × 298** (The cascade) and **581 × 1588** (Still to come / Frozen / Unwound).

> **697 × 1,290 px of blank paper — 899,000 px², about 16% of the whole 1440 page, in one solid
> rectangle.** At 1100 it is 513 × 1,273. It only collapses under the `max-width:1000px` rule at
> `page.tsx:345`, so every laptop sees it.

---

## BROKEN

⚑ **The fault class first, because the brief names it and it is still here in three places.**

---

### 1 · "Outstanding £690k" and the eight jobs behind it, which come to £136,500

`src/lib/money.ts:220` · `src/app/money/page.tsx:124` and `:135-150`

```ts
if (m.outstanding > 0 && b.state !== "settled") {
  t.exposure.push({ brick: b, gbp: m.outstanding, days: ... });
}
```

`t.outstanding` counts every job; `t.exposure` excludes `settled` ones. The screen puts them 120px
apart and reconciles nothing.

**Reproduce:** open `/money` at 1440, scroll to "When it moves". Read **Outstanding £690k · promised,
with nothing locked behind it**. Immediately below: **"8 jobs where nothing is locked behind the
promise."** Sum the eight: `35,100 + 31,800 + 25,000 + 17,600 + 10,000 + 8,800 + 5,700 + 2,500 =
£136,500`. **The itemisation accounts for 20% of the figure it itemises.** The other £553k sits in
settled-state jobs the filter drops.

### 2 · Two figures that both claim "money that actually moved"

`page.tsx:53` — `{ k: "settled", label: "Settled", why: "Actually moved, netted both ways" }` → **−£66.3k**
`page.tsx:123` — `{ k: "Released", note: "has actually moved to you" }` → **£359k**

Not the same word, the same *claim*, on one screen, differing by £425k, with no note. Round eight
reconciled "held" in a note at `page.tsx:118-122`; this pair was missed. `settled` is a **net** and
`released` is a **gross**, and the page never says so.

### 3 · The cascade states one number and prints another, under a caption that denies it

`src/lib/money.ts:57-61` declares `doer: 0.94, platform: 0.025`. `money.ts:74-75` then renormalises:

```ts
const sum = segs.reduce((s, x) => s + x.share, 0);
for (const s of segs) { s.share = s.share / sum; s.gbp = Math.round(total * s.share); }
```

0.94 / 0.965 = **97.4%**. 0.025 / 0.965 = **2.6%**. The caption directly under it
(`page.tsx:259`, `[view]/page.tsx:172`) reads **"Fixed shares, not a computation."** It is a computation,
and it is a computation that hides a stale constant: the missing 3.5% is the verifier share round three
removed. The comment at `money.ts:54-56` says the verifier's cut "now stays with the person who did the
work" — but `CASCADE.doer` was never raised from 0.94 to 0.975, so the renormaliser is papering over it.

**Reproduce:** `/money/cascade` at 1440 → `£643ₖ / 97.4%` and `£17.1ₖ / 2.6%` under "The shares are
constants."

Also dead: `money.ts:68` `const doerShare = ...` is computed and never used; `money.ts:72`'s
`subBrick` branch never fires because the auto-selected brick CP-0143 has no `splitWith`.

### 4 · Every "Still to come" bar draws its own opposite

`page.tsx:271` and `[view]/page.tsx:186`:
```ts
const pct = d.part.vesting && d.monthsLeft !== null
  ? (d.part.vesting.months - d.monthsLeft) / d.part.vesting.months : 0;   // fraction VESTED
...
<Deplete elapsed={pct * 100} total={100} hue={KIND_HUE[d.part.kind]} />
```
`draw.tsx:203`: `const p = Math.max(0, Math.min(1, 1 - elapsed / Math.max(1, total)));` — `Deplete`
draws the **remaining** fraction. So the bar renders `1 − vested`. And for every milestone part `pct`
is `0`, so the bar renders **100%**.

**Reproduce:** `/money/pending` at 1440. Row 2, "Equity £157ₖ · 3.92% on a £6.3m post", caption
**"Cliff not reached — 12 months to go"**, bar **full width**. Row 3, "Convertible £37.2ₖ · On: Next
priced round", bar **full width**. Row 5, "Revenue share £17.5ₖ · On: First fee accrual", bar **full
width**. A reader sees four completed bars beside four captions saying nothing has happened.

`Deplete` is also the wrong component semantically: its own comment (`draw.tsx:204-207`) says it is a
deadline draining toward the day it bites. Vesting is the opposite motion.

### 5 · A raw enum printed as prose

`page.tsx:304` · `[view]/page.tsx:219`
```tsx
{dispute.state === "decided" ? `Decided ${date(dispute.decidedAt!)} — ${dispute.outcome}`
                             : `${dispute.state} since ${date(dispute.at)}`}
```
`dispute.state` is `"evidence"`. The card renders **"evidence since 30 May 26."** Both open disputes
render it. `walk` rule 15 cannot catch it because it is a template, not a literal.

### 6 · "Cash is one of eight things", beside the figure 6

`[view]/page.tsx:37` sets the title; `:76` sets the figure from `assets.length`. `/money/assets` reads
**"Cash is one of eight things" … "6 · kinds in your position."** A stranger counts the six cards and
concludes the headline is wrong. The headline is talking about the schema; the figure is talking about
this member. Neither says which.

### 7 · The "Paid in what" bar and the cards under it disagree

`page.tsx:210` · `[view]/page.tsx:122`
```ts
const v = Math.abs(p.byAsset[a].settled) + p.byAsset[a].owed + p.byAsset[a].held;
```
`owing` is silently dropped, and `|settled|` folds money that went **out** into a bar titled *paid in
what*. Measured: the legend says **Equity £1.5m**; the Equity card directly below shows
`owed £568ₖ · owing £1.12m · held £860ₖ · settled £66.3ₖ`, none of which is £1.5m and whose sum is
£2.61m. **Cash £833ₖ** in the legend includes **£148k of cash that Ines paid out**. No total is stated
anywhere, so the bar has no denominator (SYSTEM-9 §⑤ rule 3).

### 8 · "held" is painted two different colours on one page, and one of them means "open"

`page.tsx:52` → `hue: "var(--color-open)"` = Steel `#5f7392`, the state colour that means
**"Nobody holds it"** (`palette.ts:25`).
`page.tsx:122` → `hue: "var(--color-held)"` = Persimmon `#ff4d2e`.

Both labelled *held*, 400px apart, in the band and in the tile strip. SYSTEM-9 §② — "the twelve domain
hues mean one thing" — applies to state hues with the same force.

### 9 · Confirm green is spent on an asset kind

`page.tsx:25` · `[view]/page.tsx:26` — `cash: "var(--color-verified)"`.

SYSTEM-9 §② is explicit: *"Confirm green means one thing — both parties ticked. It is never a general
success colour and never an accent."* On `/money` the same green paints the "Both ticked" seals in the
exposure panel **and** the cash segment of the asset bar, 900px apart.

### 10 · Six domain hues are spent on asset kinds

`page.tsx:25-28` maps `equity → --color-d-fe`, `token → --color-d-it`, `convertible → --color-d-rs`,
`revenue-share → --color-d-tk`, `introduction → --color-d-ds`, `shelf-space → --color-d-gr`,
`guarantee → --color-d-cm`. On `/money` the FE-domain violet marks the job "Cut bundle by 140kB"
**and** the equity bar, both visible in one screen. SYSTEM-9 §②: *"A hue is never spent on decoration."*

### 11 · Four identical cards; three scroll, one navigates — and it navigates to the wrong place

`page.tsx:98-100`
```tsx
pools={figures.filter((f) => f.k !== "settled").map((f) => ({ ...f, href: `#${f.k}` }))}
```
`MoneyMap.tsx:35` gives the fourth `href: "/money/cascade"`.

Measured hrefs on the four pool cards: `#owed`, `#owing`, `#held`, **`/money/cascade`**. Three anchor
down the page; the fourth leaves it — and `/money/settled` exists and is the obvious destination.
Worse, the Doorway's `ways` 400px above carry the identical four labels and identical four figures and
go to `/money/owed|owing|held|settled`. **Eight controls, two behaviours, no visual difference.**

### 12 · 697 × 1,290 px of empty paper

`page.tsx:233` — `gridTemplateColumns: "minmax(0,1.2fr) minmax(0,1fr)"` with `alignItems:"start"`, left
cell holding one 298px section and right cell holding 1,588px of stacked sections. Measured above.

### 13 · The rail promises 18 rows and the page shows 11

`[view]/page.tsx:66` counts `deferred.length + disputes.length + unwound.length` = 13 + 2 + 3 = 18 and
paints it on the "Still to come" pill and in the LayerHead ("18 · rows with a date or a hold").
`[view]/page.tsx:185` renders `deferred.slice(0, 6)` and `:232` renders `unwound.slice(0, 4)`, with **no
"and N more"** — the four position sections do have one (`page.tsx:196-198`), this does not.

Also on the same rail: "Owed to you 19 / You owe 11 / Held 19 / Settled 31" are **jobs**, "Paid in what
6" are **asset kinds**, "The cascade 2" are **bar segments**, "Still to come 18" are **rows**. Four units
in one row of identical pills.

### 14 · "The export" produces no file, and shows 18 of 23 counterparties

`Export.tsx:66` — `perParty.slice(0, 18)`. Measured: 23 counterparties have release rows. No "and 5
more". Measured in the DOM after opening: `document.querySelectorAll('a[download]').length === 0`.
A control called **"Produce the export"** produces a table and stops. Per BRIEF-9 Lens 4 —
*"if a chain of functionality is started we should go through with it"* — this is the clearest broken
chain in the tab.

At rest (closed) the section states nothing at all: a heading and a button, no count, no total, no
period, no denominator.

### 15 · The Unwound cards are unopenable and unidentifiable

`page.tsx:313-330`. Three cards, each `StateMark + £figure + the same sentence`. No brick code, no
counterparty, no date — although `unwindings()` returns `at` (`money.ts:87`) and it is used only for
sorting. Two of the three render byte-identical prose. Nothing links anywhere.

### 16 · `days` is computed for every exposure row, never rendered, and would read `0` if it were

`money.ts:221` — `days: Math.max(0, Math.round((b.deadline - NOW) / DAY))`. Every one of the eight
exposure bricks is in state `verified`, so every deadline is in the past and every value clamps to **0**.
The row renders `BrickRow`, whose deadline cell (`brick.tsx:286`) prints `"—"` for verified/settled
bricks. So the panel headed *"What you are carrying unpaid"* never says how long you have been carrying
it — which is the only thing that makes "carrying" mean anything.

The same rows carry a green **"Both ticked"** seal and a `"—"` deadline while the panel above says
*"nothing is locked behind the promise"*. A reader sees eight finished, confirmed jobs described as
promises.

### 17 · Three computed fields with no reader

- `money.ts:224` — `t.owingHeld` (**£1,780,400**) and `t.owingOutstanding` (£574,560). Never rendered.
  `owingHeld` is larger than `p.held` (£1.40m), so shipping it without a note would be BROKEN 1 again.
- `money.ts:122-130` — `exportRows().byAsset`. `Export.tsx:25` destructures it and never uses it.
- `money.ts:68` — `doerShare`.

### 18 · `/money/owed` shows "Settled" seals inside "Delivered, not yet released"

`money.ts:38` routes settled-but-unreleased parts into `owed`. The result at `/money/owed`: the top two
cards carry a green **Settled** seal under a head reading **"Delivered, not yet released"**, with the
line "Settled but this component has not moved". Three different states inside one bucket
(Settled / Both ticked / Delivered) with no grouping.

Compounding it: **78% of "Owed to you £895k" cannot be released at all.** Measured overlap between
`linesFor("ines").owed` and `deferredPositions("ines")` by brick code: **£701,320 of £895,420**. The
single largest, CP-0143 at **£550,500** (61% of the headline), is an equity warrant whose own row on the
same page says *"Cliff not reached — 7 months to go."* "Owed to you · Delivered, not yet released" is
not a true description of it.

### 19 · Raw durations and easings, written at the desk

`motion.theme.ts` names five transitions and SYSTEM-9 §④ says resolve by name. These do not:

- `MoneyMap.tsx:46` — `transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1], delay: i * 0.08 }}`
  (`gentle` is 0.58 with that exact ease; the stagger scale is `{tight: .026, base: .045, relaxed: .09}`)
- `MoneyMap.tsx:86` — `const t0 = performance.now(), dur = 700;` with a hand-rolled
  `1 - Math.pow(1 - k, 3)` easing. A raw duration **and** a raw curve, for a figure — the one mechanism
  SYSTEM-9 §④ assigns to `AnimateNumber`.
- `Export.tsx:51` — `{ duration: reduced ? 0 : 0.32, ease: [0.4, 0, 0.2, 1] }` (`ui` is 0.26).

### 20 · The section called "When it moves" is the only one that does not move

`page.tsx:129` passes `compact` to `SpringNum`. `draw.tsx:87-100` routes non-compact figures through
`AnimateNumber` and **compact figures to a static string**; and `draw.tsx:43` skips the first render for
both. These four server-rendered constants never change, so all four are permanently static — while the
`MoneyMap` 200px above counts up through a hand-rolled rAF. Two number components, two behaviours, one
screen.

### 21 · "1%" is 1.29%, and its denominator is never shown

`page.tsx:158` — `{Math.round(mkt.share * 100)}%`. Real value **0.012926**. The sentence is
*"£75,835 across the whole open market, which is 1% of everything committed and unclaimed"* — and
"everything committed and unclaimed" (**£5,866,740**) is never printed. SYSTEM-9 §⑤ rule 3.

### 22 · The cascade's second segment renders as a dot

`page.tsx:238` — `<StackBar height={26} radius="var(--r-xs)" .../>`. `draw.tsx:181` applies the same
10px radius to a 26px-tall segment that is 2.6% of ~1,270px ≈ 33px wide, so it renders as a lozenge
detached from the bar. It reads as a bullet, not as a share.

### 23 · The radius grammar, semantically

`page.tsx:80` renders the three head links ("Paid in what", "The cascade", "Still to come") at
`borderRadius: 10`. SYSTEM-9's grammar: **9999px means you can act on this; 10px means a control
surface.** These are links, directly beside four `ways` that *are* pills carrying the same kind of
destination. Two silhouettes for one kind of thing, in one head. (`Layer.tsx:52` does the same with the
sibling pills, so the fix is shared.)

### 24 · Money and Premium hold the identical ground

`palette.ts:56` — `money: DOMAIN_HUE.CP` = `{#c79a18, #f8f0d9, #775c0e}`
`palette.ts:68` — `premium: { solid:"#c79a18", room:"#f8f0d9", deep:"#775c0e", name:"Gold" }`

SYSTEM-9 §③ says the ground is the **one** free variable per tab. Two tabs currently hold the same one.
Compounding: CP is also a domain hue, so every CP job on `/money` (four of the six largest) wears the
room's own colour as its domain mark. Queued below as a shared change.

### 25 · Dead imports

`page.tsx:7-12` imports `Chip, Refusal, Fig, Seal, Room, Consideration, Columns, Area, Stagger,
StaggerItem, SETTLEMENTS, MEMBER_BY_HANDLE, exportRows` — every one appears exactly once in the file,
on its own import line. `[view]/page.tsx:5-10` repeats the same list plus `SpringNum`.

### 26 · A settlement row dated after `NOW`

`SETTLEMENTS` contains a `release` row dated **2026-10-05**; `NOW` is **2026-09-12**. Harmless today
because nothing renders `at` — it becomes visible the moment the statement proposed below lands. Flagged
so it is fixed in the same pass, not discovered by it.

---

## PROPOSED

Two boundaries first, so nothing below is misread.

> ⛔ **`DESIGN.md` rejects "hairline-rule tables as the default structure" and "the ledger metaphor".**
> Nothing below makes the tab a table. Odin's Crow's statement line is taken for **two objects only** —
> the cascade and the export — because those two *are* documents, the way the Clerk is a document. The
> rest of the tab stays in rooms, cards and drawn figures.
>
> ⛔ **§T — build from the reference FURTHEST from what this product already looks like.** Money today
> is a pale gold room over a four-column grid of white cards with stacked bars. The three references
> opened are a **dark statement page with a threshold rail** (Twitch), a **Sankey with a grouped
> date-stamped ledger beneath it** (Monarch) and a **single-card invoice document** (Kitchen.co). Their
> composition and rhythm are taken. None of their colour is.

---

### P1 · GIVE MONEY A TIME AXIS — `/money/statement`

**Why:** 153 real rows spanning 34 months sit behind this tab and not one date is rendered. A member's
actual question is not "what are my four positions", it is **"what happened, and what happens next."**
This is the single biggest absence and it needs no new data.

**Take from:** Monarch Money cash-flow, refero screen `46f74bb4-8a6f-49ee-8cd5-e7aa1708067a`
(opened full). Its transaction list groups by date with a **right-aligned subtotal on the group header**
(`September 16, 2025 … $7,630.00`), each row carrying icon · name · category chip · account chip ·
coloured dot · signed amount · chevron. Its right rail is a compact key/value **Summary** —
`Total transactions 12 · Largest transaction $8,000.00 · Average $1,675.83 · Total spending $20,110.00 ·
First transaction Sep 1, 2025 · Last transaction Sep 16, 2025` — closed by **Download CSV**.

And the statement-month selector from Twitch payouts, refero `05d6ae98-468f-441f-8b94-9572ec8c6f46`
(opened full): a `Statement Month [ July 2026 ▾ ]` control with the period's total set at display size
to its left, and the period's lines to its right.

**Shape, in Pantara's language:**

```
[ room, gold ]   Every hold and every release
                 153 rows · 5 Aug 23 to 12 Sep 26        ← denominator, per §⑤ rule 3
                 [ Sep 2026 ▾ ]  ← month select; the room's figure is that month's net

── 12 Sep 26 ─────────────────────────────── +£68,100
   ⬤ release   CP-0115  Priced round participation   Theo Brennan-Wallace   equity   +£68,100
── 28 Aug 26 ─────────────────────────────── −£54,800
   ⬤ hold      PR-0143  Rebalance job                 Tarek Mansour          cash    −£54,800
```

Rows already carry everything needed: `SettlementRow{ id, brick, kind, at, from, to, part, gbp, asset,
frozenPrice }` (`types.ts:373`). `kind` is the coloured dot — `hold` persimmon, `release` confirm green,
`refund` mute — and this is the **one** place confirm green is correct, because a release is both
parties having ticked.

`frozenPrice` is on every row and is rendered nowhere in the product; on a non-cash row the statement
should read `equity · £68,100 at the price frozen 14 Mar 26`, which is the sentence a real member needs
at tax time.

**Reachability:** the statement becomes the eighth sibling in `LayerBar`, and the Doorway's `aside`
gains it. Its count is `153`, in rows, and the LayerBar's mixed units get fixed at the same time (see
"PROPOSED — shared").

---

### P2 · THE CASCADE AS A STATEMENT, AND WITH THE CONSTANT FIXED

**Why:** it is a two-segment bar and a dot today (BROKEN 22), permanently pinned to one auto-chosen job
out of **33** with no way to choose another, and the shares it prints are not the shares it declares
(BROKEN 3).

**Take from:** Twitch payouts (`05d6ae98`, opened) — the `Revenue Breakdown → Deductions → Estimated
Net Balance` stack: a gross line at body weight, indented negative deduction lines beneath it, then a
ruled total at heading size, then the plain-English caveat paragraph, then `Last updated July 11, 2026`.
Plus Kitchen.co's invoice (`d8832153-3fa4-4e49-aae1-e7a832a88140`, opened): the reference id as a quiet
micro line, **the total at display size with the Download control on its own baseline to the right**,
`Due on …` beneath, a two-column label/value block, then `label × qty ……… right-aligned amount` line
items closed by `Amount due` in weight rather than a rule.

**The fix to the arithmetic, `src/lib/money.ts:57-77`, exactly:**

```ts
/* Round three removed third-party verification. The verifier's 3.5% was never
   re-assigned, and the renormaliser below hid that by inflating both remaining
   shares — which is why the screen said 97.4% under the words "fixed shares".
   The shares are now stated so that they sum to one, and nothing is normalised. */
export const CASCADE = {
  doer: 0.975,       /* was 0.94 + the verifier's 0.035, which the comment already said stayed here */
  subBrick: 0.05,    /* taken out of the doer's share where the brick was split  */
  platform: 0.025,
};

export function cascadeOf(b: Brick): CascadeSegment[] {
  const total = b.consideration.reduce((s, x) => s + x.gbp, 0);
  const split = !!b.splitWith;
  const segs: CascadeSegment[] = [
    { label: "The holder", share: CASCADE.doer - (split ? CASCADE.subBrick : 0), gbp: 0,
      to: b.holder, link: b.holder ? `/record/${b.holder}` : null,
      why: "The party who did the work and delivered against the criteria." },
  ];
  if (split) segs.push({ label: "Sub-brick holder", share: CASCADE.subBrick, gbp: 0,
    to: b.splitWith!, link: `/record/${b.splitWith}`,
    why: "Both names are written to the record; consideration splits with it." });
  segs.push({ label: "Platform", share: CASCADE.platform, gbp: 0, to: null, link: null,
    why: "Pantara's own share. It is billed to the issuer, never withheld from escrow." });
  /* ⛔ NO RENORMALISATION. The shares sum to one by construction; if they ever
     do not, that is a bug to see, not one to divide away. */
  for (const s of segs) s.gbp = Math.round(total * s.share);
  return segs;
}
```

Then `97.4%` becomes `97.5%`, `2.6%` becomes `2.5%`, and *"Fixed shares, not a computation"* is true.
Delete the dead `doerShare` at `:68` in the same edit.

**And make it choosable.** 33 settled jobs qualify. The cascade view gets a job select above the
statement — same `[ CP-0143 ▾ ]` control as the statement month — so "where one settlement went" is a
question you can ask of any settlement instead of a fact about one.

**And carry the constraint in the copy.** The platform line's `why` should read *"billed to the issuer,
never withheld from escrow"* rather than the current *"it is billed, not withheld from escrow"*, because
the current line invites the reading that Pantara could have withheld it.

---

### P3 · REPLACE THE FOUR-RECTANGLE BAND WITH A REAL FLOW

**Why:** `MoneyMap.tsx` says in its own header comment that it is *"the Flows canvas turned ninety
degrees … the same ports-and-path grammar"*. It is not. It is four flat rectangles in a row with no
path between them (`MoneyMap.tsx:40-54`). There is nothing to follow, so the section called "Where it
all is" cannot answer where anything went.

**Take from:** Monarch's Sankey (`46f74bb4`, opened full). Mechanisms, precisely:
- one tall saturated source bar on the left — *everything in play*;
- ribbons at low opacity, node bars at full saturation;
- **every node carries its amount AND its share** inline — `Housing $11,000.00 (54.7%)`;
- the leaf column right-aligned with its own labels, so the eye reads source → group → destination;
- and directly beneath it, the date-grouped ledger, so the picture and the rows are one object.

**In Pantara:** source = everything in play (£3.55m, magnitude); three states out — owed, owing, held —
and then each state's ribbons to its top jobs, with the tail collapsed into "and 13 more". Settled comes
out of the source as a fourth ribbon **and is labelled a net**, which fixes half of BROKEN 2 by making
the category difference visible rather than verbal.

**Motion:** ribbons draw with `pathLength` — `motion://docs/react/react-svg-animation` — off **one**
`useTime` driver (`motion://docs/react/react-use-time`), per SYSTEM-9 §④ rule 3, because the ribbon
count scales with job count. At rest every ribbon is fully drawn and every node carries its true figure.

**Readout on hover:** Motion+'s `Cursor` is installed and unused in this product. Its real signature,
from `node_modules/motion-plus/dist/react-entry.d.ts:12-19`:

```ts
declare function Cursor({ follow, center, offset, spring, magnetic, matchTextSize,
  children, style, ...props }: CursorProps & HTMLMotionProps<"div">): react.ReactPortal | null;
type CursorProps = { follow?: boolean; center?: Point; offset?: Point;
  spring?: false | SpringOptions; magnetic?: boolean | Partial<MagneticOptions>;
  matchTextSize?: boolean };
```

A ribbon under the pointer names its job, its amount and its share in the cursor. Nothing of it exists
at rest; the diagram is complete before the pointer arrives (`draw.tsx:219-227` already states this rule
for `Area` — the same rule, the same wording).

---

### P4 · "WHEN IT MOVES" AS A RULED STRIP AND A THRESHOLD RAIL

**Why:** four tiles each carrying a label, a figure and a two-line prose note (`page.tsx:127-131`) is
1,100px of chatter for four numbers, and the notes are where BROKEN 1 and 2 hide.

**Take from:** Monarch's top strip (`46f74bb4`, opened) — four figures in one ruled strip, no cards,
hairlines between, **figure above and a micro uppercase label below**, sign carried in colour:

```
   $0.00          $20,110.00        -$20,110.00         0%
   TOTAL INCOME   TOTAL EXPENSES    TOTAL NET INCOME    SAVINGS RATE
```

and Twitch's threshold rail (`05d6ae98`, opened) — `Current Progress  $0.00 / $50.00` with an
`IN PROGRESS` badge over a thin full-width rail. **A figure carrying its denominator, drawn.**

**In Pantara:** one strip of four — `Released £359k / Held £693k / Outstanding £690k / Up front £68.7k`
— figure over micro label, hairlines between, no prose. Under it **one rail**, which is the honest
version of the whole section:

```
of the £1.74m you are due
├──────────── £359k released ────────────┼───── £693k locked ─────┼── £690k with nothing behind it ──┤
                                                                   ↑ this is your exposure
```

That single rail carries all four figures **and their denominator**, and it makes the relationship
between them visible instead of asserted in four separate notes. BROKEN 1 and 2 stop being possible to
write, because the parts have to sum to the whole to be drawn.

**Motion:** `AnimateNumber` on each figure. It is installed (`motion-plus/react`) and `draw.tsx:87-100`
already routes non-compact figures through it. **Give these four the non-compact branch** — `£692,700`
is the right precision for a statement anyway, and it fixes BROKEN 20 without touching `fmt.ts`:

```tsx
<SpringNum value={x.v} prefix="£" size={30} weight={800} display tone={x.hue} />
{/* no `compact` — draw.tsx routes it through Motion+'s AnimateNumber,
    motion://docs/react/react-animate-number, and a statement wants the real digits */}
```

---

### P5 · STOP RENDERING THE SAME GRID FOUR TIMES

**Why:** `page.tsx:166-202` renders the identical card grid four times, then `/money/[view]` renders the
same grid a fifth, sixth, seventh and eighth time with the same rows. `/money` is 5,573px and 3,600px of
it is one component repeated. This is precisely *"certain tabs are repetitive"*.

**Replace with one list and a state filter.** The four position headings become four filter pills above
a single list — `layout` on the list so rows move rather than teleport
(`motion://examples/react/shared-layout-animation`, the `layoutId` pattern; `DESIGN.md` already names
`layout` on filter and sort as the product's list behaviour). Then `/money/owed` is that list with the
pill pre-selected, not a fifth copy of a grid, and `/money` loses about 2,400px.

**Keep** the "and N more behind this figure" line — it is one of the better things on the page — and
**add** it to `/money/pending`, which has none (BROKEN 13).

---

### P6 · COLOUR: TAKE THE STATE AND DOMAIN HUES BACK OFF THE ASSET KINDS

`KIND_HUE` (`page.tsx:24-28`, duplicated at `[view]/page.tsx:25-29`) spends confirm green plus six
domain hues on asset kinds. Both are reserved by SYSTEM-9 §②.

Asset kind is a **category with no domain and no state**, so it should not borrow either vocabulary.
Proposed: one gold ramp derived from the tab's own ground — `money`'s `solid #c79a18` stepped in
lightness — so the asset bar reads as *one quantity in several kinds* rather than as eight unrelated
things, which is what it actually is. That also removes the accidental rainbow that makes the "Paid in
what" bar the loudest object on a page whose loudest object should be the exposure.

The four position figures also need reassigning: `held` must use `--color-held`, not `--color-open`
(BROKEN 8); `owing` currently uses `--color-disputed` (`page.tsx:51`) which collides with the Frozen
section's crimson on the same page — owing is not a dispute.

The ramp itself belongs in `palette.ts`, so it is queued below rather than proposed here.

---

### P7 · DELETE THE TWO-COLUMN GRID

`page.tsx:233`. One column at every width. The cascade becomes a full-width statement (P2); Still to
come / Frozen / Unwound become full-width bands. 899,000 px² of paper returns to the page, and the
lower third stops looking like a rendering failure.

While there: **move the "Where the money actually sits" panel** (`page.tsx:336-343`) out of the
basement. At 5,299px it is the last thing on the page and the single most important sentence in the tab
— it is the whole non-custodial claim. It belongs immediately under the Doorway, where "held in escrow
£1.40m" is first stated, because that figure is exactly the one a reader would otherwise misread.

---

### P8 · FINISH THE EXPORT

Three things, all small:

1. **Make it a file.** Kitchen.co (`d8832153`, opened) puts `↓ Download` on the same baseline as the
   total it produces, not at the foot of a table. A `Blob` + `URL.createObjectURL` CSV is four lines and
   needs no dependency. ⚑ **The download helper is shared** — Consensus and Record want it too — so it
   is queued below rather than written here.
2. **Show all 23 counterparties**, or say "and 5 more". `Export.tsx:66`.
3. **State it at rest.** Closed, the section should read
   `The export · 38 release rows · 23 counterparties · 5 Aug 23 to 12 Sep 26`. Monarch's Summary rail
   does exactly this and it is what makes a closed control worth pressing.

---

### P9 · THE SMALLER ONES, WITH THEIR EDITS

| what | file:line | fix |
|---|---|---|
| raw enum in prose | `page.tsx:304`, `[view]/page.tsx:219` | `DISPUTE_STATE_LABEL[dispute.state]` — the state names are already written for humans in `palette.ts:38-47`'s pattern; add the equivalent for disputes |
| "eight things" vs "6" | `[view]/page.tsx:37, 76` | title `"Cash is one of eight things"`, figure label `"of eight kinds, in your position"` — then 6 has a denominator |
| asset bar has no total | `page.tsx:208-212` | pass `total` to `StackBar` and print it; include `owing` or rename the section "What you are owed and owe, by kind" |
| "1%" | `page.tsx:158` | `1.3%`, and print `£5.87m` as the denominator |
| cascade dot | `page.tsx:238` | clamp in `StackBar`: `borderRadius: min(radius, height/2, width/2)` — queued below, it is shared |
| `Deplete` inverted | `page.tsx:283`, `[view]/page.tsx:198` | a forward-progress sibling; queued below |
| unwound rows dead | `page.tsx:313-330` | wrap in `<Link href={`/brick/${u.brick.code}`}>`, render `u.brick.code`, the counterparty and `date(u.at)` |
| pool card goes to the cascade | `MoneyMap.tsx:35` | `href: "/money/settled"` |
| dead imports | `page.tsx:7-12`, `[view]/page.tsx:5-10` | delete 13 and 14 symbols respectively |
| raw timings | `MoneyMap.tsx:46, 86`, `Export.tsx:51` | resolve `gentle` / `ui` and the stagger scale by name from `motion.theme.ts` |
| future-dated settlement | `seed.ts` | a `release` row at 2026-10-05 against `NOW` 2026-09-12 |

---

## REFERENCES

### Refero — styles

| id | what it is | what it supplies |
|---|---|---|
| `b5596342-d1be-41fa-b436-87e70c9cb073` | **Odin's Crow** — "minimalist ledger, sharp lines". **Full style pulled.** | The **statement line** — label left, value right, hierarchy by weight and scale rather than by a box; long horizontal rules as the primary structural device; a single oversized display figure at −0.05em tracking; 40px section gap, 20px element gap. Taken for the cascade and the export only. ⛔ **Not taken:** its bone/carbon palette, its 0px radius (Pantara's radius grammar wins), its single-typeface rule. |
| `f72e18d0-98f4-4e88-9754-5426589564ea` | Open Collective — "clean fintech editorial, spacious white canvas, tidy rows and compact data blocks" | Cross-check that a money surface can be spacious and still dense in information. Not built from. |
| `6decdeda-d57d-4a00-afb4-9da5042c3227` | Sequence — "calm architectural blueprint, evenly spaced content bands flowing vertically" | The one-column band rhythm behind P7. Not built from. |
| `654d0238-…` / `99be9294-…` | Spotify · Album Colors | SYSTEM-9's own two. Inherited, not re-derived. |

### Refero — screens, **all four opened at full size**

| id | what it is | what it supplies |
|---|---|---|
| `05d6ae98-468f-441f-8b94-9572ec8c6f46` | **Twitch · creator payouts** | ① the **threshold rail** — `Current Progress $0.00 / $50.00` with a status badge over a thin rail: a figure carrying its denominator, drawn → **P4**. ② the **Revenue Breakdown → Deductions → Estimated Net Balance** stack, each deduction signed and indented, total at heading size → **P2**. ③ `Statement Month [July 2026 ▾]` with the period total at display size beside its lines → **P1**. ④ `Last updated July 11, 2026` on a computed figure — Money's four positions are computed at read time and say nothing about when. ⑤ `PAYABLE STATUS / ON HOLD — your payout is on hold. Please verify your identity`: a status block that names the blocker **and** the act → the model for **Invention 2**. |
| `46f74bb4-8a6f-49ee-8cd5-e7aa1708067a` | **Monarch Money · cash flow** | ① the four-figure **ruled strip**, figure over micro-uppercase label, sign in colour → **P4**. ② the **Sankey**: one source bar, low-opacity ribbons, saturated nodes, **every node carrying amount AND share inline** → **P3**. ③ the **date-grouped ledger** with a right-aligned subtotal on each group header → **P1**. ④ the **Summary rail** — six key/value lines closed by `Download CSV`, naming first and last transaction dates → **P1** and **P8**. ⛔ Not taken: its beige-and-pastel palette, its right-rail layout. |
| `0cdb4618-f523-461b-b891-560e8148b22c` | **Runey · expenses** | The transaction row grammar — mark · name · quiet sub-label · date · kind chip · signed amount · overflow — and the month group header carrying its own subtotal (`May 2026 … −$192`) → **P1**. Also the four KPI tiles each carrying a delta chip, which is what Money's positions lack: they state a level and never a change. |
| `d8832153-3fa4-4e49-aae1-e7a832a88140` | **Kitchen.co · invoice** | The **document** composition: reference id as a quiet micro line, the total at display size with **`↓ Download` on its own baseline to the right**, `Due on …` beneath, a two-column label/value block, line items as `label ……… amount` closed by `Amount due` in weight rather than a rule → **P2** and **P8**. |

Found and read as metadata, not opened, listed so the next round does not re-search them:
`1138f59b` and `59971ea8` (Monarch's Sankey download modal and its colour-theme picker),
`5b7eef4c` (Equals — dates × balance × cash-flow columns beside a bar chart),
`893e3882` (Wise dashboard), `ef7a16ff` (Kickstarter fee-breakdown calculator),
`981bbd36` (Patreon payouts + tax documents tabs).

### Refero — flows (`platform: "web"`)

| id | what it is | what it supplies |
|---|---|---|
| **1952** | Square · merchant onboarding, 38 screens. Step 13 **"Choose payout frequency"**, step 14 "Payout option selected". | Payment **timing** presented as a first-class choice with its consequence shown on selection. Money states four timings (`blocks.ts:144`) and lets a member choose none of them. |
| **7385** | PayPal · set preferred payment method, 4 screens: overview → modal → select → success → Done. | The four-step shape for any preference the Money tab would let a member set, including the explicit success step before returning. |

⚑ Flow search for "escrow release" and "milestone payment" returns nothing close in the corpus; the two
above are the honest nearest. Reported rather than padded.

### Motion+

⛔ **I could not read the `motion://` source.** `mcp__motion-plus__search-motion-source` returned the
URIs below, but **`ReadMcpResourceTool` is not in this agent's toolset** — I searched for it through
`ToolSearch` with `select:ReadMcpResourceTool`, then with the keyword queries `read mcp resource uri` and
`+Resource read motion`, and it is not exposed. Resolving a `motion://` URI needs it. I did **not** fill
the gap from taste: instead I read the **real installed source** in
`node_modules/motion-plus@2.12.0`, which is the same code those examples import, and every API signature
quoted above is copied from it rather than remembered.

URIs found, for the implementing pass to resolve:

| URI | what it is for here |
|---|---|
| `motion://docs/react/react-animate-number` | the four "When it moves" figures and every statement total → **P4** |
| `motion://examples/react/number-counter` (MotionScore **A**) | `AnimateNumber` + `LayoutGroup`, the counter pattern |
| `motion://examples/react/number-formatting` (**A**) | currency and rounding options — the branch `draw.tsx:76-85` says Intl cannot produce Pantara's `£62.4m`; worth re-checking against this before accepting the limitation |
| `motion://examples/react/number-trend` (**A**) | `trend` prop — digits spin **up** for a release and **down** for a hold. SYSTEM-9 §④ rule 2: direction carries information |
| `motion://examples/react/line-graph` (**B**) | `AnimateNumber` + `Cursor` driving a live annotation — the readout on the flow → **P3**. Already cited in `draw.tsx:48` |
| `motion://docs/react/react-svg-animation` | `pathLength` for the Sankey ribbons → **P3** |
| `motion://docs/react/react-use-time` | one driver for many ribbons, per SYSTEM-9 §④ rule 3 |
| `motion://examples/react/shared-layout-animation` (**B**) | `layoutId` for the position filter → **P5** |
| `motion://examples/react/exit-animation` (**S**) | already correctly used at `Export.tsx:11-17` |
| `motion://ui/react/stats-counters` · `motion://ui/react/stats-live-panel` | Motion UI sections: tabular animated figures, and a panel with a **path-drawn sparkline** beside a trend delta. ⚑ A tab agent may not run `npx shadcn add @motion/…` — **naming these for the co-ordinating pass**, `stats-live-panel` for the statement's month sparkline |

Real source read locally, quoted above and usable directly:

```
node_modules/motion-plus/dist/react-entry.d.ts:70-108   AnimateNumber + AnimateNumberProps
  · children: number | bigint | string
  · locales?: Intl.LocalesArgument
  · format?: Omit<Intl.NumberFormatOptions,"notation"> & { notation?: ... }
  · transition?: ComponentProps<typeof MotionConfig>["transition"]
  · prefix?: string  suffix?: string
  · trend?: number | ((oldValue, newValue) => number)
      1 = always spin up · -1 = always spin down · 0/undefined = shortest path

node_modules/motion-plus/dist/react-entry.d.ts:12-19    Cursor + CursorProps
node_modules/motion-plus/dist/react-entry.d.ts:541      the full export list:
  AnimateNumber, AnimateText, Carousel, Cursor, ScrambleText, Ticker, Typewriter,
  useCarousel, useCursorIsInView, useCursorState, useCurtains, useMagneticPull,
  usePointerPosition, useTicker, useTickerItem
```

Of those, **`Cursor`, `AnimateText`, `Typewriter`, `useMagneticPull` and `usePointerPosition` are
installed and used nowhere in the product.** `Cursor` is the one this tab wants.

Named transitions to resolve from `motion.theme.ts` rather than writing numbers: `snap` 0.14 ·
`ui` 0.26 · `gentle` 0.58 · `lively` 0.24 · `ambient` 1.9; stagger `{tight .026, base .045,
relaxed .09}`; travel `{hover 3, enter 12, section 34}`.

---

## SIGNATURE

# THE LOCK LINE

**One horizontal line per quantity, drawn in two materials: the part that is actually locked in a
contract is SOLID; the part that is only promised is an OUTLINE.**

Nothing else in this product distinguishes *money that exists in escrow* from *money somebody has
written down*. That distinction is the entire subject of the Money tab, it is the thing the
non-custodial model makes true, and today it is carried only by prose — "promised, with nothing locked
behind it" — in 12px grey at `page.tsx:130`.

It works at three scales, which is what makes it a signature rather than a chart:

```
page scale     ████████████████████████░░░░░░░░░░░░░░░░░   of £1.74m due to you:
               └── £693k locked ────┘└── £690k promised ──┘   £359k has already moved

position       ███████████░░░░░░░░░░   Held in escrow £1.40m — £1.40m of it locked
               ░░░░░░░░░░░░░░░░░░░░░   Owed to you £895k — none of it locked

job row        ██████░░░░   TK-0318  £35.1k   nothing behind it
               ██████████   CP-0129  £157k    locked
```

- **Solid** = `escrow.locked` is true on the part (`blocks.ts:168`). **Outline** = it is not.
- The outline is a 1.5px stroke of the same hue on the sunk ground — no new colour, no new radius, no
  new token. It obeys the radius grammar as a control surface.
- At rest it is complete: both segments at their true widths, both figures at their true values.
- It replaces `MoneyMap`'s four detached rectangles, `Deplete`'s inverted vesting bars, and the prose
  note that carries BROKEN 1 — one object instead of three broken ones.
- **It cannot be drawn without the parts summing to the whole**, which is the structural reason
  BROKEN 1, 2 and 7 stop being writable once it exists.
- And it cannot be mistaken for another tab: the Race has rungs, the Market has cut corners, the
  Consensus has a cartogram. Nothing else in Pantara draws the same quantity in two materials.

---

## TWO INVENTIONS

### ① VISUAL / MOTION — **the lock travelling the line**

**What:** when a hold lands on a job, the solid segment **grows left-to-right over the outlined
segment** and the figure beside it spins **up**; when a release happens, the solid segment shrinks
left-to-right off the end and the figure spins **down**. A refund reverses right-to-left, because the
money goes back the way it came.

**Why it is not decoration:** it would read differently reversed. Direction encodes which of the three
settlement kinds happened — the exact test SYSTEM-9 §④ rule 2 sets. Today the tab has three kinds of
row (`hold · release · refund`, 109 / 38 / 6 of them) and no visual difference between them anywhere.

**Sourced, not invented:** the grow is `globals.css:733` `@keyframes grow-x` with
`transform-origin: left center`, already in the product and already exempt from the count rule. The
figure is `AnimateNumber`'s `trend` prop — real signature quoted above from
`react-entry.d.ts:89-107`, `trend={1}` up and `trend={-1}` down. The resolved transition is `lively`
(`motion.theme.ts`), which SYSTEM-9 §④ reserves for *"a figure the record moved"* — this is literally
that, and it is the only token allowed to overshoot.

**Bound to:** a `SettlementRow` whose `at` is inside the statement period being viewed — so it fires on
the statement (P1) and on arrival at a job row whose escrow changed, and nowhere else. Bounded count:
one animation per visible row, capped by the list's own page size, never by data volume.

**Reversed by:** deleting the `locked` prop from `<LockLine>`. The bar then renders as one solid width —
the current behaviour, unchanged — and every figure keeps its resting value, because the resting value
was never the animation's start value.

### ② FUNCTIONAL — **THE NEXT MOVE, and the two acts under it**

**What is missing:** the tab tells a member they are carrying £690k with nothing behind it, and offers
them **nothing to do about it**. 62 links and one button, and the button opens a table. Every chain this
tab starts — you are exposed · this is confirmed and unreleased · this dispute is in evidence — ends in
a figure.

**The invention, three pieces, all from data already computed:**

**(a) One sentence at the top of the tab, above everything.**

> **The next thing to move is £35,100, and it is waiting on Ines Okonkwo-Barreto to release it.**
> Then £31,800 on TK-0710. Nothing else has a date.

Every input exists: `linesFor()` gives the `verified`-and-unreleased rows; `deferredPositions()` gives
cliff and vesting months, so a real date is computable for each; `disputeHolds()` gives what is frozen.
Sorted by soonest. This is the question a member opens the tab to ask, and the tab currently answers
every question except that one. Modelled on Twitch's `PAYABLE STATUS / ON HOLD — please verify your
identity`: name the blocker **and** the act, in the same block.

**(b) "Ask for release"** — on every row in state `verified` with an unreleased part. 19 rows qualify
today. It opens the Inbox composer pre-filled with the job code, the confirmed date and the amount, and
writes a row to both records. **It does not move money and cannot** — releasing is a decision only the
issuer takes, which `[view]/page.tsx:34` already says in words and then gives nobody a way to ask for.

**(c) "Ask them to lock it"** — on every row with `outstanding > 0` and no escrow. Same mechanism,
different sentence: it asks the issuer to place the consideration in escrow. This is the act that
matches the tab's own most alarming figure, and it is the only honest response to it from a platform
that holds no client money — **you cannot make them lock it; you can ask, on the record, with a date.**

**Why it is the right chain:** BRIEF-9 Lens 4 — *"if a chain of functionality is started we should go
through with it, and if it leads to another logical piece of functionality, add it after."* The chain
is: exposure figure → the jobs behind it → an act on each → a row in the Inbox → a row in both records →
and the next round of the same figure is smaller. Every step already has a surface; only the act is
missing.

**Bound to:** `state === "verified" && part.released !== true` for (b); `jobMoney(b).outstanding > 0 &&
!b.escrow?.locked` for (c). Both conditions are already computed in `blocks.ts:158-171`.

**Reversed by:** removing the two `<ActBtn>`s. Every row stays a link to its job, exactly as now.

---

## PROPOSED — shared

**Queued for the co-ordinating pass. No file below was touched.**

| # | file | change | why it cannot be done inside the tab |
|---|---|---|---|
| 1 | `src/lib/palette.ts:56, 68` | **`money` and `premium` hold the identical Gold `{#c79a18, #f8f0d9, #775c0e}`.** SYSTEM-9 §③ makes the ground the one free variable per tab; two tabs cannot share it. Money should keep gold (it is the capital hue and the tab is about capital) and Premium should take a hue nothing else holds — the pattern `make`, `seo`, `flows`, `analyst` and `trust` already follow. ⚑ Also worth deciding: `money`'s ground being `DOMAIN_HUE.CP` means every CP job on the page wears the room's own colour. | read by 22 tabs |
| 2 | `src/lib/palette.ts` | **Add an `ASSET_HUE` ramp.** Asset kind is a category with no domain and no state and currently borrows both — confirm green for cash, six domain hues for the rest (`money/page.tsx:24-28`). A lightness ramp off one hue reads as *one quantity in several kinds*, which is what it is. Money, the Market and the job page all colour asset kinds by hand today. | palette is shared; three surfaces would drift |
| 3 | `src/components/draw.tsx:202-216` | **`Deplete` has no forward-progress sibling**, so Money renders vesting as its own complement (BROKEN 4). Either add `<Deplete remaining={…}>` / `<Fill elapsed={…}>`, or a `Vest` that draws what has accrued. Its hue ladder (held → amber → crimson) is a *deadline* ladder and is wrong for vesting in any case. | read by 18 tabs |
| 4 | `src/components/draw.tsx:177-184` | **`StackBar` renders a segment narrower than its own radius as a detached lozenge** (BROKEN 22). Clamp: `borderRadius: min(radius, height/2, width/2)`. Any bar with a small final share hits this. | read by 18 tabs |
| 5 | `src/components/prim.tsx` | **A `<Stat>` primitive** — figure above, micro-uppercase label below, hairline-separated strip, sign in colour (Monarch, refero `46f74bb4`). Money, Home, My Work and My Record each hand-roll this arrangement with different sizes. | 21 tabs read `prim.tsx` |
| 6 | `src/components/prim.tsx` | **`<Money>` cannot carry a denominator.** SYSTEM-9 §⑤ rule 3 requires one and Money breaks it three times (BROKEN 7, 21, and the export at rest). An `of={total}` prop that renders `£75,835 of £5.87m · 1.3%` would hold the rule by construction. | same |
| 7 | **new shared helper** | **A CSV download.** `Blob` + `URL.createObjectURL` + a hidden `<a download>`. Money's export produces no file (BROKEN 14); Monarch's reference closes its summary rail with exactly this; `/consensus` and `/record` want it too. | a tab agent must not create a shared component |
| 8 | `src/components/Layer.tsx:59-61` | **`LayerBar` counts mix units.** On Money one row of identical pills carries jobs (19, 11, 19, 31), asset kinds (6), bar segments (2) and rows (18). Either the count carries its unit or non-comparable siblings drop it. | read by 4 tabs, and every one with a `[view]` route has the same shape |
| 9 | `src/components/Layer.tsx:52` · `money/page.tsx:80` | **Interactive elements at `borderRadius: 10`** where SYSTEM-9's grammar says an act is a pill (BROKEN 23). Under the 24px floor so `walk` rule 16 cannot see it. Worth a rule-16 companion that checks *interactive* elements against `--r-pill` regardless of size. | `Layer.tsx` is shared; the walk rule is shared |
| 10 | `src/components/brick.tsx:282-288` | **`BrickRow` has no slot for a row-specific figure.** Money's exposure panel wants `£35,100 outstanding, carried 47 days`; it gets the job's total price and a `"—"` deadline instead (BROKEN 16). A `meta?: ReactNode` override would serve Money, My Work and the Inbox. | read by 10 tabs |
| 11 | `src/lib/money.ts` — **note for the writer, not a shared file** | `t.owingHeld` (£1.78m) and `t.owingOutstanding` (£574k) are computed and unrendered. **Do not simply render them** — `owingHeld` is larger than `p.held` and would reproduce BROKEN 1 on arrival. They belong in a second, clearly-labelled "money you owe" half of the lock line, or deleted. | flagged so it is decided once |
| 12 | `scripts/walk.mjs` | **Nothing machine-checks that two figures with the same name on one route agree.** It is the fault class the brief names, round eight fixed one instance by hand, and this round found three more. A rule that collects `[data-figure]` grouped by nearest label and fails on a collision would have caught all four. `SpringNum`'s display branch (`draw.tsx:66`) drops `data-figure`, so that needs fixing first. | `walk` is the shared check |

---

⚑ **Nothing in this file was written to a source file, no install was run, no commit was made and the
dev server on 3300 was not touched.** Every figure quoted is either measured from the rendered page at
1440 and 390 or computed from `src/lib/` directly.
