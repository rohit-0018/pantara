# ROUND SIXTEEN — THE LEDGER. THE SCREEN'S JOB.

✅ **CLOSED 2026-09-20 · `BRIEF-16.md` 9 of 9 · 8 commits.**

> # ⛔ **HE SAID THE SAME THING THREE TIMES AND THREE ROUNDS ANSWERED THE WRONG QUESTION.**
> **`BRIEF-14` measured words DOWN and whitespace UP on all twenty-seven surfaces and he still said
> clutter. BOTH ARE TRUE, and that is the finding: CLUTTER IS A QUANTITY PROBLEM and that round
> solved it. HIS IS AN ORGANISATION PROBLEM — a screen can hold fewer things, arranged just as badly.**

---

## ⛔ ① THE NUMBER THAT DID NOT EXIST BEFORE THIS ROUND

**Thirty-seven instruments in this repo measure type on a rung, a contrast floor, words per screen,
whitespace share, twenty-five ways of moving, four sentence shapes, a token that resolves, a first
frame that hides nothing, three clicks from the front door, and whether the product does what the
record says. NOT ONE ASKED WHETHER A SCREEN HAS AN OBVIOUS ACTION, AN ORDER OF IMPORTANCE, OR A WAY
ONWARD.** *Every gate green, his eye not.*

`npm run job`, 27 surfaces × 2 widths:

| | at the open | at the close |
|---|---|---|
| findings | **78** | **0** |
| surfaces with NO primary action above the fold | **16 of 27** | **0** |
| surfaces with TWO | **1** (`/seo`) | **0** |
| objects naming a place and not going there | **16** | **0** |
| surfaces with a row in `SCREENS.md` | **0** | **27** |

⛔ **THAT FIRST ROW IS HIS SENTENCE AS A NUMBER FOR THE FIRST TIME.** *"Functionality is not clear
where there should be buttons" — the Wire, my Record, the Analyst, the Workshop, the Network, the
Consensus, the Race, the Societies, the Workroom, the Clerk, Onboarding, Trust, a brick, a block, a
venture, a society. Sixteen.*

---

## ⛔ ② THE ROOT CAUSE, AND IT IS NOT A HARD PROBLEM

**`Doorway` HAS CARRIED AN `actions` SLOT SINCE ROUND NINE AND EIGHT SURFACES OF TWENTY-ONE PASSED
ONE.** *Not a missing component. Not a design difficulty. A prop nobody filled.*

⚑ **And where a primary DID exist it was often the wrong kind of thing. Four surfaces spent the
product's one "press this" signal on something that is not an act:**

| surface | what wore the brand fill | what it actually is |
|---|---|---|
| `/work` | "What you issued" | a side filter |
| `/money` | "What it is paid in" | a lens |
| `/network` | the lit map tab | a selection |
| `/network` | the lit depth number | a selection |

> ⛔ **THE RULE THAT CAME OUT OF IT: THE BRAND FILL MEANS ONE THING — THIS IS THE CONTROL TO PRESS.**
> *A filter wearing it is worse than no primary at all, because it spends the signal. `prim.tsx`'s
> Chip settled the selected-state question in round nine — a selected thing fills and inverts in its
> OWN colours — and four places never read it.*

---

## ⛔ ③ THE HALF OF REFERO NO ROUND HAD TAKEN

**Fifteen rounds took composition, palette direction and type from references. Not one asked where a
reference PUTS THE PRIMARY ACTION or what it makes you see first.** Three rules came back, each from
an opened image or an opened flow, and each decided real work:

> **① THE PRIMARY ACTION SITS WITH THE FACT THAT MOTIVATES IT.**
> *Runey, refero `692dbc64…`, opened. Eighteen panels; exactly ONE is filled light against the dark —
> the card carrying `$5.5k Total cashflow`, with `New Invoice` INSIDE it.*
> **Decided:** `/work`'s act is the act of the job that bites first, attached to its countdown.
> `/inbox`'s is "Answer it — waited 9d", carrying the door's own figure.

> **② ON A LIST, THE SCREEN'S ACT IS THE SCREEN'S AND THE ROW'S IS QUIET.**
> *Microsoft Marketplace, refero `b10a9424…`, opened. Forty cards, the same `Get it now` on every
> one, and not one of them the page's loud control.*
> **Decided:** the Network's twelve `Ask for an introduction` buttons are correct as they are and the
> SCREEN still needed one of its own. The Inbox's eight brand controls went quiet and the screen
> gained one.

> **③ A FLOW ENDS WHERE IT STARTED, CHANGED AND VISIBLE.**
> *Netflix `10521` ends on the list you began on with the item marked. ShareWillow `2089` ends on
> `Plans List — New Plan Visible`. Linktree `12412` on `Active Automation List`.*
> **Decided:** a row's `onward` lists the KINDS of place a surface leads to, and the page must lead
> to one of them.

---

## ⛔ ④ THE FAULT HE POINTED AT, FOUND THREE MORE TIMES AND SETTLED BY CLICKING

**`§FB1` found the block pill — inert, on a market card — and fixed it. It did not look at what was
beside it.**

- **`Waits on PR-0115` SAT INSIDE A CARD THAT OPENS FE-0164.** *22 on the market, 27 on My Work, 32
  on a record, 5 in the Inbox, 5 in a room, 3 on a venture.* **Going somewhere ELSE is worse than
  going nowhere: it is the one fault a reader cannot learn around.**
- **`BrickWall`'s lead card is a whole-card `<Link>` carrying the codes of THREE OTHER JOBS** — the
  comparables that say what this type settled at, which is the part of that card most worth
  pressing.
- **The credential picker's thirty-two codes sat inside `<button>` rows** — on the one list where a
  member chooses which deliveries a stranger will see. *Deciding that without being able to open the
  job is deciding blind.*

⛔ **AND THE GATE WAS WRONG TWICE, IN OPPOSITE DIRECTIONS, BEFORE A CLICK SETTLED IT.**

| the question asked | what it said about `/market` |
|---|---|
| "is there an ancestor anchor?" | 37 codes dead — **and the card was meant to open them** |
| "is it inside a card-link?" | all fine — **and a real click did NOTHING** |
| **"where does a click at its centre actually go?"** | **the truth** |

> ⛔ **`.card-link > .stretch` WAS `z-index: 0` AND WRITTEN FIRST, so the anchor filling the card
> painted UNDER the title, the code, the price and the pill — under everything except the gaps.** The
> note above that rule claimed *"the whole card still opens the job on a click anywhere it is not
> covered"*, and measured, almost all of it is covered. **`/work`'s card writes its hit link AFTER
> its content and works.** One pattern, two orderings, one of them real.

---

## ⛔ ⑤ THE GATE'S OWN HAND WAS THE FAULT FIVE TIMES

**Every one of these would have shipped as a green gate.**

1. **J3 asked the wrong question entirely** (above) — and fixing only the obvious half would have
   made the gate PASS on the exact fault he named.
2. **J4 fired 442 times.** The first finding read `"27" draws 27 and the prose says it again` — an
   aria-label that is a bare number on an element with no drawing in it. *A chart DRAWS; a label is
   not prose.*
3. **Then it read the drawing box and found no figures anywhere in the product**, because `Area`
   puts its svg in one element and its axis extremes BESIDE it.
4. **The selftest could not break J1 at all.** `background-color: transparent !important`, set
   inline, left the computed value at the brand fill — **a running Motion animation outranks every
   author declaration.** It removes the control now.
5. **And its number regex paraphrased the gate's**, taking `59` out of `£59.5k` and planting a
   repeat of a figure no chart drew.

⚑ **And the funniest: the note explaining fix 4 ended its own comment early, because a regex written
into prose contains a star and a slash.**

---

## ⛔ ⑥ WHAT §③ DID TO THE MOTION

**J8 · THE PRIMARY ACTION ARRIVED FOURTH ON EVERY DOOR IN THE PRODUCT.** *Measured off the delays:
headline 50ms, sentence 90, STATISTICS 120, the act last at 150.* **That is J2's claim made in time
instead of in space, and it was contradicting it on all twenty-one tabs.** The act is second now, on
all three door shapes. Nothing added — five delays, re-ordered — and `.arrive` runs `backwards`, so
every one still renders complete at its final position.

**J9 · FIVE KEYFRAMES DEFINED, DOCUMENTED, AND WORN BY NOTHING.**
`mono-float` and `mono-spark` came with a `prefers-reduced-motion` rule switching them off — *the
courtesy of disabling, for somebody who asked for less motion, an animation that was never running.*
`draw-line` and `dots` were each explained in a comment above themselves. `draw` was the third
entrance named in its own MOTION SOURCE block while `dial-draw` does the same job and is the one
used.

⛔ **`npm run vars` HAD ONLY EVER ASKED THE QUESTION ONE WAY ROUND** — it fails an animation naming a
keyframe that does not exist, and never a keyframe nothing names. **The mirror fails just as silently
and is worse, because it LOOKS like work.** It asks both now, driven to fail on a planted orphan —
*and its first run reported a false positive that was its own scanner: an animation written as a JS
string is still an animation.*

---

## ⛔ ⑦ THE ONE THING THIS ROUND REFUSED TO BUILD

**J8's third clause — "a way onward that shows you where it goes before you commit" — is COPY, not
motion, and `STILL.md` argues it.**

A hover preview lighting the section the primary lands on was designed and thrown away on two of this
round's own rules: **standing rule ① forbids gating a fact on a gesture** — and there is no hover on
a phone — **and J9, in the same section of the same brief, deletes a mechanism nobody can see.** The
primary is above the fold by construction and its target is below it in all twenty-seven cases, so
the preview would light something invisible.

⚑ **The labels do it at rest instead, with the figure attached:** *"Answer it — waited 9d" · "Take
one of the 4 holding it up" · "See why you cannot take it" · "Find who can unblock you".*

---

## ⛔ ⑧ THE NUMBERS AT THE CLOSE

| gate | result |
|---|---|
| **`npm run job`** | **27 of 27 surfaces, both widths.** Selftest: all four questions fire on a page built to fail each one |
| `npm run walk` | 63 routes × 2 widths, clean |
| `npm run contrast` | every string clears its floor |
| `npm run vars` | 19 keyframes, **every one worn by something** |
| `npm run mechanisms` | 26 Motion+ of a floor of 25 · **52 ways of moving, was 57** |
| `npm run reach` | 20 of 20 across 318 surfaces |
| `npm run spec` | 14 probes, record and gate agree |

**`npm run measure`, this round's own additions:** *button labels, and they are words that do work.*
`/market` −25 · `/` −10 · `/analyst` +0 · `/race` +0 · `/make` +2 · `/societies` +3 · `/onboarding`
+3 · `/inbox` +5 · `/money` +6.

⛔ **AND THE HONEST CROSS ON THAT TABLE: `/trust` +286, `/network` +161 and `/workroom` +55 are
NOT this round.** *The only saved baseline covering those routes is `14-after`, which predates round
fifteen — so those three deltas are the appeal, the refusal grounds, the demand publication and the
calendar panel. A baseline two rounds old cannot attribute a change to one round, and saying so is
cheaper than a number that is wrong. `16-after` is saved for the next round to measure against.*

---

## ⛔ ⑨ WHAT THE NEXT ROUND INHERITS

1. **`SCREENS.md` is now a contract, and `npm run job` enforces it.** A new surface without a row is
   a finding. A surface whose row stops being true is a finding.
2. **Two rows declare `none` and argue it** — `/money` and `/race`. The gate holds them to having
   none, so a future round that adds a brand control there has to change the argument first.
3. **J4's other half is not machine-checked.** The gate catches a figure repeated in prose beside its
   own chart; "every fact in its right form" is declared per surface in `SCREENS.md` and read by a
   person. *That gap is named rather than hidden.*
4. **`MANIFEST.tsv`'s five remain** — four partial, one absent — untouched by this round and still
   honest.
5. ⛔ **AND THE HABIT: when a control wears the brand fill, ask whether it ACTS. A filter, a lens, a
   tab and a lit selection all wore it in this product, in four different files, written by four
   different rounds.**
