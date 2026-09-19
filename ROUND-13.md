# ROUND THIRTEEN — THE LEDGER

**Opened 2026-09-19 against `BRIEF-13.md`. One row per surface, and every number
on it came out of `npm run measure` rather than out of a judgement.**

---

## ⛔ ① THE THING THIS ROUND EXISTS TO FIX

> **`BRIEF-9V`'s floor was "three named premium mechanisms per tab". That is a
> COUNT, and a count is satisfied by repetition — twenty-three tabs met it with
> the same three.** *Motion+ examples resolved into this product went from FOUR
> to FIVE across an entire visual round.*

**`MECHANISMS.md` is the answer and it is GENERATED.** A mechanism is a WAY OF
MOVING — the primitive or the animated property, never the file and never the
instance. `AnimateNumber` on twenty tabs is one row. Repeating something already
in the register adds nothing to the number, which is the only way a floor can
mean what it says.

| | opened | closed | floor |
|---|---|---|---|
| **distinct Motion+ mechanisms** | **5** | **25** | 25 ✅ |
| every way of moving, Motion+ and CSS | — | **54** | — |

**The twenty added, and where each one lives.** *Four of them had ZERO uses in
this product when the round opened and are named by F5 as the families where the
distinctness is: `Cursor`, `motionPath`, `Carousel`'s per-item transform, and
drag.*

| mechanism | source | surface |
|---|---|---|
| `clipPath` polygon reveal | `motion://examples/react/loading-line-reveal` | the door's arrival |
| `motionPath` · `offsetDistance` | `motion://examples/react/motion-path` | the door · one job through five states |
| path drawing · `pathLength` | `motion://examples/react/path-drawing` | the same route, painted |
| `Cursor` · custom content | `motion://examples/react/cursor-custom-content` | the door · the twenty places |
| `useTickerItem` | `motion://examples/react/carousel-coverflow` | `/life` · the match deck |
| `Reorder` | `motion://docs/react/react-reorder` | `/record` · the portable credential |
| `useAnimationFrame` | `motion://docs/react/react-use-animation-frame` | `/brick` and `/call` · the clock |
| `AnimateActivity` | `motion://docs/react/animate-activity` | `/block` · what can be taken today |
| `useMotionTemplate` | `motion://docs/react/react-use-motion-template` | `/society` · the door's gauge |
| `useVelocity` | `motion://examples/react/scroll-velocity-linked-offset` | `/venture` · the tape |
| `Typewriter` | `motion://docs/react/react-typewriter` | `/clerk` · the clause being written |
| `useMagneticPull` | `motion://docs/react/cursor` | `/clerk` · the one control that costs money |
| `Curtains` | `motion://docs/react/curtains` | `/clerk` · the version turning |
| `useSpring`, `layout`, `drag`, `stagger`, scroll-linked parallax and colour, `AnimateView`, `Carousel`, `Ticker`, `ScrambleText`, `splitText`, `AnimateNumber`, `usePointerPosition` | — | already in the product; counted once each |

⛔ **ONE ROW IS DELIBERATELY UNSATISFIED AND THE REASON IS IN `scripts/mechanisms.mjs`.**
*`Ticker`'s `offset` prop cannot be driven from this app: `motion-plus` pins
motion 12.43 and the app runs 13.2, so npm nests a second `motion-dom`, and the
component DETECTS an offset value built by the app's copy — it stops its own
animation — then never subscribes to it. Measured on `/venture/ostium`: a
constant `translateX(-792px)` through a 4,540px wall.*

---

## ⛔ ② THE FLOOR, MEASURED · `npm run measure`

**F3 says a tab whose numbers did not move in those directions is NOT DONE,
however much was added to it. Here they are.**

| surface | words | above fold | bordered /100 | whitespace | alive |
|---|---|---|---|---|---|
| **`/welcome`** | 918 → **807** ✓ | 148 → **130** ✓ | 15.0 → **12.4** ✓ | .841 → **.849** ✓ | scroll 34 |
| **`/record`** | 1668 → **1654** ✓ | 159 → **138** ✓ | 21.6 → **21.1** ✓ | .918 → **.923** ✓ | **scroll 0 → 1264** |
| **`/life`** | 237 → **221** ✓ | 138 → **129** ✓ | 29.5 → **22.1** ✓ | .900 → **.913** ✓ | the deck |
| **`/brick/PR-0108`** | 687 → **657** ✓ | 243 → **240** ✓ | 16.7 → **16.2** ✓ | .877 → **.879** ✓ | **at rest 0 → 1** |
| **`/block/BL-0130`** | 566 → **541** ✓ | 196 → **187** ✓ | 21.5 → **19.0** ✓ | .900 → **.906** ✓ | **on click 378** |
| **`/society/assurance`** | 478 → **468** ✓ | 229 → **222** ✓ | 25.7 → **25.0** ✓ | .890 → **.892** ✓ | on click 367 |
| **`/venture/ostium`** | 806 → **753** ✓ | 216 → **206** ✓ | 32.9 → **18.6** ✓ | .913 → **.916** ✓ | scroll 1 → 2 |
| **`/call/call-0`** | 98 → **89** ✓ | 98 → **89** ✓ | 13.3 → **12.7** ✓ | .959 → .954 ⛔ | **at rest 0 → 1** |
| **`/clerk`** | 145 → **129** ✓ | 143 → **129** ✓ | 14.3 → **12.7** ✓ | .929 → **.938** ✓ | **at rest 0 → 1** |

⚑ **`/clerk`'s whitespace came out FLAT on the first pass** and the reason is
worth keeping: the worked example put back roughly the ink the cut sentence gave
up. Adding padding did not move it either — the honest fix was more subtraction,
so the three count labels stopped explaining what the Clerk does (the example
does that now) and went from fourteen words to seven.

⛔ **THE ONE ✗, STATED RATHER THAN ENGINEERED AWAY.** *`/call`'s whitespace fell
0.005 because the heading stopped saying "About a job" and started saying "Fee
mechanism under adversarial ordering". A subject at h2 puts more ink on the
first screen than a category label does, and it is the sentence somebody came
there for. That is the right trade and the number is the price of it.*

⚑ **HEIGHT ROSE ON FOUR SURFACES AND F3 DOES NOT COUNT IT.** *The rule names
words, bordered objects and whitespace. `/welcome` is +712 because a 300vh
scroll stage replaced three static sections; `/venture` is +52 for a 30px sticky
strip; `/clerk` is +45 for the demonstration.*

---

## ⛔ ③ THE INSTRUMENT, AND IT WAS WRONG THREE TIMES BEFORE THE PAGES WERE

**`scripts/measure.mjs` is new this round and every one of these was found by
driving it, not by reading it.**

1. ⛔ **It could not see this round's own mechanisms.** It sampled `transform`,
   `opacity`, `filter` and `clip-path` — and `TheWay` animates `offsetDistance`
   and `pathLength`, both of which scrub the full width of the viewport. *A
   measurement that cannot see the thing being measured is worse than none,
   because it is believed.*
2. ⛔ **It compared only the first sample's keys.** Sample `a` is taken at scroll
   0 and skips what is not visible, so a sticky stage 2,100px down the page was
   absent from it and every element in it was never compared.
3. ⛔ **`movedOnScroll` reports zero for anything that changes with TIME.** A page
   with a running clock measured as dead. `aliveAtRest` takes two samples 1.4s
   apart and compares text as well as style — and its first version read text
   only from elements with no element children, so the one ticking string on
   `/brick` was skipped and the instrument called a running clock dead.
4. ⛔ **And a scroll sampler misses a filter.** `aliveOnClick` presses the first
   control on the page that is not navigation — never one that files, pays,
   deletes or leaves — and counts what changes.

⚑ **`clutterPer100` was ADDED, NEVER SUBSTITUTED**, so `borderedPer100`'s
before-numbers stay comparable for the whole round. *The first counts any
painted box under 340×220 and a 15×18px minimap segment is a painted box; it is
not CLUTTER, and clutter is what F3 is about. The second is the same test plus:
it must carry text, and its short side must be at least 24px.*

⛔ **AND ONE NUMBER IS NOT COMPARABLE AND SAYING SO IS THE ONLY HONEST THING TO
DO.** *`/welcome`'s `movedOnScroll` before the round was 26 under the
four-property sampler and 34 after under the ten-property one. Re-baselining it
needed a working-tree overwrite that the sandbox correctly refused. Every
surface measured AFTER that fix was baselined with the fixed instrument, which
is why `/record`'s 0 → 1264 and `/block`'s 0 → 378 are real comparisons and
`/welcome`'s is not.*

---

## ⛔ ④ THE VOICE

| gate | what it holds | reads |
|---|---|---|
| `scripts/voice.mjs` — `walk` rule 20 | the four banned CONSTRUCTIONS of `VOICE.md` §⑤, and §⑥'s no-two-members-one-sentence | **0** |
| `scripts/idiolect.mjs` — in `walk` | §⑥ measured: between-member variance must exceed within-member | **1.56 / 1.65 / 0 shared** |
| `walk` rule 21 | a heading that loses a word boundary when it renders | **0 across 63 routes** |
| `scripts/jargon.mjs` — rule 15 | the word blacklist. **It was never the problem** | 0 |

⛔ **THE COUNTER-SPECIMEN IS GONE.** *"Every job carries a price, a deadline and
a name, and it closes only when both sides tick it" — eighteen words, and
`price`, `deadline` and `holder` are three fields on the `brick` record joined
with commas. It reads **"Ask for anything. Offer anything back. Money moves when
you both say so."*** *Thirteen words, three sentences, and the grammatical
subject moved from `job` to YOU.*

⛔ **AND THE SHAPE SURVIVES A WORD LIST, WHICH IS WHY RULE 20 EXISTS.** *Rule 15
reported a CLEAN SHEET on that sentence, because every word in it is an ordinary
word. Six more instances were found by construction and not by reading: two on
`/life` (one of them the h1), one in every brick's description, both branches of
`/record`'s countersignature caption, and `/call`'s empty state defending
itself.*

⛔ **AND THE FOUR SHAPES DO NOT CATCH THE INVERTED FORM.** *`X, not Y` — "a
record built across a market, **not** inside one client", "Find a person, **not**
a job", "the honest state, **not** a gap" — is the same move with the clauses
swapped, and rule 20 only knows `X is not a Y, it is a Z`. Every one was found
by reading. **That is a known hole and it is named here rather than left for
somebody to discover.***

---

## ⛔ ⑤ WHAT WAS DELETED, IN ORDER OF SIZE

1. **The door's eight-row open-jobs table** — code, title, acceptance test, price
   and due date, eight times, on a page a stranger with no account cannot act
   on. *His words: it justified itself with jobs instead of saying which tabs
   are here.*
2. **Three sections of the door that made one argument** — a 125vh `Statement`, a
   band of EIGHT bordered state cards, and a band of FOUR bordered refusal
   cards. Twelve boxes, about 260 words, replaced by one scroll-driven object
   and four lines.
3. **Every brick's description opened by repeating its own title, word for word**
   — the h1 at 48px and the same sentence at 15px directly under it, on 1,377
   bricks, on every surface that prints a brief.
4. **The icon plate on every way-tile on every doorway in the product.**
5. **Three state encodings per row on `/venture`'s wall, 44 rows** — a square, a
   pill, and the field colour restating the two letters printed beside it.
6. **`/record`'s seven chips in the first 300px**, five of which carried a fact
   nobody disputes. *A fact does not need a badge; a disputable claim does.*
7. **The same three criteria printed twice on `/brick`, 400px apart.**
8. **The same three figures printed twice on `/society`, 80px apart.**
9. **The committed total printed twice on `/venture`, rounded two different
   ways** — £2.45m and £2.4m, 150px apart.
10. **42 lines of `.wb-*` CSS** styling markup that no longer exists. *Deleting a
    component is two deletions and nobody remembers the second one.*

---

## ⛔ ⑥ WHAT IS NOT DONE

- **The main tabs beyond the nine above have not had this pass.** §④.4 says
  *"then every tab and every in-between place"*; the in-between places are done
  and the twenty main tabs carry `BRIEF-9V`'s pass, not this one. **The
  instruments exist now** — `measure`, `mechanisms`, `voice`, `idiolect` — so the
  work is a sweep rather than a design round.
- **Rule 20 does not catch the inverted negation** (§④ above). A pattern for
  `X, not Y` would fire on every honest contrast in the product; it needs a
  narrower rule than I could write and defend today.
- **`/call`'s whitespace** (§② above).
- ⛔ **`walk` rule 5 found forty-five targets under 32px at 390 that this round
  put there** — forty-four of them the venture tape's 15×18px segments. *A
  minimap of 44 bricks inside a 358px strip gives each brick eight pixels, and
  dressing that up as a link is worse than not offering one.* **Fixed: the
  segments are links only when the track is at least 560px wide, measured off
  the track rather than off a breakpoint, because the question is whether a
  brick is wide enough and not how wide the phone is.** *The step filter was two
  pixels under the floor and is 32px.*
- ⛔ **`walk` rule 15 caught a line THIS ROUND wrote** — `"Where paying is
  allowed to help you"`, on a copy edit made to remove system-voice from
  `/premium`. *The word list is not the interesting gate and it still earned its
  keep on the round that was replacing it.*
