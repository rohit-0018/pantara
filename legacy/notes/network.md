# network — round 3

**Read-only research pass. Route `/network`, owner files `src/app/network/page.tsx` and
`src/components/NetworkMap.tsx`. Every figure below was taken off the running dev server on 3300 with my
own Playwright instance — not the shared MCP browser, which another tab agent was driving (I navigated to
`/network` and the next `evaluate` returned `/seo?preview=1`; that is worth knowing for the co-ordinating
pass). Scripts are in the session scratchpad under `net-r3/`.**

⛔ **SOURCE OUTAGE, STATED RATHER THAN PAPERED OVER — AND IT IS NOW ROUND THREE RUNNING.**
`mcp__motion-plus__search-motion-source` **is** exposed this session and it answered: it returned the
resource link `motion://examples/react/number-radix-slider` and said in its own output *"Some MCP clients
hide those items from the model."* There is still **no MCP resource-reading tool** — `ToolSearch` for
`select:ReadMcpResourceTool,ListMcpResourcesTool` returns *No matching deferred tools found*, and
`+resource read list resources mcp` returns two unrelated tools. So **`motion://` URIs resolve to a name
and a description and nothing else.** Motion+ example source was again unobtainable. What I did instead:
fetched the two public doc pages I needed and quoted them **verbatim** below. Nothing is reconstructed
from a description.

---

## MEASURED

### The shape of the page

| | 1440 × 900 | 390 × 844 |
|---|---|---|
| HTTP | **200**, zero console errors, zero page errors | 200, clean |
| page height | **5,611 px** (round 2: 6,225) | **9,983 px** (round 2: 9,879) |
| served HTML | **571,697 bytes**, TTFB 222 / 256 / 263 ms over 3 runs | same |
| `.netmap` top | **y = 665** (round 2: 1,018 — the Doorway fix landed) | **y = 1,183** |
| the graph `<svg>` | **982 × 609**, top y = 787 | **362 × 224**, top y = 1,428 |
| horizontal overflow | 0 | 0 |
| controls in `<main>` | 109 links · 79 buttons · 0 inputs · 60 `tabindex=0` | identical |
| focusable inside `.netmap` | **127** (round 2: 8) | 127 |

**At 1440 the map's top edge is above the fold and 113 px of the picture with it. At 390 you scroll 1.4
viewports to reach the map's chrome and 1.7 viewports to reach the picture.**

### The graph itself, at rest

| | value |
|---|---|
| `<line>` | **180** |
| `<circle>` | 134 (60 discs + 60 haloes at `opacity:0` + 14 pulses) |
| node `<g>` | **60** |
| `<text>` | **1** — the string `You` |
| lines carrying a field colour | **36** — exactly your own edge count |
| lines drawn grey | **144** — of which only **10** take the `rim` whisper at `rgba(255,255,255,.03)`; the other **134** sit at `rgba(255,255,255,.1)` |
| pulses at rest | **14**, at both widths |
| node hit-box, 1440 | min 20 · max 65 · **58 of 60 under 44 px**, 10 under 24 |
| node hit-box, 390 | min **7** · max 24 · **60 of 60 under 44 px, 59 under 24** |

⛔ **The `rim` optimisation at `NetworkMap.tsx:307` almost never fires.** It needs both ends at ring > 1,
and with 36 ring-1 nodes against 23 ring-2 nodes almost every non-yours edge has a ring-1 end. So the
intended three-level hierarchy — yours in colour, near-rim at .1, rim-to-rim at .03 — collapses into
**36 coloured spokes on one undifferentiated grey mat of 134**. That is what the screenshot shows.

### Pointer cost — RE-MEASURED WITH THE MAP ON SCREEN, which is what I was asked to check

Method: `scrollIntoView({block:"center"})`, then **verified** the `<svg>` box was `top 146, bottom 755`
inside a 900-px viewport and that all 60 node centres were on screen, before a single pointer move. Sweep
= 24 node centres, 45 ms apart, `Emulation.setCPUThrottlingRate` via CDP, frames from `requestAnimationFrame`
and long tasks from `PerformanceObserver`.

| | idle (pointer parked off-canvas) | sweep across 24 nodes | sweep across roll rows |
|---|---|---|---|
| **1×** | avg 16.7 · p95 16.7 · max 16.8 · 0 LT | avg **17.1** · p95 16.7 · max 33.4 · 0 LT | avg 16.7 · 0 LT |
| **4×** | avg 16.7 · p95 16.7 · 0 LT | avg **17.1** · p95 16.8 · max 33.4 · **0 LT** | avg 17.6 · p95 33.4 · 0 LT |
| **6×** | avg 16.7 · p95 16.8 · 0 LT | avg **20.1** · p95 33.4 · max 66.6 · **2 LT, longest 55 ms** | avg 25.8 · p95 50.0 |

⛔ **ROUND TWO'S FIX HOLDS, AND IT HOLDS ON SCREEN.** At 4× CPU the pointer frame went **82.6 ms → 17.1 ms**
and **14 long tasks → 0**. At 6× it went **179.3 ms → 20.1 ms** and **24 long tasks → 2**. Taking hover out
of React was the right diagnosis and the right cure; I can find no residual React work in the pointer path.
The one thing left at 6× is the `pull()` handler's own `querySelectorAll` over the whole `<svg>` — three
selector passes per move — which is why the **roll** sweep (25.8 ms avg at 6×) is slightly worse than the
node sweep: a roll row and a node call the identical function. It is a small cost and I am not filing it as
a fault; it is the ceiling if anyone wants the last 4 ms.

### What hover actually does — read out of the DOM, not the source

| | `<text>` on the canvas | `.lit` elements | `svg.pulling` |
|---|---|---|---|
| at rest | **1** (`You`) | 0 | false |
| **while hovering a node** | **1** (`You`) | 25 | true |
| after clicking that node | **13** | 25 | true |

⛔ **Hovering a person tells you nothing.** Twenty-five elements light up and **not one name appears.**
The label gate at `NetworkMap.tsx:400` is `isMe || isSel || (pulling && lit)`, and `pulling` is
`sel !== me` — React state that the pointer, correctly, no longer writes. So the round-two performance fix
silently removed the hover label and nobody measured it. Sixty anonymous discs, and the only way to learn
who one is, is to click it.

### Depth

`d=1` → 37 nodes, 180 lines. `d=2` → 60 nodes, 180 lines. `d=3` → **60 nodes, 180 lines, identical
`geomHash` and `lineHash` to `d=2`** (I hashed every node `transform` and every line's `x1,y1,x2,y2`,
sorted: `-242312690` / `-15472107` both times). The **control** is fixed — depth 3 renders as a dashed
non-link with `aria-label` *"Depth 3 reaches nobody new…"*, which is honest and good. The **route** is not:
`/network?d=3` is still reachable by typing and serves the depth-2 map under a depth-3 URL.

### The banner, and the numbers

| where | string | measured |
|---|---|---|
| Doorway figure 3 | `807` confirmed lines on the whole platform | `E.length` |
| Doorway way-card | `705` lines inside your reach | `g.totalLinks` |
| map banner | `Drawing 180 of the 705 lines inside your reach — every one of yours, and the heaviest of the rest.` | — |
| map banner | `525 are in the record and not drawn, and none of them is yours…` | — |
| at `?d=1` | `Drawing 180 of the 336 … 156 are in the record and not drawn` | — |

Round two's B2 and B3 are genuinely closed: every figure names what it counts and the false remedy
sentence is gone. **But the apology now costs more than it should.** Banner height **56 px at 1440 (9% of
the 609 px picture)** and **93 px at 390 — 41% of the 224 px picture it apologises for.**

### Growth

- Served HTML for `?m=growth`: **180 `<line>`, 180 `<circle>`**. On screen at 200 ms: **180 lines**. At 2 s:
  180 lines, button reads **`Replay`**, slider at `1000`, date `12 Oct 26`. **Round two's B5 is closed —
  the finished map is the resting state and the replay is a control.**
- Pressing Replay: lines go **3 → 9 → 25 → 37 → 57 → 82 → 110 → 167** over 5.6 s, nodes 15 → 59.
- **`pathLength` / `strokeDasharray` on drawing lines: 0.** No edge draws itself; each one pops in at full
  length. The replay is a slideshow of appearances, not a drawing.

### Reduced motion

`prefers-reduced-motion: reduce` → pulse group has **0 children**, circles 134 → 120, lines 180, nodes 60,
texts 1. Correct: the map is complete and still.

### Contrast — computed from the element's own painted stack, including its OWN background

⛔ **I found and fixed a measurement bug before filing anything.** My first probe walked from
`el.parentElement` and reported `Read their record` at **16.88:1**. Text paints on top of its own
element's background; including it gives **3.31:1**. Every ratio below includes the element's own fill,
resolved by compositing the whole ancestor chain over paper. Sanity-checked against the tokens:
`--color-brand-deep #160c27` → `rgb(22,12,39)` ✓; `+ rgba(255,255,255,.05)` → `rgb(34,24,50)` ✓;
`+ .06` → `rgb(47,38,62)` ✓; the selected roll row `+ .14` → `rgb(65,56,79)` ✓.

| ratio | need | n | element | colour on ground |
|---|---|---|---|---|
| **3.15** | 4.5 | 4 | the four `Stat` labels — `standing` · `jobs confirmed` · `people worked with` · `first line drawn` | `#7d7095` on `rgb(47,38,62)` |
| **3.31** | 4.5 | 1 | **`Read their record` — the map's primary action** | `#fff` on `--color-brand` |
| **3.31** | 4.5 | 1 | the selected depth chip `2` | `#fff` on `--color-brand` |
| **3.31** | 4.5 | 8 | `Ask for an introduction` (`ActBtn`, shared) | `#fff` on `--color-brand` |
| **3.72** | 4.5 | 3 | `you` under the name · `FIELDS ON THE LINE` · `ROOMS IN COMMON` | `#7d7095` on `rgb(34,24,50)` |
| **4.14** | 4.5 | 2 | the dashed depth `3` · the mode `asks` line | `#7d7095` on `rgb(22,12,39)` |
| **4.42** | 4.5 | 4 | the way-card figures in the Doorway | `--color-ink-3` on `rgb(226,231,243)` |

**`--color-oink-3` fails on all three dark grounds this tab paints.** Identical at 1440 and 390.
`walk` rule 17 is still scoped to `.rail, header` (`scripts/walk.mjs:127`), so none of this is caught.

### Radius grammar

Route census: `9999px ×222 · 10px ×118 · 20px ×24 · 14px ×13 · 40px ×2`, plus `3px ×5 · 1.5px ×4`
icon-internal `<rect>`s. **The stray 99px round two found is gone.** Inside `.netmap`:

- **7 free-standing interactive controls render at `10px`** where SYSTEM-9's grammar says `--r-pill`:
  Reach · Rooms · Fields · Growth · Depth 1 · Depth 2 · **Read their record**.
- 60 roll rows also render at `10px` — and those, I think, are *right*, which is a hole in the grammar
  (see PROPOSED — shared §6).
- One raw literal remains: `NetworkMap.tsx:590`, `borderRadius: 10` in `Stat`. Ten `var(--r-xs)` and one
  `var(--r-pill)` elsewhere in the file, so round two's sweep stopped one short.

### The Roll

| | 1440 | 390 |
|---|---|---|
| rows | **60** | 60 |
| row height | 44 px | 44 px |
| container height | **306 px** | **287 px** |
| `scrollHeight` | **2,758 px** | 2,758 px |
| **hidden inside the scroller** | **2,452 px — 54 of 60 rows** | **2,471 px — 54 of 60 rows** |
| search / filter | **none** | none |

### Page structure at 1440

| y | height | what |
|---|---|---|
| 66 | 599 | Doorway |
| 665 | **829** | `#map` |
| 1,524 | **725** | `Projects held up` — 3 blocks, 5 brick rows |
| 2,279 | **2,277** | `#blocked` → heading `What is stuck` — 3 ventures, 8 bricks, **40 people-pills, 0 buttons**, 7 `No holder` refusals |
| 4,586 | 270 | `#rooms` → `Pairs neither of you searched for` — 8 cards, scroller 2,506 px wide in 1,300 |
| 4,886 | 645 | `#reach` — 6 panels, `auto-fit minmax(330px,1fr)` |
| 5,205 | 326 | `#your-rooms`, nested inside `#reach` |

`#blocked` is **41% of the page at 1440 and 43% at 390** and renders **3 of the 13 ventures its own
way-card counts**.

### Language

`"Nobody has taken it."` appears **20 times** in the served document; the exact string
`"No holder. Nobody has taken it."` **14 times**. Round two counted 9 on one screen. It is now the most
repeated sentence in the document.

---

## BROKEN

**N1 · Hovering a node produces no name at all.** `src/components/NetworkMap.tsx:400`
(`{(isMe || isSel || (pulling && lit)) && <text …>}`) read together with `:137-138`
(`const near = sel; const pulling = sel !== me;`). Reproduce: `/network`, scroll the map into view, hover
any disc, count `document.querySelectorAll('svg.nmap text').length` → **1**, and it is `You`. Click the
same disc → **13**. Twenty-five elements light and zero of them say who they are. The `aria-label` carries
the name, so a screen reader is better served than a sighted mouse user.

**N2 · At rest the map's primary action is mislabelled and points at you.** `NetworkMap.tsx:501-505`.
`sel` initialises to `me` (`:56`), so on first paint the inspector reads **You / you / 92 standing** and the
button underneath reads **`Read their record`** with `href="/record/ines"` — measured, that exact href.
"Their" is your own record. The same block gets `d.ring === 0` right twice at `:464-465` (`people worked
with`, `first line drawn`) and wrong three times: the button, and the eyebrows `FIELDS ON THE LINE`
(`:470`) and `ROOMS IN COMMON` (`:481`) — in common with whom, when the subject is you.

**N3 · The Roll hides 54 of the 60 people it says it holds.** `NetworkMap.tsx:546-549` —
`maxHeight: "clamp(132px, 34vh, 420px)"` with `overflowY: auto`. Measured: `scrollHeight 2758`,
client height **306 px at 1440 and 287 px at 390**, **6 rows visible of 60**. The header above it says
`Everybody on the map · 60`. It is also a scroll container inside the page scroller with no search field,
so the only way to find a named person among sixty is to scroll a 306-px well.

**N4 · `#blocked` names the people who can unblock a job and offers no way to ask any of them.**
`src/app/network/page.tsx:194-257`. Measured inside `#blocked`: **40 `<a href="/record/…">` people-pills,
0 `<button>`**. Round two's dead-`<span>` fault is genuinely fixed — every pill is a link now — but the
section's whole purpose is "who could fill it" and the only offered act is *read their record*.
`MEMBER_BY_HANDLE[via].consent.introductionPrice` exists in the data, `consent.mayIntroduce` is enforced
at `network.ts:138` and `:344`, and neither is printed anywhere on this route. The `Pairs` shelf 2,300 px
below has `Ask for an introduction` (`page.tsx:288`); the section that actually needs it does not.

**N5 · `Edge.render` is still computed and still read by nobody.** `src/lib/network.ts:23` declares it,
`:62` computes `named | unnamed` from both parties' `consent.shownInNetwork`, and a grep of the whole of
`src/` finds the identifier on **exactly those two lines and nowhere else**. The consent gate that
*excludes* a pair works (`:61`); the gate that *anonymises* a one-sided pair has never rendered a pixel.
A member who never opted in is still drawn fully named whenever the other party did. This was round two's
B10 and round two's invention ②; neither landed.

**N6 · Round two's B14 was not fixed, and I can count it.** `src/app/network/page.tsx`. Eleven imported
identifiers appear **exactly once** in the file — on their own import line: `Room` · `Btn` · `Empty` ·
`Seal` · `BrickCard` · `ACTIVE` · `VENTURES` · `JURISDICTION_NAME` · `compact` · `totalGbp` · `hash`. And
`function Fig` at `page.tsx:432-439` is called from nowhere; it is the only consumer of `SpringNum`, which
is why `SpringNum` grep-counts 2. Reproduce:
`for s in Room Btn Empty Seal BrickCard ACTIVE VENTURES JURISDICTION_NAME compact totalGbp hash; do grep -c "\b$s\b" src/app/network/page.tsx; done` → eleven `1`s.

**N7 · The `rim` whisper fires for 10 of 144 grey lines, so the map has two levels where it was designed
to have three.** `NetworkMap.tsx:307` (`const rim = ringOf(l.a) > 1 && ringOf(l.b) > 1`) and `:314`.
Measured by computed stroke: `rgba(255,255,255,.1) ×134`, `rgba(255,255,255,.03) ×10`, coloured `×36`.
At depth 2 the ring-1 population (36) is larger than ring 2 (23), so nearly every rest-edge has a ring-1
end and takes the loud grey. The result on screen is a single grey mat, which is exactly the hairball the
cut at `network.ts:405` was supposed to prevent.

**N8 · The apology is 41% of the picture at 390.** `NetworkMap.tsx:268-294`. Measured: banner **93 px**,
`<svg>` **224 px**. Two sentences and four wrapped lines to explain a 362 × 224 figure in which 60 discs
are 7–24 px wide and 59 of 60 are under 24 px. Both facts are true; together they say the phone rendering
is not worth the words spent defending it.

**N9 · A selection cannot be linked, shared or reloaded.** `NetworkMap.tsx:56`. Measured: click a node,
`page.url()` is still `http://localhost:3300/network` — no `?sel=`. Worth recording that the other half of
round two's B7 **is** fixed and by a mechanism nobody wrote down: mode links are Next client-side
navigations that preserve the component instance, so I clicked Esther, clicked `Rooms`, and the inspector
still read **Esther Nyong'o** at `?m=rooms&d=2`. Selection survives a mode change; it does not survive a
reload, a share or a back button.

**N10 · `/network?d=3` serves the depth-2 map under a depth-3 URL.** `src/lib/network.ts:338-349`.
Identical node and line hashes, identical `525 not drawn`. The control is honest; the route is not. One
line in `page.tsx:31` clamps to `maxUsefulDepth` instead of `3`, and the URL stops lying too.

**N11 · Twenty identical refusals in one document.** `src/lib/network.ts:209` and `:503` both hard-code
`"Nobody has taken it."`. `curl … | grep -c` → **20** occurrences, 14 of them the full
`"No holder. Nobody has taken it."`. SYSTEM-9 §⑤ rule 4 asks a refusal to state what is missing; this one
states the same nothing twenty times on one scroll, when `b.state`, `b.deadline`, `b.designated` and
`unlocks(b.code).length` are all in hand at the point it is written.

**N12 · Seven free-standing controls in the map are drawn as control surfaces, not as acts.**
`NetworkMap.tsx:202, 247, 254, 502` — `var(--r-xs)` on the four mode links, the depth chips and
`Read their record`. SYSTEM-9's radius grammar: `9999px` means *you can act on this*. Measured 10px on
all seven. Plus the one surviving raw literal at `:590`.

---

## PROPOSED — what this tab should BECOME

### ⛔ §T — the reference furthest from what this already is, and why the graph is not the answer

**Look at what the canvas actually encodes.** 982 × 609 px, 374 SVG elements, and the position of a node
carries exactly two facts: *angle* (arbitrary — index order round a circle) and *radius* (ring, which has
two values). Colour carries the field, width carries a job count. **Everything else on that canvas is
decoration, and 144 of the 180 lines are grey noise.** It is a starburst of you: thirty-six spokes leaving
one orange disc, fifty-nine identical grey dots, one label.

Round two's §T answer was Uniswap Cup and Operate, and it was right about the *rhythm*. Round three goes
further, because I opened two screens that answer the question the graph cannot: **how do you show sixty
relationships, each with a history, without a hairball?**

**SOUNDTRAP — refero screen `8925ee50-f4c7-4939-aa0e-c6b3a5f5e992`, IMAGE OPENED IN FULL.** Ten full-width
lanes stacked under one shared timeline ruler; a narrow left control strip naming every lane; one hue per
lane; **a single vertical playhead crossing every lane at once**; transport centred at the bottom. This is
maximally far from a radial graph and it is the exact shape of the data: one lane per relationship, marks
at their real dates, one cut line.

**KRISP — refero screen `5cd4e3e2-4fb0-4b13-9b0f-ae7d7bc7ec25`, IMAGE OPENED IN FULL.** The light-ground
half of the same idea: a **single thin band** at the top made of coloured segments — one per party — on a
shared time axis with start and end stamps at its ends and the transport in its middle; and beneath it the
same history expanded as named rows, each anchored by a vertical coloured rule in a left gutter.

**FONTS IN USE — refero style `470e5fb7-8e29-4b30-acc5-fb2907d86b51`, OPENED IN FULL.** The archive
discipline that holds it together: *"Do not introduce chromatic colours outside the established monochrome
for any UI elements; reserve colour for content itself"*, 10 px element gap, 30 px section gap, compact
density, content-as-imagery. That sentence is SYSTEM-9's Spotify mechanism arrived at independently, which
is the strongest endorsement it could get. **Its `#000`/`#fff`, its 2 px radii and its condensed faces are
rejected outright** — Pantara is paper, ink Violet, persimmon and five radius tokens.

---

### P1 · THE REGISTER — the tab's real object, and the one that makes its sentence visible

**The Network's whole claim is one sentence in the door: *a line exists only where both parties ticked
the job.* Nothing on the screen has ever said it.** A line on the graph cannot show two ticks, cannot name
the job, cannot say when, and cannot say which of the two did the work.

**One row per relationship, on one shared time axis.**

```
 ┌ left gutter, 210px ────────┬ the lane ───────────────────────────────────────┐
 │ ◐ Kasper Mikkelsen         │  ──┬───────┬──┬─────────────────┬──────┬────── │  9   £212k
 │   worked with directly · 92│    ╿       ╿  ╽                 ╿      ╽       │
 └────────────────────────────┴───────────────────╎────────────────────────────┘
   2023 ────────────────────────────────────────  ╎ playhead: 12 Oct 26 ─────── today
```

- one **rule** per relationship, from your first job together to today;
- one **mark** per confirmed job, at its real date, in that job's field `solid`;
- **the mark's side says which way the work went** — above the rule *you delivered*, below *they
  delivered*. That is what round eight's fourteen travelling pulses were trying to say, said statically
  and correct at rest;
- **the mark is a double stroke** — your tick and theirs — because it exists only where both are on the
  record. The sentence in the door becomes the smallest unit of the picture;
- a row whose `Edge.render === "unnamed"` draws **greyed with the name withheld and one open cap**, which
  is the first time `network.ts:62` has ever rendered anything (**N5**).

⛔ **AND IT IS CHEAPER THAN WHAT IS THERE.** Measured: your node's `jobs` figure is **57** — every
confirmed job across your 36 edges — and the register draws **36 rules + 57 marks + 36 rows of chrome
≈ 130 elements** against today's **180 lines + 134 circles + 60 groups = 374**. Less than half the DOM,
strictly more information, and the count is bounded by *your counterparty list*, never by the record's
size.

**At 390 it is the same object.** 36 rows × 44 px, every row a touch target, every row carrying the name
the 7-px disc could not. That answers **N8** by deleting the thing being apologised for rather than
apologising better.

**The Roll survives as the register's index**, not as a second list: it keeps its 44 px rows, gains a
filter field, and stops being a 306-px well hiding 54 of 60 people (**N3**).

### P2 · Three modes become two readings, and the tab gains a question it never asked

⛔ **Reach, Rooms and Fields are not three questions. They are three `x,y` assignments for one question.**
`network.ts:433-474` — same nodes, same 180 links, different trigonometry. Measured: identical counts in
all three. So:

| today | proposed |
|---|---|
| `Reach` `Rooms` `Fields` `Growth` + `Depth 1 2 3` | `Map` `Register` + `grouped by: distance · room · field` + `Depth 1 2` |

Seven controls become five, one genuinely new reading appears, and **the growth replay stops being a
fourth mode and becomes the register's playhead** — because a replay of *when* belongs on the axis that is
already *when*. One scrubber, on the picture, instead of a bare `<input type=range>` parked under it
(`NetworkMap.tsx:419`).

### P3 · Hover says the name — without giving back the 82.6 ms

**N1 is the tab's worst fault and the naive fix would undo round two's best work.** So the label is **one
`<text>` element for the whole canvas**, created once, moved and filled by the DOM write that `pull()`
already performs. No React render, no per-node element, no new listener.

```tsx
/* ⛔ ROUND THREE · HOVER LIT TWENTY-FIVE ELEMENTS AND NAMED NOBODY.
   Measured: text nodes on the canvas = 1 at rest, 1 while hovering, 13 after a
   click. The label gate reads `pulling`, which is React state the pointer no
   longer writes — correctly, because writing it cost 82.6ms a frame at 4x.
   So the name is ONE element for the whole canvas, moved by the same DOM write
   the pointer already does. One label that TRAVELS reads as one instrument
   pointing; sixty that appear and vanish read as tooltips.
   ⛔ BOUND: exactly one <text> node, whatever the record holds.
   MOTION SOURCE · none. It is a DOM write inside an existing pointer handler,
   deliberately not an animation — SYSTEM-9 §④ rule 4 forbids reading geometry
   in a pointer handler and this reads none: x and y come from the node's own
   data attributes, written at render. */
const pull = React.useCallback((h: string | null) => {
  const svg = svgRef.current, lab = labelRef.current;
  if (!svg || !lab) return;
  for (const el of litRef.current) el.classList.remove("lit");
  litRef.current = [];
  svg.classList.toggle("pulling", h !== null);
  lab.style.display = h ? "" : "none";
  if (!h) return;
  const g = svg.querySelector<SVGGElement>(`[data-n="${CSS.escape(h)}"]`);
  if (g) {
    lab.setAttribute("x", g.dataset.x!);
    lab.setAttribute("y", String(Number(g.dataset.y) + Number(g.dataset.r) + 15));
    lab.textContent = g.dataset.name!;           /* written at render, not measured */
  }
  …
}, [neighbours]);
```

### P4 · The resting state stops being about you-as-a-stranger

**N2**, three lines:

- `d.ring === 0` → the act reads **`Open your own record`**, not `Read their record`;
- eyebrow `FIELDS ON THE LINE` → **`FIELDS YOU WORK IN`** when `ring === 0`;
- eyebrow `ROOMS IN COMMON` → **`ROOMS YOU ARE IN`** when `ring === 0`.

And the white-on-persimmon act at **3.31:1** becomes persimmon ink on `rgba(255,255,255,.92)`, which
measures over 7:1 on this ground and makes the one act on the panel the brightest object on it.

### P5 · The grey mat becomes one path, and the cut disappears

**N7** plus the two banner lines. 144 grey lines is 144 reconciled SVG elements carrying no readable
information. Join them into one `d` string:

```tsx
/* ⛔ ROUND THREE · THE LINES THAT ARE NOT YOURS ARE TEXTURE, NOT STATEMENT.
   Measured by computed stroke: 36 coloured (yours), 134 at rgba(255,255,255,.1),
   10 at .03 — so the three-level hierarchy at NetworkMap.tsx:307 collapses to
   two, because at depth 2 ring-1 (36) outnumbers ring-2 (23) and almost every
   rest-edge has a ring-1 end. One <path> is one element whatever it holds, so
   the cut at network.ts:405 stops being needed and `undrawn` goes to 0.
   ⛔ BOUND: one element. Not one per edge, one. */
const backdrop = React.useMemo(
  () => rest.map((l) => `M${byH[l.a].x} ${byH[l.a].y}L${byH[l.b].x} ${byH[l.b].y}`).join(""),
  [rest, byH],
);
<path d={backdrop} fill="none" stroke="rgba(255,255,255,.07)" strokeWidth={0.7} />
```

Then `MAX_LINKS` governs only the *interactive* set, `undrawn` is **0**, and the 56 px / 93 px banner
(**N8**) is deleted rather than reworded. **A map that hides nothing does not need to confess.**

### P6 · The playhead, and the only two animations the register needs

**MOTION SOURCE · `motion://docs/react/react-use-motion-value-event`** — URI **not resolvable** (no
resource tool); public page fetched, verbatim:

> *"Fire events when the value of a motion value changes."*

```jsx
import { useMotionValueEvent } from "motion/react"

const color = useMotionValue("#00f")

useMotionValueEvent(color, "change", (latest) => {
  console.log(latest)
})
```

```jsx
useEffect(() => {
  const doSomething = () => {}

  const unsubX = x.on("change", doSomething)
  const unsubY = y.on("change", doSomething)

  return () => {
    unsubX()
    unsubY()
  }
}, [x, y])
```

Applied: **`cut` becomes a `MotionValue<number>`, not React state.** The playhead is a `motion.line` with
`style={{ x }}`; every lane's mark reads the same value through `useTransform` for its own opacity.
Dragging the scrubber then costs **zero React renders across 36 lanes and 57 marks** — the same lesson
round two proved on the pointer, applied to the one control that still writes state 60 times a second
(`NetworkMap.tsx:420`, `setT` inside `onChange`, and `:112`, `setT` inside a `requestAnimationFrame`).

**MOTION SOURCE · `motion://docs/react/react-svg-animation`** — URI **not resolvable**; public page
fetched, verbatim:

> *"pathLength: total drawn length · pathSpacing: length between segments · pathOffset: where the segment
> starts"* — *"Each operates as a 0-1 progress value, where 1 represents the total line length."*

```jsx
<motion.path
  d={d}
  initial={{ pathLength: 0 }}
  animate={{ pathLength: 1 }}
/>
```

Applied: a mark whose date the playhead **crosses in that frame** draws its two ticks, yours then theirs.
Measured bound: **57 marks over a 6-second replay is 0.16 marks a frame at 60 fps**; the cap is 8
concurrent and nothing draws when the scrubber is dragged backwards. That is **N-nothing-at-all** compared
with today, where the replay pops 167 lines into existence with `pathLength: 0` on none of them.

The scrubber's readout carries the two figures that make a replay mean something — **people** and
**confirmed jobs at the cut**, both already computable from `formationSeries` (`network.ts:287-293`, which
today feeds one date). `motion://examples/react/number-radix-slider` is the exact shape — *"AnimateNumber
and Radix Slider to animate numbers to label a slider input"*, MotionScore A — and **its source was not
retrievable**; nothing is reconstructed from that description. `AnimateNumber` is installed
(`motion-plus` 2.12.0) and already wrapped at `src/components/draw.tsx:92`, so `SpringNum` is the local
take.

### P7 · `#blocked` gets the act it exists for

**N4.** Every candidate row gains one `ActBtn`, and the act differs by distance because the relationship
differs by distance:

- ring 1 → **`Offer them the job`** — you have already worked together; there is nothing to introduce.
- ring 2 → **`Ask {via} to introduce you · {introductionPrice} credits, their stated price`** — the price
  is `MEMBER_BY_HANDLE[c.via[0]].consent.introductionPrice`, which exists and has never been printed on
  this route, while `page.tsx:288`'s success copy already promises *"at their stated price"*.
- `mayIntroduce === "nobody"` → **no button and a refusal that names the clause**: *"{name} does not take
  introductions. Reach them through a job on the Market instead."* SYSTEM-9 rule 7: a refusal names its
  own clause.

And the twenty identical refusals (**N11**) carry their own figures, which the record already holds:
*"open 34 days · 0 of 3 designated holders answered · 2 jobs wait on it"* — `unlocks(b.code)` is already
computed two functions away at `network.ts:498`.

### P8 · The page's own shape

- **`#blocked` (2,277 px, 3 of 13 ventures) and `Projects held up` (725 px) ask the same question of two
  objects, and `network.ts:483-488` argues in writing that the block is the right one.** Fold the
  candidate list into `Projects held up` and cut the venture section. Nothing is lost: candidates,
  refusals and state marks all move; the page loses ~1,500 px of the wrong object.
- The way-card reads **`What is blocked`** and lands on a heading reading **`What is stuck`**. One noun.
- The card counts **13** and the section renders **3**. Either it says *`3 of 13`* or it renders 13.
- `page.tsx:432-439` `function Fig` and the eleven dead imports go (**N6**).
- `page.tsx:31` clamps depth to `maxUsefulDepth` (**N10**), and `sel` joins the query string (**N9**), so
  a person can send somebody the map of one relationship.

---

## REFERENCES

**refero — screens (images opened are marked)**

| id | what it is | what it supplied / what was rejected |
|---|---|---|
| `8925ee50-f4c7-4939-aa0e-c6b3a5f5e992` | **Soundtrap multitrack editor** — **IMAGE OPENED IN FULL** | ⛔ **the §T reference.** Stacked full-width lanes under one shared timeline ruler, a narrow left control strip naming each lane, one hue per lane, **a single playhead crossing every lane at once**, transport centred below. P1 and P6 are this composition. **REJECTED: its near-black chrome, its saturated rainbow, its 0 px corners and its density of ten lanes in 300 px** — Pantara's register is 44 px a row and uses the twelve domain hues it already owns |
| `5cd4e3e2-4fb0-4b13-9b0f-ae7d7bc7ec25` | **Krisp transcript + speaker timeline** — **IMAGE OPENED IN FULL** | the light-ground half: a **single thin band** of coloured segments on a shared axis with stamps at both ends and the transport in its middle, above the same history as named rows with a coloured rule per row in a left gutter. The compressed summary band above the register comes from here. **REJECTED: its lavender chrome and its avatar-emoji row** |
| `b45d348e-68e6-4d55-951e-726be89edda5` | Memotron graph explorer (round two opened it) | **re-rejected on §T grounds.** It is what this tab already is, and round two's finding stands: it labels all seven of its nodes and this map labels one of sixty |
| `a651d4c1-f555-40ac-8041-8a1aa4d31985` | Memotron overview, dark graph canvas | searched and **rejected** — the closest thing in the corpus to the current build, which is the definition of the wrong reference |
| `bc15ca45-76df-4b01-b383-18c10d2a0971` | W&B parallel coordinates (round two) | noted, **not taken this round** — named vertical axes with ribbons is a third reading and the tab does not need three |

**refero — styles**

| id | what it is | what it supplied / what was rejected |
|---|---|---|
| `470e5fb7-8e29-4b30-acc5-fb2907d86b51` | **Fonts In Use** — **OPENED IN FULL** | the archive discipline: *"reserve colour for content itself"*, *"no prominent box-shadows; subtle differentiation with gray backgrounds suffices"*, 10 px element gap / 30 px section gap, compact density, content-as-imagery. Independent confirmation of SYSTEM-9 §②. **REJECTED: `#000`/`#fff`, the 2 px radii, Benton Sans RE and Relay Cond, the 1180 px cap** |
| `a0f473eb-…` · `7a8c99db-…` · `46156b44-…` | Operate · 19–86 · Uniswap Cup (round two) | carried forward unchanged: the ruled ledger ground, the 1 px register rhythm, the accent reserved for the decided outcome |
| `c0ca42f7-295b-4748-b19e-0bae998fa04a` | Relate.app directory | searched, **rejected** — a utility directory on white with 0 px corners; it would flatten the tab into the Market |

**refero — flows**

⛔ **Searched `"requesting an introduction to someone through a mutual connection"` with `platform: "web"`
and the corpus returned nothing of the kind** — eighteen pages of signup, onboarding and checkout funnels
(Shopify 5390, Airbnb 6005, Care.com 12236, Spyglass 13452). **There is no introduction-request flow in
refero.** So P7's flow is built from the product's own mechanism — `ActBtn`'s ask/done contract, already
on this page at `page.tsx:288` — and not from a reference, and I am saying so rather than inventing a
source.

**Motion+ / Motion — every URI, and whether it resolved**

| URI | resolved? | what it supplies |
|---|---|---|
| `motion://docs/react/react-use-motion-value-event` | ⚑ **URI not resolvable** (no resource tool); public page fetched, quoted verbatim in P6 | **P6.** `cut` becomes a motion value; 36 lanes and 57 marks subscribe without a React render |
| `motion://docs/react/react-svg-animation` | ⚑ same — public page fetched, quoted verbatim in P6 | **P6.** `pathLength` 0 → 1 on the double tick. *"a 0-1 progress value, where 1 represents the total line length"* |
| `motion://docs/react/react-motion-value` | named by the codex, page not fetched | *"Composable animatable values that can update styles without re-renders"* — the principle P6 rests on |
| `motion://docs/react/react-use-transform` | ⚑ not resolvable; round two fetched it | already in the build at `NetworkMap.tsx:610-615` and correct |
| `motion://docs/react/react-use-time` | ⚑ not resolvable | the one clock at `:608`. Confirmed correct by measurement: idle is 16.7 ms at **6× CPU** with zero long tasks |
| `motion://examples/react/number-radix-slider` | ⛔ **source NOT retrievable** — Motion+ gated, and the search tool itself said *"Some MCP clients hide those items from the model"* | MotionScore A. *"AnimateNumber and Radix Slider to animate numbers to label a slider input"* — the register's scrubber readout. **Nothing reconstructed from the description**; `AnimateNumber` is installed and wrapped locally at `draw.tsx:92` |
| `motion://examples/react/hold-to-confirm` | ⛔ source NOT retrievable | MotionScore B. Surfaced by the docs search; *"events update a progress motion value that drives multiple animations of other motion values"* is the same pattern as P6's playhead. Named, not copied |
| `motion://examples/react/scroll-hide-header` | ⛔ source NOT retrievable | MotionScore S, surfaced by the codex. Not applicable to this tab |

⚑ **Motion+ disclosure, as the codex requires it:** matching Motion+ examples exist and their source was
not available here — `number-radix-slider` (demo: https://examples.motion.dev/react/number-radix-slider)
and `hold-to-confirm` (demo: https://examples.motion.dev/react/hold-to-confirm). Those demo pages are
public. Full source is a Motion+ benefit (https://motion.dev/plus, a one-time payment), delivered through
the Motion+ MCP server — **which this session IS signed in to**; what is missing is the client-side
resource-reading tool, not the membership.

---

## SIGNATURE

# ⛔ **THE REGISTER.**

**One rule per relationship. One mark per confirmed job, at its real date, in its field's colour, above
the rule if you delivered and below if they did. One playhead crossing all thirty-six at once.**

It is the only object in the product where **time is the horizontal axis and a person is a row**, and
nothing else on any of the twenty-two tabs looks remotely like it: the Market is a wall of cards, the
Race is a rung ladder, the Consensus is a cartogram, Money is a cascade, the Wire is a column. A member
would recognise this tab from across a room by the shape alone — a stack of ruled lanes with coloured
ticks scattered along them and one vertical line through the lot.

**The claim it draws is the tab's own sentence, and it is the only drawing of it that has ever existed:
*a line exists only where both parties ticked the job.* Every mark is two strokes.** A row where only one
party opted in draws greyed with one open cap and the name withheld — the first render of
`Edge.render` (`network.ts:62`), which has been computed and thrown away since the file was written.

Read across, one row is a relationship's whole history: volume is mark density, recency is where the last
mark sits, a dispute is the one mark in `--color-disputed`, and a dead relationship is a rule with nothing
on its right half. Read down, thirty-six rows are your network as a **register** rather than as a
starburst — and the starburst stays, as `Map`, for the one thing it does well, which is showing clusters.

⛔ **This supersedes round two's "double-tick span" rather than repeating it.** The span was one row with
no axis; every span had its own scale, so two rows could not be compared. **The Register gives all
thirty-six rows one shared time axis and one playhead**, which is the whole of what Soundtrap's ruler and
Krisp's band supply, and it is what turns thirty-six separate objects into one instrument.

⛔ **Bound: 36 rows and 57 marks — measured, both of them your own record's counterparty and job counts,
neither of them a data volume. ≈130 DOM elements against today's 374. Nothing animates except a mark the
playhead crosses, capped at 8 concurrently, zero under reduced motion.**

---

## TWO DECISIONS OF MY OWN

### ① VISUAL / MOTION — **ONE LABEL, AND IT TRAVELS**

*Measured: hovering a node lights twenty-five elements and renders **one** `<text>`, and that one says
`You`. The map has sixty people on it and hovering any of them names nobody. The naive fix — put the name
back in React — is exactly the write that cost **82.6 ms a frame at 4× CPU**, so it cannot be the fix.*

**So the canvas carries exactly ONE label element for its whole life**, and the pointer moves it. It is
not sixty tooltips fading in and out; it is one nameplate that travels to whatever you are pointing at,
written by the DOM call `pull()` already makes. Under the pointer it snaps (`snap`, 0.14 s, the token for
a control answering a touch); when the pointer leaves the canvas it does not fade, it simply stops being
displayed, because a label that lingers over a node you are no longer pointing at is a lie about where
your cursor is.

**Bound to:** exactly one `<text>` node on the canvas regardless of node count · one `setAttribute` pair
and one `textContent` write per pointer *enter* · zero on pointer *move* within a node · no new listener,
no React state, no geometry read (x, y and r are written into `data-` attributes at render).
**Reversed by:** deleting the three lines inside `pull()` and the one `<text>` element — hover returns to
lighting twenty-five things and naming none, exactly as today.

### ② FUNCTIONAL — **THE SHORTLIST: who is vouched for, and by how many of your own people**

*The tab answers "who have you worked with". It has never answered the question a member actually brings
to a network: **who should I be working with, and who says so.** Today ring 2 is printed as the bare figure
`23` in the door and again in a panel, plus five avatars with a `via` — a count and a garnish. Meanwhile
`reach()` (`network.ts:130-143`) already returns, for every one of those 23 people, **the full list of
your own counterparties who have worked with them**, and `mutuals()` (`:123`) computes exactly that
overlap, and both are thrown away.*

**A ring-2 person is not "one introduction away". They are *vouched for n times*, and n is the whole
point.** Somebody four of your thirty-six counterparties have all delivered with is a different object
from somebody one of them once did.

> **Meera Pillai** · Protocol Engineering
> **4 of your 36 counterparties have confirmed work with her** — Kasper, Bea, Henrik, Esther
> £310k confirmed between them · 11 jobs · none of it with you
> `Ask Kasper to introduce you · 40 credits, their stated price`

Ranked by shared-counterparty count, then volume. **A figure carries its denominator: `4 of your 36`,
never `4`.** And it names the absence honestly — if nobody at ring 2 clears two vouches, it says
*"nobody within one introduction has worked with more than one of your counterparties"* rather than
padding the list down to one.

This is the structural-hole reading the tab already half-computes in `verticals()` (`network.ts:240-275`)
— except `verticals()` only fires for people who fit an **open brick you happen to be issuing right now**,
so it is silent whenever your market list is empty. The shortlist is about the network, not about your
current basket.

**Bound to:** ring 2 only · a minimum of **two** shared counterparties · capped at 8 rows · every row
states its own numerator and denominator · nobody appears whose `consent.mayIntroduce` is `"nobody"`
(already enforced at `network.ts:138`) · **no new animation, no new element class, and no count that
scales with the record — it scales with your own counterparty list.**
**Reversed by:** deleting the panel. `reach().second` returns to being the number `23` printed twice,
exactly as today.

---

## PROPOSED — shared

**Named here, changed by nobody but the co-ordinating pass.**

1. ⛔ **`--color-oink-3` (`#7d7095`, `globals.css:41`) fails on every dark ground in the product.**
   Measured on this tab in three places, three different grounds: **4.14:1** on `--color-brand-deep`
   `rgb(22,12,39)` · **3.72:1** on the `+rgba(255,255,255,.05)` panel `rgb(34,24,50)` · **3.15:1** on the
   `+.06` tile `rgb(47,38,62)`. Round two named this and it did not move. Proposal: lift until it clears
   4.5:1 **on the darkest tile it is used on**, not on the room — ≈`#9a8fb2`. One token.
2. ⛔ **White on `--color-brand` is 3.31:1** and it is the product's primary action. On this route alone:
   `Read their record`, the selected depth chip, and eight `ActBtn`s reading `Ask for an introduction`.
   Proposal: a `--color-brand-ink` decided once, or the rule that a brand-*filled* control carries
   `--color-brand-deep` ink. Round two named it; it did not move.
3. ⛔ **`walk` rule 17 is still scoped to `.rail, header`** (`scripts/walk.mjs:127`). This tab paints a
   318 × 829 px dark panel with seven failing strings in it on the product's most-linked surface and the
   gate cannot see any of it. Proposal: widen to any element whose resolved painted ground is
   `--color-brand-deep` or a translucent white over it — bounded, and it is exactly the case the rule's
   own comment says rounds two to five re-take.
4. **`Doorway`'s door at 390 is 1,117 px.** At 1440 it is now 599 px and the map's top edge clears the
   fold, which is a real improvement — but on a phone a member scrolls 1.4 viewports to see the tab's
   subject exists and 1.7 to see the subject. Proposal: below 900 px the `state` figures become one
   horizontal row rather than a stack, or the `ask` archetype gains the `shape="object"` slot round two
   asked for. The Network, the Consensus, Money and Flows are all object-led.
5. **`network.ts:88-92` — `route()` rebuilds the full adjacency map over all 807 edges on every call**, and
   `page.tsx:59` calls it once per non-neighbour node, ~24 times a request. Measured: **571,697 bytes of
   HTML, TTFB 222–263 ms**, up from round two's 503 KB. `lib/network.ts` is read by seven tabs. Proposal:
   memoise the adjacency map beside `EDGES` (`:30`), which already caches this exact way.
6. ⛔ **THE RADIUS GRAMMAR HAS NO ROW FOR AN INTERACTIVE ROW, AND THIS TAB IS THE EVIDENCE.** SYSTEM-9
   says `9999px` means *you can act on this* and *nothing that is not interactive is ever a pill*. The
   Roll renders **60 interactive rows** at `--r-xs`; making them pills would be absurd, and leaving them
   breaks the stated rule. Meanwhile **7 genuinely free-standing controls** on the same panel — four mode
   links, two depth chips and `Read their record` — are at `--r-xs` and *should* be pills, and no check
   can tell the two cases apart. Proposal: state the missing clause — **a control that fills a row in a
   list keeps the row's radius; only a control that stands free of a list is a pill** — and then the
   seven are a finding and the sixty are not.
7. **`network.ts:209` and `:503` hard-code the same refusal.** `"Nobody has taken it."` × **20** in one
   served document. `unlocks(b.code)`, `b.deadline` and `b.designated` are all in scope at both sites.
8. **Motion UI section request: none.** `AnimateNumber`, `Ticker`, `ScrambleText` and `AnimateView` are
   installed (`motion-plus` 2.12.0) and already wrapped in `draw.tsx`, `Tape.tsx`, `Ticker.tsx`,
   `Tiers.tsx` and `PageIn.tsx`. **No `npx shadcn@latest add @motion/*` is requested by this tab.**
9. ⛔ **TOOLING, AND IT IS NOW THE THIRD ROUND — for the co-ordinating pass, not for a tab.** There is
   still **no MCP resource-reading tool** in a tab agent's session. `mcp__motion-plus__search-motion-source`
   answers and returns `motion://` resource links; its own output says *"Some MCP clients hide those items
   from the model."* So Motion+ example source has been unobtainable for three rounds while `walk` rule 14
   checks only that a source is **named**. Twenty-two agents naming sources nobody has opened is a
   provenance gate that measures the comment rather than the code. Proposal: either expose the resource
   tool to tab agents, or have the co-ordinating pass resolve the URI list once per round and put the
   source on disk.
10. ⛔ **TWENTY-TWO AGENTS ARE SHARING ONE PLAYWRIGHT MCP BROWSER AND ONE SCRATCHPAD.** I navigated the MCP
    browser to `/network` and the next `evaluate` in the same turn returned `http://localhost:3300/seo?preview=1`
    with `hasNetmap: false`; separately, a file I had just written into the session scratchpad was
    overwritten by the `make` tab's script before I could run it. Every measurement in this file was
    therefore taken with my own `chromium.launch()` from `node_modules/playwright`, in
    `scratchpad/net-r3/`. **Any round-three finding taken through the shared MCP browser should be
    re-checked before it is believed** — this is the same class of error as the two measurement artefacts
    the round-three brief warns about, and it would produce a *plausible* wrong page rather than an
    obvious one.
