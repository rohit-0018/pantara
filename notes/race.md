# race — round 2

Tab: **The Race** · route `/race` · owns `src/app/race/page.tsx` (349 lines) · `src/lib/race.ts` (98 lines).
Read at 1440×900 and 390×844 on the live server, all four boards plus `?w=1`, via Playwright
(`node_modules/playwright` driven from `node -e`). Screenshots and measurements in the scratchpad.

⛔ **SOURCE AVAILABILITY, STATED PLAINLY BEFORE ANYTHING ELSE.** refero MCP answered every call
(`refero_search_styles`, `refero_search_screens` with `platform:"web"`, `refero_search_flows`,
`refero_get_screen_image` at `full`, `refero_get_style`) and the images below were opened. Style preview
images have no image tool, so I pulled them with `curl` from `images.refero.design` and opened the files —
noted per reference. **Motion+ is HALF reachable and this is the one thing to stop and say:**
`mcp__motion-plus__search-motion-source` returns the `motion://…` resource *links* and their metadata, but
**this session has no `ReadMcpResourceTool`** (`ToolSearch "select:ReadMcpResourceTool"` → *No matching
deferred tools found*), so `motion://` URIs cannot be resolved and I could not read the example source.
`WebFetch https://examples.motion.dev/react/number-trend` returns the page shell only — the source is
behind "View source"/Motion+ auth. **I did not reconstruct that source from the descriptions.** What I use
below instead is the *real installed package*: `node_modules/motion-plus/dist/react-entry.d.ts:55-108`, the
actual `AnimateNumber`/`Trend` contract shipped in this repo, quoted verbatim. Every motion proposal below
either cites that file or cites a mechanism already sourced and in use in `src/components/draw.tsx`.

---

## MEASURED

**Page shape.** `/race` 1440: `scrollHeight` 3796px. Doorway 1111px, field `<section>` 2502px, right
`<aside>` 1036px. First leaderboard row starts at y=1259 — **a third of the page before a rank appears.**
390: 5037px (height), 5060 (breadth), 4987 (flow), 5134 (chain). At 390 the first viewport (844px) is
doorway only: statement, three state figures, four board rows. **No board content at all above the fold on
a phone.**

**Board switch changes the tab's ground.** `page.tsx:44` `const hue = meta.hue`, fed to `Shell` at `:60` and
`Doorway` at `:68`. The four boards take `SURFACE_HUE.race` (TK Amber), `SURFACE_HUE.inbox` (FE Violet),
`SURFACE_HUE.money` (CP Gold), `SURFACE_HUE.make` (Umber). Measured: the top strip, the rail tile, the ME
row, the aside panel and the dial all change colour per board. `/race?b=breadth` is violet — the Inbox's
colour. `/race?b=flow` is gold — Money's. `/race?b=chain` is umber — the Workshop's, which `palette.ts:70`
explicitly says exists so the Workshop is not mistaken for anywhere else.

**Podium (height).** Three columns, `alignItems:end`, `minHeight:250`. Heights `(e.height/top[0].height)*170`
→ 170 / 100 / 85px. 144 / 85 / 72 confirmed. Ordinals `1st/2nd/3rd` printed inside the columns at 20px.
Under each: "57 / 47 / 43 accepted their work" at 11.5px `--color-oink-3`.

**Breadth matrix.** `190px repeat(12, 30px)` grid, gap 5, `minWidth:560`, 12 rows. 1440: fits, 12 columns
visible. **390: container is 560px wide inside a 322px well — `scrollWidth 610 / clientWidth 560` — and the
wrapper carries `className="noscroll"`, whose global rule is `.noscroll::-webkit-scrollbar{display:none}`
+ `scrollbar-width:none`. Four of twelve columns (PR SC FE TK) render. There is no scrollbar, no edge fade,
no arrow, nothing.** Column headers are the raw two-letter domain ids at 9.5px in `--color-oink-3`. Filled
cells are `DOMAIN_HUE[d].solid`; empty cells are `rgba(255,255,255,.05)` on `#160c27` — measured against the
ground they are a 3-unit lift, i.e. invisible.

**Flow "river" and chain "ladder" are the same object.** Both `page.tsx:152` and `:179` are
`display:grid; gridTemplateColumns:"200px minmax(0,1fr) Npx"; gap:14; className="flow-row"`, ten rows, an
avatar+name at left, a figure at right. The only difference is the middle cell's fill.

**Chain right column overflows on every row.** Track is 92px (`page.tsx:179`); the content —
`SpringNum` over `of N carried` at 10.5px — measures 101px. Reported by the probe as
`SPAN. sw=101 cw=92` at 1440 and `sw=89 cw=80` at 390, and it pushes `.flow-row` to `sw=1233 cw=1224` —
**a 9px horizontal spill inside the doorway on all ten chain rows at both widths.**

**Evidence bar.** `page.tsx:256-262`, 120px track, `--color-sunk`. Measured on live rows: interval `86–98`
renders as `left:86%; width:12%` → **14px of usable mark on a 120px track**, plus a 3px score tick. Every
observed standing across all four boards sits in 62–99, so **the leftmost 60% of every evidence bar is
permanently empty and all real variation is compressed into ~45px.** Thirty rows of it look identical.

**Evidence is deleted on mobile.** `page.tsx:345`: `@media (max-width:820px){ .hide-md{display:none!important} }`.
The strapline at `:270` — *"Every position carries the width of its own evidence."* — still renders under a
field that no longer carries any.

**Tap targets.** At 390, all ten flow rows and all ten chain rows are 26px tall `<a>` elements
(`{"t":"Tomas Lindqvist£5.6m","h":26,"w":322}` ×10). `walk` rule 5 is 32px.

**Right column stops following.** `.race-grid aside` computed `position:static`, height 1036px, beside a
2502px field. **1466px of the field — ranks ~14 to 30 — scroll past an entirely empty right-hand column.**
(The `aside` I first matched at 900px/sticky was the Shell's rail, not this one.)

**Contrast.** Per board, elements under 3.0:1 with opaque-resolved ground: height 77, breadth 74, chain 74,
flow 80. The two worst are the two strings that carry this tab's whole argument, both `--color-ink-4`
`rgb(184,177,189)`:
- `"22 accepted"` / `"57 accepted"` (`page.tsx:252`, 11.5px) — **2.09:1** on white, **1.71:1** on the ME row's
  `hue.room` ground on breadth, 1.73 on chain, 1.83 on flow, 1.85 on height.
- `"standing 89, 78–96"` (`page.tsx:261`, 10.5px) — same figures.
- Band captions `"cut at a real gap in the distribution"` (`page.tsx:236`, 12px) — **1.99:1**.
- Faces panel `"members"` / `"member"` (`page.tsx:289`, 11px) — **1.81:1**.
**Your own row is the least legible row on the page.**

**Radius audit.** `/race` renders `9999px`×108, `14px`×41, `10px`×4, `20px`×4, `20px 20px 0 0`×3 — all
tokens. Non-tokens: `3px` (the chain rungs, `page.tsx:189`, ×14 per row on `?b=chain`), `1.5px` ×2 and
`5px` ×1 (the latter is the `⌘K` `<kbd>` in the shared Ask box — not Race-owned). `box-shadow` count: **0**. ✓

**Links/controls.** 48 `<a>`, 2 `<button>`, 30 `.hoverable`, 40 `title` attributes. The only hover in the
whole tab is the shared `.hoverable:hover{transform:translateY(-3px)}` — no background change, no content
change, identical on all 30 rows. **Forty `title` attributes are the only route to the matrix's domain names
and the ladder's project names, and `title` does not exist on touch.**

**The zero-delivery rule HOLDS.** ✓ `race.ts:49` `.filter(e => e.height > 0)`; `race.ts:53`
`unranked() = ACTIVE.filter(m => standingOf(m.handle).delivered === 0)`. 59 ranked, 4 unranked. The unranked
are shown as four bare avatars with no rank, no ordinal, no "you were 4 away", no near miss anywhere on the
surface. Checked on all four boards.

---

## BROKEN

**B1 · `bands()` is computed on the wrong quantity on two of the four boards.** `src/lib/race.ts:72`
```ts
const key = (e: Entry) => id === "height" ? e.height : id === "breadth" ? e.breadth : e.flow;
```
`chain` falls through to `e.flow`, while `board("chain")` sorts on `e.landed*10 + e.carried` (`race.ts:62`).
So the chain board is cut at **money** gaps in an order defined by **projects**. Repro: `/race?b=chain`,
scroll to the field. Renders, verbatim:
`808835 — 2967325 · cut at a real gap in the distribution` (hi < lo, printed backwards),
`690950 — 5620040`, `2272510 — 3199960`. Seven-digit unformatted pound figures as band headers on a board
whose rows read `2`, `1`, `0`.

**B2 · The same function ignores the weighting toggle.** Same line: `id === "height" ? e.height`, never
`e.weightedHeight`, though `board("height", true)` sorts on `weightedHeight` (`race.ts:60`). Repro:
`/race?w=1`. Band header `55 · everyone here has exactly this many` sits above a row displaying **47**.
Header `42 · everyone here has exactly this many` sits above **37** and **35** — two different values, in a
band that claims they are equal. Header `34 — 39` is backwards. **On `?w=1`, every band header prints a
number that matches no row beneath it.**

**B3 · Band ranges describe rows that are not on the page.** `bands()` is called with the full 59-entry list
(`page.tsx:49`) and its `lo` is `key(last entry of the slice)` (`race.ts:85`), but the field renders
`list.slice(0, 30)` (`page.tsx:221`). Repro: `/race`, last band header reads `21 — 1`; the last visible row
is **15**. `/race?b=breadth` reads `6 — 1`, last visible is **6**. `/race?b=flow` reads `1464145 — 0`, last
visible is **£322k**.

**B4 · The weighted board contradicts itself twice on one screen.** Repro: `/race?w=1`.
- The podium reads `e.height` unconditionally (`page.tsx:101` `const h = (e.height / (top[0]?.height || 1)) * 170;`
  and `:107` `<SpringNum value={e.height} …/>`), so it shows **144 / 85 / 72** while the field directly
  below shows **88 / 62 / 56** for the same three people.
- The doorway's Height way shows `87.5` (`page.tsx:82`, `.toFixed(1)`); the field's first row shows `88`
  (`page.tsx:54` returns a decimal, `SpringNum` defaults `decimals = 0`, `draw.tsx:31`). Two renderings of
  one figure, 40px apart.
- Because the field rounds, members on 8.6 and 9.4 both print `9` while sitting in different positions.

**B5 · `?w=1` is a live URL parameter that does nothing on three of four boards.** `race.ts:57-63` uses
`weighted` only in the `height` branch. But `page.tsx:87` writes `&w=1` into all four board links, and the
chip at `page.tsx:212-217` renders only when `which === "height"`. Repro: turn the toggle on, click Breadth
→ `/race?b=breadth&w=1`, no chip, no effect, no way to tell it is on; click Height again and it is still on.
This is `walk` rule 13's fault class (a control that does nothing) wearing a URL instead of a `<button>`.

**B6 · The Earned-faces counts contradict the board.** `page.tsx:279`
```ts
const holders = all.filter((e) => e.height >= f.at).length;
```
is cumulative, but `earnedFace()` (`standing.ts:160-165`) gives each member exactly **one** face — the
highest. Repro: `/race`. The panel says **Iron · 2 members**. The field shows exactly **one** person wearing
Iron (Ravi Subramanian, 85); the other person over 75 is Kasper at 144, who wears Verdigris. Same for every
rung above the bottom one.

**B7 · A hardcoded claim about the data.** `page.tsx:295`: `"A face changes the ink on a name everywhere it
appears. Nobody has reached Gold."` — a sentence about the record, written as a constant, directly beneath a
panel that computes the same fact. It is true today and becomes a lie the moment somebody passes 200.

**B8 · The chain board's field column is a column of zeros.** `page.tsx:56`, `val()` returns `e.landed` for
chain. Repro: `/race?b=chain`. Ranks 13 through 30 — **eighteen of thirty rows** — display `0`, ordered by a
tiebreak (`e.carried`, `race.ts:62`) that is never shown. The doorway ladder right beside it *does* show the
denominator (`1 of 3 carried`); the field does not, which also fails `SYSTEM-9` §⑤-3.

**B9 · Every chain row spills 9px.** `page.tsx:179` gives the last track 92px; `page.tsx:197-200` puts a
`SpringNum` above `of {rec.carried} carried` in it, measuring 101px. `.flow-row` becomes 1233px inside a
1224px box at 1440, and 331 inside 322 at 390.

**B10 · The breadth matrix hides two thirds of itself on a phone with no affordance.** `page.tsx:121-122`:
`<div style={{overflowX:"auto"}} className="noscroll">` around a `minWidth:560` grid. At 390 four of twelve
domains render. The board whose entire subject is *how many separate fields*, on a phone, shows four fields
and gives no sign the other eight exist — while the field below prints `11` for the same member.

**B11 · The strapline outlives the thing it describes.** `page.tsx:345` deletes `.hide-md` below 820px;
`page.tsx:269-271` keeps *"Every position carries the width of its own evidence."* On every phone this tab
ships a sentence about a column it just removed.

**B12 · The right column stops at rank 13.** `page.tsx:274` `<aside style={{display:"grid", gap:16,
alignContent:"start"}}>` — static, 1036px, next to a 2502px field. This is verbatim the founder's own
LENS-1 example ("the Wire's right-hand column does not follow you down as you scroll") on a second surface.

**B13 · "You, on this board" is not on this board.** `page.tsx:336` `<Dial score={standingOf(ME).score} …/>`
renders **89** identically on all four boards under a heading that says otherwise. Only its tint changes.

**B14 · Twelve dead imports.** `page.tsx:4` `Shelf`; `:7` `Btn, Refusal, Empty, MemberName, Seal, Money`;
`:9` `Columns, StackBar, Area`; `:13` `STATE_HUE`; `:14` `compact` (the three later `compact` hits are JSX
prop names on `SpringNum`, not the `fmt` function). `Refusal` and `Empty` being imported and unused is the
interesting one: **this tab has no empty state and no refusal**, so a member with nothing gets a wall of
thirty strangers and no sentence saying what puts them on it.

**B15 · The unranked are four anonymous dots.** `page.tsx:311`
`{none.slice(0,5).map((m) => <Avatar key={m.handle} handle={m.handle} size={24} />)}` — no name, no title,
no link, nothing on hover, nothing on tap. The one panel about people with no record renders them as
decoration.

**B16 · `3px` is not a platform radius.** `page.tsx:189` `borderRadius: 3` on every chain rung (up to 140
per board render).

**B17 · The tab's headline strings are the tab's least legible strings.** `page.tsx:252` and `:261` at
2.09:1 on white and **1.71:1 on your own highlighted row**. See MEASURED.

---

## ⛔ B0 · THE RULE, AND THE ONE PLACE IT IS ALREADY BROKEN

The four **orderings** are clean. I traced every key to its source and every one is other-confirmed:
`height`/`weightedHeight` ← `STANDING_LOG` completions, built at `seed.ts:882-896` only from bricks with a
`verifiedAt`; `breadth` ← `domainsWorked()` `standing.ts:147-152`, `state === "verified" || "settled"`;
`flow` ← `settledTo()` `standing.ts:140-145`, `p.released`; `chain` ← `blockRecordOf()` `blocks.ts:244-265`,
gated on `isClosed = state === "settled" || "verified"` (`blocks.ts:22`); the tiebreak `accepters` ←
`APPROVALS.filter(a => a.by === "issuer")` (`standing.ts:104-106`). **No board's order can be moved by the
ranked member alone.** ✓

**But the figure this tab displays on every single row, and as its own dial, can be.** `seed.ts:890`:
```ts
const isFailure = b.state === "disputed" || b.state === "returned";
```
`disputed` is a two-party disagreement and belongs. **`returned` is not.** `WorkActs.tsx:33` states what
returning is: *"It returns to the market at the price it was posted at, and the row says you held it and
returned it."* One party decides it. It becomes a `failure` event, adds to `beta` at `standing.ts:100`,
lowers `mean` and therefore `score`, `lo` and `hi` at `standing.ts:108-110` — and the Race prints exactly
those three numbers on all 30 rows (`page.tsx:256-262`) and in the dial (`page.tsx:336`), labelled
*"Every position carries the width of its own evidence."*

**So: no board RANKS on a self-produced input, and the tab DISPLAYS one on every ranked row and calls it
evidence.** A member can walk their own bar leftwards with nobody else involved. The fix is not the Race's
file to make — `standing.ts` is shared — so it is queued under *PROPOSED — shared*, but it is a first-order
finding and the Race is where it shows.

Second-order, same family: `page.tsx:320` strikes through `"your tier"` and `"payment"` in the *What no
board reads* panel. `flow` is settled cash, which the member does not release — correct. But the panel's
own list is a hand-written array; it will drift from `race.ts` the way B6's count drifted from
`earnedFace()`. It should be derived, not typed.

---

## PROPOSED

### P1 — kill B1/B2/B3 in one function. `src/lib/race.ts:69-90`

`bands()` must take the same key the board sorted on, must format it the way the board formats it, and must
only describe rows that are rendered.

```ts
/* Derived bands. ⛔ THE KEY IS THE ONE THE BOARD SORTED ON, INCLUDING THE 1/k
   WEIGHTING, AND THE RANGE ONLY EVER DESCRIBES ROWS THAT ARE ON THE PAGE.
   Round two found three faults here at once: `chain` silently cut on flow,
   `?w=1` cut on unweighted height, and every last band claimed a floor that is
   twenty-nine rows below the last one drawn. */
export const bandKey = (id: BoardId, weighted = false) => (e: Entry) =>
  id === "height" ? (weighted ? e.weightedHeight : e.height)
  : id === "breadth" ? e.breadth
  : id === "chain" ? e.landed
  : e.flow;

export function bands(
  list: Entry[], id: BoardId, { weighted = false, shown = list.length, topN = 3, cuts = 3 } = {},
) {
  const key = bandKey(id, weighted);
  const tail = list.slice(topN, shown);                 /* ⛔ never past what renders */
  const gaps = tail.slice(0, -1).map((e, i) => ({ i: i + 1, gap: key(e) - key(tail[i + 1]) }))
    .filter((g) => g.gap > 0);                          /* a gap of zero is not a gap */
  const picked = gaps.sort((a, z) => z.gap - a.gap).slice(0, cuts).map((g) => g.i).sort((a, z) => a - z);
  const out: { from: number; to: number; lo: number; hi: number; tail: boolean }[] = [];
  let start = 0;
  for (const p of [...picked, tail.length]) {
    if (p <= start) continue;
    const slice = tail.slice(start, p);
    if (!slice.length) continue;
    out.push({
      from: topN + start, to: topN + p,
      hi: key(slice[0]), lo: key(slice[slice.length - 1]),
      tail: topN + p >= shown && shown < list.length,   /* this band runs off the page */
    });
    start = p;
  }
  return out;
}
```
Callers: `page.tsx:49` → `bands(list, which, { weighted, shown: 30 })`. The header at `page.tsx:230-237`
takes a formatter so flow prints money and chain prints projects:
```tsx
const bandFmt = (v: number) =>
  which === "flow" ? (() => { const m = money(v); return `£${m.figure}${m.unit}`; })() : String(v);
…
<span>{bandStart.hi === bandStart.lo ? bandFmt(bandStart.hi)
      : `${bandFmt(bandStart.hi)} — ${bandFmt(bandStart.lo)}`}{bandStart.tail ? " and below" : ""}</span>
```

### P2 — the podium and the doorway must read the board that is on screen. `page.tsx:96-117, 79-92`

```tsx
const shown = (e: typeof list[number]) => which === "height" && weighted ? e.weightedHeight : e.height;
…
const h = (shown(e) / (shown(top[0]) || 1)) * 170;
<SpringNum value={shown(e)} decimals={weighted ? 1 : 0} size={place === 1 ? 40 : 30} weight={800} display tone={hue.solid} />
```
and `val()` at `page.tsx:53-57` returns the raw number, with the decimals passed down:
```tsx
<SpringNum value={val(e)} decimals={which === "height" && weighted ? 1 : 0} … />
```
One figure, one rendering, everywhere on the surface.

### P3 — the toggle becomes honest. `page.tsx:87, 212-217`

Drop `&w=1` from the three links that cannot use it (`page.tsx:87` → `href: \`/race?b=${b.id}${b.id === "height" && weighted ? "&w=1" : ""}\``),
and give the chip the sentence `SYSTEM-9` §⑤-2 asks for — the mechanism, not the benefit — plus the count
of positions it actually moves, computed, because a control that reorders should say how much:
```tsx
const moved = board("height", true).filter((e, i) => board("height", false)[i]?.handle !== e.handle).length;
<Chip href={`/race?b=height${weighted ? "" : "&w=1"}`} active={weighted}>
  The eleventh job for the same client counts 1/11 · {weighted ? `${moved} positions moved` : `moves ${moved} positions`}
</Chip>
```

### P4 — faces counted the way faces are awarded. `page.tsx:278-293`

```tsx
const holders = all.filter((e) => e.face?.tier === f.tier).length;
const above  = all.filter((e) => e.height >= f.at).length;
```
Render `holders` as the count and `above` as the denominator (`"1 wearing it · 2 have passed 75"`), which is
both true and more interesting than either number alone. Delete the hardcoded sentence at `:295` and derive:
```tsx
{(() => { const top = [...FACE_LADDER].reverse().find((f) => all.some((e) => e.face?.tier === f.tier));
  return top ? `The highest face anybody wears is ${top.name}.` : "Nobody wears a face yet."; })()}
```

### P5 — the evidence bar gets an axis that fits the data. `page.tsx:256-262`

Take the field's own floor and ceiling, not 0–100, so the 45px of real variation becomes 120px of it:
```tsx
const FLOOR = Math.max(0, Math.min(...list.map((e) => e.standing.lo)) - 2);
const CEIL  = Math.min(100, Math.max(...list.map((e) => e.standing.hi)) + 2);
const at = (v: number) => ((v - FLOOR) / (CEIL - FLOOR)) * 100;
```
and print the axis once, under the field, in place of the current bare strapline:
`{FLOOR} ————— {CEIL} · every bar is drawn on this scale, and a wide bar is a short record.`

### P6 — the composition. Take **19-86**'s ruled ledger, not another stack of cards.

`refero_get_style 7a8c99db-5ce7-4fa4-b491-8f1fcac18991`, preview opened. Its Table Row component,
verbatim: *"paddingTop: 5px, paddingBottom: 8px, and a border-bottom of 1px solid Obsidian Black. Text is
Obsidian Black using store_norske_ja_light"*, its Table Header Cell *"paddingBottom: 12px and a border-bottom
of 1px solid"*, its rule *"Structure content primarily in tabular or list formats with clear 1px solid
dividers"*, *"Do not use a pageMaxWidth; allow content to span the full width"*, and the display token at
**490px / line-height 1.0 / -0.02em** sitting *behind* the table as a monument.

This is the furthest thing in the corpus from what `/race` is now (thirty 66px white cards at `--r-sm` in a
1.45/1 shell). **Taken: composition and rhythm only.** The field becomes one full-bleed ruled table — a
header row (`#` · member · face · confirmed · accepters · evidence), hairline rows at `1px solid
color-mix(in srgb, var(--color-ink) 12%, var(--color-paper))`, no card per row, the ME row marked by a
`hue.solid` left bar 3px wide rather than a tinted card. Behind it, one Archivo figure at
`clamp(180px, 22vw, 420px)`, `line-height:.88`, `letter-spacing:-.05em`, colour
`color-mix(in srgb, ${hue.solid} 9%, var(--color-paper))` — **the top of the board's quantity**, bleeding
across rows 4–12 exactly as `19-86` bleeds across its list. **Not taken:** its black/white palette, its 0px
radius, its 24px body, its single light weight. Ground stays `--color-paper`, ink stays Pantara's,
containers keep `--r-sm`/`--r-card` where containers remain.

### P7 — the accent becomes a connector. Take **Uniswap Cup**.

`refero_get_style 46156b44-5f16-42f5-8257-c921ba0385c5`, preview opened (`unicup.uniswap.org`). Its rules:
*"Use Fuchsia Flare exclusively for accenting active states, score leaders, competitive highlights"*,
*"Employ ui-monospace for all numerical data and critical, precise labels, tracking it tightly with
letterSpacing: -0.0200em"*, its **Team Score Block** (compact, bordered, icon + monospace score), its
**Active Team Score Element** (accent background = the winner), its `#1`/`#5` seed tags, and the accent used
as **the bracket connector line between blocks**.

Taken: (a) the accent is spent on *connection and leadership* and nothing else — in Pantara that is
`hue.solid` for the leader block and for the strokes of the signature object in P8, never for a row fill;
(b) seed tags — a small dark block carrying the member's position **on the other three boards**, so a row on
Height tells you the person is 1st on Height and 24th on Flow; (c) monospace at `-0.02em` for every figure,
which `--font-mono` already is. **Not taken:** fuchsia, `#f2f2f2`, 0px radius, 8px density.

### P8 — the board switch stops being a page load.

`page.tsx` is `force-dynamic` and every board and every toggle is a full server navigation. The one event
this tab exists to show — a position changing — currently teleports. Motion+'s `AnimateView` is installed
(`node_modules/motion-plus/dist/animate-view.d.ts`) and `SYSTEM-9` §④ already names
`motion://docs/react/react-animate-view` for "moving between places". Wrap the field in it, keep `layout` on
each row keyed by `handle`, and drive the figure with the `trend` contract read verbatim from the installed
package (`react-entry.d.ts:86-105`):
```tsx
/* MOTION SOURCE · motion-plus AnimateNumber `trend`, quoted from the installed
   package at node_modules/motion-plus/dist/react-entry.d.ts:86-105 —
   "(oldValue, newValue) => number … Custom: spin up for positive changes, down
   for negative". The direction IS the information: a figure that rose spins up.
   Reversed under reduced motion it is a straight set, which is correct. */
<AnimateNumber trend={(old, val) => Math.sign(val - old)}
  transition={reduced ? { duration: 0 } : MOTION.lively}>{value}</AnimateNumber>
```
`lively` is the right token: `motion.theme.ts:60`, and its own comment says it is for *"a figure the record
moved"* and is the only token allowed to overshoot. Row travel uses `ui` (0.26s), capped — `SYSTEM-9` §④
rule 3, count is bounded: animate only the rows whose index changed, which on `?w=1` is a measured handful,
not thirty.

### P9 — mobile gets its evidence back, and its fields back.

- Replace `display:none` at `page.tsx:345` with a stacked form: under 820px the evidence bar becomes a
  full-width 4px rule beneath the name, still drawn, still at the P5 scale. **Nothing that the tab's own
  strapline claims may be deleted by a media query.**
- Rows go to `minHeight:44` on `.flow-row` at 390 (fixes the 26px targets).
- The matrix at 390 becomes twelve rows of one member (the twelve domains down the left, filled/hollow
  across), or — simpler and truer to the quantity — a **12-cell wrap grid per member**, which needs no
  horizontal scroll at all. Whichever, the `noscroll` class comes off any container that clips content.
- Empty cells become `1px solid color-mix(in srgb, var(--color-oink) 22%, transparent)` outlines: **the hole
  is the information on a breadth board and it is currently the least visible thing on it.**

### P10 — the right column follows. `page.tsx:274`
```tsx
<aside style={{ display: "grid", gap: 16, alignContent: "start",
  position: "sticky", top: "calc(var(--topbar) + 14px)" }}>
```
(`--topbar` measures 60px.) Below 1040px the grid already collapses to one column, where sticky is inert, so
no media guard is needed.

### P11 — the empty state the imports are already reaching for. `page.tsx:7`

`Refusal` and `Empty` are imported and unused. For a member with `meRank < 0`, replace the missing
"You, on this board" panel with one that answers the only question they have, in the product's voice
(`SYSTEM-9` §⑤-4/5 — a refusal states what is missing; an empty state says what fills it and who fills it):
> **No position yet.** A board moves when somebody else ticks your delivery. You have *N* delivered and
> waiting on a tick — **the other party's tick is the whole of it.** → *see what is waiting*

with `N` from `BRICKS.filter(b => b.holder === ME && b.state === "delivered").length` and the link to
`/work`. That is a real chain of functionality, not a placeholder.

### P12 — derive the "what no board reads" list. `page.tsx:320`

The array is hand-typed and will drift exactly as B6 drifted. Export the inputs from `race.ts` as data
(`BOARD_INPUTS`) and render the strike-through list as *everything in the seed's event vocabulary that is
not in it* — then the panel is a proof rather than a promise.

---

## REFERENCES

**refero — styles** (all reached; preview images pulled with `curl` from `images.refero.design` and opened,
since `refero_get_screen_image` covers screens only)

| id | what it supplies |
|---|---|
| `7a8c99db-5ce7-4fa4-b491-8f1fcac18991` — **19-86** (19-86.fr) | **The primary composition, P6.** Full-bleed ruled ledger, 1px dividers, tabular alignment, an ID column left and a status dot right, and a display figure at 490px/`lh 1.0`/`-0.02em` laid *over* the list as a monument. Rows: `paddingTop 5px / paddingBottom 8px / border-bottom 1px solid`. Header cell: `paddingBottom 12px / border-bottom 1px`. Rule taken: *"Do not use a pageMaxWidth; allow content to span the full width."* **Furthest reference from the current Race and that is why it is the primary.** Palette and type NOT taken. |
| `46156b44-5f16-42f5-8257-c921ba0385c5` — **Uniswap Cup** (unicup.uniswap.org) | **P7 and P8's grammar.** Accent reserved for *"active states, score leaders, competitive highlights"* and for the bracket connector line; Team Score Block (compact, bordered, icon + monospace); Active Team Score Element (accent ground = leader); `#1`/`#5` seed tags; *"ui-monospace for all numerical data … letterSpacing: -0.0200em"*. Palette, 0px radius and 8px density NOT taken. |
| `86fbbfc5-ec11-4276-9ab9-5b39e89b7759` — **Champions4good** | Read for the podium question. Supplies the *full-bleed colour field instead of framed containers* rhythm and *"Do not break up sections with subtle dividers; use full-bleed background color changes"* — which is why P6 makes the field one ledger rather than thirty cards. Its Druk/neon/plum system NOT taken. |
| `654d0238-…` / `99be9294-…` | Already the platform's, via `SYSTEM-9` §①. Cited only to say the Race's per-board ground change breaks Album Colors' single-free-variable rule. |

**refero — screens** (`platform:"web"`, images opened at `full`)

| id | what it supplies |
|---|---|
| `d16e778b-df24-4aa0-9df1-eca6b6fb32a4` — **Brilliant, "Lithium League"** | Opened. The leaderboard **anchored on you**: rows above fade out at the frame edge, your row is the highlighted one, and the promotion threshold is drawn as a line *through the list* (`↑ Advancing to next league ↑`) rather than as a sidebar panel. Direct answer to B13 and to "where am I" — the Race's own answer is currently a card 2,500px away from your row. |
| `1538814c-5900-46a0-88ed-8476c7a4fb36` — **The Athletic, Premier League standings** | Opened. Two things: (1) the **FORM column** — the last N results as a strip of pips at the right of each row, which is the shape the Race's unused `STANDING_LOG` timestamps want; (2) **zone legend** — qualification and relegation bands marked by a coloured dot on the row plus a legend under the table, instead of a header row that interrupts the list. That is the correct form for `bands()` and it fixes B3's "my band runs off the page" by construction. |
| Flow `11822` — **Duolingo profile** (`refero_search_flows`, platform web) | The stats-and-achievements panel as a *destination* rather than a sidebar — the model for where the Earned-faces ladder should live once P6 gives the field the full width. |

**Motion+** — ⛔ **source links returned, source itself NOT reachable in this session.** `search-motion-source`
answered with the URIs below; there is no `ReadMcpResourceTool` here to resolve `motion://`, and
`WebFetch` on the public demo pages returns the page shell only. Every URI is named for what it is, and
nothing below is reconstructed from a description.

| URI | what it is for here | status |
|---|---|---|
| `motion://docs/react/react-animate-number` | the figure on every row and in the podium | **link only.** Substituted by the real installed contract: `node_modules/motion-plus/dist/react-entry.d.ts:55-108` (`AnimateNumberProps`, `Trend`), quoted verbatim in P8. Already in use at `draw.tsx:88-99`. |
| `motion://examples/react/number-trend` (MotionScore A) | direction carries information — a position that rose spins up, one that fell spins down | **link only.** The `trend` prop and its `(oldValue, newValue) => number` form are read from the installed `.d.ts:86-105`, not from the example. |
| `motion://docs/react/react-animate-view` | the board switch as a view change instead of a page load (P8) | **link only.** `motion-plus/dist/animate-view.d.ts` is installed; the component is not yet used anywhere in this repo. |
| `motion://ui/react/stats-live-panel` | *"a path-drawn sparkline"* + trend delta — the form-pips strip of P13/I2 | **link only.** ⚑ Needs `npx shadcn@latest add @motion/stats-live-panel`, which a tab agent may not run — **requested from the co-ordinating pass**, see below. |
| `motion://docs/react/react-svg-animation` (`pathLength`) | already sourced in this repo at `draw.tsx:151-160` (the dial's arc, CSS `stroke-dashoffset` form) — reused for the signature object's strokes | in use. |
| `motion.theme.ts:57-61` | `snap` 0.14 (chip), `ui` 0.26 (row travel), `gentle` 0.58 (board arrival), `lively` 0.24 (a figure the record moved — the only overshoot) | in repo. |

---

## SIGNATURE

**THE ACCEPTER COMB — one object, on every row, on all four boards, nowhere else in the product.**

`SYSTEM-9` §③-4 currently names *"the Race's rung ladder"* as this tab's signature. It should not be: it
renders on one of four boards, it is a 26×12 rectangle at a non-token `3px` radius (B16), and the flow
river is the identical grid with a different fill — so two of the four "shapes" are one shape. The Race
needs an object that is present wherever a rank is, because the thing it has to say is present wherever a
rank is.

Replace the 120px evidence track (`page.tsx:256-262`) with a **comb**: on a baseline the width of that
member's credible interval, drawn on the field's own axis (P5), **one vertical stroke per distinct person
who accepted their work** — `standing.acceptedBy`, already computed at `standing.ts:104-106` and already
the tiebreaker at `race.ts:66`. The score sits as the one full-height stroke in `hue.solid`; the accepter
strokes are half-height in `color-mix(in srgb, ${hue.solid} 55%, var(--color-sunk))`, evenly spaced across
the interval, capped at 40 with the remainder as a single wider terminal stroke (`SYSTEM-9` §④-3, count is
bounded). Strokes draw left-to-right on arrival by the `stroke-dashoffset` mechanism already sourced and
running in this repo at `draw.tsx:151-160`, at `gentle`, and they are at full length at rest.

Why it is this tab's and no other's: **every stroke is a different person, and a member cannot draw one.**
A wide sparse comb is a new record with few witnesses. A narrow dense comb is fifty-seven people agreeing.
Kasper's comb (57 accepters, interval 87–96) and Olamide's (6, 62–95) are unmistakable from across a room —
which is the test — where today their 120px bars are indistinguishable. The composition comes from 19-86's
hairline-rule-and-dot-marker vocabulary; the accent-as-stroke rule comes from Uniswap Cup's connector line;
the palette is Pantara's.

---

## TWO INVENTIONS

**I1 · VISUAL / MOTION — THE BOARD SWITCH IS THE RE-SORT, AND THE DIRECTION IS THE MESSAGE.**
*Bound to:* the sort key changing — `?b=` or `?w=1`. The four boards stop being four server renders of one
component and become one list that **re-sorts in place**: `AnimateView` around the field
(`motion://docs/react/react-animate-view`; `motion-plus/dist/animate-view.d.ts` installed), `layout` on each
row keyed by `handle` at `ui` 0.26s, and every figure on `AnimateNumber trend={(old, val) => Math.sign(val - old)}`
at `lively` — the exact `Trend` contract read from `react-entry.d.ts:86-105`. A member who rises spins their
digits **up**; one who falls spins **down**; the rows travel past each other so you *see* which record
overtook which. Today `?w=1` moves eleven people and shows you a new page.
*Reversed how:* `useReducedMotion()` → `transition={{duration:0}}` and rows cross-fade in place, both already
the pattern at `draw.tsx:39-44`. Bounded by animating only rows whose index actually changed, so the count
is a measured handful and never thirty (`SYSTEM-9` §④-3). It would read identically reversed only if the
direction were arbitrary — it is not, which is the test in §④-2.

**I2 · FUNCTIONAL — *WHO MOVED YOU*, AND *WHEN*. THE TAB HAS NO TIME IN IT AND THE DATA IS ALREADY THERE.**
`STANDING_LOG` is an append-only log with a timestamp, a counterparty and a `k` on **every** event
(`seed.ts:891-895`), and `/race` renders **none of it**. The Race is a snapshot of a race with no history —
which is why nothing on it can answer the only question a leaderboard is for: *am I moving?*

Three linked pieces, each gated on the same rule:
1. **A form strip per row** — the last eight confirmations as pips at the right of the row, taken from The
   Athletic's FORM column (`1538814c-…`, opened), drawn as the P8 sparkline. Every pip is somebody else's
   tick. A run of pips with a long gap after it is a record that has stopped, and nothing in the product
   says that today.
2. **`/race?since=30d`** — the same four boards, ranked by *movement over the window* rather than by total.
   Both endpoints are other-confirmed, so the difference is too. This is the board that tells a member with
   17 confirmed that she is the fastest-rising person on the page, which the totals board can never do.
3. **Row disclosure — "who moved you"** — click a row and it opens in place: the distinct counterparties who
   accepted that member's work, each with its date and its `1/k` weight, so the 1/k rule stops being a chip
   label and becomes a visible list. This follows the chain `BRIEF-9` LENS 4 asks for: the counterparty is a
   member, so each is a link to their record, where their own comb is waiting.

*Reversed how:* the window board and the form strip carry **no notification and no streak.** A streak is a
day-present count wearing a costume, and the rule forbids it. The delta is shown to *you* about *you*
whenever you look, and to others only as the pips — which are other people's testimony and therefore not
yours to hide either. **No board gains a self-produced input from any of this**: every pip, every delta
endpoint and every disclosure row is a tick another party made.

---

## PROPOSED — shared

⛔ **S1 · `returned` must stop counting as a failure, or the Race must stop drawing standing as evidence.**
`seed.ts:890` treats `disputed` and `returned` identically. `disputed` is two parties disagreeing and
belongs. `returned` is one party handing work back (`WorkActs.tsx:33`), and it moves `beta`
(`standing.ts:100`), the score, and the interval — all three of which the Race prints on every ranked row.
**This is the one place in the product where a self-produced act moves a figure on a surface whose stated
rule forbids it.** It is `seed.ts` + `standing.ts`, both shared, so it cannot be fixed inside this tab.
Recommendation: keep `returned` on the record as a visible *event* (`/work` already narrates it correctly)
and drop it from the Beta posterior, leaving `disputed` as the only failure. Every surface that reads
`standingOf()` is affected, which is exactly why it belongs to the co-ordinating pass.

**S2 · `--color-ink-4` fails its own rule and it fails everywhere.** `SYSTEM-9` §② says secondary ink is
*"an OPAQUE blend of the ground with its own ink"*. `--color-ink-4` is one global grey, so it measures
2.09:1 on paper and **1.71:1 on a tinted `room` ground** — and `Room` already computes `--room-ink-2`/`-3`,
so the machinery exists. Propose `--room-ink-4`, computed per ground, and a sweep of `ink-4` used for
load-bearing text. On the Race alone that is 74–80 elements per board; `walk` rule 17 does not see them
because it is scoped to shared chrome.

**S3 · The Doorway's status strip is unreadable on five tabs.** `Doorway.tsx:254-256` renders
`read from the record, live` as `rgba(255,255,255,.78)` on `hue.solid` — **1.82:1** on the Race's amber, and
`shape="doctrine"` is also used by `/consensus`, `/seo`, `/trust`, `/premium`.

**S4 · A tab's ground must be fixed, and the Race currently moves it four ways.** `page.tsx:44` sets `hue`
from the *board*, so `/race?b=breadth` wears the Inbox's violet, `?b=flow` wears Money's gold, `?b=chain`
wears the Workshop's umber — the hue `palette.ts:70` exists specifically so the Workshop is not mistaken for
anywhere else. This contradicts `SYSTEM-9` §③-1 and Album Colors' single-free-variable rule. **Decide once,
for everybody:** a tab keeps one ground, and a sub-view varies by mark, by density or by composition — not
by ground. The Race would then be Amber throughout, with each board's *shape* carrying the difference.

**S5 · `.hoverable` is doing every tab's hover for it.** `.hoverable:hover{transform:translateY(-3px)}` is
the only hover on all 30 Race rows and, by the same class, on most of the product. Propose it stays as the
floor and gains a per-tab slot, so a leaderboard row can reveal *who confirmed this person* on hover rather
than lifting 3px like a market brick.

**S6 · `AnimateView` is installed and wired nowhere.** `motion-plus/dist/animate-view.d.ts` exists; nothing
imports it. At least three tabs teleport between sibling views on a URL param — `/race?b=`, `/market/[lens]`,
`/money/[view]`. Propose one shared `<ViewSwap>` in `components/`, sourced from
`motion://docs/react/react-animate-view`, so the direction of travel is consistent product-wide.

**S7 · Motion UI section requested (a tab agent may not run `shadcn add`).**
`npx shadcn@latest add @motion/stats-live-panel` → `motion://ui/react/stats-live-panel`, for its
**path-drawn sparkline and trend delta**. Needed by I2's form strip; the Record, the Consensus and Money all
want the same primitive. Please restyle to Pantara and tell this tab where it lands. A generic
`<FormPips>` / `<Spark>` in `components/draw.tsx` would be the better home.

**S8 · Radius strays found on this route.** `5px` on the `<kbd>⌘K</kbd>` in the shared Ask box, and two
`1.5px` marks in the Shell — neither is one of the five platform tokens. (`3px` on the chain rungs is
Race-owned and is fixed in P6/P8.)

**S9 · Sameness.** `shape="doctrine"` is shared by `/race`, `/consensus`, `/seo`, `/trust`, `/premium`.
`walk` rule 11 fingerprints routes and fails at more than three sharing one print. P6 moves the Race off it
by giving the field the full width and the monument, but the other four still share a door.

**S10 · Two shared primitives this tab needs and does not have.**
(a) a `<ScaleBar>` that draws a value + interval on a *supplied* floor/ceiling (P5) — the Record and the
Consensus draw the same thing on a hardcoded 0–100 today;
(b) a `<Zone>` band marker in the Athletic's form — a dot on the row plus a legend under the table —
so a derived band never has to interrupt a list with a header row again.
