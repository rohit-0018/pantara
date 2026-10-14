# clerk — round 3

Route `/clerk` · `/clerk?preview=1`. Owned: `src/app/clerk/page.tsx` (185 lines) ·
`src/components/ClerkDoc.tsx` (411 lines). Driven with a local Playwright script against the dev
server on 3300, at **1440×900** and **390×844**, fresh context per width, all four tabs on each.

⛔ **ROUND TWO'S TWO CRASHES ARE CLOSED AND ARE NOT RE-FILED.** Both tabs render, status 200,
**zero console errors and zero page errors at both widths on all four tabs.**

> # ⛔ HEADLINE: THE CRASHING BUTTONS WERE REPLACED BY BUTTONS THAT LIE.
>
> `ActBtn` (`src/components/ActBtn.tsx:47–57`) commits to a local `did` string and renders a green
> pill carrying its `done` sentence. On the Clerk that sentence is
> **"Accepted — the version moved and the signatures are cleared"**, and nothing in it is true.
> Measured immediately after clicking `Accept` → `Yes, do it`, at both widths:
>
> | what the pill claims | what the DOM says, after |
> |---|---|
> | the version moved | `VERSION 3 · AGREED PATH` — unchanged |
> | the signatures are cleared | `Pieter van der Berg signed` — still there |
> | the clause changes to the proposed wording | clause 5 still reads *"30 days' written notice"*; the proposal was 60 |
> | — | the change row still reads `Clause c5 · open` |
> | — | page height 2552px before, **2552px after** |
>
> A dead control does nothing and looks like it did nothing. This one **states a fact about the
> record that the record does not contain**, on the one surface whose entire licence is that every
> word traces to a row. Walk rule 13 cannot see it, because the control has a handler.

---

## MEASURED

### Geometry, at both widths

| | 1440×900 | 390×844 |
|---|---|---|
| Document tab, page height | **3300px** (was 3530 in r2 — the Doorway shrank) | **6297px** (was 6253) |
| Checks | 2215px | 3715px |
| Differences | 2552px | 4408px |
| Intake | 2117px | 3610px |
| `body.scrollWidth` / `innerWidth` | 1440 / 1440 — no h-overflow | 390 / 390 — no h-overflow |
| h1 top | y=203, 74px Archivo | y=167, 36px Archivo |
| `#document` anchor | y=904 = 27% of page | y=1324 = 21% |
| `Sign version 3` | y=**2577 = 78% of the page** | y=**3648 = 58%** |
| `#history` | y=2705 | y=5039 |
| HTTP | 200 on `/clerk` and `/clerk?preview=1` | 200 |

### The document's own typography

- Clause `<p>`: **720px wide = 82ch** at 14px / lh 23.1 (measured by rendering `0` into a canvas at
  the element's exact computed font and dividing). Continuous legal prose wants 60–70ch.
  `prim.tsx:256`'s `Refusal` caps itself at 72ch; the contract has no cap at all.
- At 390: **314px = 30ch.** A clause becomes a ladder.
- **Face census on the Document tab: `inter` ×107 · `jbmono` ×21 · `archivo` ×1.** The display face
  appears exactly once on the whole route — the Doorway h1. Identical on all four tabs.

### ⛔ DOCUMENT STRUCTURE — there is none

Counted over `main`, Document tab:

| | count |
|---|---|
| `h1…h6` on the whole route | **1** (`The contract writes itself`) |
| heading elements inside the contract | **0** — all 11 clause headings are `<span fw=700 fs=14.5px>` (`ClerkDoc.tsx:96`) |
| `<ol>` / `<ul>` / `<section>` / `<article>` / `[role]` in `main` | **0 / 0 / 0 / 0 / 0** |
| a contents list, a clause index, a "jump to clause" | absent |

An eleven-clause instrument with no outline, no list semantics, no landmark and no index. A screen
reader cannot navigate it, `⌘F` is the only way to find clause 8, and the product asks you to read
it before you sign.

### Keyboard

**32 Tab presses from the top of the page to reach `Sign version 3`** (counted by pressing Tab and
reading `document.activeElement` until the label matched). Eleven of those 32 are the *same*
control — `Why is this here?` — sitting between a reader and the primary act. Focus rings are
correct everywhere: `3px rgb(255,77,46)`.

### Hit boxes at 390 (WCAG 2.5.5 is 44×44)

| control | rect | count |
|---|---|---|
| `Why is this here?` | **96×18** (two wrap to 94×36 / 88×36) | **11** |
| `Silence the Clerk` checkbox | **20×20** | 1 |
| tab chips `Document` `Checks1` `Differences` `Intake` | 92/88/99/66 × **32** | 4 |
| `Yes` / `No` on intake | 50×32 / 45×32 | 12 |
| `Accept` / `Reject` | 72×32 / 66×32 | 2 |
| `Report a fault in a form` | 167×32 | 1 |
| the three Doorway ways | 395×141 ✓ | 3 |

### Radius census inside `main`

| radius | Document | Checks | Differences | Intake | verdict |
|---|---|---|---|---|---|
| 40px | 1 | 1 | 1 | 1 | `--r-room` ✓ |
| 20px | 11 | 8 | 8 | 8 | `--r-card` ✓ |
| 14px | 17 | 10 | 14 | 11 | `--r-sm` ✓ |
| 10px | 5 | 5 | **22** | 4 | `--r-xs` ✓ but see B8 |
| 9999px | 9 | 12 | 12 | 20 | `--r-pill` ✓ |
| **5px** | **5** | – | – | – | ⛔ not a token · `ClerkDoc.tsx:105` |
| **2px** | **6** | **9** | **7** | **6** | ⛔ not a token · `page.tsx:171` |

### ⚑ CONTRAST — a compositing walk (ancestor stack + absolutely-positioned covering siblings, alpha-over, inherited `opacity` folded in), every leaf text node, all four tabs, both widths

**Under 3:1 — and two of the three are new, because the Differences tab could not be reached in round two.**

| ratio | size/wt | fg | bg | where | sample |
|---|---|---|---|---|---|
| **1.81** ×12 | 12px/400 | `#b8b1bd` `--color-ink-4` | `#f2eeea` sunk | `ClerkDoc.tsx:392` — the `Side` off-label | "holder", "issuer", "both" |
| **2.55** ×2 | 12–13px/400 | `#9c949d` ink-3 @ **0.66** | `#f2eeea` | `ClerkDoc.tsx:292` — `opacity: ch.state === "rejected" ? 0.66 : 1` | "the fees paid in the twelve months…" · "From: Playbook: liability cap tracks…" |
| **2.82** ×1 | 12.5px/400 | `#948c96` ink-3 @ **0.72** | `#f2eeea` | `page.tsx:105` — `opacity: dead ? 0.72 : 1` | "R. Ashby-Hale, Meridian Counsel LLP · England and Wales · expires…" |

⛔ **`--color-ink-4`'s own definition, `globals.css:34`, reads: `/* ⛔ MARKS, RULES AND DISABLED.
NEVER TEXT. */`** It is text here, twelve times, at 1.81:1. That is the single worst reading on the
tab and the token forbade it in writing.

⛔ **And the other two are the same mechanism twice:** a passing ink dimmed by a wrapper `opacity`
into a failing one. `--color-ink-3` is 5.5:1 on paper by its own comment; at 0.66 it is 2.55.
Round two asked for the `page.tsx:105` opacity to be dropped; it was not, and the Differences tab
has since shipped a second copy of it.

**3:1 – 4.5:1 — every one is body text that needs 4.5:1.**

| ratio | size/wt | where | sample |
|---|---|---|---|
| **3.31** | 16px/600 | `ClerkDoc.tsx:165` — **the sign button**, white on `--color-brand`. 16/600 is not WCAG "large" | `Sign version 3` |
| **3.31** | 13px/600 | `ClerkDoc.tsx:319` — `Accept`, `tone="brand"`, same fault in a second place | `Accept` |
| 3.67 ×3 | 11.5px/400 | `Doorway.tsx` way sub-label on `hue.room` | "signed off by a solicitor" |
| 4.16 ×5 | 11.5–16.5px | `Doorway.tsx` eyebrow, fact, state labels on `hue.room` | "The Clerk" · "of 3 still inside their review date" |
| **4.18 ×8** | 11px/600 | `ClerkDoc.tsx:187` — the slot token, `hue.solid` on sunk | `{{brick_title}}` |
| 4.35 | 12.5px/600 | `page.tsx:114` under the 0.72 dim | "A form past its review date cannot be used." |

⚑ Round two's 3.19 band (13 slot-source lines) **is fixed** — they measure ≥4.5 now. The 4.18 slot
token is not: `SYSTEM-9.md` §② says *`solid` fills, `deep` writes*, and this writes in `solid`.

### At rest — MEASURED PER FRAME, not asserted

A `requestAnimationFrame` sampler installed before navigation, reading the document wrapper's
computed opacity on every frame of the first load:

```
t=114ms op=0.000   t=129ms op=0.000   t=137ms op=0.509   t=154ms op=0.767
t=171ms op=0.888   t=188ms op=0.947   t=204ms op=0.976   t=277ms op=1.000
```

**The 3154px contract paints at opacity 0 for its first two frames and is not fully opaque until
277ms.** `ClerkDoc.tsx:79` puts `className="arrive"` on it; `globals.css:289` is
`animation: rise 400ms … backwards`, and `backwards` means frame 0 *is* the start value. That is
`SYSTEM-9.md` §④ rule 1 and standing rule 1, on a binding legal instrument.

### ⚑ CORRECTION TO ROUND TWO — B15 does not reproduce

Round two reported that the whole contract re-fades on every chip press. **It does not.** Measured
two ways: (a) sampling the wrapper's opacity for 24 consecutive frames after a chip click — `1.000`
on every frame, `getAnimations()` empty on the wrapper; (b) tagging the wrapper with a
`data-probe` attribute before the click and re-reading it after — **the attribute survives, so React
reuses the node and the CSS animation never restarts.** The only things that animate on a tab press
are the seven chips. The `.arrive` fault is real but it is a **first-load** fault, not a
tab-switch one, and the fix is the same either way.

### Interaction — read out of the DOM, not the source

| act | what actually happens |
|---|---|
| `Accept` → `Yes, do it` | green pill only. Version, signatures, clause text, change state and page height all unchanged (table at the top) |
| `Reject` → textarea | the textarea exists, placeholder *"Why this wording does not work"*, `Send it` correctly disabled under 2 chars — and the reason is then thrown away. `ch.state` stays `open`; nothing is written beside the change |
| `Post it as a job for a solicitor` → `Yes, do it` | pill reads *"Posted — it is on the Market as a Legal brick"*. **`location.href` unchanged, no navigation, no brick.** |
| `Sign version 3` | renders **enabled** on load. `blocking.passed === true` in the seed (`content.ts:727`), so `disabled={!!blocking && !blocking.passed}` is always false and the blocked label at `:166` is unreachable. Clicking swaps in the signed panel (+22px page height) and changes nothing else: version still 3, Doorway still says *"3 versions of this document"*, Checks chip still `1` |
| `Silence the Clerk` | **inert.** Full-page snapshot byte-identical before and after; height 3300 → 3300 at 1440, 6297 → 6297 at 390 |
| tab chips | no URL change. `location.href` is `/clerk?preview=1` on all four tabs; reload always lands on Document; back button does not undo |
| `Read the document` | scrolls to y=828, where the top of the viewport is the **chip row**, not clause 1 |
| `What changed, and who signed` | `#history` → **"The form library"**. The version history and the tracked changes are on the Differences tab, which has no anchor and no URL |
| credits control | 1440: rect `x=6 y=707 72×62`, reachable ✓. **390: `0×0` — not rendered.** The balance is unreachable from the Clerk on mobile |

### The slot audit, run against the rendered DOM

8 slots declared in the right panel. **5 `<mark>` elements in the document.**

| slot | value | marked in the document? |
|---|---|---|
| `{{payment_days}}` | 14 | ✓ "14 days" |
| `{{jurisdiction}}` | England and Wales | ✓ |
| `{{notice_days}}` | 30 | ✓ "30 days" |
| `{{cure_days}}` | 14 | ✓ "14 days" |
| `{{brick_title}}` | State pruning under the new spec | ✗ |
| `{{brick_code}}` | PR-0122 | ✗ |
| `{{consideration_total}}` | **£43,800** | ✗ |
| `{{liability_cap}}` | the fees paid in the twelve months… | ✗ |
| — | clause 10's literal "England and Wales" | **✓ marked identically, and it is not a slot** |

**Four of eight slots are invisible, and one non-slot is dressed as one.** `£43,800` is present in
the clause-3 body text (confirmed by regex over the rendered paragraphs) and is the one figure the
blocking check is *about* — and it is the one figure the document does not highlight.

---

## BROKEN

**B1 · Two controls assert a state change that does not occur.** `ClerkDoc.tsx:319–321` and
`:370–372`, via `ActBtn.tsx:47–62`.

```tsx
<ActBtn label="Accept" kind="decides" tone="brand" size="sm"
  ask="…the version increments and every signature already on it is voided…"
  done="Accepted — the version moved and the signatures are cleared" />
```

`ActBtn` has no callback prop. `commit()` sets a local string and re-renders itself as a pill. The
component cannot change anything outside its own subtree **by construction**. Repro: Differences →
`Accept` → `Yes, do it`, then read the version line. Both widths. Same for the Intake door.
⛔ **This is worse than the crash it replaced, because the crash was visible.**

**B2 · `--color-ink-4` is used as text, 12×, at 1.81:1.** `ClerkDoc.tsx:392`. The token's own
comment at `globals.css:34` forbids exactly this. The affected strings are *issuer / holder / both*
on the panel whose whole job is to say which side a clause favours — so the "does not apply" state
is the state you cannot read.

**B3 · Confirm green is spent as a general accent, 9×.** `ClerkDoc.tsx:395` —
`background: on ? "var(--color-verified)" : "transparent"`. `SYSTEM-9.md` §② is explicit:
*"Confirm green means one thing — both parties ticked. It is never a general success colour and
never an accent."* On the Differences matrix it means "this category gives a right to the issuer",
which is not two people ticking. This is a never-varies rule broken in a tab file.

**B4 · Two `opacity` dims that turn passing ink into failing ink.** `ClerkDoc.tsx:292`
(`0.66`, rejected change → 2.55:1) and `page.tsx:105` (`0.72`, expired form → 2.82:1). Round two
filed the second; it was not changed, and the Differences tab has since added a second instance.
A rejected change and an expired form are both **refusals**, and a refusal is stated, not faded —
both rows already carry a `Chip` and a sentence saying so.

**B5 · The document has no structure at all.** `ClerkDoc.tsx:96`. Eleven clause headings are
`<span>`; `main` contains zero `h2–h6`, zero lists, zero sections, zero roles, and no contents
index. On the surface that says *"Read the contract before you sign"*, there is no way to reach
clause 8 except scrolling.

**B6 · Eleven identical 96×18 controls sit between the reader and the signature.**
`ClerkDoc.tsx:97–100`. `padding: 0`, no `min-height`. 2.4× under the touch minimum at 390, and
**11 of the 32 Tab stops before `Sign version 3`.**

**B7 · The mark list is four hard-coded literals, not the slot table.** `ClerkDoc.tsx:103–104`:

```tsx
fill(cl.body).split(/(\b(?:£[\d,]+|14 days|30 days|England and Wales)\b)/)
```

`\b` before `£` cannot match — `£` is a non-word character and the char before it is a space — so
`£43,800` never marks. And the list has no relationship to `contract.slots`, so it marks clause
10's *form text* and misses four real substitutions. Table in MEASURED. **This is the tab's one
constraint, rendered wrong:** a mark that is not proof of a slot is a decoration on a legal
instrument.

**B8 · A 16px square at a 10px radius.** `ClerkDoc.tsx:394`. 10/16 = 62.5%, which reads as a
circle — walk rule 6's exact case — and it is the only dashed border on the surface
(`2px dashed`). The radius grammar says 10px means *control surface*; this is a state mark.

**B9 · Six intake questions with one possible outcome.** `content.ts:693–700` — every question is
`disqualifying: true`. There is no answer that keeps you inside the Clerk except six Nos. And the
refusal that follows (`ClerkDoc.tsx:365`) says *"One answer puts this outside…"* — **it does not
name which answer.** Standing rule 7: a refusal names its own clause. It names none of the six.
Worse, `form.scope` — *"Not for consumers, land, litigation, personal data processing or
subcontracting"* — **is exactly the list of six**, is passed in at `page.tsx:86`, and is never
rendered anywhere. The questions arrive from nowhere and the sentence that explains them is in the
props, dropped.

**B10 · Nine props threaded in and dropped — unchanged since round two.** Verified by counting
each symbol in the file: `otherParty` appears twice (type + destructure, never rendered);
`brick.issuer`, `brick.holder`, `signatures[].ip`, `form.scope`, `form.jurisdiction`, `form.expiry`,
`contract.retentionDays`, `contract.id`, `changes[].by`, `changes[].at` — none render.
**Consequence, measured on the page: the contract never names its two parties.** The only human
name anywhere in the document is in the signature row. The Differences panel meanwhile has columns
headed "issuer" and "holder" for parties the document does not identify. And `changes[].by` /
`changes[].at` are in the seed (`contract.changes` carries `by` and `at`) — a tracked change with
no author and no time.

**B11 · The blocking check ships passing, and the count contradicts the sentence under it.**
`content.ts:727`. The only `blocking: true` check has `passed: true`, so the mechanism the whole
tab is built around has no reachable state. Meanwhile the Checks chip badges `1`, the StackBar
legend reads `flagged 1`, the row is painted amber — and the row's own detail ends
*"Clause 4 already rolls forward, so this is a notice, not a fault."* One figure, two meanings,
sixty pixels apart. `passed 4 / flagged 1` also carries no denominator that distinguishes
*noticed* from *failed*.

**B12 · Two figures, two labels, one number.** `page.tsx:50` says `2 · of 3 still inside their
review date`; `page.tsx:55`, eight pixels below, says `2 · signed off by a solicitor`. **Three**
forms are signed off by a named solicitor. Verified against `FORMS` — all three carry a `solicitor`
and a `firm`.

**B13 · Two ways, one door; and the third way is mislabelled.** `page.tsx:55–57`. `The form in
use` and `Read the document` both `href="#document"`, which is an empty 0px spacer div
(`page.tsx:78`) — clicking either lands the chip row at the top of the viewport, not the contract.
`What changed, and who signed` → `#history` → *"The form library"*. Measured: `#history`'s first
70 characters are "The form library Whole documents, each signed by a named solicitor…".

**B14 · `Silence the Clerk` is inert.** `ClerkDoc.tsx:49`, `:73`. `silenced` is written and read
nowhere. Byte-identical page snapshot before and after, both widths. It escapes walk rule 13 only
because it is a raw `<input type="checkbox">`. The contract data even carries `clerkSilenced: false`
(`content.ts`), which nothing reads either.

**B15 · The contract's first painted frame is `opacity: 0`.** `ClerkDoc.tsx:79` +
`globals.css:289–292`. Frame-by-frame numbers in MEASURED. 3154px of binding text, invisible for
two frames and translucent for 163ms.

**B16 · No URL state.** `ClerkDoc.tsx:47`. Four tabs, one URL. "Look at check four" is not a
sendable sentence on a surface whose entire purpose is a shared artifact between two parties.

**B17 · Two off-token radii, still.** `5px` ×5 on the `<mark>` (`ClerkDoc.tsx:105`, computed
confirmed) and `2px` ×6–9 on the `KV` bar (`page.tsx:171`), on every tab.

**B18 · Dead code.** `page.tsx:178–185` — `Fig` is defined and never called, and it is the only
consumer of the imported `SpringNum`, so **the tab imports the product's number primitive and
animates no number.** Import-only, counted: `Link`, `StackBar`, `H`, `Refusal`, `Seal`,
`MemberName`, `DomainMark`, `Money`, `DOMAIN_HUE` in `page.tsx`; `SpringNum`, `DOMAIN_HUE` in
`ClerkDoc.tsx`.

**B19 · The sign button never refuses.** `ClerkDoc.tsx:165`. Enabled on load, before a pixel is
scrolled, on a page that says twice — `page.tsx:65` and `ClerkDoc.tsx:141` — that you must read the
contract first. The product asserts a rule and does not hold itself to it, on the one surface where
saying-and-not-doing is the entire risk.

---

## PROPOSED — what the Clerk should BECOME

> ## **A CONTRACT IS A NUMBERED REGISTER WITH A SPINE, NOT A STACK OF CARDS.**
> Round two locked **19–86** (`7a8c99db`) as the §T "furthest" reference and that lock holds — it is
> still the thing in the corpus least like Pantara's rounded coloured rooms. Round three's fresh
> research adds the three pieces 19–86 does not have: **the apparatus around a long document**
> (Copperx), **the object the document sits in** (Cake Equity), and **the gate at the end of it**
> (Wealthsimple).

### P1 · The Accept chain, built rather than announced

`ActBtn` cannot change anything outside itself. Either it gains a callback or the Clerk stops using
it for acts that move the record. **Proposal: add `onCommit?: () => void` to `ActBtn`** — one
optional prop, no behaviour change for its other six callers — and call it from `commit()`:

```tsx
/* ActBtn.tsx — the only change: an act may now do the thing it names. */
const commit = () => {
  setDid(kind === "asks" && v.trim() ? `${done} — “${v.trim()}”` : done);
  setOpen(false);
  onCommit?.(kind === "asks" ? v.trim() : undefined);
};
```

Then the Clerk's chain, which `ClerkDoc.tsx:314` already describes in a comment and does not do:

```tsx
const [changes, setChanges] = React.useState(contract.changes);
const [version, setVersion] = React.useState(contract.version);
const [voided,  setVoided]  = React.useState(false);
const [read,    setRead]    = React.useState(false);

const decide = (id: string, state: "accepted" | "rejected", why?: string) =>
  setChanges((cs) => cs.map((c) => c.id === id ? { ...c, state, why, decidedAt: Date.now() } : c));

const accept = (id: string) => {
  decide(id, "accepted");
  setVersion((v) => v + 1);   /* a signature binds one version; this is that rule, applied */
  setVoided(true);
  setSigned(false);
  setRead(false);             /* you have not read THIS document */
};
```

**Follow the chain (§Lens 4):** accepting rewrites clause 5's body from `current` to `proposed`, so
the Document tab must show the new wording with the old struck through beside it; the version stamp
moves; the two green signature rows strike through and go to `--color-mute-deep`; the sign gate
re-arms. `Reject` writes the typed reason **onto the row** — `"Rejected · Ines Alvarez · 3 days ago
· 'the cap has to track the domain median'"` — because a reason collected and discarded
(`ActBtn`'s `v` today) is a form that lied about being a form.

**And the Intake door is a real route**, not a sentence: `/make?t=accept&domain=LE&from=clerk&why=<question>`.
The refusal names *which* question disqualified it (B9), because a refusal states what is missing.

### P2 · The contents rail, from Copperx — the apparatus a long document needs

**refero screen `f73e24bc-17a8-4657-8f80-126c3a484171` (Copperx, Terms of Service, image opened
full).** Two levels of navigation for one long document: a left rail of *related documents*, and —
above the prose — a **`CONTENTS` block listing every numbered section as a link**. Then the title,
then `Last updated: …`, then the body. No cards anywhere.

Pantara's version, which is also the fix for B5 and B6:

```tsx
/* COMPOSITION SOURCE · refero screen f73e24bc (Copperx ToS) — a long instrument
   carries its own contents above the prose, and every clause is a heading with
   an id. Structure is Copperx's; the register rhythm, the ink and the radii are
   19-86's and Pantara's.                                                       */
<nav aria-label="Clauses" style={{ display: "grid", gap: 0, paddingBottom: 14,
     borderBottom: "1px solid var(--color-ink)" }}>
  <Label>The eleven clauses</Label>
  {form.clauses.map((cl, i) => (
    <a key={cl.id} href={`#cl-${cl.id}`} className="cl-row" style={{
      display: "grid", gridTemplateColumns: "3.5ch minmax(0,1fr) auto", gap: 14,
      paddingTop: 5, paddingBottom: 8, borderBottom: "1px solid var(--color-line)",
      fontSize: 13, minHeight: 34, alignItems: "baseline" }}>
      <span className="fig" style={{ color: "var(--color-ink-3)" }}>{i + 1}</span>
      <span>{cl.heading}</span>
      <span style={{ fontSize: 11, color: hue.deep }}>{CAT_LABEL[cl.category]}</span>
    </a>
  ))}
</nav>
```

*(row metrics `paddingTop 5 / paddingBottom 8 / border-bottom 1px`, header `paddingBottom 12 /
border-bottom 1px` are 19–86's own component table, carried forward from round two's lock.)*

And every clause becomes a real heading in a real gutter:

```tsx
<h3 id={`cl-${cl.id}`} style={{ display: "grid", gridTemplateColumns: "3.5ch minmax(0,1fr)",
    gap: 18, fontSize: 14.5, fontWeight: 700, scrollMarginTop: 84 }}>
  <span className="fig" style={{ color: "var(--color-ink-3)", fontWeight: 500 }}>{i + 1}</span>
  <span>{cl.heading}</span>
</h3>
<p style={{ maxWidth: "66ch", marginLeft: "calc(3.5ch + 18px)" }}>…</p>
```

- **Measure capped at 66ch**, down from the measured 82ch.
- **The eleven `Why is this here?` buttons collapse to one 24×24 `?` glyph per clause in the
  gutter**, `aria-label={`Why is clause ${i+1} here?`}` — which kills B6's 96×18 target, removes ten
  Tab stops from the path to the signature, and stops eleven identical steel links running down the
  right edge of a legal document.

### P3 · The particulars and the status register, from Cake Equity

**refero screen `8d86367d-b19b-4ed6-a421-ebf6c00db75e` (Cake Equity, contract details, image opened
full).** Breadcrumb `Share plans › Plan details › Contract details`; the document as a sheet in the
centre; and a **right-hand `Document details` panel that is a label-above-value register: Name /
Type / Status.** No decoration, no figures, just the facts about *this* document.

That panel is where nine dropped props (B10) go, and it is built entirely from what `page.tsx`
already passes and throws away:

```tsx
const PARTICULARS: [string, React.ReactNode][] = [
  ["Form",                `${form.name} · ${form.id}`],
  ["Signed off by",       `${form.solicitor}, ${form.firm}`],
  ["Jurisdiction",        form.jurisdiction],
  ["Form review expires", form.expiry],
  ["What this form is not for", form.scope],   /* ⛔ this sentence IS the six intake questions */
  ["Customer",            brick.issuer],        /* the contract currently names neither party */
  ["Supplier",            brick.holder],
  ["Reference",           <span className="fig">{brick.code}</span>],
  ["Consideration",       <Money gbp={brick.total} size={15} />],
  ["Version",             `${version} · ${contract.path} path`],
  ["Thread kept",         `${contract.retentionDays} days, then deletable by either member`],
];
```

Printing `form.scope` above the Intake tab makes six questions from nowhere into six questions with
a reason, and B9 stops being a mystery.

### P4 · The gate, from Wealthsimple — and it is the fix for B19

**refero screen `5de90c91-36bc-459a-bed6-81abb6b2fe9f` (Wealthsimple, "One last step! Review and
sign", image opened full).** What it does, precisely:

- `Step 10 / 10` set small in the top right — **the signature step carries a position**;
- a **ruled label/value register** of the deal's own facts, hairlines *between groups* rather than
  around them: From / Account number / To / Method — rule — Estimated processing time — rule —
  Estimated amount;
- a **dashed-bordered field you sign into**, with a `Redo` pill;
- an info notice *inside* the card;
- and `Submit transfer` **disabled, below the card**, because the signature field is empty.

Pantara's version. The refusal states what is missing in every branch, which is `SYSTEM-9.md` §⑤
rule 4, and the button carries its own denominator:

```tsx
const blocked = !!blocking && !blocking.passed;
const canSign = !blocked && read && ack;

<Btn tone="solid" size="lg" full disabled={!canSign} onClick={sign}>
  {blocked  ? `Blocked — ${blocking!.name.toLowerCase()}`
   : !read  ? `You have read ${Math.round(pct * 100)}% of it`
   : !ack   ? "Tick the box above to sign"
   :          `Sign version ${version}`}
</Btn>
```

⛔ **`tone="solid"`, not `tone="brand"`.** That fixes the 3.31:1 sign button (paper on ink is
14.8:1) and it is also right: persimmon is Pantara's voice, and a signature is not Pantara
speaking. It also stops the single persimmon object on a steel tab reading as an advert.

And `s.ip` stops being a dead prop — the existing signature row at `:149` gains it, because an IP is
what makes the row evidence rather than a claim:

```tsx
<span className="fig" style={{ fontSize: 11, color: "var(--color-ink-2)" }}>
  {s.at} · {s.versionHash} · {s.ip}
</span>
```

### P5 · The history tab that `#history` promises, from Zapier

**refero screen `f64a4599-566e-4862-b8c8-40085cf163c6` (Zapier, Audit Log, image opened full).**
Columns **Item / Action / Details / Performed by / Date and time**, filters above them, and a
footer that reads **"Showing 1 - 7 of 7 items"** — a count carrying its denominator, which is
`SYSTEM-9.md` §⑤ rule 3 stated by a real product.

That is the shape `#history` names and does not deliver (B13). One register, in clause-number order
and then reverse-chronological, holding every event this contract has: *version 1 assembled ·
version 2, clause 8 changed by @ines · version 3, clause 5 changed by @pieter · signed by Pieter
van der Berg, 11 Sep, 82.14.—.—*. `changes[].by` and `changes[].at` are already in the props
(B10); `signatures[].ip` is already in the props. **The data for this tab exists and is being
dropped on the floor.**

### P6 · Colour and token fixes — every one a swap, no new colour

| file:line | now | change to |
|---|---|---|
| `ClerkDoc.tsx:392` | `--color-ink-4` as text, **1.81:1** | `--color-ink-3` (5.5:1) and the "off" state says `—` rather than being dimmed |
| `ClerkDoc.tsx:395` | `--color-verified` as an accent | the tab's own `hue.solid`; confirm green is reserved for two ticks |
| `ClerkDoc.tsx:394` | 16px box at `--r-xs` = 62.5% | 3×12 `--r-hair` rule, like `StateMark` (`prim.tsx:59`) — a state mark, not a control |
| `ClerkDoc.tsx:292` | `opacity: 0.66` → 2.55:1 | drop it; the `Chip` already says `rejected`, and add the reason beside it |
| `page.tsx:105` | `opacity: 0.72` → 2.82:1 | drop it; the crimson sentence at `:114` already refuses |
| `ClerkDoc.tsx:165`, `:319` | white on brand, **3.31:1** ×2 | `tone="solid"` → 14.8:1 |
| `ClerkDoc.tsx:187` | `hue.solid` on sunk, **4.18:1** ×8 | `hue.deep` → 8.9:1. §② verbatim |
| `ClerkDoc.tsx:105` | `borderRadius: 5` | see SIGNATURE — the highlight becomes a rule and the radius disappears |
| `page.tsx:171` | `borderRadius: 2` | one shared decision with `prim.tsx:59`; the Clerk will not diverge alone |

### P7 · Everything else, in one list

- `page.tsx:55–57` — three ways, three destinations: `#library` · `#clause-1` (not the empty
  spacer) · `?tab=history`.
- `page.tsx:55` — `3 · forms, each signed by a named solicitor`. One figure, one meaning (B12).
- `ClerkDoc.tsx:47` — `tab` into the URL via `useSearchParams` + `router.replace` (B16).
- `ClerkDoc.tsx:49` — `Silence the Clerk` **gets its behaviour**: it hides the check badges, the
  amber row colouring and the gutter `?` glyphs, and leaves the document, the thread and the
  signatures exactly as its own label promises. It never hides the reading spine (see INVENTION 2).
  Shipping it inert is walk rule 13 in spirit if not in letter (B14).
- `ClerkDoc.tsx:79` — drop `className="arrive"` from a 3154px content block (B15). `.arrive` is
  arriving *chrome*.
- `page.tsx:178–185` and the eleven import-only symbols — delete (B18). Then put `AnimateNumber` on
  the one figure that genuinely moves (INVENTION 1).
- Checks tab — split the StackBar and the chip badge into `passed · noticed · failed` so the count
  never contradicts the sentence under it (B11), and give every check row the clause it read, as a
  link into the document.

---

## REFERENCES

⛔ **SOURCE LIMITATION, STATED ONCE.** `ReadMcpResourceTool` is **not in this session's tool set** —
searched twice (`"read mcp resource uri resource link"`, `"select:ReadMcpResourceTool"`). So the
`motion://…` URIs below could not be resolved to source text. `mcp__motion-plus__search-motion-source`
and `mcp__motion__search-motion-docs` both worked and returned the URIs, MotionScores and API lists
quoted. **Every `motion://` URI below is written exactly so the co-ordinating pass can resolve it.**
Nothing here is reconstructed from a description; where code appears it comes from the installed
`node_modules/motion-plus/dist/react-entry.d.ts`, from `motion.theme.ts`, or from this repo's own
already-sourced wrappers.

⚑ Motion+ additionally disclosed that **Scroll Image Reveal**, **Scroll word reveal**,
**Scroll zoom reveal**, **Screenshot scroll reveal**, **Stats: Scroll-in counters**,
**Footer: Sticky reveal**, **Copy Button**, **Apple Intelligence ripple** and
**Typewriter: Natural Typing** are Motion+ content whose source it withheld from the docs server.
Their demo pages are public and listed at `https://examples.motion.dev/react/<name>` and
`https://motion.dev/ui/components/<name>`; full source is a Motion+ benefit
(`https://motion.dev/plus`, one-time) delivered through the Motion+ MCP server.

### refero — styles

| id | what it supplies |
|---|---|
| `7a8c99db-5ce7-4fa4-b491-8f1fcac18991` **19–86** | **PRIMARY, carried forward from round two's §T lock and re-confirmed as the furthest thing in the corpus from Pantara.** The 1px rule as the structural device in place of the card; the tabular row rhythm (`paddingTop 5 / paddingBottom 8 / border-bottom 1px`; header `paddingBottom 12 / border-bottom 1px`). ⛔ **Not taken:** its 0px radius, its black, its monochrome. |
| `a0f473eb-0310-4df5-b5f6-5bc124ad5954` **Operate** | **NEW this round.** *"a digital ledger aesthetic… a faint grid and fine ruled lines, giving it the look of a technical chart or archived record sheet"*, plus its `cinetype` role — *"reserved for highly specific, almost monospaced text… suitable for code snippets or data labels"*. That role is exactly what `--font-mono` should be doing for the slot tokens, the hash and the clause ids, and it is the argument for the reading spine being a **plotted rule** rather than a progress bar. ⛔ **Not taken:** its greens, its `#e0e0e0` canvas, its inset `box-shadow` card border — this product has no shadow and will not get one. |
| `4b3c372c-aff6-4608-bafb-1dde853c4805` **mono** | **NEW.** *"thin 1px rules, rigid column divisions… content hierarchy through variations in font-family, weight, and letter-spacing rather than colour"*, and *"structure layouts using visible grid lines or strong horizontal/vertical divisions rather than card elevation"*. This is the licence for the 3.5ch clause gutter and for hierarchy carried by the register rather than by another nested Panel. ⛔ **Not taken:** everything else — 0px radius, ghost-only buttons, three greys and no colour. Its do/don't list literally forbids Pantara's palette, and `SYSTEM-9.md` §② wins. |
| `b5596342-d1be-41fa-b436-87e70c9cb073` **Odin's Crow** | Second angle on the same direction: *"long horizontal rules as the main structural device… hairline dividers, flat fields… rather than cards or shadows"*. Borrowed detail only: the ghost/underlined treatment for the marginal `?` glyph. |
| `46156b44-5f16-42f5-8257-c921ba0385c5` **Uniswap Cup** | Surveyed and **rejected as a primary** — but its *bracket connector lines* were read as a candidate for the slot seam and the seam is better without them: a bracket implies a contest between two sides, and a slot and its column are one fact, not two competitors. Recorded so round four does not re-walk it. |

### refero — screens (every one opened as a full image, not judged from its title)

| id | what it supplies | taken? |
|---|---|---|
| `f73e24bc-17a8-4657-8f80-126c3a484171` **Copperx, Terms of Service** | The apparatus around a long instrument: a `CONTENTS` block listing every numbered section as a link above the prose; a left rail of related documents; title, then `Last updated`, then body; one reading column; no cards. | **P2 is this screen.** |
| `8d86367d-b19b-4ed6-a421-ebf6c00db75e` **Cake Equity, contract details** | The document as a sheet in a centre column, breadcrumbs above it, and a right-hand `Document details` panel that is a label-above-value register (Name / Type / Status). A dashed `SIGNATURES` block below the text. | **P3 is this panel.** |
| `5de90c91-36bc-459a-bed6-81abb6b2fe9f` **Wealthsimple, "Review and sign"** | `Step 10 / 10` on the signature step; a ruled particulars register with hairlines *between groups*; a dashed field you sign into with a `Redo` control; a notice inside the card; and **`Submit transfer` disabled because the signature is empty**. | **P4 is this screen.** |
| `f64a4599-566e-4862-b8c8-40085cf163c6` **Zapier, Audit Log** | Item / Action / Details / Performed by / Date and time, with filters above and **"Showing 1 - 7 of 7 items"** below. | **P5 is this table.** |
| `5a07bc9f-6ade-4193-aa49-5bbd66e85278` **DocuSign, prepare-to-sign** | Round two's lock; re-read. The persistent bottom action bar and the left field palette naming every insertable variable *beside* the document. | Bar kept (P4/SIGNATURE); the palette is superseded by the seam. |
| `fd1bea89-e477-4745-a650-e36dc1acbeac` **Cake Equity, document preview** | Single-column preview with a quiet grey `Download` bottom-right. | **Rejected** — the Clerk's document is live and negotiated, not a preview to export. |
| `de95bebd-5c95-4cab-bfcf-7d2eb9d459b1` **Dropbox, choose signing file** | Two-column file picker. | **Rejected** — the Clerk holds one document, not a library. |
| `cfa92acb-…`, `1a31278a-…`, `77c117fd-…` (Linear / Twitch / Raycast) | Returned by the diff query; all three are dark command-centre or media surfaces. | **Rejected.** Taking any of them would put a canvas into this product that §② forbids. Recorded so round four does not re-open the query. |

### refero — flows

| id | what it supplies |
|---|---|
| **Flow 8502 · Wealthsimple, account transfer** (23 steps, web) | The three states around a signature that the Clerk collapses into one: *Review summary and signature (empty)* → *Signature provided / Submit* → *Transfer submitted confirmation*. The Clerk goes straight from "enabled button" to "signed panel" with nothing between. |
| **Flow 13051 · Dropbox, prepare document for signing** (19 steps, web) | The counter-party half the Clerk has as a dropped prop: *Add Signer → Confirm Signer → Review Assignee*. Three steps about **who else is signing**, against `otherParty` being threaded in and never rendered (B10). |
| **Flow 6148 · Cake Equity, create seed raise** (18 steps, web) | *Company signers (nomination) → Select first signer → Role validation error → Primary signer added confirmation.* A signature flow that can **fail a validation and say so** — which is the state `content.ts:727` makes unreachable (B11). |

### Motion+ — URIs, exactly as returned

| URI | grade | what it supplies |
|---|---|---|
| `motion://docs/react/react-use-scroll` | — | `useScroll` + element targeting. Drives the reading spine (INVENTION 2). |
| `motion://examples/react/scroll-linked-with-spring` | A | scroll progress smoothed through `useSpring` — the spine should not jitter on a trackpad. |
| `motion://examples/react/scroll-container` | C | scroll-linked against **a specific element's** scroll position, which is what a document column needs rather than the window. Grade C is noted: it is the pattern, not the implementation, that is taken. |
| `motion://docs/react/react-scroll-animations` | — | the scroll chapter. |
| `motion://docs/react/react-animate-number` · `motion://examples/react/number-trend` | A | `AnimateNumber` with `trend={1}` — forced upward, because a contract version never goes down. Already a live dependency, wrapped as `SpringNum` in `draw.tsx:92`. Props verified against the installed `node_modules/motion-plus/dist/react-entry.d.ts`. |
| `motion://examples/react/modal-shared-layout` | B | `layoutId` shared-element between a grid item and an expanded view — the mechanism for the slot mark travelling to its row in the right panel (SIGNATURE). |
| `motion://examples/react/exit-animation` | S | already cited and correctly implemented at `ClerkDoc.tsx:10–16`. Re-used so an accepted change **leaves** and a voided signature **strikes out**. |
| `motion://ui/react/stats-live-panel` | — | Motion UI section carrying **a path-drawn sparkline** — the one readable source in the catalogue for a line drawn end to end, which the seam needs. ⚑ **This is a `npx shadcn@latest add` install and a tab agent may not run it** — named here for the co-ordinating pass. |
| `motion://docs/react/react-animate-view` | — | `AnimateView`, already imported at `src/components/PageIn.tsx:4`. Replaces `.arrive` on tab switch (B15) with a cross-fade *between* views instead of a re-entrance. |
| `motion://examples/react/text-scroll-word-reveal` | S | **SURVEYED AND REJECTED.** Words that brighten across a scroll range would render the contract at its animation start value — §④ rule 1 and standing rule 1, and this tab already fails that on load. The idea survives inverted in INVENTION 2: **the scroll drives a marginal rule; it never touches the text.** |
| `motion://docs/react/react-scramble-text` | A | **SURVEYED AND REJECTED**, again. A hash that churns on hover makes a permanent value look unstable, on the surface whose argument is that it is permanent. Recorded so round four does not re-propose it. |
| `motion://examples/react/parallax` · `motion://ui/react/parallax-layers` | A | **REJECTED.** Depth is not a thing a contract has. |

---

## SIGNATURE

> # THE SLOT SEAM — a hairline that runs from a word in the contract to the row it was copied from.

Every value the Clerk substituted is set in the document under a **1px underline in the tab's
steel — not a highlight block** (19–86's rule, used as an annotation instead of a divider), with the
slot's token set in 9px mono in the 3.5ch gutter beneath it. Hovering or focusing the word does
three things at once:

1. the underline thickens 1px → 2px and the gutter token goes to full ink;
2. the matching row in the right-hand slot panel **arrives as the same object**
   (`layoutId={`slot-${k}`}`, `motion://examples/react/modal-shared-layout`);
3. a hairline is **drawn** across the gutter between the two — `pathLength` on an SVG line, the
   mechanism `SYSTEM-9.md` §④ already names for "a line drawn end to end" and the one
   `motion://ui/react/stats-live-panel` carries real source for — labelled on the line itself in
   10px mono with the source string: `bricks.title`, `consideration.gbp — summed`.

**And the marking happens during substitution, not after it** — which is the whole of B7's fix and
the reason the seam can be trusted:

```tsx
/* A mark is PROOF OF A SLOT and never a coincidence of wording. Clause 10's
   literal "England and Wales" is form text and stays unmarked; clause 4's
   {{jurisdiction}} is a copy of a column and is marked. That distinction is
   this tab's entire licence to exist, and today the document gets it wrong
   in five places out of nine. */
function fillMarked(body: string, slots: Contract["slots"]) {
  const parts: React.ReactNode[] = []; let last = 0;
  for (const m of body.matchAll(/\{\{(\w+)\}\}/g)) {
    const k = m[1], slot = slots[k];
    if (m.index! > last) parts.push(body.slice(last, m.index));
    parts.push(slot
      ? <SlotSeam key={m.index} token={k} value={slot.value} source={slot.source} />
      : <span key={m.index} className="fig" style={{ color: "var(--color-disputed-deep)" }}>{m[0]}</span>);
    last = m.index! + m[0].length;
  }
  parts.push(body.slice(last));
  return parts;
}
```

An unfilled `{{slot}}` now renders in `--color-disputed-deep` instead of silently reading as
literal text — a refusal that states what is missing.

**Why this and nothing else.** The tab's licence is that it is *not practising law*, and the proof
is that every word is either a solicitor's or a copy of a row. A block highlight — what is there
now — says *"this is important"*, which is a thing any document tool says. A seam says **where it
came from**, which is the only claim the Clerk is allowed to make. Nowhere else in this product does
a word point at a column, so it is unmistakably this tab from across a room.

**At rest it is finished.** The underline, the gutter token and the right-hand row all render at
full value in the served markup. The seam line is the only drawn thing and it is drawn in response
to a pointer or a focus, never on load. Under `prefers-reduced-motion` it appears at full length
instantly — `globals.css:212` already collapses every animation to 0.01ms, verified on the rendered
page (`rise 1e-05s`).

**Count is bounded.** Eight slots, one seam at a time, one pointer.

---

## TWO INVENTIONS

### 1 · VISUAL / MOTION — **the version stamp, and it is the only figure on this tab that moves**

**Bound to:** `version` changing, which after P1 happens for exactly one reason — a tracked change
was accepted. Nothing else on this surface animates a number, and today nothing does at all
(`SpringNum` is imported and never called, B18).

```tsx
import { AnimateNumber } from "motion-plus/react";
/* motion://docs/react/react-animate-number + motion://examples/react/number-trend.
   trend={1} forces the digits upward: a contract version never goes down. */
<span className="fig" style={{ fontSize: 13, fontWeight: 700, color: hue.deep }}>
  VERSION <AnimateNumber trend={1} transition={t("lively")}>{version}</AnimateNumber>
  {" · "}{contract.path.toUpperCase()} PATH
</span>
```

`lively` is the one token in `motion.theme.ts` allowed to overshoot and its own comment reserves it
for *"a figure the record moved"*. A version bump is precisely that and nothing else on this tab
qualifies. **Off the same state change**, the two green signature rows strike through and go to
`--color-mute-deep` using the `exit-animation` pattern already in the file, because accepting a
change genuinely voids them. **The motion is not reversible in meaning:** version up, signatures
out. Reversed it would be a lie, which is §④ rule 2's actual test.

**Reverse it by:** `Reject` does not touch the version and does not touch the signatures — it plays
only the row's own exit at `ui`. Somebody who rejects sees nothing move, which is correct: nothing
moved.

**Count is bounded:** one number, one pair of rows, one event. It cannot scale with data.

### 2 · FUNCTIONAL — **the reading spine, which is the sign gate's evidence**

`page.tsx:65` says *"You must read the contract before signing it."* `ClerkDoc.tsx:141` says
*"Read the contract before you sign."* **Measured: the button is enabled before a pixel has been
scrolled.** The product states a rule twice and enforces it nowhere, on the one surface where
saying-and-not-doing is the whole risk.

So: a **1px rule in the 3.5ch gutter running the full height of the document**, in `--color-line`.
A second rule in `hue.solid` fills down it, driven by `useScroll` against the document container —
`motion://docs/react/react-use-scroll`, smoothed with `useSpring` per
`motion://examples/react/scroll-linked-with-spring`, targeted at the element rather than the window
per `motion://examples/react/scroll-container`. Each clause number in the gutter goes from
`--color-ink-3` to `--color-ink` as the fill passes it. `read` becomes true when the fill reaches
clause 11.

```tsx
const docRef = React.useRef<HTMLDivElement>(null);
const { scrollYProgress } = useScroll({ target: docRef, offset: ["start 0.8", "end 0.9"] });
const fill = useSpring(scrollYProgress, { stiffness: 380, damping: 38 });   /* = t("ui") */
React.useEffect(() => scrollYProgress.on("change", (v) => { if (v > 0.98) setRead(true); }),
  [scrollYProgress]);
```

**It is a one-way latch** — once `read` is true it never goes back, so the gate cannot punish
somebody for scrolling up to re-read clause 4. And it is not a dark pattern in disguise: the
button's own label says where you are (`You have read 62% of it`) and the gutter shows you, so the
requirement is legible rather than mysterious. Wealthsimple's checkbox (`5de90c91`) is an
*assertion*; the spine is a *measurement*; keeping both is the honest combination, and the asserted
half is the half that names the IP and the hash.

**At rest:** the grey rule and every clause number render at full value in the served markup. The
fill is a *second* element that starts at `scaleY(0)` and covers nothing. Nothing is hidden and
nothing is gated on an observer — the contract is complete and legible before the first scroll
event, which is the standing rule this tab currently fails on load (B15).

**Reverse it by:** a member arriving at a version they have *already* signed gets `read` seeded
true and the gate does not re-arm. And `Silence the Clerk`, once it does something (B14), hides the
gutter `?` glyphs but **never the spine** — you may silence the commentary, you may not silence the
requirement to read.

**Follow the chain:** `read` is per-version. Accepting a tracked change bumps the version
(INVENTION 1), which resets `read` to false and the fill to zero, because you have not read *this*
document. The two inventions are one mechanism seen from both ends.

---

## PROPOSED — shared, for the co-ordinating pass

**S1 · `src/components/ActBtn.tsx` needs `onCommit`, and this is bigger than the Clerk.**
`ActBtn` is the product's answer to seventeen dead controls and it cannot change anything outside
its own subtree. Every caller that uses it for an act with a consequence is currently shipping a
sentence instead of the act. Two of them are on this tab and both make a **false factual claim about
the record**. One optional prop fixes it everywhere: `onCommit?: (note?: string) => void`, called
from `commit()`. ⛔ **Until it lands, the `done` strings must be rewritten to claim only what
happens** — "Accepted" rather than "Accepted — the version moved and the signatures are cleared".
**A control that lies is worse than a control that does nothing, and walk rule 13 cannot see it.**

**S2 · Walk rule 13 should grow a sibling: rule 18, a control whose `done` string names a state
change that the surface does not make.** Mechanically: any `ActBtn` whose `done` contains a verb of
record (`moved`, `cleared`, `posted`, `issued`, `voided`, `incremented`) and which has no
`onCommit`. Two live instances on this tab; the same grep will find the others.

**S3 · `--color-ink-4` is being used as text.** `globals.css:34` says in capitals that it never
should be. Twelve instances on this tab at 1.81:1. Proposal: `walk` gains a rule that fails any text
node computing to `#b8b1bd`, because the comment has not held.

**S4 · Confirm green as a general accent.** `ClerkDoc.tsx:395` spends `--color-verified` on "this
category gives a right to the issuer". §② says it means one thing. Worth a product-wide grep before
round four — if the Clerk drifted here, others will have.

**S5 · `--r-hair: 2px` or `0`, decided once.** `prim.tsx:59` (`StateMark`'s bar) and
`page.tsx:171` (`KV`'s bar) both hardcode `borderRadius: 2` for a 3×10–12 rule. `--r-xs` would
round a 3px-wide mark into a lozenge. The Clerk will not diverge unilaterally. The Differences
`Side` marker (B8) is a third caller for whatever is decided.

**S6 · `--measure-doc: 66ch`, `--measure-ui: 62ch`, `--measure-note: 46ch`.** Five hardcoded
measures exist today — `Refusal` 72ch (`prim.tsx:256`), `H`'s sub 62ch (`:241`), `Empty` 46ch
(`:267`), the Clerk's disclaimer 80ch (`page.tsx:64`), the intake question 54ch
(`ClerkDoc.tsx:352`) — and the clause body, the longest prose in the product, has **no cap at all**
(measured 82ch). Five magic numbers, no rule.

**S7 · `src/app/globals.css:289` — `.arrive` must not be applied to a content block.**
`backwards` fill means the first painted frame is the start value; measured here on 3154px of
binding text for two frames. Proposal: document `.arrive` as *arriving chrome only*, and give
`walk`'s at-rest rule a size threshold — any `.arrive` element over ~600px tall fails.

**S8 · `src/lib/content.ts:727` — the blocking check ships passing.** It is seed data shared with
`/workroom` and `/premium` so it is not the Clerk's to change; the Clerk's request is that **at
least one contract in `CONTRACTS[]` carries a genuinely failing blocking check**, because a
mechanism nobody can observe has not been built. Related: `content.ts:693–700` makes **all six**
intake questions disqualifying, so the Intake tab has one reachable outcome (B9).

**S9 · The credits control does not render at 390 on this tab** — measured `0×0`, second width,
third round. Named because `BRIEF-9.md` §Lens 1 makes it a standing test and the round-one fix pass
addressed the desktop case only.

**S10 · Motion UI section to install for the co-ordinating pass:**
`npx shadcn@latest add @motion/stats-live-panel` — wanted **only** for its path-drawn line, which
the seam needs and which is the one readable source for `pathLength` in the catalogue. It must be
restyled to Pantara's palette, radii and three faces the moment it lands, and its stats content is
not wanted.
