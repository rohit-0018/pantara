# analyst — round 3

Read first: `notes/ROUND-3-AGENT.md`, `CLAUDE.md`, `BRIEF-9.md`, `SYSTEM-9.md`, `ROUTES.md`, `DESIGN.md`,
`notes/round-2/analyst.md`. Owned files re-read in full: `src/app/analyst/page.tsx`,
`src/components/AnalystChat.tsx`, `src/components/AskBox.tsx`, `src/lib/working.ts`, plus
`src/components/Working.tsx` and `src/lib/ask.ts` (both this tab's, both still absent from `ROUTES.md`).

Driven live at **1440×900** and **390×844** against the dev server on `:3300`.

⛔ **TWO MEASUREMENT HAZARDS, BOTH HANDLED, BOTH WORTH KNOWING FOR THE OTHER TWENTY-ONE AGENTS.**

1. **The Playwright browser is SHARED.** My first measurement returned `path=/analyst` with **the Inbox
   rendered in it** — another agent had navigated my tab. A second one came back at `1200×755` because
   another agent had resized the window. Both were artefacts, not product faults; I verified with
   `curl http://localhost:3300/analyst | grep "Say what you want"` → present, and
   `grep -c "What needs an answer"` → `0`. **Every number below was then taken through one atomic
   `setViewportSize → goto → waitForTimeout(2600) → evaluate` script**, with `location.pathname` and
   `innerWidth` asserted inside the same `evaluate`. Re-measure that way or you will file ghosts.
2. **I did not run `npm run walk`.** It drives 48+ routes at two widths against the one dev server that
   twenty-one other agents are reading. Naming it rather than firing it.

⛔ **ONE SOURCE IS STILL PARTLY UNREACHABLE AND I AM SAYING SO RATHER THAN FILLING THE GAP.**
`mcp__motion-plus__search-motion-source` **works** and returns the right `motion://` URIs — but there is
**no `ReadMcpResourceTool` in this agent's toolset**, so the example *bodies* cannot be read. Tried
`ToolSearch "select:ReadMcpResourceTool"` and `"read resource uri mcp resource_link fetch contents"` —
no resource reader exists here. Every `motion://` URI below is quoted **exactly** and carries its
MotionScore; **the implementer must resolve each one before writing the animation.** I have not
paraphrased a single example body. (`WebFetch` *is* available and the demo pages are public, so a
co-ordinating pass can at least *look* at them: links given in REFERENCES.)

⚑ **Motion+ disclosure, as the codex requires:** several matching results are Motion+ content whose
source was withheld from the free search — **Command Palette**, **Line graph**, **Copy Button**,
**Number counter**, **Radix/Base UI Tabs**, **iOS App Store**, **Navigation: Command palette**,
**Feature expand bento**. Demo pages are public and linked below. Full source is a Motion+ benefit
(https://motion.dev/plus, one-time payment) and members get it through the Motion+ MCP server. This
repo *is* a member — `search-motion-source` resolved every URI — the gap is only the resource reader.

---

## MEASURED

### Layout, 1440×900

| what | measured | round 2 | reading |
|---|---|---|---|
| page height | **3848px** | 3819 | — |
| `.ask-room` | 1289×**840px**, cols `646.875px / 478.125px` | 1300×829 | — |
| content inside the hero's left column | **647×435px** | 415 | ⛔ **435px of content in an 840px room — 48% of the hero is empty dark.** Unchanged |
| `h1` | 647×121, **58px** Archivo | same | — |
| `.ask-trail` | 478×732 | 483×721 | — |
| `.an-grid` | y=1155, h=**2613** (ends 3768) | — | — |
| chat column | 780×2613 | 786×2594 | — |
| the right `aside` | 487×**1565** (ends 2720) | 1565 | — |
| ⛔ **dead right column** | **1048px** — 27% of the page runs with a 487px-wide empty right half | 1029 | **it got 19px WORSE** |
| the sticky composer | 780×**166px**, `bottom:0`, `background: rgb(251,249,247)` **opaque** | 180px, gradient | ✅ round 2's B6 fixed |
| horizontal overflow | **0** | 0 | — |
| dead `href="#"` anchors | **0** | 7 | ✅ round 2's B5 fixed |
| controls | **23 buttons · 45 links · 2 inputs** | — | — |
| console errors / page errors | **none**, across 9 navigations and 14 interactions | — | — |
| HTTP status `/analyst` | **200**, 57ms | — | — |

### Layout, 390×844

| what | measured | reading |
|---|---|---|
| page height | **7774px = 9.2 viewports** | was 7583. It grew |
| `.ask-room` | 351×**1565px = 1.85 viewports** before anything else exists | — |
| `.ask-trail` | `border-left: 0px` / `border-top: 1px` | ✅ correctly swapped, not a fault |
| the right `aside` | y=**5970 of 7774 — 77% down the page** | the meter, "What it can do", "What it will not do" and "Gaps it has flagged" begin after ~7 screens |
| ⛔ the sticky composer | 351×**263px = 31% of the viewport**, pinned bottom | a third of the phone is permanently composer |
| ⛔ draft-row titles | `clientWidth` **52–59px** against `scrollWidth` **211–358px** | **all nine titles render as ~3-character stubs.** Screenshotted: row 1 reads `Settle` |
| hit boxes < 44px | **56 controls.** 5 hero examples at 34px tall; every trail chip link at 26px; `Open navigation` 38×38 | — |
| radii in use | `10px`×67 · `9999px`×47 · `14px`×20 · **`2px`×18** · `20px`×11 · **`4px`×5** · **`3px`×1** · **`5px`×1** · `40px`×1 | **25 elements at a radius that is not one of SYSTEM-9's five.** They are marks and dots (`page.tsx:132`, `Working.tsx:93,101,123`, the `⌘K` kbd at `Shell.tsx:120`), so this is drift to decide once, not a rule-16 failure |

### Contrast — composited through every ancestor layer, absolutely-positioned painters checked

Swept every text-bearing element. **Twelve strings fall under 4.5:1 and all twelve are in the hero's
dark room.** ⛔ **Round two's 1.81:1 rule-17 failures are GONE — `--color-ink-4` no longer appears on
this route.** P7 landed.

| text | ratio | size | colour → painted ground |
|---|---|---|---|
| ⛔ **the hero `Ask` button, DISABLED — its resting state** | **2.77:1** | 14.5px / 700 | `rgb(125,112,149)` on `rgb(56,47,70)` |
| the hero placeholder *"Say what you want, or ask it anything"* | 3.72:1 | 17px | `rgb(125,112,149)` on `rgb(34,24,50)` |
| every explanatory line in the working trail (9 strings) | 4.14:1 | 11–12.5px | `--color-oink-3` on `--color-brand-deep` |
| *"Every chip is a row. Open one and you land on the thing itself."* | 4.14:1 | 11.5px | same |

⛔ **THE 2.77 FIGURE WAS VERIFIED TWICE AND THE SECOND READING WAS THE WRONG ONE.** A probe that took
the *parent's* background returned **3.72:1** and would have passed. The button paints its own
`rgba(255,255,255,.1)` layer (`AskBox.tsx:93`), and the form paints `rgba(255,255,255,.05)` under it:
`rgb(22,12,39) → .05 white → rgb(34,24,50) → .1 white → rgb(56,47,70)`. Measured `rgb(56,47,70)`
matches the arithmetic exactly. **2.77:1 is the number.** `walk` rule 17's bar is 3.0 and the primary
action of the primary tab sits under it at rest.

Draft-row micro-text, composited: `after 1, 3` **4.74:1**, `unpriced` **4.62:1**,
`gap row — flagged, not forced` **4.64:1**, the metering line **5.21:1**. All clear.

### The working trail, read at rest after the 2.04s replay

```
THE WORKING                                                          55 rows
Read the objective          · "resolved to 6 fields"      → 4 chips, 4 links
Matched the type registry   · "9 jobs"                    → 4 chips, 4 links
Priced each from what settled · "1 of these have under three" → 4 chips, 4 links
Ordered by dependency       · "7 of 9"                    → 4 chips, 4 links
Named who could take the first one                        → 4 chips, 4 links
Every chip is a row. Open one and you land on the thing itself.
```

✅ **Every chip now has an `href`** — round two's B4 half-fixed. `plusN: false` on all five steps.

### Interactions driven, read out of the DOM

| driven | result |
|---|---|
| tick rows 1, 3, 9 | label → `Post 3 as solo bricks` ✓ · line → `3 of 9 ticked` ✓ · **total stayed `£244k`** |
| press `Post 3 as solo bricks` | ✅ **banner `Posted 3 solo bricks`, Undo present.** Round two's B2 fixed |
| composer, `What does SEC.FUZZ cost?` | ✅ real answer: *"SEC.FUZZ settles at £50,800… median of 14 settled jobs of that exact type"*, provenance `SC-0808 SC-0199 SC-0710`. **No spinner.** Round two's B3 fixed |
| hero box + Enter | **352ms** to `?q=…#ask`, scrollY 1051. Was 1466ms. ✅ fixed — **and it broke the answer, see B1** |
| `⌘K` from `/analyst` | opens `aria-label="All places"`, `<h2>Everywhere you can get to</h2>`. Typing a question returns **0 results**. `Enter` → **URL unchanged** |
| focus a tick button | `outline: rgb(255,77,46) solid 3px` ✓ |

### Hover, probed element-by-element including every child

| element | on hover |
|---|---|
| hero example buttons (`.ask-eg`) | bg `.07 → .16`, colour lifts ✓ |
| composer suggestion chips | bg `.07 → .16`, colour lifts ✓ |
| trail chip `.chip-open` | **text colour only** (`oink-2 → oink`). No bg, no lift, no transform |
| ⛔ **the nine draft rows** | **nothing** |
| ⛔ **every provenance chip** (`/brick/…` and `/consensus/…` links) | **nothing** |
| ⛔ **the analyst answer block** | **nothing** |
| ⛔ `Btn href="/premium"` | **nothing** |

**Two hover behaviours on the whole tab, and they are the same CSS rule.** Every element that is
genuinely a link here is dead to the pointer.

### Where the Analyst still sits — the founder's named verdict, re-checked in the repo

| fact | file | state |
|---|---|---|
| `DEFAULT_RAIL = ["", "market", "work", "inbox", "wire"]` | `rail.ts:13` | **the Analyst is not in the rail. The Inbox is slot 04** |
| `analyst` sits in stage `03 · HOLDING` | `progression.ts:65` | **locked until you have taken a job** |
| *"The conversation through which most of Pantara is used."* | `surfaces.ts:21` | contradicts the line above |
| the topbar pill prints `⌘K` on every screen | `Shell.tsx:119–120` | ⌘K opens the place list, **verified live** |
| `Switcher.tsx` contains the string `analyst` | — | **0 occurrences** |
| `Working.tsx` in `ROUTES.md` | — | **0 occurrences** |

All five are round two's queued shared items (S1–S4, S8), correctly still unapplied. Not re-filed.
**PROPOSED §P0 answers the same verdict a different way.**

---

## BROKEN

### B1 ⛔ THE HERO ASK BOX ON `/analyst` DOES NOTHING BUT CHANGE THE URL — AND THIS IS A REGRESSION INTRODUCED BY ROUND TWO'S OWN FIX

`src/components/AskBox.tsx:50–51` · `src/components/AnalystChat.tsx:49–51`

Round two replaced `window.location.href` with `router.push`. The 1,466ms became 352ms. **The answer
became nothing.** `router.push` is a client-side navigation, so `AnalystChat` does not remount, so

```tsx
const [sent, setSent] = React.useState<{ q: string; a: AnalystTurn }[]>(
  asked ? [{ q: asked, a: answerFor(asked, "a-asked") }] : [],
);
```

**never re-runs.** `asked` changes; `sent` keeps the initial value it was given on mount. The comment
above it says the fix means *"the pair lands together"*. It does not.

**Proved four ways, one script:**

| step | what was done | answer text present? |
|---|---|---|
| **A** | `goto /analyst?q=Who has actually delivered audit work?` (full load) | **yes** |
| **B** | land on `/analyst`, type the same question in the hero, Enter → URL becomes `?q=…#ask` | **NO** |
| **C** | from there, ask a *second* question from the hero → URL becomes `?q=What does SEC.FUZZ cost?` | **neither answer** |
| **D** | `reload()` at that exact URL | **yes** |

⛔ **The server path works and the client path is dead.** The largest control on the flagship surface —
58px headline, 46px field, a brand-filled submit — moves the address bar and nothing else. A member
types a question, the page visibly does not change, and there is no error, no spinner and no refusal:
**the most confusing possible failure, because it looks like nothing happened.**

**Fix (one of two, and the second is better):**

```tsx
/* ⛔ ROUND NINE · `useState(asked ? … : [])` reads `asked` ONCE, on mount. `router.push`
   does not remount, so every hero ask after the first landed in the URL and nowhere
   else. The seeded answer belongs to the QUESTION, not to the mount. */
const seeded = React.useMemo(
  () => (asked ? [{ q: asked, a: answerFor(asked, "a-asked") }] : []),
  [asked],
);
const [local, setLocal] = React.useState<{ q: string; a: AnalystTurn }[]>([]);
const sent = [...seeded, ...local];
```

**Better, and it is §P1's proposal:** the hero box stops navigating at all. It is the same composer as
the one at the bottom; it appends a turn in place, at `snap`, and scrolls to it. A question asked on
the page it is answered on should never be a route change.

### B2 ⛔ THE TAB'S OWN FIRST SUGGESTION IS REFUSED BY THE TAB'S OWN ANSWER PATH

`src/lib/ask.ts:82` vs `:176`

The cost branch tests `\b(cost|costs|price|priced|rate|rates|how much|worth|charge)\b`. The string
**"Break this objective into priced jobs"** contains **`priced`**. It matches the cost branch, finds no
domain, and returns:

> *"Name the field or the type code and I will read its settlements."* + *"I cannot price a question
> that does not say what it is about."*

That string is printed as a button in **two** places — `page.tsx:69` (hero example 1) and
`AnalystChat.tsx:26` (composer suggestion 1). **The product offers a question and then refuses it.**

And the branch written for exactly this question —

```ts
if (/\b(break|split|decompose|objective|plan|jobs|block|build)\b/.test(t)) {
```

— at `ask.ts:176` is **unreachable for that phrasing**. It is dead code guarding the tab's headline
capability. Reorder: the objective branch must run **before** the cost branch, or the cost branch must
require a domain/type before it claims the question.

### B3 ⛔ A SECOND OFFERED PROMPT IS ALSO REFUSED

`What does a token opinion cost, and how long does it take?` (hero example 3) → the same refusal.
`domainIn` (`ask.ts:40–50`) matches a domain name or a ≥5-character word from it; the field is
**"Mechanism & Tokenomics"**, so the text must contain `tokenomics`. It contains `token`.
**Two of the five prompts the hero prints are refused by the product that printed them.**

### B4 ⛔ THE ANALYST ANSWERS A QUESTION NOBODY ASKED, SILENTLY — ON A PROMPT IT PRINTED ITSELF

Hero example 5: **"Find me somebody who has settled in three jurisdictions."** Driven live, the answer
is:

```
Kasper Mikkelsen — 143 confirmed, £4,036,420
Ravi Subramanian — 86 confirmed, £8,383,140
Orrery Systems — 72 confirmed, £2,170,200
Ranked by confirmed deliveries, which is the only ranking this product has.
```

**Jurisdiction is never mentioned, never filtered on, and never refused.** `ask.ts` has no jurisdiction
predicate at all. Its own header, `ask.ts:33–35`, says:

> *"③ IT REFUSES BY NAME. A question it cannot answer from the record gets a refusal that says what it
> CAN answer, rather than a plausible paragraph. An analyst that answers everything is a chatbot."*

⛔ **This is the plausible paragraph.** On the one surface whose entire argument is that it will not
invent, the product substitutes a different answer and prints it in the same typography as a true one.
**Nothing else on this tab is worse than this**, because every other fault is visible and this one is
not: it is a wrong answer that looks exactly like a right one.

The refusal already exists — `refusalLine()` — and the right behaviour is one clause: a question that
names a constraint the record cannot express refuses **by naming the constraint**:

```ts
/* ⛔ A CONSTRAINT THE RECORD CANNOT EXPRESS IS A REFUSAL, NOT A LOOSER SEARCH.
   "settled in three jurisdictions" has no jurisdiction column behind it, and
   answering it with a deliveries ranking is the plausible paragraph this file's
   own header forbids. Name the missing column; do not quietly widen the query. */
const UNHELD = [
  [/\bjurisdiction/i, "jurisdiction is not a column on a settlement"],
  [/\bavailab|free (this|next) week\b/i, "the record holds no calendar"],
  [/\brat(e|ing)|review|star/i, "there are no ratings, only confirmations"],
] as const;
for (const [re, why] of UNHELD) {
  if (re.test(text)) return { ...base,
    body: `I cannot answer that: ${why}.`,
    refusal: refusalLine(`You asked for something the record does not hold.`) };
}
```

### B5 ⛔ "What is my network missing?" IS ANSWERED "there is no gap to name" — 400px FROM A PANEL HEADED "Gaps it has flagged"

Driven: `/analyst?q=What is my network missing?` →

> *"You have a confirmed line in every field. There is no gap to name."*

Meanwhile `page.tsx:174–187` renders a panel titled **"Gaps it has flagged"** holding `GAP.MEV.POLICY`
and `GAP.DAO.PAYROLL`, and draft row 9 is a gap row. **Two meanings of "gap" — a field you have not
worked in, and a registry type that does not exist — collide on one screen and read as the product
contradicting itself.** Also: the question names *the network*, `/network` is a whole tab, and the
answer is about fields. Rename one of the two, or have the answer say which kind it means.

### B6 ⛔ NO METERING ROW IS WRITTEN, WHILE THE PAGE CLAIMS TWICE THAT ONE IS

Measured: hero credits `data-figure="189"` **before** asking · `189` **after**. The rail is unchanged.

Yet `page.tsx:120` prints **"Each question writes a metering row."** and every answer prints
**"1 credits · written as a metering row against you, out of the one pool"** (`AnalystChat.tsx:132`).
`credits.ts:26` prices `analystQuestion: 1`. **Nothing is written and the balance does not move.** Two
claims about the product's own mechanism, on screen, that the product does not honour. Round two filed
this inside B3; the answer path landed and the metering half did not.

### B7 ⛔ `£244k` CARRIES NO DENOMINATOR, EXCLUDES TWO ROWS, AND DOES NOT MOVE WHEN YOU TICK

`AnalystChat.tsx:181, 203`

```tsx
const total = drafts.reduce((t, d) => t + d.openingPrice, 0);
…
<SpringNum value={total} prefix="£" compact size={26} weight={800} display />
<span>at opening prices</span>
```

Measured at rest: **`£244k at opening prices`**. Two of the nine rows render `unpriced` (draft 1,
`PROTO.SOL.CORE`, 2 settled; draft 9, the gap row). So £244k is **a sum over 7 of 9 presented as the
price of 9**, against SYSTEM-9 §⑤.3.

And measured after ticking rows 1, 3 and 9: **still `£244k`**, while the line 40px below reads
`3 of 9 ticked` and the button reads `Post 3 as solo bricks`. **You are about to post three jobs and
the only money figure on the screen is the price of all nine.** Round two proposed both halves (P1c,
P5); neither landed. Restated with today's figures because the button now genuinely posts, which makes
the missing figure consequential rather than cosmetic.

```tsx
/* the block carries its own denominator, and the selection carries its own total */
const priced   = drafts.filter((d) => d.openingPrice > 0);
const unpriced = drafts.length - priced.length;
const all      = priced.reduce((t, d) => t + d.openingPrice, 0);
const picked   = priced.filter((d) => authorised.includes(d.seq)).reduce((t, d) => t + d.openingPrice, 0);
// headline: £{all} across {priced.length} of {drafts.length} · {unpriced} carry no price
// when authorised.length: £{picked} selected
```

### B8 ⛔ "55 rows" IS A CAPPED COUNT — THE SLICE-AS-DENOMINATOR FAULT SURVIVED IN ITS SECOND CALL SITE

`src/lib/working.ts:131–134`

```ts
export function evidenceCount(): number {
  return drafts.reduce((t, d) => t + comparables(d.domain, d.typeCode).length, 0);
}
```

`comparables` is `typeSettlements(...).slice(0, 8)` (`consensus.ts:122–126`). Round two fixed
`working.ts:55` to count with `typeSettlements`; **`evidenceCount` was left counting the slice**, and
it is the figure in the trail's header.

**Proved off the rendered page, no source needed:** the trail's own price chips print the true
type-level counts — `2`, `29`, `14`, `14` for drafts 1–4. **59 settlements behind the first four types
alone, under a header that says 55 rows for all nine.** One line: `typeSettlements(...).length`.

### B9 ⛔ THE TRAIL STATES A COUNT AND SHOWS FOUR — WHILE THE CHAT BELOW IT SHOWS `+N`

`Working.tsx:109` is `s.chips.slice(0, 4)` with nothing after it.

| step | its own sentence says | rows that exist | chips generated | chips rendered | hidden, unannounced |
|---|---|---|---|---|---|
| Read the objective | *"resolved to **6** fields"* | 6 | 6 | 4 | 2 |
| Matched the type registry | *"**9** jobs"* | 9 | 6 | 4 | 5 |
| Priced each from what settled | — | 9 | 5 | 4 | 5 |
| Ordered by dependency | *"**7** of 9"* | 7 | 6 | 4 | 3 |
| Named who could take the first one | — | 4 | 4 | 4 | 0 |

⛔ **The sentence names the number and the evidence beside it is silently truncated to four, three
times.** Meanwhile `AnalystChat.tsx:123` renders `+{p.ids.length - 3}` on the provenance rows 900px
below. **The page disagrees with itself about whether hidden evidence is admitted** — and it is the
trail, the object whose whole job is to be the visible working, that hides it.

### B10 ⛔ AT 390 EVERY DRAFT TITLE IS A THREE-CHARACTER STUB

`AnalystChat.tsx:210` — `gridTemplateColumns: "26px auto minmax(0,1fr) auto auto"`.

Measured: title spans have `clientWidth` **52–59px** against `scrollWidth` **211–358px**.
Screenshotted at 390: row 1 reads **`Settle`**. Nine rows of unreadable stubs. The block — the object
the tab exists to produce — is illegible on a phone. It needs a different row shape below ~700px
(title on its own line, figure and tick on the second), not a narrower column.

### B11 ⛔ AT 390 THE COMPOSER OWNS A THIRD OF THE SCREEN AND COVERS THE BLOCK

Measured 351×**263px** of an 844px viewport = **31%**, `position: sticky; bottom: 0`. Screenshotted:
the four suggestion chips wrap to four lines, and the block behind is cut at draft row 1. **The gap
row — draft 9, the most interesting object on the tab — is never reachable while the composer is up.**
Below ~700px the suggestions belong behind the field, not above it.

### B12 ⛔ THE DISABLED HERO `Ask` BUTTON IS 2.77:1 — THE ONLY SUB-3.0 STRING ON THE ROUTE

`AskBox.tsx:91–97`. Its resting state — an empty field — is below `walk` rule 17's bar of 3.0. Arithmetic
and measurement agree (see MEASURED). `--color-oink-2` on the same ground reads **6.1:1** and is already
the token used for the example buttons two rows below.

### B13 ⛔ HOVER IS DEAD ON EVERYTHING THAT IS ACTUALLY A LINK

Nine draft rows, every provenance chip, the answer block and `Btn href="/premium"` return **byte-identical
computed style** before and after `hover()`, children included. The trail chip changes **text colour
only** (`globals.css:545`). Two live hover rules on the tab and they are the same rule
(`globals.css:433`). Lens 3 and lens 4 both land here: *"look at every single possible interaction…
every hover"*, and *"there can be a million interactions and animations."*

### B14 ⛔ THE CHAIN DROPS THE ARTIFACT AT EVERY EXIT

- **`Open it in the workshop` → `href="/make"`.** No block id, no state, nothing carried. Read off the
  DOM. The Workshop opens empty.
- **`Posted 3 solo bricks` claims** *"They are in the Market now and on your work list"* and offers
  `See them on your list → /work`. Nothing is persisted; `/work` does not hold them. The banner asserts
  a consequence the product does not produce.
- **The gap panel has `0` links and `0` buttons.** `GAP.MEV.POLICY` is also draft row 9, so it is shown
  twice, and `GAP.DAO.PAYROLL` appears with no count, no consequence and nothing to press. **A gap is
  the most interesting object this tab produces and it is a dead end, twice over.**

### B15 ⛔ THE ANSWER COMPUTES ITS COMPARABLES AND THROWS THEM AWAY

`ask.ts:104` attaches `comparables: rows.slice(0, 5)` to every priced answer. `types.ts:646` declares
`comparables?: { brick; gbp; at }[]` and `:649` declares `chart?: ChartSpec`. **`AnalystChat` renders
neither.** The five settlements a median was taken over — the single most valuable thing the Analyst
holds — are computed on every price answer and dropped on the floor. Same for the chart.

### B16 ⛔ THE PROVENANCE COMMENT NOW DESCRIBES AN ANIMATION THAT NO LONGER EXISTS

`AnalystChat.tsx:13–20` documents *"The thinking indicator is a CSS `steps()` keyframe…"* and
`:164–166` still ships `.thinking { }`, `.thinking::after { animation: dots 1.4s steps(4,end) }` and its
reduced-motion guard. Round two deleted the spinner. **No element on the route carries `.thinking`.**
`walk` rule 14 audits that an animation names a source; nothing audits that a named source still has an
animation, so a stale provenance block passes. Alongside it: `const reduced = useReducedMotion()`
(`:54`) is **computed and never read** — the only other occurrences are a comment and a CSS media query.

### B17 Figures, agreement, and the badge that says the same thing twice

- `AnalystChat.tsx:132` — `{t.metering} credits`. Measured verbatim on the page: **`1 credits · written
  as a metering row against you`**, and every live answer produces it because `PRICE.analystQuestion = 1`.
- `working.ts:99` — *"**1** of these **have** under three"*.
- `AnalystChat.tsx:80–85` — the `generated` badge is `display: inline-flex` inside a `pre-wrap` block, so
  it does not take its own line. Measured `innerText` of the container, verbatim:
  `"Written by the Analyst — not a claim from the recordBelow is writing, not a claim from the record."`
  **No space between them, and it is the same sentence twice.** Badge 318px in a 732px parent.

### B18 Dead imports and unowned files

- `src/app/analyst/page.tsx` — **10 unused imports**: `Link`, `H`, `Chip`, `Refusal`, `MemberName`,
  `Seal`, `Money`, `MEMBER_BY_HANDLE`, `BRICKS`, `DOMAIN_HUE`.
- `src/components/AnalystChat.tsx` — **6 unused**: `Panel`, `Fig`, `Seal`, `MemberName`, `Columns`,
  `StackBar`.
- `src/components/Working.tsx` **and** `src/lib/ask.ts` are both this tab's and **neither appears in
  `ROUTES.md`**. `ask.ts` was created by round two and the map was not regenerated. The ownership rule
  is unenforceable for a file the map does not know exists.
- `page.tsx:60` — `Columns` labels are `k.split("-")[0]`, rendering **`delegated`** and **`route`**,
  which are not words a member has been taught. Visible in the screenshot.
- The credits panel's second column reads **`the Clerk / 0 / 0 calls, 8 to open and 1 a minute`** —
  half a panel spent on a zero.

---

## PROPOSED — what this tab should BECOME

### ⛔ P0 · CENTRALITY — the founder's verdict, answered a second way, because the first way is navigation and the problem is not navigation

> *"the Pantara Analyst should be as clear and as central as the Inbox, not tucked at the bottom."*

Round two answered with three navigation moves — rail slot 03, ⌘K, an inline scoped ask. **All three
are right and all three are still queued** (`rail.ts`, `Shell.tsx`, `Switcher.tsx`, `progression.ts`).
I am not re-arguing them; I am naming the thing underneath them that no navigation change will fix.

> # ⛔ **THE INBOX IS CENTRAL BECAUSE IT HOLDS OBJECTS. THE ANALYST HOLDS A TRANSCRIPT, AND A TRANSCRIPT IS NOT AN OBJECT.**

Measured, not asserted: **the second question I asked this tab no longer existed after a reload**
(step C/D of B1). A thread in the Inbox has a name, a URL, other people in it, and a state that
survives you closing the tab. An Analyst answer has **none of those**. You cannot save one, name one,
return to one, attach one to a job, quote one in the Wire, hand one to a counterparty, or ask whether
it is still true. `/analyst` is not a place you keep anything — which is exactly why it reads as
somewhere you visit rather than somewhere you work, whatever slot its tile occupies.

**So: the Analyst's unit of work stops being a message and becomes a READING.** A reading is a named,
addressable, re-runnable answer:

- it has a URL — `/analyst/r/<id>` — so it can be linked from a brick, a venture, a society, the Wire;
- it carries **the question, the answer, the rows, the date, and the cost** as one object;
- it can be **re-run against today's record**, and the re-run shows a **diff**, because the record moves
  and an answer from three weeks ago is a claim about three weeks ago;
- it is what "Post the block" attaches to the block, so the Workshop can show *why* these nine jobs and
  *what they were priced off* (closing B14's first exit).

⛔ **And this is the sentence that makes it central rather than merely persistent:** *the Inbox is where
other people put things in front of you; the Analyst is where you put things in front of the record.*
Two halves of one product, both holding objects, both worth a rail slot. Today only one of them holds
anything.

**The composition for it is sourced, not invented.** Equals (screen `2df07af9`, image opened) is a
workbook: **named sheet tabs along the bottom** you return to, and a right-hand **`Connections` side
sheet** answering "where did this data come from" with `This sheet / All Connections` and an honest
empty state — *"No Connected Datasources — All datasources connected to this workbook will appear
here."* That is SYSTEM-9 §⑤.5 written by somebody else first. **Readings are the sheets. The evidence
spine is the Connections panel.**

### P1 · THE ASK STOPS BEING A ROUTE CHANGE (B1, B3 in round two's numbering, and the two ask boxes)

The hero field and the composer field are **one control in two places**, and neither should navigate.
Asking appends a turn in place at `snap` (0.14s) and scrolls to it; `?q=` stays supported for arriving
from elsewhere and seeds through `useMemo` (B1's patch) rather than through mount. That single change
kills the regression, removes the document jump, removes the duplicate suggestion sets
(`page.tsx:69–74` vs `AnalystChat.tsx:26–29`, three duplicated word-for-word), and makes the hero
honest: it is the field, not a door to the field.

⛔ **And the five prompts it prints must be prompts it can answer.** B2, B3 and B4 are one rule:
**every string the product offers as an example is a test case.** A prompt whose answer is a refusal is
removed or the answer path is taught to hold it. Proposed replacements, each verified against `ask.ts`
as answerable today: *"What does SEC.FUZZ cost?"* · *"Who has actually delivered in Security & Audit?"* ·
*"Which fields hold no confirmed work of mine?"* · *"How long does Legal take, claim to confirmation?"*
— plus one that **must refuse**, kept deliberately, because a member should meet the refusal early:
*"Find me somebody who has settled in three jurisdictions"*, answered by B4's `UNHELD` clause.

### P2 · THE BLOCK BECOMES A BRACKET — §T, and the reference is as far from this product as I could find

⛔ **Round two's signature, THE LATTICE, was never built** — the block is still nine near-identical grey
rows, screenshotted at 1440. I am not replacing it; I am sharpening it with a reference round two did
not have, and the two survive together (lattice = the *plot*, bracket = the *structure*).

**Uniswap Cup, refero style `46156b44-5f16-42f5-8257-c921ba0385c5`, retrieved in full.** It is a
tournament bracket: *"Sections are defined by large, explicit bracket lines… Content is arranged in a
clear, hierarchical grid, following the logical flow of a tournament, with **dense informational blocks
positioned adjacent to connection lines**."* Its `Team Score Block` is *"a compact block with a border
on all sides… a small icon and a score, using ui-monospace for numbers"*, and its `Active Team Score
Element` *"uses the accent for background colour… to signify prominence."* Density: `elementGap 8px`,
`cardPadding 16px`.

**Why it is the §T reference:** Pantara is warm paper, generous editorial rhythm, rounded cards. A
bracket is a scoreboard — cold, engineered, connector-first. Nothing in this product looks remotely
like one. And the mechanism transfers exactly, because **a bracket's columns are rounds and a block's
columns are depth**:

- **x = round**, from `rank()` which `AnalystChat.tsx:184–190` already computes and whose consequence
  the page already states in grey text: *"4 deep, so nothing closes it faster than 4 jobs in sequence."*
- **each job is a block adjacent to its connector**, not a bar under a label: domain mark, title, type
  code, and the price as a mono figure. Wrike's rule (round two, `2ba60270`) still holds — **the label
  sits outside**, so a short block stays readable.
- ⛔ **the CRITICAL PATH IS THE FILLED LINE.** In a bracket you see at a glance which line runs to the
  final. Here: the chain that sets the depth is drawn filled in `SURFACE_HUE.analyst.solid`; every job
  off it is an outline. **Nothing in Pantara draws a critical path.**
- ⛔ **A JOB WITH NO PRICE HAS NO BLOCK — IT HAS A NOTCH.** An open outline with a visible gap where the
  figure would sit, and the reason in mono beside it: `2 settled · under three`. A gap row
  (`GAP.MEV.POLICY`) gets the same shape in `--color-delivered`, so *"no type fits"* and *"no price
  exists"* are two different visible absences rather than two grey words.

**What is NOT taken, and it is most of the style:** `#f50db4` Fuchsia Flare (Pantara's accent is the
analyst iris and the twelve domain hues), the `#f2f2f2` canvas (`--color-paper` stays), **`0px`
radius** (SYSTEM-9's radius grammar binds and is not a tab's to move), Space Mono and Basel (three
faces, no fourth). **Composition and rhythm only.**

### P3 · THE EVIDENCE GETS A PLACE OF ITS OWN (B8, B9, B15)

Three faults are one missing object. The tab **computes** 59 settlements and prints `55 rows`; it
**generates** 27 chips and renders 20; it **attaches** five comparables to every price answer and
renders none. **The evidence exists and has nowhere to live.** Equals' `Connections` side sheet is the
sourced answer and §SIGNATURE is the form it takes here.

Immediately, and independent of the signature:

- `evidenceCount()` → `typeSettlements(...).length`. One line. **`55 rows` becomes true.**
- `Working.tsx:109` gains the `+N` the chat already has, and it opens the step rather than truncating it:

```tsx
{s.chips.length > 4 && (
  <button type="button" onClick={() => setOpen(open === s.id ? null : s.id)}
    style={{ height: 24, padding: "0 9px", borderRadius: "var(--r-pill)",
             background: "rgba(255,255,255,.07)", color: "var(--color-oink-2)",
             fontSize: 11, fontWeight: 600 }}>
    {open === s.id ? "fewer" : `+${s.chips.length - 4} more`}
  </button>
)}
```

- and the step's sentence stops naming a number the chips cannot reach: the count in the line and the
  count in the chip row are **the same figure** or the row carries `+N`.
- `AnalystTurn.comparables` renders as a small settlements table under the answer — brick code, date,
  figure — which is the thing a member actually wants after *"median of 14 settled jobs"*.

### P4 · EVERY HOVER ON THIS TAB MEANS SOMETHING (B13)

Not decoration — each one answers a question the surface currently makes you guess:

| hover | what happens | why it is not decoration |
|---|---|---|
| a **draft block** | its connectors and its dependants brighten; everything it is *not* connected to drops to 55% | the ordering is the tab's claim and it is currently 10.5px grey text |
| a **price figure** | the settlements it is the median of light up on the evidence spine | the citation binds to the claim (Rox, round two's `1a9e4b6e`) |
| a **trail chip** | gains the lift the rest of the product's links have, not a colour change alone | it is a link and must read as one |
| a **provenance chip** | the brick's title appears beside it | a code is not a name |
| a **gap row** | the panel row and the draft row highlight together | the same gap is currently drawn twice with no relation |

Mechanism: `motion://examples/react/line-graph` (MotionScore **B**) — *"an SVG line graph that uses
Cursor and AnimateNumber to display changes in data points as an animated **cursor annotation**"*. I take
the **annotation on hover** and ⛔ **explicitly reject the `Cursor` component itself** — round two
rejected a custom cursor on a surface whose argument is sobriety and that judgement stands; the
annotation does not require it.

### P5 · LAYOUT — CLOSE 1048px OF DEAD COLUMN AND 405px OF EMPTY HERO

- **The hero becomes the height of its content.** 435px of content in an 840px room is 48% empty dark,
  and `alignItems: center` (`AskBox.tsx:60`) is what holds it open.
- **The `aside` dissolves.** *"What it can do"* and *"What it will not do"* are onboarding copy on a
  surface a member visits daily; they belong behind one disclosure, or on `/premium` where the plan is
  chosen. The meter belongs where the spending happens — beside the ask, which is where `AskBox` already
  puts a copy of it. **That closes 1048px of dead right column and gives the block full width**, which
  is also what P2's bracket needs.
- **390 order becomes: ask → answer → block → meter → capability copy.** Today the meter starts at 77%
  of a 7774px page.
- `AskBox.tsx:92, 104` → `var(--r-pill)`; disabled `Ask` label → `--color-oink-2` (B12).
- the tick button's raw `borderRadius: 10` (`AnalystChat.tsx:226`) → `var(--r-xs)`, and its 34×34 box →
  44×44 below 700px.

---

## REFERENCES

### refero — opened this round

| id | what | what it supplies | what I explicitly REJECTED |
|---|---|---|---|
| **`46156b44-5f16-42f5-8257-c921ba0385c5`** | **Uniswap Cup**, `refero_get_style`, **retrieved in full** | ⛔ **THE §T REFERENCE FOR ROUND THREE.** The bracket: connector lines as the primary graphic with *"dense informational blocks positioned adjacent to connection lines"*; the `Team Score Block` (bordered, mono numeral, small mark); the **`Active Team Score Element`** — the accent **fills** the block on the live path — which becomes the critical path; `elementGap 8px` / `cardPadding 16px` compact density | **Fuchsia Flare `#f50db4`** · the `#f2f2f2` canvas · ⛔ **the `0px` radius** (the radius grammar is not a tab's to move) · Space Mono and Basel · its "Do not deviate from 8px" rule where it would fight Pantara's own spacing. **Composition and rhythm only.** ⚑ *I could not open a bracket SCREEN — refero indexes the style but no Uniswap Cup screen came back on two searches. The style record names the mechanism precisely enough to build from; saying so rather than implying I saw it rendered.* |
| **`2df07af9-25af-43bf-bcfe-45f3fdfd7dbf`** | **Equals**, *"Cash Burn Template"*, **full image opened** | ⛔ **THE EVIDENCE PANEL AND THE DURABLE OBJECT.** A right-hand **`Connections` side sheet** with a `This sheet / All Connections` pair, answering "where did this come from" as a permanent place rather than a block under the answer; **named sheet tabs along the bottom** (`Monthly Burn Summary`, `Plaid Connection`) — the model for readings; and an empty state written the way SYSTEM-9 §⑤.5 demands: *"No Connected Datasources — All datasources connected to this workbook will appear here."* | its spreadsheet chrome, its toolbar, its grid gutters, its blue |
| `5b7eef4c-faae-4c7f-b1d6-adffd6f26170` | Equals workbook (sibling) | corroborates the three-column workbook rhythm; image not opened |
| `c0f79217-5105-4765-bf7a-8ccc9a3284c4` | **PlanetScale** | *"monospaced throughout… rigid tables with thin borders… square corners"*. **Considered and NOT taken** — it occupies the same role Operate already holds for this tab (round two's §T) and adding it would be a second ledger reference doing one job. Named so the co-ordinating pass knows it was weighed |
| `b5596342-d1be-41fa-b436-87e70c9cb073` · `7a8c99db-5ce7-4fa4-b491-8f1fcac18991` | Odin's Crow · 19–86 | archival hairline-rule discipline. **Not taken** — both are marketing pages and neither has a dependency structure; the bracket does the same job with a mechanism behind it |
| `cf15c67b-71cf-4a9b-aa37-d021f95e65d9` · `abe0e3bc-…` · `145ca264-…` | Relume sitemap family | ⛔ **deliberately NOT taken, second round running.** `/flows` owns `FlowCanvas.tsx`, a draggable node canvas; a tree here would fail the sameness rule. The bracket has two real axes and no dragging, which is what keeps them different |
| **flow `6988`** | **Voicenotes, "AI-assisted content search"**, `refero_get_flow`, **retrieved in full** | ⛔ **THE REFINE JOURNEY, READ PROPERLY RATHER THAN PARAPHRASED.** Step 3 surfaces **suggested questions** *and* reports `No results found` for the content half **at the same time** — the AI half and the record half are separately accounted for, which is exactly this product's constraint. Step 5: *"User edits the search input… AI suggestions and answers update for the new query… the system displays a matching post entry and an excerpt **with the search term highlighted**"* — refining **re-runs everything and the evidence is highlighted in place**. That is the journey behind Invention ② |

**Inherited from round two, not re-claimed and not re-opened:** Operate `a0f473eb` (the ruled sheet),
Rox `1a9e4b6e` (the citation on the claim, and the composer's scope pill), Wrike `2ba60270` (label
outside the bar), Perplexity `5c7acdfb` (the field as anchor), Krea `3a63b3fa` (the dark trail),
Typeform flow `5596` (review-before-commit). All still correct; all still partly unbuilt.

### Motion+ — URIs quoted exactly. ⛔ I could not read the bodies. The implementer must resolve every one.

| URI | MotionScore | what it is for here |
|---|---|---|
| `motion://examples/react/path-drawing` | **C** | the bracket's connectors drawing. ⚑ **Graded C — bound it:** at most 11 connectors, capped by `drafts.length`, never by data volume (motion rule 3) |
| `motion://docs/react/react-svg-animation` | docs | `pathLength`, named by SYSTEM-9 §④ as the source for a line drawn end to end |
| `motion://examples/react/line-graph` | **B** | the **hover annotation** on a plotted figure (P4). Uses `Cursor` + `AnimateNumber`; ⛔ **`Cursor` rejected**, annotation taken. Demo: https://examples.motion.dev/react/line-graph |
| `motion://examples/react/number-trend` | **A** | `AnimateNumber`'s `trend` prop forces spin direction — a re-price that went **up** spins up. Demo: https://examples.motion.dev/react/number-trend |
| `motion://docs/react/react-animate-number` · `motion://examples/react/number-counter` | docs · **A** | the block total and the selected total. `AnimateNumber` is already imported by `src/components/draw.tsx:5` — no install |
| `motion://docs/react/react-layout-animations` · `motion://docs/react/react-layout-group` | docs | the block re-ordering when a re-price changes the depth. `LayoutGroup` so the connectors and the blocks move off one clock |
| `motion://docs/react/react-scramble-text` | docs | a figure churning to settle when a re-price lands. Used on `/premium` only (`Tiers.tsx:4`) |
| `motion://docs/react/react-typewriter` | docs | `play?: boolean` so a **seeded** transcript renders finished and only a just-asked answer types — how this obeys standing rule 1. Installed (`motion-plus`), used nowhere |
| `motion://examples/react/exit-animation` | **S** | already the cited source at `AnalystChat.tsx:14`. ⛔ **That comment now documents a `.thinking` indicator that no longer exists — see B16** |
| **`motion://ui/react/nav-command-palette`** | Motion UI section, 3 files, deps `motion` + `@base-ui/react` | ⛔ **NAMED FOR THE CO-ORDINATING PASS, NOT INSTALLED — a tab agent may not run `npx shadcn add`.** *"A Cmd+K command palette with a fuzzy-filtered, keyboard-navigable list and a **shared-layout selection highlight**."* This is the finished object behind round two's S3 (⌘K reaching the Analyst). Sibling component: `motion://ui/react/command-palette`; overlay primitives: `motion://ui/react/overlay`. Demo: https://motion.dev/ui/sections/react-nav-command-palette. **Restyle to Pantara's palette, radii and three faces the moment it lands** |
| `motion.theme.ts` | — | every duration by name. `snap` 0.14s a tick and an ask · `ui` 0.26s the `+N` disclosure · `gentle` 0.58s the bracket drawing · `lively` 0.24s **only** a figure the record moved. **No raw duration anywhere** |

⛔ **Motion+ examples whose source was withheld from the free search and which I did not reconstruct:**
Dots Morph Button (B), Line graph (B), Copy Button (A), Number counter (A), Radix Tabs (B), Base UI Tabs
(B), iOS App Store (B), Navigation: Command palette, Feature expand bento. Demos are public and linked
above where relevant.

---

## SIGNATURE

# ⛔ THE SPINE — a column of evidence beside the answer, exactly as tall as the record it stands on, notched where the record is silent

**What it is.** A single narrow vertical rail down the left edge of the answer column. It is not a
decoration and not a scrollbar: **its height is the evidence.** Every settlement, approval row and
registry entry the answer actually read is one hairline tick on it, drawn in the domain hue of the row
it represents. Fifty-nine rows is a dense, banded, unmistakably *tall* object. Four rows is four ticks
and a lot of nothing.

- **Each claim in the answer is joined to its own ticks by a drawn bracket** — Uniswap Cup's mechanism,
  where the connector is the graphic and the blocks sit adjacent to it. Hover a claim and its bracket
  and its ticks brighten while the rest drops back; hover a band of ticks and the claim it supports
  brightens. **The citation stops being a chip after a sentence and becomes a physical span of record.**
- ⛔ **AND THE PART THAT EXISTS NOWHERE ELSE IN THIS PRODUCT: WHERE A CLAIM HAS NO ROWS, THE SPINE HAS A
  NOTCH.** A cut clean through the rail, the width of the claim, carrying the reason in mono —
  `under three settlements` · `jurisdiction is not a column` · `no registry type fits`. A refusal is not
  a grey sentence underneath. **It is a hole in the object, at the height of the claim it refuses**, and
  it is the same shape whether the product declined to price something or cannot hold the question at
  all — the two cases carry different hues (`--color-delivered` for a gap, `--color-ink-3` for a
  refusal) and the same geometry.
- **The block's bracket hangs off the same spine**, so the nine drafts and the evidence they were priced
  from are one continuous object rather than two panels that happen to be near each other.

**Why it is the signature, tested against every other tab.** It is the only object in Pantara whose
*size is a count of rows* — it is not the Consensus cartogram, not the Race's rung ladder, not
`/flows`' draggable node canvas, not the Network map, not the Market's wall. And it is the only place in
the product where **the refusal is the visual event**, which is the entire reason this tab is not a
chatbot. ⛔ **A member across a room can tell a well-evidenced answer from a thin one without reading a
word, and can see exactly where it stopped.** The claim it draws is: *this answer is this tall, and here
is where it is hollow.*

It also closes three faults by construction: B8 (the header count becomes the object's height, so it
cannot be a slice), B9 (nothing can be truncated to four, because the ticks are the rows), and B15 (the
comparables the answer already computes are what the ticks are made of).

**Where the palette comes from.** Ground `--color-paper`; ticks in the twelve domain hues' `solid`;
claim brackets in `SURFACE_HUE.analyst.solid`; the notch's reason in `--color-ink-2` on paper; a gap
notch in `--color-delivered`. **`solid` fills, `deep` writes.** No colour from Uniswap Cup, none from
Equals.

⚑ **Round two's LATTICE is not superseded and should still be built.** The lattice plots the *block*
(price against order); the spine carries the *evidence* (rows against claims). Different artifacts,
different axes, one bracket language shared between them.

---

## TWO INVENTIONS

### ① VISUAL / MOTION — **the spine draws down, and it stops at every notch**

**Bound to:** a claim's row set being empty — `typeSettlements(d, t).length < THIN`, or an `UNHELD`
match from B4. Never to arrival.

**At rest it is finished** (standing rule 1): the spine is at full height, every tick at its final hue
and position, every bracket complete, every notch already cut. **Nothing renders a start value.**

**What happens on a new answer only** (`play={justAsked}`): the spine draws top-to-bottom by `pathLength`
(`motion://examples/react/path-drawing`, MotionScore **C**) at `gentle` 0.58s; each claim's bracket
draws outward from the spine as that claim's ticks land, `stagger.tight` between ticks in one band.
⛔ **At a notch the draw does not skip it — it stops, the reason types in beside the cut with
`Typewriter` at `speed="fast"` (`motion://docs/react/react-typewriter`, `play` prop), and only then does
the spine resume below.** The pause is the information. A figure the record moved spins with
`AnimateNumber` `trend={1}` at `lively` — the one token allowed to overshoot, because a price found in
the record is the good news this product is about.

**Why it is not decoration (motion rule 2):** reversed it reads wrong — the spine would fill upward into
claims that have not been made yet, and the notch would close rather than open. **Direction carries the
order in which the record was read.**

**Count is bounded (motion rule 3):** ticks are capped at the spine's pixel height with a `+N` band
above it, brackets at one per claim (≤8), connectors at `drafts.length - 1` (≤11). Nothing scales with
`BRICKS.length`. ⚑ **path-drawing is MotionScore C, so this is the one animation on the tab that must be
profiled before it ships.**

**Reversed how:** delete the `notch` branch in the spine renderer and draw the rail continuous; the spine
becomes a plain evidence gauge and the refusal returns to being a sentence. One conditional.

### ② FUNCTIONAL — **THE READING: an answer becomes an object you can keep, hand over, and ask again**

⛔ **Nothing on this tab survives a reload — measured** (B1, steps C and D). The product's own copy
promises otherwise: `surfaces.ts:21` calls this *"the conversation through which most of Pantara is
used."*

**Bound to:** any answer that carries provenance — i.e. one computed from rows rather than a refusal or
a `generated: true` draft. A refusal is not saved, because there is nothing in it to re-run.

**What it does:**

1. **Keep** — an answer gains a `Keep this reading` control. It takes a name (defaulted from the
   question), gets `/analyst/r/<id>`, and appears as a **sheet tab** along the bottom of the tab
   (Equals `2df07af9`). The transcript stops being the object; the readings are.
2. **Re-run** — `Ask this again` recomputes it against today's record and shows a **diff**, because the
   answer to *"what does SEC.FUZZ settle at"* is a claim about a date:

```
SEC.FUZZ          £50,800 → £54,200    +£3,400    14 → 17 settlements
who has delivered  Ravi 19 → 21 confirmed          Bea unchanged at 14
LEG.EW.TOKEN      £19,900 → no price   narrowing left 2 settlements — under three
```

   ⛔ **And the third line is the point, and it is the one nothing else in this product does:** a re-run
   can **take a price away**. The spine grows a new notch in front of you. A product whose answers only
   ever get more confident is lying about what a record is.
3. **Attach** — a reading attaches to a brick, a block, a venture or a society, so the evidence travels
   with the work. `Post the block` attaches the reading that produced it, which closes B14's first exit:
   `/make` then opens with the block **and** with why these nine jobs at these prices.
4. **Cost, stated before you commit** — re-running is a question and costs `PRICE.analystQuestion`, shown
   on the control, per §X2. Keeping is free; asking again is not.

**The chain, followed through (lens 4):** reading → attached to a block → block posted to `/make` →
`/make`'s acceptance panel (`page.tsx:79–95`, static today) reads the reading's prices and goes live →
re-running the reading moves which drafts fall inside your own floor and ceiling, and the count moves.
**Four mechanisms that already exist, wired to each other for the first time.**

**Why it answers the founder's note better than a rail slot does:** the Inbox is central because things
accumulate there. Give the Analyst the same property and it stops being a page you visit. The rail slot
(round two's S4) is still right — but a tile pointing at a place that keeps nothing is why it reads as
peripheral in the first place.

**Reversed how:** drop the `/analyst/r/<id>` route and the sheet tabs; readings fall back to being turns
in the transcript and every existing surface renders identically. Nothing else depends on them.

---

## PROPOSED — shared

Every item touches a file this tab does not own. Named, not edited. ⛔ **Round two's S1–S11 are all
still open and I am not restating them** — `rail.ts:13`, `progression.ts:62–66`, `Shell.tsx:113–121`,
`Switcher.tsx:106/116`, `consensus.ts:92–98`, `content.ts:786–794` (⚑ **this one landed** — `priceOf`
now reads `typePrice`, verified), `walk.mjs:250–270`, `ROUTES.md`, `MakeDesk.tsx:103–125`, `prim.tsx`'s
`Cite`, `SYSTEM-9.md` §③. The list below is new this round.

| # | file · line | change | why |
|---|---|---|---|
| **T1** ⛔ | `ROUTES.md` | `src/lib/ask.ts` **and** `src/components/Working.tsx` are both the Analyst's and **neither appears in the map**. `ask.ts` was created by round two's fix and the map was not regenerated | round two's S8 named `Working.tsx`; a second file has since appeared the same way. **Regenerating `ROUTES.md` should be part of closing any round, not a one-off** |
| **T2** ⛔ | `scripts/walk.mjs` | **A new rule: an animation's provenance comment must correspond to an animation that still exists.** `AnalystChat.tsx:13–20` documents a `.thinking` `steps()` keyframe; round two deleted every element carrying `.thinking`, and the comment and the CSS both survive. Rule 14 checks that an animation has a source; nothing checks that a source has an animation | a stale provenance block is worse than none — it makes a deleted mechanism look audited |
| **T3** ⛔ | `scripts/walk.mjs` | **A rule for offered prompts:** every string a surface prints as an example question must be driven through its own answer path and must not return a refusal. Two of this tab's five fail today (B2, B3) | *"a control that does nothing cannot be shipped"* extends to a control that does the opposite of what it offers |
| **T4** ⛔ | `src/lib/credits.ts` + wherever `METERING` is written | **Asking writes no metering row.** Measured: 189 credits before and after. `page.tsx:120` and `AnalystChat.tsx:132` both claim it does. The Clerk almost certainly has the same hole — its panel reads `0 calls` on a page whose whole argument is one pool | it is a shared mechanism claimed by at least two tabs and honoured by neither |
| **T5** | `src/components/prim.tsx` | `Btn` has **no hover state** — measured byte-identical on `Btn href="/premium"`. If that is true product-wide it is shared chrome, not this tab | — |
| **T6** | `SYSTEM-9.md` §③ | **Proposed addition, for the co-ordinating pass to decide once:** *"An absence is drawn, not written. A figure that is withheld occupies the space the figure would have occupied, and the reason sits in that space."* Round two proposed the same rule in different words (S11) and it is now load-bearing for two tabs' signatures | it would bind `/consensus` (thin rows), `/race` (unranked), `/network` (no edge) and `/money` (unsettled) identically, and it is the rule that catches B7 and B8 by eye rather than by audit |
| **T7** | `motion://ui/react/nav-command-palette` | **Install request.** 3 files, deps `motion` + `@base-ui/react`. Restyle to Pantara's palette, radii and three faces on arrival, then tell this tab where it landed | it is the finished object behind round two's S3, and a tab agent may not run `npx shadcn add` |
| **T8** | the shared Playwright browser | **Twenty-two agents drive one browser.** My first two measurement passes were corrupted by another agent's navigation and another's resize. Recommend the next round's brief require `browser_tabs: new` plus an atomic `setViewportSize → goto → evaluate` with `location.pathname` and `innerWidth` asserted inside the evaluate | two of this round's cheapest false findings were mine and I caught them; others may not |

---

## ROUND-9 ROW

| tab | round | notes | broken | proposed | signature | inventions |
|---|---|---|---|---|---|---|
| `analyst` | 3 | `notes/analyst.md` | 18, of which **B1 is a regression from round two's own fix** and **B4 is the product inventing an answer** | P0 centrality via a durable object · P1 the ask stops navigating · P2 the block as a bracket · P3 evidence gets a place · P4 every hover means something · P5 −1048px dead column | **THE SPINE** — evidence as tall as the record, notched where it is silent | ① the spine draws and stops at every notch ② THE READING — an answer you can keep, re-run, diff and attach |
