# clerk — round 2

Route `/clerk` · `/clerk?preview=1`. Files owned: `src/app/clerk/page.tsx` (185 lines),
`src/components/ClerkDoc.tsx` (385 lines). Read at 1440×900 and 390×844 against the running
dev server on 3300, via Playwright, with a fresh page load per tab.

⛔ **HEADLINE: two of the four tabs on this surface are dead.** The Differences tab throws a
runtime error and replaces the whole route with the Next.js error overlay, at both viewports.
The Intake tab throws the moment you answer Yes to any disqualifying question. Those two tabs
hold *tracked changes*, *the differences panel* and *the disqualifier that names its door* —
three of the seven things the Clerk exists to do. None of them can be reached today.

---

## MEASURED

**Page geometry**

| | 1440×900 | 390×844 |
|---|---|---|
| document tab, full page height | 3530px | 6253px |
| checks tab | 2444px | 3670px |
| intake tab | 2347px | 3565px |
| differences tab | **900px (crash overlay)** | **844px (crash overlay)** |
| Doorway room height | 816px = **23% of the page** | 842px = 13% |
| Sign button depth from top of document | 2807px = **80% of the page** | 3604px = 58% |
| body scrollWidth vs innerWidth | 1440 / 1440 (no h-overflow) | 390 / 390 (no h-overflow) |

**Typographic measure of the contract itself** (`<p>` of every clause, measured in real `ch`
against the rendered font):

- 1440: **720px = 80ch** at 14px / line-height 23.1px (1.65). Target for continuous legal prose
  is 60–70ch. `prim.tsx`'s own `Refusal` already caps at `72ch` (`prim.tsx:256`) — the document
  is set wider than the component whose whole job is one short sentence.
- 390: **314px = 35ch**. A clause becomes a ladder.

**Face census across the whole surface** (computed `font-family`, first family only):
`inter` ×357 · `jbmono` ×32 · `archivo` **×1**. The display face appears exactly once, on the
Doorway h1 (74px / 800 / lh 65.12px / tracking −2.96px). Below the hero there is no display
type at all — a document tab with one typographic register.

**Radius census inside `main`** — five platform tokens plus two that are not tokens:

| radius | count | what it is | verdict |
|---|---|---|---|
| 40px | 1 | the Doorway room | `--r-room` ✓ |
| 20px | 11 | Panels | `--r-card` ✓ |
| 14px | 17 | wells, rows, slots | `--r-sm` ✓ |
| 10px | 5 | small marks | `--r-xs` ✓ |
| 9999px | 9 | chips, sign button | `--r-pill` ✓ |
| **5px** | **5** | the `<mark>` slot highlight, `ClerkDoc.tsx:104` | ⛔ not a token |
| **2px** | **6** | the `KV` colour bar, `page.tsx:171` | ⛔ not a token |

**Console** — one page error, reproduced on every load of the Differences tab:
`Btn "Accept" has no href, no onClick and is not a submit — it would render as a control that
does nothing.` Thrown at `prim.tsx:186`, from `ClerkDoc.tsx:303`.

### ⚑ CONTRAST TABLE — required by the brief

Measured with a real compositing walk (ancestor background stack, alpha-over, inherited
`opacity` folded in), over every element with direct text on all four tabs at both viewports.

**Under 3:1 — these are the failures round one flagged.**

| ratio | size/weight | fg | bg | where | sample |
|---|---|---|---|---|---|
| **1.91** | 12px / 600 | `#f0a020` `--color-delivered` | `#fdf0db` delivered.room | `page.tsx:63` — the disclaimer Panel's Label. Visible on document + checks | "Read this before you sign anything" |
| **2.15** | 13px / 800 | `#ffffff` | `#f0a020` delivered.solid | `ClerkDoc.tsx:246` — the flagged-check badge | "!" |
| **2.20** | 12.5px / 400 | `#8b8291` `--color-ink-3` @ 0.72 | `#f2eeea` sunk | `page.tsx:105` — `opacity: dead ? 0.72 : 1` on the expired form row | "R. Ashby-Hale, Meridian Counsel LLP · England and Wales · expires 25 Aug 2026" |

Row 1 is the exact `solid`-on-`room` fault `SYSTEM-9.md` §② names, on the one panel whose job
is to be read before anything else on the page. Row 3 is a dimming that turns a passing colour
into a failing one — `--color-ink-3` on `--color-sunk` is 3.19:1 undimmed and 2.20:1 at 0.72.

**3:1 to 4.5:1 — not flagged by the brief's threshold, but every one is body text that needs
4.5:1 under WCAG AA. Reported because the sign button is in it.**

| ratio | size/weight | fg on bg | where | sample |
|---|---|---|---|---|
| 3.19 | 11–12.5px / 400–600 | `#8b8291` on `#f2eeea` | **13 instances**: every slot's `source` line, `ClerkDoc.tsx:188`; the Provenance label and hash, `:215–218`; the form-library meta, `page.tsx:112` | "bricks.title", "sha256:3f9c2b81…" |
| 3.24 | 11px / 400 | `#8b8291` on `#ddf6ea` verified.room | `ClerkDoc.tsx:148` — the existing signature's timestamp + hash | "11 Sep 2026 · sha256:3f9c…a10b" |
| **3.31** | **16px / 600** | `#ffffff` on `#ff4d2e` `--color-brand` | `ClerkDoc.tsx:164` — **the sign button**, the primary act of the tab. 16px/600 is not WCAG "large text" (needs 18.66px bold), so it needs 4.5:1 | "Sign version 3" |
| 3.68 | 11–13px / 400–600 | `#8b8291` on `#ffffff` | `ClerkDoc.tsx:86` the "no solicitor has read this deal" line; `:168` the binding statement; `:179` the slots panel Label; `:202` the brick code; the `£`/`k` affixes inside `Money` (`prim.tsx:28–30`) | "A signature binds the version it was made on." |
| 4.18 | 11px / 600 | `#5f7392` clerk `hue.solid` on `#f2eeea` | `ClerkDoc.tsx:186` — the slot token | "{{brick_title}}" |

⚑ The 3.19 band is the single largest failure by count and it lands on **exactly the strings
this tab exists to prove**: the source column of every slot, and the document hash. The Clerk's
whole argument is "every slot names the row it was filled from" and that naming is set in the
weakest ink on the surface.

**Interaction facts measured, not inferred**

- `Sign version 3` renders **enabled**. `blocking.passed === true` in the seed
  (`content.ts:727`), so `disabled={!!blocking && !blocking.passed}` is always false. The
  blocked copy at `ClerkDoc.tsx:165` is unreachable. **You cannot try to sign with a blocking
  check unresolved, because the surface has no such state.**
- Clicking sign flips to the signed panel. Nothing else on the page changes: the Doorway still
  reads "3 versions of this document", the Checks chip still reads "1", no new row appears
  anywhere. The chain stops at a local `useState`.
- `Why is this here?` works (the disclosure opens, correct at rest, exit-animated). It is
  **96px × 18px** with `padding: 0` and no `min-height`, and it appears **11 times**. At 390 it
  wraps to two lines beside a two-line heading. Focus ring is present and correct (3px
  `#ff4d2e`).
- `Silence the Clerk` toggles and **does nothing**. `silenced` is written at `ClerkDoc.tsx:48`
  and read nowhere; page height before and after is 3530px both times.
- Two of the Doorway's three "ways" resolve to the **same anchor** `#document`; the third
  (`What changed, and who signed`) resolves to `#history`, which is the three-panel row about
  the form library, the two paths and retention — not the version history and not the
  signatures. All three measured from the DOM.
- The three bottom panels are grid-stretched to a uniform **516px** at 1440. Their natural
  heights (measured at 390) are 556 / 319 / 271. Cards two and three carry roughly **200px and
  245px of dead white** at 1440. Visible in the screenshot as two half-empty cards.
- The credits control is **not covered** on this tab at 1440 (rect x=6 y=707 72×62,
  `elementFromPoint` returns its own child). At 390 it is **not rendered at all** — the rail
  collapses and the balance is unreachable from the Clerk on mobile.

---

## BROKEN

**B1 · The Differences tab crashes the entire route.** `src/components/ClerkDoc.tsx:303`

```tsx
<Btn size="sm" tone="brand">Accept</Btn><Btn size="sm">Reject</Btn>
```

Neither has `href`, `onClick` or `type="submit"`, so `prim.tsx:185–187` throws in development.
The throw propagates out of `ClerkDoc` and Next replaces the page with the error overlay.
**Repro:** load `/clerk?preview=1`, click `Differences`. Both 1440 and 390. This is the tab
that holds the differences panel *and* tracked changes — the brief's "try a tracked change" is
not possible.

**B2 · The intake disqualifier crashes the route.** `src/components/ClerkDoc.tsx:346`

```tsx
<Btn tone="brand">Post it as a job for a solicitor</Btn>
```

Same fault, deferred until `disqualified` is true. **Repro:** `Intake` tab → click `Yes` on any
question → page dies. So "intake disqualifiers that name their door" renders the refusal for
zero frames. The Intake tab looks healthy only because the button is behind a condition.

**B3 · The money in the contract is never marked, because of a regex bug.**
`src/components/ClerkDoc.tsx:102–103`

```tsx
{fill(cl.body).split(/(\b(?:£[\d,]+|14 days|30 days|England and Wales)\b)/).map(...)}
```

`\b` before `£` cannot match: `£` is a non-word character and the character before it in
"pay £43,800 in" is a space, so there is no word boundary. Verified by running the exact regex
over the exact clause bodies — clause 3 returns zero marks. **The one figure the blocking check
is about (`figure-agreement`: "£43,800 in clause 3 matches the sum of the consideration rows")
is the one figure the document does not highlight.**

**B4 · The highlight lies about provenance, which is the tab's one constraint.**
Same lines. The mark list is four hardcoded literals, not the slot table. Consequence, verified
on the rendered page:

| clause | text | is it a slot? | is it marked? |
|---|---|---|---|
| c4 | England and Wales | yes — `{{jurisdiction}}` | marked |
| c10 | England and Wales | **no — literal in the signed form** | **marked identically** |
| c3 | £43,800 | yes — `{{consideration_total}}` | not marked (B3) |
| c1 | State pruning under the new spec / PR-0122 | yes — `{{brick_title}}`, `{{brick_code}}` | not marked |
| c8 | the fees paid in the twelve months preceding the claim | yes — `{{liability_cap}}` | not marked |

**Five of eight slots are invisible in the document, and one non-slot is dressed as a slot.**
The right-hand panel claims "Each slot is a fixed value or a copy of a named column"
(`ClerkDoc.tsx:181`) while the document beside it cannot tell you which words those are. This
is the difference between a document tool and an unlicensed practice, rendered wrong.

**B5 · A blocking check that never blocks.** `src/lib/content.ts:727` — the only `blocking:
true` check ships `passed: true`, and the only failing check is non-blocking *and* its own
detail says "this is a notice, not a fault". So the surface simultaneously badges the Checks
chip with a red-ish count of `1`, paints the row amber, prints "flagged 1" in the StackBar
legend, and tells you in the body that nothing is wrong. **The count contradicts the sentence
underneath it** — the same class of fault round one recorded as §AA4.

**B6 · Nine props threaded in and dropped.** All verified by grep over `ClerkDoc.tsx`:

| prop | passed from | rendered |
|---|---|---|
| `otherParty` | `page.tsx:98` (with a `MEMBER_BY_HANDLE` lookup) | never |
| `brick.issuer`, `brick.holder` | `page.tsx:96–97` | never — **the contract never names its two parties**, yet the differences panel has columns headed "issuer" and "holder" |
| `signatures[].ip` | `page.tsx:95` | never — the one fact that makes a signature evidential |
| `form.scope` | `page.tsx:94` | never — and it is the sentence "Not for consumers, land, litigation, personal data processing or subcontracting", which is *literally the six intake questions* |
| `form.jurisdiction`, `form.expiry` | `page.tsx:94` | never |
| `contract.retentionDays`, `contract.id` | `page.tsx:88` | never |
| `changes[].by`, `changes[].at` | `page.tsx:89` | never — a tracked change with no author and no time |

**B7 · Two ways, one door.** `src/app/clerk/page.tsx:55–57`. `The form in use` and `Read the
document` both `href="#document"`. `What changed, and who signed` goes to `#history`, which is
retention policy and the form library — the version history and the tracked changes are inside
the Differences tab, which has no anchor and no URL. A way that names a thing and lands
somewhere else is worse than no way.

**B8 · `The form in use · 2 · signed off by a solicitor`** (`page.tsx:55`). Three forms are
signed off by a named solicitor; two are inside their review date. The Doorway's `state` row
gets this right ("of 3 still inside their review date", `:48`) and the `ways` row beneath it
gets it wrong with the same number. Two labels, one figure, two meanings, eight pixels apart.

**B9 · `Silence the Clerk` is a control that does nothing.** `ClerkDoc.tsx:48`, `:72`. Walk
rule 13's own words. It escapes the `Btn` guard only because it is a raw `<input
type="checkbox">`.

**B10 · Contrast.** Three elements under 3:1 and sixteen under 4.5:1, tabled above. The sign
button at 3.31:1 and the thirteen slot-source lines at 3.19:1 are the two that matter.

**B11 · Two off-token radii.** `5px` on the `<mark>` (`ClerkDoc.tsx:104`) ×5, `2px` on the `KV`
bar (`page.tsx:171`) ×6. Reported per `SYSTEM-9.md` §②'s standing request.

**B12 · An 18px-tall control, eleven times.** `ClerkDoc.tsx:96–99`. No padding, no
`min-height`, 96px × 18px. Under the 44px touch minimum at 390 by a factor of 2.4.

**B13 · Dead code in `src/app/clerk/page.tsx`.** `Fig` (`:178–185`) is defined and never
called; `SpringNum` is imported only for it, so **the tab imports the product's number
primitive and animates no number**. `Link` (`:1`), `StackBar`, `H`, `Refusal`, `Seal`,
`MemberName`, `DomainMark`, `Money`, `DOMAIN_HUE` and `date` are all imported and unused.
`ClerkDoc.tsx` imports `SpringNum` and `DOMAIN_HUE` unused too.

**B14 · No URL state.** `tab` is `React.useState` (`ClerkDoc.tsx:46`). The Checks tab cannot be
linked to, the back button does not undo a tab change, and a reload always lands on Document.
On a surface whose job is a shared artifact between two parties, "look at check four" is not a
sendable sentence.

**B15 · The whole document re-fades on every chip press.** `ClerkDoc.tsx:78` wraps all 1694px
of contract in `className="arrive"` keyed on `tab`, so a 400ms `rise` (opacity 0 → 1,
translateY 8px) replays over the contract text every time you touch a filter. It reads
identically reversed, which `SYSTEM-9.md` §④ rule 2 calls decoration — and the one object on
this platform that should never flicker is the binding one.

---

## PROPOSED

### The reference lock, taken first

**Primary — 19–86 (`7a8c99db-5ce7-4fa4-b491-8f1fcac18991`), and it is chosen precisely because
it is the furthest thing in the corpus from what Pantara looks like** (`BRIEF-4.md` §T).
Pantara is rounded coloured rooms, no borders, no rules, cards inside cards. 19–86 is *"crisp
1px horizontal rules, tight tabular alignment, a full-width list structure that creates a
technical, document-like rhythm… small dot markers and thin dividers… content structured
primarily in tabular or list formats with clear dividers for organization."*

**Take:** the rule as the structural device instead of the card, the tabular row rhythm, and
its treatment of an oversized figure *with the same typographic precision as body text*.
**Do not take:** its 0px radius, its black, its monochrome, its `store_norske_ja_light`.
`SYSTEM-9.md` §② is not negotiable and 0px does not exist here.

The synthesis, in one line: **a contract is a numbered register, not a stack of cards.** That
is also the answer to §③ dimension 3 — density is how this tab says what it is for, and no
other surface on the platform is allowed to be this dense.

**Secondary, each with one bounded job:**
- **Manus terms `a16a80bf-6cd5-4a36-a326-57f4255d61f3`** (image opened) owns **where the
  disclaimer lives**: a shaded notice box *inside the document's own single column*, near the
  top, in the reading flow — not a separate card floating above it. It also owns **hierarchical
  clause numbering** (1, 1.1, 1.2, 2, 2.1) in one narrow reading column.
- **DocuSign `5a07bc9f-6ade-4193-aa49-5bbd66e85278`** (image opened) owns **the page as an
  object and the persistent action bar**: a sheet with a visible edge, a footer strip carrying
  the file identity on the left and `2 of 6` on the right, a `~ p. 2 of 6 ~` mark inside the
  page, and `BACK / SEND` anchored bottom-right at all times.
- **Scape agreement review `a5d84c1f-4c63-4aa6-8915-1c0571cb7991`** (image opened) owns **the
  particulars block and the sign gate**: a ruled label/value register of the deal's own facts
  before the document (Address / Tenancy Reference / Period, then a three-column charges table
  under a hairline), a bordered notice that states *"This is recorded time-stamped action,
  recording your IP address, date and time of your acceptance"*, and then a **checkbox
  acknowledgement that gates the sign button**.

---

### P1 · Fix the two crashes. Both buttons get the functionality they were pretending to have.

`ClerkDoc.tsx:303` — accept/reject a tracked change is a real state change, and following the
chain (`BRIEF-9.md` §Lens 4) it must bump the version, because a signature binds one version.

```tsx
const [changes, setChanges] = React.useState(contract.changes);
const [version, setVersion] = React.useState(contract.version);

const decide = (id: string, state: "accepted" | "rejected") => {
  setChanges((cs) => cs.map((c) => (c.id === id ? { ...c, state } : c)));
  if (state === "accepted") { setVersion((v) => v + 1); setSigned(false); setRead(false); }
};
```

```tsx
{ch.state === "open" && (
  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
    <Btn size="sm" tone="brand" onClick={() => decide(ch.id, "accepted")}>Accept — this makes version {version + 1}</Btn>
    <Btn size="sm" onClick={() => decide(ch.id, "rejected")}>Reject</Btn>
    <span style={{ fontSize: 12, color: "var(--color-ink-2)" }}>
      Accepting voids the signatures on version {version}. Both of you sign again.
    </span>
  </div>
)}
```

That last sentence is the mechanism, not a benefit (`SYSTEM-9.md` §⑤ rule 2), and it is true —
`ClerkDoc.tsx:169` already claims "A signature binds the version it was made on" and then never
demonstrates it. Accepting a change is the demonstration.

`ClerkDoc.tsx:346` — the disqualifier's door is a real route. `/market` issues jobs; the Clerk
should hand the refusal to it with the domain pre-set:

```tsx
<Btn tone="brand" href={`/make?t=accept&from=clerk&domain=LE&why=${encodeURIComponent(firstDisqualifier)}`}>
  Post it as a job for a solicitor
</Btn>
```

⚑ **Also add `changes[].by` and `changes[].at`**, which are already in the props and dropped
(B6). A tracked change with no author is not tracked.

### P2 · Make the slot marks true, and make them the tab's signature object. (See SIGNATURE.)

Replace the literal regex at `ClerkDoc.tsx:102–105` with a fill that marks **only what it
actually substituted**, by doing the marking during substitution rather than after it:

```tsx
/* Marking happens DURING substitution, so a mark is proof of a slot and never a
   coincidence of wording. Clause 10's literal "England and Wales" is form text
   and stays unmarked; clause 4's {{jurisdiction}} is a copy of a column and is
   marked. That distinction is the whole of this tab's licence. */
function fillMarked(body: string, slots: Contract["slots"], onOpen: (k: string) => void) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const m of body.matchAll(/\{\{(\w+)\}\}/g)) {
    const k = m[1], slot = slots[k];
    if (m.index! > last) parts.push(body.slice(last, m.index));
    parts.push(
      slot
        ? <SlotMark key={m.index} token={k} value={slot.value} source={slot.source} onOpen={onOpen} />
        : <span key={m.index} className="fig" style={{ color: "var(--color-disputed-deep)" }}>{m[0]}</span>
    );
    last = m.index! + m[0].length;
  }
  parts.push(body.slice(last));
  return parts;
}
```

An unfilled `{{slot}}` now renders in `--color-disputed-deep` instead of silently reading as
literal text — a refusal that states what is missing (`SYSTEM-9.md` §⑤ rule 4).

### P3 · The register. Rebuild the document panel from 19–86's row rhythm.

19–86's row spec, taken verbatim from the style's component table: *"paddingTop: 5px,
paddingBottom: 8px, and a border-bottom of 1px solid"*; header cell *"paddingBottom: 12px and a
border-bottom of 1px"*. Expressed in Pantara's tokens — its ink, its `--color-line`, its
`--r-sm` on the outer container so the radius grammar survives:

```tsx
/* COMPOSITION SOURCE · refero style 7a8c99db (19–86). The rule is the structure;
   there is no card inside the card. Radius, colour and type are Pantara's.      */
const row: React.CSSProperties = {
  display: "grid", gridTemplateColumns: "3.5ch minmax(0,1fr)", gap: 18,
  paddingTop: 5, paddingBottom: 8, borderBottom: "1px solid var(--color-line)",
};
const head: React.CSSProperties = { paddingBottom: 12, borderBottom: "1px solid var(--color-ink)" };
```

- The clause number moves into its own **3.5ch gutter column**, left of the rule — which is how
  a real instrument is numbered and is also what makes 1.1/1.2 sub-clauses possible without
  indentation hacks.
- Clause body measure capped at **66ch** (`maxWidth: "66ch"`), down from the measured 80ch.
- The eleven `Why is this here?` buttons collapse into **one marginal glyph per clause** in the
  gutter — a 22×22 hit area carrying `?`, `aria-label={`Why is clause ${i+1} here?`}` — which
  kills B12's 18px target and stops eleven identical steel links running down the right edge.
- The three stretched bottom panels (B-measured, 200–245px of dead white) become **three
  register blocks under one hairline**, `alignItems: "start"` on the grid so nothing stretches:
  `gridTemplateColumns: "repeat(auto-fit, minmax(320px,1fr))", alignItems: "start"`.

### P4 · The particulars block, from Scape. Put the parties in the contract.

Above clause 1, inside the document's own column, a ruled label/value register — and it is
built entirely from props that are already being passed and thrown away (B6):

```tsx
const PARTICULARS: [string, React.ReactNode][] = [
  ["Form",            `${form.name} · ${form.id}`],
  ["Signed off by",   `${form.solicitor}, ${form.firm}`],
  ["Jurisdiction",    form.jurisdiction],
  ["Form review expires", form.expiry],
  ["Scope of this form", form.scope],
  ["Customer",        brick.issuer],
  ["Supplier",        brick.holder],
  ["Reference",       <span className="fig">{brick.code}</span>],
  ["Consideration",   <Money gbp={brick.total} size={15} />],
  ["Version",         `${version} · ${contract.path} path`],
];
```

`form.scope` in particular is the sentence *"Not for consumers, land, litigation, personal data
processing or subcontracting"* — it is the reason all six intake questions exist, and printing
it here makes the Intake tab self-explanatory instead of six questions from nowhere.

### P5 · The sign gate. Scape's acknowledgement, made honest by the reading rule.

Replace `ClerkDoc.tsx:163–170`:

```tsx
const blocked = !!blocking && !blocking.passed;
const canSign = !blocked && read && ack;

<label style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "14px 16px",
                borderRadius: "var(--r-sm)", background: "var(--color-sunk)", cursor: "pointer" }}>
  <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)}
         style={{ accentColor: hue.solid, marginTop: 2, width: 18, height: 18 }} />
  <span style={{ fontSize: 13.5, lineHeight: 1.5 }}>
    I have read version {version} of this contract. I understand it is machine generated from a
    form signed by {form.solicitor}, that no solicitor has read this deal, and that Pantara is
    not a law firm. Signing records my identity, the time, my IP address and the hash of this
    version.
  </span>
</label>

<Btn tone="brand" size="lg" full disabled={!canSign} onClick={sign}>
  {blocked  ? `Blocked — ${blocking!.name.toLowerCase()}`
   : !read  ? `You have read ${Math.round(readPct * 100)}% of it`
   : !ack   ? "Tick the box above to sign"
   :          `Sign version ${version}`}
</Btn>
```

The refusal now states what is missing in all three cases, which is §⑤ rule 4. And `s.ip`
stops being a dead prop: the existing signature row at `:144` gains
`<span className="fig">{s.ip}</span>` beside the timestamp, because an IP is what makes the
row evidence rather than a claim.

**Make the blocking state reachable.** `content.ts:727` ships the only blocking check passing,
so nobody — including the founder — can ever see the mechanism the tab is built around. Queued
for the co-ordinating pass, not changed here: either flip `figure-agreement` to `passed: false`
with a real disagreement in the detail, or add a second contract to `CONTRACTS[]` with one, and
let the Clerk open on the job that has the problem.

### P6 · The sticky execution bar, from DocuSign.

The sign button sits at 80% page depth (2807px). DocuSign anchors `SEND` bottom-right for the
whole session. Pantara's version, in Pantara's tokens, appearing only once the document has
been scrolled past its first screen so it is never a floating bar over an empty page:

```tsx
<motion.div
  initial={false}
  animate={{ y: showBar ? 0 : 96 }}
  transition={t("ui")}                       /* motion.theme.ts, by name */
  style={{
    position: "sticky", bottom: 16, zIndex: 3, marginTop: 8,
    display: "flex", gap: 14, alignItems: "center", justifyContent: "space-between",
    padding: "10px 14px 10px 18px", borderRadius: "var(--r-pill)",
    background: "var(--color-ink)", color: "var(--color-paper)",
  }}>
  <span style={{ display: "inline-flex", gap: 14, alignItems: "center", fontSize: 13 }}>
    <span className="fig">v{version}</span>
    <span>clause {currentClause} of {form.clauses.length}</span>
    <span className="fig">{contract.hash.slice(7, 19)}…</span>
  </span>
  <Btn tone="brand" size="sm" disabled={!canSign} onClick={sign}>…</Btn>
</motion.div>
```

`position: sticky` rather than `fixed` keeps it inside the document column and out of the
rail's way at 390 — and it carries the version, the clause you are on and the hash, so the
three facts that bind a signature travel with the button that makes one.

### P7 · Contrast fixes — all token swaps, none of them new colour.

| file:line | now | change to |
|---|---|---|
| `page.tsx:63` | `tone="var(--color-delivered)"` (1.91:1) | `tone="var(--color-delivered-deep)"` → **7.0:1**. The token already exists at `globals.css:50` |
| `ClerkDoc.tsx:246` | `background: STATE_HUE.delivered.solid, color: "#fff"` (2.15:1) | `background: STATE_HUE.delivered.deep, color: "#fff"` → 6.0:1 |
| `page.tsx:105` | `opacity: dead ? 0.72 : 1` (drives 3.19 → 2.20) | drop the opacity; say it with the `Chip` and the crimson sentence that are already there. **A form past its review date is not "faded", it is refused** |
| `ClerkDoc.tsx:188` ×13 | `color: "var(--color-ink-3)"` on sunk (3.19:1) | `color: "var(--color-ink-2)"` → 6.4:1. These are the source columns; they are the evidence |
| `ClerkDoc.tsx:164` | white on `--color-brand` (3.31:1) | `tone="solid"` — `--color-paper` on `--color-ink`, **14.8:1**. Persimmon is Pantara's voice, and signing is not Pantara speaking; it is you. This also stops the one persimmon object on a steel tab reading as an advert |
| `ClerkDoc.tsx:186` | `color: hue.solid` on sunk (4.18:1) | `color: hue.deep` → 8.9:1. §② verbatim: `solid` fills, `deep` writes |
| `ClerkDoc.tsx:104` `borderRadius: 5` | not a token | `var(--r-xs)` (10px) — the slot mark is a control surface |
| `page.tsx:171` `borderRadius: 2` | not a token | the `StateMark` bar at `prim.tsx:59` uses `2` too; queue as one shared decision, do not diverge here |

### P8 · Navigation and the dead controls

- `page.tsx:55–57` — three ways, three destinations: `The form in use` → `#library`;
  `Read the document` → `#document`; `What changed, and who signed` → `?tab=differences`.
- `page.tsx:55` — relabel to `of 3 signed off by a solicitor`, or carry `3` and label it
  `forms, each signed by a named solicitor`. One figure, one meaning.
- `ClerkDoc.tsx:46` — move `tab` into the URL via `useSearchParams` + `router.replace`, so
  `/clerk?tab=checks` is linkable and the back button works.
- `ClerkDoc.tsx:48,72` — `Silence the Clerk` either gets its behaviour (hide the check badges,
  the flagged-check colouring and the "Why is this here?" glyphs, leaving the document,
  thread and signatures exactly as the label promises) or it is cut. Shipping it inert is
  walk rule 13.
- `ClerkDoc.tsx:78` — drop `className="arrive"` from the document wrapper. Replace tab
  switching with `AnimateView` (`motion-plus/animate-view`, already a dependency and already
  used at `src/components/PageIn.tsx:4`), which cross-fades *between* views rather than
  re-entering the contract from opacity 0 every time.
- Delete `Fig` (`page.tsx:178–185`) and the ten unused imports. Then use a real `AnimateNumber`
  where a figure actually moves — see INVENTION 1.

### P9 · Checks tab — make a check point at the thing it checked

Each check row gains the clause it read, as a link into the document:

```tsx
{c.clauses?.map((cid) => (
  <button key={cid} onClick={() => { setTab("document"); scrollToClause(cid); }}
    className="fig" style={{ fontSize: 11.5, color: hue.deep, fontWeight: 600 }}>
    clause {form.clauses.findIndex((x) => x.id === cid) + 1}
  </button>
))}
```

and the amber "notice, not a fault" row stops being counted as a failure: split the StackBar
and the chip badge into `passed · noticed · failed`, so the chip's number never contradicts the
sentence under it (B5).

---

## REFERENCES

**refero — styles**

| id | what it supplies |
|---|---|
| `7a8c99db-5ce7-4fa4-b491-8f1fcac18991` **19–86** | **PRIMARY, and the §T "furthest" pick.** The 1px rule as the structural device in place of the card; the tabular row rhythm (`paddingTop 5 / paddingBottom 8 / border-bottom 1px`; header `paddingBottom 12 / border-bottom 1px`); a monumental figure treated with the same typographic precision as body text. Palette, radius and type explicitly **not** taken — its 0px and its black are refused by `SYSTEM-9.md` §②. |
| `b5596342-d1be-41fa-b436-87e70c9cb073` **Odin's Crow** | Confirms the direction from a second angle: *"long horizontal rules as the main structural device… hairline dividers, flat fields… rather than cards or shadows"*, ledger-like. Borrowed detail only: the ghost/underlined control treatment for the marginal `?` glyph. |
| `91b6dc03-35f1-461a-80b6-0b2473c05f5a` **Vectary** | The legal-doc hierarchy: *"a clear hierarchy between title, timestamp, section headings, and long-form paragraphs"*, and its Timestamp Text role (metadata set in the lightest ink at body size) — which is the right slot for `s.at`, `s.ip` and the version hash. |
| `0ab6a10a-bf24-4031-bf51-9a3f55dc8580` **Legora** · `f0486aff-7b1b-460e-a9c2-bc3b734a6ed2` **Spellbook** | Surveyed as the legal-tech neighbourhood; both rejected as primaries. Legora is serif-led law-firm editorial and Spellbook is dark-mode command-centre; taking either would put a face or a canvas into this product that §② forbids. Recorded so the corpus is not re-walked in round three. |

**refero — screens (all three images OPENED in full)**

| id | what it supplies |
|---|---|
| `a16a80bf-6cd5-4a36-a326-57f4255d61f3` **Manus, Terms of Use** | The disclaimer as a shaded notice box *inside* the document's own narrow column near the top, not a card above it. Hierarchical numbering (1, 1.1, 1.2). One reading column, no panels. |
| `5a07bc9f-6ade-4193-aa49-5bbd66e85278` **DocuSign, prepare-to-sign** | The page as an object: a sheet with a visible edge, a footer strip carrying file identity left and `2 of 6` right, and `~ p. 2 of 6 ~` inside the page. The persistent bottom action bar (`BACK` / `SEND`). The left field palette that names every insertable variable beside the document rather than after it. |
| `a5d84c1f-4c63-4aa6-8915-1c0571cb7991` **Scape, agreement review** | The particulars register before the document (label above value, hairline between groups, then a three-column charges table). The bordered notice stating the acceptance is *"recorded time-stamped action, recording your IP address, date and time"*. **The read-acknowledgement checkbox that gates `SIGN AGREEMENT`** — P5 is this pattern. |
| `d1b2793c-6661-4cb5-be49-100f7e611d84` **DocuSign, add-fields** | Second view of the same product; confirms the three-column shape and the zoom/undo toolbar. Not taken. |
| `33b7bd36-e24a-43d1-8e18-cc8af48d5976` **Wealthsimple, documents** | Surveyed for the two-column document-list-plus-filters shape. Rejected — the Clerk holds one document, not a library, and the form library belongs in a register row, not a filter rail. |

**refero — flows**

| id | what it supplies |
|---|---|
| Flow `8428` **Scape, room booking & payment** (23 steps, web) | The journey logic around a signature: *Agreement review (T&C viewer) → Agreement confirmation → Agreement signed (acknowledgement view) → final state*. Three distinct states after "sign", where the Clerk has one. Confirms P1's chain: accepting a change must re-open the review, not silently re-sign. |

⚑ `refero_search_flows` with `platform: "web"` for "reviewing and signing an agreement
electronically" returns **exactly one flow** in the corpus. That is thin, and it is stated
rather than padded out.

**Motion+ — URIs, and what each supplies**

| URI | MotionScore | what it supplies |
|---|---|---|
| `motion://examples/react/exit-animation` | S | Already cited at `ClerkDoc.tsx:9–15` and correctly implemented for the clause disclosure. Keep it; re-use the same `initial/animate/exit` for the tracked-change rows so an accepted change *leaves*. |
| `motion://docs/react/react-animate-number` + `motion://examples/react/number-counter` | A | `AnimateNumber` from `motion-plus/react` — already a live dependency and already wrapped as `SpringNum` in `src/components/draw.tsx:92`. Drives the version number, the read percentage and the clause counter. Props verified against the installed `node_modules/motion-plus/dist/react-entry.d.ts:70` — `children`, `format`, `transition`, `prefix`, `suffix`, `trend`. |
| `motion://docs/react/react-layout-animations` | — | Shared-element layout for the slot mark → right-rail slot row (see SIGNATURE). |
| `motion://examples/react/animate-view-app-store` | B | `AnimateView` shared-element transitions; already imported in this repo at `src/components/PageIn.tsx:4`. The replacement for the `.arrive` re-entrance on tab switch (B15). |
| `motion://docs/react/react-scramble-text` + `motion://examples/react/number-trend` | A | Surveyed and **rejected** for this tab. A hash that churns on hover is exactly the decorative motion §④ rule 2 forbids, and a contract is the last place to make a permanent value look unstable. Recorded so round three does not propose it. |
| `motion://ui/react/scroll-word-reveal` | — | Surveyed and **rejected**: words that brighten across a scroll range would render the contract at its animation start value, which is `SYSTEM-9.md` §④ rule 1 and standing rule 2. The *idea* survives as INVENTION 2, inverted: the scroll drives a marginal rule, never the text. |

⛔ **SOURCE LIMITATION, STATED PER `BRIEF-9.md` §④ RULE 1b.** `ReadMcpResourceTool` is **not
available in this session's tool set** — I searched for it with `ToolSearch` twice
(`"read mcp resource uri"` and `"select:ReadMcpResourceTool"`, the second returning *"No
matching deferred tools found"*). So I could not resolve the `motion://…` URIs above to their
full source text. `mcp__motion-plus__search-motion-source` **did** work and returned the URIs,
MotionScores and API lists quoted above; the `motion` server additionally disclosed that
`Scroll Image Reveal` is Motion+ content whose source it withholds. Where exact code appears in
this file it comes from one of two places that are genuinely readable here: the **installed**
`motion-plus` type definitions (`node_modules/motion-plus/dist/react-entry.d.ts`) and this
repo's own already-sourced wrappers (`draw.tsx`, `PageIn.tsx`, `Tape.tsx`, `Tiers.tsx`). Nothing
below is reconstructed from a description. **The implementing pass must read the URIs itself
before writing the animation bodies.**

---

## SIGNATURE

> ## THE SLOT SEAM — a hairline that runs from a word in the contract to the row it was copied from.

Every value the Clerk substituted is set in the document under a **1px underline in the tab's
steel, not a highlight block** — 19–86's rule, used as an annotation instead of a divider.
Under it, in the 3.5ch gutter, sits the slot's token in mono at 9px. Hovering or focusing the
word does three things at once:

1. the underline thickens from 1px to 2px and the token in the gutter lifts to full ink;
2. the matching row in the right-hand slot panel **animates across as one object**
   (`layoutId={`slot-${k}`}`, `motion://docs/react/react-layout-animations`), so the reader sees
   the two ends of the same fact;
3. a hairline is drawn between them across the gutter — `pathLength` on an SVG line,
   `motion://docs/react/react-svg-animation` as `SYSTEM-9.md` §④ already names it for "a line
   drawn end to end" — carrying the source string (`bricks.title`, `consideration.gbp —
   summed`) as a 10px mono label on the line itself.

Why it is this and nothing else: **the tab's entire licence to exist is that it is not
practising law, and the proof of that is that every word is either a solicitor's or a copy of a
row.** A block highlight (what is there now) says "this is important". A seam says *where it
came from*, which is the only claim the Clerk is allowed to make. It is unmistakably this tab
because nowhere else in the product does a word point at a column.

At rest it is finished: the underline, the gutter token and the right-hand row all render in
the served markup at full value. The seam line is the only thing that is drawn, and it is drawn
in response to a pointer or a focus, never on load. Under `prefers-reduced-motion` the line
appears at full length instantly.

---

## TWO INVENTIONS

### 1 · VISUAL / MOTION — **the version stamp, and it is the only figure on this tab that moves**

Bound to: `version` changing, which now happens for exactly one reason — a tracked change was
accepted (P1). Nothing else on the surface animates a number.

In the document head, `VERSION 3` becomes an `AnimateNumber` with `trend={1}` — forced upward,
because a contract version never goes down:

```tsx
import { AnimateNumber } from "motion-plus/react";

<span className="fig" style={{ fontSize: 13, fontWeight: 700, color: hue.deep }}>
  VERSION <AnimateNumber trend={1} transition={t("lively")}>{version}</AnimateNumber>
  {" · "}{contract.path.toUpperCase()} PATH
</span>
```

`lively` is the one token in `motion.theme.ts` allowed to overshoot, and its comment reserves it
for *"a figure the record moved"* — a version bump is precisely that and nothing else on this
tab qualifies. Simultaneously, and off the same state change, the two existing green signature
rows **strike through and go to `--color-mute-deep`** with the `exit-animation` pattern already
in the file, because accepting a change genuinely voids them. The motion is not reversible in
meaning: version up, signatures out. Reverse it and it would be lying.

**Reversed how:** `Reject` on the same change does not touch the version and does not touch the
signatures — it plays only the row's own exit at `ui`. A member who rejects sees nothing move,
which is correct: nothing moved.

**Count is bounded:** one number, one pair of rows, one event. It cannot scale with data.

### 2 · FUNCTIONAL — **the read rule, which is the sign gate's evidence**

`ClerkDoc.tsx:140` already asserts *"Read the contract before you sign"* and
`page.tsx:67` asserts *"You must read the contract before signing it"*, and today the button is
enabled before you have scrolled a pixel. The product says a thing it does not enforce, on the
one surface where saying-and-not-doing is the whole risk.

So: a **1px rule in the left gutter, running the full height of the document**, in
`--color-line`. A second rule in `hue.solid` fills down it, driven by `useScroll` against the
document container, `scrollYProgress` mapped through `useTransform` to `scaleY` with
`transformOrigin: "top"`. Each clause's number in the gutter goes from `--color-ink-3` to
`--color-ink` as the fill passes it. `read` becomes true when the fill reaches the last clause.

```tsx
const docRef = React.useRef<HTMLDivElement>(null);
const { scrollYProgress } = useScroll({ target: docRef, offset: ["start 0.8", "end 0.9"] });
const fill = useTransform(scrollYProgress, [0, 1], [0, 1]);
React.useEffect(() => scrollYProgress.on("change", (v) => { if (v > 0.98) setRead(true); }), [scrollYProgress]);
```

Bound to: the scroll position of the document container only. **It is a one-way latch** — once
`read` is true it never goes back, so the gate cannot punish somebody for scrolling up to
re-read clause 4. And it is not a dark pattern in disguise: the button's own label tells you
where you are (`You have read 62% of it`), and the gutter shows you, so the requirement is
legible rather than mysterious.

**At rest:** the grey rule and every clause number render at full value in the served markup;
the fill is a *second* element that starts at `scaleY(0)` and covers nothing. Nothing is hidden
and nothing is gated on an observer — the document is complete and legible before the first
scroll event, which is standing rule 2.

**Reversed how:** the seeded contract is already signed by one party, so a member arriving at a
version they have *already* signed gets `read` seeded true and the gate does not re-arm. And
`Silence the Clerk` (P8), once it does something, hides the gutter glyphs but never the rule —
you may silence the commentary, you may not silence the requirement to read.

**Why this and not a tick box alone:** Scape's checkbox (`a5d84c1f`) is an assertion; the rule
is a measurement. Keeping both is the honest combination — the product measures what it can and
asks you to assert the rest, and the asserted half is the half that names the IP and the hash.

**Follow the chain, per §Lens 4:** `read` is per-version. Accepting a tracked change bumps the
version (INVENTION 1), which resets `read` to false and the fill to zero — because you have not
read *this* document. That is one mechanism, not two, and it is the reason the two inventions
are the same idea seen from both ends.

---

## PROPOSED — shared

**S1 · `src/components/prim.tsx:186` — the `Btn` guard fires too late.** It throws at *render*,
which takes the whole route with it and leaves twenty other tabs' agents looking at a blank
`localhost:3300`. Two live instances of exactly this are in this tab (B1, B2). Proposal: keep
the throw in development but render a visibly broken control (`outline: 2px dashed
--color-disputed`, `disabled`, title naming the file) instead of throwing, and let `walk` rule
13 be the thing that fails the build. A guard that blanks the page is more expensive than the
fault it catches.

**S2 · `src/components/prim.tsx:59` and `src/app/clerk/page.tsx:171` — `borderRadius: 2` on the
state bar.** Two files, same 2px, not a token. It is a 3×10 rule, so `--r-xs` (10px) would
round it to a lozenge. Decide once: either add a `--r-hair: 2px` to the grammar for
sub-4px marks, or set these to `0`. The Clerk will not diverge unilaterally.

**S3 · `src/components/prim.tsx:28–30` — `Money`'s `£` and `k` affixes are set in
`--room-ink-3`, measuring 3.68:1 on white.** The currency symbol on a contract's consideration
figure is not decoration. Proposal: affixes take `--room-ink-2`.

**S4 · `src/app/globals.css:273` — `.arrive` on a large content block.** `animation: rise …
backwards` means the element's first painted frame is `opacity: 0`. On a 1694px contract
(`ClerkDoc.tsx:78`) that is a page that is briefly blank. Proposal: `.arrive` is documented as
for *arriving chrome only*, never for a content block over ~600px, and `walk`'s at-rest rule
gains a size threshold for it.

**S5 · `src/components/Doorway.tsx:76` — `minHeight: calc(100dvh - var(--topbar) - 120px)` on
`shape="ask"`.** The Clerk spends 816px (23% of its page) before clause 1. Nine tabs already
opt into `shape="state"` or `shape="doctrine"`. **Decision taken, marked `raised`: the Clerk
moves to `shape="doctrine"`**, whose solid hue band reads as a document's header rule rather
than a landing hero — and the three `state` figures move into the particulars register (P4)
where they are facts about *this* contract rather than statistics about the feature.

**S6 · The credits control does not render at 390 on this tab** (measured: zero rect, topbar on
top). Named here because `BRIEF-9.md` §Lens 1 makes the credits control a standing test and the
round-one fix pass addressed the desktop case. The mobile case is that it is absent.

**S7 · `src/lib/content.ts:727` — the blocking check ships passing.** Flagged under P5. It is
seed data shared with `/workroom` and `/premium`, so it is not the Clerk's to change; the
Clerk's request is that at least one contract in `CONTRACTS[]` carries a genuinely failing
blocking check, because a mechanism nobody can observe has not been built.

**S8 · Add a `--measure-doc: 66ch` token.** `Refusal` hardcodes `72ch` (`prim.tsx:256`),
`H`'s sub hardcodes `62ch` (`:241`), `Empty` hardcodes `46ch` (`:267`), the Clerk's disclaimer
hardcodes `80ch` (`page.tsx:66`) and its clauses have no cap at all. Five measures, five
magic numbers, no rule. Proposal: three tokens — `--measure-note` 46ch, `--measure-ui` 62ch,
`--measure-doc` 66ch — and the Clerk is the first caller of the third.
