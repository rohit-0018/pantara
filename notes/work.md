# work — round 3

**Tab:** My Work · `work` · routes `/work` · `/venture/[id]`
**Owns:** `src/app/work/page.tsx` (345) · `src/app/venture/[id]/page.tsx` (165) · `src/components/WorkActs.tsx` (103)
**Measured 2026-09-17 against `localhost:3300` with a private Playwright harness** (a fresh
`chromium.launch()` per run, one browser context per width — *not* the shared MCP browser, which was
navigated out from under me mid-measurement by another tab agent on my first two probes; one reading was
discarded for that reason). Both widths, both sides, every band URL, every act clicked.

> ⛔ **TWO SOURCE LIMITS, DECLARED RATHER THAN PAPERED OVER.**
> **1 · `ReadMcpResourceTool` is not in this agent's toolset.** `mcp__motion-plus__search-motion-source`
> returns `motion://…` URIs and *"Read these URIs now"* — and there is no tool that can. So **no Motion+
> source was read and none is paraphrased below.** Every motion row carries its exact URI, the APIs the
> codex named, and its MotionScore grade, and nothing more. The implementer must open each URI first.
> ⚑ Motion's own required disclosure, passed through: matching Motion+ examples exist whose source was
> not returned (`copy-button`, `number-trend`, `number-radix-slider`, `carousel-ios-exposure-slider`,
> `scroll-hide-header`, `button-hold-to-confirm`, `nav-command-palette`, `parallax`). Their demo pages
> are public and linked below. Source is a Motion+ benefit (https://motion.dev/plus, one-time) and
> members get it through the Motion+ MCP server; if the editor is signed out, sign in from MCP settings.
> **2 · Refero was fully reachable.** Every style below was retrieved in full and every screen image was
> opened at full size. Nothing here is judged from a title.

---

## ⛔ FIRST, THE THING THAT MATTERS MOST: ROUND TWO'S FIXES DID NOT LAND ON THIS TAB

The round-three brief states round two's faults are all fixed. **For `work`, one and a half of twenty
were.** The repo says it plainly:

- the tab's only per-tab implementation commit is **`fbe9ff9` "Round 2 · My Work counted 30 jobs and
  drew 16"**, whose entire diff is `src/app/work/page.tsx | 36 ++++++------` — B1, and nothing else
- `src/components/WorkActs.tsx` has had **no commit since round eight** except the shared `c655888`
  (rule 17 / the `*-deep` inks), which changed one colour
- `src/app/venture/[id]/page.tsx` has had **no per-tab commit at all.** The shared `f615bdd`
  (`ink-4` stops being a text ink) touched it — and fixed **half** of round two's contrast pair, the
  2.09:1 at `:123-124`. **It edited two lines below the 1.05:1 and left it standing** (R3-5)
- and `ROUND-9.md:179` agrees: **`| **My Work** \`work\` |  |  |  |  |` — the round-two cell is empty**

I am not re-filing round two's list. I am filing what I measured today, and where a number is round
two's number re-taken, I say so, because a fault that survived a round labelled "fixed" is worth more
than a new one. **Two of round two's faults got measurably WORSE as a direct result of the one fix that
landed** (R3-1, R3-2), and that is the finding of this round.

---

## MEASURED

### `/work` at 1440 × 900 — `200`, console clean (0 errors, 0 warnings)

| what | measured | how |
|---|---|---|
| document | **1440 × 5,468** — **6.1 viewport heights**. No horizontal overflow | `documentElement.scrollHeight` |
| `box-shadow` count | **0** ✓ | computed style over every node |
| the Doorway room | y=72, **1300 × 776** — **86% of the viewport**, unchanged from round two | `getBoundingClientRect` |
| **first job card** | **y = 1,416**; its section heading y = 1,372 | — |
| → so: | **a member sees no job until 1.5 viewport heights of scrolling**, on the tab called My Work | — |
| job cards drawn | **27** · topbar claims **27 open** · bands 3 + 2 + 7 + 1 + 14 = **27** ✓ | counted grid children, not `a[href^="/brick/"]` — the issued side renders **two** brick links per card and a naive count reports 38 from a list of 19. Verified both ways |
| project tiles above them | **9**, y 984–1342 | — |
| `Declare done` buttons | **27** · `Hand back` **27** · `Hand on` **27** (10 enabled) | — |
| brand-filled controls (`#ff4d2e` ground) | **28** on one page | computed `backgroundColor` |
| interactive elements | **171** | — |
| act-row misalignment, worst | **82px** (`Ticked, not paid` row 3: tops 4348 / 4430 / 4348) · then 60 · 54 · 23 · 22 | last `<button>` top per card, grouped by card top |
| `BlockTag` pill | **382px inside a 388px column — 98.5%**, a non-interactive `<span>` at `--r-pill` | 7 instances |
| radii in use | `9999px` ×177 · **`2px` ×87** · `20px` ×39 · `10px` ×30 · `14px` ×28 · **`3px` ×8** · **`5px` ×1** · `40px` ×1 | 96 nodes at a radius that is not a platform token |
| type sizes | **24 distinct**, 9.3px → 108px | — |
| faces | **`jbmono` 337 text nodes · `inter` 308 · `archivo` 19** | the MONO face carries more of this page than the reading face, and the 108px hero figure is `jbmono`, not `--font-display` |

### `/work` at 390 × 844 — `200`, console clean

| what | measured |
|---|---|
| document | **390 × 12,028 — 14.25 viewport heights.** Round two measured 7,633px. **The page grew 57% because the B1 fix drew the eleven hidden jobs, and nothing was done about getting through them** |
| sticky elements | exactly two, both shared chrome: `aside.rail` (height **0** at 390) and `header.topbar` (60px) |
| the band control | last chip bottom at **y = 965**. From there to 12,028 — **11,063px, 92% of the document** — there is no way to change band, change side, or return |
| first job card | **y = 2,314 — 2.7 viewport heights** |
| targets under 44px | **144 of 171.** `Hand back` 94×32, `Hand on` 79×32, `Declare done` 109×32 (×27 each) · the band chips 32px tall · **`If you do nothing` is 136 × 18px**, and it is the only per-card disclosure |

### `/work?side=issued` — `200`

| what | measured | and |
|---|---|---|
| topbar | **19 open** | ✓ |
| hero figure | **0** overdue, set 108px | a 108px zero as the lead |
| **the two money figures** | **£418k delivered, not yet paid · £376k at risk if you do nothing** | ⛔ **byte-identical to the held side.** `page.tsx:93-94` reads `held` on both sides |
| → so, on one screen, 150px apart: | **"0 overdue"** and **"£376k at risk if you do nothing"** | the page contradicts itself |
| acts | `Declare done` **0** · `Hand back` **0** · `Hand on` **0** | 19 jobs, £376k, and the only controls are two links to `/brick/[code]` |
| states present | `open` 9 · `held` 1 · `verified` 6 · `returned` 2 · `expired` 1 | **nine open jobs you cannot withdraw** |
| a band called | **"Everything else you hold"**, containing **3 jobs you did not hold** (2 returned, 1 expired) | |

### `/venture/ostium` and `/venture/kestrel` — both `200`, console clean

| what | measured |
|---|---|
| document | 1440 × **4,605** / 390 × **6,673** · shadows 0 ✓ |
| wall rows | **44**, uncapped, no filter, no sort, no sticky header, no grouping |
| the member's own rows | **still not marked.** `"you hold" / "yours" / "your"` — **0 matches in the whole document at 390**; 2 at 1440, both in the rail |
| return to `/work` | **none.** The only `/work` link on the page is the rail tile |
| radii | tokens plus `2px` ×64 · `3px` ×15 · **`1.5px` ×4** · `5px` ×1 |
| the ground | `SURFACE_HUE.market` — the topbar dot renders **azure**. `ROUTES.md` gives the route to My Work |

### ⚑ CONTRAST — every text node composited against the stack the browser actually paints

Method: for each text node I take its own rect, call `elementsFromPoint` at it, slice the returned stack
from the element **downward**, and alpha-composite background colours in paint order until alpha reaches
1 — so an absolutely-positioned sibling painting behind the text is included, and a transparent-ancestor
chain does not silently fall back to white. Every value re-checked against the token table.

| route | text nodes | **< 3:1** | < 4.5:1 |
|---|---|---|---|
| `/work` 1440 | 656 | **0** ✓ | 31 — of which **27 are `Declare done`, white on `--color-brand`, 3.31:1** |
| `/venture/ostium` | 566 | **1** | 11 |
| `/venture/kestrel` | 601 | **1** | 6 |

**The one sub-3:1 text in this tab, on every one of the fourteen venture routes:**

| ratio | text | colour on colour | where |
|---|---|---|---|
| **1.05 : 1** | the venture owner's name — *"Marguerite Devereux-Ashby"*, *"Priya Raghunathan"* — 14px/550 | `--color-ink` `rgb(27,20,32)` on `--color-brand-deep` `rgb(22,12,39)` | `src/app/venture/[id]/page.tsx:58` |

⚑ **One false positive I caught and am declaring rather than filing:** my first pass reported the issued
side rendering 38 cards from a list of 19. It renders 19; the issued card emits a second `/brick/` link
(`Open it`) that the held card does not, because `WorkActs` renders buttons. Counting grid children
instead of anchors gives 19. **The brief's warning is correct — I would have filed a phantom.**

---

## BROKEN

### R3-1 · ⛔ **FOURTEEN CLOSED JOBS EACH OFFER THREE ACTS THAT CANNOT LEGALLY HAPPEN — AND THE ROUND-TWO FIX TRIPLED THE COUNT FROM 16 TO 42**
`src/app/work/page.tsx:271-272` → `src/components/WorkActs.tsx:52`

`<WorkActs code={b.code} transferable={!!b.transferable} />`. The component is handed the code and a
boolean. **It is never told the state.** So it renders the same three buttons on every job the member
holds, whatever has happened to it.

Reproduce, `/work?band=owed`. Fourteen cards. Every one of them:

- StateMark reads **Both ticked**
- its own custody sentence reads **"Both of you ticked it. The held money is the issuer's to release."**
- and the card's single brightest element is a brand-filled **Declare done**

Click it. The panel that opens says *"This is your tick. The issuer still has to tick before it closes,
and neither of you can tick for the other."* — on a job the issuer has already ticked. Confirm, and the
card now reads, forty pixels apart:

```
   Both ticked
   Both of you ticked it. The held money is the issuer's to release.
   declared — waiting on their tick
```

`Hand back` on the same closed job opens *"It returns to the market at the price it was posted at, and
the row says you held it and returned it. That stays on your record."* — offering to return to the
Market a job both parties have signed off.

**And this is round two's B2 made worse by round two's own fix.** B1's repair drew the eleven jobs the
band tests had been hiding — the disputed one and the fourteen verified ones — and handed every one of
them the ungated act set. **16 illegal `Declare done` buttons became 27; 42 illegal controls in total
(14 verified × 3) where there were 12.** The fix was right and it was shipped without the second half.

⚑ `walk` rule 13 cannot see this: it only fails a `<button>` with **no** handler (`scripts/walk.mjs:254-269`).
These have handlers. See the shared proposal.

### R3-2 · ⛔ **A BAND CHIP THAT CLAIMS 27 AND CONTAINS 0, WHOSE URL RENDERS THE ENTIRE LIST**
`src/app/work/page.tsx:55` (`test: () => true`), `:78` (`counts`), `:76` (`rows`)

```ts
{ id: "rest", label: "Everything else you hold", test: () => true, … }
…
const rows   = band ? all.filter(BANDS.find((x) => x.id === band)!.test) : all;
const counts = Object.fromEntries(BANDS.map((x) => [x.id, all.filter(x.test).length]));
```

`counts` filters each band **independently**; the render loop at `:222-224` is **first-match-wins**.
So the catch-all is counted against the whole list and drawn against the remainder. Measured:

| | held side | issued side |
|---|---|---|
| chip reads | **Everything else you hold · 27** | **Everything else you hold · 19** |
| that band actually renders | **0 cards** | **3 cards** |
| `/work?band=rest` renders | **6 sections, 27 cards, docH 5,468 — identical to `/work`** | 19 |

A control that claims 27, contains 0, and when clicked does nothing. `SYSTEM-9 §⑤.3` — a figure carries
its denominator — broken by a figure that has no denominator at all. `walk` rule 13 misses it because it
is an `<a href>`, and the page it navigates to returns `200`.

⚑ The catch-all was added *by* the B1 fix, with a comment explaining why a structural partition beats a
careful one. **The partition is right; its count is taken from the wrong function.** One line:
`counts` must be computed with the same first-match-wins reduction the renderer uses.

### R3-3 · ⛔ **THE BAND CONTROL STILL EXISTS TWICE, 345px APART, AND NOW THE TWO COPIES HOLD DIFFERENT SETS**
`page.tsx:117-122` (the Doorway `ways`) vs `:145-151` (the Chips)

Round two filed this when the two copies held the same three members and disagreed only about `active`.
The B1 fix added three bands to the Chip row and **not** to the Doorway. Measured at 1440:

| | y | members | reach |
|---|---|---|---|
| Doorway `ways` | 533 | Overdue 3 · This week 2 · Later 7 · Everything 27 | **12 of 27 jobs** |
| Chips | 878 | Overdue 3 · This week 2 · Later 7 · Frozen 1 · Ticked-not-paid 14 · Everything-else 27 | 27 |

**Fifteen jobs — 56% of the list, including every frozen and every unreleased one — are unreachable from
the control the Doorway presents as the page's filter.** The Doorway ways are still passed no `active`,
so after clicking *Overdue* the upper copy looks unselected while the lower copy looks selected.

### R3-4 · ⛔ **HALF THIS TAB'S HEADLINE FIGURES ARE THE OTHER SIDE'S, AND THEY NOW CONTRADICT THE FIGURE BESIDE THEM**
`src/app/work/page.tsx:93-94`

```ts
const owed   = held.filter(…)          // `held` is hard-coded on both sides
const atRisk = held.filter((b) => b.deadline < NOW).reduce(…)
```

`/work?side=issued` prints **0 overdue** and, 150px to its right, **£376k at risk if you do nothing.**
Both numbers are correct for the *other* view. Round two filed this (B5) with the four-line fix written
out; it is unchanged. The new fact is the self-contradiction: you can read *"nothing is late"* and
*"£376k is late"* in one glance.

And `atRisk` is still `deadline < NOW` with no state test, so it counts the 14 closed jobs' money as at
risk. On the held side that is what inflates £376k.

### R3-5 · ⛔ **1.05 : 1 IN THE HERO OF EVERY VENTURE ROUTE — ROUND TWO NAMED IT, GAVE THE ONE-WORD FIX, AND IT SHIPPED ANYWAY**
`src/app/venture/[id]/page.tsx:58`

```tsx
<MemberName handle={v.owner} size={14} squareSize={24} />   /* no `onDark` */
```

`--color-ink` `#1b1420` on `--color-brand-deep` `#160c27`. Measured **1.05 : 1** on `/venture/ostium`
and `/venture/kestrel`; it is the same call on all fourteen. In the screenshot the name beside *"Run by"*
is a dark smear on a dark ground. `src/components/prim.tsx:83-86` documents this exact hazard in its own
comment and the caller walked into it.

⛔ **And the shared round-two contrast commit opened this file and stopped sixty-five lines short of it.**
`f615bdd` ("the ink ramp had four inks and only two were readable") edited `:123-124` — the other half of
round two's pair, `ink-4` → `ink-3`, 2.09:1 → 4.6:1 — and left `:58` untouched. The worst contrast value
in the product sits **two screens above** a line that was fixed in the same pass.

⛔ **And the machine check is scoped away from it on purpose.** `scripts/walk.mjs:118-125`: rule 17 is
*"SCOPED TO THE SHARED CHROME… today it holds the rail and the topbar"*, because unscoped it reported
3,356 elements. So the product's one contrast gate cannot see the one place the product's default ink is
literally invisible. That is not a bug in the gate — it is a gap with a name, and it is proposed below.

### R3-6 · ⛔ **NOT ONE JOB CARD CARRIES ITS CODE, AND NINE OF TWENTY-SEVEN ROWS SHARE A TITLE WITH ANOTHER ROW**
`src/app/work/page.tsx:250-252`

Measured on `/work`: **0 of 27 cards render a `[A-Z]{2}-\d{4}` identifier.** Measured duplicate titles:

| title | copies on one page |
|---|---|
| Cut bundle by 140kB without losing routes | **3** |
| State pruning under the new spec | 2 |
| Interface design for the settlement surface | 2 |
| Fee mechanism under adversarial ordering | 2 |

Issued side: 19 cards, 7 sharing (3 + 2 + 2). In the captured screenshot of `Ticked, not paid`, two
cards headed *"Fee mechanism under adversarial ordering"* sit side by side, distinguishable only by
£35.1k vs £31.8k.

The product identifies work by code everywhere — `/market`, `/brick`, `/venture`, `/block`, and on this
very page the **project tiles print `BL-0156`**. My Work prints the block's code and hides the job's.
`SYSTEM-9 §⑤.3` has a sibling and it should be written down: **a row carries its identifier.**

### R3-7 · ⛔ **THE TWENTY-SEVEN JOB CARDS ARE NOT HOVERABLE AND ARE NOT LINKS**
`src/app/work/page.tsx:244` and `:250`

Measured: the card's outer element is `<div class="arrive">`; `closest('a[href]')` is `null`; the only
anchor inside is the title. Hovering the card centre changes `transform` not at all
(`none` → `none`) and `backgroundColor` not at all. Compare the nine project tiles and the NEXT UP card,
which **are** `.hoverable` and lift `translateY(-3px)` on hover.

So on a 424 × 350 card the clickable region is the ~270 × 20 title, and nothing tells you so. The tab's
primary object is the only object on the page with no hover state.

### R3-8 · **OPENING ONE DISCLOSURE ADDS 194px OF EMPTY SPACE TO THE TWO CARDS BESIDE IT**
`page.tsx:239` (`Stagger` grid) + the `If you do nothing` disclosure

Measured, `Later` row 1: heights `[273, 273, 273]` → click one → `[467, 467, 467]`. The grid stretches
siblings, so one disclosure punches **two 194px holes**. And the content it reveals is the best writing
on the card —

> *Deadline on the brick 19 Sep 2026 · The record's present 12 Sep 2026 · Days remaining 7 · Grace after
> the deadline 14 days — the default, because no agreed terms exist on this brick · Returns to the
> Market 3 Oct 2026*

— four dates, a stated default and the reason for it, hidden behind a control that is **136 × 18px at
390**. The one honest, specific, unmistakably-Pantara passage on the surface is the hardest thing on it
to reach.

### R3-9 · **A COUNTDOWN ON A CLOSED JOB, UP TO 1,002 DAYS**
Every `Both ticked` card renders **`If you do nothing · 1002d over`** / `946d` / `570d` / … / `14d`.
Nothing happens if you do nothing; both of you already ticked. Fourteen instances.

### R3-10 · ⛔ **THE ISSUED SIDE HAS NO VERBS AT ALL, AND A BAND HEADED "EVERYTHING ELSE YOU HOLD" FULL OF WORK YOU DO NOT HOLD**
`page.tsx:273-279`, `:55`, `:58-65`

Nineteen jobs. **Zero buttons.** Nine of them `open` — money committed, nobody has taken them — and you
cannot withdraw one. Two `held` and running late, and you cannot chase or extend. Six `verified` waiting
on **your** tick, and the only control is a link that leaves the page.

`custody()` at `:58-65` still takes `viewer` and not `side`, so issued cards with a holder print
*"You passed it on and they accepted."* You did not; you issued it and somebody took it off the Market.
And `BANDS[5].label` is `"Everything else you hold"` — rendered as a section heading over three jobs you
issued. The whole band vocabulary is written for one side of a two-sided toggle.

### R3-11 · **`Deplete`: A 1.5% CRIMSON STUB AND A 100% CRIMSON BAR BOTH MEAN "OUT OF TIME"**
`src/components/draw.tsx:201-215` *(shared chrome — named, not mine to change)*

```ts
width: `${overdue ? 100 : Math.max(p * 100, 1.5)}%`
colour = overdue ? disputed : p < 0.1 ? disputed : p < 0.25 ? delivered : held
```

Measured on `/work`: NEXT UP has **3 days left**; the bar is a **17px crimson fill in a 1,160px track —
1.5%**, which is the floor, not a reading. Past the date the same crimson fills **100%**. No axis, no
end labels, no anchor. Round two filed this; the code is unchanged; the fresh number is the 17px.

### R3-12 · **THE VENTURE STATE BAR HAS A 13.6% UNLABELLED TAIL AND TWO ABUTTING SEGMENTS OF THE SAME GREEN**
`src/app/venture/[id]/page.tsx:38-40`, `:68`

Measured segments on `/venture/ostium`, 420px track: **6.8% steel · 6.8% persimmon · 22.7% green · 50%
green**, summing to **86.3%** — 3+3+10+22 = 38 legended against `total={jobs.length}` = 44, so **6 jobs
(13.6%) render as unexplained track.** Round two found the tail. What it did not say: `verified` and
`settled` are **both `#12b76a`** (`palette.ts:27-28`), so the legend names two things and the bar draws
one 72.7% block. `expired` and `returned` are likewise both `#98a2b3` — and they are the two states the
enumeration omits entirely.

### R3-13 · **THE VENTURE HERO REPEATS THE KEYLINE AND CONTRADICTS IT, 18 PIXELS APART**
`venture/[id]/page.tsx:62-66` vs `:83`

```
hero      32 of 44 confirmed   ·  £2.4m committed across the venture  ·  25 people holding work
KeyLine   44 jobs in it · 32 confirmed · 3 still open · 44 people who issued or hold · £2.4m committed · £954k settled
```

`32` twice. `£2.4m` twice. **25 against 44 people**, side by side, with nothing naming either
denominator.

### R3-14 · **NOTHING AN ACT DOES REACHES ANYTHING**
`src/components/WorkActs.tsx:54-68`, `:92`

Measured immediately after confirming `Declare done`, on the same rendered page — every one of these
**unchanged**: topbar `27 open` · rail badge `27` · Inbox badge `25` · the band heading's count `14` ·
the card count `14` · `£418k` · `£376k` · the card's StateMark (`Both ticked`). Reload loses it. `did` is
`React.useState` in one component and that is the entire consequence.

### R3-15 · **`Hand on` SENDS AN OFFER TO NOBODY** — `WorkActs.tsx:74-75`, `:92`
Measured the open panel: **0 `<input>`, 0 `<select>`, 0 `<textarea>`, 0 `<a>`.** Two buttons:
`Send the offer` and `Not yet`. Ten enabled `Hand on` buttons on `/work`, none of which can name a
recipient, a price or an expiry.

### R3-16 · **NO KEYBOARD ROUTE OF ANY KIND**
Tab stops 1–11 are all shared chrome (rail, credits, You, Log out, Ask Pantara). **The first control
belonging to this tab is the 12th tab stop.** `j` `k` `o` `d` `e` `/` `?` `g` all do nothing — URL
unchanged, no dialog, body text length unchanged. On the surface a member opens every working day.

### R3-17 · **DEAD CODE, UNCHANGED FROM ROUND TWO**
`src/app/work/page.tsx:318-325` — `Big` is defined and never called. Thirteen imports appear exactly
once each, on their import line (`Room`, `Shelf`, `BrickCard`, `StackBar`, `Reveal`, `Columns`, `Fig`,
`H`, `date`, `STATE_HUE`, `STATE_MEANS`, `MEMBER_BY_HANDLE`, `DOMAIN_BY_ID`). Seven more in
`venture/[id]/page.tsx` (`Seal`, `Refusal`, `Deplete`, `Columns`, `MEMBER_BY_HANDLE`, `DOMAIN_BY_ID`,
`until`).

### R3-18 · **THE BAND COLOURS ARE STILL STATE COLOURS, AND ONE CARD NOW PROVES IT**
`page.tsx:31-33`, `:46-47`. In the captured `Overdue` band: a card wearing an **amber `Delivered`**
StateMark, inside a **crimson `Overdue`** band rule, beside an **amber `This week`** chip — three uses of
two state inks within 300px meaning three different things. And `Frozen` takes `--color-disputed` while
the single card inside it *is* `disputed`, so there the colour is right — which is exactly what makes the
other three wrong.

---

## PROPOSED — what My Work should BECOME

### THE ONE SENTENCE

> **My Work is not a list of cards. It is one ruled field with a date across it, every job you are on
> plotted against that date, and one line at today running through all of them.**

Everything below follows from that. And the reason to say it again in round three is that **round two
proposed exactly this spine and nothing was built** — so the job here is to make it cheaper to build
than to refuse, and to supply the two halves round two did not reach: the act model and the issuer.

### §T — THE REFERENCES, AND WHY THESE AND NOT THE OBVIOUS ONES

What `/work` looks like today is a three-column grid of soft 20px cards, which is what `/market`,
`/societies` and `/race` look like, and what every "my tasks" result in refero looks like. Round two
built from Wrike's workload view. I went **further from the product again**, deliberately, and to two
references neither round has used.

#### REFERENCE A · **JITTER — the animation timeline editor.** Screen `7d3f121e-0c79-4ef2-97e3-2f185eede08e`, **image opened at full size**

A motion-design tool, not project software — which is the point. What it does, read off the image:

- a **narrow left label column** whose rows are **grouped by inline headings** (*"List items appear"*,
  *"Social icons appear"*, *"List items disappear"*) — group headings sit **in the list**, not above a
  separate grid
- a **wide right field carrying one shared axis**, ruled `0s · 1s · 2s · 3s · 4s` with tick dots between
- ⛔ **one red playhead drawn through every single row, with the exact value in a pill at its head
  (`1.01`)** — the number lives **on the rule**, not in a legend
- each row's mark is a **short rounded capsule positioned on the axis**: x is the fact, width is the span
- the active row takes a **full-width tinted band that crosses both the label column and the field**
- **rows are ~20px tall**, and sub-rows are nested by **indent**
- density: 26 rows visible in 400px of height

**TAKEN:** the label column + shared axis; the playhead-with-value-pill; the row band that crosses the
axis; ~20px rows; nesting by indent instead of a separate section.
⛔ **NOT TAKEN:** its greys, its lavender, its dark top bar, its 0-radius chrome, its px scale.

#### REFERENCE B · **OPERATE — `a0f473eb-0310-4df5-b5f6-5bc124ad5954`, full style retrieved.** North star, verbatim: *"digital ledger, subtle grid"*

> *"a pale canvas with a faint grid and fine ruled lines, giving it the look of a technical chart or
> archived record sheet… a dense data landscape… all floating inside the grid with an almost hand-plotted
> quality… small meta labels and restrained navigation tucked into the edges… document-like hierarchy…
> flat yet tactile, like printed matter translated into a modern digital system."*
> Density: **compact**. `elementGap 8px · cardPadding 16px · sectionGap 42px`.
> *"Utilize an inset border for card definition… do not introduce heavy drop shadows."*
> *"Navigation is minimal… a left sidebar for meta-information like document date."*

**TAKEN, and only these four:**
1. **The field is ruled, and things are plotted ON it.** Pantara has no grid anywhere and this is the
   one surface that needs one — a date axis is a grid by definition.
2. **A row is defined by a hairline, not by a filled card.** ⛔ Operate does it with an inset
   `box-shadow`; `SYSTEM-9 §②` forbids box-shadow outright, so this becomes a `1px solid
   var(--color-line)` bottom rule. The mechanism survives; the technique does not.
3. **Compact density**, against today's `gap: 30` page / `padding: 18` card / `gap: 14` grid.
4. ⛔ **"meta-information like document date, in the margin."** Pantara has exactly this fact and buries
   it: *"The record's present 12 Sep 2026"* lives inside an 18px disclosure. **It belongs in the margin
   of the manifest**, once, where the axis starts.

⛔ **NOT TAKEN:** every green (`#85c093`, `#117025`, `#007010`), the `#e0e0e0` canvas, muoto/denim/cinetype,
the 12px/6px/4px radii, the accent violet, the `6px 0 0 6px` segment radius, and every shadow value.

⚑ **REJECTED, and the rejection is the finding:** `7bef1c3d`/`ce84037e`/`1cdc2817` (Wrike Gantt, Fibery
roadmap), `024e753e` (Teal job tracker), `d05460bf`/`2b906e0c`/`8a713232` (Amie), `59a48cf3` (Programa),
`b45cf47a` (GlossGenius). Every one is a card/column board or a week grid grouped by date — i.e. what
`/work` already is. Building from them is building from a mirror, which is what §T exists to stop.

---

### P1 · THE ONE-WORD FIX, FIRST, BECAUSE IT IS THE ONLY SUB-3:1 TEXT IN THE TAB (R3-5)

```tsx
/* src/app/venture/[id]/page.tsx:58 */
<MemberName handle={v.owner} size={14} squareSize={24} onDark />
```

1.05 : 1 → the `--color-oink` path at `prim.tsx:96`, **15.4 : 1** on `--color-brand-deep`.
It was written out in round two. It is one word. It has now shipped twice.

### P2 · THE ACT SET IS DERIVED FROM STATE, ON BOTH SIDES (R3-1, R3-10)

`WorkActs` must be told what it is acting on, and `IssuerActs` must exist. `page.tsx:271`:

```tsx
{side === "held"
  ? <WorkActs   code={b.code} state={b.state} transferable={!!b.transferable} deadline={b.deadline} issuer={b.issuer} />
  : <IssuerActs code={b.code} state={b.state} holder={b.holder} deadline={b.deadline} />}
```

```ts
/* ⛔ §R3-1 · MEASURED 2026-09-17: fourteen jobs whose own card read "Both ticked ·
   Both of you ticked it" each offered Hand back, Hand on and Declare done, and
   confirming Declare done left the card reading "Both ticked" and "declared —
   waiting on their tick" forty pixels apart. The count was 16 in round two and
   27 today, because B1's fix drew the eleven hidden jobs into the same ungated
   act set. An act that cannot legally happen is ABSENT, not disabled: a disabled
   button still teaches a reader that the act exists here. */
const HELD_ACTS: Record<BrickState, Act[]> = {
  held:      ["back", "on", "done"],
  delivered: ["nudge"],     /* your tick is in; the only move left is to ask for theirs */
  verified:  ["chase-pay"], /* both ticked — the money, not the work, is what is open */
  disputed:  ["evidence"],
  settled: [], open: [], expired: [], returned: [],
};
const ISSUER_ACTS: Record<BrickState, Act[]> = {
  open:      ["withdraw", "reprice"],
  held:      ["chase", "extend"],
  delivered: ["tick", "dispute"],   /* the tick happens HERE, not on another route */
  verified:  ["release"],
  disputed:  ["evidence"], settled: [], expired: ["repost"], returned: ["repost"],
};
```

and the sentences that replace the buttons that go away:

| state | what the card says instead | and the one act |
|---|---|---|
| `delivered` (held) | *"Your tick is in. Waiting on {issuer} since {date}."* | **Ask them to tick** — once per 24h, and it says so |
| `verified` (held) | *"Both of you ticked. £8.8k is the issuer's to release, and they have held it for {n} days."* | **Ask about the money** |
| `verified` (issued) | *"You both ticked. £8.8k is yours to release."* | **Release it** → `/money` |
| `disputed` | *"A person decides. Nothing releases until they do."* + who, and when it opened | **Add evidence** |

⛔ **`IssuerActs` is the missing half of this tab.** Nineteen jobs and £376k with zero verbs today:

| state | act | what must follow |
|---|---|---|
| `open` | **Withdraw** | your committed consideration releases back to you; the listing leaves the Market; a row is written |
| `open` | **Reprice** | the Market's price signal moves and the row records both prices |
| `held`, past deadline | **Extend** | pick a new date **by dragging the bar's right end along the axis** (P6); no failure row is written; both records say you extended and by how much |
| `held` | **Chase** | writes into their Inbox, once per 24h, recorded — so *"I was never told"* is available to neither side |
| `delivered` | **Tick it** | in place, with a hold-to-confirm and a drawn tick. This is the product's central event and it currently requires leaving the page |
| any | **Raise a dispute** | gated per `BRIEF-3`; the refusal names which clause is missing |

### P3 · THE BANDS' COUNTS COME FROM THE RENDERER (R3-2)

The partition is already structural. Only the counting is not:

```ts
/* ⛔ §R3-2 · `counts` filtered each band independently while the renderer is
   first-match-wins, so the catch-all was counted against the whole list and
   drawn against the remainder: the chip read "Everything else you hold 27"
   over a band containing 0, and /work?band=rest rendered all six bands.
   One reduction, used twice, or the two disagree again. */
function partition(rows: Brick[]) {
  const seen = new Set<string>();
  return BANDS.map((bd) => {
    const group = rows.filter((b) => !seen.has(b.code) && bd.test(b));
    group.forEach((b) => seen.add(b.code));
    return [bd.id, group] as const;
  });
}
const groups = Object.fromEntries(partition(all));
const counts = Object.fromEntries(partition(all).map(([id, g]) => [id, g.length]));
```

and the band vocabulary follows the side, because `"Everything else you hold"` over three jobs you
issued is the same mistake in words (R3-10):

```ts
label: side === "held" ? "Everything else you hold" : "Not on a clock",
```

### P4 · ⛔ THE LEDGER FIELD — the composition, and the whole of it

One section per band, and inside a band **one ruled field**, not a grid of cards.

```
  ┌── the record's present · 12 Sep 2026 ─────────────────────────────────────────────┐   ← Operate: the date in the margin
  │            SEP                    OCT                 NOV              DEC        │   ← Jitter: one shared axis, ruled
  │  ▏          ·    ·    ·  ┃ ·    ·    ·    ·    ·    ·    ·    ·    ·    ·    ·  ▕ │
  │  ┃ 12 Sep                                                                        │   ← Jitter: the playhead's value in a pill at its head
  ├───────────────────────────┼───────────────────────────────────────────────────────┤
  │ SC-0122  Prove liquidation…   ▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰▱                                 │  £9.2k
  │ SC       Invariant toolchain 2/4   ╰ your tick ─── their tick ─╴                  │
  ├───────────────────────────┼───────────────────────────────────────────────────────┤
  │ DS-0199  Seventeen surfaces…  ▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰┫                                    │  £31.6k
  │ DS       Port authority 5/5        ╰ your tick ✓ ─── their tick ╴ waiting 250d    │
  └──────────────────────────────────────────────────────────────────────────────────┘
```

- **the label column** carries the **code** (R3-6), the title, the domain mark and the block tag —
  everything the card carries except the money, which right-aligns at the far edge, monospaced
- **the field** carries the bar, positioned from `claimedAt` to `deadline` on the axis shared by the
  whole band. **A bar ending left of the rule is late. A bar crossing it is running. A bar wholly right
  of it has not started.** There is no percentage and nothing to be taught, and it **cannot be read
  reversed** — which is the `SYSTEM-9 §④.2` test, passed at rest, before any motion
- **the today rule** runs through **every row of the manifest**, 2px `--color-disputed`, with
  `12 Sep 2026` in a pill at its head (Jitter). One line on the page whose x-position is a fact
- **row height ~34px** at 1440 (two text lines), against 350px cards. 27 jobs fit in **918px** instead of
  4,096px, and the page falls from 5,468 → **~2,300px**
- **the row is a link and it hovers** (R3-7): the whole row takes a `--color-line-2` band that crosses
  the axis (Jitter's active-row band), and the bar lifts to the hue's `solid`
- rows separated by a **1px `--color-line` bottom rule**, no card fill (Operate, restated without shadow)
- ⛔ **`Inside a project` stops being a band of nine 110px tiles above the work.** Jitter nests by
  indent: a job inside a block indents one step under a `BL-0156 · Four-party escrow, live · 1 of 4`
  group row, and the group row's segment bar is the tile's bar, 8px tall. The nine tiles and their
  1,342px of page vanish into the list they describe.

### P5 · THE HEADER IS THE ONE CONTROL, AND IT FOLLOWS YOU (R3-3, R3-14 at 390)

Delete one of the two copies. The survivor is the field's **column header**: the six bands with the
counts from P3, the side toggle, the axis scale (`weeks · months`), and the record's present. It is
`position: sticky` at **both** widths — which is the fix for 11,063px of mobile page with no control in it.

**Motion source:** `motion://examples/react/scroll-hide-header` — **MotionScore S** — codex description:
*"A sticky header that hides when scrolling down and reappears when scrolling up. Uses
`useMotionValueEvent` to detect scroll direction."* It survives `§④.2` on its own terms: scrolling down
you are reading the manifest, scrolling up you are looking for the control, and it appears only in the
second case. ⛔ **I could not open the source.** Resolve `snap` for the control, `ui` for the bar.

### P6 · EXTENDING A DEADLINE IS DRAGGING THE BAR (R3-10)

The issuer's **Extend** does not open a date picker. It makes the bar's right end draggable **along the
axis it already sits on**, notched to days, with the new date and the cost of the extension counting up
beside the grip as you drag. You are moving the thing you are looking at.

**Motion sources, exactly as the codex returned them:**
- `motion://examples/react/carousel-ios-exposure-slider` — **MotionScore A** — *"a camera exposure slider
  interface with animated notches"*; APIs `motion, useMotionValue, useMotionValueEvent, useTransform,
  animate`. Demo: https://examples.motion.dev/react/carousel-ios-exposure-slider
- `motion://examples/react/number-radix-slider` — **MotionScore A** — *"AnimateNumber and Radix Slider to
  animate numbers to label a slider input"*; APIs `AnimateNumber, useMotionValue, useSpring, useVelocity`.
  Demo: https://examples.motion.dev/react/number-radix-slider

⛔ Source unread (see the note at the top). ⛔ `§④.4` binds: **no geometry read in a pointer handler** —
the axis's px-per-day is computed once on layout and the drag is a `useMotionValue` over it.

### P7 · `Hand on` IS COMPLETED (R3-15)

Above the confirm, three things the act asserts and the interface never asks for:

1. **A recipient** — a combobox over `lib/network.ts`, people you have settled with first, each row
   carrying their delivered count and standing, **and their own load** (see invention ②), because
   handing work to somebody already at 160% is a different decision.
2. **A price** — defaults to the consideration, editable down only, with the split in words:
   *"You keep £3.1k of £26.5k. That is not a fee — it is the part you already did."*
3. **An expiry** — 24h / 48h / until the deadline.

Then the chain, which is the part that makes it an act rather than a confirmation:

```
offered   → the row gains a 5th custody node and reads "offered to @x · 41h left", counting down
            against the SAME axis as the deadline, and its act set becomes exactly ["revoke"]
          → a row lands in their Inbox; their My Work grows an "Offered to you" band above Overdue
accepted  → custody moves · your count falls · theirs rises · both records carry it · money splits
declined  → back to `held`, and the row says who declined and when
expired   → back to `held`, and the row says the offer lapsed. It never silently vanishes.
```

**Keyboard:** `motion://ui/react/nav-command-palette` — Motion UI section, deps `motion` +
`@base-ui/react`, 3 files — *"a Cmd+K command palette with a fuzzy-filtered, keyboard-navigable list and
a shared-layout selection highlight."* Demo: https://motion.dev/ui/sections/react-nav-command-palette.
⚑ Needs `npx shadcn@latest add @motion/nav-command-palette`; a tab agent may not run it. Queued below.

### P8 · WHAT MUST MOVE WHEN AN ACT LANDS (R3-14)

Today: nothing. What the chain must touch, all of which already exists:

```
declare done → row.state = "delivered" → it LEAVES Overdue and TRAVELS to "Waiting on them"
             → overdue count falls · owed rises · atRisk falls
             → a row lands in the issuer's Inbox
             → their /work?side=issued offers "Tick it" → verified
             → the seal strikes on both records → the money moves in /money
```

| what | source, exactly as the codex returned it |
|---|---|
| the row **travels** band to band rather than vanishing | `motion://examples/react/animate-view-app-store` — **MotionScore B** — *"animating cards inspired by the iOS App Store using AnimateView's shared element transitions"*. `gentle`. Demo: https://examples.motion.dev/react/animate-view-app-store |
| the counts re-spring **when the act lands**, never on load | `motion://examples/react/number-trend` — **MotionScore A** — *"AnimateNumber's `trend` prop to control spin direction"*; APIs `AnimateNumber, motion, whileHover, whileTap, layoutId`. ⛔ the best `§④.2` fit in the tab: close a job and `overdue` spins **down**; take one and it spins **up**. `lively`. Demo: https://examples.motion.dev/react/number-trend |
| the second tick **draws** | `motion://examples/react/copy-button` — **MotionScore A** — *"icon swap, blur transitions, and pathLength checkmark draw"*; APIs `AnimatePresence, motion, animate, whileHover, whileTap, variants, layout`. Pairs with `motion://docs/react/react-svg-animation`. `lively`. Demo: https://examples.motion.dev/react/copy-button |
| every act that moves somebody else's position | `motion://ui/react/button-hold-to-confirm` — Motion UI section, deps `motion`, 3 files — *"a hold-to-confirm button with press-and-hold progress feedback"*. Replaces the two-click disclosure with one deliberate gesture whose progress **is** the consequence filling. Demo: https://motion.dev/ui/sections/react-button-hold-to-confirm |

### P9 · `/venture/[id]` BECOMES MY WORK'S PAGE (R3-5, R3-12, R3-13)

1. `const hue = SURFACE_HUE.work;` — ⛔ **or `ROUTES.md` gives the route to the Market.** One of the two
   is wrong; a member clicking from persimmon into azure is told by colour that they left. Round two
   marked this `raised`; it is still raised and I have built on `SURFACE_HUE.work`.
2. Delete the hero `Fig` row (`:62-66`); keep `KeyLine`. Name both people-counts: *"25 holding · 19 who
   issued"*.
3. `byState` enumerates **every** `BrickState` or `total` becomes the sum of what it enumerates — and
   `verified`/`settled` need a visible boundary, because they share `#12b76a`: a 2px paper gap, or
   `settled` drawn as the same green under a 45° hatch. An unlabelled 13.6% is worse than no bar.
4. ⛔ **Mark the member's rows.** This is the page's reason to exist and `"your"` appears **0 times** at
   390. Every row you hold or issued takes the tick line (SIGNATURE) and a `--color-brand` left rule; a
   band above the wall reads *"Four of these are yours"* and filters; the hero's third figure becomes
   *"£31.6k of it is yours"*.
5. A `← My Work` return, the same sticky column header, the same axis, and the 36-row cap `/work` uses.

### P10 · THE TWO META PANELS (`page.tsx:295-312`)

*"Why there is no grouping by field or price"* is an author's note occupying a full band below 27 jobs.
Its one true sentence — *"Sorted by deadline. The date is what a missed job costs you."* — is the column
header's subtitle, next to the sort.

The refusal stays, because a stated refusal is this product's voice, but it gains the number it was
refusing to enforce (invention ②) and the clause `§⑤.4` asks for:
*"Nothing limits how much an unproven member may hold. The cap would have to be a figure the Consensus
agreed, and there is no reading for it yet."*

### P11 · SMALLER, ALL MEASURED

- **the code on every row** (R3-6) — `SC-0122`, `--font-mono`, 11px, `--color-ink-3` (4.6:1)
- **`If you do nothing` comes out of the disclosure** (R3-8). Its four dates are the row's second line;
  the disclosure keeps only the grace clause. No 194px holes, because rows do not stretch
- **`BlockTag` stops spanning 382px of a 388px column** (`justifySelf: start`), and in its unlinked form
  stops being a pill: `--r-sm`, the hue's `room` ground, `deep` ink. **A pill that is not interactive is
  not a pill** — `SYSTEM-9`'s radius grammar, and it is queued below because `block.tsx` is shared
- **no countdown on a closed job** (R3-9)
- delete `Big` and the twenty unused imports (R3-17)

---

## REFERENCES

### Refero — every id, what was done with it, what it gave and what was refused

| id | what | opened | supplies / rejected |
|---|---|---|---|
| **`7d3f121e-0c79-4ef2-97e3-2f185eede08e`** | **Jitter**, animation timeline editor (screen, web) | ⛔ **image opened at full size** | ⛔ **The composition of P4.** Narrow label column with inline group headings · one shared axis ruled and ticked · **one playhead through every row with its value in a pill at its head** · capsule marks positioned on the axis · full-width active-row band crossing the axis · **~20px rows** · nesting by indent. **Rejected: its greys, its lavender, its dark top bar, 0-radius chrome, its px scale.** |
| **`a0f473eb-0310-4df5-b5f6-5bc124ad5954`** | **Operate** (style) | ⛔ **full style retrieved** | ⛔ **The ground and the density.** North star *"digital ledger, subtle grid"* · *"fine ruled lines… like a technical chart or archived record sheet"* · *"plotted inside the grid"* · density **compact**, `elementGap 8 / cardPadding 16 / sectionGap 42` · definition by **inset border, never a drop shadow** · ⛔ *"a left sidebar for meta-information like document date"* → the record's present in the margin. **Rejected: every green, `#e0e0e0`, muoto/denim/cinetype, 12/6/4px radii, accent violet, `6px 0 0 6px`, and every shadow — `SYSTEM-9 §②` forbids box-shadow, so the inset border becomes a 1px `--color-line` rule.** |
| `1cdc2817-…` (Wrike Gantt), `ce84037e-…` (Fibery roadmap) | Gantt / roadmap | metadata + descriptions | corroborate the shared-axis mechanism. Not built from: round two already took Wrike's workload view and a second Wrike would be building from the same well. |
| `024e753e-…` (Teal), `d05460bf-…`/`2b906e0c-…`/`8a713232-…` (Amie), `59a48cf3-…` (Programa), `b45cf47a-…` (GlossGenius), `fbe42104-…` (Pixso) | "my tasks with due dates", week grids, pipeline boards | metadata | ⛔ **Searched and rejected under §T.** Every one is a card/column board or a week grid grouped by date — what `/work` already is. Building from them is building from a mirror; that is the finding. |
| `46156b44-…` Uniswap Cup, `7a8c99db-…` 19–86 | round two's two styles | — | ⛔ **Deliberately not re-used.** Round two's proposal was never implemented, so citing its references again would make round three look like progress without producing any. The custody nodes it sourced survive inside the SIGNATURE and the citation stays with round two. |

### Motion+ — every URI, its APIs and its MotionScore, and **none of them opened**

⛔ **`ReadMcpResourceTool` is absent from this agent's toolset.** `mcp__motion-plus__search-motion-source`
returned the URIs below and instructed *"Read these URIs now before writing code"*; there is no tool that
can. **Nothing below is paraphrased beyond what the codex printed, and no duration, easing or curve is
invented — every timing resolves by name from `motion.theme.ts`.** The implementer must open each URI.

| URI | grade | codex description | where it goes | token |
|---|---|---|---|---|
| `motion://examples/react/scroll-hide-header` | **S** | sticky header hiding on scroll down, returning on scroll up; `useMotionValueEvent` for direction | **P5** — the manifest's spine, the fix for 11,063px of unreachable mobile page | `snap` / `ui` |
| `motion://examples/react/number-trend` | **A** | `AnimateNumber`'s `trend` prop controls spin direction; `AnimateNumber, motion, whileHover, whileTap, layoutId` | **P8** — `overdue` spins **down** when you close one, **up** when you take one | `lively` |
| `motion://examples/react/copy-button` | **A** | icon swap, blur transitions, **pathLength checkmark draw**; `AnimatePresence, motion, animate, whileHover, whileTap, variants, layout` | **P8** — the second tick draws rather than appears | `lively` |
| `motion://examples/react/carousel-ios-exposure-slider` | **A** | exposure slider with animated notches; `motion, useMotionValue, useMotionValueEvent, useTransform, animate` | **P6** — dragging a deadline along the axis, notched to days | `snap` |
| `motion://examples/react/number-radix-slider` | **A** | `AnimateNumber` + slider to label a slider input; `AnimateNumber, useMotionValue, useSpring, useVelocity` | **P6** — the new date and the cost counting beside the grip | `snap` |
| `motion://examples/react/animate-view-app-store` | **B** | `AnimateView` shared-element transitions between cards | **P8** — the row travels band to band | `gentle` |
| `motion://ui/react/button-hold-to-confirm` | Motion UI, `motion`, 3 files | press-and-hold progress feedback on a confirm button | **P2/P8** — every act that moves another person | `ui` |
| `motion://ui/react/nav-command-palette` | Motion UI, `motion` + `@base-ui/react`, 3 files | Cmd+K, fuzzy-filtered, keyboard-navigable, shared-layout selection highlight | **P7 / R3-16** — the tab has no keyboard route at all | `snap` |
| `motion://docs/react/react-svg-animation` | docs | `pathLength` | the SIGNATURE's segments and the today rule | `gentle` |
| `motion://docs/react/react-use-time` | docs | one clock for many elements | the breathing on rows inside their last tenth — **one driver, never one per row** | `ambient` |
| `motion://examples/react/exit-animation` | **S** | mount/unmount | already used correctly at `WorkActs.tsx:7-13` and cited in its own comment. **Keep** |

**Public demo pages for the Motion+ items above** (safe to share, and the only way to see them without
the source): https://examples.motion.dev/react/scroll-hide-header · /number-trend · /copy-button ·
/carousel-ios-exposure-slider · /number-radix-slider · /animate-view-app-store ·
https://motion.dev/ui/sections/react-button-hold-to-confirm · /react-nav-command-palette

---

## SIGNATURE

> # **THE TICK LINE**

**One 14px strip on every row, drawn across the manifest's shared date axis, split into two lanes: the
upper lane is YOUR tick, the lower lane is THEIRS.** It exists nowhere else in the product, and it is the
product's central claim — *nothing counts until both of you tick* — drawn as the shape of every row.

```
   issued        you took it        you ticked          they ticked
     ○───────────────◉━━━━━━━━━━━━━━━━━━◉                              ← your lane   (solid where done)
     ○───────────────◉ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ○            ← their lane  (dashed where owed)
                                        ┃ today                        ← one rule through every row
```

- **the lanes are positioned on the real axis**, not laid out. A node sits at the date it happened, so
  the gap between your tick and theirs is **visibly how long they have sat on it** — the fact this tab
  needs most and states nowhere. Today the same fact is the string *"1002d over"*
- **a job both parties ticked fuses**: the two lanes close into one `--color-verified` capsule and the
  seal strikes across it (`@keyframes strike` already exists, `globals.css:415`)
- **a delivered job** shows the upper lane solid and the lower lane an open dashed run ending in a hollow
  node — *"what you are waiting on"* as a shape
- **an overdue held job** shows both lanes ending **left of the today rule**, which no other mark on the
  page can say
- ⛔ **on the issued side the lanes swap.** The same object, the same reading, the other person's
  obligation. Every mark in this tab today is written for one side of a two-sided toggle; this one is not
- **a job handed on grows a fifth node and the rail visibly gets longer** — the honest statement that
  handing work on makes its journey longer, not shorter
- ⛔ **complete at rest.** Every node, every drawn segment and every dash is in the served markup at its
  real x. When an act lands the next segment draws (`pathLength`,
  `motion://examples/react/copy-button`, MotionScore A) and the node fills one step right
- **it cannot be read reversed.** Swap the lanes and it says the other party is waiting on you. That is
  `SYSTEM-9 §④.2` passed before any motion runs

**Why this and not round two's hand-over rail:** the rail drew *who holds it*. Measured today, that is
the question this tab answers **least** badly — `custody()` already prints a name and a sentence. The
question it fails completely is *who owes what to whom, and for how long*: the issued side has no verbs
(R3-10), the two ticks are invisible, and a closed job and a live one are told apart only by a word.
**The tick line answers the failing question and contains the rail** — the custody nodes are its nodes.
Nothing else in the product draws an obligation with two owners: `/market` draws a state, `/block` draws
an order, `/network` draws who has worked with whom. Today My Work has no signature object at all — its
Doorway is on fifteen tabs, its cards are on ten, its dark project tiles belong to `/block`, and its bar
is the shared `Deplete` that R3-11 says is unreadable in both directions.

---

## TWO INVENTIONS OF MY OWN

*(`INVENTED.md`'s contract: what, the condition it is bound to, how to reverse it. I propose; the builder
records.)*

### ① VISUAL / MOTION — **THE TODAY RULE, AND ITS PILL**

**What:** one 2px `--color-disputed` vertical rule drawn through **the entire manifest** at today's
position on the shared axis, from the sticky column header to the last row, carrying **`12 Sep 2026` in a
pill at its head** (Jitter `7d3f121e`, image opened). Every bar is placed against it.

**Bound to:** `NOW` against each `b.deadline`, and nothing else. It is not decoration that happens to be
red; it is the only line on the page whose x-position is a fact. If the axis is ever not a date axis, the
rule is removed with it.

**Motion:** it draws top-to-bottom once on arrival (`pathLength`, `motion://docs/react/react-svg-animation`,
`gentle`) and thereafter **breathes only where a bar's remaining span is inside its final tenth** —
`ambient`, and the existing `.drain-hot` keyframe (`globals.css:398-401`, already reduced-motion-guarded).
⛔ **Count is bounded by the number of rows in that state, not by the number of rows** (`§④.3`), and there
is **one** `useTime` driver for all of them (`motion://docs/react/react-use-time`), never one per row.

**Reversed how:** if the rule advanced and the bars stayed, late would read as early; if a bar grew
*toward* the rule instead of the rule advancing into it, urgency would read as progress. It cannot be
read backwards.

**At rest:** the rule is at today's real x and every bar at its real span in the served markup. Nothing is
gated on an observer. **To reverse:** delete the rule and the axis reverts to a labelled scale; every bar
keeps its position and the page stays correct, just harder to read — which is the test that it is an
addition and not a crutch.

### ② FUNCTIONAL — **THE WEEK YOU HAVE ALREADY PROMISED** (and it closes a loop back into `/market`)

**What:** the column header carries one sentence nobody asked for:
**"You have promised 34 days of work in the next 21."** Computed from the jobs you hold — each job's span
from now to its deadline, overlapped — against the days actually left. Beside it, the three jobs that
make it impossible, named. And beside each, the three exits this tab already owns — **hand back · hand on
· ask for more time** — which is the first time in this product those acts are offered *because of an
arithmetic result* rather than because you happened to scroll to that card.

**Bound to:** `sum(overlap(NOW → b.deadline))` over held, non-closed jobs, against `NOW → max(deadline)`.
It moves the moment you take a job, hand one on, or get an extension. **Under 1.0 it says so in one line
and takes no space.**

**What it replaces, and why the replacement is better:** `page.tsx:304-311` ships a panel admitting
*"Nothing limits how much an unproven member may hold."* That refusal is honest and inert — it names a
missing guardrail and does nothing. **The cap is the wrong answer; the reading is the right one.** Operate
puts meta-figures in the margin without enforcing anything; Wrike states `Daily capacity: 8h/d` beside
the allocation and blocks nothing. Pantara should never stop a member taking work and should always tell
them what they have already promised. ⛔ **No functionality is removed** — the refusal keeps its sentence
and gains the figure it was refusing to enforce.

**The chain, followed all the way:** over-committed → the three exits offered on the named jobs → *hand
on* opens P7's picker, **pre-filtered to people in that job's domain who are not themselves over 1.0** →
they accept → **your figure drops in front of you** (`AnimateNumber` with `trend` down,
`motion://examples/react/number-trend`, MotionScore A, `lively`) → and `lib/making.ts`'s acceptance
declaration reads the same figure, so a member at 160% stops being designated new work until they are
not. That last step is why this is worth more than a warning badge: it closes back into `/market`.

**Keyboard** (R3-16 — the tab has none): `⌘W` opens the over-commitment sheet from anywhere; `j`/`k` move
the manifest; `o` opens a row in place; `d` declares done behind hold-to-confirm
(`motion://ui/react/button-hold-to-confirm`). Palette pattern: `motion://ui/react/nav-command-palette`.

**To reverse:** delete the sentence; the refusal panel returns to its round-two wording and the Market's
declaration drops the `load < 1.0` term. Nothing else depends on it.

---

## PROPOSED — shared

**For the co-ordinating pass. I have edited nothing.** Ordered by how much evidence I have.

1. ⛔ **`scripts/walk.mjs` rule 13 cannot see either kind of dead control this tab ships.** It fails only
   a `<button>` with no `onClick`/`onKeyDown`/`onPointerDown` (`:254-269`). It therefore passes
   **(a)** 27 `Declare done` buttons that have a handler which sets one `useState` and touches nothing
   else (R3-1, R3-14), and **(b)** `/work?band=rest`, an `<a href>` whose target returns `200` and
   renders a byte-identical page (R3-2). Two mechanical rules that would have caught both:
   **13b · a filter link whose target renders the same row count as the unfiltered page is not a filter.**
   **13c · a surface that renders a count beside a group must render as many rows as it counted.**
   Round two proposed 13c after B1; B1 was fixed and 13c was not added, and R3-2 is the same class of
   fault three commits later.
2. ⛔ **Rule 17 is scoped to the rail and the topbar** (`walk.mjs:118-125`) and therefore cannot see the
   **1.05 : 1** in `/venture/[id]`'s hero (R3-5) — which is the single worst contrast value in the
   product and has now survived a round labelled fixed. The scoping decision is right in general and
   wrong in one place: **extend rule 17 to any text whose resolved background is `--color-brand-deep` or
   `--color-brand-deep2`.** That is two colours, it is the only place the default ink is invisible, and
   it would have failed this commit.
3. ⛔ **`src/components/prim.tsx:80-106` — `MemberName` should not be *able* to render invisibly.** Its
   own comment names the hazard and a caller walked into it anyway, twice. Detect the ground (read
   `--room-ink` off a custom property) or make `onDark` required inside `<Room tone="dark">`. **A comment
   is not a guard.**
4. ⛔ **`src/components/draw.tsx:201-215` — `Deplete` is self-contradicting** (R3-11): 1.5% crimson and
   100% crimson both mean "out of time", with no axis, anchor or end labels. It is used on more tabs than
   mine. Either it gains two end labels and an anchor, or it is replaced by a position on a shared axis.
5. ⛔ **`palette.ts:27-28` and `:31-32` — two pairs of states share one hue.** `verified` and `settled`
   are both `#12b76a`; `expired` and `returned` are both `#98a2b3`. Measured consequence on
   `/venture/ostium`: a 22.7% segment and a 50% segment abut as one 72.7% block under two legend entries
   (R3-12). Either the second of each pair gets a treatment (a hatch, a lighter `room` fill under the
   same ink) or the legend must stop naming them separately.
6. **A band colour must not be a state colour** (R3-18). `SYSTEM-9 §②` protects the twelve domain hues
   and confirm green; the six **state** inks need the same sentence, because a *time bucket* wearing
   `disputed` crimson beside a card wearing `disputed` crimson is the legend contradicting itself. This
   binds any tab that buckets by time.
7. **`src/components/block.tsx:56-77` — an unlinked `BlockTag` is a `<span>` at `--r-pill`, measured 382px
   wide in a 388px column** (R3-6's sibling). The radius grammar says a pill is *"you can act on this"*.
   Unlinked it should be `--r-sm` on the hue's `room`; linked it stays a pill, and then the shape tells
   the truth both times.
8. **Two Motion UI sections to install** (a tab agent may not run `npx shadcn@latest add`):
   `@motion/button-hold-to-confirm` and `@motion/nav-command-palette`, both restyled to Pantara tokens on
   arrival per `CLAUDE.md §④`. The pass should say where they landed.
9. **`--r-mark: 2px` needs to exist, or the radius grammar is not exhaustive.** Measured on `/work`:
   `2px` ×87, `3px` ×8, `5px` ×1; on `/venture/[id]` also `1.5px` ×4. These are **marks** — a 3×14 accent
   rule, an 8px block segment, a 6px waiting dot — not containers, so the five-radius grammar has nothing
   to say about them and every author invents one. Round two proposed this; 96 literals on one route say
   it did not land.
10. ⛔ **`ROUTES.md` and `page.tsx:24` still disagree about `/venture/[id]`** (R3-5's neighbour).
    ROUTES.md gives the route to My Work; the page sets `SURFACE_HUE.market` and the topbar renders
    azure. A tab agent cannot settle it because the answer decides who owns the route next round.
    **Marked `raised`; I have proposed `SURFACE_HUE.work` under P9 and built on that.**
11. **`SYSTEM-9 §⑤` wants a fourth rule, and this tab is the evidence:** *"a row carries its identifier."*
    Measured: 0 of 27 rows on `/work` print a job code, while 9 of them share a title with another row on
    the same page, three of them identically (R3-6). §⑤.3 already says a figure carries its denominator;
    the same discipline has to reach the thing being counted.
