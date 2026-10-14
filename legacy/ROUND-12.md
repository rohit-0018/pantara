# ROUND TWELVE — THE GEO MODULE. WHAT IT BUILT, AND THE FIVE THINGS IT FOUND.

**Closed 2026-09-21. `BRIEF-12.md` 24 of 24.**

> ## ⛔ THE ROUND'S OWN SENTENCE, AND IT COST THREE SEPARATE MORNINGS TO LEARN:
> # **ROUND SEVENTEEN'S LANDMINE HAS THREE FORMS, NOT ONE — A SHIFTED DRAW, A SHIFTED POOL, AND A SHIFTED POSITION. ALL THREE RE-ROLL THE PRODUCT WITH NOTHING VISIBLY CHANGED, AND THE ONLY REASON THIS ROUND SURVIVED THEM IS THAT IT BUILT THE GATE FIRST.**

---

## ① THE THREE FORMS OF THE LANDMINE

`ROUND-17` §⑥ found one: **deleting a `chance()` draw shifted every later draw**, a named call
changed subject and a door's figure went 11 → 17. This round walked into two more, and each was
caught on the commit that created it.

| form | the mechanism | what it cost, measured |
|---|---|---|
| **a shifted DRAW** | a draw added or removed on a shared stream moves every later draw along | round seventeen: a call changed subject, a door read 17 for 11 |
| **a shifted POOL** | `pick(r, xs)` is `xs[floor(r() * xs.length)]` — **the draw is scaled by the pool's LENGTH**, so one appended row re-rolls every pick that ever read it | **43 seeded calls and 4 trust reports changed subject** from placing ONE brick. No draw added, no draw removed |
| **a shifted POSITION** | a serial id — `id: at-${++n}` — makes every row's identity depend on everything written before it | **25 block attachments changed identity** with no value changing anywhere |

⛔ **NONE OF THE THREE IS VISIBLE IN A DIFF, AND NONE OF THEM FAILS A BUILD, A TYPECHECK OR A WALK.**

**What each fix is:**
`content.ts` picks from `WRITTEN_BY_PEOPLE` — byte-for-byte the array it used to read, so nothing
moved, and it stays that way however many machine-written bricks arrive · `attach.ts` derives an id
from what it is attached to and its place among that thing's own attachments · and the two retired
draws in `house.ts` are consumed rather than removed, which is round seventeen's own rule applied a
second time.

> ⚑ **AND THE RULE THAT GENERALISES ALL THREE:**
> # **ANYTHING THAT DEPENDS ON A SEQUENCE, A LENGTH OR A POSITION IS A RE-ROLL WAITING FOR A COMMIT. KEY IT TO WHAT IT IS, NOT TO WHERE IT SITS.**

---

## ② THE GATE THAT MADE THE ROUND POSSIBLE — `npm run seed`

**Built before a single GEO field existed, and it is the first instrument in this repo that reads
the RECORD rather than the rendered page.** Thirty-eight instruments open a browser; a re-roll is
invisible to every one of them until it happens to change a word somebody is looking at.

- **13,809 rows across 20 chapters, 0.25s, no browser.**
- `notes/seed.lock.json` is the one a human reads — its diff IS the commit saying the record was
  meant to move. `notes/seed.rows.json` is the forensic index, so a failure says *`PR-0416` changed
  subject* rather than *the hash moved*.
- **Driven to fail six ways**, every one of them watched to fire.
- ⛔ **The census: a file that calls `mulberry(` and belongs to no chapter FAILS.** A generator
  cannot slip past by being new.

⛑ **ITS FIRST RUN FOUND A GHOST.** `const r = mulberry(0x7a11e5)` had stood at `seed.ts:11` since
the first commit — the stream any reader would assume the whole file drew from — **declared and
never drawn from**. Its only reader was `r === undefined ? 0 : rr()`, a branch that cannot fire
because a generator is never `undefined`. Both removed, and the removal is **proven** inert rather
than assumed: the hash reads `6d931e7e7d3c4cfe` on either side of it.

---

## ③ WHAT THE MODULE ACTUALLY IS

**A figure that walks back to the answers that produced it, and a job whose criterion is an act.**

    a footprint       what this business has published in a market. ACTS, every one
      ↓               of them — the only things a criterion may ever bind
    a presence        one stated weighting, PRESENCE_WEIGHT, arguable out loud
    160 observations  40 governed prompts × 4 consumer surfaces, one run, per market
      ↓               each an answer you can read, with its sources and its classifier
    visibility        mentions ÷ eligible observations, numerator and denominator shown
      ↓
    a proposal        the Analyst, against the footprint, priced at the registry's
      ↓               settled medians — never a literal
    a countersignature the Clerk, four arithmetic checks, signed · narrowed · refused
      ↓
    a brick           ordinary in every way but one field, and he signed it
      ↓
    a retest          the same frozen questions thirty days later, plus ten nobody
                      worked on

**`house.ts:94` is gone.** It read `m.id === "in" ? 0.04 : m.id === "br" ? 0.11 : 0.22 + r() * 0.5`
— three literals and a draw under the word "visibility" — and it went in the same commit as the rows
that replaced it, because **an observation table added BESIDE it would have shipped the walk-back
and passed it on invented evidence.** India still reads 4%, and it reads 4% because 6 of 151 answers
that came back named the business.

---

## ④ THE FIVE FINDINGS, AND FOUR OF THEM ARE ABOUT SAYING LESS THAN YOU KNOW

### 1 · ⛔ A CONTROL THAT CANNOT RESOLVE THE RESULT IT IS POLICING IS NOT A CONTROL

The United States retest: **the forty questions somebody was paid to move went up 12.3 points. The
ten nobody worked on went up 12.8.** Forty observations resolve about fifteen points, so the control
cannot tell 12.8 from noise — and the first version of `retest.ts` printed *"the ten nobody touched
did not move, so it was the work and not the weather."*

**The design says its own limit out loud now.** The mark stays `moved`; the sentence says the
control moved too and could not tell it from noise. `npm run geo` G16 FAILS any mark whose sentence
claims more than its control can see. ⚑ *The alternative is a forty-question control — a second full
scan, double what a round costs. His call, not this file's.*

### 2 · ⛔ SEVEN OF EIGHT MARKETS READ `flat`, AND THAT IS THE FINDING

`/seo` has printed "Change this month" since round nine, off a seeded random. There are two real
runs now, thirty days apart. **160 answers can only see a move of about eleven points**, so seven of
the eight markets read `flat` — and the one that moved is the one where the schema, ten comparison
pages and two stockist pages went up.

*A column that painted every wobble green was lying quietly, every month, in the place nobody
doubts — and it is the exact figure somebody would point at to renew work that did nothing.*

### 3 · ⛔ THE FOURTH CHECK IS A LINTER, AND IT CAUGHT ITSELF

`G9` — *the criterion is the act, never the number* — is built as a list of things nobody controls,
each row naming **who actually decides it**. It caught one on its first run, one level below the
brief's own example: the Analyst wrote *"2,310 third-party reviews in en-IN are live and
independently retrievable"*, which reads exactly like an act and is not. **The holder controls
asking. Strangers decide whether to write.**

⛑ **And then it refused the Clerk's own rewrite.** The pattern had no window, so `review …` reached
`is retrievable` a hundred characters later in *"A review request is sent … and the send log is
retrievable"*. **A blunt linter that refuses its own answer is worse than no linter: it makes the
narrowing look impossible.**

### 4 · ⛔ A BRANCH WITH NO DATA IS A BRANCH NOTHING HAS TESTED — THREE TIMES

- **The `open` severity band on `/seo`.** Two gaps were `wide` and two `narrow`, so `hue.solid` with
  white text had never rendered. The moment the reading became real it measured **4.02:1 against a
  floor of 4.5**.
- **`cr.left < PRICE.seoScan`** fired the sentence *"A read is not run on part of the markets"* —
  true, and about a different subject. Measured, `creditsOf()` reads `left: 0`, so it is the branch
  that actually renders.
- **The Clerk's three verdicts.** `npm run geo` G9 now FAILS if any verdict has no data behind it,
  because a verdict nothing has ever tested is a verdict nobody has tested.

### 5 · ⛔ FOUR EQUALLY LOUD PRIMARIES IN ONE CARD, AND `npm run job` CANNOT SEE THEM

The India gap card carried four `Post it at £X` domain fills, every one at the same weight. That is
`BRIEF-16` J1's own fault — *a screen with four equal buttons has no primary action, it has four* —
**at card level, where J1 does not look, because J1 measures the screen's fold.** One block-level
control now, at the foot, which is `SCREENS.md` rule ②.

---

## ⑤ WHAT WAS DESIGNED RATHER THAN TYPED

**`notes/geo-references.md` is the lock, written before any of the six surfaces was built** —
because §5b's finding is the true one: *every flat surface in this product's history came from the
same cause, typed from the data shape instead of drawn.*

| the surface | the reference, image opened | the one thing taken |
|---|---|---|
| the two-column card | GitHub PR files `4b64c360` | **the change is marked AT THE LINE, never at the card** |
| …and its shape | Cursor `8b5529af` | a stack of small two-column objects, not one split pane |
| the refusal register | Understory `ad8a45d2` | a failed row lives in the same list as a finished one |
| the draft queue | Twist `c9117dcf`, TravelPerk `9335a133` | the screen's action is the screen's; the row's is quiet |
| the evidence drill-down | Canva analytics `055c7255` | **the figure and its rows are ONE stacked object** |
| the retest ladder | Linear statuses `176eb554` | a ring in the mark's own depth, a count, prose only where needed |
| the Consensus aggregate | Mercury `a06ca922`, Resend `54391b2a` | one question answered large |
| **the flow** | Jasper `5307`, Hashnode `3933` | **the last screen is the list you started on, changed** |

⛔ **AND WHAT WAS REFUSED IS WRITTEN DOWN TOO:** red and green as the diff colours — *green here
means both sides ticked* · the modal on the drill-down — *the evidence IS the subject here* · the
KPI grid — *four equal big numbers is four primaries, which is none*.

**`MECHANISMS.md` 26 → 31**, and each new row is a different way of moving:
`arc()` and a spring handed an impact velocity (**the countersign — a verdict landing, firing on the
one press that changes the record**) · `useScroll({ container })` and `useMotionValueEvent` (**the
drill-down — and it is made into a fact: the figure is 6 of 151, so the rail says how many you have
read**) · `useTransform` mapping a gesture into a clip (**the retest — drag it and watch whether the
ten move with the forty**).

---

## ⑥ THE GATES THIS ROUND ADDED

| | what it holds |
|---|---|
| **`npm run seed`** | the record does not move by accident. 13,809 rows, 20 chapters, six injuries driven |
| **`npm run geo`** | **sixteen laws**, every one driven to fail: the atom whole and frozen · every figure saying how it is known · **an absent figure carrying no value at all, so no surface can print a digit for it** · a failure never in a denominator · no API row in a consumer figure · nothing signed binding what an engine decides · every refusal saying what would make it pass · **no posting step reachable from a trigger without a hold** · a machine-written job getting one field whatever the tier · **no special path** · the mark landing on the brick and the issuer and staying terminal · the held-out set never read · no `fetch` anywhere under `src/lib/geo` |

Both are inside `npm run walk`, which is ten gates now and stops on the first failure.

---

## ⑦ WHAT THE NEXT ROUND INHERITS

1. ⛔ **THE CONTROL IS TOO SMALL AND THE PRODUCT SAYS SO.** Ten held-out questions cannot falsify a
   forty-question result; they can only catch a market-wide move. **A forty-question control is a
   second full scan and doubles what a round costs. That is a decision for him, and the surface is
   written so he can see why it matters before he takes it.**
2. **The scan and the retest are still dark.** `SCAN.pencePerMarket` says one market costs £4.80 a
   round and eight cost £38.40 — his money, outside Pantara — and `/seo` names both currencies
   before the press. Nothing calls out; `npm run geo` G6 fails any `fetch` under `src/lib/geo`.
3. **One settled retest against a floor of eight.** `/consensus` counts and refuses to conclude.
   The ladder is built; it needs seven more closes to become a reading.
4. ⛑ **`/seo` gained words — 945 → 1,423 — and that rise is the subject.** Clutter fell 14.6 → 6.8
   and bordered 17.9 → 12.9 on a section that gained the entire countersign conversation. **A round
   that ADDS a subject cannot be measured by `BRIEF-14`'s sweep bar, and pretending otherwise would
   have meant hiding the criterion, the verdict or the reason.**
5. ⛔ **AND THE LAST THING THE ROUND FOUND WAS §④'S OWN NAMED FAILURE, ON THE LAST COMMIT.**
   `walk` rule 6 — *a circle where a rounded square belongs* — caught the retest slider's handle at
   both widths. **The reference draws a 40px round grip and this product's radii start at `--r-xs`.**
   *Take structure and motion from a reference; take identity from Pantara. The boundary that has
   failed more than any other, and this time the gate held it before a person had to.*
6. **`npm run reach` — 23 of 23 across 318 surfaces**, three of them this round's own. ⛔ **And it
   took two fixes to get an answer out of it at all, both about the gate rather than the product.**
   *It CRASHED the first time it met a navigation mid-walk — `page.evaluate` throws "Execution
   context was destroyed" and nothing caught it, so the answer to "can he reach it by clicking" was
   neither yes nor no. And then it FLIPPED: `an offer on your own job` and `an engagement over
   several of your jobs` went FOUND → NOT REACHABLE with nothing about either of them changed,
   because adding two bricks moved which ten of ninety its sampler takes.*
   # ⛔ **A GATE WHOSE VERDICT DEPENDS ON WHICH ROWS IT HAPPENED TO SAMPLE GIVES A DIFFERENT ANSWER ABOUT THE SAME PRODUCT.**
   *`ROUND-15` learned this about this very file once — "three of ninety bricks is not a sample, it
   is a guess" — and raising it to ten did not settle it. The second pass, whose whole stated purpose
   is only the targets still open, follows 70 links instead of 26 and skips what the first pass
   already walked. It only runs when something is missing.*
