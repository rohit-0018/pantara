# ROUND ELEVEN — THE CORRECTION ROUND. THE TYPE SCALE, THE SIX DEFECTS, AND THE ROOMS THINGS LIVE IN.

✅ **LIVE from 2026-09-18.** *`BRIEF-9V.md` closed: 23 of 23 signature moments, §F's coherence pass
done, `walk` clean across 63 routes at two widths.*

> # ⛔ **LENS 1 IS OPEN AGAIN, AND THIS IS THE ROUND IT IS OPEN FOR.**
> **`BRIEF-9V.md` shut it so spectacle could not lose to broken things a sixth time. It did not lose.
> Everything that was written down instead of fixed is now the work** — `FOUND-NOT-FIXED.md` is this
> brief's other half and every entry in it is named below.

> ⛔ **THE STOPPING RULE IS UNCHANGED AND IT IS THE ONE THAT WAS BROKEN FIVE TIMES.**
> **A line is not a stopping point. A section is not a stopping point. THIS FILE BEING FINISHED IS.**
> *A line's last commit and the next line's first commit are the SAME TURN. If a context boundary
> forces a turn to end, end it INSIDE a line, never between two.*

---

## ⛔ ① THE TYPE SCALE — FIRST, AND ALONE, BECAUSE EVERYTHING ELSE SITS ON IT

*You measured it and declined to sweep it, and you were right to decline: **"a partial snap moves
strings across `contrast.mjs`'s size-dependent floors in ways only a full re-measure catches."** So it
gets the pass it asked for.*

⚑ **RE-DRIVEN BY THE DESK, AND IT AGREES WITH YOU:** **29 distinct `fontSize` values across ~1,300
inline declarations.** **Twenty of them sit between 8 and 19px** — `8 · 8.5 · 9.5 · 10 · 10.5 · 11 ·
11.5 · 12 · 12.5 · 13 · 13.5 · 14 · 14.5 · 15 · 15.5 · 16 · 16.5 · 17 · 18 · 19`.

> # ⛔ **BY THIS BUILD'S OWN LAW THAT IS NOT A LADDER, IT IS A MESS — AND THE DISTINCTION IS THE WHOLE POINT.**
> **`§FOUR-S`: *the metric is not how many, it is how many are INDISTINGUISHABLE from another value.***
> *Telegram runs six radii and reads clean because one does 68% of the work. Zulip runs six and reads
> scratchy because 3, 4, 5 and 7px do the same job.* **Near is 1.0px for type. Almost every value in
> that list of twenty has a neighbour inside 1.0px.**

⚑ **AND IT IS THE PRODUCT'S MOST UNIVERSAL MEASURED FAULT, FROM AN INSTRUMENT THAT CHOSE NO BAR:**
**the oracle drove 22 places and `type rungs` lost on 22 of 22 — ours 8–10 rendered rungs against a
median of 3 across 57 captured real products.** *Two instruments, one source-side and one
render-side, reaching the same verdict independently.*

- [ ] **T1 · ⛔ DEFINE THE SCALE BEFORE TOUCHING ONE STRING.** *Rungs, their names, their exact values,
  and **what each rung is FOR** — written into `globals.css` beside the tokens that already exist.*
  **Every rung must be DISTINGUISHABLE: no two values within 1.0px.** *How many rungs is yours to
  derive; the reference median is 3 and our rendered count is 8–10, so the answer is small.*
- [ ] **T2 · ⛔ RE-MEASURE `contrast.mjs`'s FLOORS AGAINST THE NEW SCALE FIRST.** *Its floors are
  size-dependent. **A string that was legal at 12.5px may not be at the rung it snaps to** — so the
  floors are recomputed before the sweep, never after it.*
- [ ] **T3 · THE SWEEP, WHOLE, IN ONE PASS.** *~1,300 declarations onto the scale. **Partial is worse
  than none**, by your own reasoning.*
- [ ] **T4 · ⛔ A `walk` RULE THAT FAILS ANY `fontSize` OFF THE SCALE.** *Otherwise it grows back —
  `redundantSizesMax` is `0` in this build's own floor three and has never been armed here.*
- [ ] **T5 · RE-RUN THE ORACLE AND REPORT `type rungs` ACROSS 22 PLACES.** *It lost on 22 of 22. **This
  is the one line in the whole commission where we find out whether a sweep moved a bar nobody
  chose.***

> ⛔ **NOTHING ELSE IN THIS FILE STARTS UNTIL T1–T5 CLOSE.** *Every later line renders type.*

---

## ⛔ ② THE SIX DEFECTS — measured, and none of them is a recomposition

*Five found by a driven ten-agent audit of the served product, one by the desk. **`THE-ORDER.md` §③
carries the evidence for each.***

- [ ] **B1 · ⛔ THE LAG HE HAS COMPLAINED ABOUT FOR TWO SESSIONS, AND IT HAS ONE CAUSE.**
  *The Market's ticker **rewrites its entire `style` attribute 60 times a second, forever** — 600
  inline-style rewrites on one `<ul>` in 10 seconds — plus 45 never-ending CSS animations. **74 DOM
  writes per second while nobody is touching the page.***
  ⚑ **THE CONTROL IS INSIDE THE PRODUCT AND IT IS WHAT MAKES THIS CERTAIN: `/market/open` is the same
  page shell with 8,197 elements and does ZERO writes at rest.**
  **Measured cost:** a filter click blocks the main thread **786ms** and mutates for **3,463ms** at 4×
  CPU; at 6× it settles at **8,574ms** with a single **2,326ms** frozen task.
  > **Drive it to fail first: measure writes-per-second at rest BEFORE the fix, then after.** *A
  > number that does not move means the cause was something else and the ticker was a guess.*
- [ ] **B2 · THE FILTER DESTROYS THE ONLY CHART ON THE MARKET.** *`?d=PR` collapses `.fb-track` from ten
  segments to **one solid rectangle carrying zero information**; the five lens routes drop it
  entirely.* **His words were "the charts don't work after you put in a filter" and this is what he
  was looking at.**
- [ ] **B3 · "PANTARA LIFE" GOES TO TWO DIFFERENT PLACES.** *`/premium` in the ⌘K switcher, `/life` in
  the mobile menu, straight through from the profile.* **Four other rows — The Clerk, SEO & GEO,
  Flows, Unlock Operator — carry the same split.** **One destination per name.**
- [ ] **B4 · THE PAID CLERK IS FREE IF YOU FIND IT.** *`/clerk` is paywalled; the Clerk toggle in the
  Workroom has **no tier check at all** — a free account switches it on and reads the price.*
- [ ] **B5 · ⛔ THE WIRE CERTIFIES SOMETHING UNTRUE ABOUT ITSELF.** *Its footer prints "Above the fold:
  6 posts, a member speaks first." **Measured: ZERO posts are above the fold at either width.** The
  check counts position in a LIST, not position on SCREEN.*
  ⚑ **This is a FALSE GREEN and therefore worth more than its size — it is the eighth instance of the
  shape this build keeps finding.** **Fix the check, then whatever the fixed check reports.**
- [ ] **B6 · ⛔ A CONTRACT CAN BE SIGNED WHILE A BLOCKING CHECK IS FAILING.**
  `ClerkDoc.tsx:71` — `contract.checks.find(c => c.blocking)`, **singular** — and `:182` gates the
  Sign button on that one check. **`:72` computes the correct list with `.filter` and is not the one
  the gate reads.**
  **The fix is `checks.some(c => c.blocking && !c.passed)`, and the button names WHICH check blocks.**
  ⚑ *The match-the-first-case reader fault, in the act that binds a deal.*
- [ ] **B7 · THE SMALL ONES, TOGETHER.** *Every browser tab on all 18 pages reads only "Pantara" with
  one description · the home sparkline's tooltip **sticks after mouse-up on desktop** while touch
  clears correctly · the block pill **looks like a button and is inert** · the Analyst page prints one
  sentence twice.*

---

## ⛔ ③ WHAT WAS WRITTEN DOWN INSTEAD OF FIXED — `FOUND-NOT-FIXED.md` 1–5

- [ ] **N1 · The Market's one chrome, nine views inside it.** *Including your own correction: **Next
  does not pass `searchParams` to a layout**, so the constant chrome is a shared component, never
  `market/layout.tsx`.*
- [ ] **N2 · ⛔ A CALL HAS NO PAGE.** *`/call/[id]` does not exist — **a call is the only first-class
  object in Pantara with no page.*** ⚑ *It is also the missing half of the Inbox's call request, and
  `BRIEF-10`'s Swipe chain ends in a call, so this is load-bearing for two later briefs.*
- [ ] **N3 · My Record — the countersignature index and the proof page.**
- [ ] **N4 · Home — the above-the-fold recomposition.** *Read it together with `④ FB6`.*
- [ ] **N5 · THREE MONEY FORMATTERS, AND THEY DISAGREE UNDER £100,000.** *One formatter.*

---

## ⛔ ④ HIS FEEDBACK OF 18 SEPTEMBER — the items this round owns

*Verbatim in `FOUNDER-FEEDBACK-2026-09-18.md`. **Read his words there, not my summary here.***

- [ ] **FB1 · A BRICK INSIDE A BLOCK MUST BE VISIBLY DIFFERENT FROM A SOLO BRICK, AT CARD LEVEL.**
  *Driven: the marker is an **11.5px inline tag** and nothing above it. **The pill carries the BLOCK's
  identity hue — 10 distinct colour pairs across 23 pills**, so nothing repeats often enough to be
  learned, and it competes with **two other coloured objects on the same card that mean FIELD**.
  **Zero grouping: 21 block-affiliated cards across 15 blocks, not one same-block pair adjacent.**
  The word "block" appears **once** on the whole rendered page. **And the pill is not a link** — you
  cannot go brick → block from the market.*
  **What is wanted: one constant, labelled, card-level device that is not the field rail, a route from
  it to `/block/BL-xxxx`, and same-block bricks visually tethered.**
- [ ] **FB2 · THE CHARTS ARE INTERACTIVE.** *Driven: **there is no chart at all on `/market`** — all 113
  SVGs are icons. Home's 12-bar "Open work by field" has **no title, no aria-label, no href, no
  tabindex on any bar** — and **the same 12 field codes ARE links on the market**, so the index draws
  a navigable dimension as a dead picture. The home sparkline **does respond to press-and-drag and is
  `aria-hidden`, `cursor: auto`, with zero focusables** — the interaction exists and is undiscoverable.*
  **B2 is the bug; this is the design.**
- [ ] **FB3 · EVERY TAB SAYS WHAT IT IS FOR, INSTANTLY.** *Driven: **10 of 18 tabs never put a sentence
  on screen saying what the tab is for**, and the Market and the Wire do not show their own content
  until roughly two screens down.*
- [ ] **FB6 · THE HOME PAGE CARRIES A HUMAN DESCRIPTION OF EVERY TAB.**
  ⛔ **AND THE AUDIT FOUND THE COPY ALREADY EXISTS THREE TIMES AND THE THREE DISAGREE** — one set in
  code rendering nowhere, one in the ⌘K overlay *(genuinely good, in his tone, and **0 pixels tall at
  rest**)*, one on the locked pages. **SEO & GEO describes itself three different ways.**
  ⚑ **THIS IS A PLACEMENT JOB, NOT A WRITING JOB. Pick one, delete two.** *And `/make` has no human
  description anywhere reachable — the newest place and the one a stranger is least likely to guess.*
  **Also: a 24%-of-page internal build report sits where that copy should be.**

---

## ⛔ ⑤ TWO LINES THAT ARE BLOCKED ON HIM — DO NOT GUESS, DO NOT SKIP THE ROUND

> ⛔ **BUILD EVERYTHING ELSE. These two are RAISED, not refused.** *If his answer has not arrived by the
> time the rest closes, say so in the report and stop on these two only.*

- [ ] **FB5 · THE HOUSE VOICE.** ⛔ **BLOCKED ON `D1`.**
  *Driven: **164 jargon lines across 24 of 27 pages**, and it is **one voice, not stray slop** — 17
  different "members" on the Wire write in the identical cadence, and two post the **same sentence
  four days apart, next to each other**. Three pages ship a word-for-word identical sentence.*
  ⚑ **The existing rule reports a clean sheet because it checks a WORD LIST ("seamless", "leverage")
  and holds ZERO patterns for negation.** *His named tell — `x because never y` — is a CONSTRUCTION,
  and a construction is gateable.*
  ⛔ **WHAT IS MISSING IS THE SPECIMEN: he cited "the title I gave you for the premium tab" and "for
  the home page" as the model, and NEITHER IS ANYWHERE IN THIS REPO.** *Deriving the voice from a
  guess means every string in the product inherits the guess.*
  **WHEN HIS ANSWER ARRIVES: write the specimen into `VOICE.md`, gate the construction in `walk`,
  then sweep.**
- [ ] **FB9 + FB10 · THE BOARD LEAVES THE WIRE FOR THE CONSENSUS, GATED ON OPERATOR.** ⛔ **BLOCKED ON `D3`.**
  *His words: "the board… should be inside the consensus, this is the tab where we have data across
  the platform for users to access, and make insightful decisions based on it… unlocked on the
  operator tier" and "the wire should focus on the socialfi."*
  ⚑ **DRIVEN, AND IT CORRECTS HIS OWN PREMISE HARMLESSLY: the Board is on the WIRE, not the Market.
  So this is a MOVE, not a delete — and it is already fully interactive (177 links, cells drill in),
  so that behaviour travels with it.** *It is 77% of the Wire's first screen on desktop, 72% on phone,
  with no way to collapse it — **and the Wire is already 92% social BY LENGTH**, so his complaint is
  about the ENTRANCE, not the body. Any fix measured on whole-page composition passes while the fault
  stands.*
  ⛔ **WHY IT IS BLOCKED: `/premium` forbids both halves in print** — *"A tier buys capacity and
  places, never position on anybody's screen"* and *"No match, search result or board moves"* — **and
  Consensus is currently advertised FREE on a cold account.** *He is overruling himself and has been
  told so. **Do not resolve it in either direction.***

---

## ⛔ ⑥ WHAT THIS ROUND DOES NOT TOUCH

**`BRIEF-10.md` stays queued** — profiles, the company profile and tree, attachments, the market's
view-bar, Pantara Swipe. **It gains `FB4` (the profile, already its §AI), `FB7` (the Clerk in the
call, blocked on `D2`) and `FB8` (the House feed lift, blocked on `D3`).**
**`BRIEF-12.md`, the GEO module, is not written and is not yours yet.**

⚑ **AND THE ONE THING WAITING INSIDE `FOUND-NOT-FIXED` 7, so it is not discovered late:** when the GEO
module comes, **`visibility = mentions ÷ eligible observations`, and `house.ts:94` is DELETED in the
same commit that adds the observations.** *An observation table added beside a generated figure ships
the evidence walk-back and passes it on invented evidence.*

---

## ⛔ ⑦ WHAT YOU FOUND IN `BRIEF-9V` THAT THIS ROUND INHERITS

*Four mechanisms dead or lying, **none of which any gate can see** — and you found all four yourself:*
**Approve's tick kick was a 3-keyframe spring Motion refused outright, so the product's most important
act has been landing with no animation** · `.thinking` in the Analyst had three CSS rules and a
provenance note for a class nothing renders · `--motion-ui-gain` was emitted under *"every duration
multiplies by this"* and nothing did · **emitting `--motion-ui-pace: 1` silently defeated its own
media query, because inline beats stylesheet.**

- [ ] **G1 · ⛔ A `walk` RULE FOR EACH OF THOSE FOUR SHAPES, OR A WRITTEN REASON WHY ONE CANNOT BE
  WRITTEN.** *A declared mechanism that renders nothing · a CSS rule for a class nothing renders · a
  custom property nothing reads · an inline property that defeats a media query.*
  ⚑ **`§FOUR-V`: each is DRIVEN TO FAIL ONCE, deliberately, before its pass is believed.**
  > **Your own §F sentence is the argument for this line: *"that is how a product stops being one
  > product — not by anybody disagreeing, but by everybody agreeing separately."*** **A gate is how
  > agreeing separately stops being possible.**

---

**Commit every step named for the step. Read the rendered page at 1440 and 390. Keep 3300 up.**

> # ⛔ **DO NOT STOP. A LINE IS NOT A STOPPING POINT — THIS FILE FINISHING IS.**
