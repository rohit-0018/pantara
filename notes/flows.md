# flows — round 2

**Tab:** Pantara Flows · `/flows` (House only) · seen through `/flows?preview=1`
**Owned files:** `src/app/flows/page.tsx` (124 lines) · `src/components/FlowCanvas.tsx` (275 lines)
**Read at 1440×900 and 390×844 against the running dev server on :3300, 2026-09-16.** Seed `NOW` is
2026-09-12, `ME` is `ines`, credits 189 left of 360.

⚑ **BEFORE ANYTHING ELSE — ONE SOURCING GAP, STATED ONCE AS `BRIEF-9.md` §④.1b REQUIRES.** I have
`mcp__motion-plus__search-motion-source`, and it returns `resource_link` items pointing at `motion://…`
URIs. **I have no `resources/read` tool, so I cannot resolve those URIs into source.** Every Motion+ URI
below is named exactly and was returned by the codex search, with its MotionScore where the codex gave
one; **the co-ordinating pass must resolve them and paste the real source.** I have invented no timing,
no easing and no curve to fill the gap — every duration I name is resolved by name from
`motion.theme.ts`, which is this product's own source of record.
⚑ Also required disclosure from the Motion codex: matching **Motion+** examples exist whose source was
not returned here — *Number counter*, *Number formatting*, *Number trend*, *Radix: Slider with
AnimateNumber* (demos at `https://examples.motion.dev/react/number-counter`, `…/number-formatting`,
`…/number-trend`, `…/number-radix-slider`), and the Motion UI sections *CTA: Signup with celebration*
and *Mask wipe*. Full source is a Motion+ benefit (`https://motion.dev/plus`, a one-time payment) and
Motion+ members get it through the Motion+ MCP server; this session's server returned links, not files.

---

## MEASURED

### 1440 × 900, at rest, before any scroll

| what | measured |
|---|---|
| page height | `2147px`, no horizontal overflow |
| the Doorway room (`shape="state"`) | `y 140 → 860` — **720px, 80% of the first viewport**, for four figures and two ghost links. Its right half is empty |
| ⛔ **the first step of the flow** | **`y ≈ 1170`** — you cannot see a single step of the flow without scrolling |
| the canvas | `x 112, y 1101`, `1300 × 460` |
| the canvas's inner surface | `1360 × 440` — `scrollWidth 1360` against `clientWidth 1300`, so **60px is off-screen and there is no affordance** |
| nodes | 6, each `218 × 92` (two render `97` because the text wraps) |
| node `left` values | `40 · 300 · 560 · 560 · 820 · 1070` |
| anchors on the page | 15 (13 unique hrefs). **Exactly 2 of them stay on this tab** — the two flow chips |
| radii rendered | `9999 · 40 · 20 · 14 · 10` (the five tokens) plus `3px · 5px · 1.5px`, and **all three strays come from `Shell.tsx` (the topbar hue dot at :105, the `⌘K` kbd at :120) — none originates in a flows-owned file.** Flows' own two files use only the five tokens |
| `box-shadow` at rest | **none**, anywhere. SYSTEM-9 §② holds here |
| console | clean, both widths, at rest and during a run |

### 390 × 844

| what | measured |
|---|---|
| page height | `2619px` |
| the canvas | `362 × 460` over a `1360px` surface — **26.6% of the flow is visible** |
| what a phone actually sees | **one node and a sliver of a second**, with ~250px of empty white above and below it, and nothing saying six steps exist |
| ⛔ `touch-action` on the canvas | **`none`** (`FlowCanvas.tsx:173`). Measured on an emulated touch device: the canvas cannot be panned by a finger at all. There is no zoom, no fit-to-view, no minimap |
| the caption under it | still reads *"Drag a step to move it"* — see BROKEN §4 for what dragging does at 390 |

### The run

| what | measured |
|---|---|
| cadence | `760ms` per step (`FlowCanvas.tsx:62`), `120ms` under reduced motion |
| `india` | 6 steps, `17 credits a run`, **stops permanently at step 5 of 6** (the hold) |
| `reply` | 4 steps, `4 credits a run`, reaches the last step at `2800ms` and then **nothing happens** — the button still says "Stop", no completion, no summary, no figure |
| credits counter | counts 0 → 12 → 13 → 14 and stops. Correct arithmetic, wrong end |

### Drag cost — the §M10 fix, verified

**`useBoxRect` works and the F-tier is gone.** 300 synthetic `pointermove` events dispatched at the
dragged node, measured through CDP `Performance.getMetrics`:

| metric | delta over 300 moves |
|---|---|
| **`LayoutCount`** | **0** |
| `RecalcStyleCount` | 1 |
| `LayoutDuration` | `0.00ms` |
| `RecalcStyleDuration` | `0.14ms` |
| `ScriptDuration` | `9.28ms` → **0.031ms of script per move** |

A real 120-move Playwright drag at 1440: **frame time p50 `16.7ms`, p95 `17.4ms`, max `30.8ms`, 2 of 121
frames over 20ms.** No forced synchronous layout, no thrash. **The round-one fix holds — and it
introduced a new bug of its own, BROKEN §3.**

---

## BROKEN

### 1 ⛔ THE TOKEN DOES NOT TRAVEL. THE ONE SENTENCE THIS TAB PUTS UNDER ITS OWN HEADLINE IS FALSE

`src/app/flows/page.tsx:75` — *"Press run and watch the token travel."*
`src/components/FlowCanvas.tsx:189-194` — the token is an SVG `<circle>` carrying `<animateMotion
dur="0.7s" repeatCount="1" fill="freeze">`.

**SMIL runs on the SVG document timeline, not on element insertion.** `begin` defaults to `0s`, which
means document time zero. The circle is inserted when a step fires — by then `svg.getCurrentTime()` is
already past `0.7s`, the active interval has ended, and `fill="freeze"` pins the circle at **the end of
the path**. It never moves.

**Reproduce:** load `/flows?preview=1`, press Run, sample the token circles every 60ms.

```
   0ms  108,215
  60ms  408,411
 120ms  408,411
 …
 720ms  408,411   668,321   668,521
 …
1500ms  408,411   668,321   668,521   928,411
```

`svg.getCurrentTime()` was already `1.30s` **before** Run was pressed. Every circle appears at its
destination and stays there for the whole run. Over 26 samples across 1.5s, **not one coordinate
changed.** What the member sees is dots blinking into existence, which reads as a rendering glitch.

⚑ **And nothing in this repo catches it.** `scripts/provenance.mjs` (rule 14) lists `@keyframes`,
`animation:`, `<motion.*>` and the Motion hooks as mechanisms — **`<animateMotion>` is not on the
list**, so the one animation on this tab that does not work is the one animation nothing audits.
`node scripts/provenance.mjs` and `node scripts/jargon.mjs` both return zero findings for
`FlowCanvas.tsx` and `house.ts`.

### 2 ⛔ THE ENTIRE TAB IS UNREACHABLE FOR EVERY SEEDED ACCOUNT

`src/lib/seed.ts:87` — **the only member in the product with `tier: "house"` is the `pantara` house
account itself.** Every person is `chance(rr, 0.3) ? "operator" : "standard"` (`seed.ts:107`), every
organisation is `"operator"` (`seed.ts:128`). `ME` is `ines`. So `isHouse()` (`house.ts:248`) is false
for every human account and `/flows` renders `HouseGate` — measured, at both widths.

The page already knows the answer. `flows/page.tsx:21-24` cites Pantara Life's rule by name and
implements `?preview=1`. **But `grep -rn "preview=1" src/` returns exactly one hit and it is
`src/app/life/page.tsx:56`.** `HouseGate` (`HouseGate.tsx:30-39`) offers "See what House opens" and
"Ask what it would find" — and no way in.

⛔ **So `FlowCanvas.tsx` — 275 lines, the signature object of a £320/month tier — is dead code in the
running product.** Nothing links to the query string that reveals it. Everything below in this file was
read through a URL I typed by hand.

### 3 ⛔ SCROLL THE PAGE WHILE DRAGGING AND THE STEP TELEPORTS BY THE SCROLL DISTANCE

`FlowCanvas.tsx:76` captures `dx/dy` against the rect **as measured at grab time**. `usebox.ts:35-36`
then re-measures that rect on every window scroll (correctly). `FlowCanvas.tsx:80-84` recomputes the
node position from the **new** rect and the **old** offset, so the error is the scroll delta exactly.

**Reproduce, measured:**

```
settled                                     left 40px  / top 150px  scrollY 700
after a +50px pointer move                  left 90px  / top 150px  scrollY 700
page scrolls 120px, then a 1px pointer nudge left 91px / top 270px  scrollY 820   ← +120
```

This is not a corner case. The canvas sits at page `y 1101` on a 900px viewport: **you have to scroll to
reach it**, `globals.css:128` sets `scroll-behavior: smooth`, and a trackpad flick or an unfinished
smooth scroll lands mid-drag routinely. The round-one performance fix caused it.

### 4 ⛔ THE DRAG CLAMP USES THE VISIBLE BOX, NOT THE SURFACE — AND ON A PHONE IT IS DESTRUCTIVE

`FlowCanvas.tsx:82-83`:

```ts
const x = Math.max(0, Math.min(e.clientX - r.left - drag.dx, r.width - W));
const y = Math.max(0, Math.min(e.clientY - r.top  - drag.dy, r.height - H));
```

`r` is the **scroll container's client rect**. The surface is `1360 × 440` (`FlowCanvas.tsx:176`).

| width | `r.width` | clamp ceiling | should be | measured |
|---|---|---|---|---|
| 1440 | 1300 | `1082` | `1142` | dragged hard right → **`left: 1082px`**; 60px of the surface is unreachable |
| 390 | 362 | **`144`** | `1142` | dragged +160px right → **`left: 144px`** |

⛔ **At 390 every node is confined to a 144px band.** Grab the "Post a job" step at `x 1070` and the
first pointer move throws it 926px to the left edge. There is no undo. The vertical clamp has the mirror
fault — `r.height - H = 368` against a 440px surface, so a node can be parked 20px past the bottom of
its own ground.

### 5 ⛔ "ADD A STEP" CREATES AN ORPHAN WITH NO CONNECTOR, NO COST AND NO OUTPUT

`FlowCanvas.tsx:87-93` pushes onto `nodes` state. **`FlowCanvas.tsx:178` still reads `flow.edges` — the
prop.** Edges are never state, so an added step is connected to nothing, forever.

Measured: added *Post a project* (6c) to the india flow →

```
nodes: 7      edges: 6 (unchanged)      cost line: "13 credits so far" (unchanged)
node placed at left 1200px  →  right edge 1418  vs a 1360px surface  →  scrollWidth 1418
```

Three faults in one interaction:
- **no edge.** The step floats. Yet `order = nodes.map(n => n.id)` (`:53`) means the run *does* index
  through it, so an unconnected step still "fires" — and `trace.find(x => x.node === n.id)` (`:206`)
  returns nothing, so it lights up and prints nothing.
- **the cost never changes.** `cost` is a server prop from `flowCost(flow)` (`page.tsx:85`) and is never
  recomputed. The bar keeps saying `17 credits a run` after you add a 6-credit step. On a tab whose
  whole argument is *"every one that costs credits says so before you switch anything on"*, the figure
  is wrong the moment you touch it.
- **it lands outside its own ground.** `x: Math.min(1200, …)` (`:90`) against a 1360px surface and a
  218px node. Every subsequent add stacks at `x 1200` with `y + 150`, off the bottom of the SVG and the
  dot grid, which stop at 440.

### 6 ⛔ THE HOLD STOPS THE RUN AND THERE IS NO WAY TO RELEASE IT

`FlowCanvas.tsx:114-122` prints *"Stopped, and waiting on you — nothing below this has run"* and offers
**no control at all**. `FlowCanvas.tsx:58-64` returns early on a hold, so the run is over.

The india flow is 6 steps. **Step 6 — the only step that would post anything — can never fire.** And the
product's own doctrine, printed 400px below on the same page (`page.tsx:111`), is *"A release is a
decision a person takes"*. The decision has no button.

### 7 ⛔ A RUN THAT REACHES ITS LAST STEP JUST STOPS BEING A RUN

`FlowCanvas.tsx:58-59` — `if (step >= order.length - 1) return;` and nothing else happens. Measured on
`reply` (no hold): the fourth step fires at 2800ms, and at 4000ms the button still says **"Stop"**, the
counter still says **"4 credits so far"**, and there is no completion, no total, no "189 → 185", no "what
came out of this", no way to run it again except pressing Stop first. `running` is a boolean with no
third state, so **"finished" is indistinguishable from "still going"**.

### 8 ⛔ THE RUN FIRES IN ARRAY ORDER, NOT IN GRAPH ORDER — SO THE PARALLEL BRANCH IS A LIE

`FlowCanvas.tsx:53` — `const order = nodes.map(n => n.id)` — and the run is a single integer index.

The india flow is genuinely a fan-out/fan-in: `house.ts:207-208` has `n2→n3` **and** `n2→n4`, then
`n3→n5` and `n4→n5`. The drawing says *ask the Analyst and find people at the same time, then wait for
both.* The run fires `n3` at 1560ms and `n4` at 2280ms, one after the other, and `n5` waits for neither.
**The canvas draws a graph and the run executes a list.** They disagree on the screen at the same time.

### 9 ⛔ CONFIRM GREEN IS ON THIS CANVAS, AND A HOLD IS DRAWN IN A DISPUTE COLOUR

`FlowCanvas.tsx:184, 202` colour every node and edge by `SURFACE_HUE[step.surface]`.

- `trigger-schedule` declares `surface: "onboarding"` (`house.ts:165`) → `SURFACE_HUE.onboarding` is
  `{ solid: "#12b76a", room: "#ddf6ea", deep: "#0a6e40" }` (`palette.ts:69`) — **the Confirm hue.**
  Measured on the rendered canvas: node 1's header is `#ddf6ea` and its outgoing edge stroke is
  `rgb(18, 183, 106)`. SYSTEM-9 §② : *"Confirm green means one thing — both parties ticked. It is never
  a general success colour and never an accent."* A clock is not a confirmation.
- `hold-for-approval` declares `surface: "trust"` (`house.ts:179`) → `#e0402b` / `#fde6e2`
  (`palette.ts:67`). Measured node outline `rgb(224, 64, 43)`. That is a hair from Crimson `#e02b54`,
  which in this product's state language means **disputed — stopped, money frozen**. Meanwhile the chip
  in the bar 30px above it uses `--color-delivered-room` (amber). **The same event is amber in the bar
  and red on the node.**

### 10 ⛔ THE DOTTED GROUND TAKEN FROM `fal` IS INVISIBLE, AND SO ARE THE CONNECTORS

`globals.css:631` — `radial-gradient(var(--color-line) 1px, transparent 1px)` at 22px, over
`background: var(--color-surface)` (`FlowCanvas.tsx:173`). That is **`#e8e2e6` on `#ffffff` — 1.06:1.**
Not visible in the 1440 screenshot at all. The header comment at `FlowCanvas.tsx:18` credits fal
(`af8a653c`) for the dotted ground; the ground was taken and then made invisible.

Same fault on the edges: `FlowCanvas.tsx:188` strokes unlit connectors in `var(--color-line)` at 1.8px.
**The thing that makes a flow a flow is the faintest mark on the canvas.**

### 11 ⛔ THREE PIECES OF TEXT ON THE CANVAS FAIL AA, INCLUDING EVERY STEP'S DESCRIPTION

| where | colour on ground | ratio | size |
|---|---|---|---|
| `FlowCanvas.tsx:237` — **every step's description** | `#8b8291` on `#fbf9f7`/`#ffffff` | **3.51:1** | 11px |
| `FlowCanvas.tsx:111` — the credit figure in the bar | same | **3.51:1** | 12.5px |
| `FlowCanvas.tsx:267` — the caption under the canvas | same | **3.51:1** | 12px |

Measured live on all six nodes. AA needs 4.5:1 below 18.66px. The description is not decoration — it is
what the step *does*.

And the header row (`FlowCanvas.tsx:228-233`) sets the role label and the credit cost at **`9.5px`**,
uppercase, `0.1em` tracking. `9.5px` is below anything this product uses anywhere else.

### 12 ⛔ THE CANVAS IS ONE TAB STOP AND NO STEP IS REACHABLE BY KEYBOARD

26 Tab presses at 1440. The full tab order through the main column:

```
… 17 BUTTON "Run it and watch ▶"
   18 BUTTON "+ Add a step"
   19 DIV    ← the whole .fl-canvas, focusable only because Chrome makes scrollers focusable
   20 BODY
```

**Not one step is focusable.** Nodes are plain `<div>`s with no `role`, no `tabIndex`, no `aria-label`.
The SVG carrying every connector is `aria-hidden` (`FlowCanvas.tsx:177`). There is no `aria-live` region,
so pressing Run announces nothing at all. Select, move, add-after, open, release — every one of them is
mouse-only.

### 13 ⛔ THE SWITCHER EJECTS YOU TO THE PAYWALL

`page.tsx:66` — `href: \`/flows?f=${f.id}\`` drops `preview`. Measured: from `/flows?f=india&preview=1`,
clicking either flow chip lands on `/flows?f=reply` → `isHouse()` false → **HouseGate**. Confirmed live:
topbar sub reads "House only", zero `.fl-node`, zero paths, no `<h2>`.

⚑ And a second fault the gate hides: `FlowCanvas` is mounted **without a `key`** (`page.tsx:85`), while
`nodes` is `useState(flow.nodes)` — initial value only (`FlowCanvas.tsx:46`). On a soft navigation
between `?f=india` and `?f=reply` React reuses the instance, so the **old flow's nodes would render
against the new flow's edges.** I could not execute this path because of the ejection above; the
mechanism is plain in the code and the fix is one prop.

### 14 ⛔ THE TRACE LINES ARE KEYED ON THE STEP KIND, SO AN ANSWER ANSWERS THE WRONG QUESTION

`house.ts:230-239`. `traceFor` switches on `n.kind` only and ignores `n.note`.

Measured on the **reply** flow, live, two lines apart on the same node:

```
Ask the Analyst
Are they on Pantara, and what have they finished?
→  Named athlete partnerships and answer-engine coverage, in that order.
```

That is the **india** flow's answer, about a sports-drinks market entry, printed under a question about
distribution messages. `house.ts:10-18` states the rule this tab is built on — *"NOTHING HERE INVENTS A
FIGURE IT CANNOT POINT AT"* — and the answer does not point at the question one line above it.

Two more in the same function:
- **five of the thirteen step kinds have no line at all** and fall through to the final `else`:
  `trigger-figure`, `trigger-job`, `send-intro`, `post-block` and `add-brief` all print **"Added to
  tomorrow's brief."** Post a project — the new step round eight added — reports itself as a brief entry.
- `house.ts:238` — `${int(r, 1, 5)} replies written`. **Rendered live: "1 replies written, none sent."**

### 15 ⛔ "SPEND PAST THE POOL" IS A PROMISE NOTHING KEEPS

`page.tsx:114` — *"When the credits run out the run stops where it is and tells you which step it stopped
at."* There is no credit logic in `FlowCanvas.tsx` at all. `cr.left` is read on the server (`page.tsx:29`)
and used only as a Doorway figure; the canvas never receives it. A run of the india flow at 17 credits a
run would proceed identically at 189 left and at 2 left.

### 16 ⛔ SIX RAW DURATIONS AND EASINGS IN AN OWNED FILE

SYSTEM-9 §④: *"Resolve by NAME from `motion.theme.ts`. Never write a raw duration or easing."*

| line | what |
|---|---|
| `FlowCanvas.tsx:62` | `setTimeout(…, reduced ? 120 : 760)` — the run's whole cadence |
| `FlowCanvas.tsx:140` | `{ duration: 0.26, ease: [0.26, 0.02, 0.23, 0.94] }` — an easing that is in no theme file |
| `FlowCanvas.tsx:191` | `dur="0.7s"` |
| `FlowCanvas.tsx:212` | `{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }` |
| `FlowCanvas.tsx:225` | `"background-color 260ms var(--ease-out)"` |
| `FlowCanvas.tsx:245` | `{ duration: 0.24 }` |

`0.26` and `0.24` are `ui` and `lively` written out longhand; `0.34`, `0.7` and `760` are nothing.

### 17 ⛔ THE FIRST SCREEN IS 720px OF PREAMBLE AND THE TAB'S OBJECT IS BELOW THE FOLD

`Doorway.tsx:172` — `StateDoor` hard-codes `minHeight: calc(100dvh - var(--topbar) - 160px)`. Measured
here: the room runs `y 140 → 860` at 1440×900, **its right half is entirely empty**, and the flow canvas
starts at `y 1101`. A member arrives at a tab called *"What is running without you"* and cannot see a
single thing that is running.

*(Seconding the Market agent's shared finding, with this tab's numbers.)*

### 18 ⛑ TWO LISTS OF THE SAME THIRTEEN THINGS, 500px APART

`page.tsx:88-105` prints all thirteen `STEPS` joined by `·` under three role headings. `FlowCanvas.tsx:143-158`
prints the same thirteen as an interactive palette with costs and descriptions. Measured: 13 and 13. The
panel is the palette with the interaction and the prices removed, and it leaves ~250px of dead white
space in its own panel while the panel beside it is full.

### 19 ⛑ "SWITCHED ON" IS A STATEMENT, NOT A SWITCH

`page.tsx:78-82` draws a dot and the words "Switched on". `flow.on` is a constant in `house.ts:197, 213`.
**There is no control anywhere in the product that turns a flow on or off.** `credits.ts:13-15` states
the reason the balance is on every screen — *"a person should see what an automation costs before they
turn it on, not after"* — and the surface it was written for has no "turn it on".

There is also no way to create a flow, rename one, delete a step, or draw a connector. The tab ships
two flows and no verb.

---

## PROPOSED

### 1 ⛔ MAKE THE TOKEN TRAVEL — AND MAKE IT TRAVEL THE GRAPH

**Source: `motion://examples/react/motion-path` (Example: *Motion along a path*, MotionScore **B**),
returned by `search-motion-source` for `react` / "motion along a path". I cannot resolve the URI; the
co-ordinating pass must paste its source.** The mechanism it demonstrates is CSS `offsetPath` /
`offsetDistance` driven by a Motion value, which is compositor-friendly and, unlike SMIL, starts when
the element mounts.

Delete `FlowCanvas.tsx:189-194` entirely. The token becomes a `motion.div` positioned by the same path
string, with **the transition resolved by name** — `gentle` for the travel (it is a page-level event a
person is reading, not a control answering a touch) and `snap` for the arrival flash on the destination
node's port.

And make the run walk the **edges**, which fixes BROKEN §8 and gives orphan detection for free:

```ts
/* The order a run fires in is the GRAPH's order, not the array's. Kahn's
   algorithm over the edges: a step fires when every step feeding it has
   fired, so the two reads off n2 fire in the SAME WAVE and the hold waits
   for both. Anything the edges never reach is an orphan and cannot run. */
const { waves, orphans } = React.useMemo(() => {
  const indeg: Record<string, number> = {};
  const out: Record<string, string[]> = {};
  for (const n of nodes) { indeg[n.id] = 0; out[n.id] = []; }
  for (const e of edges) if (indeg[e.to] !== undefined && out[e.from]) { indeg[e.to]++; out[e.from].push(e.to); }
  const w: string[][] = [];
  const seen = new Set<string>();
  let front = nodes.filter((n) => indeg[n.id] === 0).map((n) => n.id);
  while (front.length) {
    w.push(front);
    const next: string[] = [];
    for (const id of front) { seen.add(id); for (const to of out[id]) if (--indeg[to] === 0) next.push(to); }
    front = next;
  }
  return { waves: w, orphans: nodes.filter((n) => !seen.has(n.id)).map((n) => n.id) };
}, [nodes, edges]);
```

`step` becomes a **wave index**, not a node index. A wave of two fires two tokens at once, on two paths,
and the fan-in node lights only when both have arrived. **That is motion that carries information and
would not read identically reversed** — SYSTEM-9 §④ rule 2 — because it is the only thing on the screen
that can tell you two of your steps happen at the same time.

An orphan renders with a dashed outline and the line *"Nothing runs into this step, so it will not run."*

### 2 ⛔ FIX THE DRAG BY DELETING ITS GEOMETRY READS ENTIRELY

**The drag should never have needed a rect.** Integrate the pointer delta instead. This fixes BROKEN §3
and §4 together, and it satisfies §M10 more strongly than `useBoxRect` does — zero geometry reads rather
than one.

```ts
const SURFACE_W = 1360, SURFACE_H = 440;
const clamp = (v: number, hi: number) => Math.max(0, Math.min(v, hi));
const last = React.useRef({ x: 0, y: 0 });

function onDown(e: React.PointerEvent, n: FlowNode) {
  (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
  last.current = { x: e.clientX, y: e.clientY };
  setDrag({ id: n.id });
  setSel(n.id);
}

/* §M10, and further than §M10 went: a DELTA needs no rectangle, so there is
   nothing to read, nothing to re-measure, and a page that scrolls mid-drag
   cannot move the step — the pointer did not move, so the step does not. */
function onMove(e: React.PointerEvent) {
  if (!drag) return;
  const dx = e.clientX - last.current.x, dy = e.clientY - last.current.y;
  last.current = { x: e.clientX, y: e.clientY };
  if (!dx && !dy) return;
  setNodes((ns) => ns.map((n) => n.id === drag.id
    ? { ...n, x: clamp(n.x + dx, SURFACE_W - W), y: clamp(n.y + dy, SURFACE_H - H) } : n));
}
```

Two further notes: `setPointerCapture` moves from `e.target` (whatever child span was hit) to
`e.currentTarget` (the node), which is what makes `onPointerLeave` on the container safe to delete; and
`useBoxRect` can stay imported for any future measurement but this file no longer calls it.

⚑ **And then the drag must MEAN something.** `FlowCanvas.tsx:33` says *"a layout is a preference and not
a record"* — true while dragging did nothing. Once a member can rewire, the distinction becomes the
useful one: **geometry is a preference, topology is a record.** Persist position per member (a
preference row, not the flow), and persist edges on the flow.

### 3 ⛔ ADDING A STEP MUST CONNECT IT, PRICE IT AND PLACE IT

```tsx
const [edges, setEdges] = React.useState<FlowEdge[]>(flow.edges);

/* A step added with nothing running into it is not a step, it is a note.
   It attaches after whatever is selected, or after the last thing the graph
   reaches, and it takes that step's row so the reading order survives. */
function addStep(kind: StepKind, after?: string) {
  const src = after ?? sel ?? waves.at(-1)?.at(-1);
  const from = src ? byId[src] : undefined;
  const id = `x${Date.now().toString(36)}-${kind}`;
  setNodes((ns) => [...ns, {
    id, kind,
    x: clamp((from?.x ?? 0) + 260, SURFACE_W - W),
    y: clamp(from?.y ?? 150, SURFACE_H - H),
  }]);
  if (src) setEdges((es) => [...es, { from: src, to: id }]);
  setAdding(false); setSel(id);
}

/* the price of the run is the price of the steps that are in it NOW */
const liveCost = nodes.reduce((t, n) => t + (STEP_BY_KIND[n.kind]?.cost ?? 0), 0);
```

The bar reads `liveCost`, and when `liveCost !== cost` (the server's figure) it says so:
`20 credits a run · was 17 before you added a step`.

Also: a step needs a way out. Selecting one reveals **Delete** and **Detach**, and deleting re-wires its
predecessor to its successor rather than orphaning the tail — the same rule the Workshop already applies
to a brick inside a block.

### 4 ⛔ THE HOLD RELEASES, AND THE RELEASE IS A ROW

This is the chain BRIEF-9 Lens 4 demands: the hold stops the run, so the hold must be able to let it go,
and letting it go must leave a mark, because `page.tsx:111` already promises it does.

```tsx
{heldAt && (
  <div role="group" aria-label="This run is waiting on you" style={{ /* delivered-room, r-pill */ }}>
    <span>Stopped at <b>{STEP_BY_KIND[byId[held].kind].name}</b>. {remaining} steps below it have not run.</span>
    <ActBtn onAct={release}>Release it — {costBelow} credits</ActBtn>
    <Btn tone="ghost" onClick={() => setStep(-1)}>Stop the run here</Btn>
  </div>
)}
```

`release()` advances the wave AND appends to a **release log** drawn under the canvas: *who released it,
when, which step, and what ran because of it.* That log is the same object as the run history in §6, and
it is the only place in the product where a person's decision to let an automation act is recorded.

**Reversed:** a release can be revoked for as long as the next step has not fired — the released step
shows the countdown as a depleting bar (`draw.tsx` `Deplete`, already in the product). Once the step has
fired it is a record and can only be answered by another act, never erased.

### 5 ⛔ THE RUN STOPS WHEN THE POOL RUNS OUT — WHICH IS WHAT THE PAGE ALREADY CLAIMS

Pass `left={cr.left}` from `page.tsx:85`. In the wave effect:

```ts
const priceOf = (w: string[]) => w.reduce((t, id) => t + STEP_BY_KIND[byId[id].kind].cost, 0);
const nextPrice = priceOf(waves[step + 1] ?? []);
if (spent + nextPrice > left) {
  setHalted({ at: waves[step + 1][0], need: nextPrice, have: left - spent });
  return;
}
```

and the bar prints the refusal in the product's own grammar (SYSTEM-9 §⑤.4):
**`Stopped before “Read your figures” — that step costs 12 and you have 4 left.`**
with `Top up` beside it. A refusal that names what is missing.

### 6 ⛔ THE 85 RUNS ARE COUNTED AND NONE IS READABLE — GIVE THEM THE LOG

**Reference, image opened: Rox `b5ab8ddf-a6b4-4b48-ab83-eb36b00af544`** (run.rox.com/billing — *Aggregate
Log for March 2026*). What it does: a search field over the log, a four-column table (**Task · Tasks
Completed · Actions Used · Most Recent Use**), a chevron on the rows that expand, and a dated
start/end + export block beneath it. Elevation by a hairline row rule, never a shadow.

Taken: **the log as the second object of the surface, the four-column shape, the expandable row, and the
dated range with an export.** Not taken: its near-black ground — this is paper.

Replace the "What a flow may reach" panel (BROKEN §18) with:

| run | when | steps that fired | credits | what came out | |
|---|---|---|---|---|---|
| #24 | 07:00 today | 5 of 6 | 17 | 4 drafts, none posted | **still held** |
| #23 | 07:00 yesterday | 6 of 6 | 17 | 2 posted, 2 dropped | ✓ |

This is also where `103 credits they have spent` stops being an assertion. `credits.ts:43-50` only knows
two meters — `analyst` and `clerk` — so **flow spend appears in no breakdown anywhere.** Either `Meter`
gains `flows`, or the Doorway's third figure is a number the credit page cannot corroborate. *(Raised
under PROPOSED — shared, because `credits.ts` is read by four tabs.)*

### 7 ⛔ THE COLOUR FAULTS, EXACTLY

- `house.ts:165` — `trigger-schedule` moves from `surface: "onboarding"` to **`surface: "flows"`**. A
  schedule is not an onboarding function; it is the flow's own clock, and it is the one step that should
  wear the tab's own Amethyst. Confirm green leaves the canvas.
- `house.ts:179` — `hold-for-approval` moves from `surface: "trust"` to a state hue, **`delivered`**
  (`#f0a020` / `#fdf0db` / `#8f5f13`), which already means *"done, waiting on the other party's tick"*
  everywhere else in the product and is exactly what a hold is. It also resolves the bar/node
  contradiction in BROKEN §9, because the chip is already `--color-delivered-room`.

### 8 ⛔ MAKE THE GROUND AND THE CONNECTORS VISIBLE

- `globals.css:631` — the dot goes to `var(--color-ink-4)` (`#b8b1bd`) and the canvas ground goes from
  `--color-surface` to **`--color-sunk`** (`#f2eeea`). Dot-on-ground becomes ~1.9:1, which is what a
  grid should be — present, never read. The white node cards then sit *above* their ground rather than
  dissolving into it, which is SYSTEM-9 §②'s elevation-by-surface-step, correctly applied for once.
- `FlowCanvas.tsx:188` — unlit connectors `var(--color-ink-4)` at `1.5px`; lit connectors the source
  step's `solid` at `2.5px`.
- `FlowCanvas.tsx:181-182` — the edge leaves the bottom-right (`a.y + H - 18`) and enters the left
  **middle** (`b.y + H/2`). That asymmetry is why the curves read as untidy. Both ends move to the
  vertical middle, and the port (`:256-260`) moves with them to `top: 50%`.
- `FlowCanvas.tsx:217` — the `2px` outline drops to `1.25px` for the resting state. **Reference: Operate
  `a0f473eb-0310-4df5-b5f6-5bc124ad5954`**, whose card definition is a `0.5px` **inset** border and whose
  don't-list says *"Do not introduce heavy drop shadows; prefer subtle inset borders"* — the same
  doctrine SYSTEM-9 §② holds, at a weight this canvas has not adopted.

### 9 ⛔ THE TYPE ON A STEP

Still from **Operate** (`a0f473eb`), whose `cinetype` role is *"reserved for … data labels. Large
letter-spacing values create a staccato rhythm"* at **14–16px with tracking of `0.050em` / `0.175em` /
`0.300em`** — i.e. a data label gets *bigger and wider*, not smaller and tighter.

| element | now | proposed |
|---|---|---|
| role label (`:228`) | `9.5px`, `0.1em` | **`11px`, `0.18em`**, `--font-mono` |
| cost (`:231`) | `9.5px`, `opacity .8` | **`11px`**, full opacity, in the header's `deep` |
| description (`:237`) | `11px` `--color-ink-3` (**3.51:1**) | **`11.5px` `--color-ink-2`** (`#5c5265`, ~7.4:1) |
| caption (`:267`) | `12px` `--color-ink-3` | `12px` `--color-ink-2` |

### 10 ⛔ THE PHONE GETS A SHAPE IT CAN HOLD, NOT A 26% WINDOW

At `≤700px` the canvas stops being a canvas. The steps stack in **graph order** as full-width rows on a
vertical spine — header stripe, name, cost, trace line — with a wave of two drawn as two rows sharing
one bracket. That is the same data, the same colours, the same order, in a shape a 390px viewport can
carry, and it removes the `touch-action: none` trap (BROKEN, MEASURED) because there is nothing to pan.

Drag at that width becomes reorder-by-handle within a wave. **Source: `motion://examples/react/drag-constraints`
(MotionScore **A**) for the constrained drag, and `motion://docs/react/react-use-drag-controls` for
starting a drag from a handle rather than the whole row** — both returned by `search-motion-source`,
neither resolvable here.

### 11 ⛔ THE STEP BECOMES REACHABLE AND AUDIBLE

- each node becomes a `<button type="button">` with `aria-label="Step 2 of 6, Read your figures, reads
  from SEO & GEO, costs 12 credits"`, `aria-pressed` for selection, and `aria-describedby` pointing at
  its trace line.
- arrow keys move the selected step by `20px`, `Shift` + arrow by `4px`. `Enter` opens it. `Backspace`
  deletes it. `A` opens the palette anchored on it.
- the bar gets `<div aria-live="polite" class="sr-only">` announcing each wave: *"Step 2, Read your
  figures. India read at 4% of 1,980k searches."*
- the canvas gets `role="group"` and a real accessible name; the SVG stays `aria-hidden` because the
  edges are now described by the step labels.

### 12 ⛔ THE ADD-A-STEP PALETTE BECOMES SEARCHABLE AND KEYBOARD-DRIVEN

**Motion UI section: `motion://ui/react/nav-command-palette`** — *"a Cmd+K command palette with a
fuzzy-filtered, keyboard-navigable list and a shared-layout selection highlight"*
(demo: `https://motion.dev/ui/sections/react-nav-command-palette`). Thirteen tiles in a grid with no
search is a menu; a member who knows they want "Post a project" should type four letters. A tab agent
may not run `npx shadcn@latest add`, so this is named for the co-ordinating pass under PROPOSED — shared.

The `AnimatePresence` height/opacity disclosure at `FlowCanvas.tsx:135-162` is otherwise sound and stays;
its `{ duration: 0.26, ease: [0.26, 0.02, 0.23, 0.94] }` is replaced by the **`ui`** token by name.

### 13 ⛔ A FLOW GETS A SWITCH, AND THE SWITCH STATES ITS PRICE

**Source for the control: `motion://examples/react/base-toggle-group` (MotionScore **B**)** — *"shared
layout animations and CSS mix blend modes to create an animated selected effect"* — which is also the
right mechanism for the flow switcher in the Doorway, so one source serves both.

`Switched on / off` becomes a real toggle. Switching **on** opens a single confirm carrying the three
figures that matter and nothing else: `17 credits a run · ~510 a month at 07:00 daily · 189 in the pool`,
and a **monthly ceiling you set**, drawn on the Run Rule (see SIGNATURE) as a second mark. This is
`credits.ts:13-15`'s stated purpose, executed.

### 14 ⛔ EVERY TRACE LINE BECOMES A DOOR

Right now a run says *"4 drafts ready"*, *"8 messages matched"*, *"4 people with confirmed work in Growth
in that market"* — and all three are dead text. **A flow that has run should be the fastest route into
the work it produced.** `traceFor` returns a `href` alongside `line`:

| step | line goes to |
|---|---|
| `read-seo` | `/seo` at the market it read |
| `ask-analyst` | `/analyst` with the question and its answer already in the thread |
| `find-people` | `/network` filtered to the field and the market |
| `post-job` | `/market` filtered to the drafts, or `/brick/[code]` for one |
| `post-block` | `/block/[id]` — the project it put up, in order |
| `draft-reply` | `/inbox` at the thread |
| `add-brief` | `/inbox` at tomorrow's brief |

And `traceFor` keys on the **node**, not the kind, so `n.note` produces the answer (BROKEN §14), every
one of the thirteen kinds gets a line of its own, and `1 replies written` is pluralised.

### 15 · THE SMALL ONES, ALL OF THEM

- `page.tsx:66` — the switcher hrefs carry `preview` forward when it is set.
- `page.tsx:85` — `<FlowCanvas key={flow.id} … />`.
- `page.tsx:79` — the dot is `9 × 9` at `--r-pill`: a 9px circle. SYSTEM-9's radius grammar says a pill
  means *you can act on this*. Once §13 makes it a switch, it is honest; until then it is a lie in the
  radius language. *(The Market raised the same dot question; noting the second instance.)*
- `page.tsx:65-70` — every flow declares `icon: "split"`, so the two chips are identical but for their
  text. A trigger-kind icon (`trigger-schedule` → a clock, `trigger-message` → an envelope) says at a
  glance what wakes each flow up.
- `FlowCanvas.tsx:275` — `const BLOCK_ICON` is round-eight vocabulary drift in an identifier. Rename to
  `ROLE_ICON`. **Rendered copy is clean** — I grepped both owned files and read the full rendered text
  at 1440: no on-screen string says "block" meaning a step. The only on-screen "block" is `house.ts:175`,
  *"as one block. Counts against your block limit"*, which is the round-eight meaning and is correct.
- `FlowCanvas.tsx:60` and `:96` compute the same hold predicate twice; hoist it.
- `page.tsx:56` — `1 of 2 switched on` renders the "1" at `clamp(56px, 8.4vw, 108px)` while the other
  three figures sit at `clamp(22px, 2.4vw, 30px)`. The lead figure is the **least** informative of the
  four. Lead with `85 runs so far` or with the pool.

---

## REFERENCES

### refero — every id, and what each supplies

| id | what | what it supplies here |
|---|---|---|
| **`272f6a75-7dc1-4099-ab9f-d690ba89786b`** · Jitter, `jitter.video` — **image opened, full** | SVG motion editor: a narrow left layer list aligned row-for-row with a wide right track area, a time ruler (0s…5s), one bar per lane positioned and sized by when it happens, and **a red playhead spanning the full height with a pill at its top carrying the current value (`2.42`)**. Transport (▶, loop) sits top-left, above the layer list. | **The tab's missing object.** A graph answers *what is connected*; this tab's own headline asks *what is running*, which is a question about time and money. Taken: the ruler, the lane-per-step alignment, the full-height playhead with its value pill, and the transport sitting **on** the ruler rather than floating above a canvas. **Not taken:** its purple/grey chrome, its 0px radii, its dark header. This is the reference **furthest** from what this tab already is (§T), which is the point — the existing build already took the node-canvas neighbourhood twice over. |
| **`80d54084-d915-4ebb-b643-8e2cc0abc750`** · Suno Labs, `suno.com/labs/milo` — **image opened, full** | A full-width **transport band** carrying Play, BPM, Swing, Vol and a lettered pattern bank; below it numbered lanes `1…12`, every lane identical in shape and differing only by its colour chip and its filled cells. | The transport as a **first-class band**, not a lone pill. `Run it and watch` is currently a 162×38 button with 1100px of nothing beside it. And the lane discipline: **every step row identical in shape, differing only in hue and content** — which is Spotify's constant-chrome rule from SYSTEM-9 §① applied at row scale. **Not taken:** the dark canvas, the neon cyan, the density. |
| **`b5ab8ddf-a6b4-4b48-ab83-eb36b00af544`** · Rox, `run.rox.com/billing` — **image opened, full** | *Aggregate Log for March 2026*: a search field, a four-column table (Task · Tasks Completed · Actions Used · Most Recent Use), chevrons on expandable rows, a dated start/end + Download CSV block beneath. Hairline row rules; no shadow. | The **run history** this tab counts 85 of and shows none of (PROPOSED §6), and the shape that makes `103 credits they have spent` checkable. **Not taken:** its near-black ground. |
| **`a0f473eb-0310-4df5-b5f6-5bc124ad5954`** · Operate, `operate.so` — **full style pulled** | *"digital ledger, subtle grid"*. A ruled record sheet rather than a blank whiteboard. Card elevation is a **`0.5px` inset border, never a shadow**; `sectionGap 42px / cardPadding 16px / elementGap 8px`; a mono face reserved for data labels at **14–16px with `0.050–0.300em` tracking**; a single accent used **sparingly** as the one focal point. | Four things: (a) a canvas that means something rather than a blank one — PROPOSED §8; (b) the 1.25px inset outline weight — §8; (c) the data-label type rule that fixes the 9.5px headers — §9; (d) the three-step spacing rhythm for the whole tab. ⛔ **Its palette is explicitly NOT taken.** Its `#433787` accent violet sits near Pantara's Amethyst by coincidence; the hue here is `palette.ts:78` and comes from Pantara. |
| `af8a653c-eed3-4ea5-b8c9-122e4a068e44` · fal · `6812a1d1-9d61-469b-8991-b7588b47def1` · ManyChat | The locks the current build already names at `FlowCanvas.tsx:16-18`. | Re-read, not re-taken. **Both are the near neighbourhood §T tells you not to build from again.** They stay as the source of the ports, the bezier and the dotted ground — and BROKEN §10 is the finding that the dotted ground was cited and then rendered at 1.06:1. |

### Motion+ — every URI, and the one I could not open

⚑ **Stated once more because it matters: `search-motion-source` returned `resource_link` items and this
session has no `resources/read`. The URIs below are exact. The source is not in this file and I have
invented nothing to stand in for it.**

| URI | MotionScore | what it supplies |
|---|---|---|
| `motion://examples/react/motion-path` | **B** | The token that travels — replaces the frozen SMIL in BROKEN §1. Demo: `https://examples.motion.dev/react/motion-path` |
| `motion://examples/react/drag-constraints` | **A** | Ref-bounded drag; the 390 reorder in PROPOSED §10. Demo: `https://examples.motion.dev/react/drag-constraints` |
| `motion://docs/react/react-use-drag-controls` | — | Starting a drag from a handle, so a row can be both a link and a draggable thing |
| `motion://examples/react/use-time` | **A** | **One clock.** The playhead, the switched-on pulse and the held-step breath all read from a single `useTime`, per SYSTEM-9 §④ *"one driver, never one per element"*. Demo: `https://examples.motion.dev/react/use-time` |
| `motion://docs/react/react-use-time` | — | The hook's contract |
| `motion://examples/react/base-toggle-group` | **B** | The on/off switch and the flow switcher — shared-layout selected highlight. Demo: `https://examples.motion.dev/react/base-toggle-group` |
| `motion://examples/react/radix-toggle-group` | **B** | Same mechanism, the Radix variant, if the project's primitives suit it better |
| `motion://ui/react/nav-command-palette` | — (Motion UI section) | The searchable Add-a-step palette, PROPOSED §12. **A tab agent may not install it.** Demo: `https://motion.dev/ui/sections/react-nav-command-palette` |
| `motion://docs/react/react-animate-number` | — (**Motion+**) | The credit counter during a run, and the pool figure after it. Source not returned |
| `motion://docs/react/react-svg-animation` | — | `pathLength` for drawing a connector end to end, named in SYSTEM-9 §④ |
| `motion://docs/react/react-animate-presence` | — | The trace line mounting under a step; already used at `FlowCanvas.tsx:240` |

Searched and **returned nothing** for `react`: `"SVG path drawing pathLength line draw"`. The codex has
the doc (`react-svg-animation`, named in SYSTEM-9) but no example under that phrasing.

---

## SIGNATURE

> # ⛔ **THE RUN RULE — a ruled strip whose axis is CREDITS, with the pool's edge drawn on it.**

SYSTEM-9 §③.4: *"A tab with no signature object has not finished its round."* **This tab has none.** A
node canvas is the most generic object in software; ManyChat, fal, Relume, n8n and twenty others have
one, and refero returns 476 of them for a single query. Nothing on `/flows` would be recognised from
across a room.

**The object:** a full-width ruled strip that lives directly under the graph, in the tab's Amethyst.

- **Its axis is credits, not seconds.** `0` at the left; the flow's full cost at the right. Each step
  owns a segment whose width is what that step costs, in its own surface's hue, with the free steps
  (triggers, the hold) drawn as hairline ticks rather than segments — *so you can see at a glance that
  one step is 70% of what this flow costs you* (india: `read-seo` is 12 of 17).
- **The pool's edge is a hard line across it.** At 189 left and 17 a run, the rule carries a second mark
  reading `11 runs left in the pool`. Set a monthly ceiling and a third mark appears. **The refusal in
  `page.tsx:114` stops being a sentence in a grey panel and becomes a line you can see the run about to
  hit.** Correct at rest, before anything is pressed — SYSTEM-9 §④ rule 1.
- **The hold is a gate drawn across the rule**, not a node among thirteen. Everything right of the gate
  is drawn at half weight until it is released, because it has not happened. *That* is what "every flow
  shipped here stops before it acts in public" looks like.
- **During a run the playhead travels it**, on the `useTime` clock, and it is the only thing in Pantara
  that moves in real time against money.

Taken from Jitter (`272f6a75`) — the ruler, the full-height playhead, the value pill at its head. Taken
from Operate (`a0f473eb`) — the ruled-record-sheet discipline and the hairline weights. The axis being
**credits rather than time** is the choice that makes it this product's and no one else's: nothing else
in the corpus draws a ruler in money.

---

## TWO INVENTIONS

### ⓐ VISUAL / MOTION — **THE SURFACE GUTTER: A RUN LIGHTS THE PRODUCT IT WALKS THROUGH**

`FlowCanvas.tsx:268-270` already makes the claim: *"a run reads as a path through Pantara rather than as
a diagram."* **The screen does not deliver it.** The hues are on the cards and nowhere else; nothing
connects the Inbox violet on a node to the Inbox.

**The invention:** down the left edge of the canvas, a narrow gutter listing **the places this flow
reaches, in order of first touch** — `Every morning · SEO & GEO · The Analyst · The Network · Trust · The
Market` — each a 4px tick in that surface's `solid` with its name in its `deep`. **At rest it already
answers the question nobody can currently answer: which parts of my business does this thing touch?**
During a run each tick fills as its step fires, so the gutter is a second, slower reading of the same
event — the graph says *which step*, the gutter says *which part of the product*.

**Bound to:** `STEP_BY_KIND[n.kind].surface` over the run's waves — data that already exists and is
currently spent on card colour alone.

**Reversed:** on Stop the ticks drain in reverse order, last-touched first, so stopping visibly retracts
the run rather than freezing it. Under reduced motion the gutter renders every tick filled at its
resting state and the run marks the current one with a static dot — no travel, nothing lost.

**Source:** `motion://examples/react/use-time` (MotionScore A) — one clock for the whole gutter, never
one per tick, per SYSTEM-9 §④.

⚑ **And its extension, which belongs to the co-ordinating pass because `Nav.tsx` is shared chrome:** the
same signal in the rail. When a run touches the Market, the rail's Market tile carries the Market's own
azure for the length of that step. A member watching a run watches their own navigation light up in
order. *That* is the sentence at `:268` made true. Queued below, not built here.

### ⓑ FUNCTIONAL — **RUN IT AGAINST LAST TUESDAY**

Nobody's real question about an automation is *what will it do*. It is **what would it have done** — and
this product is the rare one that can answer, because the record is dated and every step is a real
function of it.

**The invention:** the transport gains a date. `Run it and watch ▸ as of 12 September`. The run executes
against the record **as it stood on that date** — the SEO figures of that morning, the jobs that were
open, the messages that had arrived — and prints what each step *would* have produced. Then it draws the
diff: **what you actually did that week, beside what the flow would have done.** A flow you have not
switched on can be tested against a month you already lived through, which is the only honest way to
decide whether to switch it on.

**Bound to:** the date control on the transport → `NOW` substituted through `traceFor`, against seed data
that is already timestamped. It follows the chain Lens 4 asks for: a replay produces a comparison, a
comparison produces a decision, the decision is the switch in PROPOSED §13.

**Reversed:** a replay is **read-only and marked so** — the canvas carries a `as of 12 Sep · replay`
band, the Release button is replaced by *"a replay cannot act"*, it costs nothing from the pool, and
leaving the date clears it. Nothing a replay produces can ever reach the market. That is the same hold
doctrine the tab already runs on, applied one level up.

---

## PROPOSED — shared

**Named here, built by the co-ordinating pass. This tab builds none of them.**

### 1 ⛔ `isHouse()` IS FALSE FOR EVERY HUMAN ACCOUNT, SO TWO PAID SURFACES ARE UNREACHABLE

`seed.ts:87` is the only `tier: "house"` in the product and it is the `pantara` house account. `/flows`
and `/seo` therefore render `HouseGate` for every session, and the only way past it is a query string
**nothing in the product produces** (`grep -rn "preview=1" src/` → one hit, `life/page.tsx:56`). This is a
seed-and-progression decision, and `BRIEF-9.md` Lens 6 already puts `progression.ts` in the co-ordinating
pass. **Either `ines` is House, or `HouseGate` grows the door Life already has.**

### 2 ⛔ `HouseGate` NEEDS LIFE'S "LOOK AT IT FIRST" BUTTON

`HouseGate.tsx:30-39` has two actions and neither shows the product. `life/page.tsx:56` already has the
pattern: `<Btn href="/life?preview=1" tone="ghost">Look at it first</Btn>`. `HouseGate` is read by three
tabs, so it takes a `preview` href and renders the third button. **This is the single highest-value
change in this file: it is what makes 275 lines of work visible to anybody.**

### 3 ⛔ `Doorway` `StateDoor` HARD-CODES A FULL VIEWPORT — SECONDING THE MARKET

`Doorway.tsx:172` — `minHeight: calc(100dvh - var(--topbar) - 160px)`. On `/flows` that is **720px for
four figures and two ghost links, with an empty right half**, and it puts the tab's entire object below
the fold at 1440×900. The Market agent raised this for `shape="ask"`; here it is `shape="state"`. **Two
tabs, two shapes, same cause.** It should be a prop with a floor, not a constant.

### 4 ⛔ A RULE FOR SURFACES WHOSE JOB IS TO CARRY OTHER SURFACES' HUES — AN ADDITION TO SYSTEM-9 §③

SYSTEM-9 §③.1 says a tab's ground is its one free variable. **Flows breaks the assumption behind it:**
this surface's whole argument is that a step wears the colour of the place it reaches into, so its canvas
carries **twelve other surfaces' hues at once**. An Amethyst ground under a rainbow is unreadable, and a
neutral one currently reads as no ground at all.

**Proposed addition:** *when a surface's job is to carry other surfaces' hues, its ground goes neutral
and its own hue moves to the frame — the ruler, the transport, the gutter, the head.* This governs
`/flows`, and it governs the Wire's brick tags and the Analyst's references the same way. Decided once,
for everybody, per §⑦.

### 5 ⛔ `SURFACE_HUE.onboarding` IS THE CONFIRM HUE

`palette.ts:69` — `onboarding: { solid: "#12b76a", room: "#ddf6ea", deep: "#0a6e40" }` — identical to
`STATE_HUE.verified` and `STATE_HUE.settled` (`palette.ts:28-29`). SYSTEM-9 §② : *"Confirm green means
one thing. It is never a general success colour and never an accent."* **Every surface that shows the
onboarding hue is showing "both parties ticked."** Measured on this tab's canvas as a node header and an
edge stroke. It needs its own hue.

### 6 ⛔ `--color-ink-3` IS 3.51:1 ON PAPER AND IT IS THE PRODUCT'S DEFAULT SECONDARY INK

`globals.css:23` — `#8b8291` on `--color-paper` `#fbf9f7`. **3.51:1.** Below AA at every size under
18.66px. Measured in three places on this tab alone (BROKEN §11), and it is read by twenty tabs. It
darkens, or the product accepts that its secondary copy is not readable. SYSTEM-9 §② already argues the
principle — *"A washed-out string cannot be contrast-checked and reads as unfinished"* — and this token
is the counter-example sitting inside the rule.

### 7 · `credits.ts` HAS NO `flows` METER

`credits.ts:43-50` — `Meter` is `analyst | clerk`. The Doorway asserts `103 credits they have spent` and
no breakdown anywhere in the product can corroborate it. Either `Meter` gains `flows` (and `seo`), or the
figure is withdrawn. Read by four tabs.

### 8 · `scripts/provenance.mjs` DOES NOT KNOW ABOUT SMIL

`MECHANISMS` (`provenance.mjs:37+`) covers `@keyframes`, `animation:`, `<motion.*>` and the hooks.
`<animate>`, `<animateMotion>` and `<animateTransform>` are not mechanisms, so rule 14 passed the one
animation in this tab that does not run. Add the three SVG tags.

### 9 · MOTION UI TO INSTALL

`motion://ui/react/nav-command-palette` — for the Add-a-step palette (PROPOSED §12). A tab agent may not
run `npx shadcn@latest add @motion/<section>`; the co-ordinating pass installs it, restyles it to
Pantara's tokens, and names where it landed.

### 10 · THE RAIL LIGHTS AS A RUN WALKS IT

`Nav.tsx` / `Shell.tsx`. The extension of INVENTION ⓐ: while a run is executing, the rail tile for the
surface the current step reaches into carries that surface's `solid` for the length of the step, on the
same `useTime` clock. One shared change; one tab's invention made whole.
