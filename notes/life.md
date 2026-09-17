# life — round 3

**Tab:** Pantara Life · slug `life` · routes `/life`, `/life/[handle]`
**Read at 1440×900 and 390×844 against the dev server on 3300, 2026-09-17.** Every number below came
off the rendered page or the served bytes. Nothing is read out of the source and reported as a fact
about the screen.

⛔ **HOW THE MEASUREMENTS WERE TAKEN, BECAUSE IT MATTERS THIS ROUND.** The shared Playwright MCP browser
was being driven by other tab agents mid-session — my first `evaluate` on `/life/finn` returned
`/analyst` because another agent navigated the tab under me. **Every number below was therefore taken in
an isolated Chromium launched from this repo's own `node_modules/playwright`**, one fresh context per
width, scripts in the scratchpad. If another tab's round-three notes contain a figure that looks like it
came from the wrong route, that is why.

⛔ **ONE SOURCE IS STILL UNREACHABLE AND I AM SAYING SO RATHER THAN FILLING THE GAP.** There is no
`ReadMcpResourceTool` in this agent's toolset (`ToolSearch "select:ReadMcpResourceTool"` → no match;
`ToolSearch "read resource uri mcp resource fetch"` → WebFetch/firecrawl/originkit, no resource reader).
`mcp__motion-plus__search-motion-source` **works and returns the URIs**, but the URIs cannot be
dereferenced here. `WebFetch https://motion.dev/ui/sections/react-testimonials-stack` returns a
client-rendered shell — it confirmed the install command and the component names (`CardStack`,
`CarouselControls`) and no source. **So every `motion://` URI below is named exactly, and every API I
describe is verified against the real declarations installed in this repo**
(`node_modules/motion-plus/dist/react-entry.d.ts`, `.../animate-view.d.ts`), which I read. I have not
reconstructed a single line of example source from its description.

---

## ⛔ FIRST: THE STATE OF ROUND TWO ON THIS TAB, MEASURED

The round-three brief says round two's faults are all fixed. **On this tab, one of fourteen is**, and
the commit that closed it did not close it. This is a fresh measurement, not a re-filing.

| round-2 fault | commit | state today, measured |
|---|---|---|
| **B2** per-field visibility decorative | `f4244d2` | **partly closed → see L1 and L2.** The value is out of the visible `<span>` and still in the served bytes, and a second component 215px away prints it in full |
| B1 preview chips are a trapdoor | — | ⛔ **open.** `page.tsx:146,154` unchanged; clicking "A co-founder" on `/life?preview=1` lands on the gate, 42 buttons → 2 |
| B3 four dead consent switches | — | ⛔ **open.** Probed `/life/ines`: 4 rows, `hasButton:false`, `role:null`, `cursor:auto` |
| B4 consent read off the wrong party | — | ⛔ **open.** `life.ts:138-140` unchanged |
| B5 the ask chain stops at a label | — | ⛔ **open.** Click → body text −18 chars, `[role=dialog]` 0, no price, no introducer, no Inbox row |
| B6 three identical IT bricks on every member | — | ⛔ **open.** `/life/finn`, `/life/meera`, `/life/ines`, `/life/tarek` all render `IT-0108 IT-0115 IT-0122` |
| B7 "Your two cards" on a stranger's page | — | ⛔ **open.** `h2[0]` on `/life/finn` is `"Your two cards"` |
| B8 the hero is a colour the product does not own | — | ⛔ **open**, and round two mis-measured it — see the correction below |
| B9 domain hues spent on intents | — | ⛔ **open.** `life.ts:36-45` unchanged |
| B12 the gate is six links to one URL | — | ⛔ **open.** 9 anchors in `main`, 6 of them `/premium` |
| B13 the digit reel in SSR | — | ⛔ **open.** 39 nodes at 34px on both member pages |
| B10 mutual mark 2.22:1 | `3d8f85c` | ✅ **closed.** `LifeMatches.tsx:98-101` now `DS.room`/`DS.deep`; "BOTH WAYS" measures clean |
| `--color-ink-3` 3.68:1 ×97 · `--color-ink-4` 2.09:1 ×47 | `f615bdd` | ✅ **closed product-wide.** `--color-ink-3` is `#6f6676` (5.5:1) and `--color-ink-4` is marked `NEVER TEXT` in `globals.css:33-34`. This alone removed 144 failing instances from this tab |
| **S1** add `--color-d-*-deep` CSS vars | — | ⛔ **not done**, and it is still blocking. `getComputedStyle(document.documentElement).getPropertyValue('--color-d-ds-deep')` → **empty**. `palette.ts:17` has `DS.deep: "#a3522b"` in the object and there is no CSS variable for it, so the five surviving contrast failures still cannot be fixed with a token swap |
| **S5** define `--color-life-room` | — | ⛔ **not done.** The variable computes to empty; the hardcoded `#f6efe6` fallback still wins |

### ⛔ AND TWO CORRECTIONS TO ROUND TWO'S OWN NUMBERS

1. **Round two: "the hero eats the viewport on mobile — at 390 the hero band is ~800px tall."** Measured
   today at 390: the hero band is `y=222 → 615`, **393px**, not ~800. The first match card's top edge is
   at `y=674` in an 844px viewport. The fault is real — 80% of the first screen is spent before a single
   match — but the figure was roughly double.
2. **Round two: "the hero band and the paper differ by ΔL ≈ 2 … it reads as a rendering artefact."**
   Measured: paper `#fbf9f7` L=0.9498, hero `#f6efe6` L=0.8704. That is a real surface step, not an
   artefact. **The fault is hue, not luminance.** `#f6efe6` (S≈6.5%, yellow-beige) sits where the tab's
   own `DOMAIN_HUE.DS.room` `#ffece2` (S≈11.4%, peach) sits on the gate — L=0.8674, within 0.003 of it.
   So the two states of one route are the same *value* in two different *hues*, which is worse and more
   specific than "it looks flat": at 390 the topbar mark is peach and the band under it is beige.

---

## MEASURED

### The routes, both widths

| route | status | scrollH 1440 | scrollH 390 | controls | a / button / select | console errors | hOverflow | box-shadow |
|---|---|---|---|---|---|---|---|---|
| `/life` (gate; `ines` is `standard`) | 200 | 1086 | 1848 | 21 | 19 / 2 / 0 | 0 | 0 | 0 |
| `/life?preview=1` (deck, 20 matches) | 200 | 3456 | **9209** | 84 | 42 / 42 / 0 | 0 | 0 | 0 |
| `/life/ines` (my own card) | 200 | 2618 | 4932 | 31 | 18 / 6 / 7 | 0 | 0 | 0 |
| `/life/finn` (a stranger's card) | 200 | 2570 | 4859 | 21 | 18 / **3** / 0 | 0 | 0 | 0 |

All 54 person routes under `/life/[handle]` return 200. `box-shadow: none` everywhere — SYSTEM-9 §②
holds. No horizontal page overflow at either width.

### ✅ AT REST, WITH JAVASCRIPT OFF — THIS TAB PASSES, AND IT IS WORTH SAYING

Loaded `/life?preview=1` and `/life/finn` in a `javaScriptEnabled:false` context and scanned every
element over 10×5px for `opacity < 0.2` or a Y-translate over 6px. **Zero elements on either route render
an animation start value.** `LifeMatches.tsx:36-39` deliberately gates its entrance on a `mounted` flag
so the first paint is never animated, and it works. Standing rule 1 is satisfied here.

### Contrast — every text element, composited through its real ancestors

Foreground and background are flattened the way the browser paints: walk ancestors, composite each
`backgroundColor` with its alpha over the one behind it, stop at the first opaque one, then composite a
transparent foreground over that result. Thresholds 4.5:1, or 3:1 for ≥24px or ≥18.66px at weight ≥700.

**`/life?preview=1` — 6 failing pairs, 39 element instances, identical at 1440 and 390:**

| ratio | px / weight | fg | bg | × | sample |
|---|---|---|---|---|---|
| **2.11:1** | 11.5 / 650 | `rgb(123,198,24)` `--color-d-gr` **solid** | `#ffffff` | 8 | "Introductions" · "Will make introductions" |
| **2.15:1** | 11.5 / 650 | `rgb(240,160,32)` `--color-d-tk` **solid** | `#ffffff` | 12 | "Open to collaborating" · "A collaborator" |
| **2.22:1** | 11.5 / 650 | `rgb(255,145,89)` `--color-d-ds` **solid** | `#ffffff` | 10 | "Will teach a field" · "To learn a field" |
| **2.22:1** | 12.5 / 600 | `rgb(255,145,89)` **solid** | `#ffffff` | 3 | the mutual reason line |
| **2.6:1** | 11.5 / 650 | `rgb(199,154,24)` `--color-d-cp` **solid** | `#ffffff` | 5 | "Investing" · "Investment" |
| **3.31:1** | 13 / 600 | `#ffffff` | `#ff4d2e` `--color-brand` | 1 | "Open it" |

**`/life/ines` and `/life/finn` — 3 pairs, 41 instances each:**

| ratio | px / weight | fg | bg | × | what |
|---|---|---|---|---|---|
| **2.22:1** | 34 / 800 | `rgb(255,145,89)` **solid** | `#ffffff` | **39** | the mutuals figure and its whole digit reel (`LifeCard.tsx:208`, `tone={hue.solid}`) |
| **2.3:1** | 13 / 600 | `rgb(18,183,106)` `--color-verified` **solid** | `rgb(221,246,234)` | 1 | "derived from the record" (`LifeCard.tsx:99` passes the **solid** where `deep` is expected) |
| **3.31:1** | 14 / 600 | `#ffffff` | `#ff4d2e` | 1 | "The matching place" |

**`/life` gate — 1 pair, 2 instances:** the brand button at 3.31:1.

Every failing colour row is the same rule: **a hue's `solid` written as text.** It is the rule
`SYSTEM-9` §② states, and it is still broken in 38 places on one route because the token that would fix
it (`--color-d-*-deep`) does not exist in CSS.

### Radius census

| radius | `/life` 1440 | `preview` 1440 | `preview` **390** | `/life/ines` 1440 | token |
|---|---|---|---|---|---|
| 9999px | 12 | **9** | **1** | 33 | `--r-pill` |
| 40px | 1 | 1 | 1 | 1 | `--r-room` |
| 20px | 6 | 21 | 21 | 12 | `--r-card` |
| 14px | 8 | 8 | 0 | 21 | `--r-sm` |
| **10px** | 9 | **144** | **145** | 13 | `--r-xs` |
| 3px / 2px / 1.5px / 5px | yes | yes | yes | yes | ⛔ none |

⛔ **At 390 the preview renders 145 elements at 10px and exactly ONE pill.** Every filter chip, every
"Ask for an introduction", every pass button and every intent tag is `--r-xs`. Per the radius grammar
`9999px` means *you can act on this* and `10px` means *a control surface*. On this route the grammar
says nothing at all: a reader cannot tell a button from a label by silhouette.

### The leak sweep — all 54 person routes, curl + rendered text

| | |
|---|---|
| person routes, all 200 | **54** |
| members with a personal card | **28** |
| pages where a **non-open** field's value is printed in the **visible DOM** while the ledger below refuses it | **19**, of which one is my own card (`isMe` makes every field readable) → **18 of 27 other members** |
| pages where at least one non-open field's value is in the **served RSC Flight payload** | **28 of 28 (100%)** |

`fieldVisibility` is drawn uniformly from four levels (`seed.ts:49`), so this is not an unlucky fixture —
about three quarters of every member's typed fields are non-open by construction.

### The filter — the door's figure against the deck's answer

| chip | the door says | the deck returns |
|---|---|---|
| Anything | — | 20 |
| **A co-founder** | **13 people offering it** | **0 · "Nobody fits that yet"** |
| **A mentor** | **7 people offering it** | **0** |
| **Somebody to advise** | **9 people offering it** | **0** |
| **Investment** | **14 people offering it** | **0** |
| Somebody to hire | 10 people offering it | 13 |
| A team to join | *(hidden by `.slice(0,5)`)* | 0 |
| A collaborator | *(hidden)* | 10 |
| Introductions | *(hidden)* | 0 |
| To learn a field | *(hidden)* | 0 |

**Seven of the ten chips return zero for this reader, and four of them carry a live supply figure on the
door that says otherwise.** The line above the chips reads *"You are listed as wanting a collaborator"* —
which is the whole explanation, and it sits below the chips in 12.5px grey.

### Geometry, both widths

- **`/life?preview=1` at 1440, y-map:** preview bar `y=66` · hero `y=158 h=401` · chip row `y=424 h=40`
  · deck heading `y=581` · first card `y=618 h=360`.
- **"20 people fit" is printed twice, 561px apart**, both on screen: topbar `y=20 x=298`, deck head
  `y=581 x=112`.
- **The action row is ragged.** 20 cards, heights 360–399px, and the 20 "Ask for an introduction"
  buttons sit at **15 distinct y-positions** across 7 rows of 3. The buttons line up on 5 of 20 cards.
- **The chip row is clipped with no affordance.** 1440: scroller `scrollWidth 1244` vs `clientWidth
  1212` — 32px hidden, the tenth chip cut mid-word. **390: 1244 vs 322 — 922px hidden, 74%, 3 of 10
  chips visible**, masked by `fade-x` so the cut reads as a design.
- **The `KeyLine` figure strip on both member pages is clipped at 390:** `scrollWidth 981` vs
  `clientWidth 362` — **619px hidden, 63%.** Six figures ("43 followers · 40 following · 32 work
  confirmed · 25 jobs accepted · 38 jobs issued · 36 people worked with"), two readable.
- **At 390 the preview is 9209px — 10.9 screens** of 20 identical cards.
- **21 sub-32px hit targets on the preview at 390**, the smallest `"change it"` at **53×15px**.

### Interaction, read out of the DOM

- **Hover on a match card changes nothing.** `background`, `transform`, `outline` and `cursor` are
  byte-identical before and after `hover`. `cursor: auto` on a card whose name is a link.
  `.hoverable` count on the deck: **0**.
- **Click "Ask for an introduction":** label swaps to "Asked", `document.body.innerText` changes by
  **−18 characters**, `[role=dialog]` count 0, URL unchanged. All 20 buttons are enabled and all 20 read
  "Ask for an introduction" — the `direct`/`no-route` branches at `LifeMatches.tsx:134-137` never render
  for this reader.
- **Pass** removes the card and shows "Bring back the N you passed". `passed` is React state only.
- **The four consent rows are `<span>`s.** `hasButton:false · role:null · tabindex:null · cursor:auto`.
- **The visibility `<select>` changes the view and writes nothing.** Set Hobbies → "open": the chip
  updates, `Object.keys(localStorage)` is `[]`, and after a reload the value is `"society"` again.
- **Tab order:** 12 chrome stops before the first tab control. The filter chips are plain anchors with
  no `aria-current` or `aria-pressed`. Focus ring is correct everywhere (`3px rgb(255,77,46)`).

---

## BROKEN

### L1 · ⛔ THE SAME FIELD IS PRINTED IN FULL 215 PIXELS ABOVE THE ROW THAT REFUSES IT
`src/app/life/[handle]/page.tsx:83-95` (the `TwoCards` seed) vs `src/components/LifeCard.tsx:117-128`

```tsx
// src/app/life/[handle]/page.tsx:89-94 — unconditional, for every viewer
life: {
  line: lp?.line ?? "",
  hobbies: m.personal?.hobbies.join(", ") ?? "",     // :91
  causes: m.personal?.causes.join(", ") ?? "",       // :92
  place: m.location,
},
```

Round two's fix put the gate inside `LifeCard`. `TwoCards` reads the same `m.personal` object from the
same page and has no gate at all. **Measured on `/life/finn` at 1440:**

| y | what is on screen |
|---|---|
| 648 | `OUTSIDE WORK` |
| **667** | **`bread, amateur radio`** |
| **882** | **`Hobbies · declared · Not readable by you — it is open inside one room · One room`** |

**215px apart, both inside one 900px viewport, no scrolling.** finn's `fieldVisibility.hobbies` is
`"society"`. **Reproduce:** `open http://localhost:3300/life/finn`, scroll to y≈520.

**18 of the 27 other members' pages do this**, listed with the exact strings in the sweep above —
`/life/anand` prints `koto, long-distance swimming, amateur radio` under "Outside work" while the ledger
says *"they keep this to themselves"*; `/life/nour`, `/life/malik` the same. This is the fault round two
closed, reopened by a component the fix did not look at, and it is worse than the original because the
page now contains its own contradiction rather than merely a permissive default.

### L2 · ⛔ EVERY WITHHELD VALUE IS STILL IN THE SERVED BYTES — THE COMMIT'S CENTRAL CLAIM IS FALSE
`src/components/LifeCard.tsx:1` (`"use client"`) · `src/app/life/[handle]/page.tsx:100-124`

Commit `f4244d2` states: *"the read happens before the markup exists: a field the viewer does not clear
is never serialised. Verified with curl — the values are gone from the wire, not hidden with CSS."*

`LifeCard` is a **client** component. Next.js serialises every prop crossing that boundary into the RSC
Flight payload embedded in the HTML. **Reproduce:** `curl -s http://localhost:3300/life/finn | grep -o
Estonian` → 1 hit. In context:

```
["$","$Lf9",null,{"handle":"finn","isMe":false,"personal":{
  "hobbies":["bread","amateur radio"],
  "interests":["queueing theory","medieval accounting"],
  "causes":["refugee legal aid","municipal broadband"],
  "nationality":"Estonian","age":45,"industry":"Design",
  "fieldVisibility":{"hobbies":"society","interests":"society","causes":"open",
                     "nationality":"society","age":"mutuals","industry":"mutuals",
                     "workedWith":"private"}, …
```

The curl that "verified" the fix matched the rendered text, not `self.__next_f`. **28 of 28 member pages
ship at least one non-open value this way**; view-source is enough. The visibility map itself ships too,
so a reader learns both the value and that it was meant to be hidden from them. `LifeCard.tsx:52`
compounds it: `useState(personal.fieldVisibility)` means the gate is evaluated *in the browser, from data
the browser was handed* — it is a client-side check on client-side data, which is not a gate.

### L3 · ⛔ SEVEN OF TEN FILTERS RETURN ZERO, AND FOUR OF THEM CARRY A FIGURE SAYING OTHERWISE
`src/lib/life.ts:131` · `src/app/life/page.tsx:61-66`

```ts
// life.ts:131 — the filter tests YOUR declared wants and YOUR declared offers, nothing else
if (filter && !answers.some(a => a.want === filter) && !youAnswer.some(a => a.theirWant === filter)) continue;
```

`answers` is `mine.wants` ∩ their offers; `youAnswer` is their wants ∩ `mine.offers`. `ines` declares
one want (`collaborate`) and one offer, so **seven of the nine intents can never produce a row for her,
and there is no state in the UI that says so.** Meanwhile `page.tsx:61-66` prints
`intentSupply()` — a count over the whole population — on a tile labelled "A co-founder", and the chip
of the same name below returns `0 people fit · "Nobody fits that yet"`. **Reproduce:** open `/life`, read
"A co-founder · 13 people offering it"; open `/life?preview=1&want=cofounder`, read "0 people fit".

Two different questions are sharing one word. The door answers *how many people in Pantara offer this*;
the chip answers *how many of them match what I said I want*. Both figures are individually honest and
side by side they are a lie.

### L4 · The preview chips are still a trapdoor back to the paywall
`src/app/life/page.tsx:146` and `:154` — neither `Link` carries `preview`. Clicking "A co-founder" from
`/life?preview=1` lands on `/life?want=cofounder`, the Operator gate. Measured: 42 buttons → 2, "Open it
with Operator" present. *(Round-2 B1, still open; one line each, in P8.)*

### L5 · The four consent switches are still `<span>`s
`src/components/LifeCard.tsx:277-293`. Filled green pill, white knob, `justifyContent` flipped by state
— the strongest affordance on the page — and no `button`, no `onClick`, no `role="switch"`, no
`aria-checked`. Rule 13. *(Round-2 B3, still open.)*

### L6 · ⛔ THE ONE CONTROL THAT DOES APPEAR TO WORK WRITES NOTHING — NEW
`src/components/LifeCard.tsx:131-135`

```tsx
<select value={vis[f.key] ?? "private"} onChange={(e) => setVis(v => ({ ...v, [f.key]: e.target.value }))} …>
```

`setVis` is component state and there is no persistence layer behind it. **Reproduce:** `/life/ines` →
set Hobbies to "Anyone" → `localStorage` is `[]` → reload → "One room". Seven selects on my own card,
all of them. This is the mechanism the tab exists to give a member; `TwoCards.tsx:34` on the same page
writes to `localStorage`, so the pattern for "held in this browser" already exists twelve inches away
and the ledger does not use it. Round two filed the dead toggles and missed this one because the select
*looks* like it works.

### L7 · The same three unrelated jobs under "Introductions are priced work"
`src/app/life/[handle]/page.tsx:37` — `BRICKS.filter(b => b.domain === "IT").slice(0, 3)`. Probed
`/life/finn`, `/life/meera`, `/life/ines`, `/life/tarek`: all four render `IT-0108`, `IT-0115`,
`IT-0122`, each captioned *"Consented in a row written before the introduction existed."* — an assertion
about a relationship that does not exist. *(Round-2 B6, still open.)*

### L8 · "Your two cards" over somebody else's cards
`src/app/life/[handle]/page.tsx:80-82`, unconditional. `/life/finn` `h2` list:
`["Your two cards", "What this member says about themselves", …]`. *(Round-2 B7, still open.)*

### L9 · One route, two grounds, and the second is not in the palette
`src/app/life/page.tsx:127,135,137,140,150,158`. `--color-life-room` computes to empty, so `#f6efe6`
always wins, alongside `#7a6a55`, `#3a3026`, `#6b5c48`. Measured: gate band `rgb(255,236,226)`
(= `DS.room`), preview band `rgb(246,239,230)`. Same lightness (ΔL 0.003), different hue. On a 390 screen
the topbar mark is peach and the band under it is beige. *(Round-2 B8, still open; the correction to its
measurement is above.)*

### L10 · ⛔ A REMOVED MEMBER'S PERSONAL CARD IS SERVED IN FULL, AND SAYS NOTHING ABOUT IT — NEW
`src/app/life/[handle]/page.tsx:25-26` tests `if (!m) notFound()` and nothing else.

`roland` was removed 41 days ago for *"Reciprocal verification ring, upheld on appeal."* (`seed.ts:139`).
**Measured:** `/record/roland` → 200, removal stated on the page. `/life/roland` → 200, `h1` "Roland
Bakić", full personal card, ledger, consent block, introduction price, **and no mention of the removal
anywhere in `document.body.innerText`.** Same for `/life/dvolkov`, who is restricted. `matchesFor`
correctly skips removed members (`life.ts:122`), so the deck is clean — the detail route is the hole.
Two surfaces of one product, one member, contradictory answers to "is this person still here".

### L11 · The twelve domain hues are still spent on intents, and the fix is still blocked
`src/lib/life.ts:36-45` gives seven intents a `--color-d-*`; `LifeMatches.tsx:182` writes them as text
(`color: x.hue`); `page.tsx:65` passes `accent: i.hue` into the Doorway. Visible on one card: Tarek's
"Open to collaborating" in TK amber above a grey line reading "Confirmed work in … Mechanism &
Tokenomics". The hue that means a field is being used to mean a wish. **And the swap round two proposed
cannot be made**: `--color-d-ds-deep` and its eleven siblings do not exist in `globals.css` (only
`--color-d-ds` and `--color-d-ds-room` at `:80`). *(Round-2 B9 + S1, both still open.)*

### L12 · A deck you are meant to go through one at a time has no pointer feedback at all — NEW
`src/components/LifeMatches.tsx:80-84`. 20 cards, 0 `.hoverable`, `cursor: auto`, and `background`,
`transform` and `outline` identical before and after hover. The one moving thing on the card is the
label swap inside a button you can press once.

### L13 · The grid is ragged and the eye has no row to read along — NEW
`src/components/LifeMatches.tsx:57` `repeat(auto-fill, minmax(330px, 1fr))` with `height: 100%` cards
whose content varies: a member with no confirmed fields loses the "Confirmed work in …" line
(`:113-117`) and a member with one intent loses a tag row. Measured: card heights 360–399px, and the 20
ask buttons sit at **15 distinct y-positions**. `marginTop: "auto"` at `:127` pushes the action block
down inside each card but the cards are not equal height, so it does not align them.

### L14 · The rest, each with its number
- **The ask is still a dead end.** −18 chars of body text, no price, no introducer chosen, no Inbox row,
  no undo. `consent.introductionPrice` exists (£1,200 flat on finn) and is printed only on a page the
  asker has no reason to open. *(Round-2 B5.)*
- **39 digit-reel nodes** at 34px in the SSR markup of each member page (`draw.tsx` `SpringNum` →
  `AnimateNumber`); `curl /life/finn` returns ~20 digit glyphs for the value `2`. *(Round-2 B13 / S4.)*
- **`/life/finn` has exactly one act on it: "Show the names."** You can read a stranger's introduction
  price and there is no control that asks for one.
- **"declared" appears 11 times** on `/life/finn` above the fold — once in the Shell sub, once in the
  hero pill, once per ledger row.
- **The `KeyLine` strip hides 63% of itself at 390** (619 of 981px) with a `fade-x` mask and no control.
- **Dead branches:** `LifeMatches.tsx:134-137` ("You share nobody…") never renders for this reader —
  all 20 rows have a `via`.
- **Unused imports:** `page.tsx:4,5` (`Chip`, `Avatar`); `[handle]/page.tsx:9,11` (`Chip`, `Refusal`,
  `MemberName`, `Seal`, `SpringNum`, `Dial`, `StackBar`).

---

## PROPOSED — what this tab should BECOME

The tab already knows what it is. `life.ts:8-27` says it in the model: *"You cannot take a person off a
shelf. You ask somebody you have both worked with to introduce you, and their own consent terms decide
whether that is even allowed."* **That is the best sentence in this product and the screen draws none of
it.** The route is a grey 12px line — *"Kasper, Ravi have worked with both of you"* — and the terms that
decide it are on a page the asker never visits. Everything below serves one goal: **make the route the
object.**

### P1 · ONE READ GATE, ON THE SERVER, FOR THE WHOLE PAGE — closes L1 and L2 together

The gate must be applied in `src/app/life/[handle]/page.tsx`, which is a server component, **before any
value crosses a `"use client"` boundary.** Everything it needs is already computed there: `isMe` at
`:28`, `shared = mutuals(ME, handle)` at `:30`.

```ts
// src/lib/life.ts — new, and it is the only place the rule is written
export type Viewer = "self" | "mutual" | "stranger";

const CLEARS: Record<string, Viewer[]> = {
  open:    ["self", "mutual", "stranger"],
  mutuals: ["self", "mutual"],
  society: ["self"],   // this surface does not know WHICH room; guessing would be the same fault again
  private: ["self"],
};

export type ReadableField = { key: string; label: string; level: string; value: string | null };

/** The card as ONE viewer may read it. A field they do not clear carries `value: null`
 *  and its value is never returned, so it can never be serialised. */
export function cardFor(handle: string, viewer: Viewer): ReadableField[] { … }
```

and in the page, both components are fed from it:

```tsx
const viewer: Viewer = isMe ? "self" : shared.length > 0 ? "mutual" : "stranger";
const card = cardFor(handle, viewer);
const read = (k: string) => card.find(f => f.key === k)?.value ?? "";

<TwoCards handle={handle} mine={isMe} seed={{
  general: { … },
  life: {
    line: lp?.line ?? "",
    hobbies: read("hobbies"),          // ⛔ was m.personal.hobbies.join(", ")
    causes:  read("causes"),
    place:   m.location,
  },
}} />
<LifeCard handle={handle} isMe={isMe} fields={card} … />   // no raw `personal` prop crosses the boundary
```

`LifeCard` loses `personal` entirely and takes `fields: ReadableField[]`. Its `useState` seed at `:52`
goes with it — a visibility control on your own card is a write (P6), not a view state.

**The test that this is done:** `curl -s /life/finn | grep -c Estonian` returns `0`, and
`TwoCards` renders `"Nothing written here yet"` where the field is withheld — which is already its empty
string (`TwoCards.tsx:170`) and is the correct thing for a card whose owner writes it.

### P2 · ⛔ THE PATH — the signature object, and the thing the tab has always been about

Today: `r.via.map(v => v.name).join(", ") + " have worked with both of you"`, 12px, `--color-ink-3`,
`LifeMatches.tsx:129-131`.

Instead: **three nodes and two spans, drawn, with the terms written on the spans and the price on the far
node.** It is the smallest possible graph and the only one in this product that is exactly three people
long.

```
  ┌──────┐         ┌──────┐          ┌──────┐
  │ you  │━━━━━━━━━│ Ravi │━━━━━━━━━━│ Finn │  £1,200 flat
  └──────┘  4 jobs └──────┘  2 jobs  └──────┘  set by Finn
            confirmed        confirmed         attaches to the introduction,
                                               not its outcome
                    ▲ Ravi introduces
                      to anyone
```

**Every mark on it is a fact the model already holds and the screen currently throws away:**

| mark | source |
|---|---|
| the two spans exist at all | `neighbours(h)` — confirmed jobs only, `life.ts:138-139` |
| span thickness | how many confirmed jobs that edge carries — currently computed and discarded |
| the middle node's clause | `MEMBER_BY_HANDLE[via].consent.mayIntroduce` — read today only as `!== "nobody"` |
| the far node's clause | `m.consent.mayIntroduce` — ⛔ **never read at all** (L-round-2 B4) |
| the price on the far node | `m.consent.introductionPrice` — printed today only on a page the asker never opens |
| a refused path | drawn **broken**, with the clause that broke it written on the gap |

**The refusal draws itself**, which is the whole point and is standing rule 7: when the far node says
`mayIntroduce: "nobody"`, the second span renders as a dashed gap with *"Finn takes introductions from
nobody. The only route is confirmed work with somebody he has worked with."* written along it. When it
says `"mutuals"` and the introducer is not in your circle, the same span breaks at the same place with a
different clause. **A refusal you can see the shape of is the thing no competitor's "connect" button can
do.**

And it fixes the consent bug by construction, because the path cannot be drawn without reading both
parties' terms:

```ts
// src/lib/life.ts:138 — replacing the `via` block
const theirTerms = m.consent.mayIntroduce;                      // the person BEING introduced
const via = theirTerms === "nobody" ? [] : [...myCircle].filter((h) => {
  if (!neighbours(h).some(e => other(e, h) === handle)) return false;
  if (MEMBER_BY_HANDLE[h]?.consent.mayIntroduce === "nobody") return false;  // the introducer's own terms
  if (theirTerms === "mutuals" && !myCircle.has(h)) return false;            // "mutuals" finally means something
  return true;
});
```

**Motion, and it is the one animation on this tab that carries information.** The two spans draw
**from you outward** on arrival, left node → middle → right, using `pathLength` — because that is the
direction the ask travels, and it would read wrong reversed (SYSTEM-9 §④.2). `pathLength` is the
documented mechanism at `motion://docs/react/react-svg-animation`, and the gesture-linked variant is
`motion://examples/react/use-transform` (MotionScore C). Resolve the timing as `gentle` (0.58s,
`motion.theme.ts:60`) with `stagger.tight` 0.026 between the two spans. ⛔ **At rest both spans are
already drawn at `pathLength: 1`**; the animation runs only on `mounted`, exactly as
`LifeMatches.tsx:36-39` already does it correctly.

**And the one thing here that exists nowhere else in the product:** `motion-plus` ships `Cursor` with
`magnetic: { morph, padding, snap }` and `useMagneticPull(ref, pull)` — verified in
`node_modules/motion-plus/dist/react-entry.d.ts:8-53`, and **grepped: `Cursor` is imported nowhere in
`src/`.** Only `Ticker`, `AnimateNumber` and `ScrambleText` are in use. Bind `useMagneticPull` to the
**introducer node only**: the pointer is drawn toward the person who can actually open this door, and to
nothing else on the screen. That is not decoration — it is the page telling you where the route goes.
`pull` small (≈0.18), disabled under `useReducedMotion()`.

### P3 · The deck stops being a wall and becomes a stack

⛔ **State the anti-pattern plainly:** I opened LinkedIn's people-you-may-know grid (refero screen
`8d9a1b56`, image opened in full) and it is 54 identical cards with 54 identical blue Connect buttons and
a "Based on your profile" line under each that explains nothing. **`/life?preview=1` at 390 is that
screen, 9209px tall, in peach.** 18 of those 20 decisions are "no" and the interface charges the same
scroll for each.

Two layouts, one breakpoint, and `LifeCard.tsx:261` already has the breakpoint at 1000px:

- **≥1000 — index and record.** A left rail of 20 two-line rows bucketed by the tab's own vocabulary —
  **Both ways** · **They answer what you want** · **You answer what they want** — which is exactly the
  three cases `matchesFor` computes at `life.ts:142` and currently throws into a sort order. One open
  record beside it, with THE PATH in it. Composition from **Aboard** (refero screen `b428cabd`, already
  opened in round two and still right) and density from **Fonts In Use** (`470e5fb7`).
- **<1000 — a stack, not a column.** One card at a time, flick to pass, and the deck re-fans behind it.
  Motion UI ships exactly this: **`motion://ui/react/testimonials-stack`** — *"a draggable card stack
  that re-fans as you flick the top card away"*, components `CardStack` and `CarouselControls`, install
  `npx shadcn@latest add @motion/testimonials-stack`. ⛔ **A tab agent may not run that — queued in
  PROPOSED — shared.** The accessible half is already installed: `motion-plus`'s `Carousel`
  (`react-entry.d.ts:443-469`, props `snap: "page" | "loose" | false`, `page`, `axis`,
  `wheelSwipeThreshold`) gives keyboard and wheel paging over the same stack, so flicking is an
  addition and never the only route. ⛔ **Refero holds no reference for this and I am not inventing one:
  I searched `match card stack one profile at a time like or pass dating` on `platform: "web"` and the
  corpus returned modals and onboarding screens. The mechanism comes from Motion+, which is where
  mechanisms come from.**

This also fixes L13 by deleting the grid that produced it.

### P4 · The filter tells the truth, in the chip itself

Every chip carries **two figures**, because there are two questions and the tab has been answering them
with one word:

```
┌──────────────────────────────┐
│ A co-founder                 │
│ 13 offer it · 0 fit you      │
└──────────────────────────────┘
```

and where the second figure is zero the chip does not go dead — it becomes the shortest route to fixing
it: *"13 people are open to co-founding. You have not said you are looking for one — add it to your card
and they appear here."* linking to `/life/ines`. **A chip that can only return nothing must say what
would make it return something** (SYSTEM-9 §⑤.5). The selected-state mechanism is the inversion from
**Index** (refero style `e8ec7aaa`): *"inverted black-on-white or white-on-black states rather than
colourful accents"* — so a selected chip does not spend a hue, and every chip moves to `--r-pill`
(`prim.tsx:109-137`'s `Chip` is already pill by construction and nothing on this tab uses it).

The row itself gets a second line rather than a mask: ten chips do not fit 1440 and three fit 390.

### P5 · The ledger reorganises around the split the reader actually cares about

Seven stacked white cards, each with the same "declared" pill, is a SaaS settings page. **DoorDash**
(refero screen `c139e75e`, image opened in full) organises the same information the right way and I am
taking its structure: **two panels, "Your profile WILL show your:" and "Your profile WON'T show your:"**,
each with a lock glyph, a sentence underneath naming how to change it, and a `View Profile` action that
takes you to the real public view.

Applied to Pantara: **what they can read** / **what they cannot**, the "declared" pill promoted from
seven repetitions to a single column header (six rows declared, exactly one derived — that contrast *is*
this card and today it is buried under an identical pill on every row), and the row rhythm and tabular
alignment from **19–86** (`7a8c99db`), expressed as Pantara's surface step rather than 19–86's 1px black
rules, per `DESIGN.md`. **Not taken from DoorDash:** its carousel — it hides half the answer behind an
arrow, and this is a standing fact, not a tour — its modal, its red CTA, and its rounded grey cards.

### P6 · Consent that consents, and a select that writes

`Toggle` becomes a real `role="switch"` button with `aria-checked`, the `snap` transition resolved by
name (`motion.theme.ts:57`), and the sentence each row is missing — the discipline from **Pinterest
Profile visibility** (refero screen `011c31e4`, cited in round two and still right), where every setting
carries a full sentence naming exactly what changes and for whom:

- *May be introduced* — "Somebody you have both finished confirmed work with can put your name in front
  of a stranger. They cannot do it silently: you see the ask before they see your card."
- *May be tagged into work* — "Another member can name you on a brick they issue. It does not move your
  standing until you tick it."

And the seven selects (L6) write through the same path `TwoCards.tsx:34-40` already uses, with the same
honest label it already prints: **"Held in this browser."** A control that changes the screen and
forgets on reload is a control that does nothing, one reload later.

### P7 · THE MIRROR — and the figure that makes it worth opening

A three-way control on your own card — **Only me · People we both know · Anyone** — that re-renders the
entire page through `cardFor(handle, viewer)`. Not a mock: **literally the same function a stranger's
request runs, called with a different argument.** The shared-layout indicator travels between the three
rather than three chips repainting (`motion://examples/react/shared-layout-animation`, MotionScore B, and
the `layoutId` mechanism at `motion://docs/react/react-layout-group`).

Under it, one live figure computed from the same `matchesFor` the deck uses:

> **"11 of the 20 people who match you can read enough of this card to ask."**

Widen a field and it goes up; narrow one and it goes **down**, truthfully. That is the honest version of
a completeness meter: it never says your profile is 80% complete, it says how many real people your own
settings are currently refusing. `AnimateNumber`'s `trend` prop drives the direction — verified at
`react-entry.d.ts:68,106`, and ⛔ **`SpringNum` in `draw.tsx` does not expose it**, which is a shared
change (S4 below).

### P8 · The one-liners, all measured above

```tsx
// src/app/life/page.tsx:146 and :154 — the trapdoor
<Link href={preview ? "/life?preview=1" : "/life"} …>
<Link href={`/life?want=${i.id}${preview ? "&preview=1" : ""}`} …>
```
- `[handle]/page.tsx:81` — `{isMe ? "Your two cards" : `${m.name}'s two cards`}`.
- `[handle]/page.tsx:25` — after `if (!m) notFound()`, render the removal or restriction the way
  `/record/[handle]` already does. One member, one answer.
- `[handle]/page.tsx:37` — `b.issuer === handle || b.holder === handle`, and an `Empty` naming who sets
  the price when there are none.
- `LifeCard.tsx:208` — `tone={hue.deep}`: 2.22 → **5.62:1**.
- `LifeCard.tsx:99` — `deep: "var(--color-verified-deep)"` (it exists, `globals.css:61`): 2.30 → **6.31:1**.
- `LifeMatches.tsx:88` — the name links to `/record/{handle}`; it should link to `/life/{handle}`, which
  is the card the reader is deciding about. `/life/[handle]` is reachable from two places product-wide
  and from neither with intent.
- `page.tsx:106` or `LifeMatches.tsx:46` — one of the two "20 people fit" goes.
- `page.tsx:61` — drop `.slice(0, 5)`; four of the nine wants, including the only one `ines` declares,
  never appear on the door.
- Delete the nine unused imports.

---

## REFERENCES

### refero — opened, with what each supplied and what is explicitly rejected

| id | what | supplies | ⛔ REJECTED |
|---|---|---|---|
| **`46156b44-5f16-42f5-8257-c921ba0385c5`** | **Uniswap Cup** — full style pulled. ⛔ **The §T reference for round three: the furthest thing in the corpus from rounded pastel rooms, and never cited in this repo before** | ⛔ **THE CONNECTOR LANGUAGE FOR THE PATH.** *"Sections are defined by large, explicit bracket lines … against a canvas background"*; *"two Team Score Blocks aligned vertically, connected by a line"*; *"compact score blocks and connection lines"*; `elementGap: 8px`; monospace at weight 700 for every numeral, tracked `-0.02em`; *"Employ ui-monospace for all numerical data … do not use sans-serif where monospace provides critical alignment"* — which is exactly `--font-mono`'s job in this product | its `#f50db4` fuchsia (a hue here means a field, never an accent) · its `0px` radius (the radius grammar binds) · its `#f2f2f2` canvas · its 32px monospace display (Pantara's display face is Archivo) · its `compact` density for the *whole* page — the path is dense, the card around it is not |
| `c139e75e-a528-45af-afe9-91445218f125` | **DoorDash — "What's visible on your profile?"** (image opened in full) | ⛔ **the ledger's organising principle: two panels, WILL SHOW / WON'T SHOW, a lock on each, a sentence underneath naming how to change it, and a `View Profile` action returning to the real public view.** The reader's question is "what do they see", and it is answered as two lists, not as fourteen badges | its carousel — it hides half the answer behind an arrow, and this is a standing fact, not a tour · its modal · its red CTA · its rounded grey cards |
| `8d9a1b56-ff9c-4d27-bb48-520915543ff2` | **LinkedIn — people you may know** (image opened in full) | ⛔ **cited as the ANTI-PATTERN, which is the honest use of it.** 54 identical cards, 54 identical Connect buttons, "Based on your profile" under each explaining nothing. `/life?preview=1` at 390 is this screen in peach, 9209px tall. It is the thing P3 exists to leave | everything |
| `7a8c99db-5ce7-4fa4-b491-8f1fcac18991` | **19–86** (round two's lock; re-read, still holds) | the ledger's row rhythm, the header cell that names a column once, strict alignment down a column, the monumental light-weight figure | its `#000`/`#fff`, its `0px` radius, its 1px black rules — replaced by Pantara's surface step per `DESIGN.md` |
| `e8ec7aaa-65ae-418c-a31b-8365266eac77` | **Index** | the selected-chip mechanism: *"inverted black-on-white or white-on-black states rather than colourful accents"* — so a selected filter does not spend a domain hue | its serif display, its 0px outlines |
| `470e5fb7-8e29-4b30-acc5-fb2907d86b51` | **Fonts In Use** | the index rail's density: section gap 30px, element gap 5–10px, a two-line row rather than a five-line card | its 2px radius, its monochrome palette, its 1180px cap |
| `b428cabd-2772-4c13-ab56-1ec9644486da` · `2bdda801-…` · `011c31e4-…` | Aboard · Airbnb profile editor · Pinterest visibility | round two's locks for the index-plus-record composition, declaredness carried by ink rather than by a badge, and the consent-copy discipline. Re-read; all three still hold and nothing here contradicts them | as recorded in round two |

⛔ **WHERE REFERO HAD NOTHING AND I SAID SO RATHER THAN INVENTING.** I searched
`mutual connections path warm introduction request`, `referral chain who referred whom tree of
introductions` and `match card stack one profile at a time like or pass dating`, all on
`platform: "web"`, and the corpus returned onboarding modals, referral-bounty T&Cs and sitemap editors.
**There is no reference in refero for a three-person introduction path.** Its geometry therefore comes
from Uniswap Cup's bracket connectors, which is a real record of a real product, and its motion comes
from Motion+, which is where motion comes from. Nothing on this page is drawn from my own taste.

### Motion+ — every URI named exactly, every API verified against the installed package

⛔ *No `ReadMcpResourceTool` in this toolset. The URIs below were returned by
`mcp__motion-plus__search-motion-source` and are named for the implementing pass to dereference. Every
prop is checked against the declaration files in `node_modules/motion-plus/dist/`, which I read.*

| URI | verified at | what it supplies |
|---|---|---|
| **`motion://ui/react/testimonials-stack`** | WebFetch of the docs page confirmed the components (`CardStack`, `CarouselControls`) and the install command; **source not readable here** | ⛔ **the deck at <1000: a draggable card stack that re-fans as the top card is flicked away.** `npx shadcn@latest add @motion/testimonials-stack` — a tab agent may not run it; queued as S7 |
| `Carousel` — `motion-plus/react` | **`react-entry.d.ts:443-469`** (`snap: "page" \| "loose" \| false`, `page`, `axis`, `wheelSwipeThreshold`, inherits `TickerProps`) | the keyboard-and-wheel half of the same stack, **already installed**, so the flick is never the only route through |
| `Cursor` · `useMagneticPull` | **`react-entry.d.ts:8-53, 540`** (`magnetic: boolean \| {morph, padding, snap}`, `matchTextSize`, `useMagneticPull(ref, pull)`) | ⛔ **the pointer is drawn to the introducer node and to nothing else.** Grepped `src/`: `Cursor` is imported **nowhere** in this product — genuinely unspent material |
| `motion://docs/react/react-svg-animation` · `motion://examples/react/use-transform` (MotionScore C) | the `pathLength` mechanism named in SYSTEM-9 §④ | the two spans of the path drawing from you outward. At rest both are at `pathLength: 1` |
| `motion://examples/react/shared-layout-animation` (B) · `motion://docs/react/react-layout-group` | — | the mirror's three-way indicator, and the filter chips' selected ground travelling rather than ten chips repainting |
| `motion://examples/react/scramble-text-stagger-center` (**MotionScore S**) · `motion://examples/react/scramble-text` (S) · `motion://ui/react/scramble-reveal` | **`react-entry.d.ts:379-441`** (`active`, `delay`, `duration` accepts `Infinity`, `interval`, `chars`, `as`) | the withheld row. **Stagger-from-centre is the better of the two** and is new this round — a redaction that resolves outward from the middle reads as a seal opening, not as a loading state. Already proven in this repo at `Tiers.tsx:123` |
| `AnimateNumber` — `motion://docs/react/react-animate-number` | **`react-entry.d.ts:68-108`** (`trend`, `prefix`, `suffix`, `format`, `locales`, `transition`) | the mirror's live figure. `trend` is the prop `draw.tsx` does not expose |
| `AnimateView` — `motion://docs/react/react-animate-view` · `motion://examples/react/animate-view-clip-path` | **`animate-view.d.ts`** (`enter`/`exit`/`share`/`update`, `transition`, `name`) | a field resolving when its visibility is widened. Already mounted at `PageIn.tsx:60` |
| `motion://examples/react/exit-animation` (S) | cited at `LifeCard.tsx:11-17`, `TwoCards.tsx:7-12` | the disclosure and the card swap. **Both correct as built — no change** |
| `motion.theme.ts:57-61` | this repo | `snap` for chips and switches · `ui` for the disclosure · `gentle` for the path drawing · `lively` for the one good-news event (a mutual match landing) · `stagger.tight` 0.026 between the two spans. Resolved by name, never a raw number |

---

## SIGNATURE

> ## **THE PATH — three nodes, two spans, a clause on the middle one and a price on the last.**

⛔ **This moves the signature. Round two named the declaration ledger, and the ledger is a good object —
P5 keeps and improves it — but a two-column table is not something you recognise from across a room, and
the Clerk is already the product's document.** The path is.

**What it is:** the only drawn object in Pantara that is exactly three people long. `you ━━ Ravi ━━ Finn`,
span thickness by confirmed jobs, the introducer's own consent clause written on the first span, the
introducee's on the second, the price on the far node, and — **the part that makes it unlike anything
else** — **a refused route draws as a broken span with the clause that broke it written across the gap.**

**The claim it draws:** *you cannot take a person off a shelf; you get there through somebody you have
both finished confirmed work with, and both of them get a say.* That claim is `life.ts:8-27` today and
it is currently rendered as `join(", ") + " have worked with both of you"` in 12px grey.

**Why it exists nowhere else in this product, checked rather than asserted:** `/network` draws 180
undirected lines in a cloud — a map of everybody, no route, no terms, no price
(`NetworkMap.tsx:124-135`). `block.tsx` and `blockdraw.tsx` draw dependency elbows between *bricks*, not
people. The Market has walls, the Record has a wall, the Consensus has a cartogram, the Race has a
ladder. **Nothing in Pantara draws one named route between two named people with a third person's terms
attached to the span, and nothing else in the product renders a refusal as a shape.**

**Recognisable from across a room** by two spans of unequal weight ending in a monospace price, with one
of them sometimes broken.

---

## TWO DECISIONS OF MY OWN

*(The shapes and timings are sourced. What is mine is which sourced thing, where it goes, what it is
bound to, and the functionality. Proposed here; the builder records them in `INVENTED.md`.)*

### Decision 1 — VISUAL / MOTION · **THE BROKEN SPAN**

**A route that consent refuses is not hidden and it is not greyed out. It is drawn, and then broken, with
the clause written across the gap.**

**What it is bound to:** exactly one boolean — the `via` filter in P2, which reads
`MEMBER_BY_HANDLE[h].consent.mayIntroduce` for the introducer and `m.consent.mayIntroduce` for the
introducee. Nothing else can break a span. The gap is rendered from the clause that produced it, so the
two can never disagree.

**Sourced from:** the connector geometry is Uniswap Cup's bracket line (refero style `46156b44`, full
style pulled: *"Sections are defined by large, explicit bracket lines"*, `elementGap: 8px`, monospace
numerals at `-0.02em`). The draw is `pathLength`, `motion://docs/react/react-svg-animation`, at `gentle`
(`motion.theme.ts:60`). The gap's label uses `ScrambleText` with `chars={"·—–"}` and
`duration={Infinity}` — verified at `react-entry.d.ts:379-441` — so the span reads as *record that was
never written*, not as record that is loading.

**How to reverse it:** under `useReducedMotion()` the spans render at `pathLength: 1` with no draw and
the gap label is static — **identical information, no movement.** If the founder decides a refusal
should be silent rather than shaped, delete the broken-span branch and the path simply does not render;
the card falls back to today's sentence with no other change.

**Why it is worth building:** every network product on earth shows you a "Connect" button that fails
after you press it. This one shows you *why it would fail, before you press it, in the shape of the
route itself* — and standing rule 7 already demands that a refusal names its own clause. This is that
rule made visible instead of written.

### Decision 2 — FUNCTIONAL · **BOTH FIGURES ON EVERY CHIP**

**A filter never shows one number where the reader is asking two questions.** Each chip carries
`13 offer it · 0 fit you`, and a chip whose second figure is zero becomes the shortest route to changing
it rather than a dead end: *"13 people are open to co-founding. You have not said you are looking for
one — add it to your card and they appear here."*

**What it is bound to:** `intentSupply()[id]` (`life.ts:170-183`, already computed and already shown on
the door) and `matchesFor(ME, id).length` (already computed the moment the chip is clicked). No new
model, no new query — the second figure is the one the page is about to compute anyway.

**How to reverse it:** drop the second figure and the chip is today's chip. Nothing else depends on it.

**Why it is worth building:** this is standing rule 5 — *a figure carries its denominator* — applied to
the exact place this tab breaks it. Today the door promises 13 and the chip delivers 0, and seven of the
ten chips can only ever deliver 0. **The fix is not to hide the zero. It is to say which question the
zero answers, and then offer the one action that changes it.**

---

## PROPOSED — shared

**Named for the co-ordinating pass. This tab edits none of these.**

| # | file | change | why |
|---|---|---|---|
| **S1** | `src/app/globals.css` | ⛔ **STILL NOT DONE, AND IT IS BLOCKING A SECOND ROUND.** Add `--color-d-*-deep` for all twelve domain hues. `DOMAIN_HUE.*.deep` exists in `palette.ts:10-22`; `getComputedStyle(:root).getPropertyValue('--color-d-ds-deep')` returns **empty**. Round two named this and it did not land | 38 failing text instances on one route cannot be fixed with a token swap until it exists. SYSTEM-9 §② is unenforceable from CSS without it |
| **S2** | `src/app/globals.css` | ⛔ **STILL NOT DONE.** Define `--color-life-room`, or delete the reference at `page.tsx:127`. It computes to empty and a hardcoded `#f6efe6` has been this tab's second ground the whole time. **Worth grepping for other `var(--color-*-room, #…)` fallbacks silently winning on other tabs** | L9. A tab's ground is the one free variable and this one escaped the palette |
| **S3** | `src/components/draw.tsx:90-99` | `SpringNum`/`AnimateNumber` emits the full digit reel into SSR — **39 nodes at 34px** on each member page, ~20 glyphs for the value `2`. And `AnimateNumber` supports `trend` (`react-entry.d.ts:106`) which `SpringNum` does not expose | "At rest it is finished" reads as satisfied and is not. Every tab with a figure has this |
| **S4** | `src/app/globals.css` | `--color-brand` `#ff4d2e` with `#fff` on it is **3.31:1**. Every `Btn tone="brand"` in the product fails AA. **Founder-visible; flagging, not deciding** | 4 instances here, primary action colour platform-wide |
| **S5** | Motion UI install | `npx shadcn@latest add @motion/testimonials-stack` (`motion://ui/react/testimonials-stack`, components `CardStack` + `CarouselControls`). A tab agent may not run it | P3, the deck at <1000 |
| **S6** | `src/lib/social.ts` | A shared `mayIntroduceVia(introducee, introducer, asker)` helper. `consent.mayIntroduce` has three values and the product only ever tests `!== "nobody"`; `/network`, `/record` and `/inbox` all reason about the same relation | Round-2 B4/S8, still open. The rule is stated in four places and enforced in none |
| **S7** | `src/components/prim.tsx:109-137` | `Chip` is already pill and already takes `hue` correctly (`:132`). **Nothing on this tab uses it** — `LifeMatches.tsx:180` and `page.tsx:148,156` hand-roll a chip at `--r-xs` with a `solid` as text. Audit for hand-rolled chips across all 22 tabs | 145 off-grammar radii on one route, and the correct primitive being bypassed |
| **S8** | `ROUTES.md` / navigation | `/life/[handle]` is linked from two places product-wide (`app/inbox/page.tsx:134`, `app/record/[handle]/page.tsx:366`) and from neither with intent; the deck sends readers to `/record/{handle}` instead. A whole route is effectively orphaned | Lens 2 |
| **S9** | **process** | ⛔ **The round-2 fix pass on this tab closed 1 of 14 filed faults while the round-3 brief states all are closed.** Worth checking whether other tabs are in the same position before round four's grid is drawn — and worth a `walk` rule that greps the served Flight payload, not just the DOM, for anything a page claims to withhold | L1 and L2 both survived a fix whose commit message asserted they were gone, because the verification checked the rendered text and not the wire |
