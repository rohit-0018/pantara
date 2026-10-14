# inbox — round 3

*Read-only. Route `/inbox`, HTTP **200**, no console errors or page errors at either width.
Files owned: `src/app/inbox/page.tsx` · `src/components/InboxView.tsx` · `src/components/Outside.tsx` ·
`src/lib/outside.ts`.*

⛔ **HOW THESE NUMBERS WERE TAKEN, BECAUSE IT MATTERS THIS ROUND.** The shared Playwright MCP browser is
one page context and twenty-one agents are driving it; three of my first reads came back from `/make`,
`/societies` and `/workroom`. **Every number below was taken from a private Chromium launched from the
repo's own `node_modules/playwright` in a throwaway context**, so nothing here can be another tab's page.
Scripts are in the session scratchpad (`inbox-r3-measure.mjs`, `-interact`, `-detail`, `-final`,
`-verify`, `-verify2`). ⚑ **Worth passing to the other tabs: the shared browser is not safe for
measurement this round.**

---

## ⓪ THE ONE-LINE VERDICT

**Round two asked the tab to earn its centrality and fixed the two faults that made it embarrassing.
Round three's finding is that the remaining problem is not a list of bugs — it is that the Inbox has
chosen the wrong primary object.** It is built around *conversations*, of which it shows 4 of 20; the
thing it is named for — the seven answers — is below the fold at both widths, drawn as seven pastel
cards with one identical orange `Accept`, and **not one of them says what it is worth.** Five of the
seven resolve to a job carrying a price, a state, a deadline, an escrow flag and two approval
timestamps. The tab renders the code and throws the rest away. **£758,620 is sitting on this screen and
the screen does not know.**

---

## ① MEASURED

### 1440 × 900

| what | measured | how |
|---|---|---|
| document height | **1673px** (1.86 screens) | `documentElement.scrollHeight` |
| horizontal overflow | none — `scrollWidth` 1440 = `clientWidth` 1440 ✔ | |
| `h1` *What needs an answer* | y=104, **40px** | |
| `h3` *Waiting for an answer* | **y=855** — the tab's subject starts 45px above the fold | |
| interactive controls | 43 buttons · 28 links · **1 input** · 71 focusable | |
| nested scrollers | **2** — thread list, then the message pane inside it | |
| thread list (`InboxView.tsx:106`) | **20 rows, `scrollHeight` 2170px in `clientHeight` 540px — 1630px (75%) hidden, 4 rows visible** | |
| its bottom edge | row 5 *Kestrel* spans **462→561 in a 540px box — cut in half.** `mask-image: none`, `::after content: none` | |
| dead paper under the left column | **82px** (column 584px, grid 666px) | |
| message pane | `scrollHeight` 521 in 504 — a second scroller | |
| **animations running at rest** | **0.** `document.getAnimations().length === 0` | |
| **the Inbox's own hue on the page** | **3 elements, 5,536px², 0.23% of the page** — and all three are chrome: the rail tile (68×72), the topbar dot (9×9), the header square (24×24). **Zero violet in the content** | |
| radii painted | `9999px` ×37 · `14px` ×29 · `20px` ×10 · `10px` ×8 — **and off-token: `2px` ×16, `3px` ×8, `5px` ×1, `20px 20px 20px 6px` ×3, `20px 20px 6px 20px` ×3** | |
| message bubbles | up to **592px at 14.5px ≈ 82 characters per line** in a 972px pane | |
| **timestamps in the open conversation** | **none.** A regex for `\d+[hdmw]`, `ago` and `HH:MM` over the pane's `innerText` returns `null` | |
| contrast failures | **8**, all one thing: white on brand `rgb(255,77,46)` at **3.31:1** where 4.5 is required — `Accept` ×7 and `Cut a job from this` ×1. `Btn tone="brand"`, `prim.tsx:184`, so it is shared, not the Inbox's | |
| the three counts on one screen | rail **25** · header **20 unread / 7 waiting / 6 derived** · topbar **20 unread** | |

### 390 × 844

| what | measured |
|---|---|
| document height | **3495px** (4.14 screens) |
| horizontal overflow | none ✔ |
| `h3` *Waiting for an answer* | **y=1478** — 1.75 screens down |
| thread list | 2137px in **484px** — 1653px (77%) hidden, **4 of 20 rows visible**, row 5 *Kestrel* spans 429→528 and is **cut through its preview line** |
| **the composer input** | **134px wide** in a 318px form, beside *Cut a job* (94px) and *Send* (70px), `flex-wrap: nowrap` — it cannot wrap |
| **controls under 44px tall** | **40 of 61.** Lens chips 32 · `Accept`/`Decline` 32 · `Look first` 32 · `Book a call` 32 · `Cut a job from this` 32 · `Send` 40 · `Cut a job` 40 · every `MemberName` link 26–28 |
| nested scrollers stacked vertically | 3 on one 844px screen |

### ⛔ A MEASUREMENT CORRECTED, BECAUSE A WRONG NUMBER IS WORSE THAN NONE

My first contrast sweep reported **two 1.0:1 white-on-white failures** — `04` and `Inbox` on the rail.
**Both are artefacts and I did not file them.** The rail tile is an **absolutely-positioned sibling**
(`position:absolute; inset:0; background:rgb(139,71,224); 68×72`), not an ancestor, so an ancestor walk
misses it. Verified two ways: the sibling's computed background, and **real pixels sampled from a
screenshot — `(34,40)` returns `[139,71,224]`.** White on `#8b47e0` is **5.16:1** and passes.
⚑ **This is the shape that has produced thousands of false positives in this product: a `layoutId`
indicator painted behind its own label. Any contrast tool used this round must composite
absolutely-positioned siblings or it will lie.**

---

## ② WHAT ROUND TWO FIXED, AND WHAT IT DID NOT

**Fixed, verified on the rendered page — I am not re-filing these:**
- **The resting state.** One row is selected (`selectedRows: 1`), the People lens holds 20 non-society
  rows, the panel shows *Scope on the indexer* — a direct thread. Switching Societies → People carries
  correctly in both directions (`The Assurance Room` ↔ `Scope on the indexer`, 1 selected each time).
  `InboxView.tsx:75` resolves against `list`. **Correct and complete.**
- **The composer.** One box. Typed *"Does Enter send this?"*, pressed Enter: the string is in the
  document, the sent line renders, the input is cleared. **Correct and complete.**
- `?open=unread` → *Price before posting*; `?open=derived` → *Public mempool, auditable*;
  `?open=requests` → `scrollY 773`. All three entry points work.

**⛔ NOT fixed, and the numbers have moved without the definitions being fixed.** Stated once, compactly,
with fresh arithmetic rather than re-narrated:

| round 2 | status now | fresh measurement |
|---|---|---|
| B3 answering moves no number | **live** | Accepted one request: header stays `7 / 20 / 6`, rail stays `25`. Only the card count drops. `Accept` and `Decline` produce byte-identical outcomes |
| B4/S2 two definitions of unread | **live, and worse** | `Shell.tsx:19-28` gives `25` = 18 members-only unread + 7 open requests. `page.tsx:51,67` gives `20` unread over `members.includes(ME) \|\| kind==="society"`. Gap = **2 society threads whose roster does not contain ME**. The rail silently folds the 7 requests in; the topbar does not. Three numbers, 24px apart. ⚑ `Shell.tsx:23-25` carries a comment saying "One definition now" about `work` — and breaks the same rule on the next line |
| B5 Outside deletes the seven answers | **live** | Click Outside: `waitingSectionPresent: false` while the header still reads `7 waiting on you`. `InboxView.tsx:84` early-returns above the `pending` block at `:216` |
| B6 `Connect` is a `<span>` | **live** | `{tag:"SPAN", clickable:false, cursor:"auto"}` |
| B7 the list is silently truncated | **live, and worse** | round two: 1939px in 540. Now **2170px in 540**, 20 rows, 4 visible, row 5 cut in half, no mask, no "N more" |
| B8 identical previews | **live** | All four society rows preview the same 60 characters: *"Raising it does not remove anybody. It changes the door, not…"*. Two venture rows (*Kestrel*, *Tideline*) both preview *"Read it. It is exactly what I think it says and I still want it."* |
| B9 roster truncated with no overflow | **live** | `InboxView.tsx:151` `slice(0,6)`; a row claims **27 people** (*Kestrel*); `anyOverflowPill: false` |
| B10/S6 the contract room panel | **live** | `grep -rn 'kind: "contract"' src/` still returns nothing. The panel describes the mechanism and links to `/clerk` |
| B11 figures with no denominator | **live** | `Direct messages 53` · `Introductions 63`. **The denominator is 63 and it is printed one row below as another figure.** `page.tsx:35` computes `active` and throws its length away |
| B12/S8 radius grammar | **live** | `role="switch"` at `10px` (`Outside.tsx:78,84`); the unread mark at `3px`; `Chip`'s hue tick at `2px`; bubbles at `20px 20px 20px 6px` |
| B14/S7 the Analyst is an email contact | **live** | A chip reading **`Pantara 0`** under *"Already on Pantara"* |
| B16 society thread has no room link | **live** | `a[href^="/society/"]` on the Societies lens: **`[]`**. `open.society` is carried and unused |
| S1 the Inbox and the Analyst are one colour | **live** | `palette.ts:57` `inbox: DOMAIN_HUE.FE` `#8b47e0`; `:65` `analyst` `#6d4bff`. On the Outside lens the only saturated band on the page is the Analyst's iris |
| no hover on the People/Societies views | **live** | 20 thread rows and 7 request cards: `bg` and `transform` unchanged on hover, all of them. `.hoverable` (`globals.css:255`) exists and is not used here |

⛔ **AND ONE CORRECTION TO ROUND TWO'S PROPOSED CODE, BEFORE THE IMPLEMENTING PASS TYPES IT.** Its verb
table specifies `tone: "seal"` for `verification`. **`Btn` has no `seal` tone** — `prim.tsx:168` is
`"ghost" | "solid" | "brand" | "quiet" | "danger"`. `seal` exists on `Chip` only (`prim.tsx:113`). Use
the corrected table in §④ below.

---

## ③ BROKEN — new this round

### N1 · ⛔ THE FIRST CARD ON THE TAB OFFERS TO HAND YOU A JOB THAT IS ALREADY SETTLED AND PAID
`src/lib/content.ts:466`.

```ts
const t1 = pick(rr, BRICKS.filter((b) => b.transferable));
mk("hand-on", t1.code, `Wants to hand you ${t1.code}. The issuer marked it transferable at issuance,
   so the offer is valid — but you have to accept it.`, { brick: t1.code });
```

`transferable` is set at issuance and never cleared. There is **no state filter**.

**Reproduce, and I verified it twice.** The card resolves to **CP-0738**. Open `/brick/CP-0738`: the
state line reads **`Settled · Both ticked, and paid`**, the timeline carries `Posted` `Paid` `Ticked`
`Ticked`, posted 22 Jun 23, value **£648,120**. A settled job cannot be handed to anybody — both
parties have ticked it and the money has moved. The Inbox's first card asserts an act the object cannot
receive, and asserts that the offer *"is valid"*.

⛔ **And it is not cosmetic.** CP-0738 is **£648,120 of the £758,620 sitting on this tab — 85%.**
Fixing the filter changes the headline figure in §④ by **6.9×**.

**Same shape, `content.ts:470`:** the `call` request picks from `b.holder === ME` with no state filter
and lands on **DS-0108**, whose page reads `Both ticked`. A call about a closed job is defensible; a
hand-on of a settled one is not. Both want `state` in the filter.

### N2 · ⛔ NOT ONE MESSAGE IN THE CONVERSATION CARRIES A TIME
`src/components/InboxView.tsx:168-205` renders `msg.body` and `msg.brick`. `msg.at` is carried onto the
client at `page.tsx:59` and **never read**.

**Measured:** a regex for `\d+[hdmw]`, `ago` and `HH:MM` over the message pane's `innerText` returns
`null`. The list row says `1d`; inside the thread there is nothing. On a tab whose `h1` is *What needs
an answer*, you cannot tell whether *"Read. The third one is the only one I would argue with"* arrived
an hour ago or nine days ago — and that is the single fact that decides whether it needs an answer.

### N3 · ⛔ THE OUTSIDE VIEW LIFTS THE ROW WHOSE BUTTON IS NOT A BUTTON
`src/components/Outside.tsx:142` + `globals.css` `.os-svc:hover { transform: translateY(-2px) }`.

**Measured:** hovering the WhatsApp service row moves it — `transform: none` → `matrix(1,0,0,1,0,-2)`.
That row contains the ink-filled `Connect` pill, which is a `<span>` with `cursor:auto`. **The row
promises a click and there is nothing to click.** A dead control is rule 13; a dead control that
animates under the cursor is worse, because the animation is the affordance.

⚑ **And the same measurement shows the tab is internally inconsistent about hover.** Outside has four
hover rules (`.os-msg:hover` background, `.os-svc:hover` lift, `.os-chip/.os-act:hover` brightness+lift).
The People and Societies views — 20 rows and 7 cards, the tab's main surface — have **none**.

### N4 · ⛔ FORTY OF SIXTY-ONE CONTROLS ARE UNDER 44px AT 390
Measured heights: the three lens chips **32px**, `Accept` **32**, `Decline` **32**, `Look first` **32**,
`Book a call` **32**, `Cut a job from this` **32**, `Send` **40**, `Cut a job` **40**, every author link
**26–28**. The one control that is 44px is the composer input — which is 134px wide. **The tab's entire
decision surface is a 32px target on the width where a thumb makes the decision.**

### N5 · ⛔ THE UNREAD ENCODING IS DOUBLED AND ONE HALF OF IT IS INVERTED
`src/components/Outside.tsx:193` (outline) and `:198` (dot). Measured across the five rows:

| row | outline | dot | label |
|---|---|---|---|
| Amaka Nwosu | **none** | crimson | **WORTH ACTING ON** |
| Tomás Ferreira | sky 1px | sky | WORTH ACTING ON |
| Priya Raghunathan | crimson 1px | crimson | WORTH ACTING ON |
| Nadia Osei | ink 1px | ink | — |
| Helmut Braun | **none** | crimson | WORTH ACTING ON |

The dot is painted in the **service** hue whether the message is read or not; the outline is the unread
signal. So the row carrying the loudest label has the quietest frame, and five stacked rows wear four
different outline colours. Two encodings of one fact, one of them meaningless.

### N6 · ⛔ THE TAB'S DECISION SURFACE IS 41 TAB STOPS DEEP AND HAS NO SHORTCUTS
Measured index into `querySelectorAll('a[href],button:not([disabled]),input,…')`, 71 focusable in total:
People chip **12**, composer **41**, first `Accept` **44**. No `j`/`k`, no arrows, no `⌘↵`, no digit
keys. Fernand — the reference this tab already cites — puts `G then S`, `G then K`, `?` on its own
menu. A triage surface with no keyboard is not a triage surface.

### N7 · TWO OBLIGATIONS WITH THE SAME COUNTERPARTY ARE DRAWN AS STRANGERS
**Measured:** card 1 (`hand-on`, CP-0738) and card 5 (`verification`, IN-0171) are both from
**Lucía Fernández-Ortiz**. They render ~200px apart in different pastel grounds with no relation drawn,
and nothing anywhere on the Inbox answers *"what is open between me and Lucía?"* — which is the only
question a both-parties-tick product is actually about. This is the gap `INV-2` fills.

### N8 · SMALLER, ALL MEASURED
- The `Outside` chip is the **only lens with no count** while 3 of its 5 messages are unread. `Chip`'s
  `count || undefined` idiom cannot render a zero either (`prim.tsx:110`).
- `Book a call` and `Cut a job from this` render on a 27-person venture room, where neither verb has a
  counterparty. They are also not keyed by `open.id`, so `ActBtn`'s `did` state survives a thread change
  (`InboxView.tsx:162-163`).
- Two of seven cards have no `Look first` because they carry a society rather than a brick — the button
  row is ragged between otherwise identical cards.
- The grid is `repeat(auto-fill, minmax(304px,1fr))` — 7 cards lay out 4 + 3, leaving a hole
  bottom-right at 1440.
- `page.tsx` dead code: `Room`, `H`, `Chip`, `Refusal`, `VENTURES`, `SOCIETIES`, `BRICKS`, `SpringNum`
  each occur exactly once — the import. `Fig` (`:153-160`) is declared and never called.
  ⛔ **The Inbox imports `Room` and renders zero rooms.** That is the mechanical cause of the 0.23%.
- `InboxView.tsx:6,9,10`: `Refusal`, `Money`, `StateMark`, `DomainMark`, `SpringNum`, `Mark`,
  `DOMAIN_HUE` import-only. `outsideCount` (`:49`) is in the prop type and never read.
- The topbar says *"You are in **The Inbox** · 20 unread"* and 55px below it the page says
  *"THE INBOX / What needs an answer"*. The identity is stated twice on one fold.

---

## ④ PROPOSED — WHAT THIS TAB SHOULD BECOME

### ⛔ THE DECISION I AM RE-OPENING (Lens 6)

**The Inbox is built around conversations, and a conversation is not this product's unit of obligation.**

The measurements say the shape is not working: 4 of 20 rows visible, 75% of the list hidden with no
affordance, 82px of dead paper beneath it, a second scroller inside it, 82-character lines, no
timestamps — and the thing the tab is *named for* pushed below the fold at both widths to make room for
it. A navigation column that hides four fifths of itself is furniture, not navigation.

**On Pantara the atom is a LOOP between you and one counterparty:** a tick you owe, a tick owed to you,
a job in somebody's hand, an offer unanswered. Every one of those already carries a price, a state, a
deadline and two approval timestamps in the seed. **The Inbox renders the code and discards all of it.**

> # ⛔ **THE INBOX BECOMES A LEDGER OF OPEN LOOPS. THE CONVERSATION LIST SURVIVES AS ITS SECOND BAND, NOT ITS FIRST.**
> *Nothing is removed. The list stops being the subject and becomes the reference material, which is what
> a member actually uses it for: you open a thread to decide an answer, not the other way round.*

### P1 · BAND ONE — **THE LINE** (the only place the ground moves)

`Room`-height band, full width, `--r-room`, ground `SURFACE_HUE.inbox.room`, text `.deep`. It is the
tab's one coloured object and it replaces the three abstract figures with three figures that decide
something.

```
7 waiting on you        £758,620 sitting on these answers        the oldest has waited 9 days
```

⛔ **The middle figure is real and I computed it from the rendered brick pages**, not from the seed:
CP-0738 £648,120 · DS-0108 £25,700 · IN-0171 £18,700 · LE-0248 £33,200 · DS-0129 £32,900 = **£758,620**
across the five requests that carry a brick; the two that carry a society carry no money, and the line
must say so — **`5 of 7 carry a job`** — because `SYSTEM-9 §⑤3` requires the denominator.
⚑ **Fix N1 first.** With the settled CP-0738 excluded the true figure is **£110,500**, and shipping
£758,620 would be the largest unearned number in the product.

Everywhere else on the tab the ground stays paper and the violet is spent at **full strength on the
rules, the marks and the bar** — Operate's rule, quoted in §⑥: *"reserve [the saturated colour] for
functional highlights and interactive states"* rather than washing a section in it. This is a
**considered departure from round two's P6**, which proposed four coloured blocks: the request rows
carry seven domain hues of their own and a violet ground underneath them would fight every one. Flagged
to the co-ordinating pass as **S-A**.

### P2 · BAND TWO — **THE LEDGER**, grouped by clock, each group carrying its own subtotal

19–86's table (`7a8c99db`) and Square's transaction ledger (`8346853b`), which is exactly the missing
mechanism: **a group header that carries the sum of what is under it.**

```
OVERDUE                                                    2 · £51,900
────────────────────────────────────────────────────────────────────────
◪  Lucía Fernández-Ortiz   asked you to tick IN-0171        Delivered   £18,700   ▓▓▓░░  9d   [Tick it too] [Raise a dispute] [Read the thread]
◪  Amara Diallo            opened a dispute on LE-0248      Disputed    £33,200   ▓░░░░  7d   [Open the file] [Withdraw]

THIS WEEK                                                  3 · £58,600
────────────────────────────────────────────────────────────────────────
…

NO CLOCK — a room decides these                            2 · —
```

- one **row**, not a card: `padding: 5px 0 8px`, `border-bottom: 1px solid var(--color-line-2)` — 19–86's
  Table Row, at Pantara's line token rather than its pure black.
- the **kind mark** is the small dot marker 19–86 uses, painted in that request's existing `KIND_HUE`
  (`InboxView.tsx:35-39`), so the seven hues survive at full saturation as **marks** instead of as seven
  pastel grounds fighting each other.
- the brick column carries `code · state · price` — `StateMark` and `Money` are already imported into
  `InboxView.tsx` and never called.
- the bar is **`Deplete`** (`draw.tsx:202`, real signature `{elapsed,total,overdue,height,hue}`) against
  the counterparty's actual window: a `verification` against the brick's delivery clock, an `offer`
  against `expires`, a `call` against the proposed time. **The bar is their wait, not your to-do.**
- the group buckets are computed from those windows. ⛔ **I have one real deadline —
  `DS-0129: 31 days left · due 13 Oct 2026`** — so the bucket counts above are the shape, not figures;
  the implementing pass computes them. I am not inventing numbers.
- the rows **sort by the bar**, so the first thing on the tab is the thing closest to running out.

**And the verb pair is per kind — round two's table, corrected so it compiles:**

```tsx
/* ⛔ `Btn` tones are "ghost" | "solid" | "brand" | "quiet" | "danger" (prim.tsx:168).
   There is no "seal" tone on Btn — it exists on Chip only. Confirm green means
   ONE thing (SYSTEM-9 §②), so verification gets it as the row's MARK, and its
   verb stays a plain solid. A disagreement is never "accepted". */
const VERBS: Record<RequestLite["kind"], { yes: string; no: string; tone: BtnTone; then: string }> = {
  "hand-on":             { yes: "Take it on",        no: "Leave it",        tone: "brand",  then: "It is in My Work" },
  invitation:            { yes: "Join the room",     no: "Not now",         tone: "brand",  then: "You are in" },
  "society-application": { yes: "Admit them",        no: "Refuse",          tone: "brand",  then: "Admitted — the roster moved" },
  call:                  { yes: "That time works",   no: "Propose another", tone: "brand",  then: "It is in the Workroom" },
  verification:          { yes: "Tick it too",       no: "Raise a dispute", tone: "solid",  then: "Both ticked — settlement released" },
  dispute:               { yes: "Open the file",     no: "Withdraw",        tone: "danger", then: "Held settlement stays held" },
  offer:                 { yes: "Give them the job", no: "Decline",         tone: "brand",  then: "Hold written, clock started" },
};
```

### P3 · BAND THREE — **THE CONVERSATIONS**, kept and unclipped

Remove `maxHeight` from `InboxView.tsx:106`. The page becomes **one scroller instead of three**. The
82px of dead paper goes because the column is no longer fighting a fixed height. Where the list must
still bound itself at 390 it ends in a **real row**, never a cut card:

```tsx
{hidden > 0 && (
  <button type="button" onClick={() => setShowAll(true)}
    style={{ height: 44, borderRadius: "var(--r-sm)", background: "var(--color-sunk)",
             fontSize: 12.5, fontWeight: 650, color: "var(--color-ink-2)" }}>
    {hidden} more {hidden === 1 ? "conversation" : "conversations"}
  </button>
)}
```

- **44px, not 40** — see N4. Every control on this tab goes to 44 at 390, and the composer at 390 wraps
  to two lines so the input takes the full 358px instead of 134.
- the four lenses become **`Waiting 7 · Conversations 20 · Rooms 4 · Outside 5`** — Fernand's own tab bar
  (`8f21d0f7`: `Inbox 2 · Waiting for answer 0 · Jukebox 1 · All`) **shows the zero**, and it is right: a
  zero queue is information. Needs `Chip` to render `count={0}` (**S3**).
- each row keeps a right-aligned **kind tag** in that hue's `room`/`deep` pair, so the six venture rooms
  stop pretending to be people under a chip that says People.
- rows get `.hoverable` (`globals.css:255`) — it exists, it is used elsewhere, and it is not used here.

### P4 · THE THREAD BECOMES A DOCUMENT, AND EVERY LINE CARRIES ITS TIME

Replace the bubble pair (`InboxView.tsx:181-204`). Three measured reasons: the open society thread is
four speakers all "not me", so every bubble is the same grey shape in one column and the metaphor
carries nothing; venture rooms hold up to 27; and the bubble costs two off-token radii. Fernand's
document row (round two's `e5e582d8`) scales to any number of speakers.

⛔ **And it fixes N2 in the same move: author, `ago(msg.at)` and `You` on one line above the body.**
`ago` is already imported in `page.tsx:13`. Cap the body at `68ch` — measured 82 today.

The header becomes verbs rather than two pills, using Operate's **Ghost Button** (*"transparent
background, text, no padding"*): `Mark read · Mute · Leave`, plus `Open the room →` linking
`/society/${open.society}` — the value is carried and unused (B16) — and `Book a call` / `Cut a job`
shown only where a counterparty exists.

### P5 · KEYBOARD, BECAUSE A TRIAGE SURFACE WITHOUT ONE IS NOT ONE (N6)

`j`/`k` move down and up the ledger · `Enter` takes the row's `yes` · `Backspace` takes its `no` ·
`.` defers with a date · `⌘↵` sends in the composer · `?` opens the map. Every shortcut is printed as a
`<kbd>` on the control it drives, Fernand's way — so the tab teaches itself.

---

## ⑤ MOTION — every piece named, every one bound to a condition

Measured at rest: **`document.getAnimations().length === 0`** and no hover state on 27 interactive
elements. There is no perpetual motion to remove and nothing showing a start value — the tab is correct
at rest and simply silent. Each row below names its condition; none animates on a count that scales with
data (`SYSTEM-9` motion rule 3 — the ledger is 7 rows, bounded by `REQUESTS`).

| what moves | when | token | source |
|---|---|---|---|
| the two line figures | a request is answered | `lively` | `AnimateNumber` — **real signature read on disk**, `node_modules/motion-plus/dist/react-entry.d.ts:60-108`: `trend`, `format` (full `Intl.NumberFormatOptions`, so GBP is native), `prefix` |
| the answered row's amount → the line's figure | on decide | `ui` | shared `layoutId`, `motion://examples/react/shared-layout-animation` (MotionScore B) |
| the row leaving, the ledger closing behind it | on decide | `ui` | `AnimatePresence mode="popLayout"` — already correct at `InboxView.tsx:222`; only the exit vector is new |
| the group subtotal re-summing | on decide | `lively` | same `AnimateNumber` |
| the lens indicator sliding | chip change | `snap` | `motion://ui/react/smooth-tabs` — **a Motion UI component; a tab agent may not run `npx shadcn add`, so this is a request to the co-ordinating pass (S5)** |
| a ledger row's hover | pointer | `snap` | `.hoverable`, `globals.css:255` — exists, unused here |
| the depleting bar's last tenth | `p < 0.1` | `ambient` | `Deplete`'s own `drain-hot`, `draw.tsx:202-215` — already built, already correct at rest |
| the thread opening | row click | `ui` | `AnimateView`, `motion-plus/animate-view`, already mounted in `PageIn.tsx` |

⛔ **AT REST every one of these renders its finished value.** The figures are the real server-rendered
counts, the `StackBar` segments are at true width (`draw.tsx:165` — *"Segments are at their true width at
rest"*), the `Deplete` bar is at its true remainder.

---

## ⑥ REFERENCES

### refero — opened this round, with what each supplied

| id | what it is | supplied |
|---|---|---|
| **`8f21d0f7-38dd-4109-acef-fca04b4e7845`** | **Fernand, conversation LIST** (`?is=opened&order=priority`) — image opened full. ⛔ **Round two cited Fernand's conversation DETAIL; this is a different screen and it is the one that matters** | ⛔ **`Inbox 2 · Waiting for answer 0 · Jukebox 1 · All` — "waiting for answer" is a first-class QUEUE with its count, SHOWN AT ZERO.** No second pane at all. One wide spacious list, hairline dividers, no cards. Right-aligned status pill + relative time + assignee on every row. `order=priority` — sorted by urgency, not recency. Keyboard map (`G then S`, `?`) in its own menu → **P2, P3, P5** |
| **`8346853b-4340-4f7b-a2de-19ed5da647a0`** | **Square, Transactions** — image opened full | ⛔ **the group header carries its own subtotal** (`Sunday, November 12, 2023 … $7,032.64`). Three big KPI figures in a row with small-caps labels under them — `16 COMPLETE TRANSACTIONS · $13,109.92 TOTAL COLLECTED · $11,181.20 NET SALES`. Flat hairline rows, right-aligned currency, no cards for a ledger → **P1, P2** |
| **`7a8c99db-5ce7-4fa4-b491-8f1fcac18991`** | **19–86** — full style pulled. ⛔ *the furthest reference in the corpus from a pastel card grid* | *"Structure content primarily in tabular or list formats with clear 1px solid dividers."* Table Row: `paddingTop 5px, paddingBottom 8px, border-bottom 1px`. Table Header Cell: `paddingBottom 12px`, `border-bottom 1px`. *"small dot markers act as understated interface details."* *"Do not use a pageMaxWidth."* One monumental figure as the anchor. **TAKEN:** the ruled table, the row metrics, the dot as the kind mark, the single monumental figure. ⛔ **NOT TAKEN:** its `0px` radius, its achromatic palette, its single 400 weight, its pure black — `DESIGN.md` and `SYSTEM-9 §②` both bind and a reference never decides what colour this product is |
| **`a0f473eb-0310-4df5-b5f6-5bc124ad5954`** | **Operate** — full style pulled | *"digital ledger… fine ruled lines… like a technical chart or archived record sheet."* ⛔ **`Accent Violet #433787 — highlight elements, used sparingly`** and *"Do not use saturated [colour] as generic background colours for large sections; reserve them for functional highlights and interactive states"* → **the argument for P1's one band + full-strength marks instead of four washed blocks.** **Ghost Button**: *"transparent background, text, 0 radius, 0 padding"* → the inline act in P4. ⛔ **NOT TAKEN:** its inset-shadow elevation (`SYSTEM-9 §②`: no shadow, and an inset one is still one), its greens, its three custom faces, its `#e0e0e0` canvas |
| `5b7eef4c`, `37b7f077`, `e0937c40`, `e64e1844`, `21833669` | Equals, Monarch, Linear members, Column reporting, GlossGenius sales | surveyed, **not taken** — all are three-column admin tables, i.e. nearer to what this tab already is than the four above |
| `c9117dcf` · `e5e582d8` · `b07c57cd` · `b0107c63` · `8e5c66ea` | Twist · Fernand detail · Fernand composer · Intercom · FORA | **round two's, inherited not re-derived.** Fernand detail still supplies P4's document row; FORA's block rule is **partly overruled** by Operate for the reason in P1 (flagged **S-A**, not decided unilaterally) |

Searches run (all `platform:"web"` where required): *account statement ledger rows with running balance
and amount owed per counterparty* · *approval queue one card at a time with stack of remaining items* ·
*single column list of open items grouped by urgency with large type and right aligned amount* · *escrow
disputes and pending confirmations dashboard where each row shows the amount held*; styles: *editorial
magazine layout with large coloured panels, no shadows* · *index page with numbered entries hairline
rules and monospaced figures, archive or almanac feel*; flows: *reviewing and approving a pending request
that affects money* (**thin — 199 results, none about an obligation queue; nothing taken**).

### Motion+

⛔ **THE SOURCE GAP, STATED PLAINLY AS RULE 1b REQUIRES, AND IT IS THE SAME ONE ROUND TWO HIT.**
`mcp__motion-plus__search-motion-source` answers and returns `motion://` **resource links**, but this
session has **no `ReadMcpResourceTool`** — `ToolSearch` for it returns nothing — so I cannot resolve
them. **I have not read the source for any example below and I have not reconstructed one from its
description.** The URIs, exactly, for the co-ordinating pass to fetch:

```
motion://examples/react/shared-layout-animation      (MotionScore B)  → the amount travelling to the line
motion://examples/react/clerk-card-stack             (MotionScore S)  → popLayout with the card behind dimmed
motion://examples/react/animate-presence-modes       (MotionScore S)  → sync / wait / popLayout
motion://ui/react/smooth-tabs                                          → the lens indicator (needs an install, S5)
motion://docs/react/react-animate-number                               → AnimateNumber docs
```

⚑ **Motion+ disclosure, required by the docs server:** matching Motion+ examples exist whose source was
withheld from this session — **Number trend** (`https://examples.motion.dev/react/number-trend`),
**Number counter** (`/number-counter`), **Price switcher** (`/number-price-switcher`), **Radix Slider
with AnimateNumber** (`/number-radix-slider`), **Line graph** (`/line-graph`). Those demo pages are
public. Full source is a Motion+ benefit (`https://motion.dev/plus`, a one-time payment, not a
subscription) delivered through the Motion+ MCP server.

**What I CAN cite as real source, because it is on disk in this tree:**

| resource | what I read |
|---|---|
| `motion-plus` **2.12.0** at `node_modules/motion-plus/` | `react-entry.d.ts:540` exports `AnimateNumber, AnimateText, Carousel, Cursor, ScrambleText, Ticker, Typewriter, …`. `AnimateNumberProps` at `:70-108`: **`trend: number \| ((old,value)=>number)`** (`-1` = always spin down), **`format: Intl.NumberFormatOptions`** (so `{style:"currency",currency:"GBP",maximumFractionDigits:0}` is native), `prefix`, `suffix`, `transition`. Already imported by `draw.tsx:5` |
| `motion.theme.ts` | read in full. `snap .14 / ui .26 / gentle .58 / lively .24 / ambient 1.9`, `travel.hover 3`, `stagger.base .045`, `reducedMotion:"calm"`. **Every duration above resolves by name; no raw timing is proposed** |
| `src/components/draw.tsx` | `StackBar` (`:166`) — *"Segments are at their true width at rest"*, `parts:{label,value,hue,display}[]`, `radius` defaulting to `--r-pill`. `Deplete` (`:202`) — `{elapsed,total,overdue,height,hue}`, warms as it empties, `drain-hot` in the last tenth |
| `src/components/prim.tsx` | `Btn` tones `:168`; `Chip` `:110-140`; `Money` `:34` |

---

## ⑦ SIGNATURE — **THE BALANCE**

⛔ *`SYSTEM-9 §③4`: a tab with no signature object has not finished its round. Round two proposed the
derived roster and it was not built; it is still right and it belongs to band three. Band one needs its
own, and this is it.*

**One 4px rule, full-bleed under the line, split at a point.**

Left of the split, in the Inbox's violet `solid`: **what is waiting on YOU** — every open request
against you, summed in money. Right of the split, in `--color-line-2`: **what YOU are waiting on** —
every brick you have delivered and the other party has not ticked, every offer you made that is
unanswered, every dispute you raised. Two mono labels at the two ends, each with its count and its
figure. Nothing in the middle.

```tsx
/* The balance. It is StackBar (draw.tsx:166) — the product's own two-part bar,
   which is already correct at rest — laid full-bleed at 4px under the line.
   Composition and placement are the decision; the shape is the product's.
   19-86 (refero 7a8c99db) supplies the full-bleed ruled figure: "do not use a
   pageMaxWidth; allow content to span the full width". */
<StackBar height={4} radius="var(--r-pill)"
  parts={[
    { label: "waiting on you",  value: owedByMe,   hue: SURFACE_HUE.inbox.solid, display: money(owedByMe) },
    { label: "waiting on them", value: owedToMe,   hue: "var(--color-line-2)",   display: money(owedToMe) },
  ]} />
```

**Why it is the signature.** The Market has a wall, Money has a cascade, the Race has a ladder, the
Consensus has a cartogram — **nothing in this product weighs two sides against each other**, and the
Inbox is the only surface where two sides is the whole subject. It is readable from across a room in one
glance: *a long violet half means you are the bottleneck.* And it is a claim no other inbox on earth can
draw, because it requires a market where both parties tick and a job's holder is a first-class row.

⛔ **It is live and the movement is arithmetic.** Answering a request moves the split by exactly that
request's amount, and the figure at the end spins down by the same number (`INV-1`). It is the only bar
in the product whose movement you can check.

---

## ⑧ TWO DECISIONS OF MY OWN

*(Round two's two — the answer wake and the waiting clock — are unimplemented and still right. These are
new and do not duplicate them.)*

### INV-1 · VISUAL / MOTION — **THE SUBTRACTION YOU CAN READ**

**What.** The line's money figure is an `AnimateNumber` with
`format={{ style:"currency", currency:"GBP", maximumFractionDigits:0 }}` and `trend={-1}`. When a
request is answered, **that row's own amount travels up into the line's figure on a shared `layoutId`,
and the figure spins downward by exactly that amount as it lands.** The split in the balance bar moves
the same distance in the same frame.

```tsx
import { AnimateNumber } from "motion-plus/react";   /* 2.12.0, react-entry.d.ts:108 */

/* trend={-1} forces the digits DOWNWARD (react-entry.d.ts:60-68: "A negative
   number forces digits to always spin downward"). A total that things are
   waiting on should only ever be seen falling; auto-detect would spin it the
   short way and the direction would stop meaning anything. */
<AnimateNumber trend={-1} transition={t("lively")} className="fig"
  format={{ style: "currency", currency: "GBP", maximumFractionDigits: 0 }}>
  {owedByMe}
</AnimateNumber>
```

**Bound to:** `pending` (`InboxView.tsx:80`) and the money total derived from each request's brick.
**Reversed how:** drop the `layoutId` and the figure sets rather than spins — nothing is load-bearing on
movement. Under `prefers-reduced-motion` the travel collapses to 0 while `trend` still applies, so the
direction survives without the journey. **The test it must pass:** the number that leaves the row is the
number the line loses. If you cannot check the subtraction on screen, the animation is decoration and
should be cut.
**Sources:** `AnimateNumber` signature read on disk; travel from
`motion://examples/react/shared-layout-animation` (**URI named, source unread — see §⑥**).

### INV-2 · FUNCTIONAL — **THE PAIR: ONE PERSON, EVERY OPEN LOOP**

**The gap, measured (N7).** Lucía Fernández-Ortiz is the counterparty on **two of the seven** request
cards — a `hand-on` and a `verification` — and they render 200px apart in different grounds with no
relation drawn. Across the whole product, nothing answers *"what is open between me and this person?"* —
which is the only question a both-parties-tick market is actually about.

**What it is.** Every name on the Inbox — in a ledger row, a thread header, a roster square, an Outside
contact chip — opens **the pair**: one column for you-and-them, holding

- every thread between you, newest first;
- every request in either direction, with its verb pair live;
- every brick where one of you is issuer and the other holder, with state, price and both tick
  timestamps — `approvals: { issuer?, holder? }` already exists on `Brick`;
- **who is waiting on whom, as one sentence with numbers:** *"You are waiting on Lucía for one tick
  (£18,700). Lucía is waiting on you for one answer (£648,120)."*
- and the same balance bar as the tab's signature, scoped to the two of you — **so the signature object
  has two readings, the whole inbox and one relationship, and a member learns it once.**

**And the chain follows (Lens 4).** From the pair you can tick, answer, defer with a date, open the
thread, or cut a job — every one of those an act the product already has. Nothing half-built.

**Bound to:** `REQUESTS`, `THREADS` and `BRICKS` filtered to the two handles; no new data.
**Reversed how:** it is purely additive and reachable only by clicking a name. Remove the link and the
Inbox is exactly what it was; no other surface regresses.
**Why it earns its place:** the founder measures the Analyst against the Inbox's centrality. The Inbox
earns centrality only if it is the place where *unanswered obligation between two named people* is
visible. A list of unread messages is not that. A ledger of loops, each with its clock and its money,
and a view of any single counterparty's balance, is.

---

## ⑨ PROPOSED — shared

*For the co-ordinating pass. No tab agent edits these.*

| # | file | change | why |
|---|---|---|---|
| **S-A** | `SYSTEM-9.md §③1` | ⛔ **Clarify what "its ground" licences.** §③1 reads as *the tab may move its canvas*; for the Inbox that produces a violet wash under rows that each carry their own domain hue. Operate (`a0f473eb`) argues the opposite and I have followed it: **one band takes the ground, and elsewhere the hue is spent at full strength on rules and marks.** This partly overrules round two's P6 for this tab. **Decide it once, for everybody** — several tabs will hit it |
| **S-B** | `src/lib/content.ts:466,470` | ⛔ **`hand-on` picks `BRICKS.filter(b => b.transferable)` with no state filter and lands on CP-0738, which is `Settled · Both ticked, and paid`.** Add `&& !["settled","verified","returned","expired"].includes(b.state)`. Same for `call` at `:470`. **N1 — verified twice, and it inflates the tab's headline figure 6.9×** |
| **S1** | `src/lib/palette.ts:57,65` | `inbox` `#8b47e0` and `analyst` `#6d4bff` are the same colour to the eye; round two recommended the Inbox move and it has not. ⚑ **A second reason found this round: `inbox` IS `DOMAIN_HUE.FE`, so the Inbox's ground and a whole domain's content colour are one value, and `SYSTEM-9 §②` says a hue is a FIELD.** Several surfaces do this (`market:PR`, `record:IN`, `money:CP`) — worth deciding whether surface hues may reuse domain hues at all |
| **S2** | `src/components/Shell.tsx:19-28` | one definition of the Inbox badge. Rail **25** = 18 members-only unread + 7 requests; `page.tsx:51,67` gives **20** over a wider population; topbar **20**. Gap = 2 society threads whose roster excludes ME. ⚑ The same function's comment at `:23-25` claims "One definition now" about `work` |
| **S3** | `src/components/prim.tsx:110-140` | `Chip` cannot render `count={0}` — every call site uses `count \|\| undefined`. **Fernand `8f21d0f7` shows `Waiting for answer 0` and it is right.** Also `Chip`'s hue tick is `borderRadius: 2` (`:137`), off-token |
| **S4** | **new shared primitive — `Receipt`** | ⛔ **there is no receipt anywhere in this product.** Every writing act ends as an inline `ActBtn` pill, so an act on an element that *leaves the page* — every request row — has nowhere to report. Sources are Motion+ and withheld from this session: `motion://examples/react/toast-stack`, `/radix-toast`, `/base-toast`. **Must be fetched before it is built** |
| **S5** | **install** `npx shadcn@latest add @motion/smooth-tabs` | `motion://ui/react/smooth-tabs` for the lens indicator. A tab agent may not run it (it writes shared paths). Restyle to Pantara's palette, radii and three faces on arrival |
| **S6** | `src/lib/types.ts:453` · `InboxView.tsx:21` · `page.tsx:138-146` | `Thread.kind === "contract"` still has **no producer**; the "contract room" panel still describes it. Either `content.ts` mints one on acceptance, or the kind and the panel both go |
| **S7** | `src/lib/outside.ts:162` | `MEMBERS.filter(...).slice(0,4)` includes the `pantara` member → a chip reading **`Pantara 0`**. Exclude non-human members |
| **S8** | `src/components/Outside.tsx:75-85` | `role="switch"` at `--r-xs`, thumb at `--r-xs`. Radius grammar: interactive → `--r-pill` |
| **S9** | `src/app/globals.css` `.os-svc:hover` | ⛔ **the hover lift is applied to a row whose only affordance is an inert `<span>`** (N3). Either make `Connect` a control or drop the lift — an animation that promises a click it cannot honour is worse than a flat dead control |
| **S10** | `src/components/draw.tsx:30-58` | `SpringNum` re-implements `AnimateNumber`, says so in its own comment at `:53`, and lacks `trend` and `format` — both of which `INV-1` needs and both of which are real on disk |
| **S11** | shared, product-wide | **40 of 61 controls on this tab are under 44px at 390.** `Btn size="sm"` renders 32px and `Chip` renders 32px. This is `prim.tsx`, not the Inbox, so it is almost certainly every tab — **worth one measurement across all 22 before it is fixed 22 times** |
| **S12** | `src/app/globals.css:205-210` | `.noscroll` hides the scrollbar on a 2170px list in a 540px box with `mask-image: none` and no `::after`. If the class survives, the shared scroller needs a bottom edge-fade; the "N more" row is the Inbox's own (P3) |
