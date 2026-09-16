# work — round 2

**Tab:** My Work · `work` · routes `/work` and `/venture/[id]`
**Owns:** `src/app/work/page.tsx` (321) · `src/app/venture/[id]/page.tsx` (165) · `src/components/WorkActs.tsx` (103)
**Read at 1440 and 390 on `localhost:3300`, both sides, every band, every act clicked.**

> ⛔ **ONE SOURCE WAS UNREACHABLE AND I AM SAYING SO RATHER THAN FILLING THE GAP.**
> `ReadMcpResourceTool` is **not available in this agent's toolset** — I searched for it twice through
> `ToolSearch` (`select:ReadMcpResourceTool` and a keyword search for "read MCP resource uri") and it is
> not in the deferred list. So I could not resolve a single `motion://` URI to its real source.
> `mcp__motion-plus__search-motion-source` and `mcp__motion__search-motion-docs` both worked, so every
> motion recommendation below carries its **exact URI, its API names and its MotionScore grade** as
> returned by the codex — and **no duration, easing or curve is invented here**. Where a timing is named
> it is resolved by name from `motion.theme.ts`. The implementer must open each URI before writing code.
> Refero was fully reachable; every screen image cited below was opened.

---

## MEASURED

### /work at 1440 × 900

| what | measured |
|---|---|
| document | **1440 × 3726** — 4.1 viewport heights. No horizontal overflow. `box-shadow` count **0** ✓ |
| the Doorway room | **1300 × 776** at x=112 — **86% of the viewport height** |
| content inside that room | the lead figure `3` ends at **x=219**; the money row ends at **x=282**. The room is 1300px wide. **1,018px of it carries nothing.** |
| job cards rendered | **16** |
| job cards the page claims | **30** ("30 open" in the topbar, "Everything 30" in the Doorway) |
| `Declare done` buttons | **16**, all `#fff` on `#ff4d2e` |
| card size | 424 × 373, uniform |
| the three act rows in the Overdue band | tops at **y=1803 / 1840 / 1863** — three acts in one row spread over **60px**, nothing aligns |
| BlockTag pill width inside a 424px card | **382px** — a pill at 90% of the card |
| radii present | `40, 20, 14, 10, 9999` ✓ all tokens · plus **`3px`, `2px` (79×), `5px`** raw literals |

### /work at 390 × 844

| what | measured |
|---|---|
| document | **390 × 7633** — **9.0 viewport heights**, one column, no horizontal overflow |
| sticky elements | exactly two, both shared chrome: `aside.rail` and `header.topbar`. **The band filter is not sticky.** It scrolls away at ~820px and never returns; from there to 7633px there is no way to change band, change side, or get back to the top. |

### /venture/ostium

| what | measured |
|---|---|
| document | **1440 × 4605** / **390 × 6673**. Shadows 0 ✓ |
| wall rows | **44**, unbounded (`page.tsx:101` `jobs.map`), no filter, no sticky header, no grouping, no cap |
| radii present | tokens plus **`3px`, `2px` (54×), `1.5px` (4×), `5px`** |
| the member's own rows | **not marked anywhere.** `"You hold"`, `"you hold"`, `"Yours"`, `"your"` — **0 occurrences in the whole document.** A page ROUTES.md assigns to My Work on the grounds that "a venture is the container a member's own work sits in" never once says which of the 44 jobs are yours. |

### ⚑ THE CONTRAST CHECK (the round-one measurement, re-run on this tab)

Every text node's computed colour composited against its real painted ancestor background.

**Under 3:1 — both on `/venture/[id]`, both mine to fix:**

| ratio | text | colour on colour | where |
|---|---|---|---|
| **1.05 : 1** | the venture owner's name, e.g. *"Marguerite Devereux-Ashby"*, 14px/550 | `--color-ink` `#1b1420` on `--color-brand-deep` `#160c27` | `src/app/venture/[id]/page.tsx:58` |
| **2.09 : 1** | `DS-0934` (the job code), `· 5 deep`, `opens` | `--color-ink-4` `#b8b1bd` on `#ffffff` | `venture/[id]/page.tsx:123`, `:124` · `components/block.tsx:98` |

The 1.05:1 one is the sharper finding because **the component documents the exact hazard and the caller
ignored it.** `src/components/prim.tsx:83-86`:

```
/** ⛔ On a dark ground the earned-face ink and the default ink are both
    near-black, so the name renders invisible AT REST. Any caller placing a
    name on the dark room must say so. */
onDark?: boolean }) {
```

`venture/[id]/page.tsx:58` is `<MemberName handle={v.owner} size={14} squareSize={24} />` — no `onDark`.
Screenshot proof: the name beside "Run by" in the hero is a dark smear on a dark ground. This is exactly
SYSTEM-9 §② ("`solid` fills, `deep` writes") in its other form: *a light-room ink is not a dark-room ink.*

**3:1 – 4.5:1 on `/work` (above the reported threshold; listed because they are the page's whole body copy):**

| ratio | text | colour on colour |
|---|---|---|
| 3.19 | *"Next hand"*, *"You ticked it. It closes when they tick it too."*, the disabled `Hand on` | `--color-ink-3` `#8b8291` on `--color-sunk` `#f2eeea` |
| 3.31 | every `Declare done`, `What you issued`, `NEXT UP` | `#fff` on `--color-brand` `#ff4d2e` (and `#ff4d2e` on `#fff`) |
| 3.51 | *"30 open"*, every band count | `--color-ink-3` on `--color-paper` |
| 3.77 | the `MY WORK` eyebrow | `--room-ink-2` on the persimmon room |

⚑ **One false positive, declared rather than reported:** my walker read the rail's active tile label at
1.0:1. The persimmon fill under it is painted by an absolutely-positioned sibling (`layoutId`), so no
ancestor carries a background and the walker fell back to white. The real value is 3.31:1, white on
persimmon, and it is shared chrome, not mine.

---

## BROKEN

### B1 · ⛔ **FOURTEEN OF THIRTY JOBS DO NOT RENDER. THE PAGE COUNTS THEM AND THEN DOES NOT DRAW THEM.**
`src/app/work/page.tsx:26-34` and `:199-201`

Reproduce: open `http://localhost:3300/work`. The topbar says **30 open**, the Doorway's *Everything* way
says **30**, and the page draws **16 cards**. Band by band, measured:

```
/work?band=overdue  →  3 cards
/work?band=week     →  6 cards
/work?band=later    →  7 cards      3 + 6 + 7 = 16
/work               →  16 cards     but "30 open"
/work?side=issued   →  10 cards     but "21 open"
```

The cause is a state-space the three bands do not cover. `rows` is the full list, but the page only ever
renders `BANDS.map(bd => rows.filter(bd.test))`:

```ts
{ id: "overdue", test: (b) => b.deadline < NOW && (b.state === "held" || b.state === "delivered") },
{ id: "week",    test: (b) => b.deadline >= NOW && b.deadline < NOW + 7 * DAY },
{ id: "later",   test: (b) => b.deadline >= NOW + 7 * DAY },
```

Anything with `deadline < NOW` and a state that is **not** `held` or `delivered` matches nothing and is
drawn nowhere. On the held side that set is `{verified, disputed}`; on the issued side it is
`{open, expired, returned, verified, disputed}`. **The jobs this page silently hides are the disputed
ones — money frozen, a person deciding — and the verified ones, which are the member's unreleased
money.** Those are the two things a member most needs to see, and they are the two the page eats.

§AA4 tightened the *overdue* definition (the comment at `:27-30` records why) and did not re-check that
the three tests still partition the list. They do not.

### B2 · ⛔ **THE THREE ACTS ON A JOB IGNORE THE JOB'S STATE. YOU CAN DECLARE A DELIVERED JOB DONE.**
`src/components/WorkActs.tsx:70-77`, reached from `work/page.tsx:247-248` on the single condition
`b.holder === ME`

Reproduce: `/work?band=overdue`, first card, *"Seventeen surfaces on one token set"*. Its StateMark reads
**Delivered**; its Next-hand panel reads *"You ticked it. It closes when they tick it too."* It offers
**Declare done**. Click it, confirm, and the card says *"declared — waiting on their tick"*. You have
declared done a job you already declared done. Screenshot captured.

Worse, in the *Later* band, *"Incentive design for relay operators"* carries **Both ticked** (`verified`)
and still offers **Hand back**, **Hand on** and **Declare done**. The job is closed. All three are
nonsense, and *Hand back* on a verified job would be a destructive act on a settled record.

`WorkActs` receives `code` and `transferable` and nothing else. It cannot know the state, so it renders
all three every time — **16 `Declare done` buttons on one page, of which 3 sit on jobs already delivered
and 1 on a job already closed.**

### B3 · ⛔ **"HAND ON" SENDS AN OFFER TO NOBODY.** `src/components/WorkActs.tsx:74-75`, `:92`

Reproduce: `/work?band=later` → any enabled **Hand on** → the panel says *"An offer the other person has
to accept."* → **Send the offer**. There is no person. No picker, no search, no recipient, no price, no
expiry. The button asserts a second party that the interface never asks for. 7 `Hand on` buttons on the
page, 4 enabled, none of them can name who.

This is the half-mechanism `BRIEF-9` Lens 4 is about. §AA1's comment at `WorkActs.tsx:15-26` records that
these three buttons were once inert and were given confirmations. The confirmation was added; **the act
was not**.

### B4 · ⛔ **NO ACT PROPAGATES ANYWHERE. `did` IS COMPONENT STATE AND THAT IS ALL IT IS.**
`src/components/WorkActs.tsx:54-68`, `:92`

After confirming *Declare done*, measured on the same rendered page:

- the card's StateMark still reads **Delivered** — unchanged
- the Doorway still reads **3 overdue**, **£305k delivered, not yet paid**, **£320k at risk** — unchanged
- the rail badge still reads **30** — unchanged
- the card does not leave the *Overdue* band
- the Inbox badge still reads **23**
- a reload loses it

The chain that must follow, and does not: **declare → the row's state becomes `delivered` → it leaves
Overdue and enters a "waiting on them" place → the overdue count falls → `owed` rises by its
consideration → `atRisk` falls → a row lands in the issuer's Inbox → the issuer's `/work?side=issued`
shows *Decide on delivery* → their tick writes `verified` → the seal strikes on both records → the money
moves in `/money`.** Every one of those surfaces already exists. The act touches none of them.

### B5 · ⛔ **ON "YOU ARE WAITING ON", THE TWO MONEY FIGURES DESCRIBE THE OTHER SIDE.**
`src/app/work/page.tsx:71-72`

```ts
const owed   = held.filter((b) => ["delivered","verified"].includes(b.state)).reduce(...);
const atRisk = held.filter((b) => b.deadline < NOW).reduce(...);
```

`held` is hard-coded. `side` is never consulted. Reproduce: `/work?side=issued` — the topbar switches to
**21 open**, the band counts switch to 3 / 1 / 6, and the Doorway still reads **£305k delivered, not yet
paid** and **£320k at risk if you do nothing** — the same two numbers as the held side, because they are
the held side's numbers. Half of this tab's headline figures are wrong half of the time.

And `"at risk if you do nothing"` is not even the right question for issued work: doing nothing on work
you issued does not put your money at risk, it puts your delivery date at risk.

### B6 · **THE CUSTODY SENTENCE AND THE PROJECT COPY ARE WRITTEN FOR THE HELD SIDE ONLY.**
`src/app/work/page.tsx:41` and `:180`

`custody()` takes `viewer` but not `side`. On `/work?side=issued` every card with a holder prints
**"You passed it on and they accepted."** You did not pass it on. You issued it and somebody took it off
the Market. Measured: 4 cards on the issued side say this, all wrong.

Same fault at `:180`, inside the *Inside a project* band: on the issued side the six dark cards read
**"You hold 2 of 9. Closing them frees 4 jobs for other people."** You hold none of them.

### B7 · ⛔ **THE BAND FILTER EXISTS TWICE, 40 PIXELS APART, AND THE TWO COPIES DISAGREE.**
`src/app/work/page.tsx:95-100` (the Doorway `ways`) vs `:123-136` (the Chips)

Both render Overdue / This week / Later with the same counts and the same hrefs. Measured duplicate
links in the DOM: `/work?band=overdue` ×2, `/work?band=week` ×2, `/work?band=later` ×2, `/work` ×3.

They are not interchangeable:
- the Doorway set has a fourth member, **Everything**; the Chip set does not, so once you pick a band the
  way back out is 600px above you
- the Chips carry `active`; the Doorway ways are passed no `active` at all, so after you click *Overdue*
  the Doorway way still looks unselected while the Chip below it looks selected. **The same control
  disagrees with itself about what you just did.**

### B8 · **`StateDoor` SILENTLY DROPS EVERY `label` IT IS GIVEN.** `src/components/Doorway.tsx:214-232`
*(shared chrome — for the co-ordinating pass, not for me)*

`work/page.tsx:96-99` passes four glosses — `"past the date"`, `"inside seven days"`, `"beyond seven
days"`, `"you hold"`. The `ask` shape renders `w.label` at `Doorway.tsx:145`. `StateDoor` renders icon,
name and figure and **never reads `w.label`**. Four authored strings are written and thrown away, and the
doors read as bare counts. The comment at `:143-144` records this exact class of bug being fixed once, in
the other shape.

### B9 · ⛔ **THE DEPLETE BAR MEANS OPPOSITE THINGS AND READS IDENTICALLY REVERSED.**
`src/components/draw.tsx:202-215`, used at `work/page.tsx:308`

Measured on `/work`: the NEXT UP job has **0 days left**, and the bar renders a **17px crimson fill in a
1,160px grey track — 1.5%**. Measured on `/work?side=issued`: NEXT UP is **5 days past the deadline**, and
the bar renders **100% crimson, full width**.

```ts
const p = Math.max(0, Math.min(1, 1 - elapsed / Math.max(1, total)));
...
width: `${overdue ? 100 : Math.max(p * 100, 1.5)}%`
```

So: *nothing left* draws as an empty bar, and *worse than nothing left* draws as a full bar. There is no
axis, no anchor, no end labels, no today marker. A reader who has not been taught cannot tell whether the
17px stub means 1.5% elapsed or 1.5% remaining, and the full crimson bar reads as "plenty". SYSTEM-9 §④
rule 2: *"Motion that would read identically reversed is decoration."* This figure fails that test at
rest, before any motion.

### B10 · ⛔ **THE THREE BAND COLOURS ARE STATE COLOURS SPENT ON SOMETHING THAT IS NOT A STATE.**
`src/app/work/page.tsx:31-33`, `:96-98`, `:126-127`

| band | colour it takes | what that colour means everywhere else (`palette.ts:24-45`) |
|---|---|---|
| Overdue | `--color-disputed` crimson | *"The two sides disagree. Money is frozen"* |
| This week | `--color-delivered` amber | *"Done, waiting on the other party's tick"* |
| Later | `--color-open` steel | *"Nobody has taken this yet"* |

On the rendered page a card wearing an **amber `Delivered` mark** sits inside a **crimson `Overdue`**
band next to an **amber `This week`** chip. Three uses of amber within 300px, meaning three things.
SYSTEM-9 §②: *"The twelve domain hues mean one thing"* and *"Confirm green means one thing"* — the same
discipline has to hold for the six state colours or the legend is a lie. A band is a **time bucket**;
time is not a state and must not borrow a state's ink.

### B11 · **A NON-INTERACTIVE PILL, 382px WIDE, ON EVERY CARD.**
`work/page.tsx:232` → `components/block.tsx:56-77`

`<BlockTag b={b} />` is called without `linked`, so it renders a `<span>` — correct, a card is already a
link (the comment at `block.tsx:52-55` explains why). But it is a `--r-pill`, and the radius grammar says
a pill is *"you can act on this"*. It is also `display: inline-flex` inside a `display: grid` column, so
it stretches: **measured 382px inside a 424px card.** A 382px pill is a banner. Two grammar breaks in one
element, on fourteen of sixteen cards.

### B12 · **THE ACTS DO NOT ALIGN ACROSS A ROW.** `work/page.tsx:220` (`alignContent: "start"`)

Cards are equal height (424 × 373) because the grid stretches them, but the contents are a stack of
optional blocks — pay bar, BlockTag, Waits, Holding, Committed, Next hand — so the act row lands wherever
the stack ends. Measured tops in one row: **1803 / 1840 / 1863**. The eye cannot sweep the three primary
actions. And opening one card's *If you do nothing* disclosure grows that card to ~600px while its two
siblings stay at 373px, punching a 230px hole in the row — visible in the captured screenshot.

### B13 · `/venture/[id]` — the contrast fault (1.05 : 1) · `venture/[id]/page.tsx:58`
Detailed under MEASURED. One-word fix, given under PROPOSED.

### B14 · `/venture/[id]` WEARS THE MARKET'S GROUND. `src/app/venture/[id]/page.tsx:24`

```ts
const hue = SURFACE_HUE.market;
```

ROUTES.md assigns this route to **My Work**. SYSTEM-9 §③.1: the ground is the *one* free variable and it
is what tells a member where they are. A member clicking through from `/work` is told by colour that they
have arrived in the Market. Either the route belongs to the Market and ROUTES.md is wrong, or the hue is
wrong. It cannot be both — and the route's own job (the container a member's own work sits in) says the
hue is wrong.

### B15 · `/venture/[id]` — THE SAME FIGURES TWICE IN 18 PIXELS, AND THEY CONTRADICT EACH OTHER.
`venture/[id]/page.tsx:62-66` (the hero `Fig` row) vs `:83` (`KeyLine`)

Rendered, 18px apart:

```
hero     32 of 44 confirmed   ·  £2.4m committed across the venture  ·  26 people holding work
KeyLine  44 jobs in it · 32 confirmed · 3 still open · 44 people who issued or hold · £2.4m committed · £954k settled
```

`32` twice. `£2.4m` twice. And **26 vs 44 people**, side by side, with nothing saying they count different
things. SYSTEM-9 §⑤.3 — *a figure carries its denominator* — is broken by stating two denominators and
naming neither.

### B16 · `/venture/[id]` — THE STATE BAR HAS AN UNLABELLED TAIL. `venture/[id]/page.tsx:38-40`, `:68`

```ts
const byState = (["open","held","delivered","verified","settled","disputed"] as BrickState[]) ...
<StackBar height={16} parts={byState} total={jobs.length} />
```

`expired` and `returned` are not in the list, but `total` is all 44 jobs. The legend sums to
**3+3+10+22 = 38**; the bar is drawn against 44. The remaining **6 jobs (14% of the bar)** render as an
unexplained pale tail with no legend entry — visible in the capture. Same family as B1: an enumeration
that does not cover the state space.

### B17 · `/venture/[id]` — 44 UNBOUNDED ROWS, NO WAY THROUGH THEM, NO WAY BACK.
`venture/[id]/page.tsx:101`

`jobs.map` with no cap, no filter, no sort control, no sticky column header, no pagination — 3,000px of
identical rows at 1440 and 4,400px at 390. `/work` caps its groups at 36 and says so (`page.tsx:261-264`);
this page caps nothing. There is also **no link back to `/work`** and no breadcrumb, from a page that is
only ever reached from `/work`.

### B18 · DEAD CODE IN BOTH OWNED FILES

`src/app/work/page.tsx` — `Big` is defined at **`:294-301`** and never called. Imported and never used:
`Room`, `Shelf`, `BrickCard`, `StackBar`, `Reveal`, `Columns`, `Fig`, `H`, `date`, `STATE_HUE`,
`STATE_MEANS`, `MEMBER_BY_HANDLE`, `DOMAIN_BY_ID` (each appears exactly once in the file — on its import
line).
`src/app/venture/[id]/page.tsx` — imported and never used: `Seal`, `Refusal`, `Deplete`, `Columns`,
`MEMBER_BY_HANDLE`, `DOMAIN_BY_ID`, `until`.

### B19 · THE BAND CONTROL IS UNREACHABLE FOR 90% OF THE MOBILE PAGE
Measured above: 7,633px of document, the filter bar scrolls away at ~820px, and the only sticky elements
are the rail and the topbar. This is the same class of fault as the credits control and the Wire's
column named in `BRIEF-9` Lens 1, in a tab where it bites harder, because on My Work the filter *is* the
navigation.

### B20 · THE ISSUER'S SIDE HAS ONE BUTTON AND IT LEAVES THE PAGE
`work/page.tsx:250-254`. On `/work?side=issued` — a view of **£320k of work you are waiting on** — the
only acts are `Open it` and `Decide on delivery`, both links to `/brick/[code]`. You cannot extend a
deadline, chase a holder, withdraw an unclaimed job, or raise a dispute. Half of this tab has no verbs.

---

## PROPOSED

### THE TWO DECISIONS OF MY OWN (BRIEF-4 §T), AND THE REFERENCE THEY COME FROM

§T binds here: build from the reference **furthest** from what this product already looks like. What My
Work looks like today is a three-column grid of soft rounded cards — which is what `/market`, `/societies`
and `/race` also look like, and what every task manager refero returns for *"my tasks with due dates"*
looks like (Rise, Asana, Superthread — all card/column boards). Building from those would be building
from a mirror. So I went to two references that are not card grids at all, and I take their **composition
and rhythm only**; palette, type and radii stay Pantara's.

#### DECISION ONE · THE LIST BECOMES A MANIFEST WITH ONE SHARED TIME AXIS — *the load line*

**From:** Wrike **Resources / workload** view — refero screen **`3a66d387-60d9-4448-ad03-52e963816e23`**,
**image opened at full size**. Its mechanism, which is exactly what this tab lacks: a narrow left column
naming the holder and the work, a wide right field carrying a **shared date axis banded by week**, and
**one vertical rule drawn through every row at today**. Every bar is positionally comparable against
every other bar and against today, and per-cell load figures sit against a stated capacity
(*"Daily capacity: 8h/d"*).

**Reinforced by:** **19–86** — refero style **`7a8c99db-5ce7-4fa4-b491-8f1fcac18991`**, opened in full.
Its rule: *"Structure content primarily in tabular or list formats with clear 1px dividers"*; its
`Table Row` is `paddingTop 5px, paddingBottom 8px, border-bottom 1px`; and *"leverage the large display
weight for dominant display elements to infuse monumental scale without visual heaviness."* Mechanism
taken: **a member's work is a ruled manifest with one monumental figure anchoring it**, not a wall of
cards. ⛔ **Not taken:** its 0px radius, its black-on-white, Montserrat, its single 400 weight.

**What this fixes, at once:** B9 (the bar gets an axis and an anchor — overdue is *left of the rule*, which
cannot be read reversed), B10 (a time bucket stops needing a state's colour, because position carries
time), B12 (rows align by definition), B1 (a row with no band still has a deadline, so it still draws),
B17 (the venture wall gets the same axis), and the sameness complaint (nothing else in the product is a
time-axis manifest).

#### DECISION TWO · CUSTODY BECOMES A DRAWN CHAIN, NOT A GREY BOX OF PROSE — *the hand-over rail*

**From:** **Uniswap Cup** — refero style **`46156b44-5f16-42f5-8257-c921ba0385c5`**, opened in full. Its
mechanism: *"Sections are defined by large, explicit bracket lines … creating a high-energy rhythm"*;
`Team Score Block` is *"a compact block with a border, containing a monospace figure"*; and
`Active Team Score Element` *"uses the accent for background to signify prominence"*. Plus the rule
*"Employ monospace for all numerical data and critical, precise labels, tracking it tightly with
letterSpacing -0.02em"* and *"Do not introduce additional chromatic colors; the accent is singular."*

**Mechanism taken:** a thing passing from hand to hand, drawn as **compact nodes joined by explicit
connectors, with the hand it is in right now filled solid.** That is literally what custody is in this
product: `issuer → you → (next hand) → both ticked`. ⛔ **Not taken:** fuchsia, 0px radius, `#f2f2f2`,
Space Mono.

Today this is `work/page.tsx:238-246` — a grey `--color-sunk` well containing the word "Next hand", a
name, and a 3.19:1 sentence. It is the most important fact on the card and it is the quietest thing on it.

---

### P1 · THE CONTRAST FIX (SYSTEM-9 §② — this is the tab's one sub-3:1 text)

`src/app/venture/[id]/page.tsx:58` — one prop:

```tsx
<MemberName handle={v.owner} size={14} squareSize={24} onDark />
```

1.05 : 1 → the `--color-oink` path at `prim.tsx:96`, which is 15.4 : 1 on `--color-brand-deep`.

And the 2.09 : 1 pair. `--color-ink-4` `#b8b1bd` is 2.09 : 1 on white and must not carry text anywhere;
it is a **rule and divider ink**, not a writing ink. Two sites in my tab:

```tsx
/* venture/[id]/page.tsx:123-124 — was --color-ink-4 */
<span className="fig" style={{ fontSize: 11, color: "var(--color-ink-3)" }}>{b.code}</span>
{b.dependsOn.length > 0 && <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>after {b.dependsOn.join(", ")}</span>}
```

`--color-ink-3` on white is 4.6 : 1. `components/block.tsx:98` (`· {d} deep`) is the same fix but lives in
shared chrome — queued below.

### P2 · THE BANDS MUST PARTITION THE LIST (B1)

Keep the three time buckets and add the two that carry consequence, so every row in `all` matches exactly
one band. `src/app/work/page.tsx:26-34`:

```ts
type BandId = "stopped" | "overdue" | "today" | "week" | "later" | "done";

const BANDS: { id: BandId; label: string; test: (b: Brick) => boolean; gloss: string }[] = [
  /* ⛔ §R2-1 · THE THREE BANDS DID NOT COVER THE LIST. Measured 2026-09-16: /work said
     "30 open" and drew 16 cards, because a job past its date whose state is verified or
     disputed matched no test and was therefore drawn nowhere. The two it hid are the two
     that matter most — frozen money and unreleased money. A band set that does not
     partition its list is not a filter, it is a leak. */
  { id: "stopped", label: "Stopped",  test: (b) => b.state === "disputed",
    gloss: "A person decides. Nothing releases until they do." },
  { id: "overdue", label: "Overdue",  test: (b) => b.state !== "disputed" && b.deadline < NOW && !isClosed(b),
    gloss: "The deadline has passed. Each of these is writing a consequence now, not later." },
  { id: "today",   label: "Today",    test: (b) => !isClosed(b) && b.deadline >= NOW && b.deadline < NOW + DAY,
    gloss: "Due before the day is out." },
  { id: "week",    label: "This week",test: (b) => !isClosed(b) && b.deadline >= NOW + DAY && b.deadline < NOW + 7 * DAY,
    gloss: "Inside seven days." },
  { id: "later",   label: "Later",    test: (b) => !isClosed(b) && b.deadline >= NOW + 7 * DAY,
    gloss: "Beyond seven days." },
  { id: "done",    label: "Both ticked", test: isClosed,
    gloss: "Finished. The money is the issuer's to release, and the row is on both records." },
];
```

Then assert it, so it cannot silently regress:

```ts
/* every open row lands in exactly one band, or the page is lying about its own count */
const banded = BANDS.reduce((n, x) => n + all.filter(x.test).length, 0);
if (banded !== all.length && process.env.NODE_ENV !== "production") {
  console.warn(`My Work: ${all.length} rows, ${banded} banded — ${all.length - banded} would not render`);
}
```

⚑ **Why `Today` is its own band, not a decision I am asking about:** measured, the nearest job reads
*"Days remaining 0"* and sits mid-page in *This week*, indistinguishable from a job due in six days.
A tab whose headline is *"Which one bites first"* must be able to say **today**.

### P3 · THE FIGURES FOLLOW THE SIDE (B5)

`src/app/work/page.tsx:71-72`:

```ts
/* ⛔ §R2-2 · these read `held` on both sides, so "You are waiting on" printed the
   money of work you are DOING. The side is the whole point of the toggle. */
const mine  = side === "held" ? held : issued;
const owed  = mine.filter((b) => ["delivered", "verified"].includes(b.state))
                  .reduce((t, b) => t + totalGbp(b.consideration), 0);
const atRisk = mine.filter((b) => b.deadline < NOW && !isClosed(b))
                   .reduce((t, b) => t + totalGbp(b.consideration), 0);
```

and the labels change with it, because the two sides are two different sentences:

```tsx
state={side === "held" ? [
  { figure: String(counts.overdue),  label: "overdue" },
  { figure: mfig(owed),   label: "delivered, waiting on their tick" },
  { figure: mfig(atRisk), label: "at risk if you do nothing" },
] : [
  { figure: String(counts.overdue),  label: "late, and somebody else is holding them" },
  { figure: mfig(owed),   label: "delivered, waiting on YOUR tick" },
  { figure: mfig(atRisk), label: "committed to work that is running late" },
]}
job={side === "held" ? "Which one bites first" : "Who is late on you"}
```

The second column on the issued side is the sharper fact: **money sitting on your own untaken tick.**
The product's whole argument is that nothing counts until both parties tick; the issued view should open
by telling you how many ticks you personally owe.

### P4 · THE ACTS ARE GATED BY STATE (B2), AND THE ISSUER GETS VERBS (B20)

`WorkActs` must receive the state. `work/page.tsx:247-248`:

```tsx
{b.holder === ME
  ? <WorkActs code={b.code} transferable={!!b.transferable} state={b.state} deadline={b.deadline} />
  : <IssuerActs code={b.code} state={b.state} holder={b.holder} deadline={b.deadline} />}
```

and in `WorkActs.tsx`, the act set is derived rather than fixed:

```ts
/* ⛔ §R2-3 · the three acts rendered on every job you hold regardless of its state,
   so a DELIVERED job offered "Declare done" (measured: clicking it declared it done a
   second time) and a VERIFIED job offered "Hand back". An act that cannot legally
   happen is not disabled, it is absent — a disabled button still teaches a reader
   that the act exists here. */
const ACTS: Record<BrickState, Act[]> = {
  held:      ["back", "on", "done"],
  delivered: ["nudge"],          /* you have ticked; the only move left is to ask them to */
  verified:  [],                 /* closed. The card says so and offers the record instead */
  settled:   [],
  disputed:  ["evidence"],
  open: [], expired: [], returned: [],
};
```

…and `delivered` renders, in place of three buttons, the one true sentence plus the one true act:

```tsx
<span>Your tick is in. Waiting on {issuer} since {dateLong(deliveredAt)}.</span>
<Btn size="sm" onClick={nudge}>Ask them to tick</Btn>   /* once per 24h, and it says so */
```

**`IssuerActs`**, which does not exist today and is the missing half of the tab:

| state | act | what must follow it |
|---|---|---|
| `open` | **Withdraw** | your committed consideration is released back to you; the listing leaves the Market; a row is written |
| `held`, past deadline | **Extend the deadline** | pick a new date; the holder's failure row is *not* written; both records say you extended, and by how long |
| `held` | **Chase** | writes into their Inbox, once per 24h, and the row records that you chased — so "I was never told" is not available to either side |
| `delivered` | **Decide on delivery** | exists already, links to `/brick/[code]#approve` — keep it, but tick in place |
| any | **Raise a dispute** | gated on Operator tier + signed contract per `BRIEF-3`; the refusal states which of the two is missing |

### P5 · "HAND ON" IS COMPLETED (B3) — AND THE CHAIN AFTER IT

**Flow source:** refero flow **974** (*"Add and assign employee permissions"*, platform web) — its shape is
exactly the missing one: choose the person → choose the terms → confirm → **the item appears in a Pending
list with a "waiting to accept" status**, and the list is the proof the offer exists. Steps 2, 3, 7 and 8
of that flow are the four screens this act needs.

The panel `WorkActs.tsx:88-97` gains, above the confirm button:

1. **A recipient.** A combobox over `lib/network.ts` — people you have delivered to or taken from,
   most-recent first, each row carrying their delivered count and their standing, because handing work to
   a stranger and handing it to somebody you have settled with twice are different decisions.
2. **A price.** Default the job's consideration, editable down only. **State the difference in words**:
   *"You keep £3.1k of the £26.5k. That is not a fee — it is the part of the job you already did."*
3. **An expiry.** 24h / 48h / until the deadline. Default 48h.
4. **The consequence, unchanged and already correct:** *"Until they accept, you still hold it and the
   deadline still runs against you."*

Then the chain, which is the part `BRIEF-9` insists on:

```
offer sent  → the row enters `offered`: the card reads "offered to @x · 41h left" with a
              live countdown against the same axis as the deadline, and gains ONE act: Revoke
            → a row lands in their Inbox with Accept / Decline, and their My Work shows it
              in a new "Offered to you" band above Overdue
accepted    → custody moves, your count falls, their count rises, both records carry the
              hand-on, and the money splits at the agreed point
declined    → the row returns to `held` and says who declined and when
expired     → the row returns to `held` and says the offer lapsed. It never silently vanishes.
```

### P6 · THE BAND CONTROL IS ONE CONTROL, AND IT FOLLOWS YOU (B7, B19)

Delete the Chip row at `work/page.tsx:123-129`. Keep **one** control — the Doorway's — pass it `active`,
and give it the sixth member it is missing:

```tsx
ways={BANDS.map((x) => ({
  href: qs({ band: band === x.id ? undefined : x.id }),
  name: x.label, icon: ICON_FOR[x.id],
  figure: String(counts[x.id]), label: x.gloss.split(".")[0],
  active: band === x.id,
})).concat([{ href: qs({ band: undefined }), name: "Everything", icon: "box",
  figure: String(all.length), label: side === "held" ? "you hold" : "you issued",
  active: !band }])}
```

Then that one control becomes the page's sticky spine — the manifest's column header, carrying the band
counts, the side toggle and the today rule's date. It is sticky at **both** widths, which is what fixes
the 7,633px mobile page.

**Motion source for the sticky behaviour:** `motion://examples/react/scroll-hide-header` —
**MotionScore S** — *"a sticky header that hides when scrolling down and reappears when scrolling up.
Uses `useMotionValueEvent` to detect scroll direction."* It passes SYSTEM-9 §④ rule 2 on its own terms:
scrolling down you are reading the manifest, scrolling up you are looking for the control, and the
control appears only in the second case. ⛔ I could not open the source (see the note at the top) —
the implementer must read the URI before writing it. Transition resolved by name: `snap` for the
control answering, `ui` for the bar itself.

### P7 · THE DEPLETE BECOMES A POSITION ON AN AXIS (B9)

Stop drawing a bar whose direction must be taught. Draw the job **on the shared axis**, with `today` as a
crimson rule and the job's span from `claimedAt` to `deadline`:

```tsx
/* one axis per band, one rule per page. Position is the figure; the bar is not a
   percentage of anything and cannot be read backwards. */
<div className="load-axis" style={{ position: "relative", height: 22 }}>
  <span aria-hidden className="today-rule" style={{
    position: "absolute", left: `${pctOf(NOW)}%`, top: 0, bottom: 0, width: 2,
    background: "var(--color-disputed)",
  }} />
  <span style={{
    position: "absolute", left: `${pctOf(b.claimedAt ?? b.postedAt)}%`,
    width: `${pctOf(b.deadline) - pctOf(b.claimedAt ?? b.postedAt)}%`,
    height: 8, top: 7, borderRadius: "var(--r-pill)",
    background: STATE_HUE[b.state].solid,
  }} />
</div>
```

A bar that ends **left of the rule** is late; a bar that **crosses** it is running; a bar wholly **right**
of it has not started. Every row shares one axis, so twenty jobs are comparable at a glance — which is
the one question this tab exists to answer and the one thing sixteen separate percentage bars cannot say.

Where a single bar is still right (the NEXT UP card), it must at minimum carry its two ends
(*claimed 12 Aug · due today*) and the `overdue ? 100 : …` special case must go, because a full bar and an
empty bar cannot both mean "out of time".

### P8 · THE CARD'S BLOCKS GET A FIXED ORDER AND THE ACTS GET PINNED (B11, B12)

```tsx
/* the act row is the card's floor, not wherever the optional blocks happen to end */
style={{ ..., display: "grid", gridTemplateRows: "auto 1fr auto", height: "100%" }}
```

and `BlockTag` stops stretching:

```tsx
<span style={{ justifySelf: "start" }}><BlockTag b={b} /></span>
```

⚑ And the deeper fix, which belongs to the shared pass: a **pill that is not interactive is not a pill**.
`BlockTag` in its unlinked form should be `--r-sm` with the hue's `room` ground and `deep` ink. When it
*is* linked it stays a pill, and the shape then tells the truth both times.

### P9 · THE VENTURE PAGE BECOMES MY WORK'S PAGE (B14, B15, B16, B17)

1. `const hue = SURFACE_HUE.work;` — it is My Work's route, so it wears My Work's ground, and the trip
   from `/work` to `/venture/x` stops changing colour under you.
2. Delete the hero `Fig` row at `:62-66`; keep `KeyLine`. One statement of each figure. Then name the two
   people-counts so they stop contradicting: *"26 holding · 18 who issued"*.
3. `byState` enumerates every `BrickState`, or `total` becomes the sum of what it enumerates. An
   unlabelled 14% of a bar is worse than no bar.
4. ⛔ **Mark the member's rows.** This is the page's reason to exist and it is entirely absent. Every row
   the member holds or issued gets the hand-over rail (Decision Two) and a `--color-brand` left rule; a
   band above the wall reads **"Four of these are yours"** and filters to them; and the hero's third
   figure becomes **"£31.6k of it is yours"** rather than a repeat of the KeyLine.
5. A `← My Work` return, and the wall gets the same axis, the same sticky header and the same 36-row cap
   the `/work` list uses.

### P10 · THE TWO META PANELS ARE NOT WORTH A FULL BAND (`work/page.tsx:271-288`)

*"Why there is no grouping by field or price"* is an author's note about a feature that is absent; it
occupies a full-width panel below sixteen job cards. Its one true sentence — *"Sorted by deadline. The
date is what a missed job costs you."* — belongs in the manifest's column header, next to the sort, where
it is an answer to a question somebody is actually asking.

The second panel stays, because a stated refusal is this product's voice — but it should say what it
would take, per SYSTEM-9 §⑤.4: *"Nothing limits how much an unproven member may hold. The cap would have
to be a number the Consensus agreed, and there is no reading for it yet."* And it belongs next to the
figure it constrains — the member's own load — which the load line now draws. **Show the load even
though you do not enforce a cap** (Wrike `3a66d387` states `Daily capacity: 8h/d` beside the allocation
without blocking anything).

### P11 · THE DEAD CODE GOES (B18)
Delete `Big` (`work/page.tsx:294-301`) and thirteen unused imports; seven more in `venture/[id]/page.tsx`.

---

## REFERENCES

### Refero — every id, what was done with it, and what it supplies

| id | what | opened | supplies |
|---|---|---|---|
| **`3a66d387-60d9-4448-ad03-52e963816e23`** | Wrike, Resources / workload view (screen, web) | **image opened, full size** | ⛔ **The composition of Decision One.** A narrow naming column, a wide shared date axis banded by week, **one vertical today rule drawn through every row**, and a stated capacity beside the allocation without enforcing it. This is the source of the load line, the today rule, and P10's "show the load, do not cap it". |
| **`7a8c99db-5ce7-4fa4-b491-8f1fcac18991`** | 19–86 (style) | **full style retrieved** | ⛔ **The rhythm of Decision One.** *"Structure content primarily in tabular or list formats with clear 1px dividers"*; `Table Row` = `paddingTop 5px / paddingBottom 8px / border-bottom 1px`; *"leverage the large display weight … monumental scale without visual heaviness"*. The manifest row and the one anchoring figure. **Rejected: 0px radius, black-on-white, Montserrat, single 400 weight.** |
| **`46156b44-5f16-42f5-8257-c921ba0385c5`** | Uniswap Cup (style) | **full style retrieved** | ⛔ **Decision Two and the SIGNATURE.** *"explicit bracket lines … connector lines"*; `Team Score Block` = a compact bordered block holding a monospace figure; `Active Team Score Element` = the accent as a **solid fill** to mark who is active; *"employ monospace for all numerical data … letterSpacing -0.02em"*; *"the accent is singular"*. The hand-over rail. **Rejected: fuchsia, 0px radius, `#f2f2f2` canvas, Space Mono.** |
| **flow `974`** | Pinterest — *Add and assign employee permissions* (flow, web) | steps listed | **The chain P5 is missing.** Choose person → choose terms → confirm → **"Pending invites list updated / waiting to accept"**. Steps 2, 3, 7, 8 are the four screens the Hand-on act needs and does not have. |
| `7bef1c3d-…`, `9af1bca9-…`, `0e512c4d-…` | Wrike Gantt / Resources siblings | metadata | corroborate the same mechanism — the two-pane split and the backlog rail. |
| `78b8b8c6-…`, `8c382d38-…`, `30b9c8b2-…` (Rise), `843e037e-…` (Asana), `3c0b807a-…` (Hello Ivy) | *"my tasks with due dates"* | metadata | **Searched and deliberately rejected under §T.** Every one is a card/column board grouped by due date — i.e. what `/work` already is. Building from these would be building from a mirror; that is the finding, and it is why the two references above were chosen instead. |

### Motion+ — the URIs, their APIs and their MotionScores

⛔ **I could not open any of these.** `ReadMcpResourceTool` is absent from this agent's toolset (see the
note at the top of this file). What follows is exactly what the codex returned — URI, description, API
and grade — and nothing beyond it. **No timing, easing or curve below is invented; every duration is
resolved by name from `motion.theme.ts`.**

| URI | grade | what the codex says it is | where it goes in this tab |
|---|---|---|---|
| `motion://examples/react/scroll-hide-header` | **S** | sticky header that hides scrolling down, returns scrolling up; `useMotionValueEvent` for direction | **P6** — the manifest's spine. The one control, always reachable, on a 7,633px page. Direction carries meaning, so it survives rule 2. |
| `motion://ui/react/button-hold-to-confirm` | Motion UI section | press-and-hold progress feedback on a confirm button | **P4/P5** — *Hand back* and *Declare done*. These change another person's position; SYSTEM-9 already forbids one click. Hold-to-confirm replaces a two-click disclosure with one deliberate gesture **whose progress is the consequence filling**. ⚑ Needs `npx shadcn@latest add @motion/button-hold-to-confirm` — a tab agent may not run it; queued for the co-ordinating pass. |
| `motion://ui/react/feature-expand` | Motion UI section | *"cards that expand in place into a detail dialog with a shared-element layout animation"* | a manifest row opening **in place** into the job, instead of a full navigation to `/brick/[code]`. The row you clicked is the panel you land on — the `layoutId` rule `DESIGN.md` already states. ⚑ Same install caveat. |
| `motion://examples/react/app-store` | **B** | cards animating via layout animations | the same mechanism as a plain example, if the section is too heavy. |
| `motion://docs/react/react-layout-animations` · `motion://docs/react/react-layout-group` | docs | layout + shared-element | the band→band move when an act changes a job's state (B4): the row **travels** from Overdue to "waiting on them" rather than vanishing, which is the whole proof that the act did something. |
| `motion://docs/react/react-animate-number` + `motion://examples/react/number-counter` | **A** | `AnimateNumber`, 2.5kb, locale-aware | the three Doorway figures and every band count, re-springing **when an act lands** — not on page load, where they are already correct at rest. |
| `motion://examples/react/number-trend` | **A** | *"`AnimateNumber`'s `trend` prop to control spin direction"* | ⛔ **The best rule-2 fit in the tab.** Close a job and `overdue` must spin **down**; take a job and it spins **up**. Reversed, it would say the opposite — which is the definition of motion that means something. `lively` (the only token allowed to overshoot; SYSTEM-9 §④ reserves it for "a figure the record moved"). |
| `motion://examples/react/copy-button` | **A** | *"icon swap, blur transitions, and **pathLength checkmark draw**"* | the second tick. Both parties ticking is this product's central event; the tick should **draw**, not appear. Pairs with `motion://docs/react/react-svg-animation` (`pathLength`), already named in SYSTEM-9 §④. `lively`. |
| `motion://ui/react/nav-command-palette` | Motion UI section | *"Cmd+K fuzzy-filtered, keyboard-navigable list with a shared-layout selection highlight"* | the keyboard route into your own work (see the second invention). ⌘K already exists in the topbar; My Work has **zero** keyboard affordances today. |
| `motion://examples/react/scroll-horizontal` | **A** | *"sticky positioning with scroll-linked x translation"* | the load line's axis when the span exceeds the viewport — the axis header pins while the field scrolls. |
| `motion://examples/react/exit-animation` | **S** | mount/unmount | already correctly used at `WorkActs.tsx:79-99` and cited in its own comment. Keep. |

---

## SIGNATURE

> # **THE HAND-OVER RAIL**

**One 18px-tall strip on every row that draws where the job is in its passage between hands.** Four
nodes, joined by a connector that is drawn only as far as the job has actually got:

```
   ⬤────────⬤────────○ ─ ─ ─ ─ ○
 issued     you    next hand   both ticked
```

- each node is a **compact block with a monospace figure or an avatar**, from Uniswap Cup's
  `Team Score Block`
- **the hand it is in right now is the solid-filled node**, from `Active Team Score Element` — and the
  fill is that job's `STATE_HUE.solid`, never an accent invented for the rail
- the connector is drawn in the state hue behind the current node and **dashed ahead of it**, so *what
  has happened* and *what has not* are different marks, not different opacities of one mark
- a job handed on grows a fifth node and the rail visibly gets longer — which is the honest statement
  that handing work on makes its journey longer, not shorter
- **at rest it is complete**: every node and every drawn segment is in the served markup. When an act
  lands, the next segment draws (`pathLength`, `motion://examples/react/copy-button`, MotionScore A) and
  the fill moves one node right. Reversed, it would say the job went backwards — so it cannot be
  decoration.

**Why this and not something else:** it exists nowhere else in the product. `/market` shows a job's
state; `/block` shows a project's order; `/network` shows who has worked with whom. **Nothing shows a
single job's passage between hands** — which is the only thing My Work is about, and which the tab
currently says in a 3.19:1 sentence inside a grey box. A member would recognise this strip from across a
room, and it is the answer to "a tab with no signature object has not finished its round" — because
today My Work has none: its Doorway, its cards, its dark block tiles and its bars are all borrowed.

---

## TWO INVENTIONS

### ① VISUAL / MOTION — **THE TODAY RULE**

**What:** one 2px crimson vertical rule drawn **through the entire manifest**, at today's position on the
shared axis, from the sticky header to the last row. Every job's bar is placed against it. Bars that end
left of it are late; bars crossing it are running; bars wholly right of it have not started.

**Bound to:** `NOW` against each `b.deadline` — nothing else. It is not decoration that happens to be
red; it is the only line on the page whose x-position is a fact.

**Motion:** the rule draws top-to-bottom once on arrival (`pathLength`,
`motion://docs/react/react-svg-animation`; `gentle`), and thereafter **breathes only when a bar is inside
its final tenth** — the `ambient` token and the existing `.drain-hot` keyframe at `globals.css:368`,
which is already reduced-motion-guarded at `:370`. Count is bounded by the number of rows in that state,
not by the number of rows.

**Reversed how:** if the rule moved right as time passed instead of the bars moving left relative to it,
every reading inverts — late becomes early. If a bar grew toward the rule instead of the rule advancing
into it, urgency would read as progress. It cannot be read backwards, which is the whole test.

**At rest:** the rule is at today's real x and every bar is at its real span in the served markup.
Nothing here is gated on an observer.

**Source:** Wrike Resources, refero `3a66d387-60d9-4448-ad03-52e963816e23`, image opened — the vertical
today rule through every row of the workload grid. Palette is Pantara's `--color-disputed`; Wrike's
pastels and its grey grid decide nothing.

### ② FUNCTIONAL — **THE WEEK YOU HAVE ALREADY PROMISED** (`⌘W`, on top of P5's completed Hand-on)

**What:** the manifest's header carries one sentence nobody asked for: **"You have promised 34 days of
work in the next 21."** It is computed from the jobs you hold — each job's span from now to its deadline,
overlapped — against the days actually left. Beside it, the three jobs that make it impossible, named.
And beside each of those, the three exits this tab already owns: **hand back · hand on · ask for more
time** — which is the first time in the product those three acts are offered *because of an arithmetic
result* rather than because you happened to scroll to that card.

**Bound to:** `sum(overlap(NOW → b.deadline))` over held, non-closed jobs, against `NOW → max(deadline)`.
It moves the moment you take a job, hand one on, or get an extension. When it is under 1.0 it says so in
one line and takes no space.

**Why it is worth building, and what it replaces:** `work/page.tsx:280-287` currently ships a panel
admitting *"Nothing limits how much an unproven member may hold."* That refusal is honest and it is also
inert — it states a missing guardrail and then does nothing about it. **The cap is the wrong answer; the
reading is the right one.** Wrike states `Daily capacity: 8h/d` beside the allocation and blocks nothing
(refero `3a66d387`). Pantara should do the same: never stop a member taking work, always tell them what
they have already promised. No functionality is removed — the refusal keeps its sentence and gains the
figure it was refusing to enforce.

**And the chain it starts, followed through:** over-committed → the three exits offered on the named jobs
→ *hand on* opens P5's picker, pre-filtered to people who work in that job's domain and are **not**
themselves over-committed → they accept → **your figure drops in front of you** (`AnimateNumber` with
`trend` set down, `motion://examples/react/number-trend`, MotionScore A) → and the Market's acceptance
declaration reads the same number, so a member who is at 160% stops being designated new work until they
are not. That last step closes the loop back into `/market` and `lib/making.ts`, and it is the reason
this is worth more than a warning badge.

**Keyboard:** `⌘W` from anywhere opens the over-commitment sheet; `j`/`k` move down the manifest, `o`
opens a row in place (`motion://ui/react/feature-expand`), `d` declares done with hold-to-confirm
(`motion://ui/react/button-hold-to-confirm`). The command palette pattern is
`motion://ui/react/nav-command-palette` — *"a fuzzy-filtered, keyboard-navigable list with a shared-layout
selection highlight."* My Work today has no keyboard route of any kind, on the one surface a member opens
every single day.

---

## PROPOSED — shared

**For the co-ordinating pass. I have edited none of these.**

1. ⛔ **`src/components/Doorway.tsx:214-232` — `StateDoor` drops `w.label`.** The `ask` shape renders it at
   `:145`; `StateDoor` never reads it. My Work passes four authored glosses that are thrown away (B8).
   Every `shape="state"` caller is affected. One-line fix, mirroring `:145`.
2. ⛔ **`src/components/draw.tsx:202-215` — `Deplete` is ambiguous and self-contradicting.** `overdue`
   draws **100%** while "no time left" draws **1.5%**: a full bar and an empty bar mean the same thing.
   It has no axis, no end labels and no anchor. Used on more tabs than mine. Either it gains two end
   labels and one anchor, or it is replaced by a position on a shared axis (P7).
3. ⛔ **`src/components/prim.tsx:80-106` — `MemberName` should not be able to render invisibly.** The
   component's own comment at `:83-86` names the hazard, and a caller still walked into it at 1.05:1.
   Detect the ground instead of trusting the caller: read `--room-ink` via a CSS custom property, or make
   `onDark` required when rendered inside `<Room tone="dark">`. A comment is not a guard.
4. ⛔ **`--color-ink-4` (`#b8b1bd`) is 2.09 : 1 on white and must be declared a NON-TEXT token.** It is a
   divider and rule ink. Current text uses include `components/block.tsx:98` and two sites in my own
   route (P1). A one-line rule in SYSTEM-9 §② beside "`solid` fills, `deep` writes" would end the class:
   **"`ink-4` rules. It never writes."**
5. ⛔ **The radius grammar needs a sixth entry, or 79 inline literals need a token.** Measured on `/work`:
   `2px` ×79, `3px` ×3, `5px` ×1; on `/venture/[id]` also `1.5px` ×4. These are **marks** — a 3×14 accent
   rule, an 8px block segment, a 6px waiting dot — not containers, so the five-radius grammar has nothing
   to say about them and every author invents one. Propose `--r-mark: 2px` with the stated meaning *"this
   is a mark, not a container"*, and make the five-radius rule exhaustive again.
6. **A band colour must not be a state colour** (B10). SYSTEM-9 §② protects the domain hues and confirm
   green; the six **state** colours need the same sentence, because a time bucket wearing `disputed`
   crimson beside a card wearing `disputed` crimson is the legend contradicting itself. This affects any
   tab that buckets by time.
7. **Two Motion UI sections to install** (a tab agent may not run `npx shadcn@latest add`):
   `@motion/button-hold-to-confirm` and `@motion/feature-expand` — both wanted by this tab (P4, P5, and
   the row-opens-in-place behaviour), both restyled to Pantara tokens, and the pass should tell me where
   they landed.
8. **`ROUTES.md` and `palette.ts` disagree about `/venture/[id]`** (B14). ROUTES.md gives the route to My
   Work; the page sets `SURFACE_HUE.market`. One of the two is wrong and a tab agent cannot decide it
   alone, because the answer changes which agent owns the route next round. **Marked `raised`; I have
   proposed `SURFACE_HUE.work` under P9 and built the rest of my proposal on that.**
9. ⛔ **Nothing in the build proves a filter's buckets cover its list.** B1 cost fourteen invisible jobs on
   the product's most-used surface and every check we have stayed green — a 200, clean types, and a
   complete-at-rest page. Propose a `walk` rule: **any surface that renders a count and then renders
   groups must render as many rows as it counted.** It is mechanical, it would have caught this, and I
   would expect it to catch the same fault on `/market`, `/money` and `/race`.
