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
| **Money** `money` | | | | ✅ | | ✅ | | | |
| **Pantara Analyst** `analyst` | | | | ✅ | | ✅ | | | |
| **The Workshop** `make` | | | | ✅ | | ✅ | | | |
| **The Network** `network` | | | | ✅ | | ✅ | | | |
| **The Consensus** `consensus` | | | | ✅ | | ✅ | | | |
| **Premium** `premium` | | | | ✅ | | ✅ | | | |
| **The Race** `race` | | | | ✅ | | ✅ | | | |
| **The Societies** `societies` | | | | ✅ | | ✅ | | | |
| **Pantara Life** `life` | | | | ✅ | | ✅ | | | |
| **The Workroom** `workroom` | | | | ✅ | | ✅ | | | |
| **The Clerk** `clerk` | | | | ✅ | | ✅ | | | |
| **Onboarding** `onboarding` | | | | ✅ | | ✅ | | | |
| **Trust & Safety** `trust` | | | | ✅ | | ✅ | | | |
| **SEO & GEO** `seo` | | | | ✅ | | ✅ | | | |
| **Pantara Flows** `flows` | | | | ✅ | | ✅ | | | |
| **The Front Door** `welcome` | | | | ✅ | | ✅ | | | |
| **The Brick** `brick` | | | | ✅ shared | | ✅ | | | |

*F4 and F6 are pre-ticked because §⑧.3 built them once for every tab — that is
what "built once, not per tab" means, and a tick that was earned centrally is
still a tick. Everything else is earned on the tab.*

---

## ⛔ THE HARDENING — §⑥, product-wide, not per tab

- [x] **V-H1** · the legacy keyframe sweep — `780e885`, gated by `scripts/atrest.mjs`
- [ ] **V-H2** · hydration and CLS safety
- [ ] **V-H3** · interruptibility, tested by rapid tab-switching
- [ ] **V-H4** · real-data rules — stagger the first ~12 only, never re-animate on refetch
- [x] **V-H5** · the kill-switch — `minimal` in `motion.theme.ts`, `304eb4e`

## ⛔ THE POLISH LAYER — §⑥b

- [ ] **V-P1** · a depth system, elevation consistent, shadows tinted with the brand hue
- [ ] **V-P2** · texture where it fits and only there
- [ ] **V-P3** · the border-or-shadow decision made once
- [ ] **V-P4** · typographic hierarchy — ⚑ 8 to 10 sizes against a median of 3
- [ ] **V-P5** · the twelve domain hues reach charts, badges and focus states

## ⛔ DEVICE AND INPUT — §⑥c

- [x] **V-D1** · every hover-dependent effect has a touch equivalent — `90fcceb`
- [ ] **V-D2** · magnetic cursor desktop-only, if it survives §④'s decision
- [ ] **V-D3** · reduced durations on mobile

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

## ⛔ IN FLIGHT — `money`, and this is the next action

*Written mid-tab so a recovering session resumes at the line. The unit is the
grid reading 23 of 23, not a tab.*

**THE SIGNATURE IS DECIDED: THE NET, BUILT — a waterfall.**

The door reads **−£1.22m** under the headline "Where it all stands", with the
caption *"net · settled plus owed, minus owing"* — **the arithmetic spelled out
in words beside a figure that does not show it.** That is the whole opportunity:
the most striking number on the tab is a difference, and a difference is the one
kind of figure a single digit cannot explain.

A waterfall: a zero line, `settled` and `owed` building up from it, `owing`
pulling down past it, and the resting position the net. Every term is already
computed in `src/app/money/page.tsx` as `p.settled`, `p.owed`, `p.owing`,
`p.held`, `p.net`, and each already owns a state hue in the list at lines 64–71.

⚑ It is deliberately NOT a fourth horizontal strip. The Market's field bar is
one segmented band, My Work's run-out is marks on a lane, the Record's ledger is
a band of uncertainty — this is vertical bars stepping down to a line. §F is
where the family gets judged as a family.

In order:
1. `src/components/Waterfall.tsx` — bars from a zero rule, the net as the
   landing, drawn complete at rest. ⛔ `held` is NOT a term in the net and must
   not appear as one: it is money in contracts Pantara cannot reach. Draw it
   beside the waterfall as context, never inside the sum.
2. Replace the Doorway's three `state` figures with it, or sit it in the door's
   `aside` — the door already has `mfig(p.net)`, `mfig(p.owed)`, `mfig(p.held)`.
3. F1 across the tab — `Money` already springs product-wide, so check what is
   left raw. F2 needs three named mechanisms; `AnimateNumber` is one.
4. F7 row in `STILL.md`, then this row.
