# network — round 2

**Read-only research pass. Route `/network`, owner files `src/app/network/page.tsx` and
`src/components/NetworkMap.tsx`. Measured on the running dev server at 3300 with Playwright, at 1440×1000
and 390×844, with CPU throttling at 1×, 4× and 6× via CDP.**

⛔ **ONE SOURCE OUTAGE, STATED RATHER THAN PAPERED OVER.** No `ReadMcpResourceTool` — or any MCP
resource-reading tool — is exposed in this session; `ToolSearch` for "read mcp resource", "+resource read
resources" and `select:ReadMcpResourceTool` all return nothing. So `motion://…` URIs **could not be resolved
to source.** `search-motion-source` and `search-motion-docs` both answered and named the URIs; I then
fetched the three public doc pages they point at and the verbatim snippets below come from those. The
Motion+ **examples** (`line-graph`, `number-radix-slider`, `number-counter`, `number-formatting`,
`number-engagement-stats`) are membership-gated and their source was **not obtainable** — they are named in
REFERENCES with what they supply and nothing is reconstructed from their descriptions.

---

## MEASURED

### The shape of the page

| | 1440 × 1000 | 390 × 844 |
|---|---|---|
| page height | **6,225 px** | **9,879 px** |
| served HTML | **503 KB**, TTFB 200 ms (3 runs: 202/201/200 ms) | same |
| DOM elements, whole route | **1,942** (reach d2) · 1,873 (d1) · 1,628 (growth mid-replay) | 1,942 |
| `.netmap` top | **y = 1,018** | **y = 1,072** |
| `.netmap` height | 752 px (reach) · 738 px (d1/d3) | **947 px** |
| the graph `<svg>` itself | **982 × 609** | **362 × 224** |

⛔ **The map — the tab's entire subject — starts 1,018 px down.** The first viewport is 100% Doorway: a
pale blue room with `Who has worked with whom` at 74px, three figures, four tiles, and roughly 230 px of
empty ground above and below them. A stranger who does not scroll has seen no map.

### The graph, element by element (`svg[viewBox="0 0 1000 620"]`)

| mode / depth | `<line>` | `<circle>` | node `<g>` | `<text>` | pulse circles |
|---|---|---|---|---|---|
| reach, d=2 | **180** | 134 | 60 | **1** | 14 |
| rooms | 180 | 134 | 60 | **1** | 14 |
| fields | 180 | 134 | 60 | **1** | 14 |
| d=1 | 180 | 88 | 37 | **1** | 14 |
| **d=3** | **180** | **134** | **60** | **1** | 14 |
| growth (2.5 s in) | 10 | 36 | 17 | 1 | 2 |

- 134 circles = 60 node discs + **60 selection haloes rendered at `opacity:0` for unselected nodes**
  (`NetworkMap.tsx:258`) + 14 pulses.
- **`<text>` = 1.** At rest the entire map carries exactly one label: `You`. Fifty-nine people are
  identical white dots. `NetworkMap.tsx:262` gates the label on `isMe || isSel || (pulling && lit)`.

### The cut — does it read honestly, and is 180 the right number

**Three different totals for the word "lines" appear on one page.**

| where | figure | what it actually counts | file:line |
|---|---|---|---|
| Doorway hero | **803** "lines on the whole map" | `E.length` — every edge in the record | `page.tsx:91` |
| Doorway way-card | **803** "confirmed lines" | same | `page.tsx:94` |
| map banner | **743** | `g.totalLinks` — edges inside the depth-2 ring | `NetworkMap.tsx:176` |
| map banner | **180** drawn, **563** "in the record and not drawn" | `MAX_LINKS` | `network.ts:325` |

**And the banner's remedy sentence is false.** `NetworkMap.tsx:180` reads *"Drop to depth one and the map
is the whole of it."* Measured at `?d=1`: **"Drawing 180 of 352 lines"**, 172 still undrawn. There is no
depth at which the map is the whole of it.

**Is 180 right? No — the cut is applied to the wrong thing.** Of the 180 drawn lines, only ~36 touch you;
the other ~144 are rim-to-rim edges drawn at `rgba(255,255,255,.03)` and `rgba(255,255,255,.1)`
(`NetworkMap.tsx:202`). On the rendered page they are one undifferentiated grey hairball behind the
starburst — they carry no readable information and they are 80% of the reconciled element cost. So the
map pays full price for 144 lines nobody can read, and withholds 563 it could have shown as the same
texture for the cost of one element. See **PROPOSED P2**.

### Pointer-move cost — this is the headline

`setHover` (`NetworkMap.tsx:55`, written at `:254`) re-renders 180 `motion.line` + 60 `motion.g` + up to
14 `Pulse` components. Sweep = pointer moved across 24 node centres, 45 ms apart.

| | idle (pulses running, no pointer) | pointer sweep over 24 nodes |
|---|---|---|
| **1× CPU** | avg **16.66 ms**, max 17.0 | avg 16.67 ms, p95 17.6, max **34.3** |
| **4× CPU** | avg **16.5 ms**, p95 17.5 | avg **82.6 ms**, p95 **157 ms**, max **170.9 ms**, **14 long tasks, longest 148 ms** |
| **6× CPU** | avg **16.5 ms**, p95 17.6 | avg **179.3 ms**, p95 233.5, max 252, **24 long tasks, longest 206 ms** |
| 4×, at `?d=1` (37 nodes) | 16.6 ms | avg **94.6 ms**, p95 159.8 — **no better** |

**Growth replay, 6 s, 1× CPU: 745 frames, avg 16.70 ms, p95 17.7, max 27.4, zero long tasks.**

⛔ **So round eight's 180-cap fixed the wrong half.** Idle is a clean 60 fps at 6× throttle — the `useTime`
pulse mechanism costs nothing, and the cap did its job there. **The remaining fault is the pointer**, which
is the only way this map is ever touched: on a mid-range laptop the map runs at **6 fps while the cursor is
inside it** and blocks the main thread for up to 148 ms at a time. And it does not improve at depth 1,
because the cap holds 180 lines either way.

### 390 — the map is not usable on a phone

- The graph `<svg>` is **362 × 224 px** and holds **60 nodes and 180 lines**.
- Node hit-boxes: **min 8 px, max 24 px. 60 of 60 are under 44 px; 59 of 60 are under 24 px.**
- The mode switcher (`Reach / Rooms / Fields / Growth`) sits at the very top of `.netmap` and is
  **completely covered by the sticky topbar** when the map is scrolled into view — screenshot confirms only
  the Depth row is visible. The tab's four arrangements are invisible on a phone.
- That mode row is also clipped: `scrollWidth 373` vs `clientWidth 330`, inside `.noscroll` — "Growth"
  runs off the right edge with no scrollbar and no affordance.
- The undrawn banner takes **4 lines / ~120 px** of a 947 px block to say the map is incomplete.

### Contrast, inside the map only (computed against the resolved painted ancestor)

| element | ratio | need | file:line |
|---|---|---|---|
| **`Read their record`** — the map's primary action, #fff on `--color-brand` | **3.31:1** | 4.5 | `NetworkMap.tsx:343` |
| stat labels `standing` / `jobs confirmed` / `people worked with` / `first line drawn` — `--color-oink-3` | **3.49:1** | 4.5 | `NetworkMap.tsx:365` |
| eyebrows `FIELDS ON THE LINE`, `ROOMS IN COMMON` | **3.58:1** | 4.5 | `:311`, `:322` |
| `you` / ring line under the name | **3.58:1** | 4.5 | `:296` |
| the undrawn banner's second clause | **4.14:1** | 4.5 | `:179` |
| the mode `asks` line under the canvas | **4.14:1** | 4.5 | `:276` |

`walk` rule 17 is scoped to `.rail, header` (`scripts/walk.mjs:127`), so none of these are machine-caught —
they are exactly the per-tab colour decisions the rule's comment says rounds two to five re-take.

### Semantics

`nodeGroups 60 · tabindex 0 · role 0 · aria-label 0 · <title> 0 · focusables in the whole map 8`
(4 mode links, 3 depth links, 1 record link). **The map cannot be operated without a pointer at all**, and a
screen reader gets one summary string.

### Radii on the route

`9999px ×166 · 20px ×24 · 14px ×25 · 10px ×63 · 40px ×2` — all platform tokens. The stray `3px ×6`,
`2px ×47`, `1.5px ×4`, `5px ×1` are icon-internal `<rect>`s, not chrome. **But `NetworkMap.tsx` writes
`borderRadius: 10` as a raw number in nine places** (`:131 :146 :156 :314 :324 :334 :343 :349 :363`) rather
than `var(--r-xs)` — the value is right, the provenance is not, and `Read their record` / `Back to you` are
**buttons at 10px** where SYSTEM-9's grammar says an act is a pill.

### Sections below the map

| section | height at 1440 | anchor |
|---|---|---|
| Doorway + map container | 6,079 px total | — |
| **Projects held up** (blocks) | **942 px** | none |
| **What is stuck** (ventures) | **2,393 px** | `#blocked` |
| Pairs neither of you searched for | 270 px | **`#rooms`** |
| the six panels | inside `#reach` | `#reach` |

**Two sections do the same job.** `network.ts:452` argues in its own comment that a venture is the *wrong*
unit for "what is stuck" and a block is the right one — and then both ship, 3,335 px of the page between
them, with the wrong one three times larger than the right one.

---

## BROKEN

**B1 · `?d=3` renders a byte-for-byte identical map to `?d=2`.** `src/components/NetworkMap.tsx:153-163`.
Reproduce: open `/network?d=2` and `/network?d=3`, dump every node `transform` and every line's
`x1,y1,x2,y2`, sort and compare — **identical strings**, 60 nodes and 180 lines both times, same "563 not
drawn". The depth-2 ring already reaches everybody the consent rules allow (`network.ts:344`). This is the
repo's own Rule 13 — *a control that does nothing cannot be shipped* — live on the page. `walk` rule 13 misses
it because it only tests `<button>` elements with no handler, and these are `<Link>`s.

**B2 · Three contradicting totals for one word.** `page.tsx:91` and `page.tsx:94` print **803**;
`NetworkMap.tsx:176` prints **743**; the drawn count is **180**. Same page, same noun, 1,000 px apart.

**B3 · A refusal that states a false remedy.** `NetworkMap.tsx:180`: *"Drop to depth one and the map is the
whole of it."* At `?d=1` the banner itself reads *"Drawing 180 of 352 lines"* — 172 undrawn. Reproduce:
open `/network?d=1` and read the two sentences next to each other.

**B4 · A way-card that lands on the wrong section.** `page.tsx:96` — `{ href: "#rooms", name: "Through your
rooms", figure: rooms.length, label: "rooms you are in" }` — scrolls to `page.tsx:244`,
`<Shelf id="rooms" title="Pairs neither of you searched for">`, which is about introductions and mentions no
room. The actual rooms panel is `page.tsx:377-388`, inside `#reach`, with no anchor.

**B5 · Growth destroys its own resting state.** `NetworkMap.tsx:96`:
`React.useEffect(() => { if (mode === "growth") { setT(0); setPlaying(true); } … }, [mode])`. Measured: the
server sends **180 `<line>` and 195 `<circle>`** for `/network?m=growth` — the finished map — and the mount
effect then wipes it to `t=0` and replays. Reproduce: `curl -s 'localhost:3300/network?m=growth' | grep -c
'<line'` → 180; screenshot at 150 ms → 2 lines. The first correct paint is deleted by an effect the member
did not ask for, which is standing rule 1 read backwards.

**B6 · Nodes entering mid-replay fly in from the SVG origin.** `NetworkMap.tsx:250`:
`initial={mounted && !reduced ? { opacity: 0, scale: 0.4 } : false}` — `x` and `y` are absent from `initial`,
so a node mounting during the replay starts at `translateX(0) translateY(0)` (the canvas's top-left) and
springs to its place, while its edge is already drawn to the correct endpoint. Visible in
`shots/nmap-growth-mid.png` as stray discs at the left rim and lines running off the bottom-left corner.

**B7 · Selecting a person and then changing mode loses them.** `sel` is component state
(`NetworkMap.tsx:54`); the mode and depth controls are `<Link href="/network?m=…">` (`:128`, `:154`) to a
server component, so every mode change is a full navigation and `sel` resets to `me`. Reproduce: click any
node, click `Rooms` — the inspector is back on *You*. The selection is also not linkable or shareable.

**B8 · Five dead pills per blocking brick.** `page.tsx:211-220` wraps `un.direct` candidates in
`<Link href={/record/…}>`; `page.tsx:221-227` renders `un.oneIntroduction` candidates as a **plain `<span>`**
with identical padding, radius, avatar and type. On the rendered page (`shots/nw-y2800.png`) five of the
sixteen visible people-pills do nothing and look exactly like the eleven that do.

**B9 · Confirm green spent on a distance.** `page.tsx:217`: `<Chip hue={STATE_HUE.verified}>direct</Chip>`.
SYSTEM-9 §②: *"Confirm green means one thing — both parties ticked. It is never a general success colour and
never an accent."* Here it means "one hop away".

**B10 · `Edge.render` is computed and never read.** `src/lib/network.ts:23` declares it, `:62` computes
`named | unnamed` from both parties' `consent.shownInNetwork` — and a repo-wide grep finds **no other
reference anywhere in `src/`**. The tab's stated "consent-bound rendering" is half-built: the gate that
*excludes* a pair works (`:61`), the gate that *anonymises* a one-sided pair is dead, so a member who never
opted in is drawn fully named as long as the other party did.

**B11 · Whole map unreachable without a pointer.** 60 node groups, zero `tabindex`, zero `role`, zero
`aria-label`, zero `<title>`. `NetworkMap.tsx:249-268`.

**B12 · At 390 the mode switcher is behind the topbar and clipped.** `.netmap` has no `scroll-margin-top`
and its control row is not sticky; `NetworkMap.tsx:126` puts the modes in a `.noscroll` overflow container
that is 373 px wide in a 330 px box.

**B13 · Sixty tap targets between 8 px and 24 px at 390.** `NetworkMap.tsx:398` (`network.ts`) floors the
radius at 9 viewBox units; in a 362 px-wide render of a 1000-unit canvas that is 3.3 CSS px of disc.

**B14 · Twelve dead imports and a dead component in the page.** `src/app/network/page.tsx` — `Room`, `Btn`,
`Empty`, `Seal`, `BrickCard`, `ACTIVE`, `VENTURES`, `JURISDICTION_NAME`, `compact`, `totalGbp`, `hash` each
appear exactly once in the file (the import line), and `SpringNum` is used only by `function Fig` at
`page.tsx:406-413`, which nothing calls.

**B15 · The inspector's right column is ~280 px of empty ground** below `Read their record` at 1440
(`NetworkMap.tsx:291`, `alignContent: "start"` in a 752 px grid row), on every mode.

**B16 · `route()` rebuilds the whole adjacency map on every call, and the page calls it per node.**
`network.ts:88-92` builds a fresh `Map` over all 803 edges inside `route()`; `page.tsx:59` calls it once for
every node that is neither you nor a direct neighbour — ~24 times per request. 503 KB of HTML at 200 ms TTFB.

**B17 · Nine identical refusals in a row.** `network.ts:209` returns the literal string *"No holder. Nobody
has taken it."* for every `open` brick, and `shots/nw-y2800.png` shows it nine times down one screen.

---

## PROPOSED

⛔ **§T — the reference furthest from what this already looks like.** The current map *is* Memotron
(refero `b45d348e`, image opened): dark canvas, radial graph, mode switch top-left, depth top-right, right
inspector. Round eight took its chrome. Two things follow. First, taking it again is exactly what §T
forbids. Second — and this is the finding — **the reference itself argues against what was built from it**:
Memotron's graph shows **seven nodes and labels every one of them.** Pantara's shows sixty and labels one.
The thing that makes the reference legible was the one thing not taken.

So the composition here comes from **Uniswap Cup** (style `46156b44`, opened in full): a stark light canvas,
**two parties as blocks joined by an explicit connector**, all figures in mono with tight tracking, the
accent reserved *only* for the decided outcome, compact 8 px element gap, information blocks sitting
adjacent to connection lines. Its palette (`#f2f2f2`/`#000`/`#f50db4`) and its 0 px corners are **not**
taken — Pantara is paper, ink, persimmon and has no 0 px radius. The ruled ground for the replay comes from
**Operate** (style `a0f473eb`, opened in full): *"digital ledger, subtle grid… thin, inset borders… a trail
of light markers"*, elevation by hairline inset rather than shadow.

---

### P1 · Take the pointer out of React. This is the measured fault and it is the first thing to fix.

Hover currently re-renders 254 motion components. Replace the `hover` **state** with one **motion value**
that every edge and node subscribes to, so a pointer move restyles the SVG without a single React render.

**MOTION SOURCE · `motion://docs/react/react-use-transform`** — *"Transform the output of one motion value
into a new motion value."* Verbatim from the doc page (fetched at `motion.dev/docs/react-use-transform`,
because the `motion://` URI could not be resolved — see the outage note at the top):

```jsx
const { opacity, scale, filter } = useTransform(...)
```

Applied here:

```tsx
/* ⛔ MOTION SOURCE · motion://docs/react/react-use-transform — one motion value
   read by many subscribers, each deriving its own output WITHOUT a React render.
   MEASURED, round two: hovering re-rendered 180 <line> + 60 <g> + 14 <Pulse> and
   cost 82.6 ms per frame at 4x CPU (14 long tasks, longest 148 ms) and 179 ms at
   6x. Idle was already a clean 16.5 ms, so the 180-cap was never the problem —
   the pointer was.
   ⛔ BOUND: subscribers = drawn edges + nodes, capped by the ring set. It does
   not grow with the record, and it does not grow with pointer speed either —
   a motion value coalesces to one write per frame. */
const near = useMotionValue<string>(me);

/* the pointer no longer calls setState */
onPointerEnter={() => near.set(n.h)}
onPointerLeave={() => near.set(sel)}

function Edge({ l, A, B, me, near, hue }: {
  l: GLink; A: GNode; B: GNode; me: string; near: MotionValue<string>; hue: string;
}) {
  const litFor = (n: string) => (n === me ? l.a === me || l.b === me : l.a === n || l.b === n);
  const stroke      = useTransform(near, (n) => (litFor(n) ? hue : "rgba(255,255,255,.10)"));
  const strokeWidth = useTransform(near, (n) => (litFor(n) ? Math.min(4.5, 1.8 + l.w * 0.6) : 0.9));
  return (
    <motion.line
      x1={A.x} y1={A.y} x2={B.x} y2={B.y}
      style={{ stroke, strokeWidth }}
      strokeLinecap="round"
    />
  );
}
```

`stroke` and `stroke-width` are CSS presentation attributes on SVG, so they are settable through `style` and
Motion writes them off its own frame loop. **`sel` stays React state** (the inspector's text must re-render)
and writes into `near` on change; the canvas never re-renders for a hover again. Expected: the 82.6 ms frame
returns to ~16.7 ms, because React does zero work per pointer move.

The same change removes the second cost: `Pulse` is keyed `p-${l.a}|${l.b}` (`NetworkMap.tsx:237`) but its
**set** changes whenever `touching` changes, so today every hover unmounts and remounts up to 14 `useTime`
subscriptions. Under P1 the pulse set is chosen once and each pulse reads `near` itself.

### P2 · The hairball becomes one static path, and then the map stops lying.

144 of the 180 drawn lines are rim-to-rim texture. Draw them as **one** element, built as a `d` string,
never animated and never reconciled — and then raise the cap on the *drawn* set to the whole record,
because a path with 707 segments costs one element.

```tsx
/* ⛔ THE LINES THAT ARE NOT YOURS ARE THE MAP'S TEXTURE, NOT ITS STATEMENT.
   MEASURED round two: 144 of 180 drawn lines were rim-to-rim strokes at
   rgba(255,255,255,.03) — invisible as information, 80% of the reconcile cost,
   and the reason 563 real lines were being withheld and confessed to.
   One <path>, one element, whatever the record holds. Zero pointer cost. */
const backdrop = React.useMemo(
  () => rest.map((l) => `M${byH[l.a].x} ${byH[l.a].y}L${byH[l.b].x} ${byH[l.b].y}`).join(""),
  [rest, byH],
);
<path d={backdrop} fill="none" stroke="rgba(255,255,255,.07)" strokeWidth={0.7} />
```

⛔ **This answers the question the brief asked. 180 is the wrong number, because the cut was applied to the
wrong thing.** The right numbers are **~36 animated, individually-lit lines (yours, bounded by your
neighbour count) + 1 static path carrying the other ~707**. `MAX_LINKS` (`network.ts:325`) then governs only
the *interactive* set, `undrawn` goes to **0**, and `NetworkMap.tsx:169-183` — four lines of apology and one
false sentence — is deleted outright. The map stops confessing because it stops hiding anything.

### P3 · Label the ring at rest, and stop drawing ring 2 as dots.

`<text>` count is **1**. Memotron labels all seven of its nodes; that is why it is readable. Here:

- every ring-1 node carries its first name at rest — bounded by `myEdges.length` (36 today, and it is a
  person's real counterparty count, not a data volume);
- ring 2 leaves the picture and becomes what it already is elsewhere on the page — a count and a list
  (`page.tsx:296-320` already draws exactly that);
- which also kills B1, because with ring 2 out of the picture the depth control has one honest job.

### P4 · The depth control states what each option is, and never offers a dead one.

`graphFor` already builds `ring`; return the largest depth at which the ring gained a member and render only
that far. And name them rather than numbering them — Uniswap Cup's lesson is that a mono figure belongs on a
*quantity*, not on a mode:

```tsx
/* network.ts — graphFor() already has this; return it. */
const reachedAt = [...ring.values()].reduce<number[]>((a, d) => (a[d] = (a[d] ?? 0) + 1, a), []);
const maxUsefulDepth = reachedAt.reduceRight((m, n, d) => (m === 0 && n > 0 ? d : m), 0);
```

```tsx
// NetworkMap.tsx — one control, each option carrying its own count
{DEPTHS.slice(0, maxUsefulDepth).map((d) => (
  <Link key={d.n} href={`/network?m=${mode}&d=${d.n}`} scroll={false}>
    <span style={{ borderRadius: "var(--r-pill)", … }}>
      {d.name}<span className="fig">{d.people}</span>
    </span>
  </Link>
))}
// DEPTHS = [{ n:1, name:"People you worked with" }, { n:2, name:"One introduction out" }]
```

### P5 · One noun, one number.

`page.tsx:88-98` must state what 803 actually is, next to what the map actually draws:

- `803` → *"confirmed lines in the whole record"*
- add `743` → *"within one introduction of you"*
- `myEdges.length` (36) stays the lead figure, because that is the one that is about **you**.

### P6 · Every "who could fill it" pill is a link, and the chain finishes.

`page.tsx:221-227` becomes a `<Link href={/record/${c.handle}}>` like its neighbour at `:212`, and both gain
the act the section is missing. The tab already owns the mechanism — `ActBtn` at `page.tsx:264` — and the
introduction terms are already in the data and already enforced (`network.ts:138`, `:344`) while being shown
nowhere. `MEMBER_BY_HANDLE[via].consent.introductionPrice` exists and is never printed, although
`page.tsx:264`'s success copy already promises *"at their stated price"*.

### P7 · The growth replay keeps its resting state and gains a figure.

Two changes at `NetworkMap.tsx:96`:

```tsx
/* ⛔ AT REST IT IS FINISHED. The server sends the whole graph for ?m=growth —
   measured, 180 lines and 195 circles — and round eight's mount effect deleted
   it. The replay is now an ACT, not an arrival: the map lands complete, the
   control reads "Replay", and t only moves when a person moves it. */
React.useEffect(() => { setT(1); setPlaying(false); }, [mode]);
```

and every node's `initial` carries its position, which fixes B6:

```tsx
initial={mounted && !reduced ? { x: n.x, y: n.y, opacity: 0, scale: 0.4 } : false}
```

Then the replay earns its six seconds. Each edge whose `at` crosses the cut **in that frame** draws itself
end to end, deliverer → confirmer:

**MOTION SOURCE · `motion://docs/react/react-svg-animation`** — verbatim from the doc page:

```jsx
<motion.path
  d={d}
  initial={{ pathLength: 0 }}
  animate={{ pathLength: 1 }}
/>
```

```tsx
/* ⛔ BOUND, AND THE BOUND IS THE POINT. This is not "one animation per edge" —
   it is one per edge that CROSSES the cut in this frame, capped at 8
   concurrently, and nothing draws when the scrubber is dragged backwards.
   A six-second replay of 743 edges crosses ~2 per frame at 60 fps. */
const CONCURRENT_DRAWS = 8;
```

and the scrubber stops being a bare `<input type="range">` (`NetworkMap.tsx:281`) and carries the two
figures that make a replay mean something — **people** and **confirmed jobs** at the cut, both already
computable from `formationSeries` (`network.ts:287-293`), which today feeds one date on the page.
`motion://examples/react/number-radix-slider` — *"AnimateNumber and Radix Slider to animate numbers to label
a slider input"*, MotionScore A — is the exact shape; **its source is Motion+-gated and was not retrievable
here**, but `AnimateNumber` is already installed in this repo and already wrapped at
`src/components/draw.tsx:92`, so `SpringNum` is the local take.

### P8 · Contrast, inside this tab

- `Read their record` (`:343`): #fff on `--color-brand` is **3.31:1**. Use `--color-brand-deep` ink on the
  brand fill, or the reverse — a persimmon-ink pill on `rgba(255,255,255,.92)` measures over 7:1 and reads
  as the one act on the panel.
- every `--color-oink-3` label (`:296 :311 :322 :365 :276 :179`): **3.49–4.14:1**. On this tab they move to
  `--color-oink-2` (`#b9aecb`, 8.9:1 on `--color-brand-deep`). The shared token itself is queued below.
- the nine raw `borderRadius: 10` become `var(--r-xs)`, and the two buttons become `var(--r-pill)`.

### P9 · 390

- `.netmap { scroll-margin-top: calc(var(--topbar) + 12px) }` and the control row `position: sticky; top: 0`
  inside the dark panel, so the four modes survive the topbar.
- the mode row loses `.noscroll`'s silent clipping — four modes fit as a 2×2 grid at 390.
- the picture stops being a picture at 390. At 362 × 224 with 8 px targets it cannot be read or tapped.
  Below 900 px the same data renders as **the signature object below** — a stack of spans, one per
  relationship, each 44 px tall, each tappable, each carrying the name the dot could not.

### P10 · The page's own shape

- the map moves into the door (see **PROPOSED — shared**), so it is the first thing on screen rather than
  the second screen.
- **"What is stuck" (2,393 px, ventures) is cut and its one unique part — the unblock candidates — folds
  into "Projects held up" (942 px, blocks).** `network.ts:452` already argues this in writing. Nothing is
  removed: the candidate list, the refusal and the state marks all move across, and the replacement is
  smaller and answers the same question about the right object.
- `#rooms` moves onto the rooms panel (`page.tsx:377`); the introductions shelf gets `#pairs`.
- the twelve dead imports and `function Fig` (`page.tsx:406-413`) go.

---

## REFERENCES

**refero — styles**

| id | what it is | what it supplies here |
|---|---|---|
| `46156b44-5f16-42f5-8257-c921ba0385c5` | **Uniswap Cup** — *opened in full* | ⛔ **the §T reference: furthest from a dark radial starburst.** Two parties as blocks joined by an explicit connector; *"dense informational blocks positioned adjacent to connection lines"*; mono for every numeral at `-0.02em`; the accent reserved for the **decided** outcome only; 8 px element gap. Composition and rhythm only — its `#f2f2f2`/`#000`/`#f50db4` and its 0 px corners are rejected outright |
| `a0f473eb-0310-4df5-b5f6-5bc124ad5954` | **Operate** — *opened in full* | *"digital ledger, subtle grid"* — a ruled, faintly gridded ground carrying *"scattered outlined circles… a trail of light markers"*. The plot bed for the growth replay, and the inset-hairline-instead-of-shadow rule that agrees with SYSTEM-9 |
| `7a8c99db-5ce7-4fa4-b491-8f1fcac18991` | 19–86 | the ruled register: 1px rules, tabular alignment, full-width list rhythm. The fallback composition at 390, where no picture works |
| `2102d5ba-82fa-41c3-9100-48fe0e14f7e2` | Clay "Mesh" | **searched and rejected on §T grounds** — a contacts graph on a dark canvas with atmospheric bloom is the closest reference in the corpus to what this tab already is |
| `980966ef-e661-439d-8858-4cefe1e0451a` · `9a2c1737-…` | Mode · Equals | noted for the "one saturated block against a calm ground" rhythm; not taken this round |

**refero — screens (images opened are marked)**

| id | what it is | what it supplies |
|---|---|---|
| `b45d348e-68e6-4d55-951e-726be89edda5` | Memotron graph explorer, dark — **IMAGE OPENED (full)** | the reference round eight built from. Opening it is the finding: **7 nodes, every one labelled**, a depth dropdown whose options exist, and a metadata inspector that fills its column. It argues against the 60-anonymous-dot hairball built from it |
| `bc15ca45-76df-4b01-b383-18c10d2a0971` | Weights & Biases parallel coordinates — **IMAGE OPENED (full)** | a bounded way to draw many-to-many: named vertical axes, curved ribbons between them, a colour scale with a legend. The shape behind the "deliverer → confirmer" reading |
| `1f61c589-764c-43fd-a363-13eacac93467` · `733b81ed-…` · `985378ea-…` · `e652e15c-…` | Memotron variants, light and dark | depth control placement, the right-hand metadata sheet, and the Graph/Timeline pair — the pattern this tab's four modes should have been |
| `5a57d044-7309-4226-91ef-bec137e3ec15` | Pixso board | the minimap in the corner — how a canvas says "there is more of me than you can see" without a sentence |
| `d8cadfdd-25c0-40ed-b8ed-4a16e05fc386` | Peerlist people search | how a people result carries name, proof and one act in a row 44 px tall — the 390 fallback row |

**Motion+ / Motion — every URI, and whether it resolved**

| URI | resolved? | what it supplies |
|---|---|---|
| `motion://docs/react/react-use-transform` | ⚑ URI **not resolvable** (no resource tool); public page fetched | **P1.** One motion value, many derived subscribers, no React render. The fix for the 82.6 ms pointer frame |
| `motion://docs/react/react-svg-animation` | ⚑ same — public page fetched, snippet verbatim above | **P7.** `pathLength` 0 → 1. *"three special values: pathLength, pathSpacing, pathOffset… a 0-1 progress value where 1 is the total length of the line"* |
| `motion://docs/react/react-use-time` | ⚑ same — public page fetched, snippet verbatim | the clock already in use at `NetworkMap.tsx:381`. *"returns a motion value that updates once per frame"* — confirmed correct, and the idle measurement (16.5 ms at 6× throttle) proves it |
| `motion://docs/react/react-use-page-in-view` | named by the codex; page not fetched | *"pausing animations when the document isn't visible"* — the bound for the resting pulse (invention 1) |
| `motion://docs/react/react-use-motion-value-event` | named by the codex | firing on a motion value change without a render — the inspector's live read of `near` if it ever needs one |
| `motion://examples/react/number-radix-slider` | ⛔ **source NOT retrievable** (Motion+ gated; no resource tool) | MotionScore A. *"AnimateNumber and Radix Slider to animate numbers to label a slider input"* — exactly the growth scrubber. Nothing reconstructed from the description |
| `motion://examples/react/line-graph` | ⛔ **source NOT retrievable** | MotionScore B. `Cursor` + `AnimateNumber` annotating a data point. Already cited by `src/components/draw.tsx:48` |
| `motion://examples/react/number-counter` · `number-formatting` · `number-engagement-stats` · `number-trend` · `number-price-switcher` | ⛔ **source NOT retrievable** | MotionScore A/S. `AnimateNumber` formatting and trend. **`AnimateNumber` itself is installed** (`motion-plus` 2.12.0, `package.json`) and already wrapped locally at `src/components/draw.tsx:92`, so the local `SpringNum` is the take |

---

## SIGNATURE

# ⛔ **THE DOUBLE-TICK SPAN.**

**The tab's whole claim is one sentence — *a line exists only where both parties ticked.* Nothing on the
screen says it. A line on the map is a line: it cannot show two ticks, it cannot show what was done, and it
cannot show when.**

**One object, and it exists nowhere else in the product.** A horizontal span. Your mark is its left
end-cap, theirs is its right. Between the caps, one short vertical stroke per confirmed job, placed at its
real date along the span and carrying its field's `solid`. The span is **closed** — both caps solid — only
when both approvals are on the record; a one-sided relationship draws an **open** cap and is greyed, which
is the first time `Edge.render` (`network.ts:62`) has ever been rendered. Volume is the span's weight,
recency is where the last stroke sits, a dispute is the one stroke drawn in `--color-disputed`.

Read left to right it is a relationship's whole history in 44 px of height. Stack thirty-six of them and you
have the network as a **register** — Uniswap Cup's match-up and 19–86's ruled list, in Pantara's ink. It is
the thing that works at 390 where no picture can, it is the thing the inspector shows for a selected node,
and it is the thing that finally puts the sentence in the Doorway onto the screen instead of under it.

⛔ **Bound: one span per relationship — 36 today — each holding at most its own job count. Nothing on it
animates except the stroke that arrives when the replay's cut passes its date.**

---

## TWO INVENTIONS

### ① VISUAL / MOTION — **the last close**

*He called the map still, and round eight's answer was fourteen pulses. Measured, that is not enough and it
is also the wrong shape: fourteen dots, 3 px each, all leaving the same centre on radial spokes, reading as
one repeating starburst effect rather than as fourteen separate pieces of work. At 390 they are under 1.5 px.*

**So: at rest the map carries exactly ONE pulse, and it is the most recently confirmed line in your record.**
It travels deliverer → confirmer, once every 2.6 s, and the inspector names it in one line — *"last closed ·
BR-4411 · Meera → you · 4 days ago"*. One moving thing on a still map is an event. Fourteen is a screensaver.
Reach for a node and its own edges take up to six, because then you are asking.

**Bound to:** `RESTING_PULSES = 1` · `TOUCHED_PULSES = 6` · `0` under `useReducedMotion` · `0` when
`usePageInView` reports the document hidden (`motion://docs/react/react-use-page-in-view`). None of these
counts reads the record's size. **Reversed by:** `RESTING_PULSES = 0` — the map is then exactly as still as
it was, and nothing else changes.

### ② FUNCTIONAL — **the consent lens: see the map as everybody else sees it**

*`Edge.render` is computed at `src/lib/network.ts:62` and read in zero places. The product decides, for
every single edge, whether it may carry a name — and then throws the decision away. Meanwhile the one thing
a member cannot find out anywhere in this product is what their own network looks like to somebody who is
not them.*

**A fifth mode, `As others see it`.** It redraws the same graph under the viewer's consent rules rather than
yours: edges where either party has not opted in lose their names and their field colour, people whose
`mayIntroduce` is `nobody` lose their route, and the panel states the count in the product's own grammar —
*"11 of your 36 lines are drawn without your name, because the other party has not opted in. 4 people
cannot be introduced to you at all."* Each one links to the exact consent switch that changes it.

That is the chain finished rather than started: the consent data is already collected, already enforced in
two places, and has never once been shown to the person it is about. It also makes the tab's own headline
claim — *consent-bound rendering* — true for the first time.

**Bound to:** one boolean read of `Edge.render` and `consent.mayIntroduce`; **no new animation, no new
element class, no new count that scales with anything.** **Reversed by:** dropping the fifth mode from
`MODES` (`NetworkMap.tsx:33`) — `render` returns to being computed and ignored, exactly as today.

---

## PROPOSED — shared

**Named here, changed by nobody but the co-ordinating pass.**

1. ⛔ **`--color-oink-3` (`#7d7095`) fails on `--color-brand-deep` at 3.49:1** — `globals.css:31`. It is the
   secondary ink of every dark room in the product. Measured on this tab in six places. Proposal: lift to
   ≈`#8f84a8` (≥4.5:1 on `#160c27`) — a change of one token, not of any surface.
2. ⛔ **White on `--color-brand` is 3.31:1** and it is the product's primary action everywhere.
   `NetworkMap.tsx:343` is one of many. Proposal: a `--color-brand-ink` token decided once, or a rule that a
   brand-filled control carries `--color-brand-deep` ink.
3. **`Doorway`'s `ask` archetype hard-codes a full-viewport door** — `minHeight: calc(100dvh -
   var(--topbar) - 120px)`, `Doorway.tsx:76`. On a tab whose entire subject is one object, that object is
   guaranteed to start below the fold; measured here at **y = 1,018**. Proposal: a `lead` slot, or a
   `shape="object"` archetype where the eyebrow, the job line and the fact sit **beside or above** the
   surface's own object inside the door, rather than in place of it. The Network, the Consensus, Money and
   Flows are all object-led and all have this.
4. **`Doorway.tsx:124` writes `borderRadius: 20` as a raw literal** where `var(--r-card)` is the token —
   the value is right, `walk` rule 16 passes it, and the grammar is stated in prose rather than in a token.
5. **`walk` rule 17 is scoped to `.rail, header`** (`scripts/walk.mjs:127`). The Network's inspector is a
   whole dark panel, 318 px wide, on the product's most-linked surface, failing at 3.31–4.14:1 and invisible
   to the gate. Proposal: widen rule 17 to any element sitting directly on `--color-brand-deep` — a bounded
   widening, not the 3,356-element one the comment rightly refuses.
6. **`network.ts:88-92` — `route()` rebuilds the full adjacency map on every call** and `page.tsx:59` calls
   it ~24 times per request. `lib/network.ts` is read by seven tabs. Proposal: memoise the adjacency map
   beside `EDGES` (`network.ts:30`), which already caches exactly this way.
7. **`network.ts:209` and `:472` hard-code the same refusal strings**, and this page prints *"No holder.
   Nobody has taken it."* nine times in one screen. Proposal: the refusal carries the brick's own figure —
   *"open 34 days · 0 of 3 designated holders answered"* — which is data the record already has.
8. **Motion UI section request:** none needed. `AnimateNumber`, `Ticker` and `ScrambleText` are already
   installed (`motion-plus` 2.12.0) and already wrapped in `draw.tsx`, `Tape.tsx`, `Ticker.tsx` and
   `Tiers.tsx`. **No `npx shadcn@latest add @motion/*` is requested by this tab.**
9. ⛔ **Tooling gap, for the co-ordinating pass rather than for a tab:** this session had **no MCP
   resource-reading tool**, so every `motion://` URI resolved to a name and a description only. Motion+
   example source — `line-graph`, `number-radix-slider`, `number-counter`, `number-formatting`,
   `number-engagement-stats` — was unobtainable, and `walk` rule 14 audits whether a source is *named*, not
   whether it was ever *read*. If the remaining twenty tab agents run without a resource tool, rounds three
   to five will name Motion+ sources nobody has opened.
