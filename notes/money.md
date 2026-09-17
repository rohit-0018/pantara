# money — round 3

Tab `money` · `/money` and `/money/[view]` with seven views (`owed · owing · held · settled · assets ·
cascade · pending`). Every figure below is either read out of the rendered DOM at 1440×900 and 390×844
on the dev server, or computed by driving `src/lib/` directly through `jiti`. Where a number looked
impossible I computed it a second way; both methods are named.

⚑ **Playwright note.** The shared MCP browser tab was being re-navigated by other tab agents mid-run, so
everything here was measured by driving `node_modules/playwright` from my own headless instance against
`http://localhost:3300`. No dev-server restart, no source edit, no install, no commit.

⛔ **The constraint round two set still holds and nothing below breaks it: Pantara is outside the flow of
funds.** No balance, no wallet, no withdrawal, no payout button. Every act proposed sends a message and
writes a row; none of them moves money.

---

## MEASURED

### Routes — all 200, no page-level horizontal scroll at either width, no console or page errors

| route | 1440×900 | 390×844 | links | buttons | inputs |
|---|---|---|---|---|---|
| `/money` | **5,469px** (6.1 vp) | **9,395px** (11.1 vp) | 59 | 3 | 0 |
| `/money/settled` | 2,214 | 5,390 | 53 | 3 | 0 |
| `/money/pending` | 2,046 | 2,212 | 25 | 2 | 0 |
| `/money/owed` | 1,354 | 3,191 | 38 | 2 | 0 |
| `/money/held` | 1,008 | 2,008 | 29 | 2 | 0 |
| `/money/owing` | 900 | 1,745 | 27 | 2 | 0 |
| `/money/assets` | 900 | 1,684 | 18 | 2 | 0 |
| `/money/cascade` | 900 | 882 | 19 | 2 | 0 |

`/money/statement` → **404**. `/money/<anything else>` → 404 (correct).

⚑ **Round two's "does not fill the viewport" is closed and I am not re-filing it.** The 900px routes are
`min-height` plus 80px of foot padding; content ends at y=820 on every one. Measured by walking every
element's `bottom`.

⚑ **`.money-grid` is now one column, 1300px, two stacked children (298px, 978px). Round two's 899,000 px²
of empty paper is gone.** Closed.

**Of the three buttons on `/money`, two are Shell chrome. The tab owns exactly one control: "Produce the
export". Zero inputs, zero selects, zero toggles, zero sorts, zero date pickers, on eight routes.**

### The library, computed (`positionOf` · `timingOf` · `linesFor` · `deferredPositions` · `exportRows`)

```
positionOf("ines")  owed 509,140 · owing 1,197,660 · held 346,200 · settled −530,180 · net −1,218,700
                    p.held = 334,500 holder-side + 11,700 issuer-side, and ONLY on held/disputed jobs
timingOf("ines")    held 616,100 · released 424,060 · outstanding 190,340 · upfront 119,300
                    t.held by job state: held 319,300 · verified 212,900 · delivered 68,700 · disputed 15,200
                    owingHeld 794,700 · owingOutstanding 1,539,440   ← both computed, neither rendered
                    exposure 10 rows, £190,340, days[] = 0,0,0,0,0,0,0,0,0,0
upfrontMarket()     11 jobs of 63 open · £75,110 upfront · £5,529,840 total · share 0.013583
linesFor()          owed 20 · owing 9 · held 11 · settled 35 rows  (75 rows, 10 distinct sentences)
deferredPositions() 12 parts, £345,200
exportRows()        148 rows · 99 holds, 45 releases, 4 refunds · 26 counterparties · 2023-08-05→2026-10-05
cascadeOf(CP-0108)  £618,120 → holder £602,667 (97.5%) · platform £15,453 (2.5%)
byAsset.equity      owing £1,106,200 — 92.4% of the whole "You owe" figure
```

### The exposure list has real ages and the tab shows none of them

`ago()` already exists in `fmt.ts` and already returns the right string. `money.ts` does not import it.

| job | £ | days since deadline | `ago(deadline)` |
|---|---|---|---|
| DS-0969 | 8,800 | **1,002** | `2.7y` |
| FE-0493 | 25,000 | 946 | `2.6y` |
| TK-0570 | 2,520 | 671 | `1.8y` |
| FE-0423 | 10,000 | 570 | `1.6y` |
| TK-0318 | 35,100 | 557 | `1.5y` |
| TK-0710 | 31,800 | 524 | `1.4y` |
| IT-0570 | 2,500 | 425 | `1.2y` |
| CM-0353 | 17,600 | 313 | `10mo` |
| DS-0703 | 5,700 | 175 | `6mo` |
| SC-0143 | 51,320 | 99 | `3mo` |

> **Pound-weighted mean age of the exposure: 466.1 days. Median 557. Range 99 → 1,002.**
> Computed as Σ(gbp × days)/Σ(gbp) = 88,721,900 / 190,340, and checked a second way by hand from the
> ten products above. **The average pound Ines is carrying unpaid has been outstanding one year and
> three months, and no surface in this product can say so.**

### Dates rendered

**Exactly one date appears on the whole 5,469px of `/money`: "12 Apr 26", inside the Frozen dispute
card.** Measured by collecting every leaf node matching a date pattern. 148 settlement rows spanning 34
months, each carrying `at` **and** `frozenPrice` (148/148 have it), and the tab renders one date.

### Radii on `/money` at 1440

`14px ×53 · 9999px ×53 · 10px ×36 · 2px ×31 · 1.5px ×16 · 20px ×10 · 3px ×1 · 5px ×1 · 40px ×1`

No stray above 24px, so `walk` rule 16 passes. The break is semantic — see BROKEN 16.

### Contrast, computed from each element's own composited painted background

Ancestor chain walked and alpha-composited; absolutely-positioned siblings checked. **Five failures, and
four of them are one rule.**

| ratio | need | size/weight | colour | on | y | text |
|---|---|---|---|---|---|---|
| **2.05:1** | 3 | 26px/800 | `#f0a020` `--color-delivered` | `#fbf9f7` | 2073 | `£509k` |
| **2.15:1** | 3 | 28px/750 | `#f0a020` | `#ffffff` | 1298 | `£190k` |
| **2.50:1** | 3 | 26px/800 | `#12b76a` `--color-verified` | `#fbf9f7` | 3016 | `−£530k` |
| **2.62:1** | 3 | 28px/750 | `#12b76a` | `#ffffff` | 1292 | `£424k` |
| **3.31:1** | 4.5 | 14px/600 | `#ffffff` | `#ff4d2e` brand | 528 | `What it is paid in` |

Verified a second way by computing L(#f0a020)=0.472 against L(#fbf9f7)=0.950 → 1.9–2.1:1 by hand.
The first four are `solid` used as **text**; SYSTEM-9 §② says `deep` writes.

### Hit boxes at 390 (40px floor)

`See them` **63×17** · the three aside links (`Paid in what` / `The cascade` / `Still to come`) **34px
tall** · every `LayerBar` pill **32px tall** · `MemberName` 115×24.

### Duplication between the two page files

```
src/app/money/page.tsx            451 non-blank lines
src/app/money/[view]/page.tsx     325 non-blank lines
[view] lines appearing verbatim in page.tsx   261   (80%)
longest identical consecutive run             114 lines
```
The 114-line run is the whole `pending` block — "Still to come", "Frozen", "Unwound" — including both
of round two's fix comments, written out twice.

### What the MoneyMap figure actually does, sampled every 40ms from `domcontentloaded`

```
   4ms   £509k      ← the true value, server-rendered
 510ms   £80.4k     ← it goes BACKWARDS
 551ms   £142k
 636ms   £270k
 807ms   £429k
1104ms   £508k
1147ms   £509k      ← back where it started, 1.14s later
```

---

## BROKEN

⛔ The first two are **incomplete round-two fixes**, filed with fresh arithmetic as the brief asks, not
re-filed faults. Round two found two figures that contradicted each other and wrote reconciling notes.
**Both notes are false.**

---

### 1 · "the £346k above counts both sides" — it does not, and it is the smaller number

`src/app/money/page.tsx:140`

```tsx
{ k: "Held for you", v: t.held,
  note: `locked against work you hold — the ${mfig(p.held)} above counts both sides`, hue: "var(--color-held)" },
```

Rendered, verbatim, at y≈1292: **`Held for you  £616k  locked against work you hold — the £346k above
counts both sides`.**

A figure that counts **both** sides cannot be smaller than the same figure counting **one** side. Measured:

- `p.held` £346,200 = 334,500 (holder) + 11,700 (issuer) — both sides, but **only jobs in state `held`
  or `disputed`** (`money.ts:36-37`, `:42`).
- `t.held` £616,100 = **holder side only**, across **every** live state (`money.ts:232` → `jobMoney`,
  which tests `b.escrow?.locked` and not `b.state`): held 319,300 · verified 212,900 · delivered 68,700 ·
  disputed 15,200.

The two sets agree exactly on the `held`+`disputed` jobs (£334,500 both ways — checked). **The whole
£269,900 difference is escrow locked on jobs the band 400px above files under "Owed to you".** The note
does not say that; it says the opposite of the truth.

**Reproduce:** `/money` at 1440, scroll to y=1240. Read the two figures. Try to get one from the other.

---

### 2 · "Settled above is this netted against what you released" — the arithmetic does not close, by £37,200

`src/app/money/page.tsx:145`

Rendered: **`Released to you  £424k  moved to you, one direction — "Settled" above is this netted against
what you released`**, with `Settled −£530k` at y=3016.

Measured, three ways:

```
released TO ines on settled jobs, by part.released flag   £386,860
released BY ines on settled jobs, by part.released flag   £917,040
                                              net        −£530,180  ✓  = p.settled
t.released (jobMoney)                                     £424,060  ✗  £37,200 larger
```

`positionOf` reads `part.released`. `jobMoney` (`blocks.ts:162-167`) *infers* release from the timing
plus the job's timestamps — `(when==="on-signing" && claimedAt) || (when==="on-delivery" &&
deliveredAt) || (when==="on-confirmation" && verifiedAt && state==="settled")`. **Two functions, two
definitions of the word "released", £37,200 apart, reconciled on screen by a sentence that assumes they
are the same quantity.** A reader who does the subtraction the note invites gets £424,060 − 954,240, a
number that appears nowhere.

**Fix:** either `positionOf` adopts `jobMoney`'s definition or the note names both. It cannot stay as a
sentence that is arithmetically wrong.

---

### 3 · Every pre-cliff row draws accrual, under a caption saying the cliff has not been reached

`src/app/money/page.tsx:357-359` · `[view]/page.tsx:232-234` (the same four lines, twice)

```ts
const vested = d.part.vesting && d.monthsLeft !== null
  ? Math.max(0, Math.min(1, (d.part.vesting.months - d.monthsLeft) / d.part.vesting.months))
  : null;
```

Round two fixed the bar being **inverted**. It did not make the bar respect the **cliff**, and a cliff is
the entire point of a cliff: before it, nothing has vested. Linear accrual from month zero is a
different instrument.

Measured, all twelve deferred parts, with the vesting object beside what the bar draws:

| job | vesting | elapsed | caption rendered | bar rendered |
|---|---|---|---|---|
| **SC-0143** £51,320 | `{months:24, cliff:6}` | 5 | *Cliff not reached — 1 months to go* | **21% vested** |
| **PR-0122** £21,900 | `{months:48, cliff:12}` | 2 | *Cliff not reached — 10 months to go* | **4% vested** |
| **DS-0703** £2,850 | `{months:48, cliff:12}` | 5 | *Cliff not reached — 7 months to go* | **10% vested** |
| CP-0129 £156,700 | `{48,12}` | 0 | Cliff not reached — 12 months | 0% (right by luck) |
| TK-0115 £15,100 | `{48,12}` | 0 | Cliff not reached — 12 months | 0% (right by luck) |
| LE-0143 £11,920 | `{24,6}` | 0 | Cliff not reached — 6 months | 0% (right by luck) |
| RS-0150 £10,840 | `{24,6}` | **−1** | Cliff not reached — 7 months | 0% (right by luck) |

**£76,070 of deferred value draws a bar claiming money has accrued, twelve pixels above a line saying it
has not.** Confirmed on the rendered page: `/money` y=4462 reads `21% vested` and y=4490 reads
`Cliff not reached — 1 months to go`.

**Fix — `src/lib/money.ts`, so both pages cannot diverge again:**

```ts
/* A CLIFF IS A STEP, NOT A RAMP. Nothing vests before it; at the cliff the
   elapsed months vest at once and monthly accrual begins. Drawing linear
   accrual from month zero describes a different instrument, and the row's own
   caption already says the cliff has not been reached. */
export function vestedFraction(p: ConsiderationPart, monthsElapsed: number): number {
  const v = p.vesting;
  if (!v) return 0;                                  /* a milestone has no fraction */
  if (monthsElapsed < v.cliffMonths) return 0;       /* ⛔ the step */
  return Math.max(0, Math.min(1, monthsElapsed / v.months));
}
```

and `deferredPositions` returns `{ ...row, monthsElapsed, vested }` so neither page computes it again.

### 4 · "1 months to go", and a part with more months left than its own term

`src/lib/money.ts:124` — `` `Cliff not reached — ${(p.vesting!.cliffMonths - monthsElapsed)} months to go` ``

Renders **"Cliff not reached — 1 months to go"** on SC-0143 today, on both `/money` and `/money/pending`.

And `:117` — `const monthsElapsed = Math.floor((NOW - start) / (30 * DAY));` is unclamped. **RS-0150's
start is in the future, so `monthsElapsed = −1` and `monthsLeft = 24 − (−1) = 25` on a 24-month term.**
A part cannot have more months remaining than it has months. `Math.max(0, …)` on `monthsElapsed` fixes
both the negative and the arithmetic downstream of it.

### 5 · The band's four figures render the truth, then take it away — standing rule 1

`src/components/MoneyMap.tsx:86-101`

`Rise` seeds `useState(value)` — correct at rest and correct in the served HTML — and then an effect
**drops it to near zero and counts back up**. Sampled from `domcontentloaded` (table in MEASURED): the
Owed card reads **£509k at 4ms, £80.4k at 510ms, and does not return to £509k until 1,147ms.** Four
cards do it on 100/180/260/340ms delays, so the band falls over one figure at a time.

This is worse than rendering a start value: the reader sees the real number and watches it be replaced
by a wrong one. It is also a raw `dur = 700` and a hand-rolled `1 - Math.pow(1-k,3)` where the theme
names `gentle` 0.58 — round two filed the raw timing (its BROKEN 19); the backwards figure was not
measured, and it is the part that breaks a standing rule.

Same file `:52` — `transition={{ duration: 0.62, ease: [0.16,1,0.3,1], delay: i*0.08 }}`, and
`src/components/Export.tsx:51` — `{ duration: 0.32, ease: [0.4,0,0.2,1] }`. Both still raw.
`gentle` is 0.58 with that exact ease; `ui` is 0.26; the stagger scale is `{tight .026, base .045,
relaxed .09}`.

### 6 · ⛔ The export does not foot. Its own Total disagrees with the rows above it by £10,080.

`src/components/Export.tsx:66` — `perParty.slice(0, 18)` · `:81-93` — the `<tfoot>` sums **`perParty`**,
uncapped.

Measured in the opened DOM: **18 `<tbody>` rows, 7 columns, printed Total `−£530k`.** Computed:

```
counterparties with release rows          26
sum of the 18 rows the table shows     −£540,260
sum of all 26                          −£530,180   ← the figure printed in the Total row
the 8 rows nobody can see                £10,080
```

**A member who adds the visible column gets a different answer from the row labelled Total, and nothing
on the page says why.** This is an accounting artefact that does not add up, in the tab about money. It
is the single most damaging thing I measured. `document.querySelectorAll('a[download]').length === 0`,
and the section at rest states nothing at all — the whole closed control is the string
`"The exportProduce the export"`.

### 7 · The four position figures are `solid` where SYSTEM-9 says `deep`

`page.tsx:64, 65, 70, 71` and `:140, 145, 146, 147`. Four contrast failures, 2.05 / 2.15 / 2.50 / 2.62
against a 3:1 floor (table in MEASURED). Round two's product-wide "solid fills, deep writes" commit
(`3d8f85c`) did not reach these eight literals. `--color-delivered-deep` `#8f5f13` and
`--color-verified-deep` `#0a6e40` already exist.

### 8 · Confirm green on a negative number, and Crimson on a debt that is not a dispute

`page.tsx:71` — `settled` → `var(--color-verified)`. The value is **−£530,180**. SYSTEM-9 §②: *"Confirm
green means one thing — both parties ticked."* It is painting a loss.

`page.tsx:65` — `owing` → `var(--color-disputed)` `#e02b54`. Measured on the rendered band: the **600px
crimson segment at y≈1010 is the widest object on the page**, and the same crimson paints the FE-0199
dispute panel at y=4239. *"You owe"* is not a dispute; 92.4% of it is equity Ines has promised to issue.

### 9 · The cascade legend swatch is a different colour from the bar segment it keys

`page.tsx:309` (bar) vs `page.tsx:313` (legend dot) · identical pair at `[view]/page.tsx:182, 186`

```tsx
hue: [hue.solid, hue.deep, "var(--color-ink-3)"][i % 3]                                  // bar
background: [hue.solid, "var(--color-d-fe)", "var(--color-d-it)", "var(--color-ink-4)"][i % 4]  // legend
```

Measured on `/money`: the **Platform** bar segment is `rgb(119,92,14)` (`hue.deep`, dark gold); the
**Platform** legend swatch directly under it is `rgb(139,71,224)` — `--color-d-fe`, the Financial
Engineering domain violet. Two arrays, two lengths, two cycles.

And the comment eight lines above the legend says these segments *"stay inside this tab's one free
variable — its ground"*. The bar was moved; the legend was not, and it still spends two domain hues on
something that is not a domain.

### 10 · 75 rows carry 10 sentences, and `/money/settled` renders 35 cards carrying 2

`money.ts:174-183` writes `why` per **bucket**, not per **row**:

| bucket | rows | distinct `why` |
|---|---|---|
| owed | 20 | 3 (14× *"Confirmed, awaiting release"*) |
| owing | 9 | 2 (6× *"Confirmed — yours to release"*) |
| held | 11 | 3 (**9× *"You hold it; the money is locked against the criteria"***) |
| settled | 35 | 2 — **18× *"You issued it and it was paid"*, 17× *"You delivered and it was released"*** |

`/money/settled` has no `.slice()`, so it renders all 35. That is why it is 2,214px at 1440 and
**5,390px at 390**: a fifth of a mile of two alternating sentences. The section's own `sub` already says
the same thing once. The card has room for the one thing that differs between rows and does not carry
it — a date, an age, a counterparty.

### 11 · The 108px headline adds equity to cash and calls the sum a net

`page.tsx:85` — `{ figure: mfig(p.net), label: "net · settled plus owed, minus owing" }`, rendered at
**108px** at y=315 as **−£1.22m**.

`money.ts:47` — `p.net = p.settled + p.owed - p.owing`, summed across all six asset kinds. Measured:
**`byAsset.equity.owing` is £1,106,200 of the £1,197,660 "You owe" total — 92.4%.** So the largest
figure on the tab, in the largest type in the product, subtracts *equity Ines has promised to issue* from
*cash she is owed*, states the answer in pounds, and calls it a net. A member reads "you are £1.22m in
the hole"; what is true is that she is owed £509k and has undertaken to issue about £1.1m of paper.

**This is a lens-6 question, not only a bug: are four positions the right decomposition at all when the
unit is not one unit?** The honest headline is either two figures (cash / non-cash) or one figure with a
denominator: `−£1.22m · £1.11m of it equity you have undertaken to issue`.

### 12 · `days` is computed for all ten exposure rows, is 0 on all ten, and the real ages are 99–1,002

`money.ts:248` — `days: Math.max(0, Math.round((b.deadline - NOW) / DAY))`. Every exposure job's deadline
is in the past, so every value clamps to **0** and nothing renders it anyway. The panel headed **"What
you are carrying unpaid"** never says how long — which is the only word in its own title that carries
information. `fmt.ts:43` `ago()` already returns `2.7y`, `1.5y`, `10mo` for exactly these timestamps and
`money.ts` does not import it.

### 13 · The three Unwound cards have no link, no code, no date, and two are byte-identical

`page.tsx:431-441` · `[view]/page.tsx:306-316`. Measured in the DOM: **`links: 0` on all three.**

```
Expired  £46.8k  The deadline passed with nobody holding it. …
Returned £81.3k  The holder handed it back. The hold lapsed, …
Returned £70.7k  The holder handed it back. The hold lapsed, …   ← identical string
```
`unwindings()` already returns `brick.code` and `at` (CM-0227 2026-08-12, SC-0157 2026-01-19, SC-0612
2025-01-23); both are used only for sorting.

### 14 · "1%" is 1.4%, and the sentence is missing both of its denominators

`page.tsx:203` — `{Math.round(mkt.share * 100)}%`. Real value **0.013583**. `fmt.ts:63` already exports
`pct(n, dp)` and `pct(mkt.share, 1)` returns **`"1.4%"`**.

Rendered: *"11 open jobs pay something on signing — £75,110 across the whole open market, which is 1% of
everything committed and unclaimed."* Neither **63** (the open jobs it is 11 of) nor **£5,529,840**
("everything committed and unclaimed") appears anywhere. SYSTEM-9 §⑤ rule 3, twice in one sentence.

### 15 · Three computed quantities with no reader

- `money.ts:252` — `t.owingHeld` **£794,700** and `t.owingOutstanding` **£1,539,440**. Never rendered.
  ⛔ `owingOutstanding` is **eight times** the Outstanding figure the tab does show, so shipping it
  unlabelled beside £190,340 would manufacture BROKEN 1 again. It needs its own half of the surface or
  deletion.
- `Export.tsx:25` — `const { rows, byAsset } = …`; `byAsset` is never read.
- `money.ts:224` — `Timing.days` (BROKEN 12).

### 16 · The radius grammar, and the units in the rail

`page.tsx:98` — the three aside links render at `borderRadius: 10`, 34px tall, directly beside four
`ways` at `9999px`, 43px tall, pointing at the same kind of destination: `/money/assets`, `/money/owed`…
Two silhouettes for one kind of thing, in one head. Under the 24px floor, so `walk` rule 16 cannot see it.

And the `LayerBar`, measured on `/money/cascade`, carries four different units in one row of identical
pills: **jobs** (20, 9, 11, 35) · **asset kinds** (6) · **bar segments** (2) · **rows** (16).

### 17 · The band is a tooltip-only object

`MoneyMap.tsx:48-58`. The four segments of the 54px band are `<motion.span>` with nothing but a `title`
attribute — not links, not focusable, no `role`, no visible label. Measured at 390 their widths are
70.2 / 165.1 / 47.7 / 73.1px, and `title` does not fire on touch. **On a phone the band is decoration.**

### 18 · Small faults, with their edits

| what | file:line | fix |
|---|---|---|
| dead imports | `page.tsx:7-13` | `Chip, Refusal, Fig, Seal, Consideration, Columns, Area, Deplete, Stagger, StaggerItem, SETTLEMENTS, MEMBER_BY_HANDLE, exportRows, DOMAIN_HUE` — 14 symbols, each used exactly once, on its own import line |
| dead imports | `[view]/page.tsx:5-11` | the same 14 |
| `import` after `const` | `page.tsx:19` · `[view]/page.tsx:17` | hoisted so it works; it reads as a paste |
| `See them` 63×17 at 390 | `page.tsx:204` | give the inline link the 40px box, or promote it to a `Btn size="sm"` |
| cascade Platform segment | `page.tsx:308` | measured 31.2 × 26 at `radius:10px` — the radius is 38% of the width, so a 2.5% share renders as a pill rather than a share. Shared clamp, queued below |
| a settlement row after `NOW` | `seed.ts` | 1 of 148 rows is dated **2026-10-05** against `NOW` 2026-09-12. Invisible today, visible the moment any date is rendered |
| 80% duplication | both files | 261 of 325 non-blank `[view]` lines are verbatim copies, with a **114-line identical run**. Both of round two's vesting fixes and both dispute-label fixes had to be written twice; the next one that is written once reintroduces the fault on one route |

---

## PROPOSED

Two boundaries first.

> ⛔ **`DESIGN.md` rejects the ledger metaphor and hairline tables as the default structure.** Nothing
> below turns Money into a table. The one lattice proposed is a **plotted sheet** — position carries
> time, not rank — which is a different object from a table and is taken from a reference that is not
> a finance product at all.
>
> ⛔ **§T — build from the reference FURTHEST from what this product already looks like.** Money today
> is a pale gold room over stacked white cards and horizontal stack-bars, with no time axis and one
> date. The primary reference below is an **animation timeline editor**. Its composition and rhythm are
> taken. None of its colour is.

---

### P1 · ⛔ GIVE MONEY THE AXIS IT IS MISSING — `/money/carry`, and the tab opens on it

**Why, in one measured sentence:** the pound-weighted mean age of Ines's exposure is **466 days**, the
oldest job has been carried **1,002 days**, and the tab renders **one date on 5,469 pixels**. Money is
about *when*, and this tab has no *when* at all.

**Take from — Jitter, refero screen `7d3f121e-0c79-4ef2-97e3-2f185eede08e`, opened at full size.**
A motion-design timeline. Nothing could be further from a gold room of cards, and every mechanism it
uses is what an aging schedule needs:

1. a **fixed narrow left label column**, indented two levels (group → item → property), quiet grey type,
   one tiny glyph per row — no boxes, hierarchy by indent alone;
2. a **ruled time axis across the top** — labelled marks (`0s · 1s · 2s · 3s · 4s`) with small tick dots
   between them;
3. **one lane per row**, each lane carrying flat radiused bars **positioned by time and sized by
   duration**, low-chroma by default;
4. ⛔ **a PLAYHEAD: one vertical line the full height of the lattice, carrying its exact value in a
   small filled pill at its top (`1.01`) — and it is the only saturated colour on the screen;**
5. the focused row takes a **full-width pale tint band across its whole lane**, and only then does its
   bar take the accent colour. Row emphasis is a band, not a border.

**And the ground — Operate, refero style `a0f473eb-0310-4df5-b5f6-5bc124ad5954`, pulled in full.**
*"digital ledger, subtle grid… a pale canvas with a faint grid and fine ruled lines, giving it the look
of a technical chart or archived record sheet… a dense data landscape… all floating inside the grid with
an almost hand-plotted quality."* Its rules that Pantara can adopt as-is, because they are already
Pantara's: **`Card: rgb(64,68,66) 0 0 0 0.5px inset`** — definition by a hairline inset, never a drop
shadow; monospace reserved for data labels only, with wide tracking; `sectionGap 42px`, `elementGap 8px`.
⛔ **Not taken:** its mint/sage palette, its greens, its 12px radius, its three custom faces.

**In Pantara's language:**

```
 THE CARRY                                 £190,340 outstanding · 10 jobs · 466 days, pound-weighted
 ┌ 2023 ──────── 2024 ──────── 2025 ──────── 2026 ────────────────────────┤ today
 │    ·    ·    ·    ·    ·    ·    ·    ·    ·    ·    ·    ·    ·    ·   ┃ 12 Sep
 │                                                                        ┃
 DS-0969   £8.8k  ████████████████████████████████████████████████████████┃  2.7y
 FE-0493  £25.0k    ██████████████████████████████████████████████████████┃  2.6y
 TK-0570   £2.5k                  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░┃  1.8y
 TK-0318  £35.1k                        ██████████████████████████████████┃  1.5y
 …
 SC-0143  £51.3k                                            ░░░░░░░░░░░░░░┃  3mo
 ```

- **The lane's LENGTH is how long the job has been carried**, anchored at today on the right and running
  left into the past. Nothing else in the product encodes duration as length.
- **The lane's FILL is what round two's signature was for**: `████` solid where `escrow.locked` is true,
  `░░░░` a 1.5px outline of the same hue where it is only promised. Round two's LOCK LINE is not
  discarded; it becomes the *material* of this object while age becomes its *extent*. One object answers
  both *how long* and *is anything behind it*.
- **The playhead is `today`**, a 1.5px `--color-brand` rule the full height with `12 Sep` in a pill at
  its head — the one saturated thing on the sheet, exactly as Jitter uses it.
- At rest every lane is at its true length and every figure is its true value. The axis is drawn.

**Reachability:** `/money/carry` becomes the eighth `LayerBar` sibling, its count is **10, in jobs**, and
the section replaces the "What you are carrying unpaid" panel on `/money` at y≈1400.

### P2 · THE CLIFF, THE PLURAL AND THE NEGATIVE MONTH — one edit in `money.ts`

The `vestedFraction` above, plus:

```ts
const monthsElapsed = Math.max(0, Math.floor((NOW - start) / (30 * DAY)));  /* ⛔ a start in the
   future gave RS-0150 monthsLeft 25 on a 24-month term */
const left = p.vesting!.cliffMonths - monthsElapsed;
releasesOn: p.milestone ? `On: ${p.milestone}`
  : monthsElapsed < (p.vesting?.cliffMonths ?? 0)
  ? `Cliff not reached — ${left} ${left === 1 ? "month" : "months"} to go`
  : `Vesting monthly, ${monthsLeft} of ${p.vesting!.months} remaining`,
```

And return `{ monthsElapsed, vested }` on the row so neither page derives it.

### P3 · GIVE THE TAB SOMETHING TO DO — three acts, all from data already computed

**59 links and one button, and the button opens a table that does not add up.** Every chain this tab
starts ends in a figure.

**(a) THE NEXT MOVE, one sentence above everything.** Modelled on the Square payment-schedule screen
(refero `1d195a8b-9be9-4d1d-8177-220ff03cd02f`, opened), whose `Due` column states **relative time first
with the absolute date in brackets — `In 30 days (12/07/2023)`** — and whose summary line restates the
whole table in prose carrying its own denominators.

> **£51,320 on SC-0143 is the next thing that can move, and it is waiting on Tarek Mansour to release
> it. It has been waiting 99 days.** Then £35,100 on TK-0318, waiting 557.

**(b) "Ask for release"** on every row in state `verified` with an unreleased part — **10 rows qualify
today**, £190,340 between them. It opens the Inbox composer pre-filled with the job code, the confirmed
date and the age, and writes a row to both records. ⛔ It does not and cannot move money; releasing is a
decision only the issuer takes, which `[view]/page.tsx:40` already says in words and then gives nobody a
way to ask for.

**(c) "Ask them to lock it"** on every row with `jobMoney(b).outstanding > 0 && !b.escrow?.locked`.
Same mechanism, different sentence: it asks the issuer to place the consideration in escrow. **This is
the only honest response a platform outside the flow of funds can offer to its own most alarming
figure — you cannot make them lock it; you can ask, on the record, with a date and an age.**

⚑ Square also supplies the model for the row that cannot state one value: its hatched
`88% / Balance / Multiple due dates / Multiple reminder schedules` row **refuses and says why**, which is
SYSTEM-9 §⑤ rule 4 solved in a lattice. Use it for a job whose parts release on different conditions.

⚑ And Contra (refero `167befbc-ce96-408f-93c9-dc2163b73d3a`, opened) — the nearest real competitor —
puts the escrow choice in the **proposal**, described in one plain sentence: *"Client pays upfront with
funds held until milestone or project completion."* Worth noting that the choice Pantara's Money tab
cannot make is one its nearest analogue makes before the work starts.

### P4 · FINISH THE EXPORT, AND MAKE IT FOOT

1. **The Total must equal the rows.** Either render all 26 counterparties or foot the visible 18 and
   carry `and 8 more, £10,080 between them` as its own row. A table whose tfoot sums a different set
   from its tbody cannot ship. (`Export.tsx:66` and `:81-93`.)
2. **State it closed.** Today the section at rest is `"The exportProduce the export"`. It should read
   `The export · 45 release rows · 26 counterparties · 5 Aug 23 to 12 Sep 26`.
3. **Produce a file.** `Blob` + `URL.createObjectURL` + a hidden `<a download>`; ⚑ the helper is shared
   (Consensus and Record want it too) so it is queued below rather than written here.

### P5 · THE STATEMENT — round two's P1, restated with what I measured

148 rows, 34 months, `frozenPrice` on **148 of 148**, and none of it rendered. Round two proposed
`/money/statement` and it does not exist (404). The one thing to add from this round: on a non-cash row
the statement must read `equity · £68,100 at the price frozen 14 Mar 26`, because `frozenPrice` is
present on every row, is rendered nowhere in the product, and is the sentence a member needs at tax time.
Kind is the coloured dot — `hold` persimmon, `release` confirm green, `refund` mute — and **a release is
the one place in this tab where confirm green is correct**, because a release is both parties having
ticked.

### P6 · STOP WRITING THE TAB TWICE

`/money/[view]` is 80% a copy of `/money`, with a 114-line identical run. Extract the four repeated
blocks — `PaidInWhat`, `Cascade`, `Pending`, `PositionGrid` — into `src/components/money/` (a new
directory this tab owns; no shared file is touched) and have both routes compose them. Then round four's
fix to the cliff bar is written once.

### P7 · COLOUR — three reassignments, all inside SYSTEM-9

| what | now | should be |
|---|---|---|
| the four position figures, as **text** | `solid` | `--color-*-deep` (BROKEN 7) |
| `settled`, which is negative | `--color-verified` | the tab's own `hue.deep`; confirm green is reserved |
| `owing` | `--color-disputed` | a neutral weight; owing is not a dispute (BROKEN 8) |
| the cascade legend swatches | `[solid, d-fe, d-it, ink-4][i%4]` | the **same array the bar uses** (BROKEN 9) |

### P8 · THE SMALL ONES

`pct(mkt.share, 1)` and print £5,529,840 and 63 · `ago(b.deadline)` on every exposure row · wrap the
Unwound cards in `<Link href={`/brick/${u.brick.code}`}>` and render the code and `date(u.at)` ·
`Deplete` out of the import list · 28 dead symbols out of two files · the aside links to `--r-pill` ·
`See them` to a 40px box.

---

## REFERENCES

### Refero — styles

| id | what it is | supplied | rejected |
|---|---|---|---|
| **`a0f473eb-0310-4df5-b5f6-5bc124ad5954`** | **Operate** — *"digital ledger, subtle grid"*. **Pulled in full.** | The **plotted record sheet**: a pale canvas with a faint ruled grid, marks floating inside it with a hand-plotted quality; **definition by a `0.5px` inset hairline, never a drop shadow**; monospace reserved for data labels with wide tracking; `sectionGap 42 / cardPad 16 / elementGap 8`. The ground for **P1**. | ⛔ Its mint/sage/deep-moss palette, its `#e0e0e0` canvas, its 12px radius, its three custom faces (`muoto` / `denim` / `cinetype`), and its `--shadow-box`. Pantara is paper and ink, has five radii, three faces, and no shadow. |
| `7a8c99db-5ce7-4fa4-b491-8f1fcac18991` | 19–86 — *"crisp 1px horizontal rules, tight tabular alignment, small dot markers"* | Cross-check that a register can be a full-width ruled list and still read as designed rather than as a table. Not built from. | Its pure monochrome and its typographic-monument scale. |
| `46156b44-5f16-42f5-8257-c921ba0385c5` | Uniswap Cup — bracket structures, bold monospace numerals, one electric accent | ⛔ **Rejected deliberately**, and it is worth saying why: it is the closest thing in the corpus to "a lattice with one saturated marker", and taking it would have given Money a *competitive* register. Money is not a scoreboard. Operate's record-sheet register is the right one. | everything |
| `b5596342-…` Odin's Crow · `f72e18d0-…` Open Collective | round two's | inherited, not re-derived | — |

### Refero — screens, **all four opened at full size**

| id | what it is | supplied | rejected |
|---|---|---|---|
| ⛔ **`7d3f121e-0c79-4ef2-97e3-2f185eede08e`** | **Jitter · animation timeline editor.** The §T primary — a motion tool, not a finance product. | ① the **fixed left label column** indented by hierarchy with no boxes; ② the **ruled time axis** with labelled marks and tick dots between; ③ **one lane per row, bars positioned by time and sized by duration**, low-chroma by default; ④ ⛔ **the PLAYHEAD — one full-height vertical rule carrying its exact value in a pill at its head, the only saturated colour on the screen**; ⑤ **row emphasis as a full-width pale tint band across the lane**, accent on the bar only when focused. All of **P1**. | Its black chrome, its violet/yellow accents, its 0-radius bars, its scrub-and-drag editing — Money's lattice is read, not authored. |
| **`1d195a8b-9be9-4d1d-8177-220ff03cd02f`** | **Square · payment schedule** | ① **relative time first, absolute date in brackets** — `In 30 days (12/07/2023)` → **P3(a)**; ② **reminders as a countable first-class property** of an obligation — `4 reminders` → the model for P3(b)/(c) being a *repeatable* act with a count, not a one-shot; ③ the **hatched refusal row** — `Multiple due dates / Multiple reminder schedules` — a row that declines to state one value and says why; ④ the prose restatement under the table carrying its own denominators. | Its red error banner, its blue links, its percentage/amount segmented control, its table chrome. |
| **`167befbc-ce96-408f-93c9-dc2163b73d3a`** | **Contra · project proposal, escrow step** — the nearest real analogue to Pantara's own model | The wording model: *"Client pays upfront with funds held until milestone or project completion"* — escrow described in one sentence with no jargon. And the structural observation for lens 6: **the competitor puts the escrow decision in the proposal, before the work**; Pantara's Money tab reports escrow and offers no decision anywhere. | Its stepper, its card-pair chooser, its pale-blue canvas, its green tick. |
| `2be74319-b130-404b-af1f-f1b5c192b052` | Aboard · vacation planner — a person × date lattice | The **column band** grammar: a shaded vertical band marking a period across every lane at once. Money wants it for the months before a cliff. ⚑ Opened and found largely empty; recorded so the next round does not re-open it. | everything else |

Found as metadata, not opened — listed so round four does not re-search: `92bca338` (Squarespace revenue
report, date-range filters), `b6f2e842` (Programa invoice detail with a **Send reminder** action),
`59a48cf3` (Programa project timeline with a *jump to today* control), `5de90c91` (Wealthsimple
review-and-sign), `92831883`/`c8608b19` (Runey invoice + payment drawer).

### Motion+

⛔ **I could not read `motion://` source. `ReadMcpResourceTool` is not in this agent's toolset** — I
searched `ToolSearch` for `select:ReadMcpResourceTool` (no match) and for `read mcp resource uri` (no
match). I did **not** paraphrase an animation I could not read. Instead every API signature below is
copied from the **real installed source** in `node_modules/motion-plus`, which is the same code those
examples import.

**URIs found, exact, for the co-ordinating pass to resolve:**

| URI | for |
|---|---|
| `motion://examples/react/line-graph` (MotionScore **B**) | `Cursor` + `AnimateNumber` driving a live annotation — the lane readout on P1's lattice |
| `motion://examples/react/follow-pointer-with-spring` (**A**) | `useSpring` following the pointer — the playhead's scrub companion |
| `motion://docs/react/react-svg-animation` | `pathLength` for the axis rule and the lane strokes |
| `motion://docs/react/react-use-time` | ⛔ **one** driver for N lanes — SYSTEM-9 §④ rule 3, and the lane count scales with job count |
| `motion://docs/react/react-animate-number` · `motion://examples/react/number-counter` (**A**) | the four strip figures, replacing `MoneyMap`'s hand-rolled rAF (BROKEN 5) |
| `motion://examples/react/number-trend` (**A**) | `trend` — digits spin **up** for a release, **down** for a hold |
| `motion://examples/react/number-formatting` (**A**) | worth re-checking against `draw.tsx:76-85`'s claim that Intl cannot produce `£62.4m` |
| `motion://examples/react/exit-animation` (**S**) | already correctly used at `Export.tsx:11-17` |
| `motion://examples/react/shared-layout-animation` (**B**) | `layoutId` for the lattice's sort order |
| `motion://ui/react/stats-live-panel` · `motion://ui/react/stats-counters` | Motion UI sections. ⚑ A tab agent may not run `npx shadcn add @motion/…`; named for the co-ordinating pass |

**Real signatures, read locally and usable directly** — `node_modules/motion-plus/dist/react-entry.d.ts`:

```ts
:1-23   type CursorProps = { follow?: boolean; center?: Point; offset?: Point;
          spring?: false | SpringOptions; magnetic?: boolean | Partial<MagneticOptions>;
          matchTextSize?: boolean };
        declare function Cursor(props: CursorProps & HTMLMotionProps<"div">): ReactPortal | null;
:25-46  interface CursorState { type; isPressed; fontSize; targetBoundingBox: {width,height,top,
          right,bottom,left} | null; target; zone }          // ⛔ targetBoundingBox is read WITHOUT a
        declare function useCursorState(): CursorState;      //    pointer-handler geometry read —
        declare function usePointerPosition(): { x: MotionValue<number>; y: MotionValue<number> };
                                                             //    SYSTEM-9 §④ rule 4 satisfied by API
:56-108 type Trend = number | ((oldValue: number, value: number) => number);
        //  1 = always spin up · -1 = always spin down · 0/undefined = shortest path
        type AnimateNumberProps = … { children: number|bigint|string; locales?; format?;
          transition?; prefix?; suffix?; trend?: Trend }
```

⛔ **Measured across `src/`: `Cursor`, `useCursorState`, `usePointerPosition`, `useMagneticPull`,
`AnimateText`, `Typewriter`, `Carousel`, `useTicker` and `useCurtains` are installed and used in ZERO
files in this product.** `ScrambleText` is used in 1, `AnimateNumber` in 2, `Ticker` in 3. That is the
headroom for *"take infinite code"*, and it is sourced code rather than invention.

Named transitions, never numbers: `snap` .14 · `ui` .26 · `gentle` .58 · `lively` .24 · `ambient` 1.9;
stagger `{tight .026, base .045, relaxed .09}`; travel `{hover 3, enter 12, section 34}`.
In-product keyframes already available and exempt from the count rule: `grow-x`, `grow-seg`, `draw-line`,
`drain-breathe`, `strike` (`globals.css:738, 768, 771, 400, 415`).

---

## SIGNATURE

# THE CARRY

**One lane per obligation, anchored at TODAY on the right and running LEFT into the past exactly as far
as it has been carried. Length is time. Fill is material: solid where money is locked in escrow, a
1.5px outline where it is only promised.**

Nothing else in this product encodes **duration as length**, and duration is the whole subject of Money.
The Race has rungs, the Market has cut corners, the Consensus has a cartogram, the Workshop has elbows;
the Money tab has a comb of lanes reaching back into the past, with one brand-red rule standing at today.
From across a room it is a horizon of bars ending at a single vertical line, and it could not be mistaken
for any other tab — or for any other product, because no other product has both an escrow flag and an
age on the same row.

**The claim it draws:** *"you have been carrying £190,340 for an average of 466 days, and £139,020 of it
has nothing locked behind it."* Today the tab states the £190,340, states nothing about the 466 days, and
has no way to say which pounds are locked.

It works at three scales, which is what makes it a signature rather than a chart:

```
the tab       ├──────────────── 2.7y ─────────────────┤ today     10 jobs · £190,340 · 466d mean
one job       ░░░░░░░░░░░░░░░░░░░░░░░  TK-0318 £35.1k  1.5y  nothing locked
              ███████████              CP-0129 £157k   0d    locked, cliff in 12 months
one part      ░░░░░░│███████           SC-0143 equity — cliff here ┤, 21% would vest after it
```

- **Solid** = `escrow.locked` on the part (`blocks.ts:168`). **Outline** = not. That is round two's LOCK
  LINE, kept, and made the *material* of this object rather than a second object.
- **It cannot be drawn without the parts summing to the whole**, which is the structural reason BROKEN 1,
  2 and 6 stop being writable once it exists.
- It replaces three broken things at once: `MoneyMap`'s four detached rectangles, the inverted-then-
  cliff-blind vesting bars, and the prose note that carries the false reconciliation.
- ⛔ **At rest it is finished:** every lane at its true length, every figure its true value, the axis
  drawn, the playhead standing. The arrival is lanes drawing left-to-right off **one** `useTime` driver;
  reversed it would read as jobs getting *younger*, which is the §④ rule 2 test passed.

---

## TWO INVENTIONS

### ① VISUAL / MOTION — **THE PLAYHEAD, AND THE LANE IT CROSSES**

**What:** the `today` rule is a live object, not a decoration. Drag it — or hover any lane — and it moves
to that point in time; every lane's bar clips to it and **every figure in the head recomputes to what was
true on that date**: `on 4 Mar 25 you were carrying £226,180 across 12 jobs`. Release it and it springs
back to today. The figures spin **up** going forward and **down** going back.

**Why it is not decoration:** direction carries information and the mechanism is the tab's own subject.
Reversed it reads as a different, wrong fact — the §④ rule 2 test. And it turns 148 dead settlement rows
into the thing that makes the lattice interactive, using data that already exists.

**Sourced, not invented:** the playhead-with-a-value-pill is read off Jitter (refero `7d3f121e`, opened —
the red rule with `1.01` in a filled pill at its head). The spring follow is
`motion://examples/react/follow-pointer-with-spring` (MotionScore A). The readout is `Cursor` +
`AnimateNumber`, `motion://examples/react/line-graph` (B), whose real signatures I quoted above from
`react-entry.d.ts:1-23` and `:56-108`; `trend={1}` / `trend={-1}` gives the up/down spin. The clip is
`grow-x` (`globals.css:768`), already in the product. Transition resolves to `ui` for the scrub and
`lively` for the figures — the token SYSTEM-9 reserves for *"a figure the record moved"*.

**Bound to:** a lattice with ≥1 lane and a `SettlementRow` set covering the dragged date. ⛔ **Count is
bounded by lane count, not by data volume**: one `useTime` driver, one `usePointerPosition`, N transforms
— never N springs. `useCursorState().targetBoundingBox` gives the lane box **without a pointer-handler
geometry read**, which is why `useBoxRect` exists.

**Reversed by:** deleting the `<Playhead draggable>` prop. The rule stays fixed at today, every lane
keeps its true length, and every figure keeps its resting value — because the resting value was never the
animation's start value.

### ② FUNCTIONAL — **AGE IS A FIRST-CLASS PROPERTY, AND IT RANKS, FILTERS AND ESCALATES**

**What is missing:** the tab sorts everything by size. `linesFor` sorts by `Math.abs(gbp)`;
`deferredPositions` sorts by `part.gbp`; `timingOf` sorts exposure by `gbp`. **Not one list in the whole
tab can be ordered by time, and time is the only variable the tab does not currently render at all.**

**The invention, three pieces, every input already computed:**

**(a) A sort that exists.** One control — `[ oldest first ▾ ]` / `largest first` — on the carry lattice
and on all four position lists. It is the tab's **first input of any kind** (measured: 0 inputs on 8
routes). `layout` on the list so rows travel rather than teleport
(`motion://examples/react/shared-layout-animation`).

**(b) An age band that means something, stated as a rule and not a colour.** The pound-weighted mean is
466 days; the median is 557. So the bands are the member's own distribution, not invented thresholds:
`under 90d` · `90d–1y` · `over 1y`. **Seven of ten jobs and £116,920 are over a year.** The band is
printed as a sentence on the head — *"seven of your ten unpaid jobs are over a year old"* — not only as
a tint, because SYSTEM-9 §⑤ rule 2 says say the mechanism.

**(c) The ask escalates with the age, and it says so.** P3(b)'s "Ask for release" carries the age into
the message it writes, and the second ask on the same job **names the first**: *"asked 14 Mar 26, asked
again today, 571 days after you confirmed it."* Square's reference (refero `1d195a8b`) makes reminders a
countable property of an obligation — `4 reminders` — and that is exactly the shape: **the count of times
you have asked is a fact about the job, it belongs on the record, and it is the strongest instrument a
platform outside the flow of funds actually has.**

**Why it is the right chain:** exposure figure → the lanes behind it → the age on each → an act on each →
a row in the Inbox → a row in both records → a count on the job → and next round the figure is smaller or
the count is higher. Every step has a surface already; only the age and the act are missing.

**Bound to:** `state === "verified" && !part.released` for (b) — **10 rows today**;
`jobMoney(b).outstanding > 0 && !b.escrow?.locked` for (c). Both already computed in `blocks.ts:158-171`.

**Reversed by:** removing the sort control and the two `<ActBtn>`s. Every list returns to size order and
every row stays a link to its job, exactly as now.

---

## PROPOSED — shared

**Queued for the co-ordinating pass. No file below was touched.** Round two's shared list is not
repeated; these are the ones still open with a fresh number, plus what is new this round.

| # | file | change | why it cannot be done inside the tab |
|---|---|---|---|
| 1 | `src/lib/palette.ts:56, 68` | ⛔ **`money` and `premium` still hold the identical Gold `{#c79a18, #f8f0d9, #775c0e}`** — `money: DOMAIN_HUE.CP` and `premium` written out. SYSTEM-9 §③ makes the ground the ONE free variable per tab and two tabs share it. **Still open from round two.** | read by 22 tabs |
| 2 | `src/components/prim.tsx` — `Btn tone="brand"` | **White on `#ff4d2e` at 14px/600 is 3.31:1 against a 4.5 floor**, computed twice. This is every brand button in the product, not Money's. Either the label goes to 15px/700 (3:1 large-text floor) or the fill darkens to `--color-held-deep`. | 21 tabs read `prim.tsx` |
| 3 | `src/components/draw.tsx:177-184` | `StackBar` gives a segment narrower than twice its radius a pill silhouette. Measured on Money's cascade: **31.2 × 26px at `radius:10px`** — a 2.5% share reading as a bullet. Clamp `borderRadius: min(radius, height/2, width/2)`. **Still open from round two.** | read by 18 tabs |
| 4 | `src/components/Layer.tsx:59-61` | **`LayerBar` counts still mix four units** on one row of identical pills: jobs (20/9/11/35), asset kinds (6), bar segments (2), rows (16). Either every count carries its unit or non-comparable siblings drop it. **Still open from round two.** | every tab with a `[view]` route |
| 5 | `src/components/Layer.tsx:52` · `money/page.tsx:98` | **Interactive elements at `borderRadius: 10`, 32–34px tall**, beside pills at `9999px`/43px pointing at the same destinations. Under the 24px floor so rule 16 cannot see it; wants a rule-16 companion checking *interactive* elements against `--r-pill` regardless of size. **Still open from round two.** | shared component + shared check |
| 6 | **new shared helper** | **A CSV download.** Money's export produces no file (`a[download]` count = 0) and Consensus and Record want the same helper. `Blob` + `URL.createObjectURL` + a hidden `<a download>`. **Still open from round two.** | a tab agent must not create a shared component |
| 7 | `src/components/brick.tsx:282-288` | **`BrickRow` still has no slot for a row-specific figure.** Money's carry lattice needs `£35,100 outstanding · carried 557 days`; it gets the job's total price and a `"—"` deadline. A `meta?: ReactNode` override serves Money, My Work and the Inbox. **Still open from round two.** | read by 10 tabs |
| 8 | `src/lib/fmt.ts` | **There is no plural helper**, and `money.ts:124` prints *"1 months to go"* today. `ago()` and `until()` and `pct()` are all here and all correct — Money hand-rolls a worse version of `pct` at `page.tsx:203`. A three-line `plural(n, one, many)` would close a class of fault the walk cannot see. | 20 tabs read `fmt.ts` |
| 9 | `src/lib/blocks.ts:162-167` vs `src/lib/money.ts:34` | ⛔ **Two definitions of "released" in one codebase, £37,200 apart** (BROKEN 2). `positionOf` reads `part.released`; `jobMoney` infers it from timing plus timestamps. **This must be decided once, for everybody** — the Market, My Work and the job page all read `jobMoney`, and the Money tab is where the disagreement becomes visible. | `blocks.ts` read by 8 tabs |
| 10 | `scripts/walk.mjs` | **Nothing machine-checks that two figures sharing a noun on one route agree.** Round eight fixed one by hand, round two found three more, and round three found that **the reconciling notes round two wrote are themselves false**. A rule collecting `[data-figure]` grouped by nearest label, failing on a collision, would have caught all of them. ⚑ `SpringNum`'s display branch now DOES emit `data-figure` (verified: `data-figure="616k"`), so the prerequisite is met — but it drops the `£`, so the comparator must normalise. | `walk` is the shared check |
| 11 | `src/lib/seed.ts` | One of 148 settlement rows is dated **2026-10-05** against `NOW` **2026-09-12**. Harmless until any date is rendered; the statement (P5) renders it. Fix in the same pass that builds the statement, not after. | seed is shared |
| 12 | `src/lib/progression.ts` | Lens 6: **Money is the only tab whose subject is time and it has no time surface**, while `/make` is not in the progression at all. If `/money/carry` and `/money/statement` land, the progression needs to know they exist. Flagged, not touched — `ROUTES.md` already says changing this mid-sweep changes what the sweep iterates. | the unlock order |

---

⚑ **Nothing in this file was written to a source file, no install was run, no `npx shadcn add` was run,
no commit was made, the working tree was not touched, and the dev server on 3300 was not restarted.**
Every figure is either measured from the rendered page at 1440×900 and 390×844 or computed from
`src/lib/` directly, and the two that looked implausible — the 466-day weighted mean and the £10,080
export gap — were each computed a second way before being written down.
