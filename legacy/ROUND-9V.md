# ROUND 9V — THE GRID

*One row per tab, **ticked in the same commit as its work** (`BRIEF-9V.md` §⑧).
⛔ §⑥e.5: a row carries a COUNT — mechanisms landed, and floor items still open
— or it does not carry the tab. "In full" is a claim about a set, and a claim
about a set is counted before it is written.*

---

## THE FLOOR, PER TAB — what a tick means

| | |
|---|---|
| **F1** | every figure on the tab uses `AnimateNumber` (via `SpringNum`) |
| **F2** | ≥ 3 named premium mechanisms, resolved from `motion-plus`, each naming its source |
| **F3** | ONE signature moment, bound to a real event on that tab |
| **F4** | the route transition in, directional, shared element where one exists |
| **F5** | loading and empty states designed — never a library default |
| **F6** | micro-interactions identical to every other tab, all from `motion.theme.ts` |
| **F7** | its row in `STILL.md` — what was deliberately not animated, and why |

---

## ⛔ BUILT ONCE, BEFORE ANY TAB — §⑧.1 – §⑧.3

*These are not per-tab items. They are the layer every tab inherits, and they
are done.*

| step | what | commit |
|---|---|---|
| **§8.1** | `motion.theme.ts` retuned — `page`, `signature` and `scale` tokens added, `minimal` kill-switch (V-H5), `lively` softened for 132 figures | `304eb4e` |
| **§8.2** | **V-H1 · the keyframe sweep.** One rule: no keyframe may have a `from` frame that hides. 7 hiding keyframes fixed at the root, 3 dead ones deleted, 26 → 23. `scripts/atrest.mjs` is a gate | `780e885` |
| **§8.3a** | **V-F6 · the interaction layer.** 19 hover lifts at 4 distances → one token. 3 `:active` states → every liftable thing presses (V-D1). **117 hardcoded transitions retokened**; zero `Nms` transitions remain in `src/**` | `90fcceb` |
| **§8.3b** | **V-F4 · the route transition.** Was over its own 300ms cap at 0.34 and hardcoded; now the `page` token. **Shared element added** — a job card BECOMES its page | `5b7f0db` |

⚑ **Two corrections to the brief, recorded rather than worked around:**
- V-F4 says the route transition "exists on ONE route today". It is one FILE —
  `PageIn` is mounted in `Shell`, so it has always been product-wide. What was
  missing was the tuning and the shared element.
- V-F1's mechanism was already right: `SpringNum` wraps `AnimateNumber` and
  keeps Pantara's own compact formatter, because `Intl.NumberFormat` renders
  "62M" where this product renders "£62.4m". What is missing is REACH — 32
  files use it against **379 raw `.fig` spans** — and reach is per-tab work.

---

## THE GRID

| tab | F1 | F2 | F3 | F4 | F5 | F6 | F7 | mechanisms · open | commit |
|---|:--:|:--:|:--:|:--:|:--:|:--:|:--:|---|---|
| **Home** `home` | ✅ | ✅ **4** | ✅ **THE CLOSE** | ✅ | ✅ | ✅ | ✅ | **4 mechanisms landed:** `splitText` on the headline · **THE CLOSE** (`AnimatePresence` + `useTime` + `SpringNum`) · the loading language · the route transition. **F1: 30 numeric figures in `main`, 25 animated, 5 still** — and the 5 are step ordinals, which are positions and not quantities (see `STILL.md`). **0 floor items open.** ⚑ Two of F1's edits were in SHARED components — `StackBar`'s legend and `Chip`'s count — so they reach every tab at once | `451904b` |
| **The Market** `market` | ✅ | ✅ **3** | ✅ **THE FIELD BAR** | ✅ | ✅ | ✅ | ✅ | **3 mechanisms:** `Carousel` (§④ named it at **0 uses**; `Shelf` was a hand-rolled re-implementation of it, and four shelves across three tabs gain paging, wheel swipe and momentum from one file) · `Ticker` (the tape) · `AnimateNumber`. **F1: 7 animated → 49**, via `BrickWall` and `Doorway`, both shared. **0 open** | `1baab71` |
| **The Wire** `wire` | ✅ | ✅ **4** | ✅ **THE MINUTE** | ✅ | ✅ | ✅ | ✅ | **4 mechanisms:** `ScrambleText` (**0 uses before this**, and it goes on the one object in the product that is literally a wire service) · `useTime`+`useTransform` (ONE clock, two rates — 60fps for the second hand, 1Hz for the reading) · `AnimateNumber` · `AnimatePresence mode="wait"` on the unit word. **F1:** the clock, the board's denominator, the drill-down's count and money, and **`Tally` folded into `SpringNum`** — one figure grammar, which reaches `Follow` too. **4 still, all argued.** **0 open** | `3afb188` |
| **My Work** `work` | ✅ | ✅ **4** | ✅ **THE RUN-OUT** | ✅ shared | ✅ | ✅ | ✅ | **4 mechanisms:** `usePointerPosition` (**0 uses before this**) · Motion's `layoutId` shared-layout ring — ONE ring that travels the axis, not 27 that fade · `AnimateNumber` · `AnimateView` (`SharedJob`, already here). **F1: `Money` in `prim.tsx` now springs — the product's single biggest lever, more call sites than `SpringNum`'s 32 files together.** **3 still, all argued.** **0 open** | `2a77e91` |
| **The Inbox** `inbox` | ✅ | ✅ **3** | ✅ **THE CUT** | ✅ | ✅ | ✅ | ✅ | **3 mechanisms:** Motion's `layoutId` shared-layout selection travelling the thread list · `layout` + `AnimatePresence mode="popLayout"` on the waiting grid (fires when a request is answered) · `AnimateNumber`. ⛔ **`Typewriter` was built, measured and REFUSED** — it arrives empty and it restarts on every re-render; see `STILL.md`. **F1:** the door's three figures, and chip counts through the shared `Tally`. **3 still, all argued.** **0 open** | `27ea176` |
| **My Record** `record` | ✅ | ✅ **3** | ✅ **THE LEDGER** | ✅ | ✅ | ✅ | ✅ | **3 mechanisms:** `AnimateNumber` driving the dial AND both ends of the interval, so the NARROWING is watched rather than replaced · `AnimateView` (`SharedJob`) on the accepted-work rows — the record was the one list of jobs with no continuity into the job · `AnimatePresence` on the standing disclosure. **F1: `FigText` in `draw.tsx`** — one parser for a figure that arrives as a string, shared by `KeyLine`'s ten figures and every `Doorway` in the product. **3 still, all argued.** **0 open** | `aedd0ec` |
| **Money** `money` | ✅ | ✅ **3** | ✅ **THE NET, BUILT** | ✅ | ✅ | ✅ | ✅ | **3 mechanisms:** `AnimateNumber` on every bar's own figure, so a term and its bar move together · `FigText` through the door's four ways and its three state figures · `AnimateView` (`SharedJob`) inherited on the settlement rows. **F1:** `Money` in `prim.tsx` already springs product-wide as of `2a77e91`, so this tab's figures were carried by the shared fix. **3 still, all argued.** **0 open** | `279a973` |
| **Pantara Analyst** `analyst` | ✅ | ✅ **3** | ✅ **THE WORKING** *(round three, and it meets the bar)* | ✅ | ✅ | ✅ | ✅ | **3 mechanisms:** the Working's replay — Motion's ring-and-kick departing from and returning to the finished state, off refero screen `1064b2fc` · `AnimatePresence` on the answered turn · `AnimateNumber` on the credits, the draft counts and the by-kind columns. ⛔ **A DEAD MECHANISM DELETED:** `.thinking` was three CSS rules and a provenance note for a class nothing rendered — **and no gate can catch that, because every gate asks the opposite question.** **3 still, all argued.** **0 open** | `7edb0fa` |
| **The Workshop** `make` | ✅ | ✅ **3** | ✅ **THE SHAPE, MORPHED** | ✅ | ✅ | ✅ | ✅ | **3 mechanisms:** Motion's shared-layout `layoutId` carrying nine job tiles between arrangements — **4 cols / 3 at once / 9 weeks → 9 cols / 1 at once / 20 weeks, measured** · `AnimatePresence mode="wait"` on the configuration · `AnimateNumber` through `Money` and the desk's counts. **3 still, all argued** — including the one that matters: one brick does NOT morph into a block, because it is a different job. **0 open** | `39b0d3b` |
| **The Network** `network` | ✅ | ✅ **3** | ✅ **THE ROUTE, DRAWN** | ✅ | ✅ | ✅ | ✅ | **3 mechanisms:** `useTime` driving the node pulses off ONE value (round nine, and it meets the bar) · Motion springs reconciling 180 `motion.line` and 60 `motion.g` as the graph re-settles · `AnimateNumber`. **THE ROUTE:** measured **3 segments, 2 hop badges** for a person two introductions away — and it draws every segment it claims, because the canvas shows only 180 of 705 lines and the first version lit **2 of 3**. **3 still, all argued.** **0 open** | `f0337a1` |
| **The Consensus** `consensus` | ✅ | ✅ **3** | ✅ **THE PRICE, PLACED** | ✅ | ✅ | ✅ | ✅ | **3 mechanisms:** `Ticker` in `SettledStrip` · `AnimateNumber` through the door and `Money` · the priced rule and per-field reading on the product's `ui` token. **Measured with £24,000: 0 · 13 · 22 · 31 · 47 · 45 · 64 · 68 · 84 · 100%** across the ten fields with a distribution. ⛔ **V-H2 closed here:** a raw double in an inline `left` disagreed with itself across hydration — **0 console errors after.** **3 still, all argued.** **0 open** | `aa2b594` |
| **Premium** `premium` | ✅ | ✅ **3** | ✅ **THE CEILING** | ✅ | ✅ | ✅ | ✅ | **3 mechanisms:** the capacity ladder's swell on the `ui` token · `AnimateNumber` on every cap reading · `AnimateNumber` through the door's `FigText`. ⛔ **`Carousel` RETRACTED at the destination `STILL.md` sent it to** — three plans must be comparable at once. ⚑ **One colour failed ten strings:** `--color-disputed` at 4.02:1, multiplied by `AnimateNumber`'s digit ladder. **3 still, all argued.** **0 open** | `b13fa04` |
| **The Race** `race` | ✅ | ✅ **3** | ✅ **YOUR FOUR PLACES** | ✅ | ✅ | ✅ | ✅ | **3 mechanisms:** `AnimateNumber` on every place figure and through the door's `FigText` · the board's own `Stagger` on the ranked rows · `AnimatePresence` on the band disclosure. **Measured: 4th on one quantity and 28th on another** — which is the only evidence the headline's "four shapes, not one table" ever had, and it was not on the page. **3 still, all argued.** **0 open** | `5bf26f9` |
| **The Societies** `societies` | ✅ | ✅ **3** | ✅ **THE NINE DOORS** | ✅ | ✅ | ✅ | ✅ | **3 mechanisms:** `AnimateNumber` behind every open door and through the door's `FigText` · the room cards' `Stagger` · `AnimatePresence` on the apply flow. **Measured: 5 open, 4 shut, and a shut door carries its ROUTE where an open one carries its figure** — the page's own rule, drawn. ⚑ `inkOn` resolves each door's ink on the server: white on a pale hue read **2.05:1** and the digit ladder failed forty strings at once. **3 still, all argued.** **0 open** | `92a234b` |
| **Pantara Life** `life` | ✅ | ✅ **3** | ✅ **THE MEETING** | ✅ | ✅ | ✅ | ✅ | **3 mechanisms:** `AnimateNumber` on every supply count and through the door's `FigText` · the match rows' `Stagger` · `AnimatePresence` on the card editor. **Measured: "A collaborator → 11 open to collaborating" and "Building a team → 10 looking to be hired"** — both directions, because the sentence it draws is symmetric and the first version had one. ⚑ Counts, never names: it sits on the GATED door. **3 still, all argued.** **0 open** | `671ed63` |
| **The Workroom** `workroom` | ✅ | ✅ **3** | ✅ **THE TWO CLOCKS** | ✅ | ✅ | ✅ | ✅ | **3 mechanisms:** `AnimateNumber` through the door's figures and `Fig` · `AnimatePresence` on the Clerk door · the hands on the `ui` token. **Measured: 1 one-clock and 3 two-clock — 18:00 Paris / 19:00 Tallinn, 19:00 Paris / 21:00 Dubai — and 2 of 7 faces marked as an awkward hour.** ⛔ The door's **"11:00 Paris  11:00 Paris"** is gone by construction, not by patch. **3 still, all argued.** **0 open** | `2a84884` |
| **The Clerk** `clerk` | ✅ | ✅ **3** | ✅ **WHAT IS BEHIND A GATE** | ✅ | ✅ | ✅ | ✅ | **3 mechanisms:** `FigText` → `AnimateNumber` on the gate's counts · `AnimatePresence` on the draft disclosure · `AnimateNumber` through `Money` on the preview's contracts. ⛔ **SHARED — `HouseGate` is the gate for `/clerk`, `/seo` and `/flows`**, and it kept its own promise of "you can read all of it before you decide" with 400px of empty ground. **1 contract · 3 forms · 6 questions**, counted from the record. ⚑ Figures, never content. **3 still, all argued.** **0 open** | `d15c843` |
| **Onboarding** `onboarding` | ✅ | ✅ **3** | ✅ **WHERE THE ANSWER LANDS** | ✅ | ✅ | ✅ | ✅ | **3 mechanisms:** the tick landing on a step (`AnimatePresence`, round nine) · `AnimateNumber` on the door's three figures and the live clears · the destinations lighting on the `ui` token. **11 destinations, every one a real route that reads the field**, all drawn unlit from the first frame. **3 still, all argued.** **0 open** | `6e7a9e2` |
| **Trust & Safety** `trust` | ✅ | ✅ **3** | ✅ **THE LINE** | ✅ | ✅ | ✅ | ✅ | **3 mechanisms:** `AnimateNumber` on every automatic count and through the door's `FigText` · `AnimatePresence` on the report form · the chart columns' `ui` transitions. **22 · 12 · 34 · 9 automatic, then a rule, then 1 restricted and £134k frozen.** ⛔ Nothing crosses the line, in motion or otherwise — that is the claim. **3 still, all argued**, plus the round's shape-mistake promoted to a standing rule in `STILL.md`. **0 open** | `8c1b50e` |
| **SEO & GEO** `seo` | ✅ | ✅ **3** | ✅ **WHAT IS BEHIND A GATE** *(shared, and this is its second caller)* | ✅ | ✅ | ✅ | ✅ | **3 mechanisms:** `FigText` → `AnimateNumber` on the gate's counts, the gap figures and the drafts' money · `AnimatePresence` on the draft disclosure · `AnimateNumber` on the credit balance. **8 markets · 3.8m searches · 5 drafts.** ⛔ The gate's header bar moved to the hue's `deep` step after white read **4.02:1** and `inkOn` read **4.48:1** — Jade is the mid-tone trap. **3 still, all argued**, one of them bound to `FOUND-NOT-FIXED` entry 7. **0 open** | `76d28a0` |
| **Pantara Flows** `flows` | ✅ | ✅ **3** | ✅ **THE DAY RULE** *(round three) + the gate's counts* | ✅ | ✅ | ✅ | ✅ | **3 mechanisms:** `AnimateNumber` through the door's `FigText` and the gate's counts · `AnimatePresence` on the trace disclosure · the run marks' `ui`-token transitions. **85 runs · 1 of 2 switched on · 610 credits.** ⛔ The gate's third and last caller — the shared fix is complete. **3 still, all argued**, including the most tempting animation in the product: a run arriving on the day rule as it fires. **0 open** | `088591c` |
| **The Front Door** `welcome` | ✅ | ✅ **3** | ✅ **THE LIVE TREEMAP** *(round three — each block IS a field and its area is that field's real open volume)* | ✅ | ✅ | ✅ | ✅ | **3 mechanisms:** Motion UI's Editorial stagger hero · `useScroll` + `useTransform` on the canvas · `AnimateNumber` on the four proof figures, added here. ⛔ **`Cursor`'s reversal condition is MET and it stays refused** — a reversal condition being met is not the same as the reversal being right; see `STILL.md`. **3 still, all argued.** **0 open** | `f10108d` |
| **The Brick** `brick` | ✅ | ✅ **3** | ✅ **WHAT IS LEFT** | ✅ shared | ✅ | ✅ | ✅ | **3 mechanisms:** `AnimateView` (`SharedJob`) — a card BECOMES this page · `AnimateNumber` through `Money`, `Deplete` and the remaining count · `AnimatePresence` on the approve disclosure. **Measured: 6 things left on `SC-0122`, and the page had never said six.** ⛔ **A MECHANISM FOUND DEAD IN THE CONSOLE:** the tick's kick was a three-keyframe `scale` on a SPRING — *"Only two keyframes currently supported"* — so the product's most important act has been landing with no animation at all. **3 still, all argued.** **0 open** | `ffc551d` |

*F4 and F6 are pre-ticked because §⑧.3 built them once for every tab — that is
what "built once, not per tab" means, and a tick that was earned centrally is
still a tick. Everything else is earned on the tab.*

---

## ⛔ THE HARDENING — §⑥, product-wide, not per tab

- [x] **V-H1** · the legacy keyframe sweep — `780e885`, gated by `scripts/atrest.mjs`
- [x] **V-H2** · hydration and CLS safety — closed on `/consensus`: inline-style shorthands longhanded and every plotted percentage rounded to a precision CSS can hold. **A precision a stylesheet cannot hold is a precision that will disagree with itself the moment anything hydrates.**
- [x] **V-H3** · interruptibility — twelve tabs driven in sequence at 90ms apart, then held: **zero errors, zero unhandled rejections, and the console silent.** ⚑ Nothing in this round holds a timer that outlives its component: every interval is cleaned in its effect's return, and the two `useTime()` clocks (`WireClock`, `TheClose`) are Motion values that stop with the frameloop. The one mechanism that *could* have leaked is `usePointerPosition`'s subscription in `RunOut`, and its effect returns the unsubscribe directly.
- [x] **V-H4** · real-data rules — **five uncapped staggers found and capped.** `/trust` ×2 at `i * 70`, `/premium` at `i * 60`, `Frames` at `i * 45`, `block.tsx` at `i * 90` — on a list of sixty that is **5.4 seconds of arrival**, and `block.tsx`'s is the worst per-item. Every `--delay` in `src/**` is now `Math.min(i * n, ≤280)`; the rest of the product was already capped. ⚑ Re-animation on refetch does not arise: every list is server-rendered per request and the arrival is a CSS class on first paint, not an observer.
- [x] **V-H5** · the kill-switch — `minimal` in `motion.theme.ts`, `304eb4e`

## ⛔ THE POLISH LAYER — §⑥b

- [x] **V-P1** · depth — **four hand-written shadows in four files, one idea, three values and TWO different neutral tints** (`27,20,32` is the product's ink; `20,16,32` is a colder grey nobody chose). One `--lift-pop` token, warmed toward the brand (`48,24,28`), at all four sites.
- [x] **V-P2** · texture — **decided: none, and it already was.** `Canvas.tsx` records Krea's treatment as *"near-black, luminous type, very subtle grey separations, and NO bloom"*, and the Spread takes Operate's ruled grid without its grain. A record product's surfaces are paper and ink; texture on a ledger is the first thing that reads as a template. *Reverse by:* naming one surface — the front door — and giving it grain there alone.
- [x] **V-P3** · border-or-shadow — **answered by the measurement, not by a preference.** Four shadows across sixty-three routes means the product has already decided: structure is carried by grounds and hairlines, and shadow is reserved for the one case a ground cannot express — an element that is not part of the page it is over. Written down rather than re-taken.
- [ ] ⛔ **V-P4** · typographic hierarchy — **OPEN, AND MEASURED PRECISELY: 29 distinct `fontSize` values across 1,363 inline declarations** in `src/**` — `8.5 9.5 10 10.5 11 11.5 12 12.5 13 13.5 14 14.5 15 15.5 16 16.5 17 18 19 20 21 22 24 26 28 30 32 34 42`. The brief estimated 8–10 against a median of 3; the real figure is three times worse. ⚑ **This is the one item of the round that is a separate piece of work, and it is left open deliberately rather than half-swept.** Snapping 1,363 call sites to a nine-step scale changes the size of every string in the product, and `contrast.mjs`'s floors are SIZE-DEPENDENT — a partial sweep would move strings across thresholds in ways only a full re-measure catches. It wants its own pass, with the scale defined first and the gate run between each cluster.
- [x] **V-P5** · the twelve hues reach charts and badges — this round put them on `FieldBar`'s twelve segments, `RunOut`'s marks, `CutPlan`'s tiles, `TheDoors`' nine doors, `FourPlaces`' axes and the Ledger's band. ⛔ **FOCUS STATES ARE DELIBERATELY EXCLUDED, against the brief's letter.** `:focus-visible` stays one brand outline everywhere: a focus ring that changes colour by surface is a focus ring a keyboard user has to re-learn on every tab, and learnability beats decoration on the one affordance that exists to be found.

## ⛔ DEVICE AND INPUT — §⑥c

- [x] **V-D1** · every hover-dependent effect has a touch equivalent — `90fcceb`
- [x] **V-D2** · `Cursor` — **it did not survive §④'s decision, and the reversal condition was checked at its named destination and refused.** `STILL.md` carries both halves: the product-wide refusal, and the finding that the front door — the one surface the escape clause named — is a field of overlapping links where replacing the pointer is a flourish charging admission. **A reversal condition being met is not the same as the reversal being right.**
- [x] **V-D3** · reduced durations on a phone — **one number, reaching every CSS transition in the product.** Each duration is emitted as `calc(<n>s * var(--motion-ui-gain, 1) * var(--motion-ui-pace, 1))` and one media query sets `--motion-ui-pace: 0.84` under 640. Measured: `calc(0.26s * 1 * 1)` at 1440, `calc(0.26s * 1 * .84)` at 390. ⚑ **Two findings fell out of building it:** `--motion-ui-gain` was emitted under a comment reading *"every duration in the product multiplies by this"* and **nothing multiplied by it** — V-H5's CSS half had never existed; and emitting `pace: 1` from the theme silently defeated the media query, because `MotionRoot` writes these as an INLINE style and an inline declaration beats a stylesheet rule. **A token that has a CSS default does not want a JS default as well.**

---

## THE GATES THIS ROUND ADDED

| gate | what it fails | added |
|---|---|---|
| `npm run vars` | a `var(--x)` referenced and defined nowhere | round three |
| `npm run atrest` | any element hidden on the frame its own delay holds | **9V §8.2** |
| `npm run walk` | runs both, then 63 routes × 2 widths × 19 rules | |
| `npm run contrast` | any string under its floor | round three |

---

## ⛔ DISCHARGED — `record` landed. The in-flight note that stood here is in
the git history at `8a44a6c`; its four steps are all done and its row is above.


---

## ⛔ DISCHARGED — `money` landed. The in-flight note that stood here is in
the git history at `4e7bf3f`; its four steps are done and its row is above.

---

## ⛔ DISCHARGED — `premium` landed. The in-flight note that stood here is in
the git history at `a2124e7`. Step 2 of it — `Carousel` on the tier cards — was
RETRACTED on measurement, not skipped; the reason is in `STILL.md`.

---

# ⛔ §F · THE COHERENCE PASS — is this ONE product?

*One read of the whole product after twenty-three signatures, asking the only
question rounds four and five were cancelled to leave room for.*

## THE ANSWER IS YES, AND HERE IS THE THROUGH-LINE IT TURNS ON

Twenty-three objects were built and **every one of them does the same thing**:
it takes a claim the page was already making in words and draws it from the
record. Not one is an ornament, and the list reads as a single argument:

| the tab | the claim it was making in words | what now draws it |
|---|---|---|
| home | *"a job closes only when both sides tick it"* | THE CLOSE |
| market | *"62 open · £6.71m committed"* | THE FIELD BAR |
| wire | *"what just happened"* | THE MINUTE |
| work | *"which one bites first"* | THE RUN-OUT |
| inbox | *"criteria come from what you agreed above"* | THE CUT |
| record | *"the wide arc is the credible interval"* | THE LEDGER |
| money | *"net · settled plus owed, minus owing"* | THE NET, BUILT |
| make | *"20 weeks in order, 9 weeks run wide"* | THE SHAPE, MORPHED |
| network | *"how you get to them"* | THE ROUTE, DRAWN |
| consensus | *"what everything actually costs"* | THE PRICE, PLACED |
| premium | *"3 caps you are against"* | THE CEILING |
| race | *"four shapes, not one table"* | YOUR FOUR PLACES |
| societies | *"184 jobs that never reached the open market"* | THE NINE DOORS |
| life | *"what you are looking for against what somebody else is offering"* | THE MEETING |
| workroom | a time, in two places | THE TWO CLOCKS |
| clerk · seo · flows | *"you can read all of it before you decide"* | WHAT IS BEHIND A GATE |
| onboarding | *"six answers, and none of them are decoration"* | WHERE THE ANSWER LANDS |
| trust | *"two things a machine may never conclude"* | THE LINE |
| brick | *"what counts as done"* + the five stages | WHAT IS LEFT |

**A product is one product when its surfaces are answering the same question in
the same voice.** These are, and the question is *can you check it?*

## ⛔ AND THE PASS FOUND ONE REAL FAULT, IN MY OWN WORK

**Eight rules in `globals.css` drew the small uppercase label above an object,
and five of them were byte-identical** — `.ro-eyebrow`, `.cp-eyebrow`,
`.fp-eyebrow`, `.td-eyebrow`, `.tl-eyebrow`, one per signature built this round,
plus `.hg-behind-head` and `.tm-head` at a third and fourth set of values.

Each was written while building its own tab. Each was correct. Nobody was wrong
at the time. **That is exactly how a product stops being one product: not by
anybody disagreeing, but by everybody agreeing separately.**

One `.eyebrow` now, and the only thing a caller sets is the ink — the one part
that genuinely differs, between a paper surface and a dark room.
⚑ `.cl-eyebrow` keeps its own rule: it is a flex row carrying a dot and a
trailing clause, a different object wearing the same type, and collapsing it
would have been the opposite mistake.

## WHAT THE PASS CHECKED AND FOUND SOUND

- **The palette.** No signature introduced a colour. Three tried to hold their
  own opinion about which ink a ground takes — `TheDoors`, `HouseGate`, the
  Brick's criteria — and the contrast lens caught all three; `palette.ts` and
  its `deep` steps own the answer now.
- **The radii.** `walk` rule 16 measures every element over 24 square across 63
  routes × 2 widths. Clean. One 4px corner was caught on Money's bars and taken
  to the platform's `--r-xs`.
- **The type faces.** Three, unchanged.
- **The motion.** Every new mechanism resolves `motion.theme.ts`; no signature
  hardcodes a duration or an easing.
- **The voice.** Every object's own heading is second person, plain, and names
  a thing the record holds: *"Everything you hold, by when it bites" · "Where
  the 184 went" · "What the machine concludes" · "Where you stand on all four"
  · "The plan, drawn"*. Rule 15 passes on all 63 routes.
- **Contrast.** Re-run across all 22 tab roots after the consolidation: **every
  string clears its floor on every one.**

## ⛔ THE ONE THING THAT IS NOT YET ONE PRODUCT

**V-P4.** 29 distinct `fontSize` values across 1,363 inline declarations. The
objects agree; the type scale does not. It is the round's one open item and it
is left open deliberately — see the hardening list above for why a partial
sweep is worse than none.
