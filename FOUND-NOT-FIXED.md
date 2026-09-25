# FOUND, NOT FIXED

*Real faults and real proposals, measured, with the evidence attached — and
**deliberately not worked**, because the round that is live has shut the lens
they belong to.*

⛔ **Opened 2026-09-18, at the close of round three.** Each entry names what it
is, where the evidence is, what it would cost, and **the one condition under
which it may be picked up.** Nothing here is a backlog item somebody might get
to; each is a thing that was found, sized, and then put down on purpose.

> **Why this file exists.** `BRIEF-9V.md` §2 shuts lens 1 — *what is broken*. The
> four entries below are all lens 1 on tabs that are already built, and three of
> them are structural recompositions of surfaces that now pass every machine
> check the product has. Working them during a visual round would be the fourth
> helping of correctness work in a commission that has had three, which is the
> exact reason rounds four and five were cancelled.
>
> ⛔ **The condition on every entry here is the same: `BRIEF-9V.md` closes.**

---

## 1 · The Market's one chrome, nine views inside it

**Where:** `notes/market.md` §1 (PROPOSED) · ledger line in `ROUND-9.md` under
`market`.
**Status of the tab:** round three's second pass closed §5, §6, §7, §11, §12,
§16, §17, §18, §19 and §20. `/market` and every lens clear their contrast floor,
`walk` is clean, and §5 took the repetition out of the nine heads — 258–328px of
identical azure room became a 128–148px ruled band with the lens's own accent.

**What is still true.** The filters, the sort, the price axis and the tape are
thrown away at the door: they live on `/market` and do not survive a move to any
of the nine lenses. A member who sets a field and a state and then opens *Closing
soon* loses both. The nine views share a rail and a head and nothing else.

⛔ **A CORRECTION TO THE RESEARCH, AND IT CHANGES THE SHAPE OF THE FIX.** The
note proposes `src/app/market/layout.tsx` holding everything constant, with the
lens as the child:

```tsx
/* src/app/market/layout.tsx — NEW. Everything constant lives here. */
<Shell …><Tape …/><MarketDoor …/><StickyBar><FilterBar …/></StickyBar>…{children}</Shell>
```

**Next's App Router does not pass `searchParams` to a layout** — only to a page.
The filter bar's entire state is in the query string (`?d=`, `?s=`, `?a=`,
`?room=`, `?k=`, `?sort=`), and `hrefFor` is built on the server from it, so a
layout cannot render the bar at all without either moving the whole thing to the
client or reading the URL through `usePathname`/`useSearchParams` and losing the
server-built hrefs that keep every filter a real link.

**So the constant chrome must be a shared COMPONENT that both `market/page.tsx`
and `market/[lens]/page.tsx` render**, taking the resolved state as props —
`<MarketChrome tape={…} filters={…} sort={…} lens={…} />`. Same outcome, one
definition, no fight with the framework. *This correction is the reason the entry
is worth keeping rather than re-deriving: the next session would spend its first
hour finding out why the layout will not work.*

**Size:** one new component, two call sites, and the lens page gains a filter
bar it has never had. Half a day.
**Condition:** `BRIEF-9V.md` closes.

---

## 2 · The Workroom — a call has no page

**Where:** `notes/workroom.md` N5, P1–P4 · ledger line in `ROUND-9.md`.
**Status of the tab:** two commits. Twelve diary rows that were unreachable by
keyboard AND mouse are now ten tab stops and real doors; an overdue deadline no
longer reads "now".

**What is still true, and it is most of the tab.**

- **N5 · a call is the only first-class object in Pantara with no page.** There is
  no `/call/[id]`. A call cannot be linked to, returned to, or be the destination
  of the Inbox's own call-request row — which means the Inbox has a card whose
  natural target does not exist, and `Book a call` writes a row nobody can open.
- **N6 · the Workroom is 92% not about calls**, and that is a decision rather
  than a rendering fault, so it wants an argument and not a patch.
- **N4 · the tab has no input at all**, on a surface whose entire subject is
  arranging something with another person.
- N2 · 78% of the text is ≤13.5px with no middle. N3 · twenty-two white
  rectangles and a hero 73.4% empty. Plus twenty-five round-two faults.

⚑ **N5 is the one with reach beyond its own tab** — it is the missing half of the
Inbox's call request, and of `WorkActs`' "Book a call". If any single entry in
this file is promoted early, it is this one, and the reason would be the Inbox
rather than the Workroom.

**Size:** `/call/[id]` is a route, a `CALLS` read and a page; P1–P4 together are
a tab rebuild.
**Condition:** `BRIEF-9V.md` closes — **unless** a visual-round tab lands a
control whose destination is a call, in which case N5 alone is promoted, because
this product does not ship a control that leads nowhere (walk rule 13).

---

## 3 · My Record — the countersignature index and the proof page

**Where:** `notes/record.md` R1, R3, R4 · ledger line in `ROUND-9.md`.
**Status of the tab:** three commits. 58 people's 143 sentences render; the
credential no longer contradicts its own disclosure clause four lines apart;
`sha256:` is a real length; the dialog traps focus and Escape works.

**What is still true.**

- **R1 · the countersignature index** — the record shows what was accepted but
  not the shape of who accepted it: one client twenty times reads identically to
  twenty clients once, and the second is the thing this market is for. The
  denominator exists in the data (`Approval.counterparty`) and is not drawn.
- **R3 · the proof page** — a public, linkable artefact for one delivery, which
  is what somebody outside Pantara would actually be sent.
- R4 · the inversion. R9 · thirty-two 28px hit targets taking 33% of the keyboard
  path. R10 · at 390 the wall drops its date column and clips 81 strings.

⚑ **R9 and R10 are lens-1 faults that a visual round will touch anyway**, since
both are about what the page looks like at 390. They are listed here so nobody
re-finds them; if the visual round rebuilds the wall, they close as a
side-effect and this entry shrinks to R1 and R3.

**Size:** R1 is a component and a reduction over data that already exists. R3 is
a route.
**Condition:** `BRIEF-9V.md` closes.

---

## 4 · Home — THE FLOOR, the above-the-fold recomposition

**Where:** `notes/home.md` ① THE FLOOR · ledger line in `ROUND-9.md`.
**Status of the tab:** five commits. Every figure on the index is read from the
record, `SURFACE_HUE.home` exists so the rail's active tile is no longer white on
Persimmon at 3.31:1, and ⑩ is closed.

**What is still true.** ⑥ · 140px of dead space in the market room. And the
note's ① — **the hero IS the data, plotted, edge to edge**, taken from Operate
(refero style `a0f473eb-0310-4df5-b5f6-5bc124ad5954`, preview image opened and
read in full, not judged from the description) — is not started. It is a full
recomposition of the first screen a member sees.

⛔ **THIS IS THE ONE ENTRY THAT MAY NOT SURVIVE CONTACT WITH `BRIEF-9V.md`.** A
visual round with a per-tab floor and one signature moment per tab is going to
have an opinion about the index's above-the-fold, and that opinion will be made
against the product as it stands in September rather than against a note written
before twelve tabs were rebuilt. **Read the note's ① as evidence, not as a
specification.** The measurement in it — 140px of dead room, the hero carrying no
data — is what should be inherited; the composition is a proposal that the
visual round is entitled to overrule.

**Size:** the index's whole first screen.
**Condition:** `BRIEF-9V.md` closes, **or** the visual round reaches `home` and
supersedes it — in which case this entry is struck rather than done.

---

## HOW AN ENTRY LEAVES THIS FILE

1. **Done** — struck through, with the commit.
2. **Superseded** — struck through, naming the file or the round that overruled
   it, as entry 4 anticipates.
3. **Refuted** — if the evidence turns out not to hold, the refutation is written
   here in one line and the entry stays visible, because a thing that was found
   and then found to be wrong is worth exactly as much as a thing that was fixed.

⛔ **Nothing leaves this file by being forgotten.**

---

## 5 · THREE MONEY FORMATTERS, AND THEY DISAGREE UNDER £100 000

**Found:** 9V, building the Wire's F1 pass.

**The evidence.** Three functions format the same quantity in this product:

| where | £5 900 000 | £6 300 | £558 000 |
|---|---|---|---|
| `gbpShort` in `Board.tsx` | `£5.9m` | `£6k` | `£558k` |
| `fmt` in `draw.tsx` (`SpringNum compact`) | `£5.9m` | `£6.3k` | `£558k` |
| `money` in `fmt.ts` | figure + unit, split | | |

They agree at millions and at six figures and **disagree between £1 000 and
£100 000**, which is where most of this market's jobs sit: `gbpShort` rounds to
the nearest thousand and `fmt` keeps a decimal. So the Board's row totals and a
`SpringNum` beside them can print two different numbers for the same money.

⚑ **Nothing on screen is wrong today** — the one figure this round converted, the
Board's grand total, is £5.9m, where all three agree. This is recorded because
the next conversion under £100k will silently disagree with the column beside
it, and because a record product with three opinions about what a number looks
like has a §F problem, not a formatting problem.

**Size:** one afternoon. One formatter, three call sites, and a walk rule that
fails a second one appearing.

**The one condition under which it may be picked up:** `BRIEF-9V.md` closes. It
is lens 1 — correctness — and lens 1 is shut.

---

## 6 · ⛔ THE SIGN BUTTON IS GATED ON ONE BLOCKING CHECK, AND THERE ARE FOUR

*Found by the desk on 2026-09-18 while designing the GEO module. **Not a design gap — a live defect in
the central act of the product.***

**`src/components/ClerkDoc.tsx:71`**

```js
const blocking = contract.checks.find((c) => c.blocking);   // ⛔ find — SINGULAR
const failed   = contract.checks.filter((c) => !c.passed);  // ✅ filter, on the very next line
```

**`ClerkDoc.tsx:182` gates the signature on exactly that one:**

```js
disabled={!!blocking && !blocking.passed}
```

> ⛔ **A CONTRACT WHOSE FIRST BLOCKING CHECK PASSES CAN BE SIGNED WHILE A LATER BLOCKING CHECK IS
> FAILING.** *The button reads "Sign version N" and the refusal never fires.*

⚑ **The correct list is computed on the next line and is not the one the gate reads.** *This is the
match-the-first-case reader fault this build has found repeatedly, arriving in the component that
decides whether a deal binds.* **`:272` already renders a `blocking` chip per check, so the UI knows
there are several.**

**THE FIX IS ONE LINE:** `checks.some(c => c.blocking && !c.passed)`, and the button names *which*
check is blocking instead of a generic sentence.

**WHY IT IS NOT DONE:** `BRIEF-9V.md` §② shuts lens 1. ⛔ **But it is the only entry in this file that
is a correctness defect in a money-bearing flow rather than a recomposition — if one thing is pulled
forward out of here, it is this.**

**CONDITION:** `BRIEF-9V.md` closes — **or the founder says so, and then it is one line and a walk.**

---

## 7 · ⛔ `/seo`'s VISIBILITY IS GENERATED — AND THE GEO MODULE MUST REPLACE IT, NEVER SIT BESIDE IT

*Found 2026-09-18 while assessing the GEO specification. **Not a defect today — a trap for the work
that comes next.***

**`src/lib/house.ts:94`**

```js
const r = mulberry(hash("mkt" + m.id));
const vis = m.id === "in" ? 0.04 : m.id === "br" ? 0.11 : 0.22 + r() * 0.5;
```

**India and Brazil are hand-set; every other market's visibility is `0.22 + seeded-random × 0.5`.**
⚑ **Legitimate TODAY — the whole product runs on a seeded record and the tab says so.**

> ⛔ **THE TRAP: the GEO module's headline promise is that every figure walks back to the observations
> that produced it. A builder who adds an observation table BESIDE this line instead of computing
> visibility FROM it ships the walk-back AND PASSES IT ON INVENTED EVIDENCE.** **That is worse than
> not building it, because it looks honest.**

**THE RULE FOR WHOEVER BUILDS IT:** `visibility = mentions ÷ eligible observations`, computed, with
numerator and denominator on screen. **`house.ts:94` is deleted in the same commit that adds the
observations.** *Draft prices come from the registry's settled medians, never from the literals
`/seo` prints today.*

**CONDITION:** the GEO brief opens. **This entry exists so it is the FIRST line of that brief rather
than something discovered afterwards.**

---

# ⑤ · THE NESTED `motion-dom`, AND THE THREE PLACES IT ALREADY BITES

**Opened 2026-09-19, at the close of round thirteen. MEASURED, not suspected.**

    node -p "require('./node_modules/motion-dom/package.json').version"                    → 13.2.0
    node -p "require('./node_modules/motion-plus/node_modules/motion-dom/package.json').version" → 12.43.0

**`motion-plus` pins motion 12.43 and this app runs 13.2, so npm nests a second copy of the whole
motion runtime.** *The two `MotionValue` classes are structurally identical and NOMINALLY different —
TypeScript refuses one for the other on a private `current` field declared twice — and at runtime one
component refuses to subscribe across the boundary.*

## WHAT IT HAS ALREADY COST, WITH THE EVIDENCE

| where | what happened |
|---|---|
| `components/LifeMatches.tsx` | `useTickerItem`'s `offset` and `props.style` need a cast at the boundary. **Type-level only** |
| `components/ClerkDraft.tsx` | `useMagneticPull`'s `x` and `y` need the same cast. **Type-level only** |
| `components/VentureTape.tsx` | ⛔ **RUNTIME.** `Ticker` DETECTS an `offset` prop built by the app's copy — it stops its own animation — and then never subscribes to it. Driven on `/venture/ostium`: a constant `translateX(-792px)` through a 4,540px wall. **The tape was rebuilt without `Ticker` because of it** |

## WHAT WAS TRIED AND REFUSED

- **A deep import** — `import { useMotionValue } from "motion-plus/node_modules/motion/react"` — is
  blocked by the package's own `exports` map, and a relative path into another package's
  `node_modules` breaks on the next `npm install`. *Refused.*
- **Three casts at three boundaries** — done, each with a comment naming this entry's cause. *They are
  correct and they are not the fix.*

## THE FIX, AND WHY IT IS NOT THIS ROUND'S

**An npm `overrides` entry forcing one `motion-dom`** — across a MAJOR version boundary, 12 to 13,
for a package whose entire value is premium components this product now has twenty-five of. **If it
is wrong, it is wrong everywhere at once, and the failure mode is silent: a component that stops
subscribing rather than one that throws.** *That needs a pass with the whole of `MECHANISMS.md`
driven afterwards, which is a day, not a line.*

⛔ **AND SINCE ROUND FOURTEEN IT IS LOUD: `npm run walk` runs `scripts/runtimes.mjs`, which PINS the
exact eight-copy nest and fails on any difference** — a third runtime appearing, the nested versions
moving, or the app's own moving. *A gate that failed while the nest merely EXISTS would be
permanently red, and a permanently red gate is one everybody learns to skip. This one is silent until
the picture changes, which is the only moment a person is needed.* **Driven to fail before it was
believed.**

**CONDITION:** ⛔ **the next time `motion-plus` publishes against motion 13, OR the first time a
Motion+ component is needed that CANNOT be worked around.** *`Ticker`'s scroll-driven offset is
already that component — `scripts/mechanisms.mjs` keeps its registry row deliberately unsatisfied so
the gap stays visible rather than being quietly forgotten.*

## ROUND 14 · /race · THE BOARD'S REORDER CANNOT BE ANIMATED WHERE THE SORT LIVES

**Found:** the weighting chip's title reads *"Turning it on visibly reorders the board"*. Driven:
pressing it moves **30 of 60 rows** — so the claim is true. What it is not is *animated*: nobody
sees a member travel from 14th to 5th, they see two different lists.

**Built and reverted in the same pass.** `components/BoardRow.tsx` wrapped each row in a
`motion.div layout layoutId={handle}` inside a `LayoutGroup`
(`motion://docs/react/react-layout-animations`) on the theory that React would reconcile the client
instances by key across the soft navigation. Driven: **30 rows changed place and 0 carried a
projection transform mid-flight.** The sort is a query param, the list is server-rendered, and the
whole RSC subtree is replaced — there is no previous box for projection to measure from.

**What it would take:** the ordering has to become client state. Not just the order — the weighting
changes each row's VALUE and re-cuts the bands, so `bands()` and `val()` would both have to run in
the browser. That is a restructure of the board, not a sweep, and it is written here rather than
half-done.

**Reversal:** the file is deleted; nothing on `/race` references it.

## ✅ ROUND 10 · §AN · `Shell` IS RENDERED BY EVERY PAGE AND BY NO LAYOUT — FIXED IN ROUND 15 §M1

**The rail is in `app/layout.tsx` now and never remounts.** Driven with
`scripts/flicker.mjs`: the same rail DOM node survives a click into a dynamic
segment, and zero of 151 sampled frames had no rail in the document.

⛔ **The breadcrumb deliberately stayed in the page**, for the reason this entry
priced: nine titles and twelve subs are computed from the page's own data and a
layout renders before the page. **All 62 routes' crumbs are unchanged** —
`notes/crumbs-after-M1.json`.

⚑ **What is still true and is not worth fixing yet:** the topbar re-renders per
navigation. Nothing visibly changes, because the loading boundary renders it
too — but if `MobileNav` ever holds open state it will have to follow the rail
up.

*The original entry, kept because the pricing in it is the method:*

### (priced 2026-09-19, before the fix)

**Found while building the loading language, and it is worse than the animation
it was found under.** `src/app/layout.tsx` holds `<body><MotionRoot>{children}`
and nothing else. The rail, the breadcrumb, the credits meter and the Analyst
bar all live in `components/Shell.tsx`, which **every `page.tsx` renders for
itself**.

**A route-level `loading.tsx` replaces the page — so the entire application
chrome vanished on every single navigation** and came back 360ms later. One
mark on a blank white sheet, forty times a day. Nobody would have reported that
as "the loading animation is wrong"; they would have said the app flickers.

**Half-fixed here, on purpose.** The loader takes a `slug` and renders the
Shell itself, so the chrome survives a navigation. It is a *repaint* of the
chrome, not a persistence of it: the rail is torn down and rebuilt, and any
state inside it — a scroll position in a long rail, an open menu — is lost.

### ⛔ WHAT THE REAL FIX COSTS, COUNTED RATHER THAN ESTIMATED

**Driven with `grep` across `src/app`, 2026-09-19:**

| | |
|---|---|
| `page.tsx` files rendering `<Shell>` | **32** |
| components rendering it too | **2** — `HouseGate.tsx`, `Loading.tsx` |
| calls passing `title` | 35 |
| calls passing `hue` | 34 |
| calls passing `sub` | 20 |
| titles that are a plain literal | 26 |
| **titles computed from the page's own data** | **9 — and all nine are dynamic segments** |
| **`sub` values computed from the page's own data** | **12** |

**So it is not one move, it is three, and the third is the expensive one.**

1. **The 26 literal titles are free.** `SURFACES` already holds every one of
   them by slug — `Loading.tsx` proves it, because that is exactly how the
   loader resolves the chrome it renders today. A segment `layout.tsx` reading
   `SURFACE_BY_SLUG` replaces all 26 with no page edit at all.

2. **`hue` is free for the same reason.** `SURFACE_HUE` is keyed by slug.

3. ⛔ **The nine dynamic titles and twelve computed `sub`s are the whole
   problem, and they are a DATA-FLOW problem rather than a layout one.**
   `/record/[handle]` titles itself `isMe ? "My Record" : m.name`;
   `/society/[id]`'s `sub` is `` `You are ${meIn.role} here` ``; `/call/[id]`'s
   is `dateLong(call.start)`. **A layout cannot know any of that** — it renders
   BEFORE the page and does not share its data fetch. Next's own answer is
   `generateMetadata`, which sets the document title and not a rendered
   breadcrumb.
   **The honest options are all real work:**
   · every dynamic segment gets its own `layout.tsx` that re-derives the title
     from `params` — so `MEMBER_BY_HANDLE[handle]` is read twice per navigation,
     once in the layout and once in the page;
   · or the breadcrumb becomes a client component fed by a context each page
     writes on mount — which puts the chrome's text one frame behind the page,
     the exact flicker this entry is about, moved somewhere smaller;
   · or `Shell` splits: the RAIL (slug-derived, free, goes in the layout and
     never remounts) and the BREADCRUMB (page-derived, stays in the page). **This
     is the one to build.** It fixes the fault the founder would actually
     notice — the rail and the credits meter surviving a navigation — and it
     leaves the twelve computed sentences exactly where they can be computed.

**Cost of the one to build:** `Shell` splits into `Rail` + `Crumb`, the root
layout gains the rail, and all 34 call sites lose their outer wrapper and keep
a `<Crumb title sub hue>`. That is a mechanical edit to 34 files plus one real
decision about where `wide`/`flush` live, and **it must be its own commit with
`npm run walk` either side of it**, because every route's chrome changes at
once and nothing else must be in the diff when it does.

**Reversal of the half-fix that is in:** `Loading` ignores `slug` and returns
`<Mark>` alone.

---

## ROUND 21 · THE GATES NOW WRITE INTO THE FOUNDER'S WINDOW, AND THEIR POSTS SIT AT THE TOP OF THE FEED

**Found by looking at `/wire` after `npm run walk`, which is rule 2 doing its job.** The masthead
reads *"26 today"* and the first screen of the feed is drive posts — `drive-…`, `mention-…`,
`like-…` — because `writes`, `mentions` and `likes` each write real rows through the product, every
run, into the one database the dev server holds.

⛔ **IT IS NOT A DEFECT IN ANY OF THE THREE. It is the price of `D5`'s own ruling** — the only gate
that proves a database is one that writes the way a member writes — **and the rows are real member
speech by every definition the product has.** *Deleting them would be the product breaking its own
sentence that a member's rows are never deleted, on the first week it had any.*

**What it costs:** the founder's window opens on the harness's output rather than on the record, and
§⑦'s demonstration — two browsers, one typing, the other seeing it — is read against a feed whose
first screen is test marks.

**The three ways out, and the third is the one to build:**
- a `--clean` on each drive that deletes its own post afterwards — ⛔ **no**: it is the delete path
  the product refuses, written for the harness's convenience, and it would have to reach past
  `post_refs` and `post_likes`' `restrict` keys to do it;
- the drives post into a room nobody is in, so the rows exist and the public feed is quiet — **cheap,
  and it makes `/wire`'s public feed no longer the thing being tested**;
- ⛔ **a second database for the gates** — `PANTARA_DB_DIR` already exists and `pg.ts` reads it, so
  this is a env var on the gate chain and a seeded copy, not a code change. **The gates then write to
  their own record, prove everything they prove today, and never touch the window he looks at.**

**Cost of the one to build:** `scripts/_base.mjs` sets `PANTARA_DB_DIR` for the gates that write, the
dev server the gates drive must be started with the same directory, and `db:seed` has to be runnable
against it. ⚑ **That last clause is the catch and it is why this is not a five-minute fix: the gates
drive the RUNNING server, so it is the server's directory that decides, not the gate's.** *It is a
harness change with a real question in it — round 24's hardening, where the staging environment that
is not your laptop already lives.*

---

## ROUND 23 · G7 · THE TWENTY-SEVEN CONTROLS THAT STILL SAY "NOTHING HAS MOVED YET"

⛔ **DERIVED, NEVER TYPED — `npm run act` prints this list every time it runs, with the file, the
label and the row each control names.** *What is below is the ARGUMENT for each one; the inventory is
the gate's, and a copy of it here would be the second home this repo spends every round deleting.*

**The round opened at 4 writing and 36 declaring, and closes at 13 and 27.** ⚑ *`scripts/act.mjs`
carries the ceiling. It may be lowered by the commit that wires an act and it may not be raised.*

> # ⛔ **`G7` NAMES THREE FAMILIES AS THE DELIBERATE REMAINDER AND THEY DO NOT ACCOUNT FOR TWENTY-SEVEN.**
> *"Anything that moves money (`R26`) · anything gated on verification (`R27`) · the flow engine."*
> **Driven: that is two controls, not twenty-seven.** The brief's premise is refuted here rather than
> passed over, which is what rule 3 asks for — and the rest are named below with what each needs.

| what | how many | what it actually needs |
|---|---:|---|
| **money moves** — `Frozen.tsx` | **2** | ⛔ `R26`, escrow. *"Tick it and release the money" is the one control in the product that moves funds, and the round that owns settlement is not this one.* **This is the family `G7` named and it is two.** |
| **a call has a time** — the Workroom, the Inbox's `Book a call` | **8** | a `calls` table with a proposed time, an acceptance and a refusal — **and there is no calendar integration**, which `ROUND-15` found as three chips over nothing. *An `Accept` that writes a row nobody can put in a diary is the pill this file exists to stop.* |
| **a room admits somebody** — `/society/[id]`, `/societies` | **6** | `G4` built `rooms`, `room_members` and `messages` for the record's THREADS. *A society is a different object with a `bar`, an application and an admin trail, and `Consent` governs who may be named in it.* **The membership act is a permission model of its own, not a second `sayToRoom`.** |
| **a job is re-cut or re-priced** — `Stalled.tsx`, `ClerkDoc`, the Inbox's cut | **4** | ⛔ `R24`, the Analyst and the cutter. *`BRIEF-23` §② says so in its own words: "no money, no KYC, no decomposition."* |
| **the Engine reads your company** — `/premium`, `/seo` | **2** | credits, an engine account, and the GEO module's `G12`: **no posting step is reachable from a trigger without a hold.** *A button that queues a scan against credits nobody holds is a purchase without a price.* |
| **a person reads it** — `/trust`, `Verticals`' introduction | **2** | a human queue. *There is no Trust & Safety inbox and no introducer; the act would write a row into a room nobody opens, which is worse than declaring.* |
| **a job changes hands** — `/brick` `Hand it on` | **1** | a transfer act, and `transferable` is a field the record carries and nothing reads. ⚑ *`ROUND-15`'s eleven, one more time.* |
| **tell me when it opens** — `/block/[id]` | **1** | a watch list, which is the one thing here that is genuinely small: one table, one act, one read on the project page. **Named as the cheapest next one.** |
| **your own card** — `LifeCard` | **1** | `R27`. *Closing the personal card is gated on what the platform confirmed about you.* |

⛔ **THE CONDITION ON EVERY ROW: the round named in its last column opens.** *Two of them — the watch
list and `Hand it on` — name no round, and those two are the ones a future round may simply take.*

---

## ROUND 25 · J3 · NO MEMBER WHO CAN SIGN IN IS IN ANY ROOM

⛔ **DRIVEN: `npm run room` reports "ines has no send control in th-0" — for a member the drive made,
who is not in `th-0` and never can be.** *`J4`'s ruling is that the absence of a credential row is
the boundary between real and invented, so a gate joins a fresh account; `room_members` was seeded
once from `THREADS`, and every one of those members is invented.*

⛔ **AND THE DERIVATION THAT WOULD FIX IT IS ALREADY NAMED, BY THE FILE THAT DEFERRED IT.**
*`content.ts` makes a thread per block **whose members are computed from who holds the bricks**, and
`scripts/db-seed.mjs` wrote those rows with its own note: "a room whose membership later changes gets
its rows rewritten by the round that owns the derivation."* **Nobody owns it yet.**

**WHAT IT WOULD TAKE, and it is a column before it is anything else:**
- ⛔ **`jobs` has no `block`.** *A brick's project lives in the generated record and not in the table,
  so "the members of this project's room are whoever holds its jobs" cannot be written as SQL at all
  today.* **One migration, and `db:seed` fills it from `BRICKS`.**
- Then the membership is a read, not a write: `roomsFor` unions the seeded rows with the derived
  ones, and `sayToRoom`'s `where exists` asks the same union. ⚑ *A write on `takeJob` would be the
  wrong shape — it would make a member's presence in a room a fact somebody set rather than a fact
  the work implies, which is the opposite of what `S12` argued when it built the room.*

⚑ **MEANWHILE `npm run room` IS OUT OF `npm run walk` AND SAYS SO IN ITS OWN HEADER.** *It still
runs by hand against the seeded population and still proves the guard it was written for: nothing
about the room's `where exists` changed — what changed is who can reach a room at all.*

**The condition: the round that gives `jobs` its project.**

---

## ROUND 25 · J3 · A MEMBER WHO JOINED CANNOT BE FOUND IN THE COMPOSER'S PEOPLE SEARCH

⛔ **DRIVEN while migrating `npm run mentions`: the picker could not name a member the drive had just
made.** *`E2` ruled that a member who joins goes into `MEMBER_BY_HANDLE` and **not** into `MEMBERS` —
resolvable everywhere, absent from the derived population, because the social graph is derived over
`MEMBERS` and five strangers became followers of somebody they had never heard of when it was not.*

⛔ **THE PICKER READS THE POPULATION.** *So a real member can be named by TYPING their handle and
cannot be found by searching for them* — which was invisible while every member was seeded and is
not survivable from the round that makes them all real.

**WHAT IT WOULD TAKE:** the people search reads `MEMBER_BY_HANDLE` rather than `MEMBERS`, and the
social graph keeps reading `MEMBERS`. ⚑ *Two populations with two readers, which is what `E2`
actually decided; what is missing is the second reader.*

**The condition: `J6`, which is where the product stops reading the protagonist.**

## ⛔ ROUND 27 · `npm run walk` RULE 11 IS RED, AND ROUND 26's K4 IS WHY

**`4 routes — hero·1·some·charts·none·none·none·some-figures·none·none` at 1440:
`/call/call-15` · `/clerk` · `/verify` · `/workroom`.** *The rule fires above
three, so one differentiated surface clears it.*

> # ⛔ **I REPORTED ROUND 26's POST-K4 WALK AS GREEN AND IT WAS NOT. THE EXIT CODE I READ WAS `tail`'s.**
> *`npm run walk 2>&1 | tail -40` returns the exit status of the last command in
> the pipeline.* **`ROUND-19` §④ is a green that could not go red; this is a red
> that could not be seen, and the same class of instrument fault.** ⚑ *The two
> commits that say "npm run walk green" about round 26 K4 and K5 are wrong on
> that line; everything else in them was driven directly.*

**WHAT ACTUALLY CHANGED, AND IT IS THE PRODUCT BECOMING HONEST.** *Before `K4`,
`/clerk` read `isOperator(ME)` — the protagonist is an operator, so the walk saw
the full document, which is a rich and distinctive print. `K4` made it
`isOperator(you)`, and the gate account is not an operator, so `/clerk` now
renders `HouseGate` — and a gate screen, a diary screen, a call and the proven-
address screen turn out to be the same shape.* **The finding is real and the
change that surfaced it was right.**

**WHAT IT WOULD TAKE:** *a sourced design pass on ONE of them — three refero
layers, because rule 11 is about composition and `styles` alone does not cover
it.* ⛔ **Not a patch.** *`/verify` gained a real way onward in `27 K1` — two
controls and a sentence closing the credential loop — and the fingerprint did
not move.*

### ⛔ **ROUND 28 · IT WENT TO TEN, AND THEN THE INSTRUMENT TURNED OUT TO BE HALF THE STORY.**

*`27 K4` added `/promises`, `/help` and `/invites` — three plainly different
surfaces — and all three joined the group. **At ten routes, with `/inbox` among
them, the finding stopped being credible: a two-pane messaging surface with a
thread list is not the same design as a legal document.***

⛔ **THE PRINT'S TEN SLOTS ALL ASKED "DOES THIS PAGE HAVE CHARTS / A FEED / A
FORM / TILES / FIGURES / A TABLE / A RAIL", SO A PAGE WITH NONE OF THOSE WAS
INDISTINGUISHABLE FROM ANY OTHER PAGE WITH NONE.** *Two slots were added —
**how many columns** and **how many panels** — because those are the two things
that tell text pages apart, and the first is the layout decision a reader sees
before reading a word.* **Ten became six, and the rule did not loosen: a
genuinely repeated design still collides on all twelve slots.**

⛑ **THE SIX THAT REMAIN ARE A REAL FINDING AND ARE NOT FIXED:** *`/call/call-15`
· `/clerk` · `/inbox` · `/invites` · `/pair/lucia` · `/promises` at 1440, all
reading as a hero, one section, two columns, a few panels and some figures.*
**That is `BRIEF-18`'s subject — "they all look the same" — and it needs the
design pass this entry has asked for since round 27.**

⚑ **WHY IT IS PUT DOWN RATHER THAN DONE:** *`BRIEF-27` is five rows about money,
credentials and the public door, and none of them is this. The brief's own rule
— "a row that cannot be finished is marked `§ AUDIT` with what blocks it, and
the round continues" — applied to a gate rather than a row.*

---

## ⛔ ROUND 28 · THE CHAIN EXITS ON THE FIRST FAILURE, AND RULE 11 HAS BEEN RED FOR ROUNDS

**`npm run walk` is a chain joined by `&&`, which stops at the first non-zero.** ⚑ *How many links — `npm run chain -- --count`. Round 29 `N6` made that the one home; the figure was typed as 48 here and read 51 a day later.* *`scripts/walk.mjs` is link 18.
It has been red on rule 11 — the six routes sharing one fingerprint, recorded above — since round 27.*

> # ⛔ **SO LINKS 19 THROUGH 48 HAVE NOT RUN IN THE CHAIN FOR SEVERAL ROUNDS.**
> *Every one of them has been run BY NAME when its own row was built — that is how `kind`, `room:join`,
> `standing` and `real` were driven this round — but nobody has seen the chain reach them.*

**DRIVEN 2026-09-24, by running the tail by hand past the stop:**

- ⛔ **`npm run job` — 34 findings.** *Three surfaces with no `SCREENS.md` row (`/forgot`, `/invites`,
  `/promises?d=held`, all round 27's) · `/verify` declaring no primary and rendering one · two primaries
  above the fold on `/evidence/in` · eight surfaces with none · and seven where the declared primary is
  not the rendered one, `/record/ines` among them:* **declared "Make a credential from this", rendered
  "Follow"** — *which is structural and predates this round: the credential control is behind `isMe`,
  so on anybody else's record the rendered primary is the follow button.*
- ⚑ **NONE of the 34 is on a surface round 28 created**, and the trust score adds no brand-filled
  control to `/record/[handle]` — it has no control at all beyond opening a component.

**WHAT IT WOULD TAKE:** *`SCREENS.md` rows for the three, and a ruling per surface on whether the
DECLARED primary or the RENDERED one is right — seven separate judgements, several of which are about
who is looking.* ⛔ **Not a patch, and not this round's row.**

⚑ **AND THE THING WORTH CARRYING FORWARD IS ABOUT THE INSTRUMENT, NOT THE FINDINGS:** *a chain that
stops at its first failure reports ONE fault and hides thirty links.* **Whoever closes rule 11 should
expect the next thirty links to have opinions nobody has heard yet.**

### ⛔ AND IT IS NOT ONE LINK BEHIND THE STOP. IT IS NINE.

**Driven 2026-09-24, running links 20–48 one at a time past `job`:** `studio-walk` · `join` · `reset`
· `profile` · **`edit` (exit 2 — COULD NOT MEASURE)** · `empty` · `deny` · `scoped` are red, alongside
`job`. *Twenty of the twenty-nine are green.*

⚑ **THE ONE MOST LIKELY TO BE ROUND 28'S WAS DRIVEN TO ITS OWN CAUSE, NOT ASSUMED.** *`profile.mjs`
fails at `main` on `/record/<a member who joined at the door>` — the surface this round put the trust
score on.* **Driven directly: that page answers `200` to a DIFFERENT signed-in member and draws the
figure.** *The gate's failure is one step earlier, at its `/enter` sign-in, which is the shape
`27 K5`'s per-source cap already produced once — `_base.mjs` forges a source per account for exactly
this reason and `profile.mjs` signs in through the form instead.*

⛔ **WHAT IS NOT CLAIMED: that the other seven are the same cause.** *Nobody has a baseline for them —
they have not run in the chain for rounds, so "were they green before?" has no answer in this repo.*
**WHAT IT WOULD TAKE:** *run each one on a clean `.data`, which is the only way to tell a real fault
from a tree that four hundred gate accounts have been driven through.*

---

## ⛔ A DISPLAY NAME IS A GEO STREAM KEY — 2,566 ROWS MOVE IF YOU RENAME IT

**Found 2026-09-25, round 31 `P3`, by driving rather than by reading.**

*`lib/house.ts`'s `BUSINESS = { name: "Ostium Hydration", … }` is a hard-coded worked example. Renaming
it — a purely cosmetic change, one string — moved* **2,566 seeded rows: 2,483 GEO observations and 78
control readings**, *plus the four `gaps()` entries. `npm run seed` caught it on the commit that made
it, which is the gate working exactly as `CLAUDE.md` §① says it should.*

⛔ **THIS IS THE RE-ROLL LANDMINE IN ITS FOURTH FORM — A SHIFTED KEY.** *§① names a shifted draw, a
shifted pool, a shifted position and a removed draw. This is a stream keyed to a VALUE that a person
would reasonably change, which is the same fault: **key it to what it is, not to what it is called.***

**WHAT IT WOULD TAKE:** *give the GEO stream a stable key of its own — a slug that is not the display
name — and leave `BUSINESS.name` free to be edited. One `geoStream(kind, key)` call site, and an
`--accept` for the one deliberate move it causes.*

⛑ **WHY IT WAS NOT DONE IN ROUND 31 `P3`:** *that row is about what a member sees on an empty store,
and its own trap says a row that edits every reader is a round and not a row. **The rename was
reverted the moment the gate reported it** and `/seo` was fixed the correct way instead — by not
telling a fresh account it owns the example. **Nothing about the fixture moved.***

---

## ⛔ `npm run loop` IS RED AT 18 OF 219 DOORS — DRIVEN 2026-09-25, ROUND 36

**It is not in the walk chain and nothing was watching it.** *Round 19 left it at 140 of 140; the
population has since grown to 219 doors and eighteen of them cannot get back to the work in one press.*

⛑ **AND IT IS NOT ROUND 36's:** *the eighteen are `/record/<handle>` (twelve of them, including one of a
gate's own fresh accounts), `/promises`, `/promises?d=held` and `/help` — **no block, no job and no
take among them**, and `N4` touched only which jobs an act will move.* **Driven immediately after `N4`
landed, with `studio`, `life`, `paid`, `real`, `refund`, `standing`, `tell`, `converge` and `private`
all green on the same tree.**

**WHAT IT WOULD TAKE:** *a way back on a member's record page and on `/promises` — `withFrom` is the
mechanism and every one of the eighteen is a door that does not carry it.* ⛔ **Not a patch: which
place a record page should return you to depends on where you came from, which is the whole reason
`withFrom` exists and the reason nobody has just added a fixed link.**

---

## ⛔ A TRADE CAN BE WRITTEN UP AND NOTHING CAN RETIRE ONE — ROUND 36 `N6`

**Found by the gate that proves the flywheel turns, which poisoned the library three times while being
built.** *`npm run library` taught a trade from "I want a zorbex quexil **arranged**", and `arrang`
stayed a matching term in the store for every later sentence. Three rows had to be deleted by hand,
with the dev server stopped, because there is no act that removes one.*

⛔ **THE ROW'S OWN SECOND TRAP IS EXACTLY THIS AND IT HAS NO ESCAPE: "a bad template is worse than no
template, because it is deterministic."** *The product can now make one and cannot unmake one.*

**WHAT IT WOULD TAKE:** *an act — `retireATrade(label)`, guarded on `source = who.handle` so a member
may only retire their own — **and a surface it can be reached from**, which is the part that is not
small: nothing in this product lists the trades you have written up.* ⛔ **An act with no door is a
leak by this repo's own rule, so it is not half-built here.** ⚑ *Mitigated meanwhile: `teachTheLibrary`
reads `titleOf(...)` so the ask's grammar never becomes a term, the act prints the terms it matched on
so a member can see a bad one before it spreads, and `npm run library` mints a sentence whose every
matching word is invented — its rows can never answer anybody else's question.*

---

## ⚑ ROUND 37 · N2's PREMISES ARE DRIVEN AND THE DRAWING HAS NOT STARTED

**Committed so the next pass does not re-derive them.** *Run on 2026-09-25 and every figure matched
the brief's dated reading exactly:*

| command | 2026-09-25 |
|---|---|
| `grep -rln 'from "@/components/Doorway"' src/app` | **17** import the door |
| `grep -rln 'shape="doctrine"' src/app` | **7** ASSERT liveness — `consensus` `evidence/[market]` `projects` `race` `trust` `seo` `premium` |
| `grep -rln 'shape="state"' src/app` | **4** say nothing |
| importers passing no `shape` | **6** — `societies` `network` `life` `market` `clerk` `onboarding` |

⛔ **AND HIS RULING IS REAL, FOUND WHERE THE ROW SAID TO LOOK** — `BRIEF-21.md:204` and
`BRIEF-22.md:419`: *"when someone is onboarded they should be able to see the simulated accounts there
for the meantime and we can always remove them there is no rush in that regard."* **The seeded world
STAYS VISIBLE; labelling it honestly is what that requires.**

⛑ **ONE OF THE SEVEN MOVED UNDER THE BRIEF AND IT IS THIS BUILDER'S DOING:** *`/projects` asserts
"read from the record, live" and, since round 36 `N3`, it is the one surface where that is now
literally true for part of what it draws — a member's own project sits beside the fixture's 24.*
**Whatever form the disclosure takes has to be able to say "some of this", not just "this".**

**WHAT IS NOT DONE:** ⛔ **the reference base.** *The row is explicit that this is a DRAWN decision
needing refero — all three layers, images opened — before the first line, and that a badge on every
card is decoration that claims to be a disclosure.* ⚑ *Three searches on `styles`, `screens` and
`flows` did not reach the pattern: the useful reference is a persistent environment strip (the
test-mode banner family), and the queries that found it were not these.* **`src/lib/trust.ts`'s
sentence — "This member is part of the record Pantara was seeded with. There is no account behind them
and no address to prove." — is the wording to reuse; `FB6`'s rule is pick one, delete two.**

---

## ⛔ ROUND 38 · N5 · `npm run job` HAS BEEN BLIND SINCE ROUND 38 `N3`, AND WHAT IT SAW WHEN IT OPENED ITS EYES

> # ⛔ **THE GATE DID NOT FAIL. IT DIED ONE LINE BEFORE MEASURING ANYTHING, AND THAT IS WORSE.**
> *`N3` added `src/app/faults/page.tsx` and no key for it in `scripts/_screens.mjs`. Every gate that
> calls `requireEveryScreen` — `job` among them, link 21 of the walk — exits 1 on "a route pattern the
> tree serves and this gate cannot load", **before a single surface is opened.*** ⛑ **That is the
> module working exactly as designed** — its own header says a new route must be a MISSING KEY rather
> than a row nobody notices is absent — *and the cost is that `job`'s findings were invisible for the
> two commits in between.*

⛔ **WHAT IT WAS HIDING WAS A BLOCKING PRODUCT FAULT AND IT WAS ON THE FRONT DOOR.** *`N3` also added
`faults` to `SURFACES` and no row to `SURFACE_STATUS`; `src/app/page.tsx:132` reads
`SURFACE_STATUS[x.slug].status` inside a `.filter`, so `/` threw* **`TypeError: Cannot read properties
of undefined (reading 'status')`** *for every signed-in member, and `/enter` with it, because signing
in lands there.* ⛔ **`tsc` PASSED ON ALL OF IT — `Record<string, …>` says every string is a key.**
⛑ **BOTH ARE FIXED IN THIS COMMIT and the second is fixed structurally**: `SURFACES` is `as const`,
`SurfaceSlug` is derived from it, and `SURFACE_STATUS` is keyed on that union — *driven by deleting the
`faults` row, which now reads* `Property 'faults' is missing … but required in type Record<"market" | …>`.

### ⛔ WHAT IS LEFT, AND IT IS 33 FINDINGS ON 14 SURFACES THIS ROW DID NOT TOUCH

**`npm run job` exits 1 and the walk stops there.** *This is stated rather than hidden, and the count
is what one run reports today:*

| class | n | what it is |
|---|---:|---|
| `J1` the primary action is not the one declared | 12 | `/brick/PR-0108` `/pair/lucia` `/projects` `/record/ines` `/venture/ostium` — **every one is a row that was true when it was written and is describing a surface that has since moved**, and `/venture`'s declared value is a paragraph of round-25 commentary that was never a control name |
| `J1` no primary action above the fold | 6 | `/call/call-15` `/help` `/inbox` — *nothing carries the brand fill* |
| `J3` the declared way onward is not on the page | 7 | `/call/call-15` `/inbox` `/life?preview=1` `/projects` `/society/assurance` `/throw-probe` `/workroom` |
| `J2` the first thing a stranger sees is not the thing declared | 4 | `/call/call-15` `/pair/lucia` `/workroom` |
| `J1` declared no primary action and renders one | 2 | `/verify` |
| `J1` more than one primary action above the fold | 2 | `/evidence/in` |

⛔ **AND TWO OF THOSE ARE THE INSTRUMENT, NOT THE PRODUCT — READ `ROUND-38.md` §① BEFORE FIXING THEM.**
*`/enter` is driven signed in, so it redirects to `/` and is measured against Home's render while being
compared to `/enter`'s row; and `/throw-probe`'s declared onward is a row value with markdown
commentary appended to the path.* **Both are `ROUND-19` §③: the gate describing itself.**

**Size:** *one round.* ⛒ **NOT A SWEEP.** *Each row is a decision about what that surface is FOR, and
`ROUND-16`'s three ordering rules decide it — the primary action sits with the fact that motivates it,
on a list the SCREEN's act is the screen's and the ROW's is quiet, and a flow ends where it started.*
⛔ **The wrong fix is to edit `SCREENS.md` until the gate is green**: *the contract is the thing being
kept, and a contract rewritten to match whatever shipped is not a contract.*

**CONDITION:** *a round that takes the fourteen surfaces one at a time.* ⚑ **Until then `npm run walk`
stops at link 21 and everything behind it is unmeasured** — *which is `ROUND-28`'s finding again, and
`npm run chain` is the instrument that says which of clean / faulty / could-not-measure each link is.*
