# wire — round 2

Read first: `ROUTES.md`, `SYSTEM-9.md`, `BRIEF-9.md`, `CLAUDE.md`, `DESIGN.md`.
Measured on the running dev server at `http://localhost:3300/wire` with Playwright, at 1440×900 and
390×844, on 2026-09-16. Nothing in this file was changed in the tree.

⛔ **ONE SOURCE WAS UNREACHABLE AND I AM SAYING SO RATHER THAN FILLING THE GAP.** `mcp__motion-plus__search-motion-source`
returns `motion://…` URIs, and **this agent has no `ReadMcpResourceTool`** — I called `ToolSearch` for it
twice (`select:ReadMcpResourceTool`, then a keyword search) and it is not in my tool set, so I could not
read the example bodies. I did not invent replacements. Instead I took Motion+ source from the copy
already installed in this repo — `node_modules/motion-plus` (`@motionplus/core@2.12.0`), whose
`dist/react-entry.d.ts` is the real API surface — and I cite line numbers into it below. `WebFetch` on
`https://examples.motion.dev/react/number-engagement-stats` returns **"NO SOURCE ON PAGE"**; the demo
pages carry no code. Whoever implements this should read the four `motion://` URIs listed in REFERENCES
with a client that has the resource tool before writing the bodies.

---

## MEASURED

### 1440 × 900, at rest

| | |
|---|---|
| document height | **10 295px**; viewport 900; scrollable range **9 395px** |
| `.wire` grid | 1300 × 9982 at x=112, y=233 · `grid-template-columns: 620px 330px` · gap 22 · `justify-content: center` · `align-items: start` |
| feed `<section>` | 620 × **9 982px**, x=276 |
| `.wire-flank` | 330 × **1 124px** · **`position: static`** · `top: auto` |
| `<main>` | 1356 wide (`wide` is set, so no 1280 cap); the two columns occupy **972px**; **164px of dead margin each side** |
| sticky chrome | topbar 60 + page header 81 = **141px**, 15.7% of the viewport, permanently |
| content | 42 `<article>` · 2 778 DOM nodes · 202 `<svg>` · 160 `<button>` · 115 `<a>` |
| console | clean at rest; **one uncaught error on interaction — see BROKEN 2** |

### The flank's scroll behaviour — measured, and the founder is exactly right

`.wire-flank` has **no `position` at all**. It is a 1124px static grid item beside a 9982px column.

| scrollY | flank top | flank bottom | flank pixels on screen |
|---:|---:|---:|---:|
| 0 | 233 | 1357 | 667 |
| 400 | −167 | 957 | 900 |
| 900 | −667 | 457 | 457 |
| 1400 | −1167 | **−43** | **0** |
| 2000 | −1767 | −643 | 0 |
| 4000 | −3767 | −2643 | 0 |
| 8000 | −7767 | −6643 | 0 |
| 9395 (end) | −9162 | −8038 | 0 |

**The right column leaves the screen at scrollY 1358 and never comes back. 8 038 of the 9 395 scrollable
pixels — 85.6% of the page — are a 620px column of posts beside 540px of empty white paper.** At scrollY
4000 the right 37% of a 1440 monitor is blank. That is the screenshot he was describing.

The cause is one missing declaration at `src/app/wire/page.tsx:172`. The grid already sets
`align-items: start` (`page.tsx:145`), and nothing in the ancestor chain clips — the three sticky
elements that *do* exist on this route (`.rail`, `.topbar`, the page header) all pin correctly at every
scroll position I sampled, so the chain is proven clean. `position: sticky` was simply never written.

### 390 × 844

| | |
|---|---|
| document height | 11 703px · `overflow-x` = 0 (no horizontal page scroll — good) |
| `.wire` | collapses to one 362px column at ≤1100px (`page.tsx:238`) |
| `.wire-flank` | **`display: none`** — Breaking, Hot bricks, Worth following and Notifications, **1 124px and four panels, are deleted on mobile** |
| sticky chrome | topbar 60 + header **127** = **187px = 22.2% of the viewport** before a single post |
| h1 | 26px, 221px wide |
| lens row | horizontal scroller; **the ACTIVE lens ("Everything") is clipped by the right edge at rest** |
| tap targets | reply / quote / offer = **16 × 16px**; like = 31 × 12px; ticker links 17px tall. WCAG 2.2 AA floor is 24×24; iOS HIG is 44×44. These are the four primary actions on every post. |
| rail | hidden ≤900px — so between 900px and 1100px the rail is gone *and* the flank is still shown, and below 900 both the rail and the flank are gone |

### Radius, on the whole route (walk rule 16's measure, plus the semantic one it does not make)

Counts of every non-zero computed `border-radius` at 1440:

`1px ×42 · 2px ×42 · 3px ×68 · 5px ×1 · 10px ×44 · 14px ×36 · 20px ×5 · 40px ×1 · 9999px ×29`

Restricted to `<button> <a> <input> <select> <textarea>`:

`14px ×8 · 10px ×4 · 3px ×3 · 9999px ×1`

**There is exactly one pill on the entire Wire.** `SYSTEM-9.md` §② says `9999px` means *you can act on
this* and that it never varies by tab. The lens tabs (`page.tsx:128`), the Hot-window buttons
(`WireFlank.tsx:39`) and the "Say something" CTA (`Composer.tsx:60`) are all `--r-xs` 10px — a real
token, so **`walk` rule 16 passes them silently**, because rule 16 checks that a number is a token and
never that it is the *right* token. The 8px the round-one sweep found is gone; the semantic break is not.

`Composer.tsx:137` renders the audience `<select>` at **`borderRadius: 0`**. `DESIGN.md` §"Nothing
sharp": *"0px radius does not exist in this system."* Rule 16 only inspects radii `> 0`, so this is
invisible to the walk too.

### Contrast — 40 text nodes below AA on one screen

Computed foreground against the nearest opaque ancestor background:

| token | value | on | ratio | where it is used on this tab |
|---|---|---|---:|---|
| `--color-ink-4` | `#b8b1bd` | `#ffffff` | **2.09 : 1** | the kind verb ("asked", "ticked it off"), the relative time ("4m", "7h", "1d"), "435 opens", "seen", the mention counts — **on every one of the 42 posts** |
| `--color-ink-3` | `#8b8291` | `#ffffff` | **3.68 : 1** | the `@handle`, the reply/quote/offer glyphs, "due in 31d", "most referenced", the composer placeholder at 14.5px |
| `#ffffff` | on `--color-brand` `#ff4d2e` | | **3.31 : 1** | the "Say something" CTA, 13px / 700 |
| `--color-oink-3` | `#7d7095` | `--color-brand-deep` | **4.14 : 1** | every brick code in the tape |

### Three lenses

| lens | tab says | feed renders | banner |
|---|---:|---:|---|
| Following | 74 | 42 | — |
| Trending | 112 | 42 | "Ranked by likes alone…" |
| Everything | 112 | 42 | — |

Trending's ordering is **correct** — the first six like-counts are 27, 26, 25, 24, 23, 22, so no rank
contains time, exactly as `lib/wire.ts:16` claims. The 42-of-112 ceiling is at `page.tsx:50`, and **there
is no next page, no "load more" and no infinite scroll: 70 posts in the Everything lens are unreachable.**

### The tape

12 items (one settlement per domain), and the deltas it prints:

`▲5.5% · ▼81.2% · ▼49.2% · ▼66.7% · ▲295.0% · ▼69.0% · ▼89.0% · ▼91.6% · ▲10.8% · ▲150.8% · ▼27.9% · ▲56.5%`

A price tape whose modal reading is a 90% collapse. Cause at `src/lib/wire.ts:125`: `prev` is *the
previous settled job in the same domain*, so a £4.6k job following a £55k job prints −91.6%. Two jobs
are not two prints of one instrument.

### Keyboard

22 tab stops from the top of the page reach only as far as the **first post's** action row. The `<aside>`
is after the entire 42-post section in DOM order, so **the Breaking strip, Hot bricks, Worth following
and Notifications are roughly 160 tab stops from the top of the document** and unreachable in practice.

---

## BROKEN

### 1 · The right-hand column does not follow you down — `src/app/wire/page.tsx:172`

```tsx
<aside className="wire-flank" style={{ display: "grid", gap: 14, alignContent: "start" }}>
```

No `position`. Reproduce: open `/wire` at 1440×900, scroll to 1400. The right column is gone and does
not return for the remaining 7 995px. Numbers in MEASURED. `ROUTES.md` is right that this is Wire-owned;
`WireFlank.tsx` is imported by `/wire` alone, and the missing declaration is on the `<aside>` in the
route file, not in shared chrome.

### 2 · ⛔ TYPING ONE CHARACTER INTO THE COMPOSER DESTROYS THE PAGE — `src/components/Composer.tsx:144`

```tsx
<Btn tone="solid" size="sm" disabled={!body.trim() || (needsObject && !object)}>
  {needsObject && !object ? `Name a ${current.bound} first` : current.label}
</Btn>
```

No `onClick`, no `href`, no `type="submit"`. `prim.tsx:185-187` throws in development precisely for this:

```
Btn "Say" has no href, no onClick and is not a submit — it would render as a control that does nothing.
```

Reproduce, verbatim: load `/wire`, click the composer line, type **one character**. Measured: `article`
count goes **42 → 0** and the route is replaced by *"This page couldn't load · Reload to try again, or go
back."* The button is only `disabled` while the body is empty, so the first keystroke enables it and the
guard fires on the next render. In production `NODE_ENV` suppresses the throw and it ships instead as a
dead button — the exact thing `Rule 13` was written to stop. **This is the single worst fault on the tab
and the composer has therefore never worked.**

### 3 · The whole right column is deleted on mobile — `src/app/wire/page.tsx:238`

```tsx
@media (max-width: 1100px) { .wire { grid-template-columns: minmax(0,1fr) !important; } .wire-flank { display: none !important; } }
```

Breaking, Hot bricks, Worth following and Notifications — four panels, 1 124px, every one of them
reading from the record — do not exist below 1100px. `BRIEF-9.md` §④.3: *"NO FUNCTIONALITY IS REMOVED
unless what replaces it is better."* Nothing replaces it.

### 4 · A reply count you cannot open — `src/components/PostCard.tsx:138`

`<Act label="reply" count={p.replies} …>` prints `repliesTo(post.id).length` (`lib/wire.ts:162`,
computed at `page.tsx:60`). Clicking it opens a compose box. **There is no way to read the replies that
the number counts.** `repliesTo` returns the rows and the route throws all of them away except
`.length`. The vertical thread rule drawn at `PostCard.tsx:70` runs down from the avatar to nothing.

Also measured: after sending a reply the written row appears (`PostCard.tsx:176-190`, correct) but the
count beside the glyph does not move.

### 5 · The "seen" figure is fabricated and presented as a measurement — `src/components/PostCard.tsx:154`

```tsx
<Views start={p.replies * 37 + p.post.likes.length * 11 + 42} />
```

`37`, `11` and `42` are arbitrary. `react.tsx:70-93` then adds exactly **one** on intersection, once per
page load. So "153 seen" is `replies×37 + likes×11 + 42`, and it becomes 154 when it scrolls past you.
`SYSTEM-9.md` §⑤.3 requires a figure to carry its denominator; this one has no numerator.

### 6 · The tape prints ±90% moves on real money — `src/lib/wire.ts:125` and `src/components/Ticker.tsx:49`

Two separate faults in one strip.
(a) **The delta is job-to-job**, not against a series. Numbers in MEASURED.
(b) `Ticker.tsx:33-36` states, in a comment: *"No colour is spent on up and down, because colour on this
product means one thing: both parties ticked the work."* Thirteen lines later, `Ticker.tsx:49`:

```tsx
<span className="fig" style={{ fontSize: 10.5, color: up ? "var(--color-verified)" : "var(--color-brand)" }}>
```

It spends **confirm green** on "the price went up". `SYSTEM-9.md` §②: *"Confirm green means one thing:
both parties ticked. It is never a general success colour and never an accent."* The comment and the
code contradict each other in the same file.

### 7 · A brick reference on the Wire carries no colour at all — `src/components/PostCard.tsx:341-378`

`BrickAttachment` draws `border: 1px solid var(--color-line)` (`:346`), a 3px stripe that is
`--color-seal` or `--color-ink-4` (`:348`), and the domain as a **grey** `--color-sunk` chip with
`--color-ink-3` text (`:353`). `DOMAIN_HUE` is imported at `PostCard.tsx:9` and used only by
`BlockAttachment` (`:316`) and by the post image via `page.tsx:77`. **So a project reference is drawn in
its field's colour and a job reference is drawn in grey, in the same card, three lines apart.** This is
the exact gap the founder pointed at.

### 8 · `0px` radius on a control — `src/components/Composer.tsx:137`

`borderRadius: 0` on the audience `<select>`. Forbidden by `DESIGN.md`; invisible to `walk` rule 16.

### 9 · Twenty-one dead symbols in the route file — `src/app/wire/page.tsx`

Imported and never used: `Fig, Money, H, Chip, Btn, Refusal, MemberName, Seal` (`:4`), `BrickCompact`
(`:8`), `LineChart, StackedBars, Bar` (`:10`), `ACTIVE` (`:14`), `neighbours, other, verticals` (`:17`),
`settledSeries` (`:18`), `STATE_HUE` (`:19`), `date` (`:21`), `DOMAIN_BY_ID` (`:22`). Plus a computed and
unrendered local, `chartDomains` (`:101`), which also makes `demand` (`:97`) dead work on every request.
The three chart components are imported into the route and the route draws no chart.

### 10 · Duplicated seed copy, visible on one screen — `src/lib/content.ts`

At scrollY 4000, two consecutive posts (@anand and @ninebridges) carry the identical sentence: *"I can
fill this. Three comparable deliveries on my wall, and the people who asked for them ticked all three."*
A feed that repeats itself verbatim within one viewport reads as generated.

### 11 · The flank is ~160 tab stops from the top

DOM order puts the `<aside>` after all 42 posts (`page.tsx:172`). Numbers in MEASURED.

### 12 · Hot bricks is not hot

At rest the 24-hour window's top two rows both read **"1 mention"** (see `shots`, and `lib/wire.ts:92`).
A leaderboard whose leader has one mention is a list, and the panel calls itself "most referenced".
`hotBricks` filters `refs > 0`, so any single mention qualifies. The refusal copy already exists for the
empty case (`WireFlank.tsx:59`); there is none for the *thin* case, which `SYSTEM-9.md` §⑤.4 requires.

---

## PROPOSED

### P1 · The flank follows you down — the named fault

**Base, CSS only, correct with JavaScript switched off, and it satisfies `walk` rule 1 and rule 3.**
Replace `src/app/wire/page.tsx:172`:

```tsx
<aside className="wire-flank noscroll" style={{
  display: "grid", gap: 14, alignContent: "start",
  position: "sticky", top: "calc(var(--topbar) + 10px)", alignSelf: "start",
  maxHeight: "calc(100dvh - var(--topbar) - 20px)",
  overflowY: "auto", overscrollBehavior: "contain",
}}>
```

`.noscroll` (`globals.css:189-194`) already hides the bar and sets `overscroll-behavior: contain`, which
is what rule 3 demands. Nothing inside the flank is `position: sticky`, so making it a scroll container
traps no sticky — rule 1 checked, the same check `Shell.tsx:42-57` made for the rail.

**Enhancement — X's actual behaviour, which is what he asked for: the column scrolls with you until its
bottom reaches the viewport bottom, then pins, with no inner scrollbar.** New export in
`src/components/WireFlank.tsx`; the server still sends the `sticky` resting state above, so nothing is
gated on the client.

```tsx
"use client";
/* MOTION/LAYOUT SOURCE · X home, refero screen ab125478-8fc4-48e0-acdc-e917514d0c16 (opened):
   "a narrower right sidebar with premium signup, trending topics, and follow suggestions … the
   center content scrolls while sidebars are structured in vertically grouped sections."
   A column taller than the viewport pins its BOTTOM, not its top, which in CSS is a negative
   `top`. Geometry is read from a ResizeObserver and a passive resize listener — never from a
   pointer handler (SYSTEM-9 §④ rule 4). */
export function Flank({ children }: { children: React.ReactNode }) {
  const ref = React.useRef<HTMLElement>(null);
  React.useEffect(() => {
    const el = ref.current; if (!el) return;
    const GAP = 14;
    const fit = () => {
      const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--topbar")) || 60;
      const h = el.scrollHeight;
      const room = window.innerHeight - top - GAP * 2;
      if (h <= room) { el.style.top = `${top + GAP}px`; el.style.maxHeight = ""; el.style.overflowY = ""; }
      else { el.style.top = `${window.innerHeight - h - GAP}px`; el.style.maxHeight = "none"; el.style.overflowY = "visible"; }
    };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(el);
    window.addEventListener("resize", fit, { passive: true });
    return () => { ro.disconnect(); window.removeEventListener("resize", fit); };
  }, []);
  return (
    <aside ref={ref} className="wire-flank noscroll" style={{
      display: "grid", gap: 14, alignContent: "start",
      position: "sticky", top: "calc(var(--topbar) + 14px)", alignSelf: "start",
      maxHeight: "calc(100dvh - var(--topbar) - 28px)", overflowY: "auto", overscrollBehavior: "contain",
    }}>{children}</aside>
  );
}
```

**And trim the column so it fits.** 1 124px of panel beside a 900px viewport is the reason the pin has to
be clever at all. Notifications (450px, `page.tsx:210-233`) duplicates `/inbox`; cut it to three rows and
a link, and the flank lands near 780px and simply pins with `top: var(--topbar)`. Then also move the
`<aside>` **above** the `<section>` in DOM order and re-order visually with `order: 2` on the grid, which
fixes BROKEN 11 for free.

### P2 · The composer sends — `src/components/Composer.tsx:144`

Give the button the handler the guard is asking for, and then follow the chain rather than stopping at
"it no longer crashes". The route already owns every piece:

```tsx
const [sent, setSent] = React.useState<null | { act: ActId; body: string; object: string | null; audience: string; deferred: string }>(null);
…
<Btn tone="solid" size="sm"
  disabled={!body.trim() || (needsObject && !object)}
  onClick={() => {
    setSent({ act, body: body.trim(), object, audience, deferred: deferred.trim() });
    setBody(""); setDeferred(""); setObject(null); setOpen(false);
  }}>
  {needsObject && !object ? `Name a ${current.bound} first` : current.label}
</Btn>
```

The chain, each step forced by the last:
1. **the post lands at the top of the feed while you watch it** — `AnimatePresence` + `layout`, the
   exit-animation pattern already cited at `PostCard.tsx:16-22` and `WireFlank.tsx:8-13`
   (`motion://examples/react/exit-animation`, MotionScore S), on `ui` 0.26s from `motion.theme.ts`;
2. **it says which row it wrote**, the way `PostCard.tsx:176-190` already does for a reply;
3. **the three counts on the lens tabs move** — 74/112/112 are live figures and a new post changes one;
4. **`cut`, `quote`, `offer` and `verify` are object-bound acts with real consequences** — `cut` opens a
   job, `offer` writes an offer the issuer can refuse (that copy already exists at `PostCard.tsx:279`),
   `verify` is half of a two-party tick. Each must land its row in the feed and in the flank's
   Notifications, or the act picker at `Composer.tsx:20-27` is six labels for one behaviour.

### P3 · The flank survives mobile — `src/app/wire/page.tsx:238`

Do not hide it; **make it the fourth lens.** At ≤1100px the lens row (`page.tsx:123-141`) gains one more
item — *The desk* — which swaps the 42-post feed for the four flank panels stacked at full width. It
costs zero new vertical space, reuses a control a member has already learned, and every panel becomes
reachable. Composition taken from **The Verge** (style `678bb1b2`, opened in full): *"Today's Stream Tab
Bar + Feed Item"* — one tab bar that switches what the single column is, rather than a second column
that has nowhere to go. Palette and type stay Pantara's.

### P4 · The tape tells the truth — `src/lib/wire.ts:118-136`, `src/components/Ticker.tsx:49`

```ts
/* A move is against the domain's own recent settlements, not against whichever job happened
   to settle before it. Under three settlements there is no series, so there is no move —
   SYSTEM-9 §⑤.4: a refusal states what is missing. */
const series = settled.filter((x) => x.domain === b.domain).slice(0, 6).map(totalGbp);
if (series.length < 3) { out.push({ …, delta: null, thin: series.length }); continue; }
const median = [...series].sort((a, z) => a - z)[Math.floor(series.length / 2)];
```

and render the thin case as `TK · £6.5k · 2 settlements, so there is no move` rather than `▼81.2%`.
Then delete `var(--color-verified)` from `Ticker.tsx:49` and set **both** directions to
`var(--color-oink)`, leaving `▲`/`▼` and the sign to carry direction — which is what the file's own
comment at `Ticker.tsx:33-36` already promises.

### P5 · The radius grammar, applied

| file:line | today | should be |
|---|---|---|
| `page.tsx:128` | lens tab `--r-xs` | `--r-pill` |
| `WireFlank.tsx:39` | Hot-window button `--r-xs` | `--r-pill` |
| `Composer.tsx:60` | "Say something" CTA `--r-xs` | `--r-pill` |
| `Composer.tsx:137` | audience select `0` | `--r-pill` (it is a control) |
| `Composer.tsx:105`, `:130` | textareas, no radius | `--r-xs` (a control surface) |
| `PostCard.tsx:346` | brick card, no radius | `--r-sm` (a row that holds) |
| `PostCard.tsx:108` | outside-event box, no radius | `--r-sm` |
| `PostCard.tsx:382` | chart box, no radius | `--r-xs` |

That is 29 pills today against 8 controls at 14px and 4 at 10px. Only the first three are visible enough
to change the feel of the tab; all eight are the grammar.

### P6 · The founder's own example, followed all the way through

> *"When you reference a brick or tag Pantara Analyst, it could come with the colour it has in the tag in
> the Wire, and maybe it can have an animation."*

**First, the finding that makes the example sharper than he knew: the Wire has no inline referencing at
all.** I counted the seed: `src/lib/content.ts` contains **2** brick codes and **1** `@handle` inside all
post bodies. A reference is a card *below* the text (`PostCard.tsx:131`), and that card is grey
(BROKEN 7). So there is nothing to colour yet. The chain:

**a · The reference becomes a token in the sentence.** Source: Stocktwits (refero screen
`f8832e12-7420-4adf-855a-ed0390372253`, opened) — *"inline ticker links"*, a `$TICKER` inside prose that
is a coloured, clickable object. Pantara already has the hue table.

```tsx
/* REFERENCE SOURCE · Stocktwits inline ticker token, refero f8832e12 (opened).
   COLOUR SOURCE · Pantara's own DOMAIN_HUE. A hue means a field and nothing else
   (SYSTEM-9 §②), so a code in a sentence is the field's `deep` on the field's `room`. */
const CODE = /\b([A-Z]{2}-\d{4})\b|(@[a-z][a-z0-9-]*)/g;
function Body({ text }: { text: string }) {
  return <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, maxWidth: "68ch" }}>
    {split(text, CODE).map((piece, i) =>
      piece.code
        ? <Token key={i} code={piece.code} hue={DOMAIN_HUE[piece.code.slice(0, 2) as DomainId]} />
        : piece.handle
          ? <Token key={i} code={piece.handle} hue={piece.handle === "@pantara" ? SURFACE_HUE.analyst : undefined} />
          : <React.Fragment key={i}>{piece.text}</React.Fragment>)}
  </p>;
}
```

`Token` renders `--r-pill`, `background: hue.room`, `color: hue.deep` — **`deep`, never `solid`, because
`SYSTEM-9.md` §② measured `solid` on `room` at 2.2:1 and `deep` on `room` at 7:1.** Tagging the Analyst
takes `SURFACE_HUE.analyst` (`#6d4bff` Iris), which is the one hue on the platform that already means
"the Analyst".

**b · The card under it stops being grey.** `PostCard.tsx:346` takes the same hue:
`borderLeft: 3px solid ${DOMAIN_HUE[b.domain].solid}` and the domain chip at `:353` moves from
`--color-sunk`/`--color-ink-3` to `hue.room`/`hue.deep`. Now the token and the card are visibly the same
object, and the Wire matches `/market` and `BlockAttachment` instead of contradicting them.

**c · The composer binds the object as a chip, not a `<select>`.** Source: Rox (refero screen
`3c19be0b-75bb-4449-be58-201e97fb0927`, opened) — a composer whose bound object sits as a removable chip
in the bottom control strip carrying the object's own colour, with `@` to mention content inline. Replace
`Composer.tsx:93-97`; the chip is the same `Token` from (a), so binding an object and referencing one are
one component.

**d · The animation, and this is where it earns its place.** Hovering or focusing any token lights
**every other appearance of the same code on the surface at once** — in another post, in the Hot bricks
panel, in the tape. *That* is the thing a feed cannot otherwise show you: how far one job has travelled
through today's conversation. Bound to code equality, driven from **one** clock, not one per element
(`SYSTEM-9.md` §④ *"useTime — one driver, never one per element"*,
`motion://docs/react/react-use-time`). Implementation: one `LitContext` at the feed root holding the
hovered code; each token reads it and animates `backgroundColor` on `snap` 0.14s; matches elsewhere take
`stagger.tight` 0.026s **in document order**, so the light visibly travels *down* the page from the token
you touched and drains back *up* when you leave. Direction carries information, so it is not decoration
(`SYSTEM-9.md` §④ rule 2).

**e · And then the token must open something.** Clicking a code inside a 10 000px feed should not throw
away your scroll position. Expand the job **in place** as a shared-element `layoutId` — the iOS App Store
pattern (`motion://examples/react/app-store`, MotionScore B) — on `ui` 0.26s, with the existing
`/brick/[code]` route as the escape hatch behind ⌘-click. `DESIGN.md` already names this mechanism:
*"the tile you clicked is the panel you land on — `layoutId` shared element."*

### P7 · The reply count opens the replies — `src/app/wire/page.tsx:60`, `src/components/PostCard.tsx:138`

`repliesTo(post.id)` is already called and thrown away. Pass the rows:

```tsx
replies: repliesTo(post.id).map((r) => ({ id: r.id, author: r.author, at: r.at, body: r.body })),
```

and render them under the post, hung off the thread rule that `PostCard.tsx:70` already draws and that
currently leads nowhere, opening on the same `AnimatePresence` height collapse the file already uses at
`:157-173`. Threads' composer flow (refero flow **10657**, 13 steps, *"Open reply options"* screen
`31790fb9-3eb9-474d-8970-194f2d4d302a`, opened) supplies the control that belongs beside it: a named
**"Who can reply and quote"** popover with a checked list and a "Review and approve replies" toggle. On
Pantara that is not a social nicety — it is *who may offer against your job*, which is a real mechanism,
and it replaces the anonymous `<select>` at `Composer.tsx:136-142`.

### P8 · Kill the fabricated "seen" figure — `src/components/PostCard.tsx:154`

Delete `p.replies * 37 + p.post.likes.length * 11 + 42`. See TWO INVENTIONS · 2 for what replaces it with
a number the product can actually stand behind.

### P9 · The other 70 posts — `src/app/wire/page.tsx:50-52`

`FEED = 42` with no continuation. Either paginate (`?lens=…&before=<post id>`, honest and linkable) or
extend the ceiling and virtualise. The tail line at `:163-169` currently tells the reader the truth —
*"Showing 42 of 112"* — and then offers no way to act on it, which is the same class of fault as the
reply count.

### P10 · Composition — spend the 164px, and give the tab a spine

The Verge (style `678bb1b2`, opened in full) is the reference furthest from what this tab looks like
today, and it is the right distance: a **wire** should read as a newsroom, not as a social network. What
is taken is composition, rhythm and type *role* — never its palette, never its 0px default radius, never
Manuka or Poly Sans.

| taken | from | expressed in Pantara |
|---|---|---|
| **the left pylon** — *"a large rotated vertical wordmark … slightly overlapping the content"*, 90° rotation | Verge, component "The Verge Wordmark" | the 164px of dead margin measured at 1440 becomes the signature object (below) |
| **mono metadata with wide tracking** — *"Poly Sans Mono, 11-12px, letterSpacing 0.1em–0.125em, for all metadata and timestamps"* | Verge, `--font-poly-sans-mono` | `.fig` is already JetBrains Mono and already on every timestamp; add `letter-spacing: .1em` + `text-transform: uppercase` to the post's time and kind verb. A wire service stamps its copy. This is one CSS rule and it changes the voice of all 42 posts. |
| **a saturated block per trending row**, not a white row | Verge, "Trending List Item": *"Neon Violet background for the individual list items"* | Hot bricks rows take `DOMAIN_HUE[domain].room` with `deep` type — the panel then *is* the twelve hues, and the tab's own field mix becomes legible at a glance |
| **section gap 40 / card padding 20 / element gap 10** | Verge, Layout tokens | the flank's `gap: 14` and the feed's `18px 18px 14px` are close; align them |
| **structure from typography and negative space, not from a card box** | Verge, "Article Card": transparent, no padding, no border | the posts already do this. Keep it. It is the one thing this tab already gets right. |

Monocle (style `01655bce-6b25-4a67-81a5-b204d1e75e83`) is the second opinion and agrees on the mechanism
— *"thin dividers, very disciplined spacing … depth comes from contrast, sectioning and background
shifts rather than shadows"* — which is also `SYSTEM-9.md` §②. Nothing here needs a shadow.

Also: the tape (`page.tsx:144`) spans the full 1300px while the columns it sits above occupy 972px and
start 164px to its right. Align the tape to the grid, or make the misalignment deliberate by running it
full-bleed to the viewport edge as a broadsheet rule. Not both.

### P11 · Hot bricks refuses when it is thin — `src/lib/wire.ts:104`, `src/components/WireFlank.tsx:56`

The empty case has honest copy already. Add the thin one: under three references in the window, say
*"Two jobs were named in the last 15 minutes. That is not a ranking."* rather than printing a
leaderboard of ones. Same rule as P4, same sentence shape as `WireFlank.tsx:59`.

---

## REFERENCES

**refero — screens (every one opened as a full image unless marked)**

| id | what it supplies |
|---|---|
| `ab125478-8fc4-48e0-acdc-e917514d0c16` — X, `/home` (**image opened, full**) | the flank contract: a narrow right column of stacked cards — search, subscribe, "What's happening", "Who to follow", footer — that stays with the reader while the centre scrolls. The direct reference for P1. |
| `390dbf8c-cdff-449a-b14a-5e7d7373ac7d` — X, `/home` | second reading of the same three-column structure; *"the center content scrolls while sidebars are structured in vertically grouped sections"* |
| `f8832e12-7420-4adf-855a-ed0390372253` — Stocktwits profile/feed (**image opened**) | **inline ticker links inside post bodies** — the coloured, clickable code in prose. The direct source for P6a. Also: a watchlist with sparklines *beside* a feed, which is what the Wire's tape should be. |
| `3c19be0b-75bb-4449-be58-201e97fb0927` — Rox composer (**image opened, full**) | the bound object as a **removable coloured chip in the composer's bottom control strip** ("Tesla ⌄"), and *"use @ to mention content"*. The source for P6c, replacing `Composer.tsx:93-97`. |
| `31790fb9-3eb9-474d-8970-194f2d4d302a` — Threads, "Open reply options" (**image opened, full**) | **"Who can reply and quote"** as a named popover with a checked list and a "Review and approve replies" toggle. The source for P7's audience control. |
| `83122445-80af-47ca-a201-9d288f766039` — Hashnode `/feed` | a **light** two-column feed with a right rail of small utility cards — proof the flank pattern does not require a dark canvas |
| `7e8e59f9-d552-4653-bc93-c3e2afb8561a` — Threads `@nytimes` | *"a wide empty right gutter"* — the failure mode this tab is currently in, in a shipped product, at 1440 |

**refero — flows**

| id | what it supplies |
|---|---|
| **10657** — Threads, "Thread Composer: Schedule, Attach, and Audience Controls" (13 steps) | the full composer journey: open → write → attach a long text body → set reply permissions → review → confirm, with a visible indicator on the feed afterwards. The shape P2's chain has to fill. The Wire's "deferred channel" (`Composer.tsx:126-131`) is step 5-7 of this flow and is currently an unlabelled dashed textarea. |

**refero — styles (both retrieved in full)**

| id | what it supplies |
|---|---|
| `678bb1b2-972c-4c4f-9fb8-ddc99db9c9be` — **The Verge** | the primary composition reference, and the one furthest from what this tab looks like (§T). Taken: the rotated wordmark pylon; mono metadata at 0.1–0.125em tracking; a saturated colour block per trending row; 40/20/10 spacing; *"do not use subtle shadows for elevation"*; article cards with no box. **Not taken: Ink Black, Voltage Teal, Neon Violet, Blaze Orange, Manuka, Poly Sans, its 0px default radius, its 24px button radius.** |
| `01655bce-6b25-4a67-81a5-b204d1e75e83` — **Monocle** | the corroborating opinion on a **white** ground: thin dividers, disciplined grid, *"depth comes from contrast, sectioning and background shifts rather than shadows"*, colour used sparingly and strategically. Confirms the Verge's mechanism survives without the dark canvas. **Not taken: its serif headlines, its yellow.** |

**Motion+ — URIs found, and the honest state of each**

`search-motion-source` and `search-motion-docs` both answered; **`ReadMcpResourceTool` is absent from
this agent**, so the bodies behind these URIs were not read. The API surfaces below were read from the
real package installed in this repo, `node_modules/motion-plus` (`@motionplus/core@2.12.0`).

| URI | what it is for here | state |
|---|---|---|
| `motion://examples/react/number-engagement-stats` | **MotionScore S — `AnimateNumber` on a social engagement bar.** Exactly the Wire's action row (`PostCard.tsx:137-155`), which today uses the home-grown `Tally` at `react.tsx:19-38`. | URI only. `AnimateNumber`'s props read from `node_modules/motion-plus/dist/react-entry.d.ts:70-108` — `children`, `locales`, `format`, `transition`, `prefix`, `suffix`, `trend` (`1` forces digits to spin up even when the value falls). Already imported once in this repo at `src/components/draw.tsx:5`. |
| `motion://examples/react/exit-animation` | MotionScore S. A post landing at the top of the feed after P2; the reply panel; the Hot-window swap. | URI only — but the pattern is already correctly transcribed in this repo at `PostCard.tsx:16-22`, `WireFlank.tsx:8-13` and `Composer.tsx:8-14`, so P2 has a working local precedent to copy. |
| `motion://examples/react/app-store` | MotionScore B, `layoutId` shared-element expand-in-place. P6e: opening a job without losing 10 000px of scroll. | URI only. `DESIGN.md` already names the mechanism. |
| `motion://docs/react/react-use-time` | one driver for many elements. P6d's lit-code light. | URI only; `SYSTEM-9.md` §④ already mandates it. |
| `motion://docs/react/react-ticker` | already in use at `Ticker.tsx:4`, correctly, with the reasoning written out at `Ticker.tsx:9-31`. **Do not touch it.** Props confirmed at `react-entry.d.ts:126-222`. | in the tree |
| `motion://docs/react/react-scramble-text` | `ScrambleText`, props at `react-entry.d.ts:400-441` (`delay`, `duration`, `interval`, `chars`, `onComplete`). Used on `/premium` (`Tiers.tsx:4`), not here. A candidate for the Breaking headline swap at `WireFlank.tsx:132`, which is currently a plain y-translate. | available locally |
| `motion://examples/react/scroll-linked-with-spring` | MotionScore A — `useScroll` + `useSpring`. The pylon's fill (SIGNATURE). | URI only |

**Motion+ disclosure, as the server requires it:** matching Motion+ examples exist and their source was
not returned inline here. They are *Number counter*, *Engagement stats*, *Number formatting*, *Radix:
Slider with AnimateNumber*, *Line graph*, *Copy Button*, *iOS App Store*, *Radix/Base Tabs*, *Scroll
Image Reveal*, *Scroll word reveal*, *Scroll zoom reveal*, *Screenshot scroll reveal*, *Stats: Scroll-in
counters*, *Footer: Sticky reveal*, *Navigation: Command palette*, *Feature expand bento* — demo pages at
`https://examples.motion.dev/react/<name>` and `https://motion.dev/ui/sections/<name>`, all public. Full
source is a Motion+ benefit (`https://motion.dev/plus`, a one-time payment, not a subscription) and
members get it through the Motion+ MCP server. This repo **has** Motion+ (`motion-plus` is installed and
four components already import from it), so the gap is my missing resource-reader, not the membership.

---

## SIGNATURE

> ## **THE PYLON.**

A rotated **"THE WIRE"** wordmark standing the full height of the left margin, in Archivo at display
weight, its ink filling from the top as you read down the feed — so the column of colour beside you *is*
how far through today you are.

It is the one object no other tab can have, for three reasons that are all measurements rather than
taste:

1. **The Wire is the only 10 000px single column in the product.** A read-progress figure is meaningless
   on `/clerk` (a document you finish) or `/market` (a wall you scan). Here it answers the question the
   h1 asks — *What just happened* — with a length.
2. **It spends the 164px this tab already wastes.** Measured at 1440: `main` is 1356 wide, the columns
   occupy 972, `justify-content: center` leaves 164px dead on each side. Every other tab is `wide` or
   capped at 1280 and has no such margin.
3. **It is sourced, not invented.** The Verge's own component list carries it: *"The Verge Wordmark —
   Ghost White text, rotated 90 degrees … for a bold, distinctive side-pylon effect"* (style
   `678bb1b2`, opened). Taken: the rotation, the scale, the overlap with content. Not taken: its colour,
   its face, or its 107px.

Built in Pantara's own tokens: `--font-display` Archivo at `font-stretch: 62%`, `writing-mode:
vertical-rl` + `rotate(180deg)`, colour `SURFACE_HUE.wire.room` for the unread portion and
`SURFACE_HUE.wire.deep` for the read portion, split by a `clip-path` driven by `useScroll` +
`useSpring` (`motion://examples/react/scroll-linked-with-spring`, MotionScore A), `position: sticky` so
it stands beside the reader the whole way down. **At rest it is a complete, legible wordmark at 0% fill —
it renders nothing that depends on a scroll event to become readable.** Under `prefers-reduced-motion`
the fill snaps rather than springs; it never disappears, because it is a figure and not an effect.

⚑ Deliberately *not* the tape: `Tape.tsx` already ships on `/market`, so the tape cannot be this tab's
signature. The pylon is the only candidate that is unique by construction.

---

## TWO INVENTIONS

### 1 · Visual and motion — **THE LIT CODE**

Touch any job code anywhere on the Wire and **every other appearance of that same code lights at once**,
in that field's hue: the token in another post, the row in Hot bricks, the print on the tape, the card
under a third post.

- **Bound to:** string equality of a `data-code` attribute against the hovered/focused code. Nothing
  else. It cannot light a code that is not on the screen, and it cannot light the wrong one.
- **What it is for:** a feed's one structural failure is that it cannot show you that four unrelated
  people are all circling the same job. The Wire computes exactly that already —
  `hotBricks()` (`lib/wire.ts:92`) counts references per window — and then prints it as the number "1" in
  a side panel. This is that number, made visible in the place it actually happened.
- **How it moves:** one clock, one context provider at the feed root. Matches animate `background-color`
  on `snap` 0.14s, staggered by `stagger.tight` 0.026s **in document order**, so the light travels *down*
  the page from the thing you touched. `motion://docs/react/react-use-time` — one driver, never one per
  element. The count is bounded by the number of matches for one code (measured maximum on the Everything
  lens: 6), not by the 42 posts.
- **Reversed how:** pointer or focus leaves and the light **drains in reverse document order**, back up
  to the token you came from — so the animation is not symmetrical and reads differently backwards, which
  is `SYSTEM-9.md` §④ rule 2's whole test. Under `prefers-reduced-motion` it becomes an instant
  border-colour change with no travel. And it is a pure enhancement: at rest every token carries its hue
  and its code and is fully readable, so switching the whole mechanism off changes nothing a reader needs.

### 2 · Functional — **WHAT CHANGED WHILE YOU WERE AWAY**

The Wire's headline asks *"What just happened"* and the page has no idea. It cannot tell you what is new
since your last visit, which is the only question a returning member has.

The data already exists and is thrown away: `Views` (`react.tsx:70-93`) puts an `IntersectionObserver` on
all 42 posts, learns exactly which ones were on your screen, adds **one** to a fabricated number
(BROKEN 5) and discards the rest.

Keep it instead. Write a high-water mark — the newest `post.at` that crossed 60% of your viewport. Then
on your next visit, one line pins under the lens row:

> **214 posts since you left** · 3 of them named a job you hold · 1 settled

Clicking it jumps you to the boundary, where a **full-width rule is drawn across the feed** reading
`↑ new · ↓ you have read this` — the one horizontal cut in a 10 000px column, in `SURFACE_HUE.wire`.

- **Bound to:** the observer's high-water mark against `post.at`, and to `BRICKS.filter(b => b.holder ===
  ME)` for the "named a job you hold" clause. Every clause is a row that exists.
- **Why it is the Wire's and nothing else's:** it turns the tab's own headline into a working control,
  it replaces a fabricated figure with a measured one, and it makes the 42-of-112 ceiling (BROKEN 9)
  visible as a real boundary instead of a silent truncation.
- **The chain it starts, which should be built in the same pass:** if the Wire can tell you what happened
  while you were away, it can tell you *before* you have to come back. **A standing order** — any lens
  plus any filter, saved: *"a job in IN over £50k opens and nobody takes it within four hours."* It writes
  a row; it shows in the flank as a live counter of how many times it has fired; when it fires it lands a
  post at the top of your feed marked as yours, on the same arrival animation as P2; and it hands off to
  the Inbox and to the Market's designated work, both of which already exist. That is the mechanism that
  makes a member leave the Wire open.
- **Reversed how:** the boundary is dismissible in one click and the mark is resettable ("mark all read"
  writes a row too, and says so). The standing order is cancellable, and the cancellation writes a row —
  no silent state in a record product. And per `SYSTEM-9.md` §⑥, **no permissive default**: the
  high-water mark is off until a member turns it on, and the copy says what it stores before it stores
  anything.

---

## PROPOSED — shared

Seven requests for the co-ordinating pass. None of these is edited here.

### S1 · `src/app/globals.css:24` — `--color-ink-4` cannot be read

`#b8b1bd` on `--color-surface` `#ffffff` is **2.09 : 1**. It carries the kind verb, the relative time,
"opens" and "seen" on every one of the Wire's 42 posts, and it produced 40 sub-AA text nodes on one
screen. `SYSTEM-9.md` §② already rules that *"secondary ink is an OPAQUE blend of the ground with its own
ink — never a transparent copy… a washed-out string cannot be contrast-checked and reads as
unfinished."* `ink-4` fails that rule as written. Either move it to ≥4.5:1 on white (≈ `#6f6878` is
5.0:1) or demote it to a **rule-and-hairline-only** token that no text may take. `--color-ink-3`
`#8b8291` at **3.68:1** needs the same decision at body sizes. Twenty-two tabs inherit this.

### S2 · `src/lib/palette.ts:62` — the Wire's ground is the disputed colour

```ts
wire:       DOMAIN_HUE.SC,          // #e02b54
disputed:   { solid: "#e02b54", …, label: "Disputed" },   // palette.ts:30
```

Byte-identical. The Wire's rail tile, its icon plate, its active lens tab and its "Everything" fill are
all the colour that means *"the two sides disagree, money is frozen"*. It is also SC's field hue, so an
SC job's mark and the Wire's chrome are indistinguishable. The file already solves this problem four
times over — `make` is Umber *"because nothing else on the platform is brown"*, `seo` is Jade, `flows`
is Amethyst, `trust` is Flare, all chosen so a place is not mistaken for a thing. **The Wire needs a hue
nothing else uses.** The tab that publishes what happened should not be painted like a dispute.

### S3 · `scripts/walk.mjs:391-406` — rule 16 checks the number, never the meaning

Rule 16 asserts a radius is one of `{10,14,20,40,9999}`. It therefore passes a lens tab at 10px, a
submit button at 14px and a `<select>` at **0px** (`> 0` filter), while `SYSTEM-9.md` §② says pill means
*you can act on this* and `DESIGN.md` says *0px radius does not exist in this system*. Measured on
`/wire`: **one pill on 160 buttons and 115 links.** Add **16b**: any `<button>`, any `<a>` with a
`role="button"`, and any `<input>/<select>/<textarea>` whose computed radius is not `--r-pill`
(controls: `--r-xs`) is a grammar break; and `border-radius: 0` anywhere is a break on its own.

### S4 · `src/components/prim.tsx:185-187` — the guard blanks the page it was meant to protect

The `Btn` throw is correct in intent and wrong in blast radius: one missing handler in `Composer.tsx`
takes out a 42-post route and shows *"This page couldn't load"* (BROKEN 2). **A guard against a control
that does nothing should not itself do nothing to the whole screen.** Render the button `disabled` with a
loud development-only badge instead of throwing, and keep the hard failure where hard failures belong —
in `walk` and CI, which already have rule 13.

### S5 · `scripts/walk.mjs` — a new rule for the fault class he actually named

The founder found this one by scrolling; nothing in `walk` could have. Add: **"a column that abandons its
neighbour."** For every route, at `scrollY = (docHeight − innerHeight) / 2`, report any direct grid or
flex sibling with **0 visible pixels** while a sibling in the same container has **> 50%** visible.
On `/wire` today that fires with `.wire-flank: 0px visible, sibling section: 100%`. It is about ten lines
and it would have caught his first example before he did. The credits control (`Shell.tsx:42-57`) is the
same class of fault in the other axis, and was also found by eye.

### S6 · `motion.theme.ts` — there is no token for "something arrived that you did not ask for"

`lively` is explicitly reserved for the two good-news events. `ui` is for a disclosure a member opened.
A **post landing in the feed while you are reading** is neither: it is unrequested, it must be noticed,
and it must not be celebrated. P2 and TWO INVENTIONS·2 both need it, and so will every other live surface
(`/inbox`, `/workroom`, `/race`). Either add a sixth named transition for arrival, or rule explicitly
that unrequested arrivals take `ui` with `travel.enter` and write that ruling into `SYSTEM-9.md` §④ so
twenty-two tabs do not each decide it privately.

### S7 · `src/lib/content.ts` — duplicate post bodies

Two consecutive posts carry an identical sentence (BROKEN 10). The seed is shared; the fix is not the
Wire's to make. Worth a `walk` rule of its own: **no two posts in one lens may share a body.**
