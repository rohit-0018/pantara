# market — round 2

**Tab:** The Market · `/market` · `/market/[lens]` (for-you · open · cut · quiet · soon · barter ·
returned · rooms · fields) · `/brick/[code]`
**Read at 1440×900 and 390×844 against the running dev server on :3300, 2026-09-16. Seed `NOW` is
2026-09-12, `ME` is `ines`, 1468 bricks.**

⚑ **ONE HOUSEKEEPING NOTE FOR THE WRITER, BEFORE ANYTHING ELSE.** Commit `64c8947` swept two of my
throwaway Playwright scripts into the repo with a `git add -A`: `.mkt-probe.cjs` and `.mkt-shot.cjs` are
tracked at HEAD. I have deleted them from the worktree — that is why `git status` shows two ` D` rows
that are not mine to commit. **`git rm --cached .mkt-probe.cjs .mkt-shot.cjs` and they are gone.** This
is the exact hazard `BRIEF-9.md` names under "one `git add -A` stages another agent's half-written file".

---

## MEASURED

### 1440 × 900 — `/market`, at rest, before any scroll

| what | measured |
|---|---|
| the Doorway room | `y 0 → ~1005`, and it is the **entire first viewport** |
| the tape | `y 1019`, `1300 × 46` |
| the filter bar | `y 1105`, `1300 × 38`; sticky, sits at `top: 68` once scrolled |
| ⛔ **the first job on the page** | **`y 1697`** — one and seven-eighths viewports of preamble |
| page height | `8558px`, no horizontal overflow |
| wall cells | 61 · 8 leads · 2 briefs · **0 take controls** |
| links | 117 anchors, 105 unique hrefs |
| radii rendered at rest | `9999 · 40 · 20 · 14 · 10` (the five tokens) **plus `1.5px · 2px · 3px · 5px` and `0px 2px 2px 0px`** |
| box-shadow at rest | none. **One appears on interaction** — see BROKEN §10 |

⚑ The round-one finding that `/market` renders something at `99px` is **fixed** — no `99px` radius
survives anywhere on the tab.

### 390 × 844 — `/market`

| what | measured |
|---|---|
| ⛔ **the first job** | **`y 2326`** — 2.8 viewports |
| the filter bar | `y 1574`, height **`130px`** (it wraps to four rows) and it is `position: sticky`, so it eats **15% of the phone viewport** for the whole scroll |
| ⛔ page height | **`30,112px`** |
| `.bw` grid | collapses to `gridTemplateColumns: 362px` — a single column — with `gridAutoRows: 139px` |

⛔ **So on a phone the wall's whole §INVENTED encoding is gone.** `shapeOf` (`BrickWall.tsx:54`) sets
`c: 2` for money and `r: 3` for time; at 362px `auto-fill minmax(206px, 1fr)` yields one column, every
`span 2` clamps to 1, and **only the height survives**. The result is 61 cells of identical width and
wildly unequal height stacked 30,000px deep. A silhouette that encodes two variables is reading as one.

### Page height per lens

| lens | rows | 1440 | 390 |
|---|---|---|---|
| `/market` | 78 | 8558 | 30112 |
| open | 78 | 6814 | 26402 |
| rooms | 98 | 3676 | 3938 |
| barter | 48 | 3596 | 4203 |
| returned | 81 | 3403 | 8580 |
| for-you | 40 | 2532 | 6373 |
| cut | 9 | 1740 | 3772 |
| fields | — | 1397 | 3341 |
| soon | 13 | 1379 | 1486 |
| quiet | **2** | **900** | 1074 |

`/market/quiet` at 1440 is exactly one viewport tall and **40% of it is empty paper below two rows.**

---

## BROKEN

Ordered by how much of the tab each one takes out. Every one reproduced on the rendered page.

### 1 ⛔ 84 BRICK PAGES RETURN HTTP 500 — and 6 of the 90 links on `/market` are among them

**Reproduce:** `curl -s -o /dev/null -w "%{http_code}" http://localhost:3300/brick/PR-0122` → `500`.
So do `SC-0129`, `IN-0122`, `TK-0115`, `TK-0129`, `CP-0115`, `PR-0143`, `CM-0171`, `LE-0227`, `LE-0171`.

**Cause.** `src/components/prim.tsx:185` throws in development on a `Btn` with no `href`, no `onClick`
and no `type="submit"`. `src/app/brick/[code]/page.tsx` renders six such buttons:

```
440:  <Btn size="sm">Hand it back</Btn>
441:  <Btn size="sm" disabled={!b.transferable} …>Hand it on</Btn>
443:  <Btn tone="brand" full>Declare it done</Btn>
450:  <Btn size="sm" full>Tick that it is done</Btn>
451:  <Btn size="sm" full>Re-scope it outward</Btn>
472:  <Btn tone="brand" full>Take it</Btn>
```

Lines 440–451 sit inside `{(mine || issuedByMe) && …}` (line 433). **`ines` holds 46 bricks and issued
38** — so 84 of 1468 brick pages (5.7%) crash. Crawling every internal link on `/market` I got
**6 × 500 out of 90** — one in fifteen clicks off this tab lands on a stack trace. Line 472 is guarded
by `refusals.length === 0`, which is never true (see §3), so `Take it` is the only one not crashing and
that is an accident.

⛔ **Rule 13 — "a control that does nothing cannot be shipped" — was enforced by making the app crash,
and the crash is now the shipped behaviour.** The fix is not to delete the buttons. It is §PROPOSED 1.

### 2 ⛔ `/market/returned` IS UNREADABLE AT 390

**Reproduce:** open `/market/returned` at 390. The header row prints "WHAT IT WAS" and "WHAT HAPPENED"
**on top of each other**; every data row overflows its own cell.

`src/components/lenses.tsx:259–303` — `Ledger` uses
`gridTemplateColumns: "96px minmax(0,1.3fr) minmax(0,1fr) 128px 92px"` with `gap: 14` and `18px` side
padding. Minimum width is `96+128+92 + 4×14 + 36 = 408px` against a `362px` content box. Measured:
`ln-row` elements report `scrollWidth 390 > clientWidth 362`. `Deadlines` (`lenses.tsx:63`) wraps itself
in `overflow-x: auto`; `Ledger` does not. **81 rows — the second-largest lens — are broken on a phone.**

### 3 ⛔ THE MARKET'S ONE ACTION — TAKING A JOB — IS UNREACHABLE ON EVERY LISTING IN THE PRODUCT

**Reproduce:** `document.querySelectorAll('.bw-take').length` on `/market` → **`0`**. Hover any card:
still 0, because it is not in the DOM at all.

`canTakeWork("ines")` returns `blocked: true` (three overdue: `DS-0199`, `GR-0136`, `SC-0129`), so
`market/page.tsx:371` passes `take={false}` and `BrickWall` never renders the control. Worse:
`takeRefusals(ME, b)` returns `['3 overdue', '15 of 12 held']` for **every one of the 84 open bricks**,
so `brick/[code]/page.tsx:467` never takes its `refusals.length === 0` branch either.

**The §INVENTED "take from the wall" mechanism, the brick page's Take panel, and the whole point of a
market are all switched off by one seed member's state, on every surface, at once.** Nothing on this tab
can be acted on. This is the single largest LENS 4 failure in the tab and it is invisible in code review
because every guard is individually correct.

### 4 ⛔ THE SORT CONTROL CHANGES NOTHING AT THE TOP OF THE WALL

**Reproduce:** the first three cells of `/market?sort=opens`, `?sort=price`, `?sort=due`, `?sort=recent`:

```
opens   ["/block/BL-0286","/block/BL-0143","/block/BL-0104","/brick/FE-0129", …]
price   ["/block/BL-0286","/block/BL-0143","/block/BL-0104","/brick/CP-0185", …]
due     ["/block/BL-0286","/block/BL-0143","/block/BL-0104","/brick/FE-0213", …]
recent  ["/block/BL-0286","/block/BL-0143","/block/BL-0104","/brick/FE-0213", …]
```

`BrickWall.tsx:192` renders `blocks` first, and `market/page.tsx:180` sorts them `z.gbp - a.gbp`
regardless of the `sort` parameter. Each block spans `3 × 2` cells, so **the three largest objects on
the screen never move.** A member changing the sort sees an identical screen and concludes the control
is dead. It is worse than dead — it is dead only in the part you can see.

### 5 ⛔ TWO OF THE DOORWAY'S THREE FIGURES ARE THE SAME NUMBER

On `/market` with no filters: **`78 matching now` · `78 open across the market`** · `£7.04m committed`.

`rows` (`market/page.tsx:53`) defaults to `fState === "open"` with no other filter, so it is exactly
`openAll` (line 89). Two thirds of the first thing a stranger reads is one fact printed twice. It only
diverges once a filter is on, which is the state a new user is never in.

### 6 ⛔ `/market/soon` SAYS 13 AND DRAWS 20

`LayerHead` figure is `String(rows.length)` = 13 (`[lens]/page.tsx:92`). The `Deadlines` grid is fed
`rows` **plus** `overdueOpen` (line 170) — 7 more — and prints `Overdue 7` in its own column. The
`§AA4` comment at lines 166–169 added the overdue column and never touched the headline. This is the
"counts that contradicted each other" class, one commit later.

### 7 ⛔ `/market/fields` SAYS "78 LISTINGS" OVER TWELVE FIELD CARDS

The lens draws twelve fields; the figure and the word `listings` are inherited from the generic head.
The page also carries a **Field chip row** (`[lens]/page.tsx:100–112`) above a grid **of the twelve
fields** — picking a chip filters twelve cards down to one. Two navigations for the same axis, stacked.

### 8 ⛔ "MATCHED TO YOU" RECOMMENDS JOBS WHOSE DEADLINE HAS PASSED

On `/market/for-you`, row 03 reads `FE-0213 · Front End · closes 07 Sep 26`. Today is 12 Sep 2026.
`matchesFor` (`src/lib/match.ts:25`) tests `b.state !== "open"` and never tests the deadline. **7 of the
84 "open" bricks are already past their date** and they are eligible for the lens whose entire promise is
that it knows what fits you.

### 9 ⛔ ONE LISTING IS DUE BEFORE IT WAS POSTED

`/market/returned`, first row: `IN-0234 · posted 11 Aug 26 · due 01 Aug 26`. One brick in 1468, printed
plainly on the page.

### 10 ⛔ A `box-shadow`, WHICH SYSTEM-9 §② SAYS DOES NOT EXIST IN THIS PRODUCT

`src/components/FilterBar.tsx:139`:

```
boxShadow: "0 18px 44px rgba(20,16,32,.16), 0 2px 8px rgba(20,16,32,.08)",
```

Measured live on the open popover. The at-rest scan misses it because a closed popover is unmounted —
which is the right call for rule 2 and the reason this has survived. `globals.css:556` also transitions
`box-shadow` on `.bw-lead > div`, which is inert but should go with it.

### 11 ⛔ TWO HORIZONTAL SCROLLERS CLIP MID-WORD WITH NO AFFORDANCE

At 1440 the lens sibling bar ends on **"By fie"** and the field chip row ends on a half-cut chip. Both
are `overflowX: auto` inside `.noscroll`, which hides the scrollbar (`globals.css:189–190`). Nothing
indicates there is more. `Layer.tsx`'s bar has `fade-x`; the Field row at `[lens]/page.tsx:103` does not.
Measured at 390: `noscroll fade-x 1372 > 362` and `noscroll 1758 > 362`.

### 12 ⛔ DEAD CODE, COUNTED

In `src/app/market/page.tsx`, **22 identifiers appear exactly once — at their import or definition:**
`Fig · Money · MemberName · Seal · StateMark · DomainMark · Consideration · Columns · StackBar · Dial ·
Reveal · Stagger · StaggerItem · Icon · BLOCKS · STATE_MEANS · JURISDICTION_NAME · TIMING_LABEL`, plus
four computed-and-discarded values: `byDomain` (183–186), `closingSoon` (112), `nonCash` (113),
`comps` (83, and its `comparables` import). `RoomFig` (384–391) is a dead function.

Three dead branches:
- `market/page.tsx:208` — `LENSES.filter((l) => l.id !== "open" || true)` is `|| true`, a no-op filter.
- `market/page.tsx:210` — `l.id === "fields" ? "fields open"` inside a `.slice(0, 5)`; `fields` is index 8.
- `brick/[code]/page.tsx:288, 292` — `t.label === "Confirmed"`; the `steps` array (line 61) has no such
  label, so the green tick and the confirm colour never render on any timeline.

### 13 ⛔ THE EMPTY STATE GIVES ADVICE THAT IS OFTEN FALSE

`market/page.tsx:364–367` always says *"Drop the state filter first; it is the one that cuts deepest."*
Reproduce at `/market?d=CP&a=token&k=upfront` — the state filter is at its default and is not what cut
anything. SYSTEM-9 §⑤ rule 4 asks a refusal to state what is actually missing.

### 14 ⛔ RAW DURATIONS AND EASINGS IN AN OWNED FILE

`src/components/Approve.tsx` writes `420ms`, `320ms`, `360ms` and `[0.26, 0.02, 0.23, 0.94]` at lines
56, 64, 86, 116, 131, 142, 213, 219. SYSTEM-9 §④: *"Resolve by NAME from `motion.theme.ts`. Never write
a raw duration or easing."*

### 15 ⛔ DOMAIN HUES SPENT ON SOMETHING THAT IS NOT A FIELD

`src/components/lenses.tsx:252–256` maps asset kinds onto domain hues — `equity → DOMAIN_HUE.FE`,
`token → DOMAIN_HUE.IT`, `convertible → DOMAIN_HUE.PR`. On `/market/barter` the "Equity" band header
wears FE Violet, which everywhere else in the product means *Front End*. SYSTEM-9 §②: *"A hue is never
spent on decoration."*

And inside that band the percentage bars (`lenses.tsx:230`) are drawn in each brick's **domain** hue, so
under an equity-violet header sit four bars in four unrelated colours. The header and the rows disagree
about what the colour means, five pixels apart.

### 16 ⛔ EVERY BRICK'S BRIEF REPEATS ITS OWN TITLE, 1468 TIMES OUT OF 1468

`/brick/PR-0108` prints `Settlement core with partial-fill accounting` as an `h1` at 52px and then
immediately, at 15.5px: *"Settlement core with partial-fill accounting. The holder works against the
criteria…"*. Measured: **1468 of 1468 briefs start with the title verbatim.** The remainder is
boilerplate repeated up to **149 times** (*"Acceptance is tested against the lines on this brick and
nothing else…"*). This is the AI-filler LENS 2 has now raised for seven rounds, sitting on the object
page of the tab that is supposed to sell the object.

### 17 ⛔ THREE LENSES DECLARE AN ACCENT THAT NEVER REACHES THEIR OWN PAGE

`market.ts` gives `cut` disputed, `soon` delivered and `returned` expired as `accent`. That field is read
only by the Doorway's `ways` tiles (`market/page.tsx:211`). `LayerHead` (`Layer.tsx:70`) has no `accent`
prop, so **all nine lens pages render the same PR-Azure room** — the repetition he named directly.

### 18 ⛔ SEVEN "OPEN" LISTINGS ARE PAST THEIR DEADLINE AND STILL COUNTED AS OPEN

`78 open across the market` includes 7 whose date has gone. `/market/soon` proves the product knows —
it collects them in a red column — while the door counts them as available inventory.

### 19 ⛑ 82 OPEN LISTINGS SHARE A TITLE WITH ANOTHER OPEN LISTING

Across 36 titles: *Permission variation application* ×4, *Settlement core with partial-fill accounting*
×3, *Position manager for concentrated ranges* ×3. On `/market/for-you`, rows **02 and 04 are both**
*"Component library against the design record"* at £35.0k and £20.1k with identical reason chips. A
member cannot tell which is which without opening both. The wall needs a distinguishing mark on
same-titled rows — the issuer, which it already has, is enough.

---

## PROPOSED

### 1 ⛔ MAKE THE SIX DEAD BUTTONS REAL, WHICH FIXES THE 84 CRASHES AND THE MARKET'S ONE ACTION AT ONCE

A `Btn` throws without a handler, so the only two honest fixes are "give it a handler" or "delete the
control". **Deleting is forbidden by rule 3 and by common sense — these are the market's verbs.** Build
the handler.

**Add `src/components/TakeJob.tsx`** (new file, owned by this tab):

```tsx
"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { AnimateNumber } from "motion-plus/react";
import { Icon } from "./icons";

/* MOTION SOURCE · the two-state press.
   Mount/unmount of the confirmation strip is Motion's exit-animation pattern,
   motion://examples/react/exit-animation (MotionScore S). The figure that moves
   because the record moved is AnimateNumber, motion://docs/react/react-animate-number,
   which ships in motion-plus@2.12.0 already in this tree.
   ⛔ AT REST the resting label is the real label and the resting figure is the
   real figure; the motion is only the transition between two true states. */

export function TakeJob({
  code, hue, held, clock, disabled, why,
}: {
  code: string; hue: string;
  /** what the money does the instant this is pressed */
  held: number;
  /** days the clock starts at */
  clock: number;
  disabled?: boolean;
  /** the first refusal, if there is one */
  why?: { rule: string; clears: string; href?: string };
}) {
  const r = useRouter();
  const reduced = useReducedMotion();
  const [stage, setStage] = React.useState<"idle" | "confirm" | "done">("idle");

  if (disabled && why) return null;          /* the refusal panel already says it */

  return (
    <div style={{ display: "grid", gap: 10 }}>
      <AnimatePresence mode="popLayout" initial={false}>
        {stage === "idle" && (
          <motion.button key="idle" type="button" onClick={() => setStage("confirm")}
            initial={false} exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}  /* = theme `ui` */
            style={{
              height: 44, borderRadius: "var(--r-pill)", background: hue, color: "#fff",
              fontSize: 14.5, fontWeight: 700, cursor: "pointer", width: "100%",
            }}>
            Take {code}
          </motion.button>
        )}
        {stage === "confirm" && (
          <motion.div key="confirm"
            initial={reduced ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
            style={{ display: "grid", gap: 10 }}>
            <span style={{ fontSize: 13, lineHeight: 1.5, color: "var(--color-ink-2)" }}>
              Pressing this holds{" "}
              <AnimateNumber className="fig" format={{ style: "currency", currency: "GBP",
                maximumFractionDigits: 0, notation: "compact" }} style={{ fontWeight: 750 }}>
                {held}
              </AnimateNumber>{" "}
              in escrow and starts a{" "}
              <AnimateNumber className="fig" suffix="-day" style={{ fontWeight: 750 }}>{clock}</AnimateNumber>{" "}
              clock, in one transaction. Nothing releases until both of you tick.
            </span>
            <span style={{ display: "flex", gap: 8 }}>
              <button type="button" onClick={() => { setStage("done"); r.refresh(); }}
                style={{ flex: 1, height: 40, borderRadius: "var(--r-pill)", background: hue,
                  color: "#fff", fontSize: 13.5, fontWeight: 700, cursor: "pointer" }}>
                Hold the money and start
              </button>
              <button type="button" onClick={() => setStage("idle")}
                style={{ height: 40, padding: "0 16px", borderRadius: "var(--r-pill)",
                  background: "var(--color-sunk)", color: "var(--color-ink-2)",
                  fontSize: 13.5, fontWeight: 650, cursor: "pointer" }}>
                Not yet
              </button>
            </span>
          </motion.div>
        )}
        {stage === "done" && (
          <motion.span key="done"
            initial={reduced ? false : { opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 560, damping: 21 }}   /* = theme `lively` */
            style={{
              display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 9,
              height: 44, borderRadius: "var(--r-pill)",
              background: "var(--color-verified-room)", color: "var(--color-verified-deep)",
              fontSize: 14, fontWeight: 700,
            }}>
            <Icon name="onboarding" size={16} /> You hold {code}. It is in My Work.
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}
```

Then, in `brick/[code]/page.tsx`, replace the six bare `Btn`s with real controls. The three that are
already complete mechanisms elsewhere become links, and the two that are ticks become the `Approve`
component's own buttons, which already have handlers:

```
440  <Btn size="sm">Hand it back</Btn>
  →  <Btn size="sm" href={`/work?return=${b.code}`}>Hand it back</Btn>
441  → href={`/work?transfer=${b.code}`}   (keep the `disabled` guard)
443  <Btn tone="brand" full>Declare it done</Btn>
  →  delete the duplicate and scroll to <Approve>, which already owns this tick:
     <Btn tone="brand" full href={`#close-${b.code}`}>Declare it done</Btn>
450/451 → href={`#close-${b.code}`} and href={`/analyst?rescope=${b.code}`}
472  <Btn tone="brand" full>Take it</Btn>
  →  <TakeJob code={b.code} hue={hue.solid} held={jm.held || totalGbp(b.consideration)}
              clock={u.days} />
```

⚑ **And the chain continues, which is what LENS 4 asks for.** `Approve` already holds the tick state in
React (`Approve.tsx:41`). Give the section an `id={`close-${b.code}`}` at `brick/[code]/page.tsx:280` so
"Declare it done" lands on the control that actually does it rather than on a second control claiming to.

### 2 ⛔ UNBLOCK THE MARKET — the block must be *escapable from where it stops you*

The overdue banner (`market/page.tsx:231–248`) is correct and well written. It is also the only thing
standing between a member and every action on the tab, and its one exit is a link to `/work`.

**Give it the cure inline.** Under the banner, list the three overdue jobs with a `Hand it back` and a
`Ask for more time` control per row, so the rule is cleared on the surface that enforced it:

```tsx
{block.blocked && (
  <div style={{ display: "grid", gap: 10, padding: "13px 17px", borderRadius: "var(--r-card)",
    background: "var(--color-delivered-room)", color: "var(--color-delivered-deep)" }}>
    {/* …the existing head, unchanged… */}
    <div style={{ display: "grid", gap: 6 }}>
      {block.overdue.slice(0, 3).map((b) => (
        <div key={b.code} style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap",
          padding: "9px 12px", borderRadius: "var(--r-sm)", background: "var(--color-surface)" }}>
          <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{b.code}</span>
          <span style={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: 600, overflow: "hidden",
            textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.title}</span>
          <span className="fig" style={{ fontSize: 12, color: "var(--color-disputed)" }}>
            {Math.floor((NOW - b.deadline) / DAY)}d over
          </span>
          <Btn size="sm" href={`/work?deliver=${b.code}`}>Hand it over</Btn>
          <Btn size="sm" href={`/work?return=${b.code}`}>Hand it back</Btn>
        </div>
      ))}
    </div>
  </div>
)}
```

Then **the wall's take control must render for everything else.** Today `take={!block.blocked}` turns it
off globally. Keep the semantics, change the surface: pass `take` through always and let the card show a
**locked** state carrying the reason, so the member learns the rule from the object rather than from the
absence of a control:

```tsx
/* BrickWall.tsx — replace the boolean with a reason */
export function BrickWall({ bricks, take = false, blockedBy, blocks = [] }: {
  bricks: Brick[]; take?: boolean; blockedBy?: string; blocks?: BlockRoll[];
})
/* brick.tsx:238 */
{take && (blockedBy
  ? <span className="bw-take" style={{ …, background: "var(--color-sunk)",
      color: "var(--color-ink-3)" }}>Clear {blockedBy} first</span>
  : <span className="bw-take" style={{ …, background: h.room, color: h.deep }}>Take this</span>
)}
```

### 3 ⛔ THE FIRST SCREEN MUST CONTAIN INVENTORY — take Fonts In Use's catalogue rhythm

**1697px of preamble on a market is the founder's "the front page looks sad and still", applied to the
tab that has 78 things to sell.** The Doorway is 100dvh by construction (`Doorway.tsx:76`), which is a
shared-file matter — §PROPOSED-shared 1 — but **the Market can fix its own half today** by switching
shapes and moving the tape above the door.

Reference taken: **Fonts In Use, refero style `470e5fb7`, opened in full.** Its whole composition is *no
hero at all*: a slim top bar, a secondary filter row, and then immediately a dense multi-column catalogue
of specimen cards with their metadata directly beneath, sections separated by one constant vertical gap
rather than alternating grounds. Its own rule — *"the specimens ARE the imagery; reserve colour for
content itself"* — is the rule `BrickWall.tsx:86` already states in its own words ("the picture slot, and
the picture is the field"). **The Market is a catalogue and it is currently wearing a landing page.**

```tsx
/* market/page.tsx — the new order of the first screen */
<div style={{ display: "grid", gap: 26, paddingTop: 6 }}>

  <Tape rows={tape} live={tapeLive} />            {/* 46px. The live thing leads. */}

  <Doorway
    shape="state"                                  {/* one lead figure, not three */}
    eyebrow="The Market" icon="market" hue={hue}
    job={fDomain ? DOMAIN_BY_ID[fDomain].name : "Work nobody has taken"}
    state={[
      { figure: String(openAll.length), label: "open across the market right now" },
      { figure: mfig(committedGbp),     label: "committed and unclaimed" },
      { figure: String(closingSoon),    label: "close inside a week" },   /* ← now used */
      { figure: String(nonCash),        label: "pay in something other than cash" },
    ]}
    …
  />

  {block.blocked && <OverdueBanner … />}
  <StickyFilterBar … />
  <Ladder … />                                     {/* §SIGNATURE */}
  <BrickWall … />
```

Three changes, each with a reason:
- **The tape leads.** It is the only live thing on the page and it is 46px. A market opens with the
  ticker running, not with a question.
- **`shape="state"`** replaces the 74px "What are you looking for?" with one very large real figure
  (`Doorway.tsx:186` renders the lead figure at `clamp(56px, 8.4vw, 108px)`), which is what Fonts In Use
  does with its own count and what Kraken does with its rank column. **The question is not information;
  `78 open` is.**
- **`closingSoon` and `nonCash` are already computed and thrown away** (`market/page.tsx:112–113`). They
  are the two most decision-shaped facts on the page. Print them.
- **Delete the duplicate `matching now`** (BROKEN §5) and show it only when a filter is on:
  ```tsx
  ...(rows.length !== openAll.length
    ? [{ figure: String(rows.length), label: "match the filters you have on" }] : [])
  ```

**Target after the change, to be measured at 1440: the first job above `y 900`.**

### 4 ⛔ THE LENS PAGES KEEP THE FILTERS AND THE SORT

Landing on any lens today throws away Shape, Paid-in, Your-rooms and the entire sort control; only
Field survives. Nine pages where the tab's controls vanish.

`[lens]/page.tsx` — hoist the same `FilterBar` the index uses, minus the State group (a lens *is* a
state predicate), and route every href through `/market/${lens.id}?…`:

```tsx
const qs = (patch: Record<string, string | undefined>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries({ d: fDomain, a: fAsset, k: fShape, sort, ...patch }))
    if (v && !(k === "sort" && v === "opens")) p.set(k, v);
  const s = p.toString();
  return s ? `/market/${lens.id}?${s}` : `/market/${lens.id}`;
};
```

**Delete the separate Field chip row** (`[lens]/page.tsx:100–112`) — it is the same axis the bar's Field
group already owns, drawn twice, and on `/market/fields` it is drawn three times.

### 5 ⛔ FIX THE FOUR FIGURES THAT DISAGREE WITH WHAT IS UNDER THEM

```tsx
/* [lens]/page.tsx:92 — soon counts what it draws */
figure={lens.id === "cut"  ? mfig(cutTotal)
      : lens.id === "soon" ? String(rows.length + overdueOpen.length)
      : lens.id === "fields" ? String(byDomain.length)
      : String(rows.length)}
label={lens.id === "cut"  ? "taken off these listings"
     : lens.id === "soon" ? `on a date · ${overdueOpen.length} already past it`
     : lens.id === "fields" ? "fields with something open"
     : rows.length === 1 ? "listing" : "listings"}
```

```ts
/* match.ts:25 — do not recommend a job whose date has gone */
if (b.state !== "open" || b.issuer === handle || b.deadline <= NOW) continue;
```

```ts
/* market.ts — an open listing past its date is not open inventory.
   `open` and `fields` both read this, so both stop lying at once. */
rows: () => visibleBricks().filter((b) => b.state === "open" && b.deadline > NOW),
```
and add a tenth lens rather than hiding them, because seven jobs nobody will now see is worse:
```ts
{ id: "lapsed", name: "Past their date", question: "Open, and the date has gone",
  fact: "Still unclaimed and already late. The issuer has to move the date or pull it.",
  icon: "clock", accent: "var(--color-disputed)",
  rows: () => visibleBricks().filter((b) => b.state === "open" && b.deadline <= NOW) },
```

### 6 ⛔ THE LEDGER GETS A SCROLLER AND A PHONE SHAPE

```tsx
/* lenses.tsx:259 — wrap it the way Deadlines is wrapped */
<div className="noscroll fade-x" data-scroller
     style={{ overflowX: "auto", overscrollBehaviorX: "contain" }}>
  <div style={{ minWidth: 720, display: "grid", gap: 0,
       borderRadius: "var(--r-card)", overflow: "hidden", background: "var(--color-surface)" }}>
    …existing…
  </div>
</div>
```
and at 390 collapse to two lines per row instead of five columns, via the same `@media` pattern
`brick/[code]/page.tsx:536` already uses:
```css
@media (max-width: 520px) {
  .ledger-row { grid-template-columns: minmax(0,1fr) auto !important; row-gap: 6px; }
  .ledger-row > :nth-child(1), .ledger-row > :nth-child(3) { grid-column: 1 / -1; }
  .ledger-head { display: none !important; }
}
```

### 7 ⛔ SORT MUST MOVE THE BLOCKS TOO

```ts
/* market/page.tsx:178 — the projects obey the sort the member chose */
const wallBlocks = (fShape === "solo" ? [] : shownBlockIds)
  .map((id) => blockRoll(id)!).filter(Boolean)
  .sort((a, z) =>
      sort === "due"    ? a.soonest - z.soonest
    : sort === "recent" ? z.postedAt - a.postedAt
    : sort === "opens"  ? z.opens - a.opens
    : z.gbp - a.gbp)
  .slice(0, fShape === "block" ? 8 : 3);
```
and when the sort is `due` or `recent`, **interleave** rather than always leading, so a project only
takes the head of the wall when it earns it on the chosen axis.

### 8 ⛔ THE EMPTY STATE NAMES THE FILTER THAT ACTUALLY CUT

```tsx
{(() => {
  const on = [
    fDomain && { k: "d", n: DOMAIN_BY_ID[fDomain].name, href: qs({ d: undefined }) },
    fAsset  && { k: "a", n: ASSET_LABEL[fAsset],        href: qs({ a: undefined }) },
    fShape  && { k: "k", n: SHAPE_LABEL[fShape],        href: qs({ k: undefined }) },
    fRoom   && { k: "room", n: SOCIETIES.find(s=>s.id===fRoom)!.name, href: qs({ room: undefined }) },
    fState !== "open" && fState !== "all" && { k: "s", n: STATE_HUE[fState].label, href: qs({ s: "open" }) },
  ].filter(Boolean) as { k: string; n: string; href: string }[];
  /* which single filter, dropped, returns the most? Computed, not guessed. */
  const best = on.map((f) => ({ ...f, n2: countWithout(f.k) })).sort((a, z) => z.n2 - a.n2)[0];
  return (
    <Empty title={`No job is ${on.map((f) => f.n).join(" and ")} at once`} hue={hue}>
      Nothing is withheld — these {on.length} conditions have no overlap today.
      {best && <> Dropping <strong>{best.n}</strong> returns <span className="fig">{best.n2}</span>.{" "}
        <Link href={best.href} style={{ textDecoration: "underline" }}>Drop it</Link></>}
    </Empty>
  );
})()}
```
This satisfies §⑤ rule 4 and rule 5 at once — it says what is missing *and* what fills it, with a
figure and a denominator, and the figure is real.

### 9 · THE SMALL ONES, ALL OF THEM

| where | do |
|---|---|
| `FilterBar.tsx:139` | delete `boxShadow`; use `background: var(--color-surface)` on a `var(--color-sunk)` page + `outline: 1px solid var(--color-line)`. Elevation is a surface step. |
| `globals.css:556` | drop `box-shadow` from the transition list |
| `FilterBar.tsx:87,147` · `lenses.tsx:205` | `borderRadius: 2/3` → `var(--r-xs)` is too big for an 8px dot; **propose a sixth token `--r-dot: 2px` to the shared pass** (§PROPOSED-shared 3) rather than each file inventing one |
| `market/page.tsx:208` | delete the `|| true` filter |
| `market/page.tsx:210` | delete the unreachable `fields` branch |
| `brick/[code]/page.tsx:288,292` | the label is `"Accepted"`, not `"Confirmed"` — fix the comparison so the timeline's confirm tick renders |
| `market/page.tsx` imports | remove the 18 unused; delete `RoomFig`, `byDomain`, `comps`; **use** `closingSoon` and `nonCash` per §PROPOSED 3 |
| `lenses.tsx:252–256` | `ASSET_HUE` stops borrowing domain hues — see §PROPOSED-shared 2 |
| `lenses.tsx:230` | the not-cash bar takes the **asset's** colour, not the brick's domain |
| `Approve.tsx` | every raw duration/easing resolved from `motion.theme.ts` |
| `[lens]/page.tsx:103` | add `fade-x` to the Field scroller, or delete the row per §PROPOSED 4 |
| `Layer.tsx:70` | accept `accent` and use it for the icon tile + figure on `cut`, `soon`, `returned`, `lapsed` — §PROPOSED-shared 4 |
| seed | `IN-0234` deadline precedes `postedAt` |
| seed | strip the title prefix from all 1468 briefs; vary the 149× boilerplate or move it to a single "how acceptance works" panel that appears once per page rather than once per brick |
| `BrickBrief`/`Ranked` | when a title is not unique among visible rows, append the issuer: `{b.title} · {MEMBER_NAME(b.issuer)}` |

---

## REFERENCES

### refero — every id, opened

| id | what it is | what it supplies here | what is NOT taken |
|---|---|---|---|
| **`470e5fb7-8e29-4b30-acc5-fb2907d86b51`** — Fonts In Use (style, **full style pulled**) | a typographic specimen archive | ⛔ **the composition §T asks for, and it is the furthest thing in the corpus from this tab's current shape.** *No hero at all.* Slim top bar → one secondary filter row → immediately a dense multi-column catalogue, metadata directly beneath each item, sections separated by one constant `30px` gap rather than alternating grounds. Its stated rule *"reserve colour for content itself"* and *"the specimens are the imagery"* is exactly `BrickWall.tsx:86`'s own argument, already half-built. `density: compact`, `cardPadding: 20`, `elementGap: 10`, `columnGap: 20`. | its monochrome, its `2px` radii, its Benton/Relay faces, its white canvas, its `1180px` cap |
| **`46156b44-5f16-42f5-8257-c921ba0385c5`** — Uniswap Cup (style, **full style pulled**) | a live tournament bracket | **the readout grammar for the Ladder and the wall's figures**: monospace for *every* numerical figure including display sizes (`32px / 700 / letterSpacing −0.02em`), compact bordered score blocks rather than cards, explicit drawn connector lines as the structural device between related blocks, and an "active" state expressed as a **filled accent block** rather than a colour change on text. `sectionGap: 48`, `elementGap: 8`. | Fuchsia Flare, `0px` radius, the `#f2f2f2` canvas, its ghost-only buttons |
| **`f82268ca-128d-4048-a8e7-39873214da61`** — Airbnb filters (screen, **image opened at full**) | the price-range filter panel | ⛔ **the sourced shape for §SIGNATURE.** Every listing's price drawn as a vertical bar across the full width of the panel, a dual-thumb range laid over the bottom of it, **bars inside the range saturated and bars outside ghosted**, and — the part worth stealing hardest — **the primary button carries the live count the range will return: "Show 471 places".** | its pink, its `Filters` modal (this tab needs the ladder *on the page*, not behind a button) |
| **`9633bd76-d37a-4529-8a44-fdb7f2fc1c0e`** — Parallel job marketplace (screen, **image opened at full**) | 398 jobs, 4-up card grid | ⛔ **`Jobs (398)` is the first heading and the grid starts at `y≈300`** on a page whose search sits at `y≈130` — no hero. **Every card carries its action (`Apply Direct`) and its save control (a heart, top-right) AT REST, not on hover.** The salary band is the only figure on a card. | its yellow, its `N/A` price placeholders, its outlined-card flatness |
| **`fb578ee6-651e-49fb-90b7-adcf738abecb`** — Kraken prices (screen, **image opened at full**) | 192 crypto assets, sortable index | **a market index with an act-on-it pill on every single row and a rank ordinal in column one**, price + 24h change + market cap carried per row, zero hero above the fold. Confirms `/market/for-you`'s ranked-list direction is right and should spread. | its purple chrome, its table hairlines (DESIGN.md rejects tables as the default structure), its density at body size |

### Motion+ — and one gap I must state plainly

⛔ **`ReadMcpResourceTool` is not available in this session.** `mcp__motion-plus__search-motion-source`
resolves and returns the `motion://…` URIs listed below, but there is no tool in this environment that
can read an MCP resource body — I searched the deferred-tool index for it by exact name and by keyword
and it is absent. **So I could not paste Motion+ example source.** What I did instead, and it is a real
source rather than my taste: **`motion-plus@2.12.0` is installed in this tree** (`node_modules/motion-plus`,
exporting `AnimateNumber`, `Ticker`, `ScrambleText`, `Typewriter`, `Cursor`, `AnimateText`), so the prop
contracts below are transcribed verbatim from its shipped `dist/react-entry.d.ts`, and the usage pattern
from motion.dev's public `react-animate-number` page.

| uri | what it supplies | status |
|---|---|---|
| `motion://docs/react/react-animate-number` | `AnimateNumber` — the figure that moved because the record moved | **API read from `react-entry.d.ts:70–108`.** Props: `children: number \| bigint \| string` · `locales?: Intl.LocalesArgument` · `format?: Intl.NumberFormatOptions` (no scientific/engineering) · `prefix?` / `suffix?: string` · `trend?: 1 \| -1 \| 0 \| (old,new)=>number` · `transition?` (applies to `y` digit-spin, `width` resize, `opacity` enter/exit). Import: `import { AnimateNumber } from "motion-plus/react"` |
| `motion://docs/react/react-ticker` | the tape strip | already in use, `Tape.tsx:83`. Full `TickerProps` read from `react-entry.d.ts:124–222` — note `velocity`, `hoverFactor`, `fade`, `safeMargin`, `loop`, `axis`, `pageTransition` are all available and only four are being used |
| `motion://examples/react/exit-animation` (MotionScore **S**) | the two-state press in `TakeJob`, and the Ladder's brush appearing | pattern named in `Tape.tsx:7–12` and `Approve.tsx:8–14`; reused, not re-derived |
| `motion://docs/react/react-svg-animation` — `pathLength` | the Ladder's median rule drawing left-to-right on arrival | named in SYSTEM-9 §④ |
| `motion://docs/react/react-use-time` | ⛔ **one driver for the wall's deadline bars.** `/market` currently renders 61 cells each with its own `Deplete`; SYSTEM-9 rule 3 says an animation count that scales with data is a fault | named in SYSTEM-9 §④ |
| `motion://examples/react/shared-layout-animation` (MotionScore **B**) | `layoutId` from a wall card to the brick page's hero — DESIGN.md's *"the tile you clicked is the panel you land on"*, which this tab does not do today | free result, source link resolved |
| `motion://ui/react/stats-live-panel` | **a Motion UI section I want installed:** a live panel with a ticking counter, a trend delta and a **path-drawn sparkline**. It is the exact shape of the per-field readout at `market/page.tsx:277–315`, which is currently four flat `Panel`s | ⚑ **queued for the co-ordinating pass** — a tab agent may not run `npx shadcn@latest add @motion/…` |
| `motion://ui/react/stats-counters` | scroll-in counters with **tabular** animated figures, for the Doorway's `state` row | ⚑ queued for the co-ordinating pass |

⚑ **Also disclosed because the docs server requires it:** matching Motion+ examples exist whose source I
could not retrieve — *Number counter*, *Number formatting*, *Number trend*, *Radix: Slider with
AnimateNumber*, *Line graph*, *Characters remaining*, *Modal: Shared layout*, *Create Button*,
*Family-style dialog*, *Accordion*, *Navigation: Command palette*, *CTA: Signup with celebration*,
*Usage pricing calculator*, *Mask wipe*. Their demo pages are public
(`https://examples.motion.dev/react/<name>`, `https://motion.dev/ui/sections/react-<name>`). Full source
is a Motion+ benefit — `https://motion.dev/plus`, a one-time payment, not a subscription — and members
get it through the Motion+ MCP server. **This session's client cannot read MCP resource bodies at all**,
which is an editor/harness gap rather than a membership gap: `motion-plus` is already a dependency here.

---

## SIGNATURE

> # ⛔ **THE LADDER — every open job in the field, standing on one price axis, with what that field actually settles for drawn across them.**

**A market has exactly one thing no other surface in this product has: a price distribution.** The Race
has a rung ladder, the Workshop has a dark ground, the graph has its elbows. **The Market's object is the
shape of what work is worth**, and today that shape exists as a 14px decoration called `Spread`
(`market/page.tsx:393–412`) that only appears once you have already picked a field.

**Promote it to the tab's object, full width, above the wall, on every view.**

```
  £2k                                      median £34.9k                          £480k
   │      ▁  ▂▃ ▅▆█▇▅▃▂  ▁ ▂ ▁                  ┃         ▁  ▁    ▂  ▁        ▁      │
   ├──────────────────────────────────────────╂──────────────────────────────────────┤
   │        ░░░░░░░░ half land in here ░░░░░░░░╂░░░░░░░░                              │
   └───────────────────────────────────────────────────────────────────────────────────┘
        ◀ 61 of 78 open jobs are in this band ·  drag to filter the wall  ▶
```

**What it is made of, and where each part comes from:**

- **The bars** — one per open listing in the current view, at its own price, height by count in bucket.
  Sourced: **Airbnb `f82268ca`**, price histogram, image opened. In-range bars at `hue.solid`; out-of-range
  bars at `color-mix(in srgb, hue.solid 22%, var(--color-sunk))`. Not opacity — an opaque blend, per
  SYSTEM-9 §② on secondary ink.
- **The median rule** — a 3px vertical at the field's settled median, drawn from the top on arrival with
  `pathLength` (`motion://docs/react/react-svg-animation`), in `--color-verified` because a settlement is
  a thing both parties ticked and that is what confirm green means.
- **The interquartile band** — `p25`→`p75` shaded at 32%, which `Spread` already computes.
- **The two ends** — `low` and `high` in mono, `Uniswap Cup 46156b44`'s readout grammar: monospace,
  `letterSpacing −0.02em`, at display size.
- **The brush** — drag across it and the wall below filters to that band, `layout`-animating into its new
  arrangement. The URL gains `?p=12000-90000`, so it is shareable and back-buttonable like every other
  filter on this tab.
- ⛔ **The count lives on the control, not beside it** — Airbnb's *"Show 471 places"*, rendered with
  `AnimateNumber` so the figure **spins as you drag**:
  ```tsx
  <AnimateNumber className="fig" transition={{ type: "spring", stiffness: 380, damping: 38 }}
    suffix={inBand === 1 ? " job" : " jobs"}>{inBand}</AnimateNumber>
  ```
- **At rest it is finished.** Every bar renders at its true height in the served markup; the median rule
  renders at full length and `pathLength` only replays it. The brush's resting position is the full range.

**Why it is the right object and not decoration:** it answers, in one glance and without a word, the
three questions a person actually arrives at a market with — *is there anything here in my range · is
this listing priced like the others · what does this field really pay*. It is the same data the four
`Panel`s at `market/page.tsx:277–315` spell out in four boxes of prose and figures. **It replaces them.**
And it is functional: it is a filter, so it is not a chart bolted onto a page, it is the page's control.

**Placement:** directly under the filter bar, `height: 112` at 1440, `height: 76` at 390, full content
width. Present on `/market`, on every `/market/[lens]`, and on `/brick/[code]` as a **12px-tall single-row
variant with one lit tick** — *this job, against its field* — which gives the brick page the one thing it
cannot say today: whether this price is normal.

---

## TWO INVENTIONS

### ⓐ VISUAL / MOTION — **THE WALL BREATHES ON ONE CLOCK**

**What.** Every live listing's deadline bar on the wall is driven by a **single** `useTime` clock
(`motion://docs/react/react-use-time`), and the bars do not merely sit at their fraction — the whole wall
**pulses once, in field order, every 40 seconds**, left to right, one hue at a time, at `ambient`
(1.9s, the only perpetual token). What travels is a faint lift in the depletion bar's saturation. It reads
as the market having a pulse, and the order it travels in is the field order, so the pulse is *information*
— you learn which colour is which field by watching it once.

**Bound to:** `useTime()` in **one** provider at the top of `BrickWall`, distributed by index. Not one
timer per card. This is the direct answer to SYSTEM-9 §④ rule 3 — `/market` renders **61** independently
animated `Deplete` bars today, which is an animation count that scales with data volume, which is named
as a fault.

**Why it is not decoration:** it is reversible only by reversing the field order, and the field order is
the palette's order, so a reversed pulse would teach the wrong mapping. Rule 2 satisfied.

**How to reverse it:** delete the `<WallClock>` provider and give `Deplete` its resting width as a plain
style. One file, one component, and every bar still shows its true fraction at rest.

### ⓑ FUNCTIONAL — **WATCH A PRICE, AND BE TOLD WHEN IT MOVES**

**What.** Every card, every lens row and the brick page gain a **watch** control — the shape Parallel
`9633bd76` puts top-right on every job card, at rest, not on hover. But this product already has something
Parallel does not: **`repriceOf` derives, for any listing, exactly how much has come off and when**
(`market.ts:15–27`), and `changesOf` derives date moves as well (`market.ts:146–171`). **`b.watchers` is
already printed on every brick page (`brick/[code]/page.tsx:499`) and there is no way to become one.**
Half a mechanism, shipped.

**The chain, all of it, because LENS 4 says do not build half:**

1. **Watch** — a control on the card, on the Ranked row, on the Ledger row and in the brick page's flank.
   It increments the real `watchers` figure, and the figure moves with `AnimateNumber` because the record
   moved (SYSTEM-9's `lively`, the only token allowed to overshoot, and the only two events allowed to
   use it are a seal landing and a figure the record moved — this is the second).
2. **The Inbox learns.** A watched listing that is cut, whose date moves, or that is taken by somebody
   else becomes a row in `/inbox`, phrased from `changesOf`: *"PR-0115 was cut by 14%. £5.9k has come off
   since you started watching."* The Inbox already renders outside events; this is one more source.
3. **A tenth lens, `/market/watching`** — everything you watch, on **one Ladder**, so you can see your
   whole watchlist against its fields' medians in a single object. This is the signature paying a second
   dividend.
4. **The Market's door counts it** — a fifth state figure, *"N you watch · M moved this week"*, which is
   the only figure on the door that is about *you* and the only reason to come back tomorrow.
5. **And the far end of the chain, which is what makes it worth building:** a watch is a **demand signal
   the issuer can see**. `/brick/[code]` already shows the issuer `watchers` and `opens`. Give the issuer,
   and only the issuer, one line under it: *"7 people are watching and nobody has taken it. The last three
   PROTO.SOL.CORE jobs settled at £132k, £106k and £35.3k — you are asking £35.8k."* **That is the product
   telling a seller why their listing is not moving, from its own record.** It is `comparables()` — already
   imported and already unused on `/market` — finally doing something.

**Bound to:** `watchers` on `Brick`, `repriceOf`/`changesOf` in `lib/market.ts`, `comparables` in
`lib/consensus.ts`. **Nothing new is invented in the data model; every figure already exists.**

**How to reverse it:** the watch control is one component (`<Watch code={…} />`); delete it and the
`watchers` figure returns to being read-only, exactly as today. The `/market/watching` lens is one entry
in the `LENSES` array. The issuer line is one conditional in the brick page's flank.

---

## PROPOSED — shared

**Five things this tab cannot fix inside its own files. Each is stated as what must be true, with the
measurement behind it.**

### 1 ⛔ `Doorway` HARD-CODES A FULL VIEWPORT IN ALL THREE OF ITS SHAPES

`Doorway.tsx:76` `minHeight: calc(100dvh - var(--topbar) - 120px)` · `:172` same at `−160px` · `:259`
same at `−220px`. **There is no way for any tab to open with content above the fold.** On the Market this
costs 1697px at 1440 and 2326px at 390 before the first job.

**Proposed:** a `fill?: boolean` prop, defaulting **false**, so a surface that is a catalogue, a ledger or
a queue opens with its contents visible and only a genuine front door fills the screen.

```tsx
minHeight: fill ? "calc(100dvh - var(--topbar) - 120px)" : undefined,
paddingBlock: fill ? undefined : "clamp(28px, 4vw, 48px)",
```

⚑ **This almost certainly affects more than the Market.** Whoever merges should measure "first content
pixel" on every tab that uses `Doorway` and decide `fill` per surface once, rather than tab by tab.

### 2 ⛔ TWELVE OF THE TWENTY-TWO SURFACE HUES *ARE* THE TWELVE DOMAIN HUES, AND THE MARKET IS WHERE IT BREAKS

`palette.ts:53` — `SURFACE_HUE.market = DOMAIN_HUE.PR`. Also `record = IN`, `money = CP`, `inbox = FE`,
`workroom = RS`, `consensus = LE`, `network = IT`, `race = TK`, `wire = SC`, `societies = GR`, `life = DS`,
`clerk = CM`. **Eleven of twelve fields double as a place.**

SYSTEM-9 §② states the rule this breaks: *"The twelve domain hues mean one thing — a field… A hue is never
spent on decoration."* Measured consequence on this tab: **`/market` and `/market?d=PR` render an
identical ground**, and `/brick/PR-0108` — a Protocol Engineering job — is the same blue room as the
Market itself. A member cannot learn "azure means Protocol Engineering" on the one surface where all
twelve hues appear together, because the surface is azure.

**Proposed:** the five places that already took their own hue — `make` Umber, `analyst` Iris, `trust`
Flare, `seo` Jade, `flows` Amethyst, and `work` Persimmon — show the pattern is workable. **Give the
remaining sixteen their own.** The Market's, specifically, should be a **neutral** ground, because the
Market is the one surface whose content is all twelve hues at once and a coloured room fights every card
on it. *(Round-one comment `§AE1` already reasons exactly this way about the Workshop: "the place where
work is MADE should not be mistaken at a glance for the place where it is found (azure)." The same
sentence is the argument for the Market not being azure either.)*

### 3 · A SIXTH RADIUS TOKEN, OR A RULE THAT SETTLES THE DOT

Measured at rest on `/market`: `1.5px · 2px · 3px · 5px` alongside the five tokens, all of them on
**8–10px colour swatches** (`FilterBar.tsx:87,147`, `lenses.tsx:205`, `brick/[code]/page.tsx:348`,
`brick.tsx:60`). SYSTEM-9's grammar has nothing between `0` and `10px` and `--r-xs: 10px` on an 8px dot is
a circle. **Either add `--r-dot: 2px` with the meaning "a swatch, not a control", or rule that swatches
are `--r-pill`.** Six files are currently each deciding for themselves.

### 4 · `LayerHead` SHOULD ACCEPT THE ACCENT ITS CALLERS ALREADY DECLARE

`Layer.tsx:70` has no `accent` prop, so four of the Market's lenses — `cut`, `soon`, `returned` and the
proposed `lapsed` — declare an accent in `market.ts` that reaches only the Doorway tile. **Nine lens pages
therefore render the same room.** Add `accent?: string`, apply it to the icon tile and the figure. This
is the cheapest available fix for "certain tabs are repetitive", and it is not Market-specific — every
tab with a `[view]` route has the same shape.

### 5 · TWO MOTION UI SECTIONS TO INSTALL

A tab agent may not run `npx shadcn@latest add @motion/<section>`. Requested:
- **`motion://ui/react/stats-live-panel`** → replaces the four flat `Panel`s at `market/page.tsx:277–315`
  with a live panel carrying a ticking counter, a trend delta and a path-drawn sparkline. The Market
  already computes every input (`demandSignal`, `priceReference`, `settledSeries`).
- **`motion://ui/react/stats-counters`** → tabular animated figures for the Doorway's `state` row, which
  today is plain text in `.fig`.

Restyle both to Pantara's tokens and tell this tab where they landed.

---

⚑ **AND THE ONE SENTENCE THIS TAB'S ROUND TWO COMES DOWN TO:** *the Market currently spends the whole
first screen asking a stranger a question, then shows them 78 jobs none of which they can take, six of
which crash when opened, sorted by a control that does not move the top of the page.* **Fix the crash,
give the member back the verb, put the inventory above the fold, and draw the one thing a market has that
nothing else does.**
