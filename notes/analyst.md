# analyst — round 2

Read first: `ROUTES.md`, `SYSTEM-9.md`, `BRIEF-9.md`, `CLAUDE.md`, `DESIGN.md`, `src/lib/working.ts`.
Rendered and driven at 1440×900 and 390×844 against the live dev server on :3300 — page loaded,
ask box typed into and submitted, draft rows ticked, post pressed, chat composer submitted, every
anchor and button enumerated, contrast and radii measured in the browser.

⛔ **ONE SOURCE WAS UNREACHABLE AND I AM SAYING SO RATHER THAN FILLING THE GAP.**
`ReadMcpResourceTool` is **not exposed in this agent's toolset**, so `motion://…` URIs returned by
`mcp__motion-plus__search-motion-source` could not be resolved. I tried `ToolSearch` with
`select:ReadMcpResourceTool`, then `"read MCP resource uri"`, then `"+resource read mcp
resource_link uri fetch"` — no resource reader exists here. **What I did instead, and it is real
source rather than taste:** `motion-plus` (`npm:@motionplus/core@2.12.0`) is installed in this repo,
so I read the shipped type contracts directly out of
`node_modules/motion-plus/dist/react-entry.d.ts`. Every Motion+ prop quoted below is copied from
that file with its line number. The `motion://` URIs are still cited as the provenance `walk` rule
14 requires; the **implementer must resolve them before writing the animation**, because I have the
API but not the example bodies.

---

## MEASURED

**Layout, at 1440×900**

| what | measured |
|---|---|
| page height | **3819px** |
| the ask room (`.ask-room`) | 1300×**829px**, `grid-template-columns: 653.188px 482.812px` |
| content inside the ask room's left column | eyebrow y=277 → credit bar y=692 = **415px of content in an 829px room** — **50% of the hero is empty dark** |
| `h1` | 653×121, **58px** Archivo, "Say what you want / in a sentence." |
| the working trail | 483×721, starts y=126 |
| the chat column | top 1145, height **2594px** (ends 3739) |
| the right `aside` | top 1145, height **1565px** (ends 2710) |
| ⛔ **dead right column** | **1029px of page height — 27% of the page — runs with a 492px-wide empty right half** |
| the sticky composer | 786×**180px**, `bottom: 0`, permanently occluding the bottom 180px of the chat column |
| horizontal overflow | none at either width (good) |
| radii ≥24px | `10, 14, 20, 40, 9999` — **all five are platform tokens; `walk` rule 16 passes on this route** |

**Layout, at 390×844**

| what | measured |
|---|---|
| page height | **7583px** (9.0 viewport heights) |
| the ask room | 362×**1500px** — 1.8 viewports before anything else exists |
| the right `aside` | top **y=5797** of 7583 — the credit meter, "What it can do", "What it will not do" and "Gaps it has flagged" all begin **76% down the page**, ~6.9 screens of scrolling |
| the chat column | top 1915, height 3861 |
| the hero input placeholder | renders truncated as **"Say what you want, or as…"** in a 211px box |
| `.ask-trail` | border-left correctly swapped for border-top by `globals.css:512` — **not** a fault |
| the topbar Analyst pill | `hide-sm` at ≤700px → **there is no persistent way to reach the Analyst on a phone at all** except the hamburger |

**Contrast, measured in-browser against the resolved opaque background**

| text | ratio | size | colour | where |
|---|---|---|---|---|
| every type code — `PROTO.SOL.CORE`, `TOKEN.MECH`, `SEC.FUZZ`, `SEC.AUDIT.FULL`, `LEG.EW.TOKEN`, `PROTO.INDEX`, `FE.APP.SURFACE`, `INFRA.RELEASE`, `GAP.MEV.POLICY` | ⛔ **1.81:1** | 10.5px | `rgb(184,177,189)` = `--color-ink-4` | `AnalystChat.tsx:186` |
| every dependency label — `after 1`, `after 1, 3`, `after 2`, `after 1, 6`, `after 4` | ⛔ **1.81:1** | 10.5px | `--color-ink-4` | `AnalystChat.tsx:187` |
| every sequence number `1`–`9` | **3.19:1** | 12px | `--color-ink-3` | `AnalystChat.tsx:181` |

`walk` rule 17's bar is 3.0. **1.81:1 is below it, eighteen times, at both widths.** And it is the
worst possible text to lose: the *type code* is the product's entire claim that a job is "an
existing type rather than a description", and the *dependency* is what the trail calls "the
constraint, not a preference". The two figures the tab exists to assert are the two least legible
strings on it.

**The working trail, read at rest (after the 2.04s replay completes)**

```
THE WORKING                                        55 rows
Read the objective          · "resolved to 6 fields"  → 4 chips shown
Matched the type registry   · "9 jobs"                → 4 chips shown
Priced each from what settled · 5 priced              → 4 chips shown
Ordered by dependency       · "7 of 9"                → 4 chips shown
Named who could take the first one · 4 takers         → 4 chips shown
…
Every chip is a row. Open one and you land on the thing itself.
```

Four of the five steps display fewer chips than the count in their own sentence, and there is **no
`+N` and no control** — `Working.tsx:109` is `s.chips.slice(0, 4)` with nothing after it. The
provenance rows lower down *do* render `+3 / +6 / +1` (`AnalystChat.tsx:87`), so the page is
inconsistent with itself about whether hidden evidence is admitted.

**Interactions driven**

- Ticked rows 1, 3 and 9 → the button correctly relabels to **"Post 3 as solo bricks"**.
- Pressed it → **URL unchanged, aria-pressed unchanged, nothing in the DOM changed, no navigation.**
- The block total stayed **£343k** while 3 of 9 were ticked. There is no figure for what you selected.
- Typed into the chat composer and submitted → **"Reading the record…" is still spinning after 4s,
  8s, and forever.** No answer ever arrives. No metering row. The credit figure does not move.
- Typed into the hero box and pressed Ask → **1466ms to land** (640ms artificial `setTimeout` plus a
  full document navigation via `window.location.href`), arriving at `?q=…#ask`, scrollY 1045, with
  **one permanent "Reading the record…"** and no answer.
- Clicked a provenance chip → nothing. 7 anchors on the page are `href="#"`.
- `⌘K` pressed **while standing on /analyst** → opens `role="dialog"` `aria-label="All places"`,
  `<h2>Everywhere you can get to</h2>`, focus in a field placeheld "A place, a person, a room, a code".

**Where the Analyst actually sits**

- `DEFAULT_RAIL` (`src/lib/rail.ts:13`) = `["", "market", "work", "inbox", "wire"]`.
  **The Inbox is rail position 04. The Analyst is not in the rail at all.**
- In the ⌘K switcher the Analyst is the **13th tile of 21**, inside stage `03 · HOLDING`, listed
  *after* the Inbox and the Workroom (`progression.ts:62–66`).
- On Home the only Analyst entries are the shared topbar pill (y=11), one "Describe what you need"
  link (y=446) and a manifest row at **y=2486 of a 4564px page**.

---

## BROKEN

### B1 ⛔ THE ONE CONSTRAINT THAT DOES NOT BEND IS BROKEN IN THREE PLACES AT ONCE

The trail states the rule and the list beside it breaks the rule, in the same 800px of screen.

`src/lib/working.ts:91` prints the rule:

> *"Opening prices are the median of the same type's settlements."*

`src/lib/content.ts:786–794` computes the prices from `priceReference()`, which is a median **over
the whole domain, ignoring `typeCode` entirely** (`src/lib/consensus.ts:73–77`):

```ts
{ seq: 1, typeCode: "PROTO.SOL.CORE", domain: "PR", openingPrice: p("PR").median || 24_000, … }
{ seq: 4, typeCode: "SEC.AUDIT.FULL", domain: "SC", openingPrice: Math.round((p("SC").median || 38_000) * 1.6), … }
{ seq: 6, typeCode: "PROTO.INDEX",    domain: "PR", openingPrice: Math.round((p("PR").median || 24_000) * 0.7), … }
```

Three consequences, all visible on screen at once:

1. **A figure is printed where the product's own working says there is none.** The trail's first
   chip renders `PROTO · no price, 2 settled`, and the draft row 12px below it renders **£34.9k**,
   and the headline total **£343k** includes it. `working.ts:53` computes the refusal from
   `comparables(d.domain, d.typeCode)` (type-filtered, n=2); `content.ts:786` computes the price
   from the domain median. Two functions, two answers, one screen. This is precisely the §AA4 fault
   the comment at `working.ts:81–86` claims to have already fixed — it fixed the *chip* and left the
   *list* and the *total*.
2. **`1.6` and `0.7` are constants with no provenance at all.** Drafts 4 and 6 carry a price that is
   the domain median multiplied by a number nobody sourced, under a sentence asserting every price
   is a same-type median.
3. **"8 settled" is a display cap reported as a population count.** `consensus.ts:96` does
   `.slice(0, 8)` and `working.ts:51` then reads `n: c.length`. Three of the four visible chips read
   *exactly* `8 settled`. SYSTEM-9 §⑤.3 says a figure carries its denominator; this denominator is
   the slice length.

**Nothing else on this tab matters more than this.** It is the reason the product is not a chatbot,
and on the flagship surface it is stated and violated in adjacent elements.

### B2 ⛔ "Post the block" is a no-op — a control that does nothing, still shipped

`src/components/AnalystChat.tsx:214`

```tsx
<Btn tone="brand" disabled={!authorised.length} onClick={() => setAuthorised(authorised)}>
```

`setAuthorised(authorised)` sets the state to itself. Reproduce: tick any row, press the button —
URL, DOM and aria state are all unchanged. Commit `c3442fb` is literally titled *"Rule 13 · a
control that does nothing cannot be shipped"*, and this one survived because **`walk` rule 13 only
checks that an `onClick` prop EXISTS** (`scripts/walk.mjs:263`: `if (props && (props.onClick || …))
continue;`). The identity handler satisfies the checker.

This is also the end of the tab's main chain: the page's whole purpose is to produce a block you can
post, and the post button is the dead end.

### B3 ⛔ Asking a question hangs forever — the primary action of the primary tab

`src/components/AnalystChat.tsx:105–115`

```tsx
<AnimatePresence>
  {sent.length > 0 && ( … <span className="thinking">Reading the record</span> … )}
</AnimatePresence>
```

The condition is `sent.length > 0`, which becomes true on the first send and is **never false
again**. There is no answer path, no timeout, no refusal, no failure state. Driven live: still
spinning at 4s. Worse, arriving from the hero box seeds `sent` from `asked`
(`AnalystChat.tsx:35`), so **a page loaded at `/analyst?q=…` renders a permanent loading state as
its resting state** — a direct violation of standing rule 2 and BRIEF-9 §④.4.

Two further faults ride on it: the question writes no metering row (the credit figure does not move,
while `credits.ts:20` prices `analystQuestion: 1`), and the hero submit costs an artificial
`setTimeout(…, 640)` plus a full-document `window.location.href` navigation
(`AskBox.tsx:46`) — **1466ms measured** — where a `router.push` would be instant.

### B4 ⛔ "Every chip is a row. Open one and you land on the thing itself." — false for 16 of 20

`src/components/Working.tsx:138` prints that promise. `src/lib/working.ts` gives `href` to **one**
step's chips — `who`, line 109 — and to no other. The domain chips, the type chips, the price chips
and the dependency chips all render `href: undefined`. Measured: **4 openable chips of 20 shown.**
And every chip is drawn at the same `var(--r-xs)` (10px), so a reader cannot tell the four apart.

### B5 ⛔ Seven dead `href="#"` anchors

`src/components/AnalystChat.tsx:83`

```tsx
<Link key={id} href={id.match(/^[A-Z]{2}-/) ? `/brick/${id}` : "#"}>
```

Enumerated live: `PROTO.SOL.CORE`, `TOKEN.MECH`, `SEC.FUZZ`, `1→3→4`, `1→6→7`, `4→8`, `enforced at
write` — all styled exactly like the working `/brick/PR-0136` chips beside them, all inert. Clicked
one: no navigation, no scroll change, nothing. A type code has an obvious destination (the registry
entry / the Consensus row for that type); a dependency has one (the draft it points at).

### B6 ⛔ The sticky composer permanently occludes the content it sits over

`src/components/AnalystChat.tsx:117–121`

```tsx
background: "linear-gradient(to bottom, transparent, var(--color-paper) 22%)",
paddingTop: 26, paddingBottom: 16,
```

The gradient is opaque only from 22% down, so the suggestion chips in the top 26px sit on
*transparent* and land directly on top of the draft rows. Screenshotted at scrollY 900: the chip
"Break this objective into priced jobs" is painted across draft row 3, "Stateful invariant suite
against the core". The block occupies **786×180px pinned to the bottom of the chat column at every
scroll position**. This is his "credits control that hides between items" reproduced inside a tab.

### B7 The "Written by the Analyst" badge breaks its own paragraph, and says the same thing twice

`src/components/AnalystChat.tsx:56–62`. The badge is `display: inline-flex` with
`marginBottom: 10` inside a `whiteSpace: "pre-wrap"` container, so it does **not** get its own line —
the body's first line starts after it and line two returns to the left margin. Rendered:

> `[Written by the Analyst — not a claim from the record]  Below is writing, not a claim from the`
> `record. It was drafted against…`

The badge and the sentence are the same sentence, adjacent.

### B8 Pluralisation and agreement bugs in figures

- `AnalystChat.tsx:96` — `{t.metering} credits` renders **"1 credits"** on turn `a5`.
- `working.ts:91` — `"1 of these have under three"` (should be *has*).
- `AnalystChat.tsx:209` — `"{authorised.length} of {drafts.length} ticked"` renders **"0 of 9 ticked"**
  at rest; fine, but it is 40px away from the `£343k` total that never reflects the ticks.

### B9 Two ask boxes, five suggestions, four suggestions, two behaviours

The page renders **two** "Ask" inputs and **nine** suggestion buttons, of which three are duplicated
word-for-word between the two sets (`page.tsx:68–74` vs `AnalystChat.tsx:24–29`), with different
punctuation on one. The two inputs behave differently: the hero navigates the document, the chat one
appends locally and hangs. `MakeDesk.tsx:103–125` is a **third** ask box for the same decomposition
job on `/make`.

### B10 The radius grammar is inconsistent within this one page

Measured at ≥24px, the route uses only platform tokens, so `walk` rule 16 passes. But SYSTEM-9's
grammar says *"9999px — you can act on this. Every button, every chip, every pill."* On this page:

- `Tick what to post` — `BUTTON`, **9999px** ✓
- `Ask` (hero) — `BUTTON 71×46`, **10px** ✗ (`AskBox.tsx:87` `var(--r-xs)`)
- the five example prompts — `BUTTON 235×34` etc., **10px** ✗ (`AskBox.tsx:99`)
- the trail chips — **10px**, of which 4 are links ✗ (`Working.tsx:118`)

Three kinds of button, two radii, on one surface. Report as drift, not as a rule-16 failure.

### B11 Dead code

- `src/app/analyst/page.tsx` — **11 unused imports**: `Link` (1), `Room` (4), `H`, `Chip`,
  `Refusal`, `MemberName`, `Seal`, `Money` (5), `MEMBER_BY_HANDLE`, `BRICKS` (12), `DOMAIN_HUE` (14).
- `src/components/AnalystChat.tsx` — unused: `Panel`, `Fig`, `Seal`, `MemberName`, `Columns`,
  `StackBar`, `gbp`, and **`reduced` is computed at line 37 and never read**, so the `AnimatePresence`
  fade at 105–115 ignores reduced-motion entirely.
- `src/components/Working.tsx` is **absent from `ROUTES.md`** — neither owned nor read by any tab.
  Only `AskBox.tsx:4` imports it. It belongs to this tab; the map has a hole.

### B12 Panels that are dead space or dead ends

- The credits panel's second column reads **"the Clerk / 0 / 0 calls, 8 to open and 1 a minute"** —
  half a panel spent on a zero.
- The `Columns` labels are string fragments: `k.split("-")[0]` (`page.tsx:60`) yields
  **"delegated"** and **"route"**, which are not words a member has been taught.
- "Gaps it has flagged" lists `GAP.MEV.POLICY` (already draft row 9, so it is shown twice) and
  `GAP.DAO.PAYROLL` (shown nowhere else, with no count, no consequence and nothing to press). A gap
  row is the most interesting object on the tab and it is a dead end.

---

## PROPOSED

### ⛔ P0 · CENTRALITY — the founder's named verdict, answered

> *"the Pantara Analyst should be as clear and as central as the Inbox, not tucked at the bottom."*

**It is worse than "tucked at the bottom", and the evidence is mechanical.** The Inbox is rail slot
04. The Analyst is not in the rail. It is the 13th tile of 21 in ⌘K. And it is **locked** until
stage `03 · HOLDING` — *after* you have taken a job — while `src/lib/surfaces.ts:21` describes it as

> *"The conversation through which most of Pantara is used."*

**A place you cannot open until you have already found and taken a job cannot be the place through
which most of the product is used.** `progression.ts:65` and `surfaces.ts:21` contradict each other,
and that contradiction is the root of his complaint. This is a Lens-6 re-opening, and it is exactly
the kind BRIEF-9 §Lens 6 reserves for the co-ordinating pass — so it is filed under
`PROPOSED — shared` below, stated here because it is the answer to the question I was asked.

**My answer, in one line: the Analyst should stop being a destination and become the product's
default gesture.** Three moves, in priority order. Decisions taken, not asked — marked `raised`.

**① `raised` · ⌘K MUST REACH THE ANALYST, BECAUSE IT ALREADY CLAIMS TO.**
`Shell.tsx:113–121` renders, on every screen in the product:

```tsx
<Link href="/analyst" …>
  <Icon name="analyst" size={16} /> Ask Pantara anything
  <kbd className="fig" …>⌘K</kbd>
</Link>
```

⌘K opens the place switcher (`Nav.tsx:61`). **The keyboard shortcut printed on the Analyst's own
global entry point belongs to a different control.** Driven live from `/analyst`: ⌘K →
`aria-label="All places"`. That single broken promise is why the Analyst reads as peripheral — the
one global gesture that should reach it reaches the navigation instead.

**The fix is one overlay, not two.** The Switcher already owns a text field, and `find.ts` already
resolves places, people, rooms, ventures and brick codes from it. Today, typing a *question* into it
matches nothing and returns nothing. Add one row above everything else — the first, primary,
returnable row — that sends whatever you typed to the Analyst, with its price on it. Type
`who has settled in three jurisdictions` and the first thing you see is the Analyst offering to
answer it for 1 credit. Press return and you are in it.

This is the smallest change that makes the Analyst **more** reachable than the Inbox rather than
equal to it — the Inbox needs a click, the Analyst answers a keystroke — and it makes the pill's
`⌘K` label true instead of deleting it. Proposed code, to live beside the existing `isCode` block at
`Switcher.tsx:116`:

```tsx
/* §INVENTED · ⌘K's first answer is the Analyst.
   The pill in the topbar has printed "Ask Pantara anything ⌘K" on every screen
   in the product while ⌘K opened the place list. A question typed here matched
   no place, no person and no code, and returned nothing. It is a question, so
   it goes to the thing that answers questions — priced before you commit,
   because §X2 says every surface that spends the pool says what it costs. */
const looksLikeAsk = term.length > 12 && !isCode && hits.length === 0 && found.length === 0;
{looksLikeAsk && (
  <Link href={`/analyst?q=${encodeURIComponent(q.trim())}`} onClick={onClose}
        style={{ display: "block", marginBottom: 18 }}>
    <div className="hoverable" style={{
      padding: 18, borderRadius: "var(--r-card)",
      background: SURFACE_HUE.analyst.solid, color: "#fff",
      display: "flex", justifyContent: "space-between", alignItems: "center", gap: 14, flexWrap: "wrap",
    }}>
      <span style={{ display: "grid", gap: 3, minWidth: 0 }}>
        <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase", opacity: .82 }}>
          Ask the Analyst
        </span>
        <span style={{ fontSize: 18, fontWeight: 650, letterSpacing: "-0.02em", overflow: "hidden", textOverflow: "ellipsis" }}>
          {q.trim()}
        </span>
      </span>
      <span className="fig" style={{ fontSize: 13 }}>{PRICE.analystQuestion} credit · press return</span>
    </div>
  </Link>
)}
```

and the `Enter` handler at `Switcher.tsx:106` extended so return sends the ask when no code matches.

**② `raised` · THE ANALYST GOES IN `DEFAULT_RAIL`, IN THE INBOX'S OWN NEIGHBOURHOOD.**
`src/lib/rail.ts:13` becomes `["", "market", "analyst", "work", "inbox", "wire"]` — slot **03**,
ahead of the Inbox, because you ask before you correspond. Six tiles is still well inside the
rail's measured 750px content height. It is a one-line change and it is the literal reading of his
sentence.

**③ `raised` · THE ANALYST IS A PRESENCE, NOT A PAGE — AND IT ALREADY IS, EVERYWHERE BUT HERE.**
Its iris already paints Analyst messages inside the Inbox (`InboxView.tsx:178`), the outside-briefs
(`Outside.tsx:64, 226–247`) and the Workshop's cut (`MakeDesk.tsx:103–125`). **The product already
consumes the Analyst as a service in three other tabs and offers no way to invoke it from any of
them, and no way back.** So: the topbar pill stops being a link to a page and becomes an **inline
ask scoped to where you are standing** — on `/brick/PR-0136` it opens pre-scoped to that job, on
`/venture/x` to that venture, on `/market?d=SC` to that field — carrying a scope pill exactly as Rox
does (screen `1a9e4b6e`, opened: the composer carries an `[Apple ⌄]` context chip under the field).
That is his own Lens-4 example — *"when you reference a brick or tag Pantara Analyst, it could come
with the colour it has in the tag"* — read as a navigation instruction rather than a decoration one.
The `/analyst` page then stops being where you go to ask and becomes **where the asking is kept**:
the transcript, the block, the working and the meter.

### P1 · FIX THE CONSTRAINT FIRST (B1)

Three edits, and the third is the one that matters.

**(a)** `src/lib/consensus.ts:96` — count before you cap. Proposed:

```ts
export function comparables(domain: DomainId, typeCode?: string) {
  const all = BRICKS
    .filter((b) => b.state === "settled" && b.domain === domain && (!typeCode || b.typeCode === typeCode))
    .sort((a, z) => (z.settledAt ?? 0) - (a.settledAt ?? 0));
  const rows = all.slice(0, 8).map((b) => ({ brick: b.code, gbp: gbpOf(b), at: b.settledAt!, title: b.title, holder: b.holder! }));
  /* ⛔ THE COUNT IS THE POPULATION, THE ROWS ARE THE DISPLAY CAP.
     `n: c.length` read the slice, so three unrelated types all reported
     "8 settled" — a denominator invented by a `.slice()`. */
  return Object.assign(rows, { total: all.length });
}
```

**(b)** `src/lib/working.ts:51` — `n: c.total` rather than `c.length`.

**(c)** ⛔ **The price must be computed where the refusal is computed, not in a different file from a
different function.** Delete `openingPrice` from the literals at `content.ts:786–794` and derive it —
including the `1.6` and `0.7` constants, which have no source and must simply go:

```ts
/* ⛔ ONE FUNCTION DECIDES BOTH THE PRICE AND WHETHER THERE IS ONE.
   §AA4 again: the trail said "no price, 2 settled" while the row beside it
   printed £34.9k and the total included it, because the refusal read
   comparables(domain, typeCode) and the price read priceReference(domain).
   Under three same-type settlements there is no figure, the row says so, and
   the total says how many are missing rather than quietly absorbing them. */
export function openingPriceOf(domain: DomainId, typeCode: string): { gbp: number | null; n: number } {
  const c = comparables(domain, typeCode);
  if (c.total < 3) return { gbp: null, n: c.total };
  const sorted = c.map((x) => x.gbp).sort((a, z) => a - z);
  return { gbp: Math.round(quantile(sorted, 0.5)), n: c.total };
}
```

and the block headline becomes two figures rather than one, at `AnalystChat.tsx:148`:

```ts
const priced   = drafts.filter((d) => d.openingPrice > 0);
const unpriced = drafts.length - priced.length;
const total    = priced.reduce((t, d) => t + d.openingPrice, 0);
// headline: "£{total} across {priced.length} of {drafts.length} · {unpriced} carry no price"
```

### P2 · MAKE THE CHIPS TRUE (B4, B5)

Every chip gets a destination or stops looking like a link, and the promise line stops over-claiming.

| chip kind | destination |
|---|---|
| a domain (`Protocol Engineering`) | `/market?d=PR` |
| a type code (`PROTO.SOL.CORE`) | `/consensus/types#PROTO.SOL.CORE` — the settled record for that type |
| a priced chip (`£38.2k · 8 settled`) | the comparables list it was drawn from |
| a dependency (`4 after 1, 3`) | scrolls to and flashes drafts 1 and 3 in the lattice |
| a member | `/record/{handle}` ✓ already |

And `Working.tsx:109` gains the `+N` the provenance rows already have:

```tsx
{s.chips.length > 4 && (
  <button type="button" onClick={() => setOpen(s.id)}
    style={{ height: 24, padding: "0 9px", borderRadius: "var(--r-pill)", background: "rgba(255,255,255,.07)",
             color: "var(--color-oink-2)", fontSize: 11, fontWeight: 600 }}>
    +{s.chips.length - 4} more
  </button>
)}
```

`raised` — the line at `Working.tsx:138` becomes *"Every chip is a row somebody can open."* only once
every chip is; until then it is a lie and should be deleted rather than softened.

### P3 · THE ANSWER IS A DOCUMENT, NOT A BUBBLE — and the citation sits on the claim

Taken from **Rox `1a9e4b6e` (image opened)**: no avatar, no 36px gutter, no bubble. The answer is
full-column prose, and the source is an **inline chip at the end of the sentence it supports**
(`9to5mac`, `Apple +2`) — not a "Where that came from" block underneath. That is the exact fix for
the Analyst's deepest legibility problem: today the provenance sits *below* the paragraph, so you
cannot tell which claim came from which rows. Rox puts the evidence **on** the claim, which is the
strongest possible expression of the one constraint that does not bend.

So: `AnalystTurn.body` becomes a small array of `{ text, cite }` fragments rather than one string,
and the current "Where that came from" block is kept only as the full apparatus behind a
`Show the rows` disclosure. Delete the 36px avatar gutter at `AnalystChat.tsx:51–54` and the
`hue.room` bubble at `:56`; the iris returns as the **left edge rule** of the answer block, which is
what makes it still unmistakably this tab's colour.

Rox also supplies the fix for B9: its follow-ups are **"Suggested actions"** — cards with a submit
arrow on each that *run*, not chips that populate a field. One set, not two.

### P4 · KILL THE HANG, BUILD THE STATE (B3)

The journey logic is **refero flow 5596 (Typeform, "AI Lead Qualification Form Builder", 10 steps)**,
which is the same shape as this tab's job and has the two states the Analyst is missing: **step 6
"Generating questions (loading)" — a bounded loading state with a message saying what is being
crafted** — and **step 7 "Form editor — review AI draft", where the generated items are editable
before anything is committed**, with step 10 confirming the artifact landed in the workspace. Today
the Analyst has step 6 forever and no step 10.

Concretely: the thinking state gets a real terminus, and the terminus is the **working trail
replaying against the new question** — which `AskBox`/`Working` already support via `runKey`
(`Working.tsx:42`). Each step lands in sequence, at `BEAT` = 220ms, and the answer arrives when the
trail finishes. That turns the existing decorative replay into the actual loading semantics. And
where the Analyst cannot answer, it must say so in the same slot rather than spin — SYSTEM-9 §⑤.4:
*"A refusal states what is missing."*

### P5 · GIVE THE POST BUTTON ITS CHAIN (B2)

`AnalystChat.tsx:214` posts the block and lands on `/make` with it loaded — `/make` is the Workshop's
route and already owns `Accept.tsx` and `MakeDesk.tsx`, so the block has a home. The button carries
the honest consequence in its label, which it already half does (`Post the block · 9 jobs` vs
`Post 3 as solo bricks`), plus the thing it currently omits: **what posting *these* costs and
totals**, which changes as you tick.

### P6 · LAYOUT — CLOSE THE 1029px DEAD COLUMN AND THE 50% EMPTY HERO

- The hero's left column is half empty at 1440. **Make the hero the height of its content** and let
  the working trail become the tab's real object below it, at full width, rather than a 483px
  sidebar squeezed beside 415px of copy.
- The `aside` is `alignContent: start` in a plain grid, so it simply ends. Either make it
  `position: sticky` (nothing inside it is sticky, so `walk` rule 1 is safe — same reasoning as the
  rail fix at `Shell.tsx:42–57`) or — better, and this is the decision I take — **dissolve it**:
  "What it can do" / "What it will not do" are onboarding copy on a surface a member visits daily,
  and the meter belongs where the spending happens, not in a column that runs out.
- At 390 the aside starts at 76% of a 7583px page. **Order for the phone must be: ask → answer →
  block → meter.** The capability copy moves behind a disclosure.
- `AskBox.tsx:87` and `:99` → `var(--r-pill)`, closing B10.

### P7 · CONTRAST (the measured rule-17 failure)

`AnalystChat.tsx:186–187`: `--color-ink-4` on `--color-sunk` is **1.81:1**. The type code and the
dependency are the two load-bearing strings in the block. They go to `--color-ink-2` (the same move
`Nav.tsx:112` already made for the rail numbers, for the same reason), and in the lattice below they
stop being grey micro-text altogether — the dependency becomes a *drawn* connector, which is what
DESIGN.md's "figures are drawn, not written" has been asking for.

---

## REFERENCES

**refero — styles**

| id | what | what it supplies here | what is NOT taken |
|---|---|---|---|
| `a0f473eb-0310-4df5-b5f6-5bc124ad5954` | **Operate** (operate.so) — retrieved in full via `refero_get_style` | ⛔ **THE §T REFERENCE — furthest from what this product looks like.** *"a digital ledger aesthetic… a faint grid and fine ruled lines, giving it the look of a technical chart or archived record sheet… small meta labels and restrained navigation tucked into the edges, reinforcing the precise, document-like hierarchy."* Taken: **the ruled sheet as the ground for the block**, meta labels at the plot's edges in mono, `"Do not introduce heavy drop shadows; prefer subtle inset borders"` (agrees with SYSTEM-9's no-shadow rule and gives a legal alternative — a hairline inset rule), `sectionGap 42px` / `cardPadding 16px` compact density. Pantara has **no plotted sheet anywhere**; a chat transcript with a sidebar is the single most generic thing on the platform. | its cool-green palette, its `#e0e0e0` canvas, `muoto`/`denim`/`cinetype`, its 12px card radius, its `Accent Violet #433787` (close enough to our iris to be a trap — the ground stays `--color-paper`, the tint stays `SURFACE_HUE.analyst`) |
| `5c7acdfb-996b-4c6f-b361-264a3f580f7d` | **Perplexity** | already the lock for the field-as-anchor (`AskBox.tsx:22–24`). Cited as the incumbent so the implementer knows the hero is **not** what is being replaced — the transcript below it is. | — |
| `3a63b3fa…` | **Krea** | already the lock for the dark trail treatment (`Working.tsx:20`). Retained. | — |

**refero — screens (images OPENED)**

| id | what | what it supplies |
|---|---|---|
| `1a9e4b6e-74de-45a2-bd6a-857e83903604` | **Rox** — *"News Insight Analysis"*, full image opened | ⛔ **THE CITATION MECHANISM.** The answer is a **document**, not a bubble — no avatar, no gutter, full reading width, prose with bullets — and the source is an **inline chip on the end of the claim it supports** (`9to5mac`, `Apple +2`). Also: **"Suggested actions"** as cards with a per-card submit arrow that *run* rather than fill a field; and a **scope pill** in the composer (`[Apple ⌄]`) showing what the question is bound to — which is the mechanism behind P0③. |
| `2ba60270-e9a3-4e36-8c53-6f4d73277718` | **Wrike Gantt**, full image opened | ⛔ **THE BLOCK'S COMPOSITION.** Task list left, plotted bars right on a ruled grid, **elbow connectors between dependent bars**, a summary bar spanning its children, one vertical "today" rule cutting the whole plot, and — the detail that matters at this density — **the label sits OUTSIDE the bar**, so a short bar stays readable. |
| `1cdc2817-ec4a-4ea8-83cc-991dda700904` | Wrike (timeline, sibling) | the toolbar/view-switch pattern above a plot; seen in search, image not opened |
| `440cf8af-51f5-476c-93e4-dd7dae677fcc` | Parallel.ai Chat API | *"summarized responses with source links"* with a sticky composer — corroborates P3; image not opened |
| `cf15c67b-71cf-4a9b-aa37-d021f95e65d9` | Relume sitemap | node-link tree on a warm ground. **Deliberately NOT taken** — `/flows` owns `FlowCanvas.tsx`, a draggable node canvas, and duplicating it would fail the sameness rule. The Analyst's plot has two real axes and no dragging, which is what keeps them different. |

**refero — flows**

| id | what | what it supplies |
|---|---|---|
| **5596** | **Typeform — "AI Lead Qualification Form Builder"**, retrieved in full via `refero_get_flow` | ⛔ **THE JOURNEY THE ANALYST IS MISSING TWO ENDS OF.** Step 6 *"Generating questions (loading) — shows a loading state with a message that questions are being crafted"* (the terminus B3 lacks). Step 7 *"Form editor — review AI draft… can click a question to edit"* + step 8 *"Adjust question text, answer choices and per-answer settings… autosave"* (the review-before-commit the drafts list only half does). Step 10 *"Workspace listing (result) — the form is now persisted and accessible"* (the confirmation B2's no-op never reaches). |
| 6988 | Voicenotes — AI-assisted content search | *"waits through thinking/loading, reviews suggested questions, selects one to reveal an AI answer, and refines the query"* — the **refine** step, which is what Invention 2 builds |

**Motion+ / Motion — provenance and API**

⛔ **`ReadMcpResourceTool` is unavailable in this agent (see the note at the top), so the `motion://`
example bodies were not read.** The URIs below are the provenance `walk` rule 14 requires and
**must be resolved by the implementer**. Every prop signature is quoted from the installed package.

| source | what it supplies | API, read from the installed package |
|---|---|---|
| `motion-plus/react` → `Typewriter` | the answer arriving — and **only** a new one | `node_modules/motion-plus/dist/react-entry.d.ts:377`. Critically `play?: boolean` (**:302**) — so the seeded transcript renders finished and only a just-asked answer types, which is how this obeys standing rule 2. Also `replace: "type"` + `backspace: "word"` (**:355, :365**) — a figure can be *corrected in place*, which is literally what turn `a1` promises: *"tell me the jurisdiction and the urgency and I will adjust them and show you what moved."* Docs: `motion://docs/react/react-typewriter`; example `motion://examples/react/typewriter-explode` (MotionScore S). **Installed and used nowhere in the product.** |
| `motion-plus/react` → `AnimateNumber` | the block total when a tick or a re-price moves it | `…/react-entry.d.ts:108`, props at `:70–107`; `trend` (`:105`) forces spin direction, `format` takes `Intl.NumberFormatOptions`. Docs: `motion://docs/react/react-animate-number`. Already imported by `src/components/draw.tsx:5`, so no install. |
| `motion-plus/react` → `ScrambleText` | a figure churning to settle when the re-price lands | `…/react-entry.d.ts:441`, props `:379–439`: `active`, `delay` (accepts a `stagger()` fn), `duration` (accepts `Infinity` — *"keep scrambling until active becomes false"*), `chars`. Docs: `motion://docs/react/react-scramble-text`. Currently used on `/premium` only (`Tiers.tsx:4`). |
| `motion-plus/react` → `Cursor` | ⛔ **considered and rejected.** `…/react-entry.d.ts:22`, `{ follow, magnetic, matchTextSize, spring }`. A custom cursor on a surface whose whole argument is sobriety is decoration; it would read identically reversed and fails motion rule 2. Not proposed. |
| `motion://docs/react/react-svg-animation` — `pathLength` | the lattice drawing itself, and the elbow connectors | named by SYSTEM-9 §④ as the source for *"a line, arc or bar drawn end to end"* |
| `motion://examples/react/exit-animation` (MotionScore S) | the thinking state mounting and **unmounting** | already the cited source at `AnalystChat.tsx:14`; B3 is the unmount half never firing |
| `motion.theme.ts` | every duration by name | `gentle` 0.58s for the lattice drawing; `lively` 0.24s — *"the ONE token allowed to overshoot"* — for a figure the record moved; `snap` 0.14s for a tick; `ui` 0.26s for the disclosure. **No raw duration written anywhere.** |

---

## SIGNATURE

# ⛔ THE LATTICE — the block plotted on a ledger sheet, where the refusal is a hole in the plot

**What it is.** The nine drafts stop being nine identical grey rows and become a **plot with two real
axes**, drawn on Operate's ruled sheet, composed like Wrike's Gantt:

- **x is DEPTH, not date** — round 1, 2, 3, 4, because the record already computes it
  (`AnalystChat.tsx:151–157`) and already states the consequence: *"4 deep, so nothing closes it
  faster than 4 jobs in sequence. 2 can start on day one."* Today that sentence is 12.5px grey text
  with nothing drawn under it. The whole product's argument is that figures are drawn.
- **y is the job**, label outside the bar (Wrike), tinted its domain hue.
- **bar LENGTH is the price**, on one shared scale, so `£114k` is visibly three times `£38.2k`
  without anybody reading a number.
- **elbow connectors join a job to its dependants** (Wrike), replacing the 1.81:1 grey `after 1, 3`.
- **the CRITICAL PATH is one continuous heavier rule** through the chain that sets the depth;
  everything off it is drawn thin. Nothing in Pantara draws a critical path.
- ⛔ **AND THE PART THAT MAKES IT THIS PRODUCT AND NO OTHER: a job with no price has NO BAR.** It is
  an open outline with a visible gap where length would be, and the gap carries the reason in mono —
  `2 settled · under three`. **The refusal becomes a shape.** A gap row (`GAP.MEV.POLICY`) is drawn
  the same way but in `--color-delivered`, so "no type fits" and "no price exists" are two different
  visible absences rather than two grey words.

**Why it is the signature.** It is the only object in the product that plots price against order; it
is not the Consensus cartogram, not the Race ladder, not `/flows`' draggable node canvas, not the
Network map. And it is the only place where **the product's refusal is the visual event** — which is
the whole reason this tab is not a chatbot. A member would recognise a Pantara block from across a
room by its holes.

**Where the palette comes from.** Ground `--color-paper` with the ledger rule at `--color-line-2`;
bars in the twelve domain hues' `solid`; labels in each hue's `deep`; the critical path in
`SURFACE_HUE.analyst.solid` (Iris `#6d4bff`); the gap outline in `--color-delivered`. **No colour
from Operate, no colour from Wrike.**

---

## TWO INVENTIONS

### ① VISUAL / MOTION — **the ledger draws itself, and stops where there is no price**

**Bound to:** `openingPriceOf(domain, typeCode).gbp === null` — i.e. `comparables().total < 3`.

**What happens:** on a new decomposition (never on arrival — at rest the lattice is fully drawn, every
bar at its real length, every connector complete) each bar draws left-to-right by `pathLength`
(`motion://docs/react/react-svg-animation`) at `gentle`, in depth order, `stagger.tight` = 26ms
between bars in the same round. A bar with no price **draws its outline and stops** at the origin,
leaving the hole, and its reason types in beside it with `Typewriter` at `speed="fast"`,
`play={justAsked}` (`react-entry.d.ts:302`). The block total spins with `AnimateNumber`
`trend={1}` at `lively` — the one token allowed to overshoot, because a price found in the record is
the good news this product is about.

**Why it is not decoration (motion rule 2):** reversed, it reads wrong — the bars would retract into
their dependants, which is the opposite of what a dependency means. Direction carries the ordering.

**Reversed how:** delete the `hollow` branch in the bar renderer and render every bar filled; the
plot is then a plain static bar chart and the refusal returns to being a word.

**Count is bounded (motion rule 3):** nine bars and at most eleven connectors, capped by
`drafts.length`, not by data volume.

### ② FUNCTIONAL — **"What would move this?" — the adjustment the Analyst offers and the product never lets you take**

⛔ **The seeded answer at `content.ts:800` already promises this and nothing on the page accepts it:**

> *"Opening prices come from settled comparables of the same type, adjusted for nothing yet — **tell
> me the jurisdiction and the urgency and I will adjust them and show you what moved.**"*

**Bound to:** two controls under the lattice — **jurisdiction** (seeded from the member's onboarding
answer, which SYSTEM-9 §⑥ already collects) and **urgency** (a delivery window). Both narrow the
comparable set that `openingPriceOf` reads.

**What happens on change:** the lattice **re-prices in place**. Every bar that moved animates its
length; every figure that moved spins with `AnimateNumber`; **every bar that did not move stays
perfectly still**, which is the information. A diff strip names each change with its evidence:

```
LEG.EW.TOKEN   +£4.2k   3 England & Wales settlements, not 11 across all jurisdictions
SEC.FUZZ        −£6.8k   8 settlements inside a 30-day window
PROTO.INDEX     no price  narrowing to E&W left 2 settlements — under three
```

⛔ **And the third line is the point.** Narrowing the question can **remove** a price, and the bar
goes hollow in front of you. A product that only ever gets more confident when you give it more
information is lying; this one shows you the cost of precision. **Nothing else in the product
demonstrates its own refusal as a consequence of the member's own input.**

**The chain, followed through (Lens 4):** the adjusted block is what "Post the block" posts →
posting lands on `/make` with the block loaded → `/make` already owns the acceptance declaration, so
the panel at `page.tsx:79–95` ("5 of the 9 drafts fall inside your own declaration") becomes live
rather than static: re-pricing changes which drafts fall inside your own floor and ceiling, and the
count moves as you adjust. Three mechanisms that already exist, wired to each other for the first
time.

**Reversed how:** remove the two controls and the diff strip; `openingPriceOf` falls back to the
unfiltered comparable set and the lattice renders exactly as it does without them.

---

## PROPOSED — shared

Every item below touches a file this tab does not own. Named here, not edited.

| # | file · line | change | why |
|---|---|---|---|
| **S1** ⛔ | `src/lib/progression.ts:62–66` | **Move `analyst` out of stage `03 · HOLDING` into stage `01 · OPEN`.** | `surfaces.ts:21` calls it *"the conversation through which most of Pantara is used"*; `progression.ts` locks it until you have taken a job. The two contradict. The Analyst is how a stranger finds out what this product is, it already refuses rather than inventing, and it is metered — the credit pool is the natural throttle, not a lock. **This is the root of his "not tucked at the bottom" verdict.** BRIEF-9 §Lens 6 reserves unlock changes for the co-ordinating pass, and `ROUTES.md` must be regenerated after. |
| **S2** ⛔ | `src/components/Shell.tsx:113–121` | The topbar pill prints `⌘K` on **every screen in the product** while ⌘K opens the place switcher (`Nav.tsx:61`). **Verified live from `/analyst`.** Fix by making ⌘K answer (S3), not by deleting the `kbd`. | a control that promises one thing and does another, in shared chrome, on 22 routes |
| **S3** ⛔ | `src/components/Switcher.tsx:116` + `:106` | Add the **"Ask the Analyst"** primary row when the term matches no place, person or code, and make `Enter` send it. Exact code in **P0①**. | makes the Analyst the default answer to the product's one global gesture without a second overlay; makes S2's label true |
| **S4** | `src/lib/rail.ts:13` | `DEFAULT_RAIL = ["", "market", "analyst", "work", "inbox", "wire"]` | slot 03, ahead of the Inbox. One line. The literal reading of his sentence. |
| **S5** ⛔ | `src/lib/consensus.ts:92–98` | `comparables()` returns the **population count** alongside the capped rows. Exact code in **P1(a)**. | `.slice(0,8)` then `c.length` made three unrelated types all report `8 settled` — a denominator invented by a slice, against SYSTEM-9 §⑤.3 |
| **S6** ⛔ | `src/lib/content.ts:786–794` | Delete the hard-coded `openingPrice`, including the unsourced `* 1.6` and `* 0.7` constants; derive from one `openingPriceOf()` that also decides the refusal. Exact code in **P1(c)**. | B1 — the product's one non-negotiable constraint, broken on its flagship tab |
| **S7** ⛔ | `scripts/walk.mjs:250–270` | **Rule 13 has a hole.** It passes any button with an `onClick` *prop*, so `onClick={() => setAuthorised(authorised)}` — a self-assignment — satisfies it. Proposal: for enabled labelled buttons, click and assert that URL, DOM or an aria attribute changed. | commit `c3442fb` is titled *"a control that does nothing cannot be shipped"* and one is still shipped at `AnalystChat.tsx:214` |
| **S8** | `ROUTES.md` | `src/components/Working.tsx` **appears nowhere in the map** — not owned, not read. Only `AskBox.tsx:4` imports it. Assign it to `analyst`. | the ownership rule is unenforceable for a file the map does not know exists |
| **S9** | `src/components/MakeDesk.tsx:103–125` | The Workshop carries a **third** ask box for the same decomposition job, with its own copy and its own price line (*"Pantara Analyst · 3 credits a cut"*). | one Analyst invocation, used in two places, not two invocations |
| **S10** | `src/components/prim.tsx` | Nothing is broken, but the Analyst needs a **`Cite`** primitive — an inline evidence chip that sits at the end of a claim (Rox `1a9e4b6e`), tinted by domain, that renders `+N` when the row list overflows. It will be wanted by the Inbox (`Outside.tsx:233–236` hand-rolls one) and by `/consensus`. | three tabs are hand-rolling the same object; it is the product's signature mechanism and it has no primitive |
| **S11** | `SYSTEM-9.md` §③ | **Proposed addition to the shared language, for the co-ordinating pass to decide once:** *"Wherever a figure is withheld, the withholding is DRAWN, not written. A refusal occupies the space the figure would have occupied."* | the radius grammar says what a thing IS; nothing yet says what an ABSENCE looks like, and absence is this product's differentiator. It would bind `/consensus` (thin rows), `/race` (unranked), `/network` (no edge) and `/money` (unsettled) the same way, and it is the rule that would have caught B1 by eye. |
