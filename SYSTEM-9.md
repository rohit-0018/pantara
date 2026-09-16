# SYSTEM-9.md — the shared design language

**Round one's second artifact. Every tab agent reads this before it reads its own tab, and every tab
built in rounds two to five is built inside it.**

⛔ **This file could have been written from my own taste and it was not.** The question it answers —
*how does a product hold one identity across twenty-two different screens?* — was researched through
refero, the two references were opened in full, and the language below is derived from what they do.
Both are cited at the mechanism they supply. `DESIGN.md` holds the reference lock this product was
built on; nothing here contradicts it and the colour, type and radius tokens are unchanged.

---

## ① THE TWO REFERENCES, AND THE MECHANISM EACH SUPPLIES

### SPOTIFY — refero style `654d0238-ed16-49d7-b0af-562a3f1b2cd1` (opened in full)

Spotify holds one identity across home, search, library, artist, album, playlist and podcast — screens
with almost nothing structurally in common. Its own rules say how:

> *"Do not use subtle drop shadows for elevation; instead, rely on distinct background color shifts
> between surfaces."*
> *"Avoid using highly saturated colors for large text blocks; reserve them for interactive elements,
> highlights, or distinct content backgrounds."*
> *"Do not use generic square or slightly rounded button shapes; all buttons should either be
> pill-shaped (9999px radius) or completely unrounded text links."*

**THE MECHANISM: the chrome is monochrome and never varies. The CONTENT supplies every colour on the
screen. And radius is a GRAMMAR that says what a thing IS — interactive, content, or text — never which
screen it is on.** Album art is the only thing that changes between a Spotify screen and the next one;
the frame around it is identical every time, and that is why twelve unrelated screens read as one
product.

**WHAT IS TAKEN:** the constant-chrome / variable-content split, elevation by surface step rather than
shadow, and radius as a statement of kind.
**WHAT IS NOT TAKEN:** its dark canvas, its greens, its compact density, its 1085px cap. Pantara is
paper and ink and always has been.

### ALBUM COLORS — refero style `99be9294-9ab4-4533-8e44-ccc274dc99ab` (opened in full)

> *"the entire canvas shifts hue to celebrate album art… bold, all-caps typography set against a
> monochrome but interchangeable background"*
> *"Refrain from using shadow effects for elevation; elevation is achieved through color contrast and
> direct placement."*

**THE MECHANISM: one ink, against a moving ground.** The canvas colour changes completely from one view
to the next; the type, the grid, the controls, the radius and the ink relationship do not move an inch.
The page is unmistakably one design *because* only one variable is free.

**WHAT IS TAKEN:** the single free variable. A tab may move its ground; it may not move anything else.
**WHAT IS NOT TAKEN:** its 0px radius, its Helvetica, its 137px display, its ghost-only buttons.

### AND THE SYNTHESIS, WHICH IS THE WHOLE OF THIS FILE

> # ⛔ **ONE VARIABLE IS FREE PER TAB: ITS GROUND. EVERYTHING ELSE IS THE SYSTEM.**
>
> *Spotify holds identity by freezing the chrome and letting content carry colour. Album Colors holds it
> by freezing everything except the canvas. Pantara already has the raw material for both — twelve
> domain hues that are the content's colour, one `SURFACE_HUE` per place that is the ground's, paper and
> ink underneath. The system was there; it was never stated, so twenty-two surfaces drifted.*

---

## ② WHAT NEVER VARIES

**A tab agent may not propose changing any of these. If one is wrong, it is wrong everywhere and it goes
to the co-ordinating pass.**

| | the rule | where it lives |
|---|---|---|
| **The ground under everything** | `--color-paper` `#fbf9f7`. A tab's hue tints ROOMS, never the page. | `globals.css` |
| **The ink relationship** | `--color-ink` on paper, `--color-oink` on the dark room. Secondary ink is an OPAQUE blend of the ground with its own ink — never a transparent copy of the primary. A washed-out string cannot be contrast-checked and reads as unfinished. | `globals.css` · `Room.tsx` |
| **Three faces, no fourth** | `--font-display` Archivo for headings and figures at display size · `--font-sans` Inter for everything read · `--font-mono` JetBrains for every figure, code and identifier. | `globals.css` |
| **Elevation is a surface step, never a shadow** | paper → `--color-surface` → `--color-sunk`. Taken from both references, which independently forbid shadow. **There is no `box-shadow` in this product and there will not be one.** | `globals.css` |
| **The twelve domain hues mean one thing** | a field. A job, a venture wall, a market filter, a chart series and a leaderboard row in Protocol Engineering are all `--color-d-pr`. A hue is never spent on decoration. | `palette.ts` |
| **Confirm green means one thing** | both parties ticked. It is never a general success colour and never an accent. | `palette.ts` |
| ⛔ **`solid` fills. `deep` writes.** | A hue's `solid` is for fills, marks and rules. **Text on a `room` ground is that hue's `deep`.** Measured in round one: `solid` on `room` is about 2.2:1 and `deep` on `room` is about 7:1, and the product was doing the first in 3,356 places. Every state now has a `--color-*-deep` for exactly this. | `palette.ts` · `globals.css` |
| **The motion vocabulary** | five named transitions, resolved by name. | `motion.theme.ts` |
| **Correct at rest** | every surface complete before any scroll, hover or observer. Machine-checked. | `walk` |

### ⛔ THE RADIUS GRAMMAR — taken from Spotify, and currently broken

**Radius says what a thing IS. It is not a style choice and it does not vary by tab.**

| radius | what it means | token |
|---|---|---|
| `9999px` | **you can act on this.** Every button, every chip, every pill. Nothing that is not interactive is ever a pill. | `--r-pill` |
| `20px` | **this is a card** — a discrete object you can open. | `--r-card` |
| `14px` | **this is a panel or a row** — a container that holds, rather than an object you take. | `--r-sm` |
| `10px` | **this is a control surface** — an input, a tile, a small well. | `--r-xs` |
| `40px` | **this is a room** — a full band of one colour. | `--r-room` |

⚑ **MEASURED, 2026-09-16, and it is a round-one finding:** `/wire` renders interactive elements at
`8px`, and `/market`, `/premium`, `/wire`, `/money` and `/network` all render one at `99px` — neither is
a platform token. Both are queued for the shared-chrome pass. Every tab agent should report any radius
it finds that is not one of the five above.

---

## ③ WHAT IS FREE — THE FOUR DIMENSIONS A TAB MAY DIFFER IN

**This is the whole licence. A tab that wants to differ in a fifth way proposes it in `notes/<tab>.md`
and the co-ordinating pass decides once, for everybody.**

**1 · ITS GROUND.** Every place owns a `SURFACE_HUE` and that hue is the only colour free to change from
tab to tab. It tints rooms, heads, marks and the rail tile. *Album Colors' single free variable.*

**2 · ITS COMPOSITION AND RHYTHM.** How the surface is laid out — column counts, band order, where the
weight sits, what leads. ⛔ **`BRIEF-4.md` §T still binds here and this is exactly where it binds:**
build from the reference FURTHEST from what this product already looks like, take its composition and
its rhythm, and express it in the tokens above. *§T stops a tab regressing to the house template; it
does not license a tab to leave the system.*

**3 · ITS DENSITY.** The Market is a wall and should feel like one. The Clerk is a document and should
feel like one. Density is a statement about what the tab is for.

**4 · ITS SIGNATURE OBJECT.** One thing on the tab that exists nowhere else and that a member would
recognise from across a room — the brick card's cut corner, the block's dark ground, the dependency
graph's elbows, the Race's rung ladder. ⛔ **A tab with no signature object has not finished its round.**

---

## ④ THE MOTION VOCABULARY, AND WHERE EACH PIECE COMES FROM

**Resolve by NAME from `motion.theme.ts`. Never write a raw duration or easing.** `walk` rule 14 fails
any animation with no source named, so every row below is the answer to "where did this come from".

| token | use it for | source |
|---|---|---|
| `snap` 0.14s | a control answering a touch — chip, filter, toggle, tab | `motion.theme.ts` |
| `ui` 0.26s | a disclosure, a menu, a card state | `motion.theme.ts` |
| `gentle` 0.58s | a room, a graph, a page-level arrival | `motion.theme.ts` |
| `lively` 0.24s | **the two events that are good news only** — a seal landing, a figure the record moved. The one token allowed to overshoot. | `motion.theme.ts` |
| `ambient` 1.9s | perpetual motion: a deadline breathing, a tier's gradient turning | `motion.theme.ts` |

| mechanism | take it from |
|---|---|
| something mounting or unmounting | `motion://examples/react/exit-animation` (MotionScore S) |
| a line, arc or bar drawn end to end | `motion://docs/react/react-svg-animation` — `pathLength` |
| a figure that changed | `AnimateNumber`, `motion://docs/react/react-animate-number` |
| a figure churning to settle on hover | `ScrambleText`, `motion://docs/react/react-scramble-text` |
| anything scrolling forever | `Ticker`, `motion://docs/react/react-ticker` — **never a hand-rolled marquee** |
| a headline or copy block arriving | `motion://ui/react/hero-editorial-stagger` via `components/motion-ui/stagger-reveal` |
| moving between places | `AnimateView`, `motion://docs/react/react-animate-view` |
| many things moving off one clock | `useTime`, `motion://docs/react/react-use-time` — **one driver, never one per element** |
| press feedback | `motion://examples/react/confetti` (MotionScore S) |

⛔ **THE FOUR MOTION RULES, AND THEY ARE ALL LEARNED FROM FAULTS THIS BUILD SHIPPED.**
1. **AT REST IT IS FINISHED.** No element renders a start value. A figure's resting text is its real
   value; a bar's resting width is its real width; a graph's edges are already drawn.
2. **IT MEANS SOMETHING OR IT IS NOT SHIPPED.** Direction carries information: a route change slides the
   way you moved through the rail, a network pulse travels from deliverer to confirmer, a payment lays
   itself along the timeline in the order it arrives. Motion that would read identically reversed is
   decoration.
3. **COUNT IS BOUNDED.** An animation count that scales with data volume is a fault. A MotionScore audit
   found 743 spring-animated lines on one route and 66 bars one import away from animating at once.
4. **NEVER READ GEOMETRY IN A POINTER HANDLER.** `useBoxRect` exists because four files did.

⚑ **AND ON VOLUME:** *"there can be a million interactions"* is about AMBITION. Every animation still
names its condition and earns its place. He asked for clean **and** beautiful and both words bind.

---

## ⑤ THE LANGUAGE OF WORDS

**Every tab's copy obeys these, and `walk` rule 15 machine-checks the first one.**

1. **No line that could appear on any other product.** If it would read the same on a CRM, delete it.
2. **Say the mechanism, not the benefit.** Not *"track your work easily"* — *"nothing counts until both
   of you tick it."*
3. **A figure carries its denominator.** `89` means nothing; `89 · 34 confirmed` does.
4. **A refusal states what is missing.** Never "no data" — *"under three settlements, so there is no
   price."*
5. **An empty state says what fills it and who fills it.**
6. **Second person for what a member does. No first-person plural — there is no "we" in this product.**

---

## ⑥ ONBOARDING — DECIDED ONCE, HERE

⛔ **`BRIEF-9.md` §③ makes this a round-one decision, not a tab decision.** The onboarding TAB then runs
the six lenses over it in rounds two to five like every other tab.

**The design question is a data question: which answers let every OTHER surface do its job on day one?**
Today onboarding asks six questions and the answer to each is used once. That is the fault. Every
question below is justified by naming the surfaces it switches on, and **a question that switches on
nothing is not asked.**

| what is asked | what it switches on, on day one |
|---|---|
| **person or organisation** | the record's kind · the Life card's shape · every matching bar that tests `entityKind` |
| **the fields you work in** | the Market's opening lens · the Workshop's acceptance declaration seed · the Race's breadth axis · which societies are suggested |
| **the fields you BUY in** — *new, and it is the missing half* | the Market's issuer view · designated work in the other direction · the Consensus rows that matter to you |
| **capital band** | society doors that test it · capital bricks · the Network's reachable-capital figure |
| **jurisdiction** | the Clerk's form set · which registry types you may take · regulatory reach |
| **credentials you hold** | gated categories · the portable credential · verification routes |
| **the smallest job worth your week, and the largest you would carry alone** | the acceptance declaration's floor and ceiling, rather than the guess seeded from an empty record |
| **when you need to be paid** — *new* | the payment-timing filter · which open jobs are designated to you at all |
| **how long you can carry work unpaid** | the delivery-window ceiling · the Money exposure figure |
| **one sentence on what you want** | the Analyst's first decomposition, offered rather than waited for |

⛔ **AND THE THING THAT MAKES IT WORTH ANSWERING: EVERY ANSWER PAYS OFF BEFORE THE NEXT QUESTION.**
His illustration was societies suggested on the spot. Generalised: the fields answer shows the three
rooms whose door you already clear; the capital answer shows what it opens and what it does not; the
payment answer shows how many open jobs it just designated to you, counted live. **A question that
cannot show its consequence immediately is moved to where the consequence lives, or cut.**

⛔ **NO PERMISSIVE DEFAULT SURVIVES.** Consent is off until said. That rule is already in the product
and it does not bend for a smoother funnel.

---

## ⑦ HOW A TAB PROPOSES A CHANGE TO THIS FILE

**It writes it in `notes/<tab>.md` under a `## PROPOSED — shared` heading and carries on inside the
current language.** The co-ordinating pass between rounds merges, decides once, and edits this file.
**No tab agent ever opens `SYSTEM-9.md` for writing.** Twenty-two agents appending to one file is the
clobber the ownership rule exists to prevent.
