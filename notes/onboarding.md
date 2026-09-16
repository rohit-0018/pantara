# onboarding — round 2

Route `/onboarding` · owns `src/app/onboarding/page.tsx` (44 lines) and `src/components/Onboard.tsx` (284 lines).
Ground: `SURFACE_HUE.onboarding` = Confirm `#12b76a` / room `#ddf6ea` / deep `#0a6e40` (`src/lib/palette.ts:69`).

Everything below was read on the rendered page at 1440×900 and 390×844 against the running dev server on
3300, walking all six steps, going back, leaving to `/market` and returning, reloading, tabbing through,
and rendering once with JavaScript disabled. Screenshots and the raw probe JSON are in the session
scratchpad (`ob/walk.json`, `ob/1440-*.png`, `ob/390-*.png`).

---

## MEASURED

**The Doorway eats the whole first screen, and the question is below the fold at both widths.**

| | 1440×900 | 390×844 |
|---|---|---|
| Doorway band | `y=72 → 888`, **816px tall**, `#ddf6ea`, radius 40px, padding 48px | **706px tall** |
| last content inside the band (the "rooms you clear" caption) ends at | `y=649` | `y=598` |
| **empty mint below that content** | **239px** | **181px** |
| `h1` "Six answers, and none of them are decoration" | 74px / 800 / Archivo / tracking −2.96px / lh 65.12px | 36px / lh 31.68px |
| **`h2` of the actual question — "Claim a handle"** | **`y=1095`** | **`y≈1120`** |
| viewport height | 900 | 844 |
| **scroll required before the member can see the question they came for** | **≥195px** | **≥276px** |
| whole document | 1417px tall — the band is **58% of it** and holds three figures | 1469px |

The cause is shared chrome and it is deliberate: `src/components/Doorway.tsx:76` sets
`minHeight: "calc(100dvh - var(--topbar) - 120px)"` with the comment *"The doorway owns the first
screen."* That is correct for a destination tab. On the one tab that is a **flow**, it guarantees the
first question is never on the first screen. See `## PROPOSED — shared`.

**Step-by-step document height (1440 / 390):** s1 1417/1469 · s2 1453/1659 · s3 1438/1695 · s4 1882/1911 ·
s5 1829/2036 · s6 2032/2562. No horizontal overflow at either width (`scrollWidth === innerWidth` on
every step). No console errors, no page errors, at either width, on any step.

**Radius census on the rendered page** (SYSTEM-9 §② asks every tab to report non-token radii):
`40px` ×1 (the room) · `20px` ×2–7 (cards) · `14px` ×8–14 (panels/rows) · `10px` ×2 · `9999px` ×19–32.
Non-token values found: **`2px` ×1–14**, **`3px` ×1**, **`4px` ×1**, **`5px` ×1**. The `2px` are the
3×11px hue ticks inside `Chip` (`prim.tsx:137`) and `StateMark` (`prim.tsx:57`) — a 3px-wide mark cannot
carry a 10px radius, so this is the token grammar not covering sub-10px marks rather than a tab fault.
Reported, not fixed here.

**Type census:** Inter 193–236 nodes, JetBrains 13–25, **Archivo 1 on steps 1–5 and 95 on step 6**. The
display face appears exactly once on five of six steps (the doorway `h1`) and then 95 times on the last.
Every step heading is `h2` at 24px / 700 / **Inter** (`Onboard.tsx:267`) — the question itself never
gets the display face on any step.

**Progress, measured:** at step 1 the `StackBar` (`Onboard.tsx:57-60`) renders `done=0`, and its track
background is `var(--color-sunk)` while the "left" segment hue is *also* `var(--color-sunk)`
(`Onboard.tsx:59`). **The progress bar at step one is one flat 8px grey strip, sunk on sunk, visually
identical to a divider.** At 390 this is the only thing between the step label and the chip rail.

**The chip rail at 390 wraps to three rows** (Handle · Person or company · Fields / Capital · Who sees
you / Your first screen), 130px of chrome above a question that is still 500px further down.

**Sticky chrome:** `header.topbar` is `position: sticky; top: 0; height: 60px; z-index: 40;
background: rgb(251,249,247)` with **`backdrop-filter: none`**. At `scrollY = 300` an opaque paper bar
slices straight across the mint room with a hard edge and clips the top of the display headline's
ascenders. `aside.rail` is `position: sticky; top: 0; height: 900px`.

**At rest is clean.** With JavaScript disabled the whole of step 1 renders server-side: eyebrow,
headline, fact, all three figures, the step label, the bar, the six chips, the question, the body copy
and the input. Nothing renders an animation start value. Rule 2 passes.

**Keyboard, measured tab order from the handle input:**
`input → Next → BODY → rail links (7) → topbar Ask → step chip "Handle"`. Focus **escapes to the
document** after the primary action and re-enters at the navigation rail; a member who answers step 1
and tabs forward lands in the rail, not in step 2. Focus rings are `solid 3px` throughout (good).

**Storage after walking all six steps, leaving to `/market` and returning:**
`localStorage: []`, `sessionStorage: []`, `document.cookie: ""`. The returned page reads
`Step 1 of 6 · Handle` and the handle input value is `""`.

---

## BROKEN

**B1 · `src/components/Onboard.tsx:54` — the page makes a promise it does not keep.**
The line *"Leave now and you come back to this step."* is rendered at 12.5px in `--color-ink-3`,
right-aligned, 1247px from the step label it belongs to. It is false. All six answers live in
`React.useState` (`Onboard.tsx:31-37`) with no persistence of any kind — the file's own header comment
(`Onboard.tsx:17-18`) repeats the claim: *"Each step persists, so leaving returns you to the step you
stopped at rather than to the beginning."*
**Reproduce:** fill step 1, click Next through to step 6, navigate to `/market`, navigate back to
`/onboarding` → `Step 1 of 6 · Handle`, input empty, every chip unticked. Same on reload. Measured:
`localStorage`, `sessionStorage` and `cookie` are all empty. This is `walk` rule 13 in prose form — a
statement that does nothing.

**B2 · `src/app/onboarding/page.tsx:21` — the tab tells a new member they clear a room they do not clear.**
```ts
const clearsFor = SOCIETIES.filter((s) => s.route === "bar" && (s.bar?.minDelivered ?? 0) === 0 && (s.bar?.minStanding ?? 0) === 0).map((s) => s.id);
```
It reads two of the five legs of `Society["bar"]` and ignores `capital`, `domains` and `entityKind`
(`src/lib/types.ts:315-322`). The only society it returns is `first-cheque`, whose real bar is
(`src/lib/seed.ts`, SOCIETIES):
```ts
bar: { minDelivered: 0, capital: ["1m-10m", "over-10m"], entityKind: null, domains: ["CP"], minStanding: 0 },
```
So a member who has just answered **"None declared"** to the capital question and picked Protocol
Engineering and Design is shown a lime panel headed **"Rooms whose door you already clear → First
Cheque"** with the caption *"Drawn from admission rules you already satisfy."* They do not satisfy them.
The same wrong count is printed twice more: in the Doorway state as **"1 rooms you clear with no
record"** (`page.tsx:35` → `Onboard` receives it at `page.tsx:40`) and as the middle Stat on step 6
(`Onboard.tsx:186`).
**Reproduce:** open `/onboarding`, read the third doorway figure; walk to step 4, choose "None
declared", then any step ≥ 4 shows the panel at `Onboard.tsx:246-258`.

**B3 · `src/app/onboarding/page.tsx:35` and `Onboard.tsx:186` — "1 rooms".**
`String(clearsFor.length)` with the fixed plural label `"rooms you clear with no record"`, and
`l="rooms you already clear"` on the Stat. Both render **"1 rooms"** at both widths today.

**B4 · `src/components/Onboard.tsx:61-66` — the gate is decorative; every step is jumpable.**
```tsx
<Chip key={s} active={step === i} onClick={() => setStep(i)} hue={done[i] ? STATE_HUE.verified : undefined}>{s}</Chip>
```
`setStep(i)` is unconditional. **Measured:** from a fresh page with nothing answered, one click on the
"Your first screen" chip lands on `Step 6 of 6 · Your first screen`, which then reads *"Your first
screen is already full"* over `0 jobs waiting in your fields` and `None confirmed deliveries`. The
disabled `Next` / `"Answer this first"` at `Onboard.tsx:237-239` is bypassed by the control sitting
directly above it.

**B5 · `src/components/Onboard.tsx:190` + `src/components/draw.tsx:125` — the empty dial is invisible.**
The well is `background: "var(--color-sunk)"` (`Onboard.tsx:190`) and `Dial`'s track circle is
`stroke="var(--color-sunk)"` (`draw.tsx:125`). Both resolve to `#f2eeea` (`globals.css:20`). When
`empty` is set, the two coloured arcs are suppressed (`draw.tsx:126`), so **a 96×96 SVG renders with
zero contrast against its own ground** and only the 13px "No record" label is visible. Confirmed by DOM
probe: the SVG is present, 96×96, `aria-label="No record yet"`, and nothing in it can be seen.
DESIGN.md's first complaint — *"a rate is a ring… where v1 wrote a number, v2 draws it"* — fails on the
one figure this tab draws.

**B6 · `src/components/Onboard.tsx:140` — the capital answer is stored as a display string, so nothing
can test against it.**
```tsx
{["None declared", "Under £50k", "£50k – £250k", "£250k – £1m", "£1m – £10m", "Over £10m"].map((c) => (
```
`capital` ends up holding `"£50k – £250k"`. Every door and filter in the product tests
`CapitalBand` ids — `"none" | "under-50k" | "50k-250k" | "250k-1m" | "1m-10m" | "over-10m"`
(`src/lib/types.ts:4`) — and `CAPITAL_BAND_LABEL` already exists at `types.ts:6` and is imported by
**four other surfaces** (`app/societies/page.tsx:16`, `app/life/[handle]/page.tsx:17`,
`app/network/page.tsx:16`, `app/society/[id]/page.tsx:18`). Onboarding, the place the band is *asked*,
is the only one that retypes the labels by hand. The `why` line at `Onboard.tsx:138` says *"Room doors
and capital filters test against it"* — they cannot.

**B7 · `src/components/Onboard.tsx:120-126` — the Fields step offers two fields that are not open, and
contradicts its own doorway figure.**
`page.tsx:34` prints **"10 fields open at launch"** (`DOMAINS.filter(d => d.open)`). The chip row then
renders all twelve with no distinction, because `d.open` is received (`Onboard.tsx:25`) and never read.
**Measured at step 3, 1440:** `Growth 4` and `Compliance 6` render identically to the ten open ones and
are freely selectable, and their counts feed the "open jobs" sum at `Onboard.tsx:131`. Growth is
`open: false` (`taxonomy.ts:18`) and Compliance is `open: false` with `requiresCredential: "fca"`
(`taxonomy.ts:19`). A member can declare a field the Market has no lens for.

**B8 · `src/components/Onboard.tsx:121` — selecting a field destroys the one thing the hue is for.**
```tsx
<Chip key={d.id} hue={picked.includes(d.id) ? undefined : DOMAIN_HUE[d.id]} active={picked.includes(d.id)} …>
```
`active` routes to `{ background: "var(--color-ink)", color: "var(--color-paper)" }` (`prim.tsx:126`).
So Protocol Engineering is azure until you declare it and then it is **black**. SYSTEM-9 §② : *"the
twelve domain hues mean one thing — a field… a hue is never spent on decoration."* This is the moment
the member states which hue is theirs, and the interface takes it away. Measured on `1440-s2-picked.png`.

**B9 · `src/components/Onboard.tsx:204-217, 236` — a choice with no consequence, and a dead end.**
`finishedBy` is set to `"took"` or `"posted"` and is read nowhere except `done[5]`. Both answers lead to
the same `Btn tone="brand" href="/market"`. "Post your first ask" is composed in the Workshop
(`/make`, `ROUTES.md`), not the Market, so choosing it and pressing the only exit takes the member to
the wrong place. `walk` rule 13.

**B10 · `src/components/Onboard.tsx:79-80` — the handle field has no uniqueness check, no label, no cap,
and no keyboard submit.**
```tsx
<input value={handle} onChange={(e) => setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, ""))}
  placeholder="yourname" className="fig" style={{ flex: 1, fontSize: 17 }} />
```
- **Measured:** typing `pantara` — the House's own handle, present in `MEMBER_BY_HANDLE` — is accepted
  silently and renders the House's mark as "yours". The copy above it (`Onboard.tsx:75`) says *"You
  claim it once and it cannot be transferred."*
- **Measured:** 50 characters accepted, no counter, no max.
- **Measured:** pressing Enter in the field does nothing (no `<form>`, no `onKeyDown`); the state stays
  `Step 1 of 6`.
- No `id`, no `name`, no `<label>`, no `aria-label`, no `autoComplete`. The rendered input is 32px tall
  inside a 52px pill, so the touch target is the wrapper's, not the control's.

**B11 · `src/components/Onboard.tsx:158-171` — the consent step is three ad-hoc chip rows, not a
radiogroup, and "Anyone" is first in all three.**
No `<fieldset>`, no `<legend>`, no `role="radiogroup"`, no `aria-checked`; the label at
`Onboard.tsx:164` is a plain `<span>` bound to nothing. The rule "consent is off until said" is
honoured in state (all three start `null`) — but the **most permissive option is the leftmost and
first-tabbed in every row**, which is a permissive default by layout. `Onboard.tsx:172-176` correctly
refuses to advance, and that refusal is the best-written thing on the tab.

**B12 · `src/components/Onboard.tsx:71` — the step transition is nothing.**
```tsx
<div key={step} className="arrive" style={{ ["--rise" as string]: "0px" }}>
```
Travel is explicitly zeroed, so moving between six steps is a bare opacity blink with no direction.
`AnimatePresence` is imported at `Onboard.tsx:4` and never used, so there is no exit either. SYSTEM-9
§④ rule 2: *"motion that would read identically reversed is decoration."* Back and Next are currently
indistinguishable.

**B13 · dead imports and dead props.** JSX-usage counts, measured:
- `page.tsx:2` `Room` (0) · `page.tsx:4` `Label, H, Panel, Btn, Chip` (0, 0, 0, 0, 0) · `page.tsx:6`
  `SpringNum` (0).
- `Onboard.tsx:3` `Link` (0) · `Onboard.tsx:4` `AnimatePresence` (0) · `Onboard.tsx:5` `H`, `Money`,
  `DomainMark` (0, 0, 0).
- Props sent and never read: `domains[].gloss` and `domains[].open` (`page.tsx:39`),
  `societies[].blurb`, `societies[].minDelivered`, `societies[].minStanding` (`page.tsx:16-19`). The
  gloss is the one-line explanation of each field (`taxonomy.ts:10-21`) and the member never sees it.

**B14 · the Stat tiles use the wrong radius token for what they are.**
`Onboard.tsx:277` renders the three step-6 tiles at `var(--r-sm)` (14px = "a panel or a row" per
SYSTEM-9 §②) when they are control surfaces / small wells (`--r-xs`, 10px). Minor, but it is the
grammar and it is checkable.

**B15 · the second ground.** `Onboard.tsx:247` opens a `Panel hue={SURFACE_HUE.societies}` — a lime
`#edf8dd` band — on a tab whose one free variable is its confirm-green ground (SYSTEM-9 §③.1). Two
tinted grounds on one surface is the one dimension the system says is not free.

---

## PROPOSED

The whole proposal is one move: **stop making the member read about the consequences of their answers
and start printing them.** SYSTEM-9 §⑥ ends with *"a question that cannot show its consequence
immediately is moved to where the consequence lives, or cut."* Right now exactly one of six questions
does that — the handle derives its mark (`Onboard.tsx:82-86`) — and it is the best moment on the tab.

### P0 · The composition: a sheet on a field, not a hero over a stack

**Take from Waka Waka (refero style `dbfdd355-b07e-40d6-9571-09284475794c`, opened in full):** *"a
centered, narrow off-white canvas that feels like a printed sheet pinned to a larger neutral field,
giving the whole interface an artifact-like presence… visual hierarchy driven by scale and whitespace
rather than color or decoration… negative space rather than explicit dividers."*

Applied in Pantara's tokens, not Waka Waka's (its 0px radius, Helvetica, 445px cap and monochrome are
all rejected — DESIGN.md §3 forbids 0px and SYSTEM-9 §② fixes the faces):

- The **field** is the tab's own ground, `SURFACE_HUE.onboarding.room` `#ddf6ea`, full-bleed behind
  everything, `--r-room` 40px. That is the one free variable, spent.
- The **sheet** is `--color-surface` `#ffffff` at `--r-card` 20px, `max-width: 620px`, centred on the
  field with ≥64px of field visible on every side. One question per sheet. Nothing else on it.
- The 816px Doorway is **deleted from this tab** and its three figures move onto the field beside the
  sheet at 1440 (and under it at 390) as the **live** consequence figures — see P2.
- Vertical rhythm from the same reference: section gap 40–54px, element gap 6–20px, hierarchy from
  scale and space, no rules.

**Take the step frame from Airbnb (refero screen `c91ca562-11f8-4cb3-a37b-3438ef51bb6e`, opened):**
- The **progress is a segmented bar pinned to the bottom of the viewport, full-bleed**, one unequal
  segment per phase, filled left-to-right. It is not jumpable and it is not a chip rail. It replaces
  `Onboard.tsx:57-66` entirely and fixes **B4** by construction.
- **"Save & exit" is a persistent pill at top right** — the leave-and-return promise becomes a control
  instead of a sentence (fixes **B1**'s copy; P1 fixes its truth).
- `Back` is a **text link bottom-left, outside the sheet**; `Next` is a filled pill bottom-right.
  They are never adjacent, so the step-1 disabled `Back` (`Onboard.tsx:234`) can simply not render.
- Options are full-width rows: marker + bold title + **one sentence of the consequence** underneath.

**Take the option grid from ElevenLabs (refero screen `50235ae9-2f33-4262-b121-0461444899c7`, opened):**
the multi-select question as a **card grid with the selection stated under the question** ("Select all
that apply"), **Back and Continue as a centred pair**, and **a quiet dot row at the very bottom** —
never a rail of six jumpable labels.

### P1 · Persistence, because the sentence already promises it

Fixes **B1**. All six answers into one versioned record, written on every change, read on mount,
cleared by the Save-&-exit control's sibling "start again".

```tsx
/* src/components/Onboard.tsx — replaces the six useState calls at :31-37 */
const KEY = "pantara.onboarding.v1";
type Draft = {
  step: number; handle: string; kind: "person" | "organisation" | null;
  picked: DomainId[]; capital: CapitalBand | null; buys: DomainId[];
  payWithin: PayWindow | null; consent: Record<string, string | null>;
  finishedBy: "took" | "posted" | null;
};
const EMPTY: Draft = { step: 0, handle: "", kind: null, picked: [], capital: null, buys: [],
  payWithin: null, consent: { record: null, card: null, contact: null }, finishedBy: null };

const [draft, setDraft] = React.useState<Draft>(EMPTY);
const [hydrated, setHydrated] = React.useState(false);
/* ⛔ Read AFTER mount, never during render: the server has no storage and the
   surface must be correct at rest in the served HTML (SYSTEM-9 §② "correct at
   rest"). Step 1 is what the server sends; a returning member is moved to their
   step on the client, which is a restoration, not a gate. */
React.useEffect(() => {
  try { const raw = localStorage.getItem(KEY); if (raw) setDraft({ ...EMPTY, ...JSON.parse(raw) }); }
  catch { /* private mode: the flow still works, it simply does not remember */ }
  setHydrated(true);
}, []);
React.useEffect(() => {
  if (!hydrated) return;
  try { localStorage.setItem(KEY, JSON.stringify(draft)); } catch { /* ignore */ }
}, [draft, hydrated]);
```
If storage is refused, the sentence at `:54` must not render. Silence is the honest state.

### P2 · Every answer pays off, and the payoff is a running figure — SYSTEM-9 §⑥ as a surface

This is the heart of it. **Take from Spyglass (refero screen `6f68f45d-3ee9-4dd3-8861-8374d27424c9`,
opened in full)**, which is the single best reference found for this problem:

- the question is a **wall of the actual objects being chosen between**, each carrying its own evidence
  (real counts, real thumbnails) — not a row of abstract labels;
- a **live consequence meter pinned top-right** — `Credits +0` over `0 of 15 brands` — that moves on
  every selection and states its own cap;
- **the CTA carries the count: `Continue (0/15)`**;
- a search field and a category filter above the wall, so the picker is a filterable market;
- a refusal row bottom-left — *"Can't find brand? Search meta"* — an escape hatch for the taxonomy.

Applied per question, with the figure each one moves named from `SYSTEM-9` §⑥'s own table:

| step | what is asked | the figure that moves, live, the moment it is answered |
|---|---|---|
| 1 | the handle | the mark, derived (already right) **plus** the collision verdict — see Invention 1 |
| 2 | person or organisation | *"an entity check will be asked at your first settlement, not now"* appears/disappears; the Life card silhouette switches shape |
| 3 | **the fields you work in** | **`n` open jobs** — and the four highest-value bricks in those fields render *as bricks* beside the sheet, using `components/brick.tsx`, the real Market object |
| 4 | **the fields you BUY in** (new, §⑥) | **`n` jobs you could issue**, and the Consensus rows that become yours |
| 5 | capital band | **the rooms this opens and the rooms it does not** — both lists, named, with the failed clause printed |
| 6 | **when you need to be paid** (new, §⑥) | **`n` open jobs designated to you**, counted live, falling as the window tightens |
| 7 | consent | the three sentences that will be true about you, printed in full, changing as you choose |
| 8 | first screen | **the Market itself**, filtered, rendered — not a promise that it will be full |

The two questions §⑥ adds both pay off immediately, which is why they are the two that belong on the
surface. The ones §⑥ lists that cannot pay off here — **jurisdiction** (its consequence is the Clerk's
form set), **credentials you hold** (its consequence is a gated category at the moment you try to take
one), **smallest/largest job** (its consequence is the acceptance declaration in the Workshop) — are
**moved to where the consequence lives**, exactly as §⑥ instructs, and onboarding says so in one line
rather than asking them blind. That is the rule applied, not dodged.

The counter itself, using the component this repo already ships and already uses
(`motion-plus@npm:@motionplus/core@2.12.0`, verified installed; `SpringNum` at `draw.tsx:88-100`
already drives `AnimateNumber` this way):
```tsx
import { AnimateNumber } from "motion-plus/react";
/* MOTION SOURCE · motion://docs/react/react-animate-number, demonstrated at
   motion://examples/react/number-counter (MotionScore A). Each DIGIT travels to
   its new value. The resting text is the true figure in the served HTML. */
<AnimateNumber
  format={{ maximumFractionDigits: 0 }} locales="en-GB"
  transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 160, damping: 24 }}
>{designated}</AnimateNumber>
```
Bound to `picked`, `capital` and `payWithin`; it is the same number the Market will show, which is the
point.

### P3 · Fix the four correctness bugs at their source

**B2 — one bar evaluator, used everywhere.** The current filter reads two of five legs. Proposed as a
shared helper (queued below, not written here):
```ts
/* src/lib/society.ts — proposed, new */
export function clearsBar(s: Society, m: { delivered: number; standing: number; capital: CapitalBand | null; domains: DomainId[]; kind: EntityKind | null }) {
  const b = s.bar; if (!b) return { clears: false, failed: ["admission is not by bar"] };
  const failed: string[] = [];
  if (m.delivered < b.minDelivered) failed.push(`${b.minDelivered} confirmed deliveries, you have ${m.delivered}`);
  if (m.standing  < b.minStanding)  failed.push(`standing ${b.minStanding}, you have no record yet`);
  if (b.capital.length && (!m.capital || !b.capital.includes(m.capital))) failed.push(`capital in ${b.capital.map((c) => CAPITAL_BAND_LABEL[c]).join(" or ")}`);
  if (b.domains.length && !b.domains.some((d) => m.domains.includes(d)))  failed.push(`work in ${b.domains.join(" or ")}`);
  if (b.entityKind && m.kind && !b.entityKind.includes(m.kind))           failed.push(`a ${b.entityKind.join(" or ")}`);
  return { clears: failed.length === 0, failed };
}
```
On a new record with no capital and no fields this returns `clears: false` for `first-cheque` with
`failed: ["capital in £1m – £10m or Over £10m", "work in CP"]`. **The failed clause is the payoff** —
SYSTEM-9 §⑤.4, *"a refusal states what is missing"* — and it turns the capital question's consequence
into a real, immediate, reversible one: choose "£1m – £10m" and First Cheque moves from the closed list
to the open list in front of you. That is his societies illustration, done properly.

**B3 — plural.** `${n} ${n === 1 ? "room" : "rooms"}`, and at zero the label is a refusal, not "0 rooms".

**B6 — store the id, render the label.**
```tsx
import { CAPITAL_BAND_LABEL, type CapitalBand } from "@/lib/types";
{(Object.keys(CAPITAL_BAND_LABEL) as CapitalBand[]).map((band) => (
  <button type="button" key={band} onClick={() => set({ capital: band })} …>
    <span>{CAPITAL_BAND_LABEL[band]}</span>
    {draft.capital === band && <Seal size={18} />}
  </button>
))}
```
Six labels stop being retyped, four other surfaces stay in step, and the answer becomes testable.

**B7 + B8 — the Fields step is the Market's own object, with the hue kept.**
Render all twelve so the taxonomy is honest, but a closed field is a `Chip` that states its own state
rather than a live control — it carries `Opens later` and no `onClick`, which `prim.tsx:144-150`
already handles correctly by falling back to a `<span>`. And selection **intensifies** the hue instead
of replacing it: `background: DOMAIN_HUE[d].room` → `background: DOMAIN_HUE[d].solid, color: "#fff"`,
with the tick mark becoming a `Seal`. The hue is the declaration; keeping it is the whole system.

**B5 — the empty dial gets a visible track.** The empty state's ring must not be its own ground. Either
the well moves to `--color-surface`, or `Dial` takes a `track` prop. And SYSTEM-9 §⑤.5 — *"an empty
state says what fills it and who fills it"* — so the caption gains its second half: *"Both of you tick
a delivery and this ring gets its first arc."*

**B9 — finish the chain.** `"Post your first ask"` routes to `/make?t=accept` and `"Take your first
job"` routes to `/market?fields=<picked>&pay=<payWithin>`, each carrying the answers as the filter.
`finishedBy` is written to the draft so the record can note which it was, as the copy claims.

**B10 — the handle becomes a real field.** `<form onSubmit>` so Enter advances; `id`/`<label>`;
`maxLength={24}` with a live remaining count in mono; `autoComplete="off"`; and a collision check
against `MEMBER_BY_HANDLE` — see Invention 1.

**B11 — a real radiogroup.** `<fieldset>` + `<legend>` per row, `role="radio"`/`aria-checked` on each
option, and **the order reversed so the most restrictive option is first and first-tabbed**. "Consent
is off until said" is a layout rule as much as a state rule.

**B13 — delete the dead imports; use the dead props.** `d.gloss` is the one-line explanation of each
field (`taxonomy.ts:10-21`) and belongs under the field name on the card. `s.blurb` is the one-line
description of each room and belongs on the room card in the capital payoff.

### P4 · Motion, all of it sourced, all of it directional

**Between steps — direction carries which way you moved.** `AnimateView` is installed and verified in
this tree at `node_modules/motion-plus/dist/animate-view.d.ts`:
```ts
interface AnimateViewProps {
  transition?: Transition;
  enter?: TargetAndTransition | ((types: string[]) => TargetAndTransition);
  exit?:  TargetAndTransition | ((types: string[]) => TargetAndTransition);
  share?: TargetAndTransition | ((types: string[]) => TargetAndTransition);
  update?: TargetAndTransition | ((types: string[]) => TargetAndTransition);
  onAnimationStart?: ViewAnimationStartCallback;
  onAnimationComplete?: ViewAnimationCompleteCallback;
  name?: string;
}
declare function AnimateView({ children, ...props }: PropsWithChildren<AnimateViewProps>): JSX.Element;
```
Source pattern: `motion://examples/react/animate-view-types` (MotionScore B) — *"using AnimateView with
`addTransitionType` to create directional prev/next slideshow animations."* Next enters from the right
and exits left; Back is the exact reverse. Resolve the transition by name — `ui` 0.26s
(`motion.theme.ts:58`) — never a raw duration. **Caveat, stated rather than papered over:
`addTransitionType` is not among the exports of the installed `motion@13.2.0` (`animateView` and
`ViewTransitionBuilder` are). If the named export is absent at build time, carry the direction in
`enter`/`exit` as a function of a `data-dir` attribute instead; the mechanism and the source are the
same, only the type-tagging differs.** Fixes **B12**.

**The step navigator — real source, already installed.** `motion-plus/react` exports `Carousel` and
`useCarousel`; the hook's shape, read from `node_modules/motion-plus/dist/react-entry.d.ts`:
```ts
interface CarouselInfo {
  currentPage: number; totalPages: number;
  nextPage: VoidFunction; prevPage: VoidFunction;
  isNextActive: boolean; isPrevActive: boolean;
  gotoPage: (page: number) => void;
}
```
`isNextActive` is the gate — bound to `done[step]`, the disabled state stops being a paint job and
becomes the navigator's own refusal. Dot styling from
`motion://examples/react/carousel-pagination-scaling` (MotionScore A) — *"pagination dots that scale
down at the edges"* — which is the quiet bottom dot row both ElevenLabs and Airbnb use, and which
cannot be clicked ahead.

**The consequence figure** — `AnimateNumber`, as P2. **The seal landing on an answered question** —
`lively` 0.24s, the one token allowed to overshoot (`motion.theme.ts:60`), and this is one of its two
legitimate uses: a figure the record moved. **The four bricks arriving beside the sheet** —
`motion://ui/react/hero-editorial-stagger` via `components/motion-ui/stagger-reveal`, stagger `tight`
0.026 (`motion.theme.ts:63`), capped at four so the count never scales with data (§④ rule 3).
**Everything is correct at rest**: the figures' resting text is the real figure in the served HTML, the
bricks are whole, the segmented bar's resting width is its true width.

---

## REFERENCES

**refero — flows** (all searched with `platform: "web"`, as required)

| id | what it supplied |
|---|---|
| flow **8496** · Wealthsimple *Open Chequing Account*, 15 screens | the one-question-per-screen KYC rhythm with **inline validation that names the failed rule** — *"You must be a citizen of at least one country."* — and `Next` disabled until the rule is satisfied. The model for P3's failed-clause refusal. |
| flow **8625** · ElevenLabs *Signup, Onboarding & Plan Selection*, 29 screens | the short preference onboarding (steps 11–16) that ends in a **confirm-selections** screen before the workspace. The proof that a preference flow earns a review step, which Pantara's step 6 is trying and failing to be. |
| flow **1952** · Square *Merchant onboarding*, 38 screens | the entity-type question early, **"Selections overview" → "Welcome / Next steps" → "Dashboard (first sign-in)"** as three distinct screens. Confirms that "your first screen" and "the summary of what you said" are two different surfaces, which is why P2 makes step 8 the Market itself. |
| flow **9985** · GlossGenius/Typeform, 19 screens | the empty/filled pairing of every single input as its own state. Where the discipline of "one question, two states" came from. |

**refero — screens** (`platform: "web"`, images OPENED in full)

| id | opened | what it supplied |
|---|---|---|
| `6f68f45d-3ee9-4dd3-8861-8374d27424c9` · Spyglass onboarding | ✔ full | **the reference of the round.** The picker IS the wall of real objects with their real evidence; a live consequence meter pinned top-right (`Credits +0` / `0 of 15 brands`); **the count on the CTA — `Continue (0/15)`**; search + category filter above the wall; a taxonomy escape hatch bottom-left. The whole of P2. |
| `c91ca562-11f8-4cb3-a37b-3438ef51bb6e` · Airbnb host visibility | ✔ full | **full-bleed segmented progress pinned to the bottom** (unequal phases, not jumpable); **"Save & exit" as a persistent top-right pill**; "Questions?" beside it; radio-cards as full-width rows with a sentence of consequence; Back as a text link bottom-left and Next as a pill bottom-right, both outside the content column; **no rail, no hero, no topbar at all.** The whole of P0's step frame. |
| `50235ae9-2f33-4262-b121-0461444899c7` · ElevenLabs *"What would you like to do…"* | ✔ full | the multi-select as a **5×2 card grid** with "Select all that apply" stated under the question; selected = 2px border, unselected = hairline; **Back + Continue as a centred pair**; **an 8-dot progress row at the very bottom**, the current dot an elongated pill. |
| `edd1dd4e-8403-4b4d-beb4-298e40f85aec` · Wealthsimple residency | ✔ full | **grouped questions inside one recessed card**, each with a bold group heading, a plain-language question and nothing pre-selected; **Back as a text link above the title**, so leaving and committing are never adjacent; a lone centred pill for Next. The model for the consent step (B11). |
| `ee091851-f9c0-4d27-b542-5455d35951b3` · ElevenLabs role selection | listing | 4×2 option grid + Back/Skip + 7-dot indicator — corroborates the dot row. |
| `b8269c19-f754-42e2-b477-a2f835de473a` · Wise *"What would you like to do now?"* | listing | three stacked option rows with icon, text, chevron, and **"Decide later"** as a first-class link. The precedent for deferring a question rather than asking it blind (§⑥'s "moved to where the consequence lives"). |

**refero — styles**

| id | what it supplied |
|---|---|
| `dbfdd355-b07e-40d6-9571-09284475794c` · **Waka Waka**, retrieved in full | **§T's furthest reference.** *"a centered, narrow off-white canvas that feels like a printed sheet pinned to a larger neutral field"* · hierarchy *"driven by scale and whitespace rather than color or decoration"* · *"vertical rhythm established by distinct gaps… relying on negative space rather than explicit dividers"* · section gap 40–54px, element gap 6–20px, card padding 20px. **Taken:** the sheet-on-a-field composition and the rhythm. **Not taken:** its 0px radius (DESIGN.md §3 forbids 0px), its Helvetica, its monochrome, its 445px cap, its "no distinct CTA colour". |
| `c0f2f768-838b-4ef0-bc08-f0188b55eee3` · **Typeform** | corroboration on the questionnaire mood — *"large serif headlines… tight tracking and elegant line breaks"*, *"purple appears only as a delicate accent for section labels, like editorial ink rather than a brand blast"*. Read as a reminder that the ground may tint the **labels**, never the whole canvas. Palette not taken. |
| `654d0238-ed16-49d7-b0af-562a3f1b2cd1` · Spotify | already the platform reference in SYSTEM-9 §①; cited here only for the radius grammar B8 and B14 are measured against. |

**Motion+ / Motion**

| uri | what it supplies |
|---|---|
| `motion://examples/react/animate-view-types` (MotionScore B) | directional prev/next via `AnimateView` + `addTransitionType`. The step transition, B12. |
| `motion://examples/react/carousel-pagination-scaling` (MotionScore A) | pagination dots that scale down at the edges. The step navigator. |
| `motion://docs/react/react-animate-number` · `motion://examples/react/number-counter` (A) | `AnimateNumber`, per-digit travel. The consequence figure, P2. |
| `motion://docs/react/react-animate-view` | the `AnimateView` API page. |
| `motion://docs/react/react-svg-animation` | `pathLength` — the empty dial's first arc, B5. |
| `motion://ui/react/hero-editorial-stagger` via `components/motion-ui/stagger-reveal` | the four bricks arriving beside the sheet. |
| `motion://ui/react/card-stack` | returned by the dot-row search; the fanned stack is **not** taken — a wizard is not a deck. |

⛔ **SOURCE ACCESS, STATED PLAINLY.** This session has **no `ReadMcpResourceTool`**, so the `motion://`
URIs above could not be resolved to their file bodies. I tried: `ToolSearch "select:ReadMcpResourceTool"`
(no match), `ToolSearch "read MCP resource uri"` (no match), and `WebFetch` against
`https://examples.motion.dev/react/animate-view-types` and
`https://examples.motion.dev/react/carousel-pagination-scaling` (both client-rendered; only metadata and
a "View source" link came back, no code). **Rather than inventing the source, every API signature quoted
in `## PROPOSED` is read verbatim from the packages already installed in this tree** —
`node_modules/motion-plus/dist/animate-view.d.ts` and
`node_modules/motion-plus/dist/react-entry.d.ts`, `motion-plus@npm:@motionplus/core@2.12.0`,
`motion@13.2.0`. The co-ordinating pass should read the two example URIs for their exact bodies before
implementing; the one thing that must be checked there is `addTransitionType`, which is **not** an
export of the installed `motion@13.2.0` (verified: `motion/react` exports `animateView` and
`ViewTransitionBuilder`, not `addTransitionType`).

⚑ Also per the Motion codex's required disclosure: several matching examples are **Motion+ content**
whose source was not returned inline — *Number counter*, *Number formatting*, *Number trend*, *Radix:
Slider with AnimateNumber* (all A), *Line graph* (B), and the Motion UI sections *Mask wipe*, *Carousel
controls*, *Toast stack*, *CTA: Signup with celebration*, *Usage pricing calculator*. Their demo pages
are public (`https://examples.motion.dev/react/…`, `https://motion.dev/ui/…`); full source is a Motion+
benefit (`https://motion.dev/plus`, a one-time payment) delivered through the Motion+ MCP server. This
repo already has a Motion+ dependency installed, so the gap is the missing resource-reader in *this*
session, not the membership.

---

## SIGNATURE

# THE STUB.

A perforated counterfoil running down the right edge of the sheet — the one object on this tab and
nowhere else in the product.

The sheet holds the question. The stub holds what the question **did**. Every time an answer is given,
one line prints onto the stub, in the hue of the thing it moved:

```
  ⌐ @kirill              ·  claimed 12 Sep       [the mark, 20px, derived]
  ⌐ A person             ·  no entity check yet
  ⌐ PR · DS              ·  19 open jobs          [azure + peach ticks]
  ⌐ Buys in SC           ·  9 you could issue     [crimson tick]
  ⌐ £1m – £10m           ·  1 room opens, 3 stay shut
  ⌐ Paid within 30 days  ·  14 designated to you
  ⌐ Seen by: one room    ·  reachable by: nobody
```

It is a receipt being printed while you talk. It is the only place in the product where the *cost* and
the *gain* of an answer sit on the same line. It grows downward as the sheet changes above it, so the
member can always see the whole of what they have said without going back — which is the review screen
Square spends a separate page on, made continuous.

And it is not decoration: **at the end the stub tears off and becomes the first page of the record.**
The perforation is a real edge — a 1px dashed rule and a 10px notch at both ends, at `--r-xs` — and the
final action is `Tear off and go to your Market`. The same object then appears at the top of
`/record/@you` on day one, which is why a new member's record is not empty: it has a stub in it.

Nothing else on the platform is a counterfoil. A member would know this screen from across a room.

---

## TWO INVENTIONS

**① VISUAL / MOTION — the handle collides in public.**

Today typing `pantara` is accepted in silence (**B10**) and renders the House's own mark as yours. The
invention: the mark **is** the collision check. As the handle is typed, the identity square builds; the
moment the string matches a row in `MEMBER_BY_HANDLE`, the square **resolves into that member's mark**
and their name prints beneath it in their own earned face (`earnedFace(standingOf(handle).delivered)`,
`prim.tsx:89` — the ink a member earns by delivering), with the refusal underneath:

> **Taken.** Cadence Partners has held @cadence since 2024. A handle is never transferred.

You do not read that it is taken. You **see whose it is**, in their colour, which is a far harder thing
to argue with and costs nothing the product does not already compute.

- **Bound to:** `MEMBER_BY_HANDLE[draft.handle]` and `standingOf(handle)` — both already imported by
  `prim.tsx`, no new data.
- **Motion:** the resolve is `ui` 0.26s (`motion.theme.ts:58`); the *free* verdict — and only the free
  one — lands on `lively` 0.24s, the one token allowed to overshoot, because a claimed handle is one of
  the two genuinely good events this product has.
- **Reversed how:** delete one character and the foreign mark dissolves back to your own derived grid
  on the same curve, the name unprints, the refusal goes. The check is continuous and has no submit.

**② FUNCTIONAL — the designation counter, and what it cost.**

`Continue · 14 designated` — the Continue button carries the live count of open jobs that would be
designated to this member right now, recomputed from every answer given so far. Taken straight from
Spyglass's `Continue (0/15)` (`6f68f45d-…`).

The invention is the **second half**, which no reference had and nothing in this product does: the
figure is a control. Press it and a strip slides out showing **the bricks that dropped out when the
last answer narrowed it** — the four jobs you just lost, as real brick cards, each labelled with the
clause that excluded them:

> `PROTO.BRIDGE · £18k` — **excluded: pays in 60 days, you asked for 30**

Every product shows you what an answer gains. None shows what it costs. This one does, and because the
cost is shown as the actual objects rather than a number, the member can decide the trade is wrong and
widen the answer on the spot.

- **Bound to:** the diff between the designated set before and after the last mutation of
  `{picked, buys, capital, payWithin}` — computed from `BRICKS` and the same predicate `/market` uses,
  so the figure and the Market can never disagree.
- **Reversed how:** the strip carries one control — `Widen to 45 days` — which re-applies the previous
  answer, and the counter springs back up with `AnimateNumber` while the four bricks fly back into the
  designated set. The cost of an answer is always one click from being undone, which is the only way
  showing it is kind rather than cruel.
- **Follows the chain:** the same predicate then seeds the Workshop's acceptance declaration floor and
  ceiling (§⑥) instead of the guess taken from an empty record.

---

## PROPOSED — shared

**S1 · `src/components/Doorway.tsx:76` — a flow needs a fourth archetype, or none at all.**
`minHeight: "calc(100dvh - var(--topbar) - 120px)"` guarantees the first screen belongs to the door.
That is right for `ask` / `state` / `doctrine` — you arrive somewhere. It is wrong for a surface you
arrive *into*: onboarding is the only one today, but `/make?t=accept` and any future wizard inherit the
same fault. **Proposed:** a `shape="step"` archetype — eyebrow and one line of purpose on a single band
of ≤180px, its figures **live** rather than static, no `minHeight`. Onboarding then renders 180px of
door and the question at roughly `y=300` instead of `y=1095`. Decided once, for everybody.

**S2 · `src/components/Shell.tsx` — the sticky topbar is opaque paper and has no backdrop.**
Measured: `height 60px`, `z-index 40`, `background rgb(251,249,247)`, `backdrop-filter: none`. On every
tab whose door is a tinted room, scrolling drags a hard paper edge across the colour and clips the
display headline's ascenders. It is visible on `/onboarding` at `scrollY=300` and will be visible on all
twenty-two. **Proposed:** either a backdrop blur with a translucent ground, or the topbar takes the
room's own hue while a room is under it. One decision, all tabs.

**S3 · `src/components/draw.tsx:125` — `Dial`'s empty track is `var(--color-sunk)` and cannot be placed
on a sunk ground.** It is placed on one here (`Onboard.tsx:190`) and renders invisible. **Proposed:** a
`track` prop defaulting to `var(--color-sunk)`, or the empty ring switches to `--color-ink-4`. Any tab
that puts an empty dial in a well has the same bug.

**S4 · the radius grammar has no token below 10px, and sub-10px marks exist.** `Chip` (`prim.tsx:137`),
`StateMark` (`prim.tsx:57`) and `StackBar`'s legend (`draw.tsx:190`) all hard-code `borderRadius: 2` on
3px-wide ticks, and the rendered page reports `2px`, `3px`, `4px` and `5px` radii that are not among the
five tokens. **Proposed:** add `--r-tick: 2px` — *"this is a mark, not a surface"* — so the grammar
covers what the product actually draws and `walk` can check it honestly.

**S5 · one bar evaluator, in `src/lib/` — proposed as P3's `clearsBar`.** Admission is currently
re-derived per surface; onboarding derives it wrongly (**B2**), and `/societies`, `/society/[id]` and
`/life/[handle]` each read the bar their own way. One function, returning `{ clears, failed[] }`, gives
every surface the same verdict **and** gives every refusal the missing clause SYSTEM-9 §⑤.4 requires.

**S6 · `src/lib/types.ts` already owns `CAPITAL_BAND_LABEL`; nothing should retype it.** Four surfaces
import it, onboarding retypes all six strings (**B6**). Worth a `walk` check: any literal matching
`/£\d+k? – £/` outside `types.ts` is a drift waiting to happen.

**S7 · `src/lib/progression.ts` — onboarding is in the progression but is not a place.**
`ROUTES.md` already flags that the file defines both the unlock order and the tab list. Adding to that:
onboarding is the one entry that a member should pass through **once** and never see in the rail again,
and nothing in the file expresses "consumed". When the unlock logic is re-decided in the co-ordinating
pass (BRIEF-9 §Lens 6), a `once: true` flag is the smallest thing that makes the rail honest.

**S8 · a Motion UI section this tab wants installed** (a tab agent may not run
`npx shadcn@latest add`): **`@motion/carousel-controls`**, for the non-jumpable dot navigator in P0/P4.
Restyle to Pantara's tokens on install and tell this tab where it lands.
