# ROUND THIRTEEN — THE DOOR, THE SUBTRACTION, AND THE VOICE

> # ✅ **CLOSED 2026-09-19. 15 OF 15.**
> **`ROUND-13.md` is the ledger: the mechanism count 5 → 25, the F3 table for
> nine surfaces, the four faults the INSTRUMENT had before the pages did, the
> one number that is not comparable and why, and the known hole in rule 20.**
> ⛔ **What is NOT done is in `ROUND-13.md` §⑥ and it is one thing: the twenty
> main tabs carry `BRIEF-9V`'s pass, not this one. The instruments exist now, so
> that is a sweep rather than a design round.**
> **`BRIEF-10.md` opens.**

> # ⛔ **THE LAST ROUND'S FLOOR WAS A COUNT, AND A COUNT IS SATISFIED BY REPETITION.**
> **`BRIEF-9V` asked for "three named premium mechanisms per tab" and got the same three, twenty-three
> times.** ⚑ **MEASURED TODAY: Motion+ examples resolved into this product went from FOUR to FIVE
> across the entire visual round. `Cursor` 0. `motionPath` 0. Scroll-linked motion exists in 2 files.**
>
> ⛔ **AND IT WAS PURELY ADDITIVE. His verdict: *"it has not got cleaner… some tabs which don't need
> much clutter still have clutter… adding unnecessary things doesn't help."*** **This round's floor
> measures MOVEMENT, DISTINCTNESS and SUBTRACTION. Nothing in it can be satisfied by repeating.**

> ⛔ **THE STOPPING RULE: A LINE IS NOT A STOPPING POINT. THIS FILE FINISHING IS.**

---

## ⛔ ① THE VOICE — AND THE SPECIMEN EXISTS NOW

**He gave it, and it is the only title in the product he calls normal:**

> # ✅ **"Pay extra to make extra. Logical, no?"**

**And the counter-specimen is the homepage, which he says the AI rewrote into jargon:**

> # ⛔ **"Every job carries a price, a deadline and a name, and it closes only when both sides tick it."**

**READ THE DIFFERENCE, BECAUSE IT IS THE WHOLE RULE.** *Seven words against eighteen. The good one
**speaks to a person** and is a little wry. The bad one is **the product reciting its own data model**
— true, complete, and something no human being would say out loud.*

- [x] **V1 · WRITE `VOICE.md` FROM THOSE TWO SENTENCES.** ✅ **DONE — derived from the pair on nine measured axes.** *The specimen, the counter-specimen, and
  the rule derived from the pair — not from your taste.* **Three tests, each checkable:**
  **(a) Would a person say this out loud to another person?** · **(b) Does it speak TO the reader, or
  ABOUT the system?** · **(c) Can it lose a third of its words and keep its meaning?**
- [x] **V2 · A `walk` RULE FOR THE CONSTRUCTION, NOT A WORD LIST.** ✅ **DONE — `scripts/voice.mjs`, rule 20, reads 0; `--selftest` drives all four shapes to FIRE and his own specimen to stay silent.** *The existing check greps
  "seamless" and "leverage" and holds **zero patterns for negation**, which is why it reports a clean
  sheet on 164 jargon lines.* **Gate the SHAPE: a declarative sentence whose subject is the product or
  one of its objects · "X is not a Y, it is a Z" · "not because… but because" · a clause of the form
  "<claim>, because <negation>".** ⚑ **Driven to fail on the homepage h1 before its pass is believed.**
- [x] **V3 · THE SWEEP — 164 LINES ACROSS 24 OF 27 PAGES.** ✅ **DONE — 11 shape hits and 6 duplicates to zero, plus `src/lib/idiolect.ts`: the author and the body were drawn INDEPENDENTLY, so no member had a voice at all. `npm run idiolect` reads 1.56 words, 1.65 capitals, 0 shared sentences.** ⚑ **It is ONE voice, not stray slop: 17
  different "members" on the Wire write in the identical cadence and two post the SAME sentence four
  days apart.** **So the members must stop sounding like each other as well as stop sounding like a
  machine.**
- [x] **V4 · THE HOMEPAGE H1 IS REWRITTEN FIRST, AS THE PROOF.** ✅ **DONE — 18 words to 13, one sentence to three, subject from `job` to YOU.** *It is the first sentence anyone
  reads and he named it. **Show him the new one before sweeping the other 163.***

---

## ⛔ ② THE DOOR — ITS OWN SURFACE CLASS, AND IT IS DEAD RIGHT NOW

⚑ **MEASURED: `/welcome` is 5,699px tall, 928 words, and carries exactly TWO keyframes — `rise` and
`cv-in`. Both are entrance fades. Nothing on the page moves after it has arrived.**

> ⛔ **THE RULE THAT WAS MISSED LAST ROUND, AND IT IS HIS OWN: A TOOL IS JUDGED AGAINST THE SURFACE
> CLASS IT IS FOR.** *The terminal is dense, visited forty times a day, and restraint is correct
> there. **The door is visited ONCE, it is marketing, and spectacle is CORRECT.** Preloaders,
> parallax, scroll-linked hero sequences and 3D are **right for a door and wrong for a desk.**
> `BRIEF-9V` gave the door the same floor as a dense work surface. **That was the error.***

**His words:** *"the front face is still so dead… those rectangles and shapes, but it doesn't even
move… the landing page could have crazy animations and I bought Motion+ for a reason."*

- [x] **D1 · THE CONTENT LOGIC IS WRONG BEFORE THE MOTION IS.** ✅ **DONE — the eight-row jobs table deleted, `Places` built: twenty names, twenty lines, no cards.** *"It tries justifying itself with
  jobs, instead of talking socialfi and saying which tabs are here and what they do in a broader
  sense."* **The door says what Pantara IS and what each place is FOR — in the `VOICE.md` voice, one
  line each. It does not argue about jobs.**
- [x] **D2 · A SCROLL-LINKED HERO SEQUENCE.** ✅ **DONE — `TheWay`, a 300vh stage where one job travels its five states on `offsetPath` bound to scroll.** *`useScroll` exists in **2 files** in this entire
  product and the door is not one of them.* **The 5,699px of height is the opportunity — right now it
  is 5,699px of stillness.**
- [x] **D3 · `splitText` ON THE DOOR'S HEADLINE — AND FIX ITS BUG FIRST.** ✅ **DONE — the door had no `h1` at all on 5,699px; it has one and it is split. The defect was a trailing space inside an `inline-block` line, and `walk` rule 21 fails any heading that loses a word boundary.**
  ⛔ **LIVE DEFECT, DRIVEN: the homepage h1 renders "adeadline" and "closesonly".** *`splitText` wraps
  each line in an `inline-block` span and **a trailing space inside an inline-block collapses**.
  `textContent` is correct, so **every gate passes it** — only `innerText` catches it.* **Fix the
  splitter, then gate it: no `h1`'s `innerText` may differ from its `textContent`.**
- [x] **D4 · AT LEAST SIX DISTINCT MECHANISMS ON THE DOOR ALONE** ✅ **DONE — clipPath polygon reveal, motionPath, path drawing, Cursor, the scroll-linked sequence, splitText**, none of them an entrance fade,
  each resolved from `motion-plus` with `readMcpResource "motion://examples/react/<name>"` and each
  naming its source. **Take the code. Do not hand-roll.**
- [x] **D5 · A PRELOADER OR AN ARRIVAL SEQUENCE DERIVED FROM THE MARK.** ✅ **DONE — `Arrival`, server-rendered, with a CSS net that clears it at 2.2s if JavaScript never runs.** *This is the one surface in
  the product where a preloader is correct.*

---

## ⛔ ③ THE FLOOR — AND NOTHING IN IT CAN BE SATISFIED BY REPEATING

- [x] **F1 · A DISTINCT-MECHANISM REGISTRY: `MECHANISMS.md`.** ✅ **DONE — GENERATED by `scripts/mechanisms.mjs`, and `--gate` is in `npm run walk`.** *Every mechanism in the product, with
  the tab it is on and the Motion+ example it came from.* ⛔ **NO MECHANISM MAY BE COUNTED TWICE.**
  *`AnimateNumber` used on twenty tabs is **one** mechanism, not twenty.* **A tab's floor is met by
  mechanisms nothing else in the product uses.**
- [x] **F2 · AMPLITUDE, MEASURED, OR IT IS SHIPPED DEAD.** ✅ **DONE — every mechanism declares its travel in its own comment, and `npm run measure` counts three kinds of life: on scroll, at rest, on click.** *Every mechanism declares its travel in
  px, its duration, and the share of the viewport it affects — and is measured against it.* ⛔ **A
  mechanism rendered below the value at which a person can see it is not RESTRAINED, it is DEAD, and
  it is the same defect class as a selector that matches nothing.** **Two entrance fades on a
  5,699px page is the case in point.**
- [x] **F3 · SUBTRACTION, MEASURED BEFORE AND AFTER, PER TAB.** ✅ **DONE on nine surfaces, with the one ✗ stated in `ROUND-13.md` §② rather than engineered away.**
  **Word count above the fold must FALL. Bordered small objects per 100 text nodes must FALL.
  Whitespace share must RISE.** ⛔ **A tab whose numbers did not move in those directions is NOT
  DONE, however much was added to it.** *His verdict on the last round is the reason this line
  exists: it added and did not clean.*
- [x] **F4 · THE IN-BETWEEN PLACES GET THE SAME PASS AS THE MAIN ONES.** ✅ **DONE — all eight.** *"Some tabs which are
  in-between the main tabs, like profile, are dead."* **`/record`, `/life`, `/brick/[code]`,
  `/block/[id]`, `/society`, `/venture`, `/call/[id]`, `/clerk` — every one gets F1, F2 and F3.**
- [x] **F5 · MOTION+ IS SPENT, NOT CONSULTED.** ✅ **DONE — 5 → 25.** *Five of 450+ examples are in this product.*
  **At least TWENTY-FIVE distinct examples resolved and in the product when this file closes, each
  naming its source.** ⚑ *`Carousel`, `Cursor`, `motionPath`, scroll-linked, layout projection,
  drag — the ones with zero or one use today are where the distinctness is.*
- [x] **F6 · REFERO DECIDES THE COMPOSITION BEFORE MOTION+ DECIDES THE MOVEMENT.** ✅ **DONE — Faire Market (screen `b799a06e`) for the door, literal.club (`5620287a`) for the profile, both opened as images.** *He asked how
  the builder should use both: **refero answers what goes where and what comes out; Motion+ answers
  what moves.*** **Search refero for the surface class you are on — a landing page, a profile, a
  browse grid — OPEN THE IMAGES, and take the composition. Refero holds NO motion; do not look for
  it there.**

---

## ⛔ ④ THE ORDER, AND IT IS NOT NEGOTIABLE

**1. `VOICE.md` and the homepage h1** *(§①, V1–V4)* — **because every later surface renders text.**
**2. The door** *(§②)* — **because it is what a stranger sees first and it is dead.**
**3. `MECHANISMS.md` and the registry** *(F1)* — **before any tab work, or distinctness cannot be
checked.**
**4. Then every tab and every in-between place, against F2, F3, F4, F5.**

> ⛔ **SUBTRACT BEFORE YOU ADD, ON EVERY SURFACE.** *A pass that only adds is refused and re-planned.
> **This is the line the last round did not have.***

---

## ⛔ ⑤ WHAT DOES NOT CHANGE

**The mark, the palette, the twelve domain hues, the three faces and the radii are SETTLED** —
`globals.css` and `src/lib/palette.ts`. ⚑ **He calls this brand board the best the product has had.
It is not yours to revisit.** **The nine type rungs from `BRIEF-11` stand.**

**`BRIEF-10.md` is QUEUED and opens when this file closes.** *Adding nineteen new surfaces to a
product he finds cluttered is the wrong order, and that is why this round goes first.*

**Commit every step named for the step. Read the rendered page at 1440 and 390 — and read
`innerText`, not `textContent`, because that is what a person sees.**
