# make — round 3

**Tab:** The Workshop · `/make` · `/make?t=accept` · `/block/[id]`
**Ground:** `SURFACE_HUE.make` = Umber `#8a5a2b` / room `#f4e8dc` / deep `#4f3117` (`src/lib/palette.ts:73`)
**Existing locks:** `/make` from Zapier "Create a new action" (refero `37c85124-b9fa-4fc8-9e68-772f0e21ffcd`) · `/block/[id]`'s graph from Relume sitemap (`145ca264-cc15-4524-b4dd-654353986088`)

---

## ⛔ FIRST, THE FALSE PREMISE, REFUTED IN ONE LINE

**`notes/ROUND-3-AGENT.md` §① says round two's faults are fixed "every one of them, in the commits on `main`". For this tab they are not: the Workshop's round-two implementation never landed.**

Evidence, three ways:

| check | result |
|---|---|
| `ROUND-9.md:157` | `\| **The Workshop** `make` \| \| \| \| \|` — **the round-2 cell is empty.** Every tab with a ✅ has one |
| `git log --oneline -- src/components/MakeDesk.tsx src/lib/making.ts src/components/Accept.tsx src/app/make/page.tsx` | no `Round 2 · The Workshop` commit exists. `making.ts` is untouched since `597d22e`, the original build. The only later touches are three product-wide sweeps (`d1d656b` radius, `f615bdd` ink ramp, `c655888` rule 17, `3d8f85c` solid/deep) |
| driving the running build | **B1, B2, B3, B4, B5, B6, B7, B8, B9, B10, B12, B13 all reproduce today.** Only B11 is fixed, by the product-wide chip sweep |

So this note does not "re-file closed faults". It re-files **open** ones with sharper numbers, and adds six that round two did not find. Round two's own note stands as the research; what is missing is the implementation. **The single most valuable thing the co-ordinating pass can do for this tab is run round two's `notes/round-2/make.md` before anything below it.**

⚑ **SOURCE REACHABILITY (stated before anything else).** `ReadMcpResourceTool` is **not available in this session** — `ToolSearch "select:ReadMcpResourceTool"` and a keyword search both returned nothing that reads `motion://` URIs. `mcp__motion-plus__search-motion-source` returns *resource_links*, not inline source, so I could not read one line of Motion+ example code. Every `motion://` URI below is named **exactly** as the tool returned it, with the one-line contract the tool returned, for the co-ordinating pass to resolve. I have not paraphrased source I could not read. Refero was fully reachable; three screen images were opened at full size.

⚑ **MEASUREMENT ISOLATION.** The shared Playwright MCP browser is being driven by the other twenty-one agents concurrently — my first `browser_navigate('/make')` evaluated against `/societies`, because another agent moved the page between my navigate and my evaluate. **Every number below comes from my own `chromium.launch()` out of `node_modules/playwright`, in a private context.** Any tab agent quoting numbers from the shared MCP browser this round should re-check them.

---

## MEASURED

Isolated Chromium, dev server `:3300`, 2026-09-17. All three routes **200**, **zero page errors, zero console errors or warnings** at both widths. Zero `box-shadow` on all three (SYSTEM-9 §② holds).

### The three routes

| | `/make` 1440 | `/make` 390 | `?t=accept` 1440 | `?t=accept` 390 | `/block/BL-0130` 1440 | 390 |
|---|---|---|---|---|---|---|
| document height | **2,940** | **5,754** | 1,679 | 3,506 | 2,694 | 4,197 |
| horizontal overflow | 0 | 0 | 0 | 0 | 0 | 0 |
| `<button>` in `<main>` | 14 | 14 | 30 | 30 | **0** | **0** |
| `<a>` in `<main>` | 6 | 6 | 8 | 8 | 28 | 28 |
| `input[type=range]` | 7 | 7 | 3 | 3 | 0 | 0 |
| `<select>` | 9 | 9 | 0 | 0 | 0 | 0 |
| targets **under 24px** | **11** | **9** | 0 | 0 | 2 | 2 |

### `/make` — section order by y (1440)

`h1 "Make the work"` 52px @ y=170 → prompt field → three cut cards @ y≈605 → `h2 "A block of 9, run wide"` 26px @ y=875 → two callouts → the jobs table → tiles → Post → `h2 "Blocks you are running"` @ y=2674.

**The first 900px — one whole viewport — contains no work.** Band, prompt, three cards. The jobs begin at y≈1,050.

### `/make` — the jobs table

- **row heights** 1440: `[88, 109×7, 88]`, 940px total.
  ⚑ **Round two said "~74px rows, the table alone is ~2,880px, half the page." The 2,880 was `main`'s own height, not the table's — that number was a measurement artefact.** At 1440 the table is 940px of a 2,940px page (32%).
  At **390** it is real: `[208, 321, 321, 341, 321, 321, 341, 321, 234]` = **2,729px of a 5,694px main — 48%**, and round two's figure holds there.
- `.mk-head` at 390: `display: none` (`globals.css:684`). Row grid becomes `28px 322px`; cells 3–5 all land in column 2.
- **one row at 390, read in order:** `TK ⏎ TOKEN.MECH ⏎ median of 8 settled · TK-0927 · TK-0822 · TK-0500 ⏎ Take it out ⏎ £47.1k ⏎ nothing on signing ⏎ On signing ⏎ On delivery ⏎ On confirmation ⏎ On a schedule ⏎ the rest of it ⏎ #1`
  The dependency — the one fact the Workshop exists to preserve — is a bare **`#1`, 17px tall, unlabelled, last.**
- **`Take it out` ×9 at 56×17px** at both widths (`walk` rule 5 floor is 32). Tab order inside a row: `INPUT[text] 854×32` → **`BUTTON "Take it out" 56×17`** → `SELECT 150×32`. The destructive control is reached **second**, before the price and the timing.
- native `input[type=range]` at 390: **322×32px** for a 0–0.6 range in 0.05 steps — 13 stops across 322px, no tick marks, no value on the thumb.
- **radii census, `/make`:** `10px ×21` · `2px ×20` · `9999px ×15` · `20px ×7` · `14px ×3` · `1.5px ×2` · `40px ×1`.
  Four non-tokens (`2px`, `1.5px`) sit on marks under 24px so `walk` rule 16 does not catch them. Reported per SYSTEM-9 §②.
  ⚑ **And one that is not a size problem but a grammar problem:** the `Build this` / `Building this` call to action inside each cut card is `--r-xs` **10px**. SYSTEM-9's grammar says 10px means *control surface — an input, a tile, a small well*, and `9999px` means *you can act on this*. This is the card's primary act.
- `CutGlyph` (`MakeDesk.tsx:276`): flex row **355×34px** containing bars of **13×6px**. "One brick" is one 13px dash.

### `/make?t=accept`

| | 1440 | 390 |
|---|---|---|
| `.mk-split` columns | **731.9px / 542.1px** | `362px` (one column) |
| left column (the form) | **1,469px** tall | 2,007px, renders **first** |
| right panel ("Designated to you") | **767px** tall, `position: static` | 1,235px, starts at **y=2,190** |
| **dead right column** | **702px — 43% of the 1,619px main has an empty right half** | n/a |

- **clause chips across the 6 designated rows: 24 total** — `the field` ×6, `the size` ×6, `paid in something you take` ×6, `nothing in the way` ×5, `pays up front` ×1. **17 of 24 are the same three strings on every row.** They discriminate nothing and the panel's own subtitle promises "highest number of clauses met first".
- seeded fields ON: `Security · Token · Legal · Design · Commercial` (5 of 12).

### `/block/BL-0130`

- band, rendered and screenshotted: **Ready now 0** *(nothing free to start)* · Waiting 4 · In hand 1 · Closed 3 *(of 8)* · Worth **£892,920** *(nothing up front)*.
- **`.dep-scroll`: `scrollWidth 1364`.** Client width **1,252 at 1440** (112px hidden, 8%) and **314 at 390 — 1,050px hidden, 77%**. `maskImage` is applied when `W > 900` (`block.tsx:312`), so the cut edge fades and reads as styling.
- **graph node opacity, measured at rest after 2.5s:** `GR-0108 Settled` **1.0** · `CP-0206 Settled` **1.0** · `IT-0157 Held` **1.0** · `LE-0234 Both ticked` **1.0** · `IN-0108 Returned` **0.78** · `PR-0178 Open` **0.78** · `FE-0206 Open` **0.78** · `RS-0171 Open` **0.78** (`block.tsx:328`). *Verified twice — it is a resting value, not an unfinished animation.*
- graph edges at rest: `stroke-dasharray 1 1`, `stroke-dashoffset 0`, `opacity 1`. **No element renders an animation start value.** Rule 1 holds on this page.
- the six steps, each with its copy and its bricks' actual states:

| step | copy it renders | its bricks |
|---|---|---|
| 1 | *"Nothing comes before these. **They can be taken today.**"* | 1 × **Settled** |
| 2 | *"Everything these waited on has closed. **They are open now.**"* | 1 × **Settled** |
| 3 | *"Everything these waited on has closed. **They are open now.**"* | **Held**, **Both ticked** |
| 4 | *"Waiting on something in step 3."* | Returned, Open |
| 5 | *"Waiting on something in step 4."* | Open |
| 6 | *"Waiting on something in step 5."* | Open |

### Contrast — computed from each element's own painted ground

Painted ground resolved by walking ancestors, compositing translucent fills, checking absolutely-positioned earlier siblings that overlap the sample point, and multiplying the inherited `opacity` chain. 134 / 132 / 164 text leaves swept per route.

| ratio | element | where |
|---|---|---|
| **1.99:1** | `"nothing on signing"` `#b8b1bd` on `#fbf9f7`, 11.5px | **×7, both widths.** `MakeDesk.tsx:383`, `--color-ink-4`. It is the **default** state of every priced row |
| **2.49:1** | `"Kept in this browser only…"` `#a49ea7` on `#fbf9f7`, 12.5px, **opacity 0.62** | `Accept.tsx:141` |
| **3.31:1** | `"Save what you accept"` `#ffffff` on `#ff4d2e`, 14px/600 | `prim.tsx` `Btn tone="brand"` — **shared, appears on every tab** |
| **3.45:1** | brick codes `IN-0108 · PR-0178 · FE-0206 · RS-0171`, 11px, **opacity 0.78** | inside the dimmed graph nodes |
| **3.36:1** | `"Returned"` 11px/600, opacity 0.78 | same |
| **4.14:1** | `Ready now · Waiting · In hand · Closed · Worth` `#7d7095` on `#160c27`, 11px/**700** | the block band's five labels. Not large text, so 4.5 is the bar |

**Everything else passes.** 7 fails of 134 on `/make`, 2 of 132 on accept, 11 of 164 on the block page.

### One thing I measured and will NOT file, because I checked it twice

`innerText` of each block-band figure returns `"1234567890123456789"`, and so does the no-JS server render. That looks like a figure showing its animation start value — **it is not.** The screenshot shows `0 · 4 · 1 · 3 · £892,920` painted correctly; the string is `AnimateNumber`'s digit reel, and only the current digit is opaque. Round three's brief warned that two of last round's worst findings were artefacts; this would have been a third. *(What IS real about it is B14 below, which is a different question.)*

---

## BROKEN

Numbered fresh. **B1–B13 are round two's, re-verified as still live** — I give only the new measurement and the line. **N1–N6 are new.**

### Still live from round two

**B1 · `MakeDesk.tsx:67-71` — the tab's primary button is a no-op.** Replace the objective with *"I want to build an onchain insurance pool for cargo losses in six weeks."*, press **Cut it into jobs**: nine rows byte-identical (`JSON.stringify(before) === JSON.stringify(after)` → **true**). Label flips to "Cut it again", band gains "Cut once." The handler rewrites only `rows.one`, and the default pick is `shapes[2]`.

**B2 · `making.ts:83-92` + `MakeDesk.tsx:78, 228, 237-243` — four statements in one viewport, three of which cannot all be true.** Click **One brick**:

| element | says |
|---|---|
| the cut card | **£309,000** |
| the tile | **Total £309,000 · 1 job** |
| the tile | **No price yet 1 · under three settlements** |
| the row | **No price** — *"2 settled, too thin to price"* |
| the callout | *"One row has no price… **the total above does not include it.**"* |
| **`Post the brick`** | **`disabled: false`, `cursor: pointer`, 48px** |

**N1 · `MakeDesk.tsx:145-174` — the three cut cards freeze while the draft moves under them.** Remove three rows from "run wide":

```
tiles   before → Total £281,000 · 9 jobs | Chain 4 | No price yet 2
tiles   after  → Total £181,100 · 6 jobs | Chain 4 | No price yet 1
cards   after  → "A block of 9, run wide · 9 · 9 weeks · 3 at once · £281,000 · Building this"
Post button    → "Post the block · 6 jobs"
```
`s.bricks.length`, `s.weeks`, `s.width` and `s.gbp` all come from the server `shapes` prop and are never re-derived from `rows`. **The selected card — the one whose ring says "Building this" — states four figures and three of them are wrong**, sitting 200px above a button that states the right one. `Chain 4` is the same fault (`MakeDesk.tsx:227` reads `shape.depth`, not the draft's).

**B3 · `make/page.tsx:53-56`, `MakeDesk.tsx:193` — "Running 2 of 1 blocks."** Rendered in the top chrome and repeated in the callout. `ME = "ines"`, tier `standard`, `BLOCK_LIMIT.standard = 1`, she owns two. `make/page.tsx:37` filters the `running` refusal out so this phrasing is the one that ships.

**B4 · `MakeDesk.tsx:194-195` — a promise with no control.** *"You can still post any of these jobs one at a time as solo bricks."* Measured: **0 controls** on the page match `/solo|one at a time|separately/`. `Post the block` is `disabled`, `cursor: not-allowed`.

**B5 · `make/page.tsx:39-41` + `Accept.tsx:32,61` — and it is worse than round two proved.** Round two showed the count not moving. Two decisive tests:

1. **Turn four of the five fields off** — including **Token**. Count stays **6**; the six designated rows are unchanged; **the top row is still `TK-0136`, a Token job.** The panel recommends work in a field the form directly above it says you refuse.
2. **Press the master `Off`.** The form line correctly flips to *"Nothing is being matched to you."* — and **six job rows still render below it**, under the heading *"Designated to you — What your declaration catches right now."*

Both `count` and `designated` are server props from `defaultAcceptance(ME)`, computed before any of the member's own declaration exists. And `writeAcceptance` dispatches `pantara:accept` (`accept.ts:66`) — **`grep -rn "pantara:accept" src/` returns exactly one line, the dispatch. Zero listeners in the entire tree.** SPEC §8 requires a live count. There is none.

**B6 · `block.tsx:266, 308-314` — 77% of the headline object is off-screen and the mask makes it look deliberate.** `NODE_W 184`, `COL_GAP 52`, six ranks → `W = 1364`. Scroller client width **314 at 390**. No count, no "drag →", no scrollbar.

**B7 · `block/[id]/page.tsx` (whole file) — a project page with no verb.** **0 `<button>` in `<main>`**, 28 links. The band says *"Ready now 0 · nothing free to start"* and there is no way to designate, message the holder, or open the room.

**B8 · `block/[id]/page.tsx:134, 150-154` — and the band contradicts it.** `free = rows.every(b => readiness(b).state !== "waiting")` is true when every row is **closed**. Measured above: **three of six steps invite you to take work, and not one of their bricks is takeable** — step 1 and 2 are Settled, step 3 is Held and Both-ticked. The band says **Ready now 0**. Two elements on one page, 400px apart, asserting opposite facts.

**B9 · `MakeDesk.tsx:366-369` — nine 56×17px destructive targets, second in the tab order, no undo.** Measured `undoControlExists: false`; nothing matches `/undo|put it back|add a job|restore/`. 9 rows → 8, irreversible.

**B10 · `globals.css:683-685` — 390 strips the labels off the only table in the tab.** See the row read-out above.

**B12 · `Accept.tsx:139-145` — secondary ink as a transparency.** `animate={{ opacity: saved ? 1 : 0.62 }}` on `--color-ink-3`. Measured **2.49:1**. SYSTEM-9 §②: *"Secondary ink is an OPAQUE blend… never a transparent copy."*

**B13 · tidies.** `make/page.tsx:3` imports `MemberName`, unused. `make/page.tsx:42` computes `myBlocks(ME)` and discards `mine.holding` — the blocks she works **inside** are never shown. `surfaces.ts:30` still files `make` under `job: "Find work"`. `progression.ts` still has no `make` row at all.

### New this round

**N2 · `MakeDesk.tsx:199-204` vs `:76` — a refusal that is rendered and never enforced, beside an enabled button.** Select **One brick**. Rendered together:

> **3 overdue.** You are overdue on work you hold. **A block commits several people at once; it cannot be opened on top of a backlog.** Deliver it, hand it back, or hand it on.

…and immediately below, **`Post the brick`, enabled**. Two separate faults in one place:
- the refusal's own reasoning is about **blocks**, and the selected cut is **one brick** — it is displayed on a cut it does not describe;
- `blocked = isBlock && allowance.atLimit` (`:76`) is the **only** thing that disables Post. The overdue rule gates nothing, ever. Close one block to clear the cap and Post goes live with the overdue refusal still on screen.

Standing rule 7: *a wall is a condition on the READ, not a caption over a read that already happened.* This is a caption over a **write**, which is worse. Either `makeBlockRefusals` results gate the act, or they are decoration and `walk` rule 13's spirit fails.

**N3 · `block.tsx:328` — the graph's visual weight is inverted.** Nodes whose state is `waiting` render at **opacity 0.78**; everything settled or held renders at **1.0**. So on BL-0130 the four jobs that are **finished** are drawn at full strength and the four that are **still to be done** are faded — and faded is what carries their brick codes to **3.45:1**. The one thing a reader of a project wants is what is left. Motion rule 2's principle applied to statics: *encoding that would read identically reversed is decoration; encoding that reads backwards is a lie.*

**N4 · `draw.tsx:88-96` — the block band's five headline figures have no accessible value.** Playwright's ARIA snapshot of the "Ready now" tile is, in full:

```
- text: Ready now nothing free to start
```

The number is absent. The tile's three children are `<span>Ready now</span>`, the `AnimateNumber` reel (**no `aria-label`, no `aria-hidden`, no `role`**), and `<span>nothing free to start</span>`. `data-figure={resting}` carries the true value for `walk`, and nothing carries it for a person. Sighted readers get `0 · 4 · 1 · 3 · £892,920`; everyone else gets label and caption with the figure missing. **`draw.tsx` is read by 18 tabs, so this is the same on every band in the product.** One attribute fixes it.

**N5 · `MakeDesk.tsx:383` — the lowest-contrast string in the tab is its default state.** `"nothing on signing"` is `--color-ink-4` at **1.99:1**, on **seven of nine rows on arrival**. It only leaves ink-4 when the member drags the slider. So the product's least readable text is what it shows before you touch anything — which is exactly what standing rule 1 protects.

**N6 · the two halves of the tab do not touch, and the function that would join them is called by another tab.** `accept.ts:129 draftAccepted()` — doc comment §AG2: *"The Analyst reads the declaration while it is still drafting, so a person **decomposing an objective** can see which parts of it they could take themselves."* Decomposing an objective happens here. `grep -rn "draftAccepted" src/` → **`analyst/page.tsx:56` and nothing else.** The Workshop, the surface the function was written for, never calls it.

---

## PROPOSED — what this tab should BECOME

> **The Workshop is the only place in the product where a thing that does not exist yet is priced by things that already did — and where you say what you will refuse. It currently presents both as forms.**

### The argument for going past the Zapier lock

Round two established that the lock is *under-taken*, not wrong: Zapier's `+ Add Input Field`, `Build all` and the per-row drag handle are all in the reference and none are in the build. That still holds. What round three adds is that **Zapier configures a thing, and the Workshop configures a sequence in time with money on it and two counterparties** — and the two references below have vocabulary Zapier has none of.

### P1 · `/make` — the total belongs beside the act, and every choice states its own cost

**From fal.ai** (`aca1fb0a-285c-4254-ba6e-7ad8b1c761fd`, image opened full): the top bar carries **`Est. $1.96`** directly beside **`Run`**.
**From TwelveLabs** (`85938cf9-2030-43e3-93e8-314a43541460`, image opened full): every input line carries its consequence *on the control* — `$0.033 / min*` **`$29.70`**, `1000` → `$0.001` beneath it — each section closes with its own subtotal in large type, and a **sticky summary panel** itemises every contributing line into one total above the CTA.

Measured gap: Pantara puts `Total £281,000` in a four-tile grid, then ~200px of callout, then `Post the block · 9 jobs`. **The figure and the act are never in the same glance**, and N1 shows they can disagree.

- an **action bar** carrying `Total · Up front · 2 with no price` immediately beside `Post`, all derived from `draft` so N1 cannot recur;
- each row's timing pills carry what that choice does to the total, on the pill;
- `The jobs` closes with its own subtotal before `What it comes to` begins, TwelveLabs' section rhythm.

⛔ Not taken: fal's indigo/purple, its dark chrome, its dotted canvas; TwelveLabs' greys, its black CTA, its centred marketing heading, its green footer. Ground stays umber, radii stay tokens, faces stay the three.

### P2 · `/make` — fix N1 and B2 with the same move: derive everything from the draft

```ts
// MakeDesk.tsx — today
const total = draft.reduce((t, r) => t + r.openingPrice, 0);   // :78
{ k: "Chain", v: String(shape.depth) }                          // :227
<span>{s.bricks.length}</span> … {s.weeks} weeks … {gbp(s.gbp)} // :156-164, from the PROP

// proposed — one live() per cut, cards and tiles read the same object
const live = (id: string) => {
  const rows = draftFor(id);
  const priceable = rows.filter((r) => !(r.gap || prices[r.typeCode]?.thin));
  return {
    n: rows.length,
    gbp: priceable.reduce((t, r) => t + r.openingPrice, 0),   // B2: a thin row is not in a total
    depth: depthOf(rows), width: widthOf(rows),               // already exported by making.ts
    weeks: Math.max(2, Math.round(depthOf(rows) * WEEK_PER_JOB)),
    thin: rows.length - priceable.length,
  };
};
```
`depthOf` and `widthOf` exist at `making.ts:46,61`; only `sum` needs the `priceable` filter. **And `making.ts:83-92` must stop inheriting `rows[0].typeCode` and then claiming a rounded price off it.** A one-brick cut that carries **no price** is a true and interesting fact about the market — *"no price: one person carrying all of it has settled under three times"* — not an error. Today it asserts both.

### P3 · `/make` — say what the cut could not do (B1)

Re-cutting with unrelated text must either re-decompose or refuse in SYSTEM-9 §⑤.4's form:

> *"The Analyst cut this from nine settled decompositions in Protocol Engineering. It holds none for cargo insurance, so the nine jobs below are the old cut."* → `Ask the Analyst for a new one · 3 credits`

The band already charges — *"Pantara Analyst · 3 credits a cut"* — and no metering row is written and `/analyst` is not linked from it. **Either meter it or stop charging in copy.**

### P4 · `/make?t=accept` — the count goes live, and the 702px of dead column becomes the summary

The fix for B5 is three lines, and everything else follows:

```tsx
// Accept.tsx — the `count` prop stays for the server render (correct at rest),
// and the client replaces it after mount, exactly as :44 already does for the form.
const [live, setLive] = React.useState<{ n: number; rows: Designation[] } | null>(null);
React.useEffect(() => { setLive({ n: designatedCount(a), rows: designatedFor(a, 8) }); }, [a]);
const n    = live ? live.n    : count;      // server figure until the client has one
const rows = live ? live.rows : seededRows;
```
`designatedCount` and `designatedFor` (`accept.ts:104,118`) are pure over `BRICKS` with no server dependency — they already run in the browser via `readAcceptance`. **And `make/page.tsx:118-137` must take its rows from the same source**, or the master-`Off` contradiction survives the fix.

Then the right column, built on TwelveLabs' cost summary: **one row per clause**, each saying what it lets in and what it refuses, totalling to the live figure —

```
YOUR DECLARATION                    catches    refuses
the field · 5 of 12                     34         88
the size · £2,500 – £186,000            21         13
paid in something you take              14          7
nothing in the way                       9          5
inside your window · 60 days             6          3
                                    ───────
                            catches      6 open jobs
```
…`position: sticky` so it stays beside the question the whole way down (⚑ check `walk` rule 1 — the sticky must not land inside an `overflow` ancestor). **At 390 it goes FIRST**, form under it: SYSTEM-9 §⑥, *every answer pays off before the next question*, and today the payoff is at y=2,190.

### P5 · `/make?t=accept` — the near-miss ledger (round two's invention, still unbuilt, now with its reference)

`clausesMet` (`accept.ts:75-102`) returns `null` on the first failure and throws the reason away. Return the failing clause and the surface gains its missing half — **and it is what turns the summary above from a report into a negotiation:**

> **Adversarial simulation, 10k runs · TK-0262 · £20.9k · 25 days**
> **Stopped by:** *pays on a schedule*, which you do not take.
> `Take this timing too →` *(+3 jobs · £61k)*

Each control relaxes exactly one clause and the live count moves as it does. Tightening shows the inverse **before** it is saved: *"turning Protocol off loses 4 of your 9, including £52.3k that matched on every other clause"*, by name, with an undo.

### P6 · `/make` — the escape route the tab promises (B4), and landing somewhere (flow 4555)

Beside the disabled `Post the block`: **`Post 7 of them as solo bricks`** — the rows that are priced and not waiting — with its consequence stated: *"Posted separately they lose their order. Nobody reading them will know #4 waits on #1."* That is Zapier's `Build all` slot.

And the chain must **end somewhere**: refero flow **4555** (The Leap, 12 steps) ends at *"Products listing — final"* with the thing **Live in the list**; flow **12697** (Understory, 42 steps) ends on the published object itself. Pantara's `setPosted(true)` swaps the button for a green pill and `Blocks you are running` below it **does not gain a card**. Posting should land on `/block/<new>` or add the card — the object the Workshop exists to produce, finally shown existing.

### P7 · `/block/[id]` — give it verbs, make the graph fit, make the copy true

1. **B7.** Acts in the band: **`Take one of the N ready`** · **`Designate the ready ones to me`** (reads the acceptance declaration — the two halves of the tab touching) · **`Open the room`**. On BL-0130, where `ready = 0`, the band must say *what would make one ready*, not nothing.
2. **B6.** Responsive `NODE_W`/`COL_GAP` plus a fit-to-width toggle, and **state the shape**: *"6 ranks · 8 jobs · drag →"*. A masked edge is not an affordance. *(shared — `block.tsx`, 4 tabs.)*
3. **B8 + N3.** Four step states, not two: *"Nothing comes before these"* / *"Open now — N can be taken today"* / **"Finished. 1 of 1 closed."** / *"Waiting on step n."* And **invert the opacity**: open work at 1.0, closed work dimmed. The reader wants what is left.
4. **"Your part in it"**, when you hold none, is a 300px empty box beside a full panel. Replace with **"Who is holding it"** — eight holders, their standing, how many are strangers to you. `lib/network.ts` and `lib/standing.ts` hold all of it and nothing on the page shows it.

### P8 · the progression answer, restated because nothing has acted on it

`/make` is in **no** stage of `progression.ts`. Round one flagged it; round two proposed stage `02 · CHECKED` with a new `capped?: { at: Tier; what: string }` field on the place shape, because *reachability* and *capacity* are two different facts and the file has one field for both. **I agree and add the evidence this round produced:** B3 renders *"Running 2 of 1 blocks"* and N2 shows the cap is the only thing in the tab that actually gates anything. A `capped` field would let the place say *"you can be here; posting a block is one at a time until Operator"* where the member meets the limit, instead of a disabled 48px button and a sentence that contradicts arithmetic.

---

## REFERENCES

**Refero — searched and opened this pass**

| id | what it is | supplied | rejected |
|---|---|---|---|
| `aca1fb0a-285c-4254-ba6e-7ad8b1c761fd` | **fal.ai workflow editor, image opened full** | The furthest thing from this product in the library — Pantara has no canvas anywhere. **`Est. $1.96` sitting directly beside `Run` in the chrome** (→ P1's action bar) · each step as a full **configuration card on the canvas** rather than a table row (→ the answer to 321px mobile rows and stripped column labels: a card needs no column header) · left-to-right coloured edges carrying which output feeds which input | its indigo and purple, its dark chrome, its dotted canvas, its `React Flow` zoom furniture |
| `85938cf9-2030-43e3-93e8-314a43541460` | **TwelveLabs pricing calculator, image opened full** | **Every input carries its consequence on the control** (`$0.033 / min*` **`$29.70`**) · **each stacked section closes with its own subtotal in large type** · a **sticky right summary itemising every contributing line into one total** above the CTA · the summary on its own ground. This is exactly P4's clause summary and P1's section rhythm | its greys, its black CTA, its centred marketing heading, its pale-green footer, its 2-column-form-on-white |
| `37c85124-b9fa-4fc8-9e68-772f0e21ffcd` | Zapier "Create a new action" — **the existing lock** | Unchanged and still **under-taken**: `+ Add Input Field`, `Build all`, the per-row drag handle are all in the reference and none are in the build | — |
| `145ca264-cc15-4524-b4dd-654353986088` | Relume sitemap — **the existing lock** for `DepGraph` | ranked columns, orthogonal elbows. P7.2 changes only its *sizing*, not its geometry | — |
| flow **4555** (The Leap, 12 steps) · flow **12697** (Understory, 42 steps) | publish journeys | Both **end on the published object** — "Live in the Products list", "Published Experience Details". Pantara's post ends on a pill and adds no card (P6) | — |

⚑ **One search returned nothing usable and I am saying so rather than filling the gap.** `refero_search_screens "limit order ticket with order book depth ladder"` and `"audience targeting builder with live estimated reach meter"` (both `platform: "web"`) returned order-history pages and Resend contact tables. Refero's coverage does not appear to hold a trading terminal or an ads-manager reach estimator, which were the two patterns I wanted for the declaration's live consequence. **TwelveLabs' cost summary is what I used instead, and it is a real reference I opened — not a substitute I invented.**

**Motion+ — URIs exactly as the tools returned them. ⛔ I could not read one line of source (no `ReadMcpResourceTool`). The co-ordinating pass must resolve these.**

| URI | the contract the tool returned | what it is for here |
|---|---|---|
| `motion://docs/react/react-reorder` | *"Create drag-to-reorder lists and grids… `Reorder.Group` automatically detects the drag axis and manages each `Reorder.Item`."* | dragging a job rewrites `dependsOn` for the sequence cut |
| `motion://examples/react/reorder-grid` | *"multidimensional drag-to-reorder grid"* — MotionScore **B** | dragging a job between lanes in the parallel cut |
| `motion://docs/react/react-animate-number` | *"2.5kb component: counters, countdowns, live pricing and stats, with locale-aware formatting"* | the action bar's total, and P4's live count |
| `motion://examples/react/number-radix-slider` | *"AnimateNumber and Radix Slider to animate numbers to label a slider input"* — MotionScore **A**. Demo: `https://examples.motion.dev/react/number-radix-slider` | the up-front share and the price pin |
| `motion://examples/react/number-trend` | *"AnimateNumber's `trend` prop to control spin direction"* — **A** | a total that **falls** when a row leaves must spin the other way from one that rises. Direction carries information (motion rule 2) |
| `motion://examples/react/shared-layout-animation` | *"two elements are animated from one to the other, using the `layoutId` prop"* — **B** | the re-cut: one segment keyed on `r.seq` across three arrangements |
| `motion://docs/react/react-svg-animation` | `pathLength` | the dependency elbows — **already implemented** in `blockdraw.tsx`; P1 reuses `TieDraw` rather than writing a second |
| `motion://docs/react/react-animate-presence` | exit animations | already in use at `MakeDesk.tsx:180` |
| **`motion://ui/react/pricing-usage-slider`** | *"a usage-based pricing calculator with a draggable events slider, live animated prices and tier breakpoints."* deps `motion, @base-ui/react, motion-plus`, **3 files**. Demo: `https://motion.dev/ui/sections/react-pricing-usage-slider` | **precisely P4's live clause summary and P1's action bar.** Round two requested its install; `src/components/motion-ui/` still holds only `stagger-reveal` and `ui-theme`. A tab agent may not run `npx shadcn add` |

**Locally verified rather than remembered** (so nothing above rests on my memory of an API): `motion-plus` in this tree is `@motionplus/core@2.12.0`; `AnimateNumber` at `node_modules/motion-plus/dist/react-entry.d.ts:108`, already imported at `src/components/draw.tsx:5,92`; `Reorder` → `{ Group, Item }` at runtime from `motion/react`; `layoutId` already used in this product at `Nav.tsx:98` (`layoutId="rail-lit"`).

⚑ **Disclosure required by the Motion tool:** several matching examples are Motion+ content whose source was not returned to me — *Radix: Slider with AnimateNumber*, *Number counter*, *Number formatting*, *Number trend*, *Line graph*, *Modal: Shared layout*, *Create Button*, *Family-style dialog*, *Accordion*, *Usage pricing calculator*, *CTA: Signup with celebration*, *Mask wipe*, *Navigation: Command palette*. Their demo pages are public and linked above. Full source is a Motion+ benefit (`https://motion.dev/plus`, one-time payment) delivered through the Motion+ MCP server — **which this repo is signed in to**; the missing piece is this session's lack of a resource-reading tool, not the membership.

---

## SIGNATURE

> # **THE CUT.**
> **One objective drawn as one bar, and the three cards are three ways of cutting the same bar — drawn from the live draft, so it cannot go stale.**

Round two named the cut bar. **Round three's measurement is the argument for it**, because N1 proves the current design cannot be patched into truth: the three cards state **twelve numbers** (9/20wk/1/£281k, 1/2wk/1/£309k, 9/9wk/3/£281k) and **nine of them are server props that the table below silently contradicts the moment anybody edits anything.** The answer is not to re-derive twelve numbers. It is to draw **one object from which all of them are read**.

**Four facts, one shape, no stale figure possible:**

| the drawing | the fact |
|---|---|
| **length** | how long it takes. "In order" is visibly **twice** the length of "run wide" because 20 weeks is twice 9 |
| **lanes** | how many people must be free at once. One brick and in-order are one lane; run-wide is three |
| **segment width** | that job's own weeks |
| **segment height** | that job's price — so the bar's **area is the total**, and a thin row is drawn as an outline with no fill, which is what *"no price"* looks like rather than what it reads like |
| **segment hue** | the twelve `DOMAIN_HUE[d].solid` — so the bar also says **which fields this objective spends itself on**, the product's one piece of information-bearing colour, used for the thing it is for |

The ruler above it is `--color-line`, the lane ground `--color-sunk`, segments `--r-xs`, the whole band `--r-room`. Composition from Wrike's ruler-above-lanes and fal's left-to-right chain; **no reference decides a colour.**

**Nothing else in the product can have it.** The Market has no time axis. My Work has no alternatives to compare. `/block/[id]` has the graph but not the *choice* — it shows the cut you already made. The Race has a ladder but no money on it. The Workshop is the only surface where one thing is shown three ways and you pick.

**And the tab has no signature object today**, which by SYSTEM-9 §③.4 means it has not finished a round: `CutGlyph` is 13×6px bars in a 355×34px strip, and `DepGraph` belongs to `block.tsx`, shared with three other tabs.

⚑ **Why `/make?t=accept` does not get its own.** The clause summary (P4) is strong enough to be a signature and the tab may only have one. It is the *same object read backwards*: the cut says what an objective costs to have made; the summary says what a declaration costs to hold. If the co-ordinating pass prefers the summary, take it and leave the cut as a straight fix of N1 — but **do not ship both as signatures**, or the tab has two faces and neither is recognisable.

---

## TWO INVENTIONS

### ① VISUAL / MOTION — **the row that leaves, and the ghost rail that is the undo**

**What.** Pressing `Take it out` does not delete a row. The segment **lifts out of the bar**, the bar closes the gap on `layout`, the total counts **down by that segment's own amount**, and the segment parks in a **ghost rail** under the lane for as long as the draft is open. Clicking it puts it back where it was, with its dependencies restored.

**The problem it solves, measured.** Nine 56×17px destructive controls, reached **second** in every row's tab order, with `undoControlExists: false` and 9→8 irreversible (B9). The ghost rail is the undo, it is the missing `+ Add a job` slot (Zapier's `+ Add Input Field`, fal's ghost node), and it is the only place in the tab where you can see what you decided **not** to build.

**Bound to** `dropRow` (`MakeDesk.tsx:83-87`) and nothing else. It fires once per removal. Count is the draft length, capped by a block's size — never data volume (motion rule 3).

**At rest** the bar is complete at its true length and the ghost rail is **empty and labelled** (`Nothing taken out`). No element renders a start value (motion rule 1).

**Reversed** it is a row **arriving** — which is the add act, the genuine inverse. Played backwards it asserts the opposite true fact, so direction carries information (motion rule 2). `AnimateNumber`'s `trend` prop (`motion://examples/react/number-trend`) makes the total spin **down** on removal and **up** on restore, so even the digits carry the direction.

**Reduced motion** (`motion.theme.ts` is `reducedMotion: "calm"`): the segment cross-fades to the rail and the total sets; both states stay true.

**How to reverse it:** delete the ghost rail and `dropRow` is the current one-way filter again. Bound to nothing else.

### ② FUNCTIONAL — **the other side of the desk: which of these could you take yourself?**

**What.** Every drafted row says whether **you** could take it, and the ones you could, you can keep. At the foot of the table:

> **Three of these nine fall inside what you accept** — *TOKEN.MECH · SEC.FUZZ · FE.APP.SURFACE, £132.7k.*
> `Keep these three and post six →` · `Change what you accept →`

**Why it belongs here and nowhere else.** `accept.ts:129 draftAccepted()` exists, its doc comment says it is for *"a person decomposing an objective"*, and **the Workshop never calls it** (N6) — `/analyst` does. The two halves of this tab are a chip apart and have never touched. This is the join, it needs no new logic, and it produces a genuinely new object: **a block where you hold some of the bricks yourself** — which is what actually happens when somebody builds something, and which the product has no way to express today.

**Bound to** the live declaration (`readAcceptance`), so it only appears once P4 makes that real — and it gives P4 a second reason to exist. One control per direction: keep, or go and change the declaration.

**Reversed:** it also states the refusal. *"Six of these nine are outside what you accept — five on the field, one on the size."* A member who never issues work still learns what their own declaration looks like from the other side, which is the honest reading of SPEC §7's *"every clause is a refusal as much as a preference."*

**How to reverse it:** remove the footer block. `draftAccepted` stays where it is and `/analyst` is unaffected.

---

## PROPOSED — shared

Queued for the co-ordinating pass. **No file below was touched.**

| # | file | change | why it cannot be a tab edit |
|---|---|---|---|
| **S0** | — | ⛔ **Run `notes/round-2/make.md` first.** Round two's implementation never landed and twelve of its thirteen faults are live. Everything in this note assumes it | ordering, not a file |
| S1 | `src/components/draw.tsx:88-96` | **`SpringNum`: the figure has no accessible value (N4).** ARIA snapshot of the block band's tile is `text: Ready now nothing free to start` — the number is absent. Add `role="img" aria-label={resting}` to the wrapper, or `aria-hidden` on the reel plus a visually-hidden true value | read by **18 tabs** — every band in the product |
| S2 | `src/components/block.tsx:328` | **`DepGraph`: invert the opacity (N3).** `waiting → 0.78` dims the four jobs still to be done and leaves the four finished ones at 1.0, and drops their brick codes to **3.45:1** | read by 4 tabs |
| S3 | `src/components/block.tsx:266, 308-314` | **`DepGraph`: responsive `NODE_W`/`COL_GAP`, a fit toggle, and a stated shape.** **1,050px of 1,364 hidden at 390 — 77% (B6)**, behind a mask that reads as styling | read by 4 tabs |
| S4 | `src/components/block.tsx:157` | `PayTiming`: `on-schedule` in `--color-ink-4`. On BL-0130 that grey carries the largest share of £892,920, in the colour that means *over / nothing* | read by 4 tabs |
| S5 | `src/components/prim.tsx` `Btn tone="brand"` | **`#ffffff` on `#ff4d2e` = 3.31:1** at 14px/600. This is the tab's primary save. It will be on every tab that uses a brand button | read by 21 tabs |
| S6 | `src/components/prim.tsx` `Btn` | accept `pressed?: boolean` → `aria-pressed`. The On/Off pair (`Accept.tsx:57-58`) and the three cut cards are toggles a screen reader cannot read as toggles | read by 21 tabs |
| S7 | `src/lib/accept.ts:66` | `pantara:accept` is dispatched and has **zero listeners in the whole tree**. Either wire `/analyst:56-57` and `/record/[handle]:148` to the saved declaration, or delete the event | read by 3 tabs |
| S8 | `src/lib/progression.ts` | add `{ slug: "make", note: "say what reaches you, and cut an objective into jobs" }` at stage `checked`, plus `capped?: { at: Tier; what: string }` on the place shape (P8) | owned by Premium; `BRIEF-9.md` §Lens 6 reserves it |
| S9 | `src/lib/surfaces.ts:30` | `make`'s `job` is `"Find work"`. Finding work is the Market's job; this is where work is **made** | the index reads it |
| S10 | **install** `motion://ui/react/pricing-usage-slider` | 3 files, deps `motion, @base-ui/react, motion-plus`. P1's action bar and P4's live summary. Requested in round two, still not installed — `motion-ui/` holds `stagger-reveal` and `ui-theme` only | `npx shadcn add` writes a shared path |
| S11 | `src/app/globals.css` | if the co-ordinating pass judges the ruler/lane primitives reusable, they belong here — `/work` and `/money` both render time and neither draws it | inherited by every tab |
| S12 | note for the sweep | radii on this tab that are not one of the five tokens: `2px` ×20, `1.5px` ×2 (`/make`); `2px` ×25, `1.5px` ×6, `3px` ×4 (`/block`). All on marks under 24px, so `walk` rule 16 does not catch them. **Separately and not a size question:** the cut card's `Build this` CTA is `--r-xs` 10px where SYSTEM-9's grammar says 10px means *control surface*, not *you can act on this* | reported per SYSTEM-9 §② |
| S13 | note for every tab agent | **The shared Playwright MCP browser is not safe this round** — twenty-two agents drive one page and my first navigate/evaluate pair straddled another agent's navigation. `node_modules/playwright` + `chromium.launch()` gives a private context and costs nothing | process |
