# race — round 3

Tab: **The Race** · route `/race` · owns `src/app/race/page.tsx` (383 lines) · `src/lib/race.ts` (136 lines).
Driven at **1440×900** and **390×844** against the live server on `:3300`, all four boards plus `?w=1`,
via `node_modules/playwright` from `node -e`. Ten page loads, measured twice where a number looked wrong.
Probes and screenshots in the scratchpad.

⛔ **SOURCE AVAILABILITY, STATED FIRST.** refero answered every call — `refero_search_styles`,
`refero_search_screens` with `platform:"web"`, `refero_get_style`, `refero_get_screen_image` at `full` —
and every screen below was **opened as an image**, not judged from a title. **Motion+ is still only half
reachable and it is the same gap round two reported:** `mcp__motion-plus__search-motion-source` returns
the `motion://…` resource *links* and their MotionScores, but this session has **no `ReadMcpResourceTool`**
(`ToolSearch "select:ReadMcpResourceTool"` and `ToolSearch "read mcp resource uri"` both miss), so the
example source cannot be resolved. **I have not reconstructed a single line of it from a description.**
Every motion proposal below cites either the **installed package** —
`node_modules/motion-plus/dist/animate-view.d.ts` and `react-entry.d.ts:56-112`, quoted verbatim — or a
mechanism already sourced and running in this repo (`src/components/draw.tsx`). The URIs are named exactly
in REFERENCES so the co-ordinating pass can resolve them.

---

## ⛔ ROUND TWO'S FIXES, VERIFIED — AND THE ONE THAT ONLY HALF LANDED

Closed and confirmed closed, not re-filed: one ranking key (`keyOf`/`figOf`, `race.ts:68-90`); bands cut to
the 30 rows on the page (`page.tsx:60`); weighting scoped to Height (`page.tsx:54`); faces counting wearers
(`page.tsx:309`). The contrast sweep also landed — `--color-ink-4` no longer appears on this route and the
ME row, **round two's least legible row, now passes**: at 1440 `/race` reports **11 contrast failures out of
1,642 text-bearing elements**, and not one of them is a field row.

⚑ **BUT `figOf` AND `SpringNum` DISAGREE, SO `?w=1` STILL PRINTS A BAND HEADER THAT MATCHES NO ROW.**
Round two unified the *key*; it did not unify the *formatter*. `race.ts:88` rounds to one decimal, and
`page.tsx:279` renders the row through `SpringNum` with `decimals` defaulting to `0` (`draw.tsx:31`).
Measured on `/race?w=1`, reading `data-figure` off the DOM:

| band header, rendered | the rows directly beneath it, rendered |
|---|---|
| `46.8 · everyone here has exactly this many` | `47` |
| `37.3 — 35.5 · cut at a real gap` | `37`, `36` |
| `31.5 — 23 · cut at a real gap` | `32 32 29 28 26 26 25 23 23` |
| `18.8 — 13.5 · cut at a real gap` | `19 18 17 17 16 16 16 15 15 15 15 14 14 14 14` |

**Four of four headers print a number that appears nowhere below them** — round two's B2 exactly, arriving
by a different road. Same split at the doorway: `page.tsx:93` prints `87.1` for the Height way and the
field's first row prints `87` (`data-figure=87.1` vs `data-figure=87`, 1,213px apart on one screen). One
figure, one rendering — the rule has to bind the formatter, not just the key.

---

## MEASURED

### Page shape

| | `/race` | `?b=breadth` | `?b=flow` | `?b=chain` | `?w=1` |
|---|---|---|---|---|---|
| height @1440 | 3796 | 3856 | 3803 | 3970 | 3796 |
| height @390 | 5037 | 5060 | 4987 | 5216 | 5037 |
| field `<section>` | 2502 | 2501 | 2501 | 2501 | 2502 |
| right `<aside>` | **1036** | 1036 | 1036 | 1036 | 1036 |
| `<a>` in `<main>` | 38 | 46 | 44 | 44 | 38 |
| `<button>` / `<input>` in `<main>` | **0 / 0** | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| `title` attributes | 31 | **174** | 30 | 60 | 31 |
| console + page errors | **0** | 0 | 0 | 0 | 0 |

Field starts at y=1213 at 1440 (first rank at ≈1259) — **a third of the page before a position appears.**
At 390 the first rank is at **y=1389**, i.e. 1.6 full viewports of doorway first.

### The field renders half the population and offers no route to the rest

`page.tsx:58-59` `const FIELD = 30; const shown = list.slice(0, FIELD)`. The page's own figures, read off the
rendered DOM: **`60 people with a place`**, **`of 60 ranked`**, **30 `.race-row` elements**, and **no
pagination, no "show more", no `?from=`, no search — zero `<button>` and zero `<input>` inside `<main>`.**
Ranks 31–60 exist, are counted in the denominator on the same screen, and cannot be reached.

### Two of the four boards cannot tell their own rows apart

Displayed values, read from `data-figure` on all 30 rows:

| board | distinct values shown across 30 positions | the worst collision |
|---|---|---|
| height | 23 | `16` on 6 rows, `27` on 3 |
| height `?w=1` | 19 | `14` on 4, `15` on 4 |
| **breadth** | **6** | `7` on **12 consecutive rows**, `6` on 6, `8` on 6 |
| **chain** | **3** | `0` on **18 of 30 rows**, `1` on 10, `2` on 2 |

On breadth, **every one of the 30 rows shares its printed number with at least one other row.** What
actually orders them is `accepters` (`race.ts:97`, the tiebreak) — printed at **11.5px in `--color-oink-3`
at 4.14:1**, never named as an ordering key, never given a column.

On chain the loss is self-inflicted: `keyOf("chain")` is `landed*10 + carried` (`race.ts:72`) and `figOf`
already unpacks both — the band header renders `0 landed, 5 running` — but `val()` at `page.tsx:67` returns
only `e.landed`, so the row under that header renders **`0`**. The header is richer than the row it labels.

### The banding algorithm puts 57–77% of the field in one band

Band sizes, counted row by row against the rendered headers:

| board | band 1 | band 2 | band 3 | **band 4** |
|---|---|---|---|---|
| height | 1 | 2 | 1 | **23** |
| height `?w=1` | 1 | 2 | 9 | **15** |
| breadth | 1 | 2 | 6 | **18** |
| flow | 2 | 2 | 1 | **22** |
| chain | 1 | 8 | 1 | **17** |

`bands()` picks the three largest **absolute** gaps (`race.ts:110-111`). On a long-tailed distribution those
are always at the head, so it reliably produces three near-empty bands and one holding most of the page.
And five headers across the five URLs read **"everyone here has exactly this many"** above a band containing
**exactly one row** — `/race` does it twice (`55 ·`, `38 ·`).

### The evidence bar, measured mark by mark

`page.tsx:280-286`. Track **120px**, `--color-sunk` `#f2eeea`. Reading the two child spans' boxes:

- interval fill widths across the height board: **9.6px to 33.6px**; left offsets **80.4px to 108px**.
  **The leftmost 67% of every 120px track is empty on all 30 rows, at both widths.**
- the interval fill is `hue.solid` at `opacity: .4`. Composited: amber `.4` over `#f2eeea` = `rgb(241,207,153)`
  against `rgb(242,238,234)` → **1.29:1**. The score tick (`hue.solid`, 3px) → **1.87:1**. WCAG 1.4.11 asks
  3:1 of a graphical object.
- **the strapline directly under it (`page.tsx:294`) reads "Every position carries the width of its own
  evidence."** It is the tab's thesis sentence and it points at a 1.29:1 mark using an eighth of its rail.

### Contrast — 11 to 22 failures per board, and the interesting ones are structural

Computed by compositing each element's own background over its opaque ancestors, then compositing the text
colour over that. Re-derived by hand for every number below.

| element | file:line | measured | needs |
|---|---|---|---|
| **podium `1st`**, `#fff` on `hue.solid` amber, 20px/800 | `page.tsx:128` | **2.15:1** | 3 |
| **`Ravi Subramanian`** — Iron `#46536b` on the dark room `#160c27` | `page.tsx:125·151·174·201` | **2.43:1** | 4.5 |
| the same Iron on white (the field) | `page.tsx:273` | 7.75:1 ✓ | |
| `Gold` `#b08514` on white | `page.tsx:315` | **3.38:1** | 4.5 |
| `Verdigris` `#0e8f6f` on white / on `--color-sunk` | `page.tsx:273·315` | **4.06 / 3.51** | 4.5 |
| empty matrix cell, `rgba(255,255,255,.05)` on the room | `page.tsx:157` | **1.12:1** | 3 |
| hollow chain rung, `rgba(255,255,255,.28)` outline on the room | `page.tsx:209` | **2.45:1** | 3 |
| filled chain rung, umber `#8a5a2b` on the room | `page.tsx:208` | 3.21:1 | 3 |
| `read from the record, live`, `rgba(255,255,255,.78)` on amber | `Doorway.tsx` (shared) | **1.82:1** | 4.5 |
| `--color-oink-3` `rgb(125,112,149)` on the room, ×30–44 per board | shared | **4.14:1** | 4.5 |

⛔ **Read the Iron row twice.** `--color-oink` is `#fdfbff` — ~17:1 on the dark room. A member with no face
gets 17:1; a member who has reached Iron gets **2.43:1**. **Earning a face makes your name roughly seven
times harder to read in the doorway.** Visible in the 1440 breadth screenshot: "Ravi Subramanian" and
"Kasper Mikkelsen" are dimmer than "Oscar Bergström", who has no face at all.

### Interaction, read out of the DOM

- **Hover**: `.race-row` goes to `matrix(1,0,0,1,0,-3)` — `translateY(-3px)`, `globals.css:256`. No background
  change, no content change, **identical on all 30 rows and on most of the product**. ⚑ *A first probe read
  `transform: none` after `mouse.move`; re-run with `locator.hover()` it is -3px. The first reading was a
  harness artefact and is not filed.*
- **Click**: every one of the 30 rows resolves to `/record/{handle}` and nothing else. There is no other
  destination anywhere on the tab.
- **Keyboard**: **15 Tab presses** from page load before focus enters the field — 11 through the shared rail
  and topbar, then the four board ways. Focus ring is `rgb(255,77,46) solid 3px`, offset 2px. ✓
- **Touch**: on breadth, **144 of the 174 affordances are `title` attributes** (12 rows × 12 cells) and
  `title` does not exist on touch. That is the only route to a domain's name.

### At rest

Under `prefers-reduced-motion: reduce`, at `domcontentloaded`, **8 elements in `<main>` render at
`opacity: 0` with `transform: translateY(10px)`** — the H1 `Four boards. Four quantities.`, the `fact` line,
the three state figures and the four ways. All resolve within 3s. **`reduce` does not suppress it: the count
is 8 either way.** This is the shared `Doorway`, so it goes to the shared pass, but the Race's headline is
invisible at first paint and standing rule 1 does not make an exception for a shared component.

### Radii

`9999px` ×99–119, `14px` ×33, `20px` ×4, `20px 20px 0 0` ×3, `10px` ×3 (×**147** on breadth), `40px` ×1 —
all tokens. Non-tokens: **`3px` ×30 on `?b=chain`** (`page.tsx:207`) and `1.5px` ×2 (shared Shell, not
Race-owned). `box-shadow` count **0** on every board. ✓

---

## BROKEN

### New in round three

**R1 · `/race?b=<anything>` returns HTTP 500.** `page.tsx:43` `const meta = BOARDS.find(b => b.id === which)!`
— a non-null assertion on an unvalidated URL parameter. Reproduce: `curl -s -o /dev/null -w '%{http_code}'
'http://localhost:3300/race?b=bogus'` → **500**. So do `?b=` (empty) and `?b=HEIGHT` (case). `dev.log`:
`⨯ TypeError: Cannot read properties of undefined (reading 'hue') at Race (src/app/race/page.tsx:44:20)`.
A typed URL, a stale bookmark or a link with a trailing `?b=` crashes the route. `/race?w=0` is fine (200).
**Fix is two lines and it is the first thing on this list.**

**R2 · Half the ranked population is counted and unreachable.** `page.tsx:58` `FIELD = 30`. The page prints
`60 people with a place` and `of 60 ranked` on the same screen as 30 rows, and has **no control of any kind**
to reach 31–60 — zero `<button>`, zero `<input>`, no pagination, no anchor. A member ranked 38th is told
`38th of 60` by the aside and then shown thirty strangers, none of them her. Round two closed the *band*
half of this contradiction by shrinking the claim to 30; the population half is still open and is now the
larger one.

**R3 · The chain board displays a projection of its own sort key that loses 27 of 30 distinctions.**
`page.tsx:67` `which === "chain" ? e.landed`, against `keyOf` = `landed*10 + carried` (`race.ts:72`).
Reproduce `/race?b=chain`: ranks **13 through 30 all render `0`** — eighteen identical rows — ordered by a
quantity the row never shows, under a band header (`0 landed, 5 running`) that *does* show it. The doorway's
own ladder 1,100px above shows `of 5 carried`. Three renderings of one fact on one screen, and the field has
the worst of them.

**R4 · The breadth board's ordering key is invisible and its displayed key is flat.** `/race?b=breadth`:
6 distinct values over 30 positions, `7` on twelve consecutive rows. Within every group the order is
`accepters` (`race.ts:97`), rendered at 11.5px / 4.14:1 as `24 accepted` with no column, no header and no
indication it is doing the sorting. A reader cannot answer "why is this person above that one" anywhere on
the board.

**R5 · The banding puts 57–77% of every field in one band and calls the cuts "a real gap in the
distribution".** `race.ts:110-111` sorts by absolute gap. Measured band sizes above: `1 2 1 23`,
`1 2 6 18`, `2 2 1 22`, `1 8 1 17`. A band of 23 rows spanning `33 — 15` is not a cut, it is the rest of the
page. **And five headers say "everyone here has exactly this many" over a band of one row** (`page.tsx:259`),
which is a plural sentence about one person.

**R6 · The podium's winner is the least legible glyph on the tab.** `page.tsx:127-128`: `1st` in `#fff` at
20px/800 on `background: hue.solid`. Amber `#f0a020` → **2.15:1**. `--color-ink` on the same amber measures
**8.4:1**. The one mark on the page that celebrates first place is the one nobody can read.

**R7 · A face makes a name harder to read.** `page.tsx:125, 151, 174, 201` write `e.face.ink` as **text
colour on the dark doorway room**. Iron `#46536b` on `#160c27` = **2.43:1**; a faceless member's name is
`--color-oink` at ~17:1. This is `SYSTEM-9` §② — *`solid` fills, `deep` writes* — broken in a place the rule
does not yet name: the face inks have no `deep` variant at all (`globals.css:87-89`), so there is nothing
correct to write with.

**R8 · `title` is the whole affordance layer of the breadth board, and it does not exist on touch.**
`page.tsx:155`: 144 `title` attributes, one per matrix cell, carrying the only copy of each domain's name.
At 390 the matrix clips to four of twelve columns *and* the titles are unreachable — so the board about
**how many separate fields** shows four fields, names none of them, and prints `11` for the same member in
the field below.

**R9 · The matrix and the field are two different populations on one board.** `page.tsx:146`
`list.slice(0, 12)` in the doorway; `page.tsx:240` `shown` = 30 in the field. The matrix carries no rank
numbers, so nothing says its twelve rows are the top twelve of the sixty, and a reader who finds themselves
in the field cannot find themselves in the matrix.

**R10 · The empty cell is the information and it is at 1.12:1.** `page.tsx:157`
`rgba(255,255,255,.05)` on the room. Composited: `rgb(34,24,50)` against `rgb(22,12,39)` → **1.12:1**. On a
breadth board the *hole* is the whole claim; in the rendered screenshot an empty cell is indistinguishable
from the 5px gap beside it. Same family: the hollow chain rung at **2.45:1** (`page.tsx:209`) is the mark
that says *this project has not landed*, which is the uncomfortable truth the comment at `page.tsx:187-191`
says the ladder exists to tell.

**R11 · The one control on the tab does not say what it does, and it moves 17 of the 30 rows.**
`page.tsx:232-235`: the chip reads `Discount repeat clients on/off`; the mechanism (`the k-th job for the
same client counts for 1/k`) is in a `title`, which does not exist on touch. Measured by diffing the two
rendered orders: **17 of the top 30 rows change occupant**, `Jonas Reinhardt` falls **22 → 27**,
`Nine Bridges Research` falls **20 → 24**, `Meera Pillai` rises **23 → 20**. The page announces none of it —
no delta, no direction, no count — and the reorder arrives as a full server navigation.

### Filed in round two, verified still live — one line each, not re-argued

| round two | verified now |
|---|---|
| B4 · one figure, two renderings on `?w=1` | doorway `87.1` vs field `87`; and now four band headers vs their rows (see above) |
| B7 · `"Nobody has reached Gold."` hardcoded | `page.tsx:329`, sitting directly under the panel that computes `Gold · 0 wear it` |
| B9 · chain rows spill | `.flow-row` `scrollWidth 1233 / clientWidth 1224` at 1440 and `331 / 322` at 390, on all ten rows |
| B10 · matrix clipped with no affordance | `.noscroll` `scrollWidth 610 / clientWidth 322` at 390; 4 of 12 columns |
| B11 · strapline outlives the column | `hide-md` removes the evidence bar below 820px (`page.tsx:379`); the sentence stays (`:294`) |
| B12 · right column stops | `aside` computed `position: static`, 1036px beside a 2502px field — **1,466px, 59% of the field, scrolls past empty paper** |
| B13 · the dial is not "on this board" | `aria-label` reads `Standing 92 of 100, 90% interval 84 to 98` — byte-identical on all five URLs, under a heading that says otherwise |
| B14 · dead imports | `page.tsx:7,9,13,14` still import `Btn, Refusal, Empty, MemberName, Seal, Money, Columns, StackBar, Area, STATE_HUE, compact, Shelf` unused |
| B15 · the unranked are three anonymous dots | `page.tsx:345`, no name, no link, no hover, no tap |
| B16 · `3px` rungs | 30 per render on `?b=chain` |
| B0/S1 · `returned` counts as a failure in the Beta posterior | `seed.ts:958` `isFailure = state === "disputed" \|\| state === "returned"` — unchanged. See PROPOSED — shared. |

⛔ **And the one that got worse by being half-fixed: at 390 the "You, on this board" panel is at y=4689 on a
5,037px page** — 93% down, **2,448px below your own row** at y=2241. On a phone, the answer to *where am I*
is the last thing on the tab.

---

## PROPOSED — what The Race should BECOME

> **The thesis.** The Race is a *display* and it should be an *instrument*. Thirty rows, one chip, one
> destination, no time, no gap, no route to half the population. A stranger looking at it learns who is
> first. A member looking at it learns nothing they can act on. Everything below turns the read into a
> reading — a board you can aim at.

### P1 · Validate the parameter. Two lines, and it closes R1.

```tsx
const asked = one(sp, "b");
const meta  = BOARDS.find((b) => b.id === asked) ?? BOARDS[0];
const which = meta.id;
/* ⛔ ROUND THREE · `BOARDS.find(...)!` 500'd on any ?b= the product did not
   write itself — a typo, a trailing ?b=, a stale bookmark. A board that does
   not exist is not an error state, it is Height. */
```

### P2 · One formatter, or the figure disagrees with itself again.

`figOf` becomes the only thing that renders a board quantity, in the band header, in the row **and** in the
doorway way — and the row stops going through `SpringNum`'s default rounding:

```tsx
// race.ts — figOf already exists; export the decimals it implies
export const decimalsOf = (id: BoardId, weighted = false) =>
  id === "height" && weighted ? 1 : 0;

// page.tsx:279
<SpringNum value={val(e)} decimals={decimalsOf(which, weighting)}
  prefix={which === "flow" ? "£" : undefined} compact={which === "flow"}
  size={20} weight={800} display />
```
and `page.tsx:93` reads `figOf("height")(lead.weightedHeight)` instead of its own `.toFixed(1)`.
**The rule to carry to the shared pass: one key AND one formatter per board. Round two fixed the first half
and the second half produced the same fault.**

### P3 · The field becomes the population. Take **Kraken Markets**' instrument row.

`refero_search_screens` → screen `692dc0f8-854f-4e61-b520-e0784704fbb0` (`trade.kraken.com/markets`),
**image opened at `full`**. It is the furthest thing in the corpus from thirty 66px paper cards, and it is a
real product solving exactly the Race's problem: a ranked population too large for one screen, with a
per-row delta and a personal mark. What it does, verbatim from the opened screen:

- a `#` column at the far left — the rank as a bare monospace ordinal, no avatar, no card;
- a **★ column** — a *personal* mark on a *global* list, second from the left;
- **`Change` and `Change %` as two separate columns**, red/green, immediately right of the value — the
  absolute move and the relative move, never merged;
- a sort caret on the sorted column header, every header sortable;
- **`1 2 3 4 5 6 7 8 9 10 next`** centred under the table — the route to the rest;
- a two-control filter row above it (`Filter [Assets ▾] [Quotes ▾]`);
- alternating row tint instead of a container per row; right-aligned numerics; a live ticker strip carrying
  the same data in motion above the header.

And screen `fdf7f7d0-08e6-4eb0-aad6-4a47b04d47d4` (**The Athletic**, Tottenham stats, **opened**) supplies
the discipline that matters more: **it splits one population into two tables — Goalkeepers and Outfield —
because the same columns do not mean the same thing for both.** That is the Race's four boards, and today
they are one row shape with a different number in it.

**TAKEN:** the `#`-first row with no card; the two-delta pair; the sortable header row as the tab's missing
control layer; the page control; the per-role column set. **NOT TAKEN:** Kraken's dark canvas, its
red/green (Pantara's Confirm green means one thing and one thing only, `SYSTEM-9` §②), its 0px radius, its
row density. Ground stays `--color-paper`; rows keep `--r-sm` only where a row is still a container.

```tsx
/* the field, per board, with the key it actually sorts on given a column */
const COLUMNS: Record<BoardId, { key: string; head: string; cell: (e: Entry) => string }[]> = {
  height:  [{ key: "fig", head: "confirmed", cell: e => figOf("height")(e.height) },
            { key: "wit", head: "who confirmed", cell: e => String(e.accepters) }],
  breadth: [{ key: "fig", head: "fields", cell: e => String(e.breadth) },
            { key: "wit", head: "who confirmed", cell: e => String(e.accepters) }],  /* ⛔ R4: the tiebreak gets a column */
  flow:    [{ key: "fig", head: "settled", cell: e => figOf("flow")(e.flow) }],
  chain:   [{ key: "fig", head: "landed", cell: e => String(e.landed) },
            { key: "run", head: "still running", cell: e => String(e.carried - e.landed) }], /* ⛔ R3 */
};
```
Header cells take `mono`'s label treatment (below): `--font-mono`, 10.5px, `letter-spacing: .12em`,
uppercase, `--color-ink-2`, a `1px` bottom rule. A header is a link that re-sorts, so the tab gains its
first real controls.

### P4 · The composition. Take **mono** — `refero_get_style 4b3c372c-aff6-4608-bafb-1dde853c4805`, retrieved in full.

Round two took `19-86`'s ruled ledger and its monument figure; that stands. **`mono` supplies the layer
round two did not reach — the instrument layer — and its rules are quoted:**

> *"Structure layouts using visible grid lines or strong horizontal/vertical divisions rather than relying
> on card elevation or soft shadows."*
> *"Use thin (1px) Ink Black borders as the primary visual cue for interactive elements and content
> divisions."*
> *"Apply positive letter-spacing (0.1em or 0.2em) … for navigation, tags, and small labels to distinguish
> them from body text."*
> *"Emphasize content hierarchy through variations in font-family, weight, and letter-spacing rather than
> relying on color or large size differences."*
> *"Do not design buttons with solid background fills; all buttons should be ghosted or outlined."*

**TAKEN:** hierarchy by face, weight and tracking rather than by another colour — which is precisely what the
Race needs, because it already spends its one free variable on the board's ground; the 1px rule as the
division between rows, replacing thirty `--color-surface` cards; positive tracking on the header row and the
band markers so a label can never be mistaken for data; ghosted controls, so the new sort/filter row does not
compete with `hue.solid`.
**NOT TAKEN:** its 0px radius (Pantara's radius grammar binds and is machine-checked by `walk` rule 16); its
monochrome-only rule (the twelve domain hues are this product's signature); Impact / Bebas Neue / Roboto
Thin (three faces, no fourth); its 43px display ceiling.

### P5 · The gap. It is the column every real classification board leads on and this one has none.

Between adjacent rows the Race already holds everything needed and prints nothing. In the 9px gutter at
`page.tsx:239`, a hairline rule carrying the gap **in the board's own units**, and on the two gutters either
side of your own row, the gap as a sentence:

```tsx
/* ⛔ THE GAP IS DENOMINATED IN OTHER PEOPLE'S TICKS, WHICH IS THE ONLY HONEST
   WAY TO SAY IT ON THIS PRODUCT: "four more people must tick your work". */
const gap = keyOf(which, weighting)(shown[i - 1]) - keyOf(which, weighting)(e);
…
{e.handle === ME && above && (
  <span className="fig gap-line">
    {figOf(which)(gap)} behind {above.name} — {gapSentence(which, gap)}
  </span>
)}
```
with `gapSentence` reading, per board: `"four more deliveries somebody else ticks"` ·
`"one field you have not been confirmed in"` · `"£312k that has to actually release"` ·
`"one project that has to finish, not just your part of it"`.

### P6 · The evidence bar is replaced, not rescaled. See SIGNATURE.

It is 1.29:1 using 13–28% of a 120px rail, thirty times. Rescaling it to the field's own floor and ceiling
(round two's P5) makes it wider; it does not make it *mean* more, and it does not fix the 1.29:1, because the
problem is a `.4` wash rather than an axis. The witness skyline below replaces it with ink, on the same
120px, and says something no other surface in the product says.

### P7 · The right column follows, and it is the only place you are.

```tsx
<aside style={{ display: "grid", gap: 16, alignContent: "start",
  position: "sticky", top: "calc(var(--topbar) + 14px)" }}>
```
Below 1040px the grid is already one column (`page.tsx:378`) so sticky is inert there and needs no guard.
**At 390 that is not enough** — the aside sits at y=4689 of 5037. At 390 the `You, on this board` panel moves
**above** the field, and the field opens **anchored on you**: rows `meRank-4 … meRank+4` first, with
`↑ 9 above` and `↓ 47 below` as the two controls that expand it. Source: screen
`d16e778b-df24-4aa0-9df1-eca6b6fb32a4` (**Brilliant**, "Lithium League", opened in round two and re-read) —
the leaderboard anchored on the reader with the threshold drawn *through* the list rather than parked in a
sidebar. That single change turns R2 and B12 and the 2,448px into one fix.

### P8 · Copy, per `SYSTEM-9` §⑤

- `"everyone here has exactly this many"` over one row → `figOf(v)` alone, with `· one member` as the
  denominator. §⑤-3.
- `"cut at a real gap in the distribution"` over 23 of 30 rows → cut at quantiles, or say the truth:
  `"and 22 more between here and 15"`. §⑤-2.
- `page.tsx:329` `"Nobody has reached Gold."` → derive it, it is already computed two lines above:
  `{FACE_LADDER.filter(f => all.some(e => e.face?.name === f.name)).at(-1)?.name ?? "Nobody"} is the highest face anybody wears.`
- `"Discount repeat clients on"` → the mechanism plus the measured consequence, on the chip itself, not in a
  `title`: **`The 11th job for the same client counts 1/11 · moves 17 of these 30`**.
- `page.tsx:354` the `What no board reads` list is a hand-typed array and it will drift the way the faces
  count drifted. Derive it from the event vocabulary: the panel becomes a proof rather than a promise.

### P9 · Mobile keeps what the page claims

- `page.tsx:379` deletes `.hide-md` — **and the strapline that describes it survives**. Under 820px the
  witness skyline becomes a full-width 4px strip beneath the name, still drawn, still true. **Nothing the
  tab's own sentence claims may be removed by a media query.**
- the ten doorway `.flow-row` links are **26px tall at 390** (`walk` rule 5 asks 32) → `min-height: 44px`.
  The twelve breadth matrix name links are **28px** → same.
- the matrix stops being a 560px grid in a 322px well. Twelve domains, twelve cells, **wrapped 4×3 per
  member** — no horizontal scroll exists, so no `noscroll` is needed and `page.tsx:140` loses the class that
  hides the fact that it is clipping.
- **empty cells become a `1px` outline in `color-mix(in srgb, var(--color-oink) 30%, transparent)`** and the
  hollow rung the same. On a breadth board the hole is the claim, and at 1.12:1 it is currently the least
  visible thing on the board.
- every `title` on a matrix cell becomes a visible two-letter label plus a legend under the matrix, because
  144 of the board's 174 affordances currently do not exist on the device where it is most broken.

### P10 · The board switch stops being a page load. Sourced from the installed package.

`motion-plus/dist/animate-view.d.ts` is present and **imported by nothing in this repo**. Its real props,
quoted from the installed file:

```ts
interface AnimateViewProps {
  transition?: Transition;
  enter?: TargetAndTransition | ((types: string[]) => TargetAndTransition);
  exit?:  TargetAndTransition | ((types: string[]) => TargetAndTransition);
  share?: TargetAndTransition | ((types: string[]) => TargetAndTransition);
  update?: TargetAndTransition | ((types: string[]) => TargetAndTransition);
  name?: string;
}
```
`share` is exactly the case the Race has and has never used: the same member's row present in the old sort
and the new one. Wrap the field, key each row by `handle`, `share` at `ui` (0.26s, `motion.theme.ts`), and
drive each figure with the `Trend` contract, quoted verbatim from
`node_modules/motion-plus/dist/react-entry.d.ts:56-112`:

```tsx
/* MOTION SOURCE · motion-plus `AnimateNumber` + `Trend`, quoted from the
   INSTALLED package at node_modules/motion-plus/dist/react-entry.d.ts:56-112 —
   "A function receives (oldValue, newValue) and should return a number
   indicating the direction". The direction IS the information: a position that
   rose spins its digits up, one that fell spins down. Reversed under reduced
   motion it is a straight set, which is correct.
   ⚑ The example this belongs to is motion://examples/react/animate-view-reorder
   (MotionScore B) and it could NOT be resolved in this session — no
   ReadMcpResourceTool. Nothing here is reconstructed from its description. */
<AnimateNumber trend={(old, val) => Math.sign(val - old)}
  transition={reduced ? { duration: 0 } : MOTION.lively}>{value}</AnimateNumber>
```
Bounded per `SYSTEM-9` §④-3: **only the rows whose index changed animate — a measured 17 on `?w=1`, never
thirty.** At rest every row is at its true position and every figure at its true value, server-rendered.

---

## SIGNATURE

# ⛔ THE WITNESS SKYLINE — one per row, on all four boards, nowhere else in the product.

`SYSTEM-9` §③-4 still names *"the Race's rung ladder"*. It should not: the ladder renders on one board of
four, at a non-token `3px`, and the flow river is the same grid with a different fill — two of the four
"shapes" are one shape. And round two's proposed replacement, the accepter comb, drew the **credible
interval** — a derived statistic. This draws the **people**.

**Replace the 120px evidence track (`page.tsx:280-286`) with a skyline of the member's own counterparties.**
`STANDING_LOG` already carries `counterparty`, `k`, `weight` and `at` on every event
(`types.ts:347-357`, built at `seed.ts:949-967`). Group a member's completions by counterparty:

- **one column per distinct person who accepted their work.** Column *count* is how many people vouched.
- **column height is how many that one person accepted.** Height is how deep any single relationship went.
- columns in `hue.solid` on `--color-sunk`, **full ink, no `.4` wash** — which alone takes the mark from
  1.29:1 to the hue's own contrast.
- bounded at 24 columns plus one wider terminal column carrying `+N`, per `SYSTEM-9` §④-3.

**What it says, and why only this tab can say it.** A wide flat skyline is fifty-seven people each saying yes
once. A single tall spike is one client saying yes fifty-seven times. Measured on the live data: Kasper —
**143 confirmed across 57 accepters** (mean 2.5, a broad skyline with a few towers); rank 30 Priya —
**15 across 13** (mean 1.15, essentially flat); and `Nine Bridges Research` falls **20 → 24** under the
weighting, which is the shape of a concentrated record made visible. **A member cannot draw a single column
of their own.**

**And it gives the tab's one existing control a referent.** Turn `?w=1` on and every column re-heights from
`k` to `1/k`: the towers collapse, the flat skylines barely move, and the 17 rows that reorder do so
*visibly because of the shape you are looking at*. Today the toggle is a word and a full page reload.

Drawn left-to-right on arrival by the `stroke-dashoffset` mechanism already sourced and running in this repo
at `draw.tsx:151-160` (the dial's arc, CSS form of `motion://docs/react/react-svg-animation`'s `pathLength`),
at `gentle`, **at full height at rest.** Composition from `19-86`'s hairline-rule-and-dot vocabulary
(round two's lock) and `mono`'s "1px rules as the primary division"; the accent-as-mark rule from Uniswap
Cup; the palette is Pantara's.

---

## TWO INVENTIONS — proposed for `INVENTED.md`

**I1 · VISUAL / MOTION — THE TOGGLE RE-WEIGHTS THE SKYLINE IN PLACE, AND EACH COLUMN'S DIRECTION IS THE
MESSAGE.**
*Bound to:* `?w=1` on the Height board, and to the skyline existing. Every column animates its own height
from `k` to `1/k` — down for a repeat client, unmoved for a single one — on `ui` (0.26s), with the row's
figure on `AnimateNumber trend` (`react-entry.d.ts:56-112`, quoted above) so a member who fell spins down.
One `useTime` driver (`motion://docs/react/react-use-time`) for all of them, never one per column.
*Why it is not decoration:* reversed, it would say the opposite — that repeat business raised you — and
that is the test in `SYSTEM-9` §④-2.
*Reverse how:* `useReducedMotion()` → `transition={{duration:0}}`, already the pattern at `draw.tsx:39-44`;
the skylines are at their true, post-weighting heights at rest either way. Bounded to the 17 rows that
actually move, measured, never 30.

**I2 · FUNCTIONAL — "WHO HAS NEVER TICKED YOU."**
The Race today ends at `/record/{handle}` and nothing else — 30 rows, one destination, no act. The gap to
the person above you is not really deliveries; **it is people.** So compute it as people:

> take the person one rank above you, take the set of distinct counterparties who have accepted *their*
> work (`APPROVALS.filter(a => a.by === "issuer" && a.counterparty === handle)`, already the basis of
> `acceptedBy` at `standing.ts:104-106`), subtract the set that has ever accepted *yours*, and intersect
> with the domains you are confirmed in (`domainsWorked`, `standing.ts:147-152`).

What comes back is a short list of **real, named issuers who buy this exact kind of work and have never
worked with you.** Rendered under your own row, three at a time, each linking to their record and to their
open bricks in the Market.

*Why it belongs on this tab and nowhere else:* it is the only surface that puts you next to somebody
comparable, and it is derived entirely from other people's ticks — **nothing in it can be manufactured by
the member it is shown to**, which is the rule the whole tab is built on.
*Reverse how:* it carries **no notification, no streak and no outreach action** — it is a read, and the act
belongs to the Market. Cap at three. If the set is empty the panel states the refusal in the product's voice
and names its own clause: *"Everyone who has confirmed Bea Whitmore has also confirmed you. The gap is
volume, not reach."* — `SYSTEM-9` §⑤-4.

---

## PROPOSED — shared

**S1 · A `solid` fill needs a named ink, and five tabs are guessing.** `Hue` (`palette.ts:7`) carries
`solid`, `room`, `deep` — and nothing for text **on** a solid. The Race writes `#fff` on amber
(`page.tsx:128`, **2.15:1**); `--color-ink` on the same amber is **8.4:1**. But Navy `#27408b` inverts it
(ink 1.89:1, white 9.6:1). **Propose `onSolid` on `Hue`, computed once per hue as whichever of
`--color-ink` / `--color-oink` wins**, and a sweep of every `#fff`-on-`hue.solid` in the product.
`SYSTEM-9` §② gains one clause: *`solid` fills, `deep` writes on `room`, and `onSolid` writes on `solid`.*

**S2 · The face inks have no `deep`, so there is nothing correct to write a face with on a dark ground.**
`globals.css:87-89` defines `--color-iron #46536b`, `--color-verdigris #0e8f6f`, `--color-gold #b08514` —
one value each. Measured: Iron on the dark room **2.43:1**, Gold on white **3.38:1**, Verdigris on white
**4.06:1** and on `--color-sunk` **3.51:1**. **A face currently costs its holder legibility on two of the
three grounds it is used on.** Two options, decide once: add `-deep` and `-oink` variants, or — better, and
already the system — **a face never writes a name; it fills a 3px mark beside it**, and the name stays
`--color-ink` / `--color-oink`. The second needs no new tokens and obeys §② as written. This affects
`/record`, `/network`, `/wire` and `/societies` as well as here.

**S3 · The Doorway's arrival animation ignores `prefers-reduced-motion`.** Measured at `domcontentloaded`,
**8 elements in `<main>` at `opacity: 0` / `translateY(10px)`** — the H1 among them — with the count
identical under `reducedMotion: 'reduce'` and `'no-preference'`. They resolve within 3s, so this is a
first-paint state rather than a permanent one, but standing rule 1 makes no exception and the `reduce`
half is simply a bug. `Doorway.tsx`, and it is on every tab that uses it.

**S4 · `read from the record, live` is still 1.82:1** on the Race's amber (`rgba(255,255,255,.78)` on
`hue.solid`), and `shape="doctrine"` is shared by `/race`, `/consensus`, `/seo`, `/trust`, `/premium`.
Round two filed it; it is unchanged. S1 resolves it.

**S5 · `--color-oink-3` lands at 4.14:1 on the dark room, 30–44 times per board.** `rgb(125,112,149)` on
`rgb(22,12,39)` — the doorway's tertiary ink, carrying `57 accepted their work`, the twelve matrix column
heads and every `of N carried`. It is close enough that a two-step lift clears 4.5, and it is not
Race-owned.

**S6 · A tab's ground must be fixed, and the Race still moves it four ways.** `page.tsx:44`
`const hue = meta.hue`. `/race?b=breadth` wears the Inbox's violet; `?b=flow` wears Money's gold;
`?b=chain` wears the Workshop's umber — the hue `palette.ts:70` exists specifically so the Workshop is not
mistaken for anywhere else. This contradicts `SYSTEM-9` §③-1 and Album Colors' single-free-variable rule
head-on. Round two raised it as S4 and it is undecided. **My position, so the co-ordinating pass has one to
accept or reject: the Race is Amber throughout, and each board's difference is carried by its COLUMN SET
(P3) and its SHAPE, which is where a board's difference actually lives.** The four boards currently differ
in ground and in doorway shape and in nothing else — the 2,502px field is byte-identical in structure on all
four.

**S7 · `returned` must stop moving the Beta posterior, or the Race must stop calling standing evidence.**
Unchanged from round two: `seed.ts:958` treats `disputed` and `returned` identically. `disputed` is two
parties disagreeing. `returned` is one party handing work back (`WorkActs.tsx:33`), and it moves `beta`
(`standing.ts:100`), the score, and the interval — the three numbers this tab prints on all 30 rows and in
its dial, under the sentence *"Every position carries the width of its own evidence."* **It is the one place
in the product where a self-produced act moves a figure on a surface whose stated rule forbids it.**

**S8 · Two shared primitives this tab needs and does not have.** (a) `<Skyline>` — counterparty columns on a
supplied cap, which `/record` and `/network` want for the same reason; (b) a page control, because the Race
is not the only surface that `.slice(0, N)`s a population it has already counted.

**S9 · Motion UI section requested (a tab agent may not run `shadcn add`).**
`npx shadcn@latest add @motion/stats-live-panel` → `motion://ui/react/stats-live-panel`, for its path-drawn
sparkline and trend delta. Please restyle to Pantara on arrival and tell this tab where it lands;
`components/draw.tsx` is the right home.

**S10 · `walk` should hold two rules this round produced.** (a) **no route in the product may 500 on an
unrecognised query parameter** — R1 was found by four `curl`s and nothing in the suite looks for it;
(b) **a rendered figure and the header that labels it must agree**, which is the fault round two fixed at
the key and that came straight back at the formatter.

---

## REFERENCES

### refero — opened, not skimmed

| id | what it supplied | what was REJECTED and why |
|---|---|---|
| **screen `692dc0f8-854f-4e61-b520-e0784704fbb0`** · Kraken Markets — **image opened at `full`** | **P3, the instrument layer.** `#`-first bare ordinal, a ★ personal mark on a global list, `Change` + `Change %` as two columns, sortable headers with a caret, `1…10 next` page control, two-control filter row, alternating tint instead of a card per row, live ticker above the header. The furthest reference in the corpus from thirty paper cards, and a real product solving the Race's exact problem. | its dark canvas; its red/green (**Confirm green means both parties ticked and nothing else**, `SYSTEM-9` §②); 0px radius; its 8px row density. |
| **screen `fdf7f7d0-08e6-4eb0-aad6-4a47b04d47d4`** · The Athletic, Tottenham stats — **image opened at `full`** | **P3's per-board column sets.** Fourteen monospace columns, every header sortable, and — the load-bearing detail — **two separate tables for Goalkeepers and Outfield because the same columns do not mean the same thing for both.** 28 rows and no page control, because 28 *is* the population. | its black chrome and dark footer; its photography; its story rail. |
| **style `4b3c372c-aff6-4608-bafb-1dde853c4805`** · **mono** — full style retrieved | **P4, the composition.** 1px rules as the primary division instead of card elevation; hierarchy by family/weight/tracking rather than by colour; `0.1em–0.2em` positive tracking on small labels so a label is never mistaken for data; ghosted/outlined controls; 8px element gap / 20px card padding. | **0px radius** (the radius grammar binds, `walk` rule 16); its monochrome-only rule (the twelve hues are this product's signature); Impact / Bebas Neue Pro / Roboto Thin (three faces, no fourth); its 43px display ceiling. |
| **screen `d16e778b-df24-4aa0-9df1-eca6b6fb32a4`** · Brilliant, "Lithium League" | **P7's mobile order.** The list *anchored on the reader*, with the threshold drawn through the rows rather than parked in a sidebar. Directly answers the 2,448px between your row and the panel about you. | its league/XP framing — there is no tier and no points currency in Pantara, and `What no board reads` strikes `your tier` out on purpose. |
| `7a8c99db-…` **19-86** · `46156b44-…` **Uniswap Cup** | round two's locks, carried forward unchanged: the ruled ledger and the monument figure; the accent spent only on leadership and connection. | re-stated, not re-derived. |
| `654d0238-…` Spotify · `99be9294-…` Album Colors | the platform's, via `SYSTEM-9` §①. Cited once, at **S6**: the Race's per-board ground change is the single-free-variable rule broken on one tab. | |

### Motion+ — ⛔ links returned, source NOT resolvable in this session

`mcp__motion-plus__search-motion-source` answered; there is **no `ReadMcpResourceTool`** here, so no
`motion://` URI could be read. **Nothing below is paraphrased from a description.** Every URI is named
exactly so the co-ordinating pass can resolve it.

| URI | what it is for here | status |
|---|---|---|
| `motion://examples/react/animate-view-reorder` (MotionScore B) | P10 — the board switch as a view change, rows sharing between two sorts | **link only.** Substituted by the installed contract `motion-plus/dist/animate-view.d.ts`, quoted verbatim above. Imported by nothing in this repo today. |
| `motion://examples/react/reorder-items` (MotionScore B) | the `layout` form of the same, if `AnimateView` proves too coarse | **link only.** |
| `motion://docs/react/react-animate-number` · `motion://examples/react/number-trend` | every figure on every row; direction carries the information | **link only.** The `Trend` type and its `(oldValue, newValue) => number` form are read from the installed `react-entry.d.ts:56-112`, not from the example. `AnimateNumber` is already live at `draw.tsx:88-99`. |
| `motion://docs/react/react-svg-animation` (`pathLength`) | the skyline's columns drawing on arrival | **in repo** — the CSS `stroke-dashoffset` form is running at `draw.tsx:151-160`. |
| `motion://docs/react/react-use-time` | one driver for all of I1's columns, never one per element | **link only.** `SYSTEM-9` §④ already names it. |
| `motion://docs/react/react-ticker` | the live strip above the header (Kraken's ticker row), if the co-ordinating pass wants it | **link only.** |
| `motion://ui/react/stats-live-panel` | the sparkline primitive — **needs `shadcn add`, which a tab agent may not run.** See S9. | **link only, requested.** |
| `motion.theme.ts:57-61` | `snap` 0.14 (header/sort), `ui` 0.26 (row travel, skyline re-weight), `gentle` 0.58 (board arrival), `lively` 0.24 (a figure the record moved) | **in repo.** |
