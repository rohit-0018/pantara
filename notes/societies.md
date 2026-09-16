# societies — round 2

**Tab:** The Societies · `/societies` · `/society/[id]`
**Owned files:** `src/app/societies/page.tsx` · `src/app/society/[id]/page.tsx` · `src/components/Probe.tsx` · `src/components/SocietyCard.tsx`
**Read at 1440 and 390 on the running dev server (3300), Chromium via Playwright. Nine routes opened: `/societies` and all nine rooms.**

> ⛔ **ONE SOURCE WAS UNREACHABLE AND I AM SAYING SO RATHER THAN FILLING THE GAP.**
> `search-motion-source` (Motion+ MCP) **works** and returned the `motion://…` URIs cited below.
> **`ReadMcpResourceTool` is not exposed in this session**, so I could not resolve a single
> `motion://…` URI into its source text. `WebFetch` on `https://examples.motion.dev/react/path-drawing`
> returns the page metadata and a "View source" button, not the code. **So every motion proposal below
> is written against APIs I verified LOCALLY in `node_modules` and against patterns already pasted into
> this repo** — `node_modules/motion-plus/dist/react-entry.d.ts` (exact signatures quoted), `draw.tsx:92`
> (`AnimateNumber`), `draw.tsx:272` (`pathLength={1}`), `Ticker.tsx:62` / `Tape.tsx:83` (Motion+ `Ticker`),
> `motion-ui/stagger-reveal/index.tsx` (pasted Motion UI source). **No shape and no duration below is
> invented at my desk; where I could not read the example, I say which URI it came from and which
> in-repo file already demonstrates the same API.**

---

## MEASURED

### `/societies`

| | 1440 × 900 | 390 × 844 |
|---|---|---|
| document height | **3552px** | **6528px** (7.7 viewports) |
| horizontal overflow | none | none |
| `box-shadow` count | **0** ✓ | 0 ✓ |
| `.arrive` / inline-transform elements | **82** | **82** (identical — the count does not shrink for mobile) |

**Band offsets, measured from `getBoundingClientRect().top + scrollY`:**

| band | top @1440 | height | top @390 | height |
|---|---|---|---|---|
| Doorway hero | 0 | **918** | 0 | 921 |
| `#mine` Your rooms | 918 | 712 | 921 | 1717 |
| `#work` **"How doors work"** | 1660 | 193 | 2668 | 514 |
| Build a room | 1884 | 523 | 3212 | 570 |
| The trail | 2436 | 633 | 4405 | 1300 |
| `#open` **In the directory** | **3099** | 373 | **5734** | 714 |

> **The directory — the only reason a stranger opens this tab — begins at 87% of the page at 1440 and
> 88% at 390.** On a phone that is 6.8 viewports of scrolling past your own rooms, a glossary, a form you
> cannot complete, three prose boxes and eight near-identical trail rows. The hero alone is **918px, 26%
> of the desktop page**, because `Doorway`'s default `shape="ask"` sets
> `minHeight: calc(100dvh - var(--topbar) - 120px)` (`Doorway.tsx:76`).

**Radii present on `/societies`** (computed, counted): `10px`×65 · `20px`×25 · `9999px`×23 · `14px`×17 ·
`1.5px`×10 · `3px`×7 · `2px`×5 · `5px`×1 · `40px`×1.
All five platform tokens present and correct. **No `8px` and no `99px` on this tab** — the two faults
`SYSTEM-9.md` §② flags elsewhere are not here. The sub-pixel values are hairline rules and SVG `rx` on
drawn figures. ⚑ **The one stray is `5px`, and it is shared chrome, not this tab: `Shell.tsx:120` (the
`⌘K` kbd) and `ClerkDoc.tsx:104`. Reported under `## PROPOSED — shared`.**

**Room hues on the five "Your rooms" cards, in render order:**
Assurance → RS magenta · First Cheque → CP gold · The Bench → IT sky · Ostium Core → CP gold · Reorg → RS magenta.
Assigned `ROOM_HUES[hash(s.id) % 12]` (`societies/page.tsx:24,32`). **Two pairs collide, and not one of
the five matches the field the room actually works in.** The Assurance Room's bar is `domains: ["SC"]`
(crimson) and it renders magenta.

**Grid:** `repeat(auto-fill, minmax(304px, 1fr))` → 4 columns at 1440 with 5 cards, so row 2 is a single
orphan card 304px wide beside 1000px of nothing.

### `/society/[id]` — the two-column grid, measured

| room | my status | left column | right aside | dead space |
|---|---|---|---|---|
| `assurance` | member | 1681px | 796px | **885px of empty aside** |
| `ew-counsel` | outside, wall `members` | **143px** | 936px | **793px of empty main column** |
| `quiet-capital` | outside, wall `admins` | **143px** | 673px | 530px |
| `night-shift` | outside, wall `members` | **143px** | 638px | 495px |
| `marlstone-reg` | outside, wall `admins` | **143px** | 392px | 249px; whole page only 1045px |

> **On every room you are outside of, the refused read — the most interesting state this product has —
> is a 143px grey box in a 1000px column, next to a 400–950px sidebar of other people's business.**
> The aside itself is correctly `position: sticky; top: 0px` (verified in the browser), so the Wire's
> scroll fault is **not** repeated here; the fault is that it outlives its content in both directions.

### Interaction, measured by driving it

- **Probe defaults** (6 confirmed / standing 62) → **"50 or more"**. Every room is capped at 50 members
  (`seed.ts`, `cap: 50`), so the tab's default question returns the one band that cannot inform a decision.
- **Sliders at 40 / 99** → **"Under 5"**.
- **Ten presses of the identical question** returned the identical band ten times and burned all ten
  allowances. Eleventh press: button disabled, label "Ten questions used this window".
- **Reload → "10 questions left."** The budget is component state.
- `/society/marlstone-reg`: the content region contains **exactly one interactive element** — the owner's
  name link. There is no way to apply to the only room in the product whose route is `application`.

---

## BROKEN

### ⛔ 1 · The content wall does not condition the read. It is printed above the refusal that denies it.

`src/app/society/[id]/page.tsx:82`
```tsx
<KeyLine figures={keyInfoSociety(id)} />
```
is rendered **outside both walls** computed twenty lines above it at `:41` and `:42`.
`src/lib/social.ts:121-137` takes no viewer and counts unconditionally:
```ts
export function keyInfoSociety(id: string): KeyFigure[] {
  const members = MEMBERSHIPS.filter((m) => m.society === id);
  const scoped  = BRICKS.filter((b) => b.society === id);
  const done    = scoped.filter((b) => ["verified", "settled"].includes(b.state));
  const money   = done.reduce((t, b) => t + b.consideration.reduce((s, p) => s + p.gbp, 0), 0);
```

**Reproduce — `http://localhost:3300/society/marlstone-reg` at 1440.** Chips read *Roster hidden ·
Content: admins · Not in the directory*. The hero figure reads `—  roster withheld`. **Sixty pixels
below it the KeyLine prints:**

> `7` members · `23` jobs scoped to it · `20` confirmed inside · **`£974k` settled inside** · `11` fields · `4mo` open

**and three hundred pixels below that:**

> *Roster withheld — This room hides its membership. From outside there is no count at all.*

Same on `/society/quiet-capital` (15 members, £751k) and `/society/ew-counsel` (26 members, £1.1m behind
a members-only wall). **This is the tab's constraint broken in the plainest possible way: the read does
not return nothing, it returns everything, and the interface then claims it returned nothing.**

### ⛔ 2 · The hero figures leak the same thing, and line 74 shows the author knew

`[id]/page.tsx:74-76` — line 74 gates members correctly and the next two lines undo it:
```tsx
<Fig v={canSeeMembers ? roster.length : null} l={canSeeMembers ? "members" : "roster withheld"} … />
<Fig v={jobs.length} l="jobs in this room" hue="var(--color-brand)" cap={s.cap} />
<Fig v={jobs.filter((b) => ["verified","settled"].includes(b.state)).length} l="confirmed here" … />
```

### ⛔ 3 · The index card hides the roster and publishes the deal flow

`src/app/societies/page.tsx:29,36-38`
```tsx
const hidden = s.hideMembers && !mineIds.includes(s.id);
counts: hidden ? { members: null, scoped: null, confirmed: null }
               : { members: roster.length, scoped: jobs.length, confirmed: inside.length },
```
`contentWall` is never consulted. `England & Wales Counsel` (wall `members`, not mine) prints
*26 members · 21 jobs scoped · 19 confirmed* — directly contradicting this page's own copy at
`societies/page.tsx:144`: *"Conversation, membership and deal flow hide separately. An outsider gets no
count, not a zero."*

### ⛔ 4 · The door asserts a clause it never evaluates

`[id]/page.tsx:44-48`
```tsx
const clears = s.bar
  ? { delivered: mySt.delivered >= s.bar.minDelivered, standing: mySt.score >= s.bar.minStanding }
  : null;
const failedClause = clears && !clears.delivered ? `jobs confirmed ≥ ${s.bar!.minDelivered}`
  : clears && !clears.standing ? `standing ≥ ${s.bar!.minStanding}` : null;
```
A `Society["bar"]` has **five** clauses (`types.ts:315-321`): `minDelivered`, `minStanding`, `domains`,
`capital`, `entityKind`. Two are tested. `bar.domains` is rendered as a requirement at `:102-107` and
`bar.capital` at `:108-113`, and neither is ever compared to the member record. Then `:123`:
```tsx
<ActBtn label="Join — you clear every clause" tone="brand" … />
```

**Reproduce — `/society/ew-counsel`.** The panel shows ✓ Jobs confirmed 29/3, ✓ Standing 89/55, then
`Fields · [Legal]` **with no tick, no cross and no evaluation**, then a 1250px-wide persimmon bar reading
**"Join — you clear every clause."** `first-cheque`'s bar is
`{ minDelivered: 0, capital: ["1m-10m","over-10m"], domains: ["CP"], minStanding: 0 }` (`seed.ts:200-202`)
— under this code it admits literally anybody.

**This is the same fault as #1 seen from the other side: a refusal that fails to name its clause, and an
admission granted on clauses that were never read.**

### ⛔ 5 · An entire admission route has no control

`[id]/page.tsx:125-127` — the `route === "application"` branch renders one sentence and nothing else:
```tsx
) : (
  <span style={{ fontSize: 14.5, lineHeight: 1.55 }}>You apply and an admin decides. A refusal names its reason.</span>
)}
```
The only room with `route: "application"` is `marlstone-reg` (`seed.ts:222`), which is also
`inDirectory: false`, so it never appears on `/societies` either. **The product ships three admission
routes and one of them is unreachable in both directions.** The index even counts it — *"By application ·
1 room uses this"* — pointing at a room you cannot find or apply to.

### ⛔ 6 · The invitation route has no control either

`[id]/page.tsx:90-93` and `societies/page.tsx:45` both promise *"a private code resolves to this room."*
`ADMIN_TRAIL` records it happening (`content.ts:634`: *"Invitation issued against a private code resolving
to one room"*). **There is no code input anywhere on this tab, and no invite control anywhere on this
tab.** Four of nine rooms are invitation-only.

### ⛔ 7 · Two inputs that write nothing, beside a button that re-asks one of them

`societies/page.tsx:125-126`
```tsx
<input placeholder="Name the room" style={{ height: 46, … }} />
<input placeholder="What is it for?" style={{ height: 46, … }} />
```
No `value`, no `onChange`, no `name`, no `form`. Verified in the browser:
`[{"ph":"Name the room","name":"","form":false},{"ph":"What is it for?","name":"","form":false}]`.
Then `:130`:
```tsx
<ActBtn label="Create the room" … kind="asks" placeholder="What is the room for?" … />
```
— the button opens its own prompt asking the question the second dead input already asked.
**Rule 13: a control that does nothing cannot be shipped.** Three of them, in one panel.

### ⛔ 8 · The navigation lies about where it goes, and about what it counts

`societies/page.tsx:83-86`. Verified by resolving every in-page anchor in the browser:

| label | href | heading it actually lands on |
|---|---|---|
| Your rooms · 5 · you are a member | `#mine` | Your rooms ✓ |
| **Open to apply · 2 · taking applications** | `#open` | **"In the directory"** |
| **Work behind a door · 98 · scoped to your rooms** | `#work` | **"How doors work"** |

- `#work` is `<section id="work">` at `:100`, the **glossary**. **There is no section anywhere on this
  page that shows the 98 jobs.** A figure with nothing behind it.
- `directory` (`:54`) is `inDirectory && !mine` = `ew-counsel` (route `bar`) + `night-shift` (route
  `invitation`). **Neither takes applications. The true count of reachable rooms taking applications is 0.**

### ⛔ 9 · The admin trail is not scoped to anything

`societies/page.tsx:62` — `ADMIN_TRAIL.filter((e) => e.scope !== "platform").slice(0, 8)`. No membership
test. At 1440 the index prints four rows inside **England & Wales Counsel**, a room the reader is not in
and whose content wall is `members`:

> `removal` Joon-ho Park → Chidinma Eze *in England & Wales Counsel* — "Removed. Completed and verified rows remain in place and marked."
> `restriction` Tarek Mansour → Greta Söderberg *in The Bench* — "Barred from taking new bricks."

`[id]/page.tsx:38` does the same on the detail page and shows it to non-members. **Nothing in the product
states the trail is public. Publishing removals, restrictions and promotions — naming both actor and
subject — to people outside the room is a decision nobody made.**

### ⛔ 10 · The probe enforces neither half of what it advertises

`src/components/Probe.tsx:23-34`
```tsx
const [asked, setAsked] = React.useState(0);
const ask = () => {
  if (asked >= LIMIT) return;
  const n = counts.filter((c) => c.delivered >= delivered && c.standing >= standing).length;
  setAnswer(BANDS.find((b) => n <= b.max)!.label);
  setAsked((a) => a + 1);
};
```
1. **The budget is component state — a reload restores all ten.** Measured: ten presses → "0 questions
   left"; F5 → "10 questions left". The rate limit is theatre.
2. **Ten identical questions cost ten allowances.** A misclick is charged as enumeration.
3. **The banding leaks anyway.** `BANDS[0]` is `{ max: 4, label: "Under 5" }` — it includes 0 and 1. Walk
   the standing slider one notch at a time and watch for the flip to "5 to 9" and you have binary-searched
   the distribution the bands exist to hide. With an unlimited budget, exactly.
4. **"a window" is never defined.** `:58` — *"A band, not a count. Ten questions a window."* Which window?
5. `:55` renders **"1 questions left"**.

### 11 · Three of the five rooms you are in have no conversation, and no line saying so

`[id]/page.tsx:37` `const thread = THREADS.find((t) => t.society === id);` → `:136` `{thread && (…)}`.
`content.ts:432` only builds society threads for `SOCIETIES.slice(0, 4)` — assurance, ew-counsel,
night-shift, first-cheque. **`the-bench`, `ostium-core` and `reorg` render no conversation and no empty
state at all; the section simply is not there.** `SYSTEM-9.md` §⑤.5: *an empty state says what fills it and
who fills it.* A private room whose defining feature is its private talk shows a blank.

### 12 · Every room's conversation is the same conversation

`content.ts:436-444` — one seven-line script with `${s.name}` interpolated. Open `/society/assurance` and
`/society/first-cheque` and you read the same seven messages twice, down to Pantara's reply. **This is the
sharpest instance of "certain tabs are repetitive" I found: it is repetitive within one tab.**

### 13 · The trail is nine sentences

`content.ts:626-636` — one fixed `detail` string per `kind`. On `/societies` **three of the eight rows are
byte-identical** ("Removed. Completed and verified rows remain in place and marked.") and two more are
("Promoted to admin."). Eight grey bars, five distinct sentences.

### 14 · Two figure rows say the same thing sixty pixels apart

`[id]/page.tsx:73-77` (hero `Fig`s) and `:82` (`KeyLine`). `members`, `jobs`, `confirmed` appear twice on
**every** room page. At 390 they stack directly on top of one another — 26/21/19 then 26/21/19 — and the
KeyLine's fourth item is under the scroller's fade.

### 15 · The roster dead-ends at 14 of 26

`[id]/page.tsx:219-220` — `maxHeight: 300, overflowY: "auto"` and `roster.slice(0, 14)`. Assurance has 26
members. Twelve of them are unreachable, there is no "see all", and **there is no `/society/[id]/members`
route to link to.** An inner scroll region inside a page that already scrolls.

### ⛔ 16 · The only admin panel is gated on a condition the reader's only admin room cannot meet

`[id]/page.tsx:242` — `{isAdmin && apps.length > 0 && (…)}`.
`seed.ts:261` — `for (const s of SOCIETIES.filter((x) => x.route !== "invitation"))`.
The reader is **admin of `reorg`** (`seed.ts:255`), and `reorg` is `route: "invitation"`. Therefore
`APPLICATIONS` for reorg is empty, therefore the panel never renders. **Reproduce: `/society/reorg`. The
topbar says "You are admin here" and the roster shows Ines Okonkwo-Barreto · admin. There is no admin
surface on the page at all** — no invite, no promote, no remove, no set-the-bar, no change-the-wall, no
issue-a-code, no archive. An admin's powers exist only in the trail as things that happened to other people.

### 17 · No escalation on this tab

`src/lib/escalation.ts` is imported by neither societies file. A room is where two members who disagree
about a job actually are; `gateFor(handle, brick)` exists and is wired into the Market, the Workshop, Life
and Premium. **There is no route from a room to it.**

### 18 · Dead code and unused imports

`societies/page.tsx:223-230` — `function Fig({ v, l, hue })` is declared, uses `SpringNum`, and **is never
called**. Imported and never rendered: `Link`, `Room`, `Shelf`, `Tile`, `Btn`, `Refusal`, `Empty`, `Money`,
`Columns`. Imported and never referenced: `APPLICATIONS`, `MEMBER_BY_HANDLE`, `CAPITAL_BAND_LABEL`,
`DOMAIN_BY_ID`, `totalGbp`. (Verified by grepping for the JSX element and the identifier; the only
`SpringNum` call site on the file is inside the dead `Fig`.)

### 19 · Seed junk and a raw radius

- `src/lib/seed.ts:227` — `owner: "wei" in {} ? "weizhang" : "weizhang"`. The test is always `false` and
  both branches are the same string.
- `SocietyCard.tsx:81` — `borderRadius: 20` as a raw number instead of `var(--r-card)`.

---

## PROPOSED

Two decisions of my own, per `BRIEF-4.md` §T, taken and marked `raised` rather than asked:

> **`raised` ①** — **A room's hue is its FIELD, never a hash.** `SYSTEM-9.md` §② says a domain hue means
> one thing: a field. `hash(s.id) % 12` spends twelve hues on decoration and is the one place on this tab
> that breaks the shared language outright. Derived instead from the bar's stated domain, falling back to
> the modal domain of the jobs scoped to the room. Then a wall of rooms is a map of the market, and a
> member who has learned that crimson is Compliance reads the directory without labels.
>
> **`raised` ②** — **The index is a REGISTER, not a card grid**, grouped by door, ordered by whether you
> are through it. Sourced below; it is the composition furthest from what this product already looks like.

### A · THE REFERENCE, AND WHY THIS ONE

`BRIEF-4.md` §T binds: build from the reference **furthest** from what this product already looks like.
Pantara today is pale paper, 40px colour rooms and 304px card grids. The furthest composition that still
does this tab's job is **the register** — full-bleed rows on 1px rules, a count as the heading, a filter
line, and small uppercase group eyebrows over bold group headings.

**Taken from `19–86` (refero style `7a8c99db-5ce7-4fa4-b491-8f1fcac18991`, opened in full):** its
`Table Row` and `Table Header Cell` components, verbatim as rhythm —
> *"A single line item in a list with `paddingTop: 5px`, `paddingBottom: 8px`, and a `border-bottom` of 1px solid Obsidian Black."*
> *"Headers for tabular data, with `paddingBottom: 12px` and a `border-bottom` of 1px solid."*
> *"Structure content primarily in tabular or list formats with clear 1px solid dividers."*
> *"Do not use a `pageMaxWidth`; allow content to span the full width."*
> *"Leverage the large display weight for dominant display elements to infuse monumental scale without visual heaviness."*

**Taken from Twitch Careers (refero screen `236501e4-ec40-485a-b785-67daa2622fe8`, image OPENED at full
size):** the exact page shape — a count as the heading (**"65 jobs"**), one filter row (search + two
selects), an alert callout above the list, then **grouped** sections: a 10px uppercase eyebrow
("G&A", "GTM", "Product & Engineering") over a bold group heading ("Finance", "Legal"), then two-line
rows on hairlines with an inline chip where a row is distinguished.

**Taken from `Index` (refero style `e8ec7aaa-65ae-418c-a31b-8365266eac77`, opened in full):** its surface
table — level 1 canvas, **level 2 is a FILLED band, not a lighter one** (*"Ink Black — elevated card
backgrounds, banner sections and strong visual grouping zones"*). That is how a row you are already
inside of is marked: the row **fills** with the room's `solid` and inverts, rather than getting a badge.

⛔ **NOT taken from any of the three:** their palettes (all monochrome), their `0px` radius, their fonts.
Ground stays `--color-paper`, ink stays `--color-ink`, rows are `--r-sm`, chips are `--r-pill`, the room
band stays `--r-room`. Pantara's radius grammar is not a reference's to move.

### B · THE READ, FIXED FIRST — one function, three nulls

Every leak in `BROKEN` #1–#3 is the same missing function. **The wall must be evaluated once, at the read,
and every surface must consume its output.** Proposed new file, `src/lib/room.ts`:

```ts
import { MEMBERSHIPS, BRICKS, MEMBER_BY_HANDLE } from "./seed";
import { standingOf } from "./standing";
import type { Society, CapitalBand, DomainId } from "./types";

/** What one viewer may read of one room. Three walls, evaluated once. */
export type RoomRead = {
  /** the roster wall */
  roster: { handles: string[]; count: number } | null;
  /** the deal-flow wall — jobs, confirmations and money are ONE permission */
  flow: { scoped: number; confirmed: number; settledGbp: number; fields: number } | null;
  /** the conversation wall */
  talk: boolean;
  /** the clause that withheld each, named, for the surface to print */
  refusedBy: { roster: string | null; flow: string | null; talk: string | null };
};

const WALL_CLAUSE = {
  members: "contentWall = members · you are not on the roster",
  admins:  "contentWall = admins · you are not an admin here",
  hidden:  "hideMembers = true · no count is returned from outside",
} as const;

export function readRoom(s: Society, viewer: string): RoomRead {
  const roster  = MEMBERSHIPS.filter((m) => m.society === s.id);
  const mine    = roster.find((m) => m.handle === viewer);
  const isAdmin = mine?.role === "admin" || mine?.role === "owner";
  const inside  = s.contentWall === "public" || (s.contentWall === "members" && !!mine) ||
                  (s.contentWall === "admins" && isAdmin);
  const seeRoster = !s.hideMembers || !!mine;

  const jobs = inside ? BRICKS.filter((b) => b.society === s.id) : [];
  const done = jobs.filter((b) => ["verified", "settled"].includes(b.state));

  return {
    roster: seeRoster ? { handles: roster.map((m) => m.handle), count: roster.length } : null,
    flow: inside ? {
      scoped: jobs.length, confirmed: done.length,
      settledGbp: done.reduce((t, b) => t + b.consideration.reduce((x, p) => x + p.gbp, 0), 0),
      fields: new Set(jobs.map((b) => b.domain)).size,
    } : null,
    talk: inside,
    refusedBy: {
      roster: seeRoster ? null : WALL_CLAUSE.hidden,
      flow:   inside ? null : WALL_CLAUSE[s.contentWall === "admins" ? "admins" : "members"],
      talk:   inside ? null : WALL_CLAUSE[s.contentWall === "admins" ? "admins" : "members"],
    },
  };
}
```

**Then `keyInfoSociety` takes a viewer and returns `absent: true` figures rather than numbers** — the
`KeyFigure` type at `social.ts:72` already carries `absent?: boolean` and `KeyLine` already renders it
smaller and in `--color-ink-3` (`Follow.tsx:96`). **The mechanism to say "withheld" in that row already
exists and is unused.** Proposed replacement for `social.ts:121-137`:

```ts
export function keyInfoSociety(id: string, viewer: string): KeyFigure[] {
  const s = SOCIETIES.find((x) => x.id === id)!;
  const r = readRoom(s, viewer);
  const since  = MEMBERSHIPS.filter((m) => m.society === id).map((m) => m.since);
  const months = Math.max(1, Math.round((NOW - (since.length ? Math.min(...since) : NOW)) / (30 * DAY)));
  const held = (clause: string): KeyFigure => ({ value: "withheld", label: clause, absent: true });
  return [
    r.roster ? { value: n(r.roster.count), label: "members" } : held(r.refusedBy.roster!),
    ...(r.flow ? [
      { value: n(r.flow.scoped),    label: "jobs scoped to it" },
      { value: n(r.flow.confirmed), label: "confirmed inside" },
      { value: `£${n(r.flow.settledGbp)}`, label: "settled inside" },
      { value: n(r.flow.fields),    label: r.flow.fields === 1 ? "field" : "fields" },
    ] : [held(r.refusedBy.flow!)]),
    { value: months >= 24 ? `${Math.floor(months / 12)}y` : `${months}mo`, label: "open" },
  ];
}
```

⚑ **`social.ts` is shared (4 tabs). The signature change is queued under `## PROPOSED — shared`, not made
here.** `keyInfoVenture` and `keyInfoFor` are untouched; only `keyInfoSociety` gains a viewer.

**And the copy, which is the whole point of the constraint.** The refusal never says "no access". It says:

> **The read returned nothing, and here is the clause.**
> `contentWall = members` · you are not on the roster.
> Twenty-three jobs may or may not be scoped here. This page does not know, because it did not ask.

### C · THE DOOR, FIXED — all five clauses, and the one you failed

Proposed, in the same `src/lib/room.ts`:

```ts
export type Clause =
  | { kind: "delivered"; need: number; have: number; met: boolean }
  | { kind: "standing";  need: number; have: number; met: boolean }
  | { kind: "fields";    need: DomainId[];    have: DomainId[];  met: boolean }
  | { kind: "capital";   need: CapitalBand[]; have: CapitalBand; met: boolean }
  | { kind: "kind";      need: string[];      have: string;      met: boolean };

export const CLAUSE_TEXT: Record<Clause["kind"], (c: Clause) => string> = {
  delivered: (c) => `jobs confirmed ≥ ${(c as Extract<Clause,{kind:"delivered"}>).need}`,
  standing:  (c) => `standing ≥ ${(c as Extract<Clause,{kind:"standing"}>).need}`,
  fields:    (c) => `you work in ${(c as Extract<Clause,{kind:"fields"}>).need.join(" or ")}`,
  capital:   (c) => `capital band is ${(c as Extract<Clause,{kind:"capital"}>).need.join(" or ")}`,
  kind:      (c) => `you are ${(c as Extract<Clause,{kind:"kind"}>).need.join(" or ")}`,
};

/** Every clause the room states, each answered. Never a subset. */
export function clausesFor(handle: string, s: Society): Clause[] {
  if (!s.bar) return [];
  const m = MEMBER_BY_HANDLE[handle]; const st = standingOf(handle); const b = s.bar;
  const out: Clause[] = [
    { kind: "delivered", need: b.minDelivered, have: st.delivered, met: st.delivered >= b.minDelivered },
    { kind: "standing",  need: b.minStanding,  have: st.score,     met: st.score     >= b.minStanding  },
  ];
  if (b.domains.length)  out.push({ kind: "fields",  need: b.domains, have: m.domains,
                                    met: b.domains.some((d) => m.domains.includes(d)) });
  if (b.capital.length)  out.push({ kind: "capital", need: b.capital, have: m.capital,
                                    met: b.capital.includes(m.capital) });
  if (b.entityKind)      out.push({ kind: "kind",    need: b.entityKind, have: m.kind,
                                    met: b.entityKind.includes(m.kind) });
  return out;
}

export const clearsBar = (h: string, s: Society) =>
  s.route === "bar" && !!s.bar && clausesFor(h, s).every((c) => c.met);

/** The single clause a refusal names. The nearest miss, so the copy is actionable. */
export function failedClause(h: string, s: Society): Clause | null {
  return clausesFor(h, s).find((c) => !c.met) ?? null;
}
```

The join button then **cannot** say "you clear every clause" unless it does:
```tsx
{clears
  ? <ActBtn label={`Join — all ${cl.length} clauses clear`} tone="brand" size="md" kind="decides"
      ask="Joining puts your handle on the roster, which members can read."
      done="Joined — you are on the roster" />
  : <Refused clause={failed!} />}
```

### D · THE SIGNATURE OBJECT — **THE LATCH**

⛔ `SYSTEM-9.md` §③.4: *a tab with no signature object has not finished its round.* The card's
"constellation" is not one — it is an avatar row on a generated stripe, the same stripe on all nine cards,
and it says nothing about what this tab is for. **This tab is about one thing: a door with stated
conditions.** So the object is the door's mechanism, drawn.

**The Latch is N short vertical bars, one per clause the room states, standing on a baseline. A met
clause's bar is DOWN — laid flat along the baseline. When every bar is down they form one unbroken
horizontal rule: the threshold, crossed.** Nothing else in this product draws a multi-clause gate; the
Race has a rung ladder, the block has elbows, the brick has a cut corner, and none of them is this.

It is the **same object at three scales**: 22px on a register row, 64px in a Doorway way, 180px on the
detail page. Read at a glance: how many bars, how many still standing.

```tsx
"use client";
import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { useMotionUITransition } from "@/components/motion-ui/ui-theme";
import type { Clause } from "@/lib/room";

/* MOTION SOURCE · two, and both are already in this repo.
   · the bars fall on `motion`'s spring, resolved BY NAME from motion.theme.ts
     through `useMotionUITransition` (SYSTEM-9 §④; the hook is
     motion-ui/ui-theme/index.ts:197). `lively` is the only token allowed to
     overshoot and this is one of its two sanctioned events — a gate opening is
     good news. A clause that is NOT met uses `ui`, which does not overshoot,
     because a refusal that bounces reads as a joke.
   · the threshold rule draws end to end with Motion's `pathLength`
     (motion://docs/react/react-svg-animation), the identical API this repo
     already ships at draw.tsx:272 (`pathLength={1}`).
   ⛔ AT REST IT IS FINISHED. Every bar's resting rotation is its TRUE state and
   is in the server's markup; `initial={false}` so nothing renders a start
   value. The animation exists only for the transition between two true states,
   which on this tab is a real event: a room raising or lowering its bar. */

export function Latch({ clauses, size = 22, hue, label }: {
  clauses: Clause[]; size?: number; hue: string; label?: string;
}) {
  const reduced = useReducedMotion();
  const open = clauses.length > 0 && clauses.every((c) => c.met);
  const lively = useMotionUITransition("lively");
  const ui = useMotionUITransition("ui");
  const w = Math.max(size, clauses.length * (size * 0.42));
  const bar = size * 0.20, base = size * 0.86;

  return (
    <svg width={w} height={size} viewBox={`0 0 ${w} ${size}`} role="img"
      aria-label={label ?? `${clauses.filter((c) => c.met).length} of ${clauses.length} clauses met`}>
      {/* the threshold. Drawn end to end only when every bar is down. */}
      <motion.line x1="1" y1={base} x2={w - 1} y2={base}
        stroke={hue} strokeWidth={bar} strokeLinecap="round"
        initial={false}
        animate={{ pathLength: open ? 1 : 0, opacity: open ? 1 : 0 }}
        transition={reduced ? { duration: 0 } : lively} />
      {clauses.map((c, i) => (
        <motion.rect key={c.kind}
          x={1 + i * (w - 2) / clauses.length} y={base - size * 0.72}
          width={bar} height={size * 0.72} rx={bar / 2}
          fill={c.met ? hue : "var(--color-ink-4)"}
          style={{ originX: 0, originY: 1 }}
          initial={false}
          animate={{ rotate: c.met ? -90 : 0, opacity: c.met ? 0.9 : 1 }}
          transition={reduced ? { duration: 0 } : (c.met ? lively : ui)} />
      ))}
    </svg>
  );
}
```

**Where it goes:** every register row (22px, right-aligned, beside the door word) · the Doorway's
"Doors you already clear" way (44px) · the detail page's door panel (180px, above the clause list) ·
the probe (as the bar being proposed, so the builder sees the object they are constructing).

**Reversed it means something else, so it passes `SYSTEM-9.md` §④ rule 2:** bars falling = a door opening
to you; bars standing back up = a room raised its bar and you are no longer through it. Those are
different events and a member must not confuse them, which is exactly why the motion is allowed.

### E · THE INDEX, REBUILT AS A REGISTER

Order — and the order is the argument:

1. **Doorway, `shape="state"` not `"ask"`.** The `"ask"` shape's `minHeight: calc(100dvh - …)` is what
   pushes the directory to 87%; `Doorway.tsx:67` already dispatches to a `StateDoor` that does not claim
   a viewport. **Saves ~500px and the directory moves above the fold on desktop.**
   Its three ways become the three that are true:
   - `Doors you already clear` → **new**, count from `clearsBar(ME, s)` across all nine rooms, with a Latch
   - `Your rooms` → 5 → `#mine`
   - `Work behind a door` → 98 → **`/market/rooms`**, which already exists (`market.ts:93-96`) and is the
     section this page never had. Fixes `BROKEN` #8 by pointing the figure at the thing it counts.
2. **`#clear` — "Three doors you already clear."** See §G.
3. **`#mine` — Your rooms**, as full-width register rows in the room's hue, `Index`-style level-2 fill.
4. **`#open` — The register**, grouped by door. **The glossary dies as a band** (`BROKEN` #8) and its three
   sentences become the three group descriptions, sat on the group they explain — Twitch's eyebrow +
   heading + sub. **Prose deleted: one full 193px band; prose relocated: zero words lost.**
5. **The rail beside it** carries the probe and the two policy notes, compressed from three panels to one.
6. **The trail**, membership-scoped, last.
7. **"Rooms you cannot see from here — 2."** Kept, and made the register's closing line rather than a
   grey box in a side column. It is the best sentence on this tab.

The row, taking 19–86's `Table Row` and Twitch's two-line structure:

```tsx
function RoomRow({ v, i }: { v: RoomView; i: number }) {
  return (
    <Link href={`/society/${v.id}`} className="roomrow"
      style={{
        display: "grid",
        gridTemplateColumns: "34px minmax(0,1fr) auto auto 92px",
        gap: 18, alignItems: "center",
        padding: "5px 14px 8px",                    /* 19–86's Table Row, exactly */
        borderBottom: "1px solid var(--color-line)", /* its 1px rule, in Pantara's ink */
        borderRadius: "var(--r-sm)",                 /* ⛔ NOT its 0px. Pantara's grammar */
        background: v.mine ? v.hue.room : "transparent",
        color: v.mine ? v.hue.deep : undefined,
        ["--row-hue" as string]: v.hue.solid,
      }}>
      <span className="fig" style={{ fontSize: 11, color: "var(--color-ink-4)" }}>
        {String(i + 1).padStart(2, "0")}
      </span>
      <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
        <span style={{ fontSize: 16, fontWeight: 700, letterSpacing: "-0.024em" }}>{v.name}</span>
        <span style={{ fontSize: 12.5, color: "var(--room-ink-2, var(--color-ink-3))",
                       whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{v.blurb}</span>
      </span>
      <RoomCounts read={v.read} />              {/* nulls print "withheld", never a zero */}
      <Latch clauses={v.clauses} hue={v.hue.solid} size={22} />
      <span style={{ fontSize: 11.5, fontWeight: 650, textAlign: "right" }}>{v.doorWord}</span>
    </Link>
  );
}
```

and the one rule that makes the register move, in `globals.css` (queued as shared):

```css
/* The row's ground floods from the left on approach — the room's colour arriving
   under you, which is what entering one is. SOURCE: Index style
   e8ec7aaa — "elevation is achieved through color contrast and direct placement",
   level 2 is a FILLED band. Not a shadow; there are none in this product. */
.roomrow { position: relative; isolation: isolate; }
.roomrow::before {
  content: ""; position: absolute; inset: 0; z-index: -1;
  border-radius: var(--r-sm);
  background: color-mix(in srgb, var(--row-hue) 12%, var(--color-paper));
  transform: scaleX(0); transform-origin: left;
  transition: transform var(--t-ui, 260ms) var(--e-ui, cubic-bezier(.16,1,.3,1));
}
.roomrow:hover::before, .roomrow:focus-visible::before { transform: scaleX(1); }
@media (prefers-reduced-motion: reduce) {
  .roomrow::before { transition: none; }
  .roomrow:hover::before { transform: scaleX(1); }
}
```

**At rest the row is complete and legible**: number, name, blurb, counts, latch, door word. The flood adds
nothing you needed to read.

### F · THE PROBE, REBUILT AS A LADDER WITH A REAL BUDGET

Three fixes and one object.

**The budget becomes real** — one `localStorage` key holding `{ n, windowStart }`, a 24h window, and
identical questions are free:

```tsx
const KEY = "pantara.probe.v1";
const WINDOW = 24 * 60 * 60 * 1000;
type Spend = { n: number; start: number; last: string | null };

function load(): Spend {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Spend | null;
    if (!s || Date.now() - s.start > WINDOW) return { n: 0, start: Date.now(), last: null };
    return s;
  } catch { return { n: 0, start: Date.now(), last: null }; }
}

const ask = () => {
  const key = `${delivered}:${standing}`;
  const s = load();
  /* ⛔ THE SAME QUESTION IS FREE. The budget exists to stop enumeration, and
     asking a question twice is not enumeration — it is a misclick, or a person
     re-reading. Charging for it taught nothing and cost the whole allowance. */
  if (key !== s.last && s.n >= LIMIT) return;
  const n = counts.filter((c) => c.delivered >= delivered && c.standing >= standing).length;
  setBand(BANDS.findIndex((b) => n <= b.max));
  if (key !== s.last) {
    const next = { n: s.n + 1, start: s.start, last: key };
    localStorage.setItem(KEY, JSON.stringify(next)); setSpend(next);
  }
};
```

**The bottom band stops leaking.** `{ max: 4, label: "Under 5" }` is replaced by
`{ max: 9, label: "Fewer than 10" }` — five bands become four, and the smallest is wide enough that a
one-notch slider walk cannot resolve an individual. Copy: *"Fewer than ten, and this endpoint will not
narrow that further — a room of three is a room whose members can be named."*

**The window is stated.** *"Ten questions a day, counted on this device. Four spent, six left, resetting
in 19h."* `SYSTEM-9.md` §⑤.3 — a figure carries its denominator.

**The ladder** replaces the pill. Four cells stacked; the answered cell fills with the tab's hue; a marker
tracks the sliders **without answering**, so moving them is free and pressing "ask" is the act that costs:

```tsx
{BANDS.map((b, i) => (
  <motion.div key={b.label} layout
    style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", alignItems: "center",
             padding: "9px 14px", borderRadius: "var(--r-xs)",
             background: i === band ? hue.room : "var(--color-sunk)",
             color: i === band ? hue.deep : "var(--color-ink-3)" }}
    animate={{ opacity: band === null || i === band ? 1 : 0.42 }}
    transition={ui}>
    <span style={{ fontSize: 13.5, fontWeight: i === band ? 700 : 500 }}>{b.label}</span>
    {i === band && <Seal size={15} />}
  </motion.div>
))}
```

**Motion source:** the cell arriving is `motion://examples/react/exit-animation` (MotionScore S), the
pattern `Probe.tsx:7-10` already cites and which this repo already builds on. The answer's digits, where
a count is ever shown to an admin inside their own room, use Motion+'s real `AnimateNumber` —
`motion://docs/react/react-animate-number`, signature verified at
`node_modules/motion-plus/dist/react-entry.d.ts:108`, already in use at `draw.tsx:92`.

**And the probe moves out of the dead form.** It becomes its own panel in the register's rail, titled
*"Try a bar before anybody stands behind it."* The two dead inputs (`BROKEN` #7) are wired to real state
and "Create the room" becomes `disabled` until both carry text — or, if the co-ordinating pass prefers,
the whole creation form moves behind one `Btn` and the rail holds only the probe. **Either way no control
that does nothing survives.**

### G · THE ANSWER TO THE LENS-6 QUESTION

> ⚑ *"ask questions, then suggest societies to join on the spot"* · `SYSTEM-9.md` §⑥ decided onboarding
> asks for fields, capital and jurisdiction. **Does this tab do anything with that?**

**No. Nothing. Measured, not inferred.** Across `src/app` and `src/components`, `member.domains` is read
by `/network`, `/race` and `/block/[id]`; `member.capital` is read by `/network` only. **Neither is read by
either societies file, and `clears` at `[id]/page.tsx:44` deliberately ignores both** — which is `BROKEN`
#4 seen from the product side rather than the bug side. Onboarding collects the two fields whose entire
justification in `SYSTEM-9.md` §⑥ is *"society doors that test it"*, and **no society door tests either.**

> **Should a member ever have to go looking for a room they already clear the door of?**
> **No, and the product already holds every input needed to stop it.**

**The fix is three lines of logic and one band, and it inverts the tab:**

```ts
const open = SOCIETIES
  .filter((s) => !MEMBERSHIPS.some((m) => m.society === s.id && m.handle === ME))
  .filter((s) => clearsBar(ME, s))
  .sort((a, z) => clausesFor(ME, z).length - clausesFor(ME, a).length); // the hardest door first
```

**`#clear` — "Two doors you already clear."** It is the second thing on the page, above your own rooms.
Each row carries its Latch with every bar down, the clauses it tested and what you had, and one button.

⛔ **And one product decision falls out of it, which I am taking and marking `raised`:**

> **`raised` ③ — CLEARING A BAR IS ITSELF A DISCOVERY ROUTE.** A room that is not in the directory is
> today invisible to everybody outside it. But a room whose door is a *stated, numeric, public* bar has
> already published its condition — and a member who satisfies it is not a stranger to that room, they are
> someone it has pre-agreed to admit. So `#clear` searches **all nine rooms, including the ones not in the
> directory**, and the room's blurb, name and bar are shown — while its roster, its flow and its talk stay
> behind `readRoom`. **Earned discovery already exists in this product in one direction (ten members and a
> filled job buys a directory listing, `societies/page.tsx:161`). This is the other direction: a clean
> record buys you sight of the rooms that would have you.** It gives the bar a second thing to buy, and it
> is the mechanism that makes the founder's "suggest societies on the spot" true without a recommender.

**And the chain is followed through** (`BRIEF-9.md` Lens 4), because a refusal that names a clause and then
stops is half a mechanism:

| you are | the door does |
|---|---|
| through it | *"Two doors you already clear"*, above your own rooms, with a join button |
| **one clause short** | names it, quantifies the gap — *"4 more confirmed jobs"* — and offers **`Watch this door`** |
| watching | the day the record crosses the clause, it lands in the Inbox: *"The Bench opened. You crossed standing ≥ 70 on 12 Oct. The door has not moved."* |
| fallen back below | the watch **re-arms** rather than firing again. It is never a nag |
| through an `application` room | the apply control that does not currently exist (`BROKEN` #5) |
| through an `invitation` room | the private-code field that does not currently exist (`BROKEN` #6) |

**And then onboarding's last screen is not a special case.** It renders this tab's own `#clear` band with
the answers just given — *"Three rooms are already open to you"* — which is the founder's literal example,
built from one component that lives here and is true on both surfaces.

### H · THE ROOM PAGE

- **`KeyLine` deleted from `[id]/page.tsx:82`.** It duplicates the hero three-for-three (`BROKEN` #14) and
  is the leak (`BROKEN` #1). The hero's `Fig` row takes `readRoom`'s nulls and grows to six figures, each
  either a number or the word **withheld** with its clause underneath.
- **The refusal becomes the page.** When `readRoom().flow === null` the main column holds a full-width
  room band — not a 143px grey box — carrying: the clause, in `--font-mono`; what the room *would* have
  shown; and the one thing no room may ever hide, which this page already states correctly at
  `societies/page.tsx:148-152` and should state on the room itself: **a confirmed delivery, landing on both
  public records.** That is the page's most interesting sentence and it is currently only on the index.
- **`The room's talk` gets an `Empty`** (`prim.tsx:261`, already exists, already draws the mark's own grid):
  *"Nobody has said anything in here yet. Any member can start it, and Pantara answers in place if you tag
  it — reading only this room."* Fixes `BROKEN` #11 for the three rooms that render nothing.
- **The admin surface exists.** `{isAdmin && …}` gains, independent of `apps.length`: invite by handle ·
  issue a private code · promote / remove (each writing a trail row) · set the bar — **the Probe, rendered
  again, as the admin's own instrument against their own roster** · change the wall, with the count of
  people who lose sight of what shown before the confirm. Fixes `BROKEN` #16.
- **`See all 26` under the roster**, to a new `/society/[id]/members` — the roster panel's inner scroll and
  its `slice(0, 14)` both go (`BROKEN` #15).
- **Escalation lands here** (`BROKEN` #17): a room member's dispute over a room-scoped job reads
  `gateFor(ME, brick)` (`escalation.ts:39`) and the room shows the honest two conditions — Operator or
  above **and** a signed Clerk contract — with the report fallback named, exactly as `escalation.ts:8-20`
  already words it. **No new policy; the policy exists and this surface has never shown it.**
- **The trail is scoped** to rooms the reader is in, plus platform (`BROKEN` #9), and each row becomes an
  actor → subject line with the two identity squares and a hue by `kind`, not eight grey bars.
- **`Fig` (`societies/page.tsx:223`) deleted**, and the thirteen unused imports with it (`BROKEN` #18).

### I · THE REST OF THE MOTION, EACH WITH ITS CONDITION

| what moves | condition | token | source |
|---|---|---|---|
| a latch bar falling | a clause you did not meet is now met | `lively` | `motion.theme.ts`; spring via `useMotionUITransition` (`ui-theme/index.ts:197`) |
| a latch bar standing up | a room raised its bar past you | `ui` | same; **deliberately not `lively` — a refusal must not bounce** |
| the threshold rule drawing | every bar down | `lively` + `pathLength` | `motion://docs/react/react-svg-animation`; in-repo at `draw.tsx:272` |
| a register row flooding | pointer/focus enters | `ui` via CSS | Index style `e8ec7aaa` level-2 fill |
| the probe's band arriving | a question is spent | `ui` | `motion://examples/react/exit-animation` (MotionScore S) |
| the budget notch extinguishing | a question is spent | `snap` | `motion.theme.ts` |
| a room's hue reaching the door | you press Join | `gentle` | `Room.tsx` `lit`, already built |
| the roster's newest handle arriving | you or anyone is admitted | `lively` | `motion://examples/react/exit-animation` |
| the register reordering when you filter | filter or sort changes | `ui` + `layout` | `motion://docs/react/react-layout-group` |
| **nothing** | scroll position | — | ⛔ nothing on this tab is gated on entering the viewport |

**Bounded, per `SYSTEM-9.md` §④ rule 3:** the latch count is `clauses.length` ≤ 5 per room × ≤ 9 rooms = at
most 45 springs, and only ever on a state change, never on mount — `initial={false}` on every one. Today's
82 `.arrive` elements at both widths become a stagger capped at eight, as `motion.theme.ts` already
instructs (*"past about eight items any stagger reads as slowness"*).

---

## REFERENCES

### refero — styles (all three retrieved in full via `refero_get_style`)

| id | what it is | what it supplies here | what is REFUSED |
|---|---|---|---|
| `7a8c99db-5ce7-4fa4-b491-8f1fcac18991` | **19–86** — architectural archive | **The register.** Its `Table Row` verbatim as rhythm — `paddingTop: 5px`, `paddingBottom: 8px`, 1px bottom rule; its `Table Header Cell` — `paddingBottom: 12px`, 1px rule; *"structure content primarily in tabular or list formats"*; *"do not use a pageMaxWidth"*; the monumental display anchor at the top with no visual weight | its `#000`/`#fff` palette, its `0px` radius, its single 400 weight, its 490px display |
| `e8ec7aaa-65ae-418c-a31b-8365266eac77` | **Index** — monochrome academic journal | **Level 2 is a FILLED band, not a lighter one.** Its Surfaces table: *"Ink Black — elevated card backgrounds, banner sections and strong visual grouping zones"*; *"elevation… relies on stark color contrast and borders"*; the outline pill for tags | its 520px page cap, its `0px` buttons, its Times/Garamond pairing, its monochrome |
| `99be9294-9ab4-4533-8e44-ccc274dc99ab` | **Album Colors** — cited by `SYSTEM-9.md` §① | Confirms `raised` ①: *one* free variable. A hue per room must MEAN something or it is not a variable, it is noise | everything else; already refused in `SYSTEM-9.md` |

⚑ Also searched and **rejected**: `50c47480` Sequel, `fa2229d8` Atlas Card, `aab168d5` Bibliothèque —
all returned by `refero_search_styles("private members club exclusive community brand identity")`, all
dark luxury-membership palettes. **The search term "exclusive members club" returns near-black canvases
every time, and taking any of them would be taking a palette, which `CLAUDE.md` forbids.** Recorded so the
next round does not re-run the same query expecting a different corpus.

### refero — screens

| id | what it is | image | what it supplies |
|---|---|---|---|
| `236501e4-ec40-485a-b785-67daa2622fe8` | **Twitch Careers** | **OPENED at `full`** | The page shape, entire: a count as the heading (*"65 jobs"*), one filter row, an alert callout above the list, then eyebrow + bold group heading + two-line hairline rows with an inline chip. Also the **"Create a Job Alert"** callout, which is structurally the *Watch this door* invention in §G |
| `9b9b4ce1-28eb-4335-b191-2c57be10edcf` | **Nextdoor Groups** | already cited at `SocietyCard.tsx:9` | **The baseline this tab must now leave.** Its own note calls it *"the floor, not the target"*; the card is still the floor, so the register replaces it |
| `a1c22f7e-7bf5-47ad-a457-3dafbc372e8d` | **Uber Eats — All Categories** | metadata | *"205 food categories in four text columns"* under a count heading — the purely typographic index, the treatment for "Rooms you cannot see from here" when it is 2 and when it is 200 |

### refero — flows

`refero_search_flows("requesting access to a private group and being approved", platform: "web")` returned
onboarding, invite-cancellation and subscription-cancellation flows — **no join-request-and-approval flow
in the corpus.** Nearest usable: flow **8081** (Canva, *Create and invite to group*, 6 screens) for the
create→invite→member-list order, which is the order §H's admin surface uses. **Stated rather than papered
over: the approval journey is not in refero and the door's flow below is reconstructed from screens.**

### Motion+ — URIs returned by `search-motion-source`, and the local source I verified them against

⛔ **`ReadMcpResourceTool` is unavailable in this session; not one `motion://` URI could be resolved to its
text. `WebFetch` on the public demo page returns metadata only.** Every API below is instead verified in
`node_modules` and demonstrated by a file already in this repo.

| `motion://` URI | Score | verified locally at | already used in repo at |
|---|---|---|---|
| `motion://docs/react/react-animate-number` | — | `motion-plus/dist/react-entry.d.ts:82-108` — `AnimateNumberProps`, `trend`, `format`, `transition` | `draw.tsx:92` |
| `motion://docs/react/react-ticker` | — | `react-entry.d.ts:222` — `Ticker<TagName>` | `Ticker.tsx:62`, `Tape.tsx:83` |
| `motion://docs/react/react-scramble-text` | S | `react-entry.d.ts:380-441` — `active`, `delay`, `duration`, `interval`, `chars` | not yet used |
| `motion://examples/react/exit-animation` | **S** | `motion/react` `AnimatePresence` | `Probe.tsx:7-10` cites it |
| `motion://examples/react/animate-presence-modes` | **S** | `motion/react` | — |
| `motion://docs/react/react-svg-animation` (`pathLength`) | — | `motion/react` | `draw.tsx:272` `pathLength={1}`; `globals.css:245,379,537,690,727` |
| `motion://docs/react/react-layout-group` | — | `motion/react` `LayoutGroup` | — |
| `motion://ui/react/accordion` | — | Motion UI, **not installed** | queued in `## PROPOSED — shared` |
| `motion://ui/react/scramble-reveal` | — | Motion UI, **not installed** | queued |
| `motion://ui/react/hero-editorial-stagger` | — | **installed** | `src/components/motion-ui/stagger-reveal/index.tsx`, `motion.theme.ts` |

⚑ **One unused Motion+ API worth the co-ordinating pass's attention, found while verifying the above:**
`useMagneticPull(ref, pull?) → { x: MotionValue<number>, y: MotionValue<number> }`
(`react-entry.d.ts:51`) and `useCurtains()` (`react-entry.d.ts:538`, a route-transition cover that holds
across React 19 Suspense). **Both are already in the installed package and nothing in this product uses
either.** `useCurtains` is the obvious answer to `SYSTEM-9.md` §④'s *"moving between places"* row and would
serve `/societies` → `/society/[id]` — a door being passed through is the one navigation in this product
that deserves a cover.

---

## SIGNATURE

> # **THE LATCH.**
> **N short bars standing on a baseline, one per clause the room states. A clause you meet lays its bar
> flat. When every bar is down they form one unbroken rule — the threshold — and you are through.**

Code in §D. It is the tab's whole subject reduced to one drawn object; it reads at 22px on a register row
and at 180px on a door; it exists nowhere else in this product; and it is the only figure here whose
*reverse* is a different piece of news, which is why it is allowed to move at all.

**What it replaces:** the SocietyCard's "field" — six rotated white bars on a hue, identical on all nine
cards, saying nothing. And the fixed grey box that currently spells a refusal in prose.

---

## TWO INVENTIONS

### ① VISUAL / MOTION — **THE LATCH**

- **Bound to:** `clausesFor(ME, s)` — the room's own `bar`, evaluated **completely**, every clause it
  states, against the reader's record.
- **Its condition:** it moves only when a clause's truth changes — a room edits its bar, or your record
  crosses one. Never on mount, never on scroll. `initial={false}` on every element; at rest every bar's
  rotation is its true state and is in the served markup.
- **Reversed it reads differently, and that is the test it passes:** bars falling and a rule drawing = a
  door you have opened (`lively`, the one token allowed to overshoot, and one of its two sanctioned
  events). Bars standing back up and the rule erasing = a room raised its bar past you (`ui`, which does
  not overshoot, **because a refusal must not bounce**). A member must never confuse those two, and the
  timing is what tells them apart before the words do.
- **Bounded:** ≤ 5 bars per room, ≤ 9 rooms, and only on a state change.

### ② FUNCTIONAL — **THE STANDING INVITATION**

*Nobody asked for this. It is the answer to the Lens-6 question and to the founder's own illustration.*

**A member never goes looking for a room they already clear the door of, and a member refused at a door is
told what would change that and then told when it changes.**

- **Bound to:** `clearsBar(ME, s)` over **all nine rooms including the undiscoverable ones** (`raised` ③),
  and to `failedClause(ME, s)` for the rest. The inputs are onboarding's fields and capital answers —
  the two `SYSTEM-9.md` §⑥ justifies by naming *"society doors that test it"*, and which **no door on this
  tab currently tests at all.**
- **Three surfaces, one component:** `#clear` as the second band on `/societies` · the door panel on
  `/society/[id]` · onboarding's last screen, where it makes *"suggest societies to join on the spot"* true
  without a recommender and without a special case.
- **The chain, followed through** (`BRIEF-9.md` Lens 4): clear it → join · one clause short → the clause
  named, the gap quantified, **`Watch this door`** offered · the day the record crosses it → the Inbox,
  naming the clause and the date and confirming the door has not moved · fall back below → **the watch
  re-arms rather than firing again.**
- **Reversed:** the watch is a standing condition, not a notification. Crossing fires it once; falling back
  silently re-arms it. It never nags, and it never fires twice for the same crossing.
- **It also closes two dead ends:** the `application` route gains the apply control it has never had
  (`BROKEN` #5) and the `invitation` route gains the private-code field the copy has promised in two
  places since round one (`BROKEN` #6).

---

## PROPOSED — shared

**Queued for the co-ordinating pass. No tab agent edits these and this one has not.**

1. ⛔ **`src/lib/social.ts:121` — `keyInfoSociety(id)` must take a viewer and return `absent` figures.**
   Read by 4 tabs; only this function changes, and only this tab calls it. **It is the single biggest
   privacy leak I found and it cannot be fixed inside a tab's own files.** New signature and body in §B.
2. ⛔ **New shared file `src/lib/room.ts`** — `readRoom`, `clausesFor`, `clearsBar`, `failedClause`,
   `CLAUSE_TEXT`. Societies owns the logic but `/market`, `/inbox`, `/onboarding` and `/record` all need
   `clearsBar` (designated work, the watch's inbox row, the onboarding payoff, "rooms" on a profile), so
   it belongs in `lib`, not in a tab's component.
3. **`src/components/prim.tsx` — `Refusal` needs a `clause` prop.** Today it takes `label` + children and
   renders 13.5px prose in `--color-sunk`. **A named clause is a different kind of thing from a sentence
   and should render in `--font-mono` at the top of the box.** Every wall in the product is supposed to
   name its clause; the shared component has no slot for one.
4. **`src/components/Doorway.tsx` — `shape="ask"` claims a full viewport** (`:76`,
   `minHeight: calc(100dvh - var(--topbar) - 120px)`). On this tab that is 918px and it is what buries the
   directory at 87% of the page. **Either `state` becomes the default for index surfaces, or `ask` gains a
   `compact` variant.** This is the *"AI jargon / navigability"* complaint expressed as geometry, and it
   almost certainly affects every tab that uses the default shape.
5. **`5px` radius is not a platform token.** `Shell.tsx:120` (the `⌘K` kbd) and `ClerkDoc.tsx:104` (the
   highlight mark). `SYSTEM-9.md` §② asks every tab to report these. Should be `--r-xs`.
6. **`src/components/Follow.tsx:87` — `KeyLine` should render `absent` figures with a clause underneath**,
   not just smaller grey text. It already accepts `absent` and already dims it; it needs one more line.
7. **`src/lib/content.ts:436` — every society thread is the same seven lines** with `${s.name}` swapped,
   and `:626` — the admin trail is nine fixed sentences reused across 80 rows. Both are shared seeds. The
   thread script should vary by the room's **field** and its **door**; a bar-room and an invitation-room do
   not argue about the same things. (`BROKEN` #12, #13.)
8. **`src/lib/content.ts:432` — `SOCIETIES.slice(0, 4)`** means three of the five rooms the reader belongs
   to have no conversation. Either seed all nine or the `Empty` in §H is mandatory. (`BROKEN` #11.)
9. **`src/lib/seed.ts:227`** — `owner: "wei" in {} ? "weizhang" : "weizhang"`. Dead ternary.
10. **`src/lib/seed.ts:261`** — applications are only generated for `route !== "invitation"`, which is why
    the reader's only admin room shows no admin panel. Either seed a room the reader admins that takes
    applications, or the admin surface must not be gated on `apps.length` (§H does the latter).
11. **Motion UI sections wanted** (a tab may not run `npx shadcn@latest add`):
    `motion://ui/react/accordion` — for the register's group disclosure and the room page's clause
    expansion; `motion://ui/react/scramble-reveal` — for the probe's band, where a figure that churns
    before settling is *literally* the right metaphor for a banded, deliberately imprecise answer.
12. ⚑ **`useCurtains` (`motion-plus/react`) is installed and unused.** `SYSTEM-9.md` §④ names
    *"moving between places"* and points at `AnimateView`; `useCurtains` is the React-19-correct one for
    App Router pushes and is already in the dependency tree. **Passing through a door is the best argument
    for it in the product.** A platform-level decision, not a tab's.
13. ⛔ **A product question this tab cannot answer alone: is the admin trail public?** Today it is, on
    both surfaces, for every room, to everybody (`BROKEN` #9). It names an actor and a subject and records
    removals and restrictions. `/trust` owns the platform's answer; this tab has scoped it to rooms the
    reader is in as the conservative reading, and flags that the decision belongs above it.
