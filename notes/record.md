# record — round 2

**Tab:** My Record · `record` · `/record` → `/record/[handle]` · `/record/[handle]/[list]`
**Ground:** `SURFACE_HUE.record = DOMAIN_HUE.IN` — solid `#0fa8a0`, room `#dcf4f3`, deep `#09625e`.
**Read at 1440 and 390 on the running dev server, 2026-09-16.** Six members opened, not one:
`ines` (own), `kasper` (144 confirmed, tier-2 face), `bea` (lists), `lucia` (a redacted row),
`greta` and `junia` (empty records). The own-record and other-member views were diffed.

⛔ **Everything below holds the central claim: a member cannot write a word of their own record;
standing moves only when a counterparty ticks; a figure carries its denominator; an empty record
reads as empty rather than as new.** Two proposals below exist *because* the build currently breaks
the first and the last of those, in code, today.

---

## MEASURED

### Page size and shape

| view | 1440 scrollH | 390 scrollH | elements | svgs | tabbables |
|---|---|---|---|---|---|
| `/record/ines` (own, 29 confirmed) | **4,502px** | **7,767px** | 1,756 | 106 | 83 |
| `/record/kasper` (other, 144 confirmed) | **5,536px** | **9,151px** | 3,032 | 144 | **208** |
| `/record/bea/followers` (53) | 3,202px | **9,139px** | 1,302 | 66 | — |
| `/record/greta` (empty record) | 1,992px | — | — | — | — |

`/record/kasper` at 390 is **10.8 viewport-heights (9,151 ÷ 844)** with **no in-page navigation at
all** — no tab bar, no section index, no sticky anything, no jump, no search. The only way to reach
the bottom is 10 flicks. `/record/bea/followers` at 390 is the same: 9,139px of one-column cards
with no search and no index over 48 people.

### Contrast, colour, radius

- Room ground measured `rgb(220,244,243)` = `#dcf4f3`. Body `rgb(251,249,247)` = paper. Correct.
- **`box-shadow` count on all three views: 0.** Elevation is surface-step throughout. Correct.
- Radius census on `/record/ines` @1440: `14px`×49 · `10px`×39 · `9999px`×25 · `20px`×11 · `40px`×1,
  plus `3px`×17 / `2px`×7 / `1.5px`×6 / `5px`×1 — all of the sub-10px ones are inside `DomainMark`
  and the small `h2` marks, i.e. sub-12px glyph geometry, not surfaces. **No stray `8px` or `99px`
  on this tab.** (`SYSTEM-9` §radius flags those on `/wire`, `/market`, `/premium`, `/money`,
  `/network`; the record is clean of them.)
- **But the radius *grammar* is broken in three places, all on `<button>`:** `9999px` means "you can
  act on this" and these are the tab's three most-used controls.
  - `Follow` at `--r-sm` (14px) — reads as a panel, not a control.
  - `FollowRow`'s Follow at a raw `10px` literal — `--r-xs` means "a control surface, an input, a
    tile", and it is rendered **48 times** on one followers page.
  - `Set a picture` / `Change the picture` / `Back to the mark` at a raw `10px`.
- **The earned face is invisible on this tab, and it costs contrast.** `earnedFace` tier 2 paints the
  h1 `--color-verdigris #0e8f6f`. Measured: Kasper's h1 = `rgb(14,143,111)`; Ines (no face) =
  `rgb(9,98,94)`. On the `#dcf4f3` ground that is **3.53:1 for the earned name and 6.35:1 for the
  unearned one**. Reaching 125 confirmed deliveries makes your name *harder to read* and changes it
  to a green a reader cannot tell from the tab's own green. Iron `#46536b` and Gold `#b08514` would
  read; Verdigris is camouflaged by the record's own hue.

### The hero, both views

- 1300 × ~400px. The name block occupies x 160–730; the dial sits at x 1180–1350. **Roughly
  450 × 380px of empty teal between them** — the largest dead zone on the tab.
- The member's avatar renders **twice, 220px apart** on the own view (hero `Avatar size={64}` at
  y 128, then `SetPicture`'s own `Avatar size={56}` at y 348). At 390 they are 370px apart.
- On the own record the single loudest control in the hero is a black **"Set a picture"** button.
  The one thing a member *can* write is given the most emphasis on a surface whose entire argument
  is that they cannot write it.
- **`89 standing` is stated three times within 250 vertical pixels**: the dial reads `89`, the
  band-reason line reads "29 deliveries accepted by 22 different counterparties", and the KeyLine's
  tenth cell reads `89 standing`.
- At 390 the hero alone is **~780px** — a full screen before one row of record appears, and the dial
  (the point of the surface) sits at y≈670.

### The KeyLine

Ten figures in a horizontal scroller. At 390 only ~3 are visible and the offenders scan shows cells
6–10 (`jobs accepted`, `jobs issued`, `people worked with`, `rooms`, `fields`, `on Pantara`,
`standing`) all beyond the right edge. **Two of the ten collide semantically on the same screen:**
`24 jobs accepted` (issuer-side: jobs *this member* signed off) sits three cells from a Stat panel
reading `22 different people accepted their work` (counterparty-side). A reader takes 22 and 24 for
the same quantity. §AA4 already fixed one collision exactly like this one.

### The wall

- `/record/ines` 29 rows; `/record/kasper` **40 rendered, then the flat sentence "104 more confirmed
  rows on this wall."** — **72% of the record is unreachable.** Same on `ravi` (45 more), `orrery`
  (32 more), `bea` (15 more), `henrik` (2 more).
- Every row is 71px at 1440, carries a **4px `--color-verified` bar** — the same green, 144 times,
  carrying zero variance — and leaves ~200px of dead space between the title and the date column.
- No filter, no sort, no year grouping, no domain grouping, no search, no counts per field. 144 rows
  of one rhythm.
- **Seed repetition makes the wall read as fake.** On Ines: "Cut bundle by 140kB without losing
  routes" ×5, "Fee mechanism under adversarial ordering" ×5, "Introduction to an audit firm with
  capacity" ×5 — 29 rows drawn from 9 sentences. On Kasper "Developer relations with a stated
  denominator" and "Documentation for the withdrawal path" dominate. The follower cards repeat bios
  verbatim too ("Bridges. I have opinions about proof systems and they are load-bearing." on both
  `ravi` and `vera`; "Infrastructure operator across four regions." on `orrery` and `meridian`).
- **At 390 the wall loses its dates and its titles.** `.hide-md` removes the date column below 760px,
  so on a phone a professional history has **no dates at all**; and titles truncate at ~24 chars —
  "Developer relations with a sta…", "Interface design for the settl…". Row heights measured
  104 / 104 / 104 / 128 / 148 / 104px because "accepted by <long name>" wraps unpredictably.

### The right column

- **The `aside` runs out of content at y≈2,500 while the left column runs to y≈4,400.** On
  `/record/ines` at 1440 that leaves roughly **1,900 × 512px of blank paper** down the right of the
  page, below the credential panel. It is the most visible composition fault at desktop width.
- `Where the work sits` renders `Columns` **without `showValues`** — eight domain bars, no figure on
  any of them. A reader cannot tell if TK is 6 or 60.
- `Standing over time` is a 70px `Area` whose line is visually flat with no y-axis and no scale.
- `The repeat discount` — the most interesting mechanic the product owns — is **a sentence with the
  numbers written into it**. `DESIGN.md` Complaint 1: "Where v1 wrote a number in a sentence, v2
  draws it and deletes the sentence."
- `Rooms` on Kasper is a single dead grey chip reading "A room that hides its roster" — not a link,
  not an empty state, no room named.

### The credential (the tab's signature object, as built)

- Renders as a **487 × 172px well with a 1px hairline border and 0px corners** — `DESIGN.md`: "0px
  radius does not exist in this system"; `SYSTEM-9`: elevation is a surface step, never a border.
- Holds 826px of content in 170px. On Kasper that is **144 rows in a 172px box** — measured
  `clientHeight 170, scrollHeight 826` on Ines alone.
- **`Issue` is `disabled` at rest.** The signature object of the tab, at rest, is a greyed-out button.
- **155 of Kasper's 208 tabbable elements (indices 50–204) are credential checkboxes.** A keyboard
  user must press Tab 205 times to reach the "Open it" personal-card button. Only three controls
  exist after the well.
- **At 390 the credential sits at y = 8,481 of a 9,151px page — 93% scroll depth.** On a phone the
  signature object effectively does not exist.

### The empty record

`/record/greta` (0 confirmed, 1,992px) and `/record/junia`. The dial correctly says "No record" and
the KeyLine correctly says "no record · standing". But:

- Three Stat panels still render at full weight: **`£0` · `0` · `0`** across 1300 × 108px.
- `The repeat discount` prints **"The k-th job for the same client counts for 1/k. 0 confirmed jobs
  weigh 0.0 once repeats are discounted, across 0 different clients."** — a formula run over nothing.
  `SYSTEM-9` §⑤.4: a refusal states what is missing.
- **The KeyLine still reads `27 jobs accepted · 30 jobs issued · 20 people worked with`.** A member
  with zero confirmed deliveries presents as busy. **The empty record does not read as empty — it
  reads as active**, which is the exact failure the brief forbids.
- `Work they accepted from other people` renders 8 rows on a member whose wall is empty.

### Own vs. other — they barely differ

Diffing `/record/ines` against `/record/kasper`, the *only* structural differences are: the
`Set a picture` block swaps for `Follow`, the Make/Designated pair appears, and "How you two are
connected" appears. **Everything else — the hero, the ten key figures, the three Stats, the wall, the
work-inside-projects panel, the four aside panels, the credential — is identical.** On somebody
else's record there is no message, no offer of work, no "does this person match what I will accept",
no comparison, no shortlist. The single action available on another member's professional record, in
a product whose purpose is hiring, is **Follow**.

### Console

Zero console errors, zero page errors, zero warnings on all six routes at both widths.
All six routes return 200 in 650–740ms.

---

## BROKEN

### B1 · ⛔ Anyone can mint a portable credential about anybody else, and it leaks a redacted row

`src/app/record/[handle]/page.tsx:342` passes `isMe`, and
`src/components/Credential.tsx:24` destructures it — **`isMe` is never referenced again anywhere in
the file.** The component renders identically on your record and on a stranger's.

`src/components/Credential.tsx:27-31`:

```tsx
const rows = React.useMemo(
  () => BRICKS.filter((b) => b.holder === handle && (b.state === "verified" || b.state === "settled"))
    .sort((a, z) => (z.verifiedAt ?? 0) - (a.verifiedAt ?? 0)),
  [handle],
);
```

No `isMe` test and **no `visibility` test** — while `src/components/Wall.tsx:30` has one:

```tsx
const redact = sealed && b.visibility !== "public";
```

**Reproduce (as `ines`): open `/record/lucia` at 1440.** The wall's first row reads
*"Compliance engagement — subject withheld · band C · £20k–£60k"*. The credential panel ~500px to its
right prints, in full: `CM-0220 · KYC and sanctions programme across four jurisdictions · £33.3k`.
The same page refuses a title and amount in one column and publishes it in the other. Also reproduces
on `/record/fiona`, `/record/kwame`, `/record/yuki`, `/record/nour` (2 rows), `/record/rania`,
`/record/orrery`.

Two faults in one: a **privacy leak**, and a **breach of the central claim in the other direction** —
a stranger can issue a signed-looking document about your work.

**Fix:** gate the whole panel on `isMe` (it is a self-sovereign document — only the subject issues
it), and add `&& b.visibility === "public"` to the row filter as defence in depth. On another
member's record, replace it with the *verify* side of the same object (see P4).

### B2 · The wall's overflow is a dead end

`src/components/Wall.tsx:16` `rows.slice(0, 40)`, then `:62-66`:

```tsx
{rows.length > shown.length && (
  <span style={{ fontSize: 13, color: "var(--color-ink-3)", padding: "0 4px" }}>
    {rows.length - shown.length} more confirmed rows on this wall.
  </span>
)}
```

A `<span>`. Not a link, not a button, not a route. On `/record/kasper` 104 of 144 confirmed
deliveries — the substance of the record — are unreachable by any means. Reproduce: `/record/kasper`,
scroll to the end of the wall.

### B3 · The own record speaks about the member in the third person

`SYSTEM-9` §⑤.6: *"Second person for what a member does."* On `/record/ines`:

- `page.tsx:173-175` — "settled to **them**" · "different people accepted **their** work" · "failed or handed back"
- `page.tsx:187-189` — "projects **they** closed a job inside" · "projects **they** ran themselves"
- `page.tsx:196-198` — the same three notes in the Carried/Landed/Held tiles
- `page.tsx:289` — **`<H level={2}>Work they accepted from other people</H>`** as a section heading on your own page
- `Wall.tsx:21` — "Greta Söderberg has no confirmed deliveries" on your own empty record
- `src/components/Shell.tsx:107` renders **"You are in"** before the title — on `/record/kasper` the
  top bar reads *"You are in Kasper Mikkelsen"*, and on `/record/bea/followers`, *"You are in Bea
  Whitmore · Followers"*.

### B4 · An empty record reads as active

`/record/greta`: `0 work confirmed` sits in the same ruled row as `27 jobs accepted`, `30 jobs
issued`, `20 people worked with`. Three `£0`/`0`/`0` Stat panels render at full display weight.
`page.tsx:331-340` prints the repeat-discount formula with 0/0.0/0 substituted in.

### B5 · Radius grammar broken on the tab's three most-pressed controls

- `src/components/Follow.tsx:37` — `borderRadius: "var(--r-sm)"` on a `<button>`.
- `src/components/Follow.tsx:143` — `borderRadius: 10` (raw literal, not a token reference) on a
  `<button>`, rendered 48× per followers page.
- `src/components/Picture.tsx:122` and `:127` — `borderRadius: 10` raw literal on two `<button>`s.

`prim.tsx`'s own `Btn` already uses `var(--r-pill)`. These three components hand-roll their buttons
and each picks a different radius. (`walk`'s `RADIUS_TOKENS` includes 10, so the machine will not
catch this — it is a grammar break, not a token break.)

### B6 · Figures without denominators, and a formula without a drawing

- `page.tsx:324-326` calls `<Columns height={92} items={…} />` — `Columns` accepts `showValues` and
  it is not passed, so eight domain bars carry no figure at all.
- `page.tsx:331-340` writes the repeat discount as prose.
- The `Dial`'s odometer digit-rolls dump their full 0–9 column into the accessible text: the page's
  `innerText` for the standing figure is `9 0 1 2 3 4 5 6 7 8 9 0 1 …`. The `<svg>` has a correct
  `aria-label` (`"Standing 89 of 100, 90% interval 78 to 96"`), but the `SpringNum` beside it does
  not, so a reader-mode / SEO / screen-reader pass gets the digit garbage as well. Same on all six
  `SpringNum` instances on the page.

### B7 · The credential's chain stops at the modal

`Credential.tsx:101-141` renders a document with a subject, disclosed entries, a "what this does not
say" clause and a `sha256:` digest — and then offers **Close**. No copy, no download, no share link,
no verify URL, no QR, no revocation, no record of what was issued to whom. `BRIEF-9` Lens 4:
*"if a chain of functionality is started we should go through with it."* A credential that cannot
leave the page is not portable.

### B8 · The other-member record has one action and it is the weakest one

`/record/kasper` offers exactly one thing to do: Follow. No message, no offer of work, no "designate
a job to them", no shortlist, no compare, no request-a-credential. `page.tsx:360-370`'s personal-card
panel is the only other route out, and its `Btn` renders as a full-width ghost pill that is barely
visible on the peach ground.

### B9 · The followers list is unnavigable and unanimated in the only way that matters

- `src/app/record/[handle]/[list]/page.tsx:25` `LIST_CAP = 48`; `:49-51` prints "showing 48" —
  **with no control to see the other 5.** Same dead end as B2, smaller.
- No search, no filter, no sort control, though `LayerHead` (`src/components/Layer.tsx:70-76`)
  already accepts an `actions` slot that the page does not use.
- **Every one of the 48 cards reads "Following"** on the seeded graph — 48 identical grey pills. The
  Follow control is a no-op affordance for the whole visible page.
- At 390 it is 9,139px of single-column cards.

### B10 · Right-column collapse leaves ~1,900 × 512px of blank paper

`page.tsx:232` — `gridTemplateColumns: "minmax(0,1.5fr) minmax(0,1fr)"`. The `aside` has four to six
short panels; the left column has a 40-row wall plus an 8-row accepted list. Nothing balances them
and nothing fills the gap.

### B11 · Eleven dead imports, three of which are the motion this page never got

`src/app/record/[handle]/page.tsx:8-19` imports and never uses: `StackBar`, `Reveal`, `Stagger`,
`StaggerItem`, `Empty`, `Fig`, `DomainMark`, `StateMark`, `neighbours`, `totalGbp`, `DOMAIN_BY_ID`.
`Stagger`, `StaggerItem` and `Reveal` sitting unused directly above a 144-row list is the whole
finding: **the record surface has no arrival motion of its own.** Its only movement is the dial's CSS
arc draw, the `Area` line draw, the `SpringNum` odometers, and the Follow button. 144 wall rows
appear with nothing. The one hover state in the tab is the shared
`.hoverable:hover { transform: translateY(-3px) }`.

---

## PROPOSED

⛔ **Provenance note, stated plainly per `BRIEF-9` §④.1b: `ReadMcpResourceTool` is disabled in this
session, so I could not open the body of the `motion://…` example files that
`search-motion-source` named.** I worked around it rather than inventing: every Motion+ API below is
read from the **real installed source** at `node_modules/motion-plus@2.12.0/dist/react-entry.d.ts`
and `motion@13.2.0`, and every example URI is cited with what `search-motion-source` reported about
it. Nothing here is a timing or a curve from my own taste; durations resolve by name from
`motion.theme.ts`. **The co-ordinating pass should read the two example bodies before implementing
P2 and P5.**

### P1 · THE SECTION RAIL — the answer to 9,151px with no navigation

**Take from:** Contra `fcc38214-685f-463e-8a77-3663ac128ef1` (profile) and
`bcc36933-6d64-4e15-b63c-2d33975ce94a` (work tab): a horizontal row of plain text tabs —
`Overview · Work · Reviews · Services · About` — sitting directly under the hero, weight-and-colour
active state rather than a pill, with secondary meta pushed to the right of the same line.
**And from B150 `f49451b6-c513-4ab8-9536-1efb402ae825` (flow 7977):** the same bar carrying **counts
inside the labels** — `Posts (54) · Comments (204) · Mentions (19) · Upvotes (0)` — with a
`VIEW ALL →` at the right end.

Pantara's version, sticky under the topbar at both widths:

`The wall (144) · Inside projects (4) · Accepted (17) · Fields (11) · Rooms (1) · Credential`

A section with a zero count still renders — greyed, with its count — because on a record an absent
section is information. This satisfies Spotify's radius grammar (`SYSTEM-9` §radius): text links are
"completely unrounded", never pills, so the bar is not a row of chips.

**Motion:** the travelling active-underline is `layoutId`, from
`motion://examples/react/shared-layout-animation` (named by `search-motion-source` for react,
MotionScore B — "two elements are animated from one to the other, using Motion for React's simple
`layoutId` prop"). Resolve the transition by name as `snap` (0.14s) from `motion.theme.ts` — a
control answering a touch. Correct at rest: the underline is under the real active section in the
served HTML; `layoutId` only animates the move.

Active section follows scroll with `useMotionValueEvent` on `useScroll()` (`motion@13.2.0` core),
reading pre-measured section offsets — **never geometry in a pointer handler** (`SYSTEM-9` motion
rule 4).

### P2 · THE WALL AS AN ARCHIVE, NOT AS 144 CARDS — and the signature composition of the tab

**Take from: 19–86, refero style `7a8c99db-5ce7-4fa4-b491-8f1fcac18991`** — the reference furthest
from what this product currently looks like, per `BRIEF-4.md` §T. Its own reference text:

> *"crisp 1px horizontal rules, tight tabular alignment, and a full-width list structure that creates
> a technical, document-like rhythm… The oversized '19-86' dominates the composition like a
> typographic monument, floating over the grid… Small dot markers and thin dividers act as
> understated interface details."*

Its `Table Row` component, verbatim from the style reference:

> **Table Row** — *A single line item in a list with `paddingTop: 5px`, `paddingBottom: 8px`, and a
> `border-bottom` of 1px solid Obsidian Black (#000000).*
> **Table Header Cell** — *Headers for tabular data, with `paddingBottom: 12px` and a `border-bottom`
> of 1px solid Obsidian Black (#000000).*
> **Layout** — *"full-bleed, uncontained model, but with strong internal alignment… Content below
> flows in a list-like fashion with alternating text and subtle horizontal dividers creating a
> rhythm."*

⛔ **WHAT IS TAKEN AND WHAT IS NOT, because this reference is dangerous.** Taken: the **rhythm** —
tight vertical padding, a divider instead of a card, full-bleed alignment, a column header that
states what each column is, and the **monumental display figure as the composition's anchor**.
**NOT taken:** its black-on-white palette, its 0px radius, its 400-weight-only type, or
hairline-rules-as-the-default-structure — `DESIGN.md` rejects the last two by name and `SYSTEM-9`
freezes the palette. In Pantara the divider is `--color-line`, the row keeps `--r-sm` on hover only,
and the ground stays paper.

**And from B150** (`f49451b6-…`), the Experience block: a 32px left gutter carrying the mark, the
role in small uppercase mono, org and location beneath, **date range right-aligned in mono**, then
the line of detail. Dozens of entries, one rhythm, no cards. That is the 144-row answer.

Concretely, replacing `Wall.tsx`'s 71px card rows:

- **A ruled header row** — `FIELD · WORK · ACCEPTED BY · CONFIRMED · CONSIDERATION` — in the
  `Label` primitive, `padding-bottom: 12px`, one `1px solid var(--color-line)` under it. It appears
  once, not per row.
- **Rows at `padding: 5px 0 8px`** with a `1px solid var(--color-line-2)` bottom, no card, no
  background, no per-row green bar. The domain hue moves into a **3px × row-height left tick** —
  twelve hues instead of one green repeated 144 times, which is what `SYSTEM-9` §② means by "a hue is
  never spent on decoration".
- **The green seal stays but only where it means something:** one `Seal` glyph in the ACCEPTED BY
  cell, because that cell is the tick.
- **Year separators** as a monumental figure in the left gutter — `2026`, `2025`, `2024` set in
  Archivo at clamp(56px, 7vw, 96px), `--color-ink-4`, sitting flush against the first row of that
  year. This is 19–86's typographic monument doing a job: it is the only thing on a 144-row wall that
  tells you *when* without reading. It also fixes B2's mobile date loss — the year is never hidden.
- **Full 144 rows render**, because rows are now ~34px not 71px and carry no card chrome. B2's dead
  sentence is deleted along with the cap. If a cap is still wanted, it becomes a
  `LayerBar`-style control, never a `<span>`.
- **At 390** the row collapses to two lines — title on line one (full, wrapping, never truncated),
  then `FIELD · code · accepted by NAME · date · £` on line two in `Label`-sized mono. Dates come
  back; `.hide-md` is deleted from `Wall.tsx:54`.

**Ground treatment from Operate, refero style `a0f473eb-0310-4df5-b5f6-5bc124ad5954`** — the closest
legitimate reference for what a record *sheet* looks like, and its canvas is already cool-green:

> *"a pale cool-green canvas with a faint grid and fine ruled lines, giving it the look of a technical
> chart or archived record sheet… Typography is compact and understated, with small meta labels…
> reinforcing the precise, document-like hierarchy."*
> `cinetype` — *"Reserved for highly specific, almost monospaced or display-like text where character
> spacing is used for visual effect or precise alignment… Large letter-spacing values create a
> staccato rhythm."* Sizes 14/16px, letter-spacing `0.050em`, `0.175em`, `0.300em`.
> `muoto` meta label — 11px, line-height 1.46, letter-spacing `-0.012em`.

Take: the column headers get `0.175em` tracking in JetBrains Mono (Pantara already owns the mono
face; Operate justifies the tracking). Take the faint ruled ground for the wall block only — a
`repeating-linear-gradient` of `--color-line-2` at the row pitch, so the empty right half of a short
row still reads as ruled paper rather than as a gap. **Do not take** Operate's inset shadows
(`SYSTEM-9` forbids shadow), its 12px/4px/6px radii, or its greens — `SURFACE_HUE.record` already is
the green.

### P3 · WALL CONTROLS — because 144 rows need an entry point

Above the ruled header, one line of controls, all of which already have the data behind them:

- **Field filter** — the twelve `DOMAIN_HUE` chips, counts inside, derived from `domainsWorked()`.
  A chip is a pill (grammar-correct). `snap` on toggle.
- **Sort** — `Newest · Largest · By field`. Data already sorted in `Wall.tsx:15`.
- **A band histogram** rather than a search box: `bandOf()` (`Wall.tsx:71-77`) already buckets every
  row into A–E. Draw the five buckets as a `StackBar` across the top of the wall, click a band to
  filter. **This is the "figures are drawn, not written" fix applied to the one figure the wall
  cannot currently show: the shape of the money.**

**Motion:** rows reorder with `layout` (not re-mount), so a filter *moves* rows rather than swapping
them — direction carries information (`SYSTEM-9` motion rule 2). Bounded per rule 3 by only
animating rows in the viewport; the year monuments stay put.

### P4 · THE CREDENTIAL, REBUILT AS THE SIGNATURE OBJECT — and made safe

**The fix to B1 first, and it is one line each:** gate on `isMe` at
`src/app/record/[handle]/page.tsx:342`, and in `Credential.tsx:27-31`:

```tsx
const rows = React.useMemo(
  () => BRICKS.filter((b) =>
      b.holder === handle
      && (b.state === "verified" || b.state === "settled")
      && b.visibility === "public")            // ← the leak, closed
    .sort((a, z) => (z.verifiedAt ?? 0) - (a.verifiedAt ?? 0)),
  [handle],
);
```

Then rebuild the object. It currently renders as a bordered 0px-radius well — the exact "Bloomberg
terminal" the founder rejected in v1 — and it is the one thing on this tab nothing else in the
product has.

- **Kill the 172px well.** The picker becomes a **full-width band under the wall**, because the wall
  IS the picker: every wall row gains a selection state, and ticking rows on the wall builds the
  document. One list, two jobs. This deletes 155 tabbable elements from the page (B6/keyboard) and
  moves the signature object from 93% scroll depth to the middle of the page at 390.
- **The document itself becomes a real object at `--r-room` (40px)**, on `--color-sunk`, with a
  `Seal`, the `sha256:` digest set in mono with `0.175em` tracking (Operate's `cinetype` role), and
  the "what this does not say" clause promoted — it is the most Pantara sentence in the product.
- **`Issue` is never disabled at rest.** With nothing ticked it reads
  **"Pick rows to issue"** in `quiet` tone; ticking one row swaps it to
  `Issue 1 entry` → `Issue 7 entries` with `AnimateNumber`. A disabled control at rest is the
  signature object presenting as broken.
- **Finish the chain (B7).** Issue → the document → **Copy the proof link · Download the JSON ·
  Show the QR · What the reader will see**. The last one flips the modal to the *verifier's* view —
  which is also what a non-owner gets on somebody else's record in place of the picker: a
  **"Verify a credential"** panel that takes a digest and says what it binds.
- **Revocation**, because a credential that cannot be withdrawn is not a credential: the issued
  document is listed on the own record with its digest, its date, and a `Revoke` act. This is new
  functionality; it follows from the chain and it is the half `SPEC.md`'s selective disclosure has
  been missing.

**Motion for the issue moment:** `lively` (0.24s, the one token allowed to overshoot, reserved for
"good news only" — a seal landing) on the `Seal`. `AnimateNumber` from `motion-plus/react` for the
entry count, using the real prop surface read from
`node_modules/motion-plus/dist/react-entry.d.ts:80-108`:

```tsx
<AnimateNumber
  suffix={picked.length === 1 ? " entry" : " entries"}
  trend={1}                       /* always spin up — an entry is always an addition */
  transition={T.lively}
>{picked.length}</AnimateNumber>
```

(`trend?: Trend` — *"A positive number (e.g. 1) forces digits to always spin upward, wrapping from
9 → 0"*; `suffix?: string` — *"Static text appended after the number"*.)

The modal keeps its existing `AnimatePresence` scrim + panel pair, which is already sourced correctly
at `Credential.tsx:12-17` from `motion://examples/react/exit-animation` (MotionScore S).

### P5 · THE EMPTY RECORD, AS A GHOST OF ITSELF

**Take from Duolingo's locked leaderboard, refero screen
`f6006801-e01d-4ac8-9ec8-fc2e362a3b4d`** (opened). Its mechanism, exactly: **five ghost rows fading
progressively down the stack, with the real row anatomy preserved** — rank dot, avatar, name bar,
score bar — under a headline, **a one-line statement of the condition** ("Complete 1 more lesson to
start competing"), one CTA, and a side card naming the mechanism ("Do lessons. Earn XP. Compete.").

Pantara's empty wall becomes exactly that: **five ghosted wall rows in the P2 rhythm** — the domain
tick, the title bar, the seal, the date, the consideration — at 14%/11%/8%/5%/3% opacity down the
stack, with the column header at full strength above them so a stranger can read what a record is
made of before there is one. Then:

> **Nothing confirmed yet**
> A row appears here when the other party ticks. You cannot put one here yourself.
> *[Find work →]  [Say what you will accept →]*

That copy does what `SYSTEM-9` §⑤.5 asks — says what fills it **and who fills it** — and it restates
the central claim at the one moment a new member is most likely to go looking for an edit button.

**And the rest of B4:** on an empty record, delete the three zero Stat panels, delete the
repeat-discount formula (replace with the `Refusal` primitive: *"No confirmed deliveries, so there is
no repeat pattern to discount"*), and **move `jobs accepted` / `jobs issued` / `people worked with`
out of the same ruled line as `work confirmed`** — they belong to the other half of the record and
must not pad out an empty one. See P7.

### P6 · THE HERO — fill the dead zone, rank the actions, make the face visible

**Take from B150 `f49451b6-…`:** the identity card's **labelled field grid** — `FULL NAME ·
HEADLINE · PRONOUNS · LOCATION · STATUS` as tiny uppercase meta labels in a left gutter with the
value beside each, and the **badges as a dense wrapped block of small outlined tags with a coloured
dot**, separate from everything else. **And its ranked action stack on the right:** `CONNECT`
(filled) above `FOLLOW` (outlined) — transact first, follow second.

**Take from Contra `fcc38214-…`:** the **four-cell metric strip** divided by vertical hairlines
sitting directly under the primary action — `$0 earned · 0x hired · ★5.00 rating · 0 followers`.
**Four, chosen.** Not ten in a scroller.

Applied:

- The hero becomes three columns at 1440: **identity fields** (left) · **the dial** (centre, where
  the 450 × 380 hole is now) · **actions + the four chosen figures** (right). The dial moving inboard
  is what closes the dead zone; nothing is added to fill it.
- The chip row `Person · Paris · Joined 02 Aug 25 · FCA 913442` splits into **labelled fields**
  (`KIND`, `BASED`, `SINCE`) and a **separate credentials block** — right now a regulator number and
  a join date are the same shape, so a reader cannot tell which is a check and which is a fact.
- **`Set a picture` demotes** from the loudest control in the hero to a hover affordance on the
  avatar itself. The record's argument survives the hero.
- **The earned face stops being a name colour.** Verdigris at 3.53:1 on this ground is worse than no
  face. Instead the face becomes a **ring around the avatar** in `--color-iron` /
  `--color-verdigris` / `--color-gold`, plus the existing chip. A ring against `#dcf4f3` reads at any
  of the three inks; a 48px headline does not. The h1 returns to `--room-ink` at 6.35:1 for everyone.
  *(`src/lib/standing.ts:160-164` is unchanged; only `page.tsx:69` stops consuming `face.ink` as the
  h1 colour.)*
- **The four chosen figures** are the four a stranger actually needs and each carries its
  denominator: `89 standing (78–96 at 90%)` · `144 confirmed · 57 accepters` · `£2.9m settled` ·
  `7 failed`. The remaining six move into P7.

### P7 · KEYLINE, DE-COLLIDED

Fix the `24 jobs accepted` / `22 different people accepted their work` collision (`src/lib/social.ts:79,92`
vs `src/lib/standing.ts:104-106`). They are opposite directions of the same verb, 400px apart, and
§AA4 already fixed one of these.

The record has **two halves and should say so**: what you *delivered* and what you *accepted*.
So the ten figures split into two labelled groups on one line:

`DELIVERED — 144 confirmed · 57 people accepted them · 11 fields · 7 failed`
`ACCEPTED — 17 jobs you signed off · 58 counterparties · 1 room`

Renaming `jobs accepted` → **`jobs you signed off`** removes the collision in words rather than in
layout, and it is a truer name for what `gave` counts.

⛔ **And it re-opens a decision (Lens 6):** `standingOf` counts only deliveries. Greta has **zero**
confirmed deliveries and **27 jobs signed off**, and her record reads "New · No accepted deliveries
yet". On a platform whose whole mechanism is *both parties tick*, somebody who has ticked 27 times
has a real counterparty record and the surface says nothing about it. **I am not proposing that
signing off should move the standing score** — that would let a member inflate their own figure by
issuing work, and the score's incorruptibility is the product. **I am proposing a second, separate
band** — an *issuer* record with its own count and its own denominator, sitting beside standing and
never inside it, exactly as `page.tsx:178-184` already reasons about projects. Marked `raised`.

### P8 · THE OTHER-MEMBER RECORD BECOMES A PLACE YOU DO SOMETHING

**Take the mechanism from Clay, refero flow 5869 / screen
`e6d6c14b-5343-4851-bea2-f3140c3f4c46`** (opened): an act initiated **from the profile**, a small
centred confirmation modal that states in one plain sentence exactly what will happen
("We will email Mike Bespalov a personalized invitation to Clay."), `Cancel` / `Send Invite`, and a
**return to the same profile** afterwards — never a route change.

Three acts, ranked, replacing the lone Follow:

1. **Designate a job to them** — primary. Opens the member's open bricks against *their* acceptance
   declaration and says, in one line, which of your open jobs they would take and which they would
   refuse and why. The data exists: `defaultAcceptance()` and `designatedCount()` in
   `src/lib/accept.ts` already run this in the other direction on your own record
   (`page.tsx:148`). **This is the record's reason to exist in a market.**
2. **Ask for a credential** — request that they issue a P4 credential covering named entries. Closes
   the loop the other way: a credential you can *ask for* is the reason the issuer side exists.
3. **Follow** — demoted to the outlined secondary, as in B150's stack.

And a fourth, passive and always on: **"Against what you will accept"** — a one-line verdict panel on
every other-member record reading e.g. *"11 fields overlap yours. Their smallest settled job is
£1.1k; your floor is £2,000."* Nobody asked for it; it is the record read *through* the viewer, which
is what a record is for.

### P9 · THE FOLLOWER LISTS

- **Search and sort in `LayerHead`'s existing `actions` slot** (`src/components/Layer.tsx:70-76`) —
  the prop is already there and unused. `Sort: standing · confirmed · recently worked with you`.
- **Delete the "showing 48" dead end** — the `LIST_CAP` comment at
  `src/app/record/[handle]/[list]/page.tsx:21-25` is right that unbounded arrival animation is a
  fault, but the answer is bounded *motion*, not bounded *content*: render all rows, animate only
  those in view.
- **The card gains what makes a follower worth reading**: their strongest field as a `DomainMark`,
  and — the one that matters — **`worked with you: 3 confirmed`** or `no confirmed work between you`,
  derived from `neighbours()`/`other()` which the record page already imports.
- **Mutual state**: where both follow, the control reads `Mutual` rather than `Following`, so 48
  identical pills stop being 48 identical pills.

### P10 · SMALL, EXACT FIXES

| what | where | fix |
|---|---|---|
| domain bars carry no figures | `page.tsx:324-326` | pass `showValues` to `Columns` |
| repeat discount written, not drawn | `page.tsx:331-340` | draw `29` vs `25.2` as a two-segment `StackBar` with the discount as the shortfall; keep one sentence under it |
| `Rooms` dead chip | `page.tsx:344-358` | when every room hides its roster, render `Refusal` — *"Their rooms hide their rosters. The count is 1; the names are not yours to read."* |
| personal-card ghost button | `page.tsx:366` | `tone="solid"`, not full-width |
| own-record third person | `page.tsx:173,187,196,289`, `Wall.tsx:21` | second person when `isMe` |
| "You are in Kasper Mikkelsen" | `Shell.tsx:107` | a `where` prop so a person-scoped route reads *"Looking at"* |
| 11 dead imports | `page.tsx:8-19` | delete, then use `Stagger`/`StaggerItem` for the wall's arrival |
| odometer text leaks into `innerText` | `draw.tsx` `SpringNum` | `aria-label`/`aria-hidden` on the digit columns as `Dial` already does at `draw.tsx:122` |
| button radii | `Follow.tsx:37,143`, `Picture.tsx:122,127` | `var(--r-pill)` |

---

## REFERENCES

**refero — styles**

| id | what it is | what it supplies here |
|---|---|---|
| `7a8c99db-5ce7-4fa4-b491-8f1fcac18991` | **19–86** — architectural-archive index, black on white | **The furthest reference from this product and the source of P2.** The `Table Row` (padding 5/8, one divider), the `Table Header Cell` (padding-bottom 12, rule under), the full-bleed uncontained list, and the **monumental display figure as composition anchor** → the year monuments in the wall's gutter. *Palette, 0px radius, single-weight type and hairline-tables-as-default are explicitly NOT taken.* |
| `a0f473eb-0310-4df5-b5f6-5bc124ad5954` | **Operate** — "digital ledger, subtle grid", pale cool-green record sheet | The **record-sheet ground** for the wall block (faint ruled lines, not a card); the `muoto` meta-label role (11px / lh 1.46 / `-0.012em`) for column heads; `cinetype`'s staccato `0.175em` tracking for the digest and the column labels. *Inset shadows, 12/4/6px radii and its greens NOT taken.* |
| `654d0238-ed16-49d7-b0af-562a3f1b2cd1` | Spotify (via `SYSTEM-9` §①) | The radius grammar this tab breaks in four places, and the rule that a text tab bar is unrounded links rather than pills (P1). |

**refero — screens (all opened as images)**

| id | what it is | what it supplies |
|---|---|---|
| `fcc38214-685f-463e-8a77-3663ac128ef1` | **Contra** freelancer profile | The horizontal text **section tab bar** under the hero (P1); the **four-cell hairline-divided metric strip** — four figures, chosen, not ten in a scroller (P6); `Get in touch` as the black primary above Follow (P8); **`View all (n)` as a control beside a section head**, which is the shape B2's dead sentence should have had. |
| `bcc36933-6d64-4e15-b63c-2d33975ce94a` | **Contra** profile → Work tab | The same bar with a different section active; confirms the tabs are a persistent frame, not a one-off. |
| `f49451b6-c513-4ab8-9536-1efb402ae825` | **B150** member profile (flow 7977 step 1) | The **labelled identity-field grid** (FULL NAME / HEADLINE / LOCATION / STATUS) → P6; the **badge block** as a separate dense wrapped set; the **left-gutter experience timeline** (mark, uppercase role, right-aligned mono date, detail line) with dozens of entries and no cards → P2's row anatomy; **counts inside tab labels** + `VIEW ALL →` → P1; the ranked `CONNECT` / `FOLLOW` action stack → P8. |
| `e6d6c14b-5343-4851-bea2-f3140c3f4c46` | **Clay** invite-from-profile modal (flow 5869 step 2) | The **act-from-a-profile** shape: small centred modal, one plain sentence naming exactly what will happen, Cancel / Confirm, return to the same profile → P8's three acts and P4's Issue. |
| `f6006801-e01d-4ac8-9ec8-fc2e362a3b4d` | **Duolingo** locked leaderboard | The **empty state as a ghost of the real thing**: five placeholder rows fading down the stack with the real row anatomy preserved, a one-line statement of the condition, one CTA, and a side card naming the mechanism → P5. |

**refero — flows**

| id | name | what it supplies |
|---|---|---|
| `7977` | B150 — *Member profile and follow* | Confirms the two-step journey (long-scroll profile → follow → **the profile stays open**, control updates in place with confirmation). Pantara's `Follow` already does this correctly at `Follow.tsx:43-75`; the flow validates keeping it and adding acts beside it rather than routing away. |
| `5869` | Clay — *Invite Contact to Workspace* | Three steps: profile → confirmation modal → **back to the same profile**. The exact journey shape for P8's "Designate a job to them" and "Ask for a credential". |

**Motion+ — real source**

⛔ **`ReadMcpResourceTool` is disabled in this session**, so the `motion://…` example bodies could not
be opened. `mcp__motion-plus__search-motion-source` (react) was run for *"animated tabs underline
layoutId"*, *"scroll linked progress sticky section navigation"*, *"scroll progress indicator"* and
*"svg path drawing pathLength line"* — the first and third returned the URIs below, the second and
fourth returned nothing. API surfaces below are read from the **installed packages**, which is real
source: `motion-plus@2.12.0` and `motion@13.2.0`.

| URI / file | MotionScore | what it supplies |
|---|---|---|
| `motion://examples/react/shared-layout-animation` | **B** | `layoutId` for P1's travelling tab underline. *Reported by `search-motion-source` as "two elements are animated from one to the other, using Motion for React's simple `layoutId` prop".* **Body not opened — the co-ordinating pass must read it before implementing P1.** |
| `motion://examples/react/exit-animation` | **S** | Already correctly cited and used at `src/components/Credential.tsx:12-17` for the scrim + panel pair. P4 keeps it. |
| `motion://docs/react/react-animate-number` → `node_modules/motion-plus/dist/react-entry.d.ts:80-108` | — | `AnimateNumber` real prop surface: `suffix`, `prefix`, `format`, `transition`, and **`trend?: Trend`** — *"A positive number (e.g. 1) forces digits to always spin upward, wrapping from 9 → 0"*. Used in P4 for the entry count (`trend={1}` — an entry is always an addition). |
| `motion://docs/react/react-svg-animation` (`pathLength`) | — | Already the cited source for the dial arc (`draw.tsx:130-157`, in CSS so it is whole before hydration) and the `Area` line (`draw.tsx:305`). P2's year monuments and P3's band histogram reuse the same at-rest-is-finished pattern. |
| `motion://ui/react/hero-editorial-stagger` → `src/components/motion-ui/stagger-reveal` | — | Already installed. `Stagger` / `StaggerItem` are imported by `page.tsx:9` **and never used** (B11) — the wall's arrival should use them, capped, per `motion.theme.ts`'s `stagger.tight = 0.026`. |
| `motion.theme.ts` | — | Every duration below resolves by name: `snap` 0.14s (tab bar, chips, filters) · `ui` 0.26s (the credential picker's disclosure) · `gentle` 0.58s (room + year monuments on arrival) · **`lively` 0.24s — the only overshoot token, and P4's issued seal is exactly what it is reserved for** · `ambient` 1.9s (not used on this tab; nothing here is perpetual). |

**Deliberately not used:** `Ticker` (nothing on a record scrolls forever), `ScrambleText` (a record
figure that churns would undercut the claim that it is fixed by counterparties), `Cursor`/magnetic
(this is a document, not a showcase), `Curtains` (no route swap belongs inside the record).

---

## SIGNATURE

> ### **THE ISSUED CREDENTIAL — a document you build by ticking your own wall, that you can hand to somebody outside Pantara, and that you can withdraw.**

Nothing else in the product produces an artefact that leaves it. The Market produces jobs, the Wire
produces posts, Money produces figures — all of them live inside Pantara and die there. The
credential is the one object the platform makes *for the world outside it*, and it is the exact
inverse of the tab's central claim: **a member cannot write one word of their record, and they
control every word of what they disclose from it.** Those two sentences together are the record tab
and nothing else on the platform says them.

It is unmistakable from across a room because it is the only 40px-radius document-shaped object in
the product, the only place a `sha256:` digest appears set in tracked mono, the only place the green
`Seal` is struck rather than printed, and the only surface where **the wall itself becomes an
input** — you tick your own confirmed rows and watch the document assemble beside them.

Today it is a 487 × 172px hairline box with square corners, a disabled button, and a security hole
(B1). **A tab whose signature object renders as a disabled control inside a 0px-radius well has not
finished its round.** P4 is the round.

---

## TWO INVENTIONS

### ① VISUAL / MOTION — **THE YEAR MONUMENT, AND THE BAND THAT DRAWS ITSELF AS YOU PASS IT**

**Sourced from:** 19–86 (`7a8c99db-…`) — *"The oversized '19-86' dominates the composition like a
typographic monument, floating over the grid with dramatic scale but no visual weight beyond pure
black ink"* — expressed in Archivo, `--color-ink-4`, on paper.

Each year on the wall is announced by its own numeral set at clamp(56px, 7vw, 96px) in the left
gutter, flush to the first row of that year. Beside it, a **thin horizontal bar in the domain hues of
that year's work** — a one-line stacked bar whose segments are that year's confirmed jobs by field,
so a reader learns the shape of a career in one glance down the gutter.

**Bound to:** the year boundary in `verifiedAt` order — it appears only where the year actually
changes, so a member with one year of work sees one monument, and a member with six sees six. The
bar's segments are counts and carry their figures on hover.

**At rest it is finished** (`SYSTEM-9` motion rule 1): the numeral is at full opacity and the bar is
at its true widths in the served HTML. The motion is the *stroke under the monument* drawing left to
right as that year scrolls into view, via the same `pathLength` mechanism already used for the dial
(`draw.tsx:140-157`) — CSS `stroke-dashoffset` from the arc's own length to zero, resting at zero.

**Reversed how:** run it right-to-left and it reads as a year *closing* rather than opening, which is
wrong — the wall is ordered newest-first and the eye travels down into the past. **Direction carries
the reading order.** Count is bounded by the number of distinct years (6 at most on this seed), not
by the number of rows — which is the fix for `SYSTEM-9` motion rule 3, the rule 144 spring-animated
wall rows would break.

### ② FUNCTIONAL — **"AGAINST WHAT YOU WILL ACCEPT" — every other member's record, read through your own declaration**

On any record that is not yours, a panel that says in plain figures what this person means **for
you**, computed from the acceptance declaration you already set in the Workshop
(`src/lib/accept.ts` — `defaultAcceptance()`, `designatedCount()`, already consumed on your own
record at `page.tsx:137-150`):

> **Against what you will accept**
> 11 of their 11 fields are fields you take.
> Their smallest settled job is £1.1k. **Your floor is £2,000** — 4 of their 144 rows fall under it.
> They take payment on confirmation. **So do you.**
> **3 of your 9 open jobs would be designated to them today.** → *Designate one*

**Bound to:** your own `Acceptance` record, which today only ever reads in one direction. **The
invention is the direction.** The declaration was built so work finds *you* while you sleep; nobody
turned it around and pointed it at a person. A record is currently a monologue about a stranger; this
makes it an answer to the only question a reader actually has, which is *should I work with them*.

**And it follows the chain, per Lens 4.** Every line is a route: the fields line filters the wall to
the overlap; the floor line filters to the rows under it; the designate line opens P8's confirmation
modal. Nothing here is a fact you read and leave.

**Reversed how:** if you have set no declaration, it does not guess and it does not hide — it renders
a `Refusal`: *"You have not said what you will accept, so there is nothing to test this record
against. → Say it once."* — which is `SYSTEM-9` §⑤.4 and §⑤.5 in one panel, and it turns the
other-member record into the best recruiting surface the declaration has.

**Why it does not weaken the central claim:** it writes nothing to their record and changes no
figure on it. It is *your* declaration rendered against *their* confirmed rows — a read, computed
live, that belongs to the viewer. Their record stays a thing only their counterparties can move.

---

## PROPOSED — shared

⛔ **Requests for the co-ordinating pass. No file below is touched by this tab.**

1. **`src/components/Follow.tsx:37` and `:143` — button radius.** `--r-sm` and a raw `10` on
   `<button>`. Both must be `var(--r-pill)` under `SYSTEM-9`'s radius grammar. Read by 4 tabs
   (`life`, `record`, `societies`, `work`), so the fix lands everywhere at once.
2. **`src/components/Picture.tsx:122` and `:127` — button radius.** Two raw `10` literals on
   `<button>`. Read by 7 tabs. Same fix. **The raw literals should become token references even if
   the value is kept** — a number in a style object cannot be swept.
3. **`src/components/Shell.tsx:107` — "You are in".** Correct for a place, wrong for a person:
   `/record/kasper` reads *"You are in Kasper Mikkelsen"* and `/record/bea/followers` reads *"You are
   in Bea Whitmore · Followers"*. Request a `where?: string` prop so person-scoped routes can say
   *"Looking at"*. `/life/[handle]`, `/venture/[id]` and `/society/[id]` have the same shape.
4. **`src/components/draw.tsx` — `SpringNum` leaks its odometer into the accessible text.** Every
   `SpringNum` on the page contributes `9 0 1 2 3 4 5 6 7 8 9 0 1 …` to `document.body.innerText`.
   `Dial` already solves this on its `<svg>` at `draw.tsx:122-123`; `SpringNum` needs the same
   `aria-label` on the wrapper and `aria-hidden` on the digit columns. **Read by 18 tabs — this is
   one fix worth 18 surfaces**, and it is also an SEO/GEO fault the `/seo` tab will care about.
5. **`src/components/Wall.tsx` — the P2 rewrite and the P5 empty state.** `ROUTES.md` lists `Wall.tsx`
   as record-owned, but `bandOf()` is exported from it and imported by `Credential.tsx`; confirm no
   other tab has picked it up before the row markup changes.
6. **`src/components/Layer.tsx` `LayerHead` `actions` slot is unused by every caller** I checked. It
   is already in the signature at `:70-76`. Either the callers should use it (P9 wants it) or it
   should be removed — a prop nobody passes is a decision nobody made.
7. **`src/lib/social.ts:92` — rename the `jobs accepted` label.** It counts issuer-side sign-offs and
   sits next to a counterparty-side figure on the same line. Proposed: **`jobs you signed off`** /
   `jobs they signed off`. `keyInfoFor` is consumed by `record` and `life`; changing the string is
   safe, changing the quantity is not.
8. **`src/lib/seed.ts` — title and bio repetition is now visible as a product fault, not a data one.**
   29 wall rows drawn from 9 sentences and follower bios repeated verbatim across members make the
   record surface read as fabricated at exactly the moment it is asking to be trusted. Request: widen
   the title and bio pools, or key them on `hash(handle + code)` rather than on domain alone. **This
   is the single cheapest change that would most improve how serious the wall looks.**
9. **`src/lib/standing.ts` — the issuer record (Lens 6, marked `raised`).** `standingOf` counts
   deliveries only. Greta: 0 confirmed, 27 signed off, reads "New". A member who has ticked 27 times
   has a counterparty record and no surface says so. **Not** proposed as an input to the score — that
   would make the one incorruptible figure inflatable. Proposed as a **separate band beside it**, in
   the shape `page.tsx:178-184` already uses for projects. Decide once, for `record`, `life`,
   `network` and `race` together.
10. **`src/app/globals.css:78` — `--color-verdigris: #0e8f6f` is unusable on the record ground.**
    Measured 3.53:1 on `#dcf4f3` against 6.35:1 for the default ink, so tier 2 makes the name harder
    to read than no tier at all. Either darken it, or — better, and what P6 assumes — **stop using
    the face ink as a text colour anywhere** and make earned faces a ring/mark treatment. Affects
    `record`, `race`, `life`, `network`.
11. **A `Credential.tsx` privacy invariant worth generalising:** a component that redacts in one
    place and not in another on the same screen is a class of bug, not an instance. Request that the
    co-ordinating pass grep every `b.visibility` consumer and confirm each one has a matching
    redaction path. `Wall.tsx:30` has one; `Credential.tsx:27-31` does not.
