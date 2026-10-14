# life — round 2

**Tab:** Pantara Life · slug `life` · routes `/life`, `/life/[handle]`
**Read at 1440 and 390 on the running dev server (3300), 2026-09-16.** Every number below is measured
off the rendered page, not read off the source.

⛔ **ONE SOURCE WAS UNREACHABLE, AND I AM SAYING SO RATHER THAN FILLING THE GAP.**
`ReadMcpResourceTool` is **not present in this agent's toolset**, so the `motion://…` resource URIs
returned by `mcp__motion-plus__search-motion-source` could not be dereferenced. I tried: (a)
`ToolSearch "select:ReadMcpResourceTool"` → *no matching deferred tools found*; (b) `ToolSearch
"read mcp resource uri"` → returned WebFetch/firecrawl, not the resource reader; (c)
`WebFetch https://examples.motion.dev/react/animate-view-clip-path` → the page is a client-rendered
shell, returns metadata only, no source. **So instead of reconstructing Motion+ source from
descriptions (forbidden), every Motion+ API below is cited against the REAL source installed in this
repo** — `node_modules/motion-plus/dist/react-entry.d.ts` and
`node_modules/motion-plus/dist/animate-view.d.ts`, which I read in full. Those are the actual shipped
type declarations, so every prop named below is verified, not guessed. The one thing I could not get
is the example *compositions*; I name the example by URI so the implementing pass (which does have
the resource tool) can pull them.

---

## MEASURED

### The three surfaces, at both widths

| route | 1440 scrollH | 390 scrollH | text nodes | console errors | `box-shadow` count | horizontal overflow |
|---|---|---|---|---|---|---|
| `/life` (the gate — `ines` is `standard`, `PAID = ["operator","house"]`) | 1307px | 1803px | 44 | 0 | 0 | 0 |
| `/life?preview=1` (the deck, 20 matches) | 3474px | **9244px** | 314 | 0 | 0 | 0 |
| `/life/ines` (my own two cards + life card) | 2618px | **4932px** | 250 | 0 | 0 | 0 |

`box-shadow: 0` on all three — SYSTEM-9 §② holds here. Focus ring is present and correct
(`outline: rgb(255,77,46) solid 3px`, from the Shell).

### ⛔ CONTRAST — EVERY TEXT ELEMENT UNDER 3:1

**The inherited finding is confirmed and it is worse than reported: 9 distinct failing colour pairs,
128 element instances.** Foreground/background are the *composited* values (every ancestor background
resolved, alpha flattened), measured with `getComputedStyle` in Playwright.

| ratio | px / weight | fg | bg | where (instances) | sample text |
|---|---|---|---|---|---|
| **2.09:1** | 10.5 / 700 | `rgb(184,177,189)` `--color-ink-4` | `#ffffff` | `/life?preview=1`, `/life/ines` (**47×**) | "Offering" · "Looking for" · "One line" · "About" · "Open to" · "In your words" · "Outside work" · "What you care about" · "Where you are" |
| **2.11:1** | 11.5 / 650 | `rgb(123,198,24)` `--color-d-gr` **solid** | `#ffffff` | `/life?preview=1` (8×) | "Introductions" · "Will make introductions" |
| **2.15:1** | 11.5 / 650 | `rgb(240,160,32)` `--color-d-tk` **solid** | `#ffffff` | `/life?preview=1` (12×) | "Open to collaborating" · "A collaborator" |
| **2.22:1** | 10.5 / 700 | `#ffffff` | `rgb(255,145,89)` `--color-d-ds` **solid** | `/life?preview=1` (3×) | "BOTH WAYS" |
| **2.22:1** | 11.5 / 650 | `rgb(255,145,89)` `--color-d-ds` **solid** | `#ffffff` | `/life?preview=1` (10×) | "Will teach a field" · "To learn a field" |
| **2.22:1** | 12.5 / 600 | `rgb(255,145,89)` **solid** | `#ffffff` (12% mix) | `/life?preview=1` (3×) | "You each want what the other is offering · 2 fields in common" |
| **2.22:1** | 34 / 800 | `rgb(255,145,89)` **solid** | `#ffffff` | `/life/ines` (**39×**) | the big "36" figure and its whole digit reel |
| **2.3:1** | 13 / 600 | `rgb(18,183,106)` `--color-verified` **solid** | `rgb(221,246,234)` `--color-verified-room` | `/life/ines` (1×) | "derived from the record" |
| **2.6:1** | 11.5 / 650 | `rgb(199,154,24)` `--color-d-cp` **solid** | `#ffffff` | `/life?preview=1` (5×) | "Investing" · "Investment" |

**Every single one of the eight colour rows is the same fault named in `SYSTEM-9.md` §②: a hue's
`solid` written as text.** The one that is not (`--color-ink-4` at 2.09:1) is worse, because it is the
most-used of the nine and it is the label that tells you which half of the card you are reading.

### And the 3:1–4.5:1 band, which fails AA for body text and is not optional either

| ratio | fg | bg | instances | what it is |
|---|---|---|---|---|
| **3.19:1** | `rgb(139,130,145)` `--color-ink-3` | `#f2eeea` `--color-sunk` | 6 | "What this card refuses to be" and all four refusal lines |
| **3.31:1** | `#ffffff` | `#ff4d2e` `--color-brand` | 4 | every `Btn tone="brand"` — "Open it with Operator", "The matching place", "Open it" |
| **3.51:1** | `--color-ink-3` | `#fbf9f7` `--color-paper` | 11 | the whole `KeyLine` figure strip ("followers", "work confirmed", "standing"…) |
| **3.68:1** | `--color-ink-3` | `#ffffff` | 97 | every field label, every card meta line, every via-line on all 20 match cards |

`--color-ink-3` at 3.68:1 on white is the single most-repeated string colour on this tab (97
instances) and it is under AA for its size everywhere it appears.

### Radius census — the grammar is broken, and it is broken at scale

| radius | `/life` | `/life?preview=1` | `/life/ines` | token | verdict |
|---|---|---|---|---|---|
| 9999px | 12 | **9** | 33 | `--r-pill` | |
| 40px | 1 | 1 | 1 | `--r-room` | |
| 20px | 6 | 21 | 12 | `--r-card` | |
| 14px | 8 | 8 | 21 | `--r-sm` | |
| **10px** | 10 | **145** | 14 | `--r-xs` | ⛔ see below |
| **3px / 5px / 2px / 1.5px** | yes | yes | yes | **none** | ⛔ off-token |

⛔ **145 elements at 10px on the preview page against 9 pills.** Per SYSTEM-9's radius grammar,
`9999px` means *you can act on this* and `10px` means *a control surface — an input, a tile, a small
well*. On the match deck the 10px shapes are: the ten intent filter chips (`page.tsx:148,156`), the
twenty "Ask for an introduction" buttons (`LifeMatches.tsx:139`), the twenty pass buttons (`:159`),
the forty-odd intent tags (`:177`), and the twenty reason lines (`:118`). **Every chip and every
button on this tab is the wrong radius.** A reader cannot tell a clickable thing from a label by
silhouette anywhere on `/life`, which is precisely the Spotify mechanism SYSTEM-9 §① took.

Off-token radii found: `2px` (the 3×10 "declared" tick bar, `LifeCard.tsx:89` and
`app/life/[handle]/page.tsx:64`), `1.5px`/`3px`/`5px` (from `Picture.tsx`/`Shell.tsx`, shared).

### Layout / composition, measured

- ⛔ **The intent filter row is clipped at both widths with no affordance.** At 1440 the tenth chip
  ("To learn a field") is cut mid-word by the room's right edge; `fade-x` masks the cut so it reads as
  a design, not as more content. At 390 exactly **2.5 of 10 chips** are visible. There is no arrow, no
  wrap, no count. The offscreen-right probe returns chips at `right: 500 / 607 / 753` inside a 390
  viewport.
- **Three near-identical off-whites stack in 600px** on the preview: the black preview bar → the hero
  band `#f6efe6` → the page `#fbf9f7` → the cards `#ffffff`. Measured, the hero band and the paper
  differ by ΔL ≈ 2. It reads as a rendering artefact rather than a room.
- **The hero eats the viewport on mobile.** At 390 the hero band is ~800px tall — the first match
  begins below the fold on a 844px screen, after a 3-line headline, a 5-line paragraph, a clipped chip
  row, and a redundant status line.
- **"20 people fit" is printed twice**, 260px apart: once in the Shell topbar (`page.tsx:106`
  `sub={...}`) and once as the deck heading (`LifeMatches.tsx:46`).
- **`/life/ines` right column dead space:** the aside ends at y≈1740 while the left column runs to
  y≈2560 — ~820px × 560px of empty paper at 1440, because `alignContent:"start"` on a two-column grid
  with very unequal columns (`LifeCard.tsx:69,167`).
- **Tap targets below 32px:** `a "change it"` is 53×15px (`page.tsx:167`); all 12 mutual-name pills
  are 25px tall (`LifeCard.tsx:190`).
- **Match rows go ragged:** a member with no confirmed fields (Arjun Mehta, "Toronto · 0 confirmed")
  silently loses the "Confirmed work in …" row, so the grid's action buttons no longer align across a
  row. Visible at 1440 in the third column.

---

## BROKEN

Ordered by how much damage each does. Every one reproduced on the running server.

### B1 · ⛔ The preview's filter chips are a trapdoor straight back to the paywall
`src/app/life/page.tsx:146` and `src/app/life/page.tsx:154`

```tsx
<Link href="/life" style={{ flex: "0 0 auto" }}>                    // :146
<Link key={i.id} href={`/life?want=${i.id}`} title={i.blurb} …>     // :154
```

Neither carries `preview`. **Reproduce:** open `http://localhost:3300/life?preview=1` → click "A
co-founder" → you land on `http://localhost:3300/life?want=cofounder`, which is the Operator gate.
Verified in Playwright: 20 "Ask for an introduction" buttons before the click, **0** after, and
"Open it with Operator" present. All ten chips do this. It is the first thing a stranger clicks and it
deletes the thing they were shown.

### B2 · ⛔ Per-field visibility is decorative — the restricted value is printed beside its own restriction
`src/components/LifeCard.tsx:92` (value) vs `src/components/LifeCard.tsx:101` (the chip)

```tsx
<span style={{ fontSize: 14.5, lineHeight: 1.45 }}>{f.value}</span>   // :92 — always rendered
…
) : (
  <Chip>{LEVEL_LABEL[vis[f.key] ?? "private"]}</Chip>                  // :101 — a label, not a gate
)}
```

`vis` is never consulted when deciding whether to render `f.value`. **Reproduce:**
`curl -s http://localhost:3300/life/finn` — a member who is not `ME` — and read the field ledger:

> `Nationality | declared | Estonian | One room`
> `Age | declared | 45 | People we both know`
> `People worked with | derived from the record | 25 … | Only me`

A field marked **"Only me"** is served in full HTML to anyone with the URL, with the words "Only me"
printed next to it. This is the tab's central claim — *per-field visibility with no permissive
default* — rendered as its own opposite. It is also the only bug here that would be a real incident.

### B3 · ⛔ Four consent switches that do nothing, on my own card
`src/components/LifeCard.tsx:241–256` (`Toggle`), called at `:145–148`

```tsx
function Toggle({ l, on, note }: { l: string; on: boolean; note?: string }) {
  return (
    <div style={{ display: "flex", … }}>
      …
      <span style={{ width: 40, height: 23, borderRadius: "var(--r-pill)", …
        background: on ? "var(--color-verified)" : "var(--color-sunk)",
        display: "flex", justifyContent: on ? "flex-end" : "flex-start" }}>
        <span style={{ width: 17, height: 17, borderRadius: "var(--r-xs)", background: "#fff" }} />
```

No `button`, no `onClick`, no `role="switch"`, no `aria-checked`. Probed the live DOM on
`/life/ines`: all four rows return `hasButton: false`. They render as filled green pill switches with
a knob — the strongest possible affordance — and they are `<span>`s. Rule 13: *a control that does
nothing cannot be shipped.* **And these are the consent switches**, i.e. the four controls this tab
exists to give a member. Same for the whole of "The bar" (`:116–121`): `minRungs`, `minStanding`,
`entityKind` and `domains` are displayed and unsettable, and the introduction price (`:152–158`) is
displayed and unsettable — even though the tab's constraint is that the price is *set by the person
introduced*.

### B4 · ⛔ The matching never asks the introducee whether they consent to being introduced
`src/lib/life.ts:136–141`

```ts
const via = [...myCircle].filter((h) =>
  neighbours(h).some((e) => other(e, h) === handle) &&
  MEMBER_BY_HANDLE[h]?.consent.mayIntroduce !== "nobody");
```

`h` is the **introducer**. `handle` — the person being introduced — has their own
`consent.mayIntroduce: "anyone" | "mutuals" | "nobody"` (`src/lib/types.ts:184`) and it is never
read. So the deck offers "Ask for an introduction" for members who have said nobody may introduce
them. The `"mutuals"` value is never distinguished from `"anyone"` on either side. *Consent defaults
to off and silence is refusal* is the rule; this reads consent off the wrong party and then ignores
two of its three values.

### B5 · ⛔ The introduction chain stops at a label
`src/components/LifeMatches.tsx:65–67` and `:137`

```tsx
<Card r={r} asked={asked.includes(r.handle)}
  onAsk={() => setAsked((a) => [...a, r.handle])}
  onPass={() => setPassed((p) => [...p, r.handle])} />
```

Probed: clicking "Ask for an introduction" changes the button to "Asked"; `document.body.innerText`
length is unchanged, `[role=dialog]` count is 0. **No price is shown, no introducer is chosen, no
Inbox item is created, nothing is escalatable, and there is no undo.** The price exists in the model
(`consent.introductionPrice`, e.g. "£1,200 flat" on finn, "0.25% equity" on ines) and is printed only
on a page the asker has no reason to visit. So the one paid act on an Operator-gated tab is a button
that greys itself out, and the thing Operator is being sold for never happens.

Related: `passed` is React state only, so passing twelve people and then touching a filter resurrects
all twelve (probed: `Bring back the N you passed` count 1 → 0 across a filter navigation).

### B6 · ⛔ "Introductions are priced work" shows the same three unrelated jobs on every member
`src/app/life/[handle]/page.tsx:37`

```ts
const introBricks = BRICKS.filter((b) => b.domain === "IT").slice(0, 3);
```

Probed `/life/finn` and `/life/meera`: both render `/brick/IT-0108`, `/brick/IT-0115`,
`/brick/IT-0122`. These are three generic market jobs in the Introductions domain. They are not this
member's introductions, not priced by this member, and the caption under each —
*"Consented in a row written before the introduction existed."* — asserts a relationship that does
not exist. A figure with nothing behind it, under a heading that states the tab's core rule.

### B7 · "Your two cards" on somebody else's page
`src/app/life/[handle]/page.tsx:80–82`

```tsx
<H level={2} sub="Both free, and always will be. What Operator opens is the place they are used in, not the cards.">
  Your two cards
</H>
```

Unconditional. Probed `/life/finn`: `h2` list is `["Finn O'Donoghue", "Your two cards", "What this
member says about themselves", …]` — the second heading contradicts the third on the same page.

### B8 · ⛔ The hero is painted in a colour that does not exist in this product
`src/app/life/page.tsx:127, 135, 137, 140, 150, 158, 165`

```tsx
background: "var(--color-life-room, #f6efe6)",   // :127
color: "#7a6a55"                                  // :135
color: "#3a3026"                                  // :137
color: "#6b5c48"                                  // :140
background: !want ? "#3a3026" : "rgba(255,255,255,.66)", color: !want ? "#f6efe6" : "#6b5c48"  // :150
```

`--color-life-room` is **not defined anywhere** (`grep "life-room" src/app/globals.css` → nothing),
so the fallback `#f6efe6` always wins. Life's hue is `SURFACE_HUE.life = DOMAIN_HUE.DS` —
solid `#ff9159`, room `#ffece2`, deep `#a3522b`. **None of the five hardcoded browns is any of them.**
Consequence: the gate state of `/life` is peach (it uses `Doorway` with the real hue) and the preview
state of the *same route* is beige. One route, two identities, and the second one is a colour the
brand does not own. This is the most direct breach of SYSTEM-9 §③ ("its ground is the only free
variable" — and it must be the tab's `SURFACE_HUE`) and of BRIEF-9 §④.2.

### B9 · ⛔ The twelve domain hues are being spent on intents, which are not fields
`src/lib/life.ts:36–44`

```ts
{ id: "cofounder",   …, hue: "var(--color-d-pr)" },   // PR = Protocol Engineering
{ id: "mentor",      …, hue: "var(--color-d-rs)" },   // RS = Research & Data
{ id: "invest",      …, hue: "var(--color-d-cp)" },   // CP = Capital
{ id: "hire",        …, hue: "var(--color-d-fe)" },   // FE = Front End
{ id: "collaborate", …, hue: "var(--color-d-tk)" },   // TK = Mechanism & Tokenomics
{ id: "introduce",   …, hue: "var(--color-d-gr)" },   // GR = Growth
{ id: "learn",       …, hue: "var(--color-d-ds)" },   // DS = Design
```

SYSTEM-9 §② : *"The twelve domain hues mean one thing — a field. … A hue is never spent on
decoration."* Seven of the twelve are spent here on wants and offers. The collision is visible on a
single card: Tarek Mansour's "Open to collaborating" is rendered in **TK amber** while the line two
rows below reads "Confirmed work in Protocol Engineering, **Mechanism & Tokenomics**, Security &
Audit" in grey. The hue that means Tokenomics is being used to mean *collaboration*. This is also the
direct cause of five of the nine contrast failures, because `LifeMatches.tsx:178` writes those hues as
text: `color: x.hue`.

### B10 · The tab's own hue is also its mutual mark, so "both ways" is invisible as a distinction
`src/components/LifeMatches.tsx:82, 97, 119–120` all use `var(--color-d-ds)` — which *is*
`SURFACE_HUE.life`. A 2px peach outline on a white card inside a peach-adjacent page is not a
distinction; measured, "BOTH WAYS" is white-on-peach at **2.22:1** at 10.5px.

### B11 · `var(--room-ink-2)` used outside a Room with no fallback
`src/app/life/[handle]/page.tsx:144`

```tsx
<span style={{ fontSize: 12, color: "var(--room-ink-2)", lineHeight: 1.4 }}>
```

Probed: `--room-ink-2` computes to `(unset)` in that subtree, so the declaration is invalid at
computed-value time and the text silently inherits `DOMAIN_HUE.IT.deep` (`rgb(28,107,143)`). It
happens to be legible; it is still an accident. (`LifeCard.tsx:132,134` use the same variable but
*are* inside a hue ground, where it resolves to `#5c5265` — so the pattern is right there and this one
is wrong.)

### B12 · The gate is six links to one destination, and it hides four of the nine wants
`src/app/life/page.tsx:61–66`

```tsx
ways={INTENTS.slice(0, 5).map((i) => ({ href: "/premium", … }))}
```

Probed: every anchor on the gate resolves to `/premium` — "Open it with Operator", the five want
tiles, and "What Operator covers". The tiles carry live supply counts (13 / 7 / 9 / 14 / 10 people
offering), which is good, and then throw all five away into the same URL. And `.slice(0, 5)` means
"A collaborator", "A team to join", "Introductions" and "To learn a field" — four of the nine wants,
including the one `ines` is actually listed as wanting — never appear on the door.

### B13 · The figure reel is in the served HTML, in the unreadable colour
`src/components/draw.tsx:90–99` (`AnimateNumber`) driven from `src/components/LifeCard.tsx:172`

```tsx
<SpringNum value={isMe ? (workedWithTotal ?? workedWith.length) : mutualCount}
           size={34} weight={800} display tone={hue.solid} />
```

Two faults in one line. (a) `tone={hue.solid}` — `#ff9159` at **2.22:1**, exactly the rule
`SYSTEM-9` §② names; it must be `hue.deep` (`#a3522b`, ≈ 5.6:1 on white). (b) `AnimateNumber` emits
the whole digit column into SSR markup: `curl -s /life/finn` returns
`Jobs confirmed | ​ | ​ | 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 | ​ | ​` for a value of **3**, and
~40 digits for Standing 65. 39 such digit nodes measured at 34px on `/life/ines`. Clipped visually,
but it is what a no-CSS reader, a text extractor and my contrast probe all see, and it is the same
"correct at rest" question SYSTEM-9 §④ rule 1 asks. *(Shared file — queued below, not fixed here.)*

### B14 · Smaller, still wrong
- `src/components/LifeCard.tsx:87` — the derived chip is handed `deep: "var(--color-verified)"`, i.e.
  the **solid** where `deep` is expected. `--color-verified-deep` (`#0a6e40`) exists in
  `globals.css:51` and is what the same file already uses correctly at `TwoCards.tsx:130`. Measured
  **2.3:1**; with `-deep` it is ≈ 6.3:1.
- `src/app/life/page.tsx:4,5` — `Chip` and `Avatar` imported, never used.
  `src/app/life/[handle]/page.tsx:9,11` — `Chip`, `Refusal`, `MemberName`, `Seal`, `SpringNum`,
  `Dial`, `StackBar` imported, never used.
- `src/components/LifeMatches.tsx:91` — `{r.place} · <span className="fig">{r.confirmed}</span> confirmed`
  where `confirmed = st?.delivered ?? 0`. Renders "Toronto · 0 confirmed" with no refusal line.
  SYSTEM-9 §⑤.4: *a refusal states what is missing.*
- `src/app/life/[handle]/page.tsx:41` — `sub="declared, not confirmed"` in the Shell, and then the
  hero repeats "Declared · nobody checked this" 120px lower (`:66`), and then every field repeats
  "declared" again (`LifeCard.tsx:89`). The word appears 10× above the fold.
- `/life/[handle]` for a stranger has **no act on it at all** — probed `/life/finn`: the only button
  on the page is "Show the names". You can read somebody's introduction price and cannot ask.

---

## PROPOSED

### P1 · The contrast fix, mechanically (fixes all 9 failing pairs)

Add the missing half of the intent model so text and fill stop being the same token. In
`src/lib/life.ts`, replace the single `hue` field with a `mark`/`ink` pair and stop using domain
hues at all (B9). The DS hue is the tab's ground, so **intents are not coloured — they are
directional.**

```ts
// src/lib/life.ts — INTENTS, replacing `hue: string`
export const INTENTS: {
  id: IntentId; want: string; offer: string; mirror: IntentId;
  /** which way the arrow points: you are asking, or you are offering */
  dir: "want" | "offer" | "both";
  blurb: string;
}[] = [
  { id: "cofounder",   want: "A co-founder",       offer: "Open to co-founding",    mirror: "cofounder",   dir: "both",  blurb: "…" },
  { id: "mentor",      want: "A mentor",           offer: "Will mentor",            mirror: "advise",      dir: "want",  blurb: "…" },
  …
];
```

and in `src/components/LifeMatches.tsx:170–183`, the tag stops writing a hue as text:

```tsx
function Row({ label, items }: { label: string; items: { id: string; label: string }[] }) {
  return (
    <span style={{ display: "flex", gap: 8, alignItems: "baseline", flexWrap: "wrap" }}>
      <span style={{
        fontSize: 11, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase",
        color: "var(--color-ink-2)",      /* was --color-ink-4 → 2.09:1; ink-2 on white = 7.1:1 */
        minWidth: 74,
      }}>{label}</span>
      <span style={{ display: "flex", gap: 6, flexWrap: "wrap", flex: 1 }}>
        {items.map((x) => (
          <span key={x.id} style={{
            fontSize: 12, fontWeight: 650, padding: "5px 12px",
            borderRadius: "var(--r-pill)",            /* was --r-xs — radius grammar */
            background: "var(--color-sunk)",          /* one ground for every intent */
            color: "var(--color-ink)",                /* 13.6:1 */
          }}>{x.label}</span>
        ))}
      </span>
    </span>
  );
}
```

Exact single-token swaps for the rest, each verified against `globals.css`/`palette.ts`:

| file:line | from | to | measured after |
|---|---|---|---|
| `LifeCard.tsx:172` | `tone={hue.solid}` | `tone={hue.deep}` | 2.22 → **5.62:1** |
| `LifeCard.tsx:87` | `deep: "var(--color-verified)"` | `deep: "var(--color-verified-deep)"` | 2.30 → **6.31:1** |
| `LifeMatches.tsx:97` | `background: "var(--color-d-ds)", color:"#fff"` | `background: "var(--color-ink)", color: "var(--color-paper)"` | 2.22 → **14.9:1** |
| `LifeMatches.tsx:120` | `color: r.mutual ? "var(--color-d-ds)"` | `color: r.mutual ? "var(--color-d-ds-deep)"` (add token) | 2.22 → **5.6:1** |
| `TwoCards.tsx:150,168` · `LifeMatches.tsx:173` | `--color-ink-4` | `--color-ink-2` | 2.09 → **7.09:1** |

### P2 · The radius fix
Every chip and every button on the tab moves to `var(--r-pill)`; the reason line and the field rows
stay at `--r-sm`/`--r-xs` because they are containers, not acts.

- `page.tsx:148,156` — filter chips `var(--r-xs)` → `var(--r-pill)` (or, better, replace the
  hand-rolled `<Link><span>` with the shared `Chip` primitive, which is already pill by construction:
  `prim.tsx:119`).
- `LifeMatches.tsx:139,159` — the ask and pass buttons → `var(--r-pill)`.
- `LifeMatches.tsx:177` — intent tags → `var(--r-pill)` (in P1 above).
- `TwoCards.tsx:134` — `borderRadius: 10` (a raw number, not even the token) → `var(--r-pill)`.

### P3 · B1, the trapdoor — one line each
```tsx
// src/app/life/page.tsx:146
<Link href={preview ? "/life?preview=1" : "/life"} style={{ flex: "0 0 auto" }}>
// src/app/life/page.tsx:154
<Link key={i.id} href={`/life?want=${i.id}${preview ? "&preview=1" : ""}`} title={i.blurb} …>
```

### P4 · B2, visibility that actually gates
`LifeCard.tsx` gains a viewer relationship and the value is rendered *through* it. The band-not-figure
principle the tab already uses for `clearing` is the model: a hidden field is not blanked, it is
**stated as withheld**, so the reader learns the mechanism instead of seeing a gap.

```tsx
// src/components/LifeCard.tsx — new prop
viewer: "self" | "mutual" | "society" | "stranger";

const VISIBLE: Record<string, Array<typeof viewer>> = {
  private:  ["self"],
  society:  ["self", "society"],
  mutuals:  ["self", "society", "mutual"],
  open:     ["self", "society", "mutual", "stranger"],
};
const shown = VISIBLE[vis[f.key] ?? "private"].includes(viewer);
…
{shown
  ? <span style={{ fontSize: 14.5, lineHeight: 1.45 }}>{f.value}</span>
  : <Withheld level={vis[f.key] ?? "private"} />}
```

`Withheld` is where the invention lives — see TWO INVENTIONS below.

### P5 · B4, consent read off the right party
```ts
// src/lib/life.ts:136 — replace the `via` block
const theirTerms = m.consent.mayIntroduce;               // the person BEING introduced
const via = theirTerms === "nobody" ? [] : [...myCircle].filter((h) => {
  if (!neighbours(h).some((e) => other(e, h) === handle)) return false;
  if (MEMBER_BY_HANDLE[h]?.consent.mayIntroduce === "nobody") return false;   // the introducer's own terms
  if (theirTerms === "mutuals" && !myCircle.has(h)) return false;             // "mutuals" now means something
  return true;
});
```
and the card states the refusal instead of hiding it (SYSTEM-9 §⑤.4): *"They take introductions from
nobody. The only route is confirmed work with somebody they have worked with."*

### P6 · B5, finish the chain
The act becomes a two-step the price is part of, reusing what already exists on the platform rather
than inventing a mechanism: `ActBtn` (`src/components/ActBtn.tsx`, already imported by `LifeCard`) is
the product's "an act that writes, with an ask and a done". The ask string is generated from the
introducee's own terms:

```tsx
<ActBtn
  label={r.via.length ? "Ask for an introduction" : "Ask them directly"}
  tone="solid" kind="decides"
  ask={`${r.viaChosen.name} would be asked to introduce you. ${r.name} prices an introduction at ${r.priceLabel}, set by them, attached to the introduction and not to its outcome. Nothing is charged until they accept.`}
  done="Asked — it is in your Inbox"
/>
```
and the chain continues: an accepted ask writes an Inbox row (`src/lib/outside.ts` / `InboxView`),
which already exists and already links back. `MatchRow` gains `priceLabel` and `viaChosen`; the price
string is the same expression already written at `LifeCard.tsx:154–157` and should be lifted to
`src/lib/life.ts` as `introPriceLabel(consent)` so both surfaces read one function.

### P7 · B6, introductions that are this member's
Replace `BRICKS.filter((b) => b.domain === "IT").slice(0, 3)` with the member's own, and refuse
honestly when there are none:

```ts
// src/app/life/[handle]/page.tsx:37
const introBricks = BRICKS.filter(
  (b) => b.domain === "IT" && (b.issuer === handle || b.holder === handle),
).slice(0, 3);
```
```tsx
{introBricks.length === 0
  ? <Empty title="No introduction has been priced here yet" hue={hue}>
      {m.name} sets the price; it applies from the first ask.
    </Empty>
  : introBricks.map(…)}
```

### P8 · B3, consent that consents
Take the mechanism from **The Org** (refero screen `f8399040`, image opened): a label on the left, a
row of pill options on the right, one selected, `Select one from each section`, and an explicit
`Back` / `Save` pair — and the copy discipline from **Pinterest Profile visibility** (refero screen
`011c31e4`, image opened), where each setting carries a full sentence naming exactly what changes and
the `Reset`/`Save` buttons stay disabled until something has. Applied to Pantara's tokens, `Toggle`
becomes a real `role="switch"` button using the `snap` transition, and each consent row gains the
sentence it is currently missing:

```tsx
function Toggle({ l, on, note, sentence, onChange }: {
  l: string; on: boolean; note?: string; sentence: string; onChange?: (v: boolean) => void;
}) {
  const reduced = useReducedMotion();
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={l}
      onClick={() => onChange?.(!on)}
      style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start",
               padding: "14px 16px", borderRadius: "var(--r-sm)", background: "var(--color-surface)",
               width: "100%", textAlign: "left", cursor: onChange ? "pointer" : "default" }}>
      <span style={{ display: "grid", gap: 3, minWidth: 0 }}>
        <span style={{ fontSize: 13.5, fontWeight: 600 }}>{l}</span>
        <span style={{ fontSize: 12, color: "var(--color-ink-2)", lineHeight: 1.45 }}>{sentence}</span>
      </span>
      <motion.span layout transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 1250, damping: 76 }}
        style={{ width: 40, height: 23, borderRadius: "var(--r-pill)", padding: 3, flex: "0 0 auto",
                 background: on ? "var(--color-verified)" : "var(--color-sunk)",
                 display: "flex", justifyContent: on ? "flex-end" : "flex-start" }}>
        <motion.span layout transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 1250, damping: 76 }}
          style={{ width: 17, height: 17, borderRadius: "var(--r-pill)", background: "var(--color-surface)" }} />
      </motion.span>
    </button>
  );
}
```
*(`snap` = `{ duration: 0.14, stiffness: 1250, damping: 76 }`, `motion.theme.ts:57` — resolved by
name, never a raw number. The knob's radius moves from `--r-xs` to `--r-pill`: a knob inside a pill is
not a control surface.)*

Sentences, in the tab's own voice (SYSTEM-9 §⑤.2 — say the mechanism):
- *May be introduced* — "Somebody you have both finished confirmed work with can put your name in front of a stranger. They cannot do it silently: you see the ask before they see your card."
- *May be tagged into work* — "Another member can name you on a brick they issue. It does not move your standing until you tick it."
- *May be named on a venture* — "Your name can appear on a venture wall you did not issue."
- *May be listed as a reference* — "A member can cite you when they claim a job. You are told each time."

### P9 · The composition — the field ledger stops being seven cards and becomes one catalogue
**This is where §T binds: build from the reference furthest from what this product already looks
like.** The ledger is currently seven separate 14px white cards in a stack, which is what every SaaS
settings page on earth looks like. The furthest reference in the corpus is **19–86** (refero style
`7a8c99db`, full style pulled): *"crisp 1px horizontal rules, tight tabular alignment, a full-width
list structure that creates a technical, document-like rhythm"*, `Table Row` = `paddingTop: 5px;
paddingBottom: 8px; border-bottom: 1px solid`, `Table Header Cell` = `paddingBottom: 12px;
border-bottom: 1px solid`, and *"Do not use a pageMaxWidth; allow content to span the full width, but
maintain internal content alignment."*

⛔ **AND THE PART THAT IS NOT TAKEN, STATED EXPLICITLY, BECAUSE THE TWO FILES CONFLICT AND SOMEBODY
HAS TO RESOLVE IT.** `DESIGN.md` rejects *"hairline-rule tables as the default structure"* and
*"0px radius"*, and SYSTEM-9 §② says *"elevation is a surface step, never a shadow"*. So the
mechanism I take from 19–86 is its **row rhythm, its tabular alignment and its monumental figure** —
and the division between rows is expressed as Pantara's **surface step**, not as 19–86's 1px black
rule. One `--r-card` container; rows alternating `--color-surface` / `--color-sunk`; a header row that
names the three columns the way 19–86's `Table Header Cell` does; column alignment held across all
seven rows so the eye reads down the visibility column as a column. Seven objects become one object.

The *content* of a row comes from **Airbnb's profile editor** (refero screen `2bdda801`, image
opened), which does the one thing this ledger does not: it distinguishes a declared field from an
undeclared one **by ink and affordance rather than by a badge**. Filled rows read "Label: value" in
full ink with a chevron; empty rows read the prompt in grey with no chevron. Applied here, the
"declared" pill stops repeating on all seven rows (it is currently the tenth appearance of the word
above the fold) and becomes the ledger's **column header** — declared once, over the column it
governs — with the single `derived from the record` row marked as the exception. That is the honest
hierarchy: six declared, one derived.

The **monumental figure** from 19–86 (`display` at large size, weight 400, letter-spacing −0.02em,
line-height 1.0) is the answer to the 820px of dead space in the right column: `36` at ~120px in
Archivo at a light weight, `hue.deep`, with `people hold confirmed work with you` set small beneath
it — one object that fills the column instead of three stacked panels that do not.

### P10 · The deck stops being twenty identical cards
**Aboard** (refero screen `b428cabd`, image opened) supplies the composition: a bucketed index on the
left — 40px mark, name, one line of role, selected row filled — and the full record beside it on the
right. Twenty 430px cards with twenty identical black buttons become a scannable index plus one open
record, which is both denser in information and far calmer. The buckets are the tab's own
vocabulary, not the alphabet: **Both ways** · **They answer what you want** · **You answer what they
want**, which is exactly the three cases `matchesFor` already computes (`life.ts:142`) and currently
throws away into a sort order. **Fonts In Use** (refero style `470e5fb7`, full style pulled) supplies
the density discipline for the index — `section gap 30px`, `element gap 5–10px`, caption 10px/1.1
under a 16px/1.2 title — so a row is two lines and not five.

Keep the deck grid as the 390 layout (an index rail does not work at 390); switch to index+record at
≥1000, where `LifeCard.tsx:225` already has the breakpoint.

### P11 · Copy and navigation
- `page.tsx:106` drop `sub={...}` or drop `LifeMatches.tsx:46` — the figure is printed twice.
- `[handle]/page.tsx:81` — `{isMe ? "Your two cards" : `${m.name}'s two cards`}`.
- The match card's name links to `/record/{handle}` (`LifeMatches.tsx:87`) — it should link to
  `/life/{handle}`, which is the card the reader is deciding about. `/life/[handle]` is currently
  reachable from exactly two places in the whole product (`app/inbox/page.tsx:134` and
  `app/record/[handle]/page.tsx:366`) and from neither of them with intent.
- `page.tsx:61` — drop `.slice(0, 5)` or make the door's tiles link to
  `/life?preview=1&want=${i.id}` so a live count leads to the thing it counts.
- The filter row needs a visible overflow affordance or a second line. Ten chips do not fit 1440 and
  2.5 fit 390.

---

## REFERENCES

### refero — styles

| id | what | what it supplies | what is NOT taken |
|---|---|---|---|
| `7a8c99db-5ce7-4fa4-b491-8f1fcac18991` | **19–86** (full style pulled) | ⛔ **the primary composition lock for the field ledger.** Row rhythm (`paddingTop 5 / paddingBottom 8`), the `Table Header Cell` that names a column and rules under it (`paddingBottom 12`), strict tabular alignment down a column, the monumental display figure at light weight (`line-height 1.0`, `letter-spacing −0.02em`), and "no pageMaxWidth — full width, internal alignment". Furthest reference from this product in the corpus: it is a monochrome archival index and Pantara is rounded pastel rooms. | its `#000000`/`#FFFFFF` palette, its `0px` radius, its single 400 weight, and its 1px black rules — replaced by Pantara's surface step per `DESIGN.md` and SYSTEM-9 §②. |
| `470e5fb7-8e29-4b30-acc5-fb2907d86b51` | **Fonts In Use** (full style pulled) | the density grammar for the match index: `section gap 30px`, `card padding 20px`, `element gap 10px`, caption 10px/1.1 beneath title 16px/1.2, and "separate sections with consistent vertical gap rather than alternating backgrounds" — the direct answer to the three-stacked-off-whites finding. | its 2px radius, its monochrome palette, its Relay Cond/Benton pairing, its 1180px cap. |
| `e8ec7aaa-65ae-418c-a31b-8365266eac77` | **Index** (index-space.org) | the state-as-inversion mechanism: "small rectangular pills, border-only buttons, and inverted black-on-white or white-on-black states rather than colourful accents" — how a selected intent chip reads as selected without spending a hue. | its serif display, its black bands, its 0px outlines. |
| `0a8a4374-b165-4ec0-99b7-ab0b20c37ba4` | **Portrait** | already cited in `LifeMatches.tsx:10` as a round-one lock; re-read and it still holds for the human-presence register. | its rainbow edging and layered shadows (forbidden). |

### refero — screens (all four images opened in full)

| id | product | what it supplies |
|---|---|---|
| `2bdda801-73e4-4152-9d62-bea6d0c79d82` | **Airbnb — profile editor** | the declared-field row: two columns of hairline-separated rows; **a filled field reads "Label: value" in full ink with a chevron, an empty one reads the prompt in grey with no chevron** — declaredness carried by ink and affordance, not by a badge on every row. Also: one visibility toggle governing a whole block with a full sentence under it ("Pick the stamps you want other people to see on your profile"), instead of a dropdown repeated per row. |
| `b428cabd-2772-4c13-ab56-1ec9644486da` | **Aboard — people directory** | the deck's replacement composition: a bucketed index rail (letter headers, 40px mark + name + role, selected row filled) beside one open record with its actions on the record, not on every row. |
| `f8399040-e8ab-4cf9-bfaa-3476f12c6c0a` | **The Org — "How do you prefer to work?"** | the control for "The bar" and Consent: a left label, a row of pill options, one selected, `Select one from each section`, explicit Back/Save. This is the mechanism that turns four dead spans into four settings. |
| `011c31e4-372d-4999-a330-cd74210a9bf8` | **Pinterest — Profile visibility** | the consent copy discipline: title, then a full sentence naming exactly what changes and for whom, then the switch; and Reset/Save that stay disabled until something has changed. Pantara's four consent rows currently carry no sentence at all. |

### refero — flows

| id | what | what it supplies |
|---|---|---|
| `11721` | GoFundMe — **Profile Visibility Settings** (5 screens) | the shape of a visibility change that is not silent: overview → options → **explicit confirmation** → what the new state produces → the updated public view. Pantara's per-field select (`LifeCard.tsx:95`) changes state with no confirmation and no "here is what a stranger now sees". |
| `10109` | Raycast — **Profile Management** (5 screens) | public view → editor → change → save confirmation → **public view again**. The return leg is the piece `TwoCards` is missing: it saves to `localStorage` (`TwoCards.tsx:34`) and never shows you the card as somebody else gets it. |

### Motion+ — real source, read from the installed package

⛔ *See the note at the top: `ReadMcpResourceTool` is unavailable in this agent, so the `motion://`
URIs below are named for the implementing pass to pull. The APIs are verified against the declaration
files in this repo, which I read in full.*

| source | verified at | what it supplies |
|---|---|---|
| `ScrambleText` — `motion://docs/react/react-scramble-text` | **`node_modules/motion-plus/dist/react-entry.d.ts`** (props: `active`, `delay`, `duration` (accepts `Infinity`), `interval`, `chars`, `onComplete`, `as`) | ⛔ **the withheld-field mechanism.** A field the viewer may not see renders its own character count scrambling, not a blank — `active` gates it, `duration={Infinity}` holds it, `chars` carries the glyph set. Already used correctly in this repo at `src/components/Tiers.tsx:123`, so the import path and the reduced-motion pattern are proven here. |
| `AnimateView` — `motion://examples/react/animate-view-clip-path` | **`node_modules/motion-plus/dist/animate-view.d.ts`** (`enter`/`exit`/`share`/`update` each take `TargetAndTransition`, plus `transition`, `name`) | the reveal when a field's visibility is widened: a `clipPath` animation from the centre outward, keyed on the field's `name`. Already mounted in this repo at `src/components/PageIn.tsx:60`. |
| `AnimateNumber` — `motion://docs/react/react-animate-number` | `react-entry.d.ts` (`trend`, `prefix`, `suffix`, `format`, `locales`, `transition`) | the mutuals figure. **`trend` is the prop `draw.tsx` is not using and should be:** a figure that went up spins up. |
| `motion://examples/react/exit-animation` (MotionScore S) | already cited at `LifeCard.tsx:11–17` and `TwoCards.tsx:7–12` | the disclosure collapse and the card swap. Both correct as built; no change. |
| `motion://examples/react/radix-toggle-group` (MotionScore B) | named by `search-motion-source` for "tab select shared layout indicator" | the intent filter: **shared-layout indicator with `mix-blend-mode`**, so the selected chip's dark ground travels between chips instead of nine chips each re-painting. Pairs with `motion://examples/react/shared-layout-animation` and `motion://docs/react/react-layout-group`. |
| `motion://ui/react/swipe-actions` | named by `search-motion-source` | the pass gesture at 390, where a 44px × button in a 9244px scroll is the wrong affordance. **Needs `npx shadcn@latest add` into a shared path — a tab agent may not run it; queued below.** |
| `motion.theme.ts:57–61` | this repo | `snap` for the switches and chips, `ui` for the disclosure, `gentle` for the room, `lively` for the one good-news event (a mutual match landing). Resolved by name. |

---

## SIGNATURE

> ## **THE DECLARATION LEDGER — one object, seven rows, three columns, and a column that can be read down.**

Not a badge, not a card stack: **a single ruled catalogue of what a member has said about themselves,
where the third column is the only thing that changes between two readers of the same page.**

Its three columns are `WHAT THEY SAID` · `HOW IT GOT THERE` · `WHO CAN READ IT`, ruled once at the top
in the 19–86 header-cell manner, and held in alignment down all seven rows so the eye can read the
visibility column as a column — which is the whole point, and is currently impossible because each
row is its own card with its own internal layout. Six rows say **declared**; exactly one says
**derived from the record**, and it is the only row whose value the member cannot touch. That single
contrast — six things you typed, one thing the record typed for you — *is* Pantara Life, and the
current build buries it by putting the same pill on every row.

It exists nowhere else in the product: the Market has walls of bricks, the Record has a wall of
confirmed work, the Consensus has a cartogram. **Nothing else in Pantara is a document whose rows
render differently depending on who is reading it.** Recognisable from across a room by the third
column alone — a vertical run of `Only me` / `One room` / `People we both know` / `Anyone` with the
withheld rows scrambling in place beside them.

---

## TWO INVENTIONS

*(Per BRIEF-9 §④.1: the shapes and timings are sourced; what is invented is which sourced thing,
where it goes, what it is bound to, and the functionality.)*

### Invention 1 — VISUAL / MOTION · **THE REDACTION**

**A field you are not allowed to read does not go blank. It scrambles, forever, at the right length.**

**Bound to:** `VISIBLE[vis[f.key]].includes(viewer)` — the boolean that P4 introduces. Nothing else
can trigger it, and it is evaluated on the server, so the true value never reaches the client for a
viewer who may not see it. **That is the point: the scramble is not a mask over data that is present,
it is a rendering of data that was never sent.**

**Sourced from:** Motion+ `ScrambleText`, API verified in
`node_modules/motion-plus/dist/react-entry.d.ts`; `duration={Infinity}` is the documented way to hold
the scramble until `active` goes false, and the component is already proven in this repo at
`Tiers.tsx:123`. `chars` is set to `"·—–|/\\"` so it reads as struck-through record rather than as
the matrix.

```tsx
function Withheld({ level, len }: { level: string; len: number }) {
  const reduced = useReducedMotion();
  const hue = SURFACE_HUE.life;
  return (
    <span style={{ display: "inline-flex", alignItems: "baseline", gap: 9 }}>
      <ScrambleText
        active={!reduced} duration={Infinity} interval={0.09}
        chars={"·—–|/\\"}
        style={{ fontSize: 14.5, color: "var(--color-ink-3)", fontFamily: "var(--font-mono)" }}
      >{"—".repeat(Math.min(len, 22))}</ScrambleText>
      <span style={{ fontSize: 11.5, fontWeight: 650, color: hue.deep }}>
        {level === "private" ? "kept back" : level === "mutuals" ? "for people you both know" : "for one room"}
      </span>
    </span>
  );
}
```

**Reversed how:** under `prefers-reduced-motion` (`useReducedMotion()`), `active={false}` and the row
renders a static rule of the same length with the same label — the information is identical, only the
movement is gone. And it reverses semantically, which is the test SYSTEM-9 §④.2 sets: when a member
widens a field's visibility on their own card, the same row plays the **opposite** direction — the
scramble resolves into the true value via `AnimateView`'s `clipPath` reveal
(`motion://examples/react/animate-view-clip-path`, `animate-view.d.ts`), keyed on `name={f.key}`. The
motion is not decoration; it is the only thing on the page that shows you what your own setting *does*
to a stranger, and it would read wrong if you played it backwards.

**Why it is worth building:** the tab's whole argument is that you control what is known about you.
Today that argument is made in a chip that says "Only me" over a value anyone can read (B2). The
redaction makes the argument *visible on every stranger's card*, which no competitor does and no
settings page can.

### Invention 2 — FUNCTIONAL · **THE MIRROR — "here is your card as they get it"**

**A control on your own Life card that re-renders the page as any of the four viewer classes, live,
with every withheld field redacting in place.**

Four pill options — `Only me` · `One room` · `People we both know` · `Anyone` — using The Org's
grouped-pill mechanism (refero screen `f8399040`) and the shared-layout indicator from
`motion://examples/react/radix-toggle-group`, so the selected ground travels between the four rather
than four chips repainting. Selecting one sets `viewer` and the entire ledger, the bar, the consent
block and the introduction price re-resolve through `VISIBLE` — rows redact and un-redact with the
Invention-1 motion, all off one state change.

**Bound to:** the `viewer` prop from P4, which is the same value that governs a real stranger's
render. **Nothing is simulated** — it is literally the same code path a stranger hits, run with a
different argument. That is what makes it trustworthy rather than a preview mock.

**Reversed how:** it is a pure view state with no write; leaving the page or choosing `Only me`
returns you to your own full card, and nothing about the mirror can change what anybody else sees. A
banner states so in the tab's voice: *"You are reading your own card as somebody else gets it.
Nothing here changes what they can see — the column on the right does that."*

**And the chain it starts, which is the point** (BRIEF-9 §④ "follow the chain"): once a member can see
their card as a stranger, the obvious next question is *"then why can nobody find me?"* — so the
mirror carries one live figure under it, computed from the same `matchesFor` the deck uses:
**"`n` of the 24 people who match you can see enough of this card to ask."** Widen a field and the
figure springs (`AnimateNumber` with `trend`, `react-entry.d.ts`). That figure is the honest,
non-manipulative version of a completeness meter: it never says your profile is "80% complete", it
says exactly how many real people your own settings are currently refusing, and it goes **down**
truthfully when you narrow something — which is the test that it is information and not a nag.

---

## PROPOSED — shared

**Named here for the co-ordinating pass. This tab edits none of these.**

| # | file | change | why |
|---|---|---|---|
| S1 | `src/lib/palette.ts` | **Add `deep` values to the state hues used as text, and add a `--color-d-*-deep` CSS custom property for each of the twelve domain hues.** `DOMAIN_HUE.*.deep` already exists in the object (`palette.ts:10–22`) but there is no CSS variable for it, so any surface writing `var(--color-d-ds)` as text has no correct token to move to. This blocked 5 of my 9 contrast fixes from being one-line swaps. | SYSTEM-9 §② can only be obeyed if `deep` is reachable from CSS the same way `solid` is. |
| S2 | `src/app/globals.css:23–24` | ⛔ **`--color-ink-3` (`#8b8291`) measures 3.68:1 on `#fff`, 3.51:1 on paper, 3.19:1 on sunk. `--color-ink-4` (`#b8b1bd`) measures 2.09:1 on white.** Both are used at 10.5–13px. Proposed: `--color-ink-3: #6f6678` (≈ 5.5:1 on white) and `--color-ink-4: #8b8291` (≈ 3.7:1, and restricted by rule to ≥18px). | 97 + 47 instances on **this tab alone**; it will be thousands across 22. This is the single highest-leverage change in the sweep. |
| S3 | `src/app/globals.css` | **`--color-brand` (`#ff4d2e`) with `#fff` on it is 3.31:1.** Every `Btn tone="brand"` in the product fails AA. Either darken the brand for button fills or set brand-button text to `--color-brand-deep` on `--color-brand-soft`. **Founder-visible decision — flagging, not deciding.** | 4 instances here; it is the primary action colour platform-wide. |
| S4 | `src/components/draw.tsx:90–99` | `AnimateNumber` emits the full 0–9 digit reel into the SSR payload (measured: ~20 digit nodes for the value `3`, ~40 for `65`). Either render the resting string server-side and mount `AnimateNumber` after hydration, or accept it and document it — but SYSTEM-9 §④.1 ("at rest it is finished") currently reads as satisfied and is not. Also: `AnimateNumber` supports `trend` (verified in `react-entry.d.ts`) and `SpringNum` does not expose it. | 39 offending nodes on `/life/ines`; every tab with a figure has this. |
| S5 | `src/app/globals.css` | **Define `--color-life-room`** (or remove the reference). It is used at `src/app/life/page.tsx:127` and defined nowhere, so a hardcoded `#f6efe6` has been the Life hero's colour silently. Worth a grep for other `var(--color-*-room, #…)` fallbacks doing the same thing on other tabs. | B8. A tab's ground is the one free variable; this one escaped the palette entirely. |
| S6 | `src/components/prim.tsx:109–137` (`Chip`) | `Chip` is already pill, already takes `hue` and correctly uses `hue.room` + `hue.deep` (`:132`). **Nothing on this tab uses it** — `LifeMatches.tsx:176` and `page.tsx:148` both hand-roll a chip at `--r-xs` with `solid` as text. Propose the shared-chrome pass audit for hand-rolled chips across all 22 tabs; the primitive is correct and is being bypassed. | 145 off-grammar radii on one route. |
| S7 | Motion UI install | **`npx shadcn@latest add @motion/swipe-actions`** (`motion://ui/react/swipe-actions`) for the pass gesture at 390. A tab agent may not run it; requesting the co-ordinating pass install it and report the path. | BRIEF-9 §① — Motion UI sections are installed centrally. |
| S8 | `src/lib/types.ts:184` + `src/lib/life.ts` | `consent.mayIntroduce` has three values and the product only ever tests `!== "nobody"` (`life.ts:140`). `"mutuals"` is currently indistinguishable from `"anyone"` everywhere. Propose a shared `mayIntroduceVia(introducee, introducer, asker)` helper in `src/lib/social.ts`, since `/network`, `/record` and `/inbox` all reason about the same relation. | B4 — the consent rule is stated in four places and enforced in none. |
| S9 | `ROUTES.md` / `progression.ts` | `/life/[handle]` is linked from exactly two places product-wide (`app/inbox/page.tsx:134`, `app/record/[handle]/page.tsx:366`) and from neither with intent; the match deck sends you to `/record/{handle}` instead. Whoever owns the unlock/navigation re-design in the co-ordinating pass should know that a whole route is effectively orphaned. | BRIEF-9 Lens 2. |
