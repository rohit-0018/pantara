# inbox — round 2

*Read-only research pass. Route `/inbox`. Files owned: `src/app/inbox/page.tsx` ·
`src/components/InboxView.tsx` · `src/components/Outside.tsx` · `src/lib/outside.ts`.
Rendered and driven at 1440×900 and 390×844 against the running dev server on 3300.*

⛔ **THE ONE-LINE VERDICT, BECAUSE THE FOUNDER USED THIS TAB AS THE BENCHMARK FOR CENTRALITY:**
*"the Pantara Analyst should be as clear and as central as the Inbox."* **The Inbox does not
currently earn that.** At rest it opens on the wrong conversation, under the wrong filter, with
nothing in the list selected; its composer is a dead input; the seven things it says need an answer
are below the fold; answering one moves no number; and the only saturated colour on the surface
belongs to the Analyst, not to the Inbox. He is measuring the Analyst against a benchmark that is
itself unfinished. Round two's job is to make the benchmark true.

---

## MEASURED

*Numbers are from the rendered page, `getComputedStyle` and `getBoundingClientRect`, not from source.*

### 1440 × 900

| what | measured |
|---|---|
| document height | **1673px** (1.86 screens) |
| thread list (`.noscroll`, `InboxView.tsx:94`) | **18 rows, `scrollHeight` 1939px, `clientHeight` 540px** — 72% of the list, 13 of 18 threads, is clipped |
| that scroller's scrollbar | **hidden** — `.noscroll { scrollbar-width: none }`, `globals.css:189-190`. No fade, no count, no affordance |
| left column height vs right panel | **584px vs 666px** — 82px of dead paper under the list |
| grid columns | `310px 972px` (`InboxView.tsx:87`) |
| message pane | `scrollHeight` 712px in `clientHeight` 504px — a second nested scroller |
| `h1` "What needs an answer" | y=104, 40px |
| `h3` "Waiting for an answer" | **y=855** — the 7 answerable things start 45px above the fold on a 900px viewport |
| composer input | 744px × 44px at y=775 |
| running animations at rest | **15 elements, one keyframe name: `rise`** |
| elements painted in the Inbox's own hue `#8b47e0` | **3 backgrounds, 1 foreground. Total painted area 5,536px² = 0.23% of the page** |
| thread-row hover | `background rgb(255,255,255)` → `rgb(255,255,255)`, `transform: none` → `none`. **No hover state on any of 18 rows** |
| request-card hover | `rgb(255,233,227)` → `rgb(255,233,227)`, `transform: none`. **No hover state on any of 7 cards** |
| focus ring | `outline: rgb(255,77,46) solid 3px` — correct |
| tab stops before the first lens chip | **11** (rail + topbar); the composer is ~30 stops in, behind all 18 thread buttons. No `j`/`k`, no arrow keys |
| radii found off-token | `2px` ×14 · `3px` ×11 · `5px` ×1 · `20px 20px 20px 6px` ×7 |
| topbar / rail / header figures | topbar says **18 unread** · header figures **7 / 18 / 4** · rail badge **23**. Three numbers, two definitions |

### 390 × 844

| what | measured |
|---|---|
| document height | **3495px** (4.1 screens) |
| horizontal overflow | none (`scrollWidth` 390 = `clientWidth` 390) ✔ |
| thread list | `scrollHeight` 1923px in `clientHeight` **484px** — 75% clipped, scrollbar hidden, and the fifth card ("Capital, quietly") is **cut through its preview line** with no fade. It reads as a rendering fault, not as a scroll |
| composer input width | **134px.** `flex:1` beside "Cut a job" (~96px) and "Send" (~80px) at `InboxView.tsx:278-282`. A 134px message box is the single worst thing on the tab at 390 |
| nested scroll regions stacked vertically | **3** on one 844px screen: clipped thread list (484px) → message pane (473px) → page |
| `h3` "Waiting for an answer" | y=1478 — 1.75 screens down |
| console errors / warnings | **none** at either width |

---

## BROKEN

### B1 · ⛔ AT REST THE TAB OPENS ON THE WRONG THREAD, UNDER THE WRONG FILTER, WITH NOTHING SELECTED
`src/components/InboxView.tsx:58` and `:63`.

```tsx
const [openId, setOpenId] = React.useState<string>((first ?? threads[0])?.id ?? "");   // :58
const list = threads.filter((t) => (lens === "societies" ? t.kind === "society" : t.kind !== "society")); // :62
const open = threads.find((t) => t.id === openId) ?? list[0];                          // :63
```

`threads` is sorted by `lastAt` across **all** kinds (`page.tsx:62`), so `threads[0]` is whatever is
most recent — which is a **society** thread. `lens` initialises to `"direct"`. Line 63 then searches
`threads`, not `list`.

**Reproduce:** load `/inbox` at 1440. Measured: the "People" chip is active
(`background rgb(27,20,32)`), the list holds 18 non-society rows, **every one of them renders
`rgb(255,255,255)` — none is selected** — and the right-hand panel shows *The Assurance Room*, a
society. This is the resting state of the product's fourth tab. It violates standing rule 2 directly.

The bug is symmetric: click Societies, then People — `openId` is untouched, so the People lens shows
the society conversation again.

### B2 · ⛔ THE COMPOSER IS A DEAD INPUT, AND "SEND" ASKS YOU TO TYPE THE MESSAGE A SECOND TIME
`src/components/InboxView.tsx:279-282`.

```tsx
<input placeholder="Write a message" style={{ flex: 1, height: 44, ... }} />
<Btn onClick={() => setOpenForm(true)}>Cut a job</Btn>
<ActBtn label="Send" tone="brand" size="md" kind="asks" placeholder="Write your message" done="Sent" />
```

No `value`, no `onChange`, no `name`, no `form`, no `onKeyDown`. **Reproduce:** type
*"Does this actually send?"*, press Enter → nothing (`document.body` does not contain the string).
Click **Send** → a *second* box opens below with `aria-label="Send"` and
`placeholder="Write your message"`, while the first input still holds your orphaned text.

This is the most-touched control on the tab and it is the exact fault `ActBtn.tsx:16-27` was written
to end (*"THE SEVENTEEN BUTTONS THAT DID NOTHING"*). Rule 13 breach.

### B3 · ⛔ ANSWERING A REQUEST MOVES NO NUMBER AND LEAVES NO RECEIPT
`src/components/InboxView.tsx:227-228` — `Accept` and `Decline` both do only
`setDecided((d) => ({ ...d, [r.id]: "accepted"|"declined" }))`, and `pending` at `:68` filters the
card away.

**Reproduce:** note the header — `7 waiting on you`, rail badge `23`. Accept one request. Measured
after: header still **`7 waiting on you`**, rail still **`23`**, card count in the section drops.
Accept and Decline produce byte-identical outcomes on screen: silence. The `decided` map is written
and never read for anything except removal. Nothing is said, nothing is linked to, nothing moves.

### B4 · ⛔ TWO DEFINITIONS OF "MY UNREAD", AND THE INBOX SHOWS ROOMS I AM NOT IN
`src/app/inbox/page.tsx:51` vs `src/components/Shell.tsx:19-22`.

```tsx
// page.tsx:51 — every society thread, member or not
.filter((t) => t.members.includes(ME) || t.kind === "society")
// Shell.tsx:19-22 — only threads I am in
const unread = THREADS.filter((t) => { ... && t.members.includes(ME); }).length;
```

Arithmetic: rail 23 = 16 + 7 open requests; the page's own `unread` is 18. The gap of 2 is exactly
the society threads whose roster does not contain `ME` (`ME = "ines"`, `seed.ts:143`; forced
memberships at `seed.ts:253-256` cover only five room ids).

Worse than a count mismatch: **the request card reading *"Invitation to Night Shift. Membership is
hidden from outside the room"* sits on the same screen as the Night Shift conversation, open and
readable.** You are being invited into a room you are already reading. This is §AA4's fault
reproduced, with a privacy claim attached to it.

### B5 · ⛔ CHOOSING "OUTSIDE" DELETES THE SEVEN THINGS WAITING ON YOU
`src/components/InboxView.tsx:72-83` early-returns before the `pending.length > 0` block at `:204`.

**Reproduce:** click Outside. The entire "Waiting for an answer" section disappears while the header
above it still reads `7 waiting on you`. The two bottom panels ("Who may reach you", "The contract
room") stay, so the surface keeps the parts that belong to the People view and drops the part that
belongs to every view.

### B6 · ⛔ "CONNECT" LOOKS LIKE THE PRIMARY BUTTON ON THE PANEL AND IS A `<span>`
`src/components/Outside.tsx:157-161`.

```tsx
<span style={{ ..., background: s.connected ? "var(--color-sunk)" : "var(--color-ink)",
               color: s.connected ? "var(--color-ink-2)" : "var(--color-paper)" }}>
  {s.connected ? "Connected" : "Connect"}
</span>
```

Measured: `{t:"Connect", tag:"SPAN", clickable:false}`. It is ink-filled on paper text — the
highest-contrast affordance anywhere on the Outside view — and it is inert. WhatsApp cannot be
connected. `prim.tsx:144-149` states the rule this breaks in its own comment.

### B7 · ⛔ THE LIST IS SILENTLY TRUNCATED AT BOTH WIDTHS
`src/components/InboxView.tsx:94` — `maxHeight: "calc(100dvh - var(--topbar) - 300px)"`, `.noscroll`.
1939px of list in 540px at 1440; 1923px in 484px at 390, where card five is cut mid-sentence. There
is 82px of empty column directly beneath it at 1440. Thirteen of eighteen conversations have no
affordance announcing they exist.

### B8 · FOUR ROOMS, ONE CONVERSATION, WORD FOR WORD
`src/lib/content.ts:435-447` (societies) and `:406-420` (ventures). Measured by opening each:

- All four society rooms — *The Assurance Room*, *Night Shift*, *First Cheque*,
  *England & Wales Counsel* — open with **"Two applications waiting. Both fail the bar on delivered
  count."** and continue identically.
- *Ostium*, *Marlstone* and *Quarto* all end **"Read it. It is exactly what I think it says and I
  still want it."** — three list rows with byte-identical previews.

This is the founder's *"certain tabs are repetitive"* complaint, reproduced seven times inside one
list.

### B9 · A 26-PERSON ROOM SHOWS SIX AVATARS AND NO OVERFLOW
`src/components/InboxView.tsx:139` — `open.members.slice(0, 6).map(...)`. Measured rosters: Ostium
**26**, Marlstone **28**, Quarto **25**. Six squares, no `+20`, no way to see the roster. The
sentence beside it (`:141-145`) claims the membership is the point of the room.

### B10 · `kind: "contract"` HAS NO PRODUCER, AND THE PANEL THAT PROMISES IT IS A DEAD END
`src/lib/types.ts:420` and `src/components/InboxView.tsx:21` both declare `"contract"`. `grep -rn
'kind: "contract"' src/` returns **nothing** — `content.ts` never creates one. Meanwhile
`page.tsx:138-146` renders a panel headed *"The contract room"* saying *"On acceptance a room opens
with the job, the thread, the document and the Clerk"* — a described mechanism with no object behind
it, next to a grey full-width button to a different tab. Also: a contract thread, were one to exist,
would render as **"Direct"** because `InboxView.tsx:120-122` has no branch for it.

### B11 · TWO FIGURES WITH NO DENOMINATOR
`src/app/inbox/page.tsx:119-120,125` renders `53` and `63` right-aligned against "Direct messages"
and "Introductions". 53 of what? `SYSTEM-9.md §⑤3` is explicit: *"A figure carries its denominator.
`89` means nothing; `89 · 34 confirmed` does."* `MEMBERS.filter(x => !x.removed && x.handle !== ME)`
is computed at `page.tsx:35` and its length is thrown away.

### B12 · RADIUS GRAMMAR BREACHES
Measured on the rendered page, against `SYSTEM-9.md §②`:

| value | count | where |
|---|---|---|
| `3px` | 11 | the unread mark, `InboxView.tsx:115` |
| `2px` | 14 | `Chip`'s hue tick `prim.tsx:137`; the service dot `Outside.tsx:198` |
| `20px 20px 20px 6px` / `20px 20px 6px 20px` | 7 | message bubbles, `InboxView.tsx:177` |
| `--r-xs` on a `role="switch"` | 1 | `Outside.tsx:78` and its thumb `:84` — **a switch is interactive, so by the grammar it is `--r-pill`** |

### B13 · DEAD CODE, EVERY ONE VERIFIED BY OCCURRENCE COUNT
- `page.tsx` — `Room` (2), `H`, `Chip`, `Refusal` (4), `VENTURES`, `SOCIETIES`, `BRICKS` (10) each
  appear exactly once: the import. `Fig` (`:153-160`) is declared and never called; it is the only
  consumer of `SpringNum` (`:5`).
  ⛔ **The Inbox imports `Room` and renders zero rooms.** That is the mechanical cause of the 0.23%
  hue coverage measured above, on a product whose first preserve-rule is *"colour as rooms"*.
- `InboxView.tsx:6,9,10` — `Refusal`, `Money`, `StateMark`, `DomainMark`, `SpringNum`, `Mark`,
  `DOMAIN_HUE`: import-only. `outsideCount` (`:49`) is declared in the prop type and never read.
- `outside.ts:1,4,7` — `MEMBER_BY_HANDLE`, `BRICKS`, `DOMAIN_BY_ID`, `DomainId`, `DAY`: import-only.

### B14 · THE ANALYST IS LISTED AS ONE OF YOUR EMAIL CONTACTS
`src/lib/outside.ts:162` — `MEMBERS.filter((m) => !m.removed && m.handle !== ME).slice(0, 4)`
includes the `pantara` member. Rendered: a chip reading **"Pantara 0"** under *"Already on Pantara —
their messages are in their own threads"*. Pantara emailed you.

### B15 · `ActBtn` STATE IS NOT KEYED TO THE THREAD
`src/components/InboxView.tsx:150-151`. "Book a call" and "Cut a job from this" hold their `did`
state inside `ActBtn` (`ActBtn.tsx:47`), and the component is not keyed by `open.id`. Propose a call
on thread A, switch to thread B, and the button on B still reads *"Proposed — it is in the
Workroom."*

### B16 · SMALLER, STILL REAL
- The **Outside** chip is the only lens with no count (`InboxView.tsx:78,92`) while 3 of its 5
  messages are unread. `Chip`'s `count || undefined` idiom cannot render a zero either.
- The society thread header says *"A society's conversation"* (`:145`) and offers **no link to
  `/society/[id]`** — `open.society` is carried on the object and unused. Dead end.
- "Book a call" and "Cut a job from this" (`:150-151`) render on a 26-person society room, where
  neither verb has a counterparty.
- Two of seven request cards have no "Look first" because they carry no brick (`:229`) — the button
  row is ragged between otherwise identical cards.
- `Accept` is rendered in **brand orange** on the **dispute** card. Accepting a disagreement is not
  an act this product has.
- An unread outside message is marked with a **1.5px full outline in the service's hue**
  (`Outside.tsx:193`) *and* an 8px dot in the same hue (`:198`). Two encodings of one fact, and four
  differently-coloured boxes stacked reads as noise.

---

## PROPOSED

### THE TWO REFERENCES I AM BUILDING FROM, AND WHY THEY ARE THE FURTHEST ONES

⛔ **§T binds here.** Pantara's Inbox today *is* the three-column Intercom/Slack clone — refero's
first ten results for "inbox thread list with conversation pane" are Intercom ×4, Fernand ×2, Wrike,
Lemni, ManyChat, all three-column. Building from those is building from the mirror. The two I took
are the ones that refuse the shape:

**① TWIST — refero screen `c9117dcf-bf1d-4278-bf51-c7b89fa5f8c1` (image opened, full).**
*There is no second pane at all.* The inbox is one wide reading column. What it supplies:
- A **stated goal with a number** as the subtitle: *"Good afternoon! 13 threads to Inbox Zero."* Not
  a count — a target. Pantara has `18 unread` and no finish line.
- `Active | Done` — **two states, not three folders.**
- Every row carries a **right-aligned channel tag** (`Twist #`, `Admin Resources #`). The channel is
  an attribute *on the row*, never a folder. ⛔ **`src/lib/outside.ts:15-28` already argues this for
  services in its own comment — "the service a message came in on is an ATTRIBUTE OF THE MESSAGE,
  not a folder to put it in" — and then the tab does the opposite for societies and ventures.**
- `Mark all done / Mark all read` behind one overflow.

**② FERNAND — refero screens `e5e582d8-ff41-4c36-9778-be18815cbec1` and
`b07c57cd-be83-4196-bafa-5f1a8a994a9c` (both opened, full), flows `11888` and `11880`.**
*The conversation is a document, not a chat.* What it supplies:
- **No bubbles, no left/right alignment, no tails.** Each message is a white card on a pale ground,
  full reading width, avatar in the left gutter.
- The header is a **row of verbs as plain text with keycaps**: `Assigned to you · Snooze ·
  Mark as done · …`, not two filled pills.
- ⛔ **The composer's GROUND is the mode.** `Reply R` / `Note N` as single-key tabs; switching to
  Note turns the whole composer pale yellow and the button becomes `Add note ⌘+ENTER`. **The
  composer says what it is about to do by what colour it is.**
- A `↑ / ↓` pager in the far gutter — next conversation without returning to the list.
- A right rail listing **other conversations with the same person**, each with a status dot.

**③ INTERCOM HELP DESK — refero screen `b0107c63-c860-43d8-bd6d-e5463f20b55f` (image opened, full).**
Taken for one thing only: **every queue row carries its count, including the zeroes** (`Your inbox 1
· Mentions 0 · Unassigned 0 · Bug report 1 · Feature request 0`), and the list header is
`1 Open ▾` — *the count is the filter control.* Plus the kind as a labelled attribute on each row
(`#3 · Bug report`).

**④ FORA — refero style `8e5c66ea-64f0-4e5c-9296-48e79aa15529` (full style pulled).**
The visual direction, and the furthest thing from a grey two-pane app in the corpus.
> *"Each large content area acts as a 'room' with its own color and function."*
> *"Maintain a clear distinction between content blocks using stark color changes rather than
> shadows or borders."*
> *"Small pill tags and ghost-like links add a subtle interactive layer without breaking the flat,
> poster-like composition."*
> Component — **Subtle Tag Button**: *"background rgba(255,255,255,0.35) … prepend with a small
> black (9999px radius) circular indicator."*
> Component — **Ghost Link Button**: *"transparent background, text, no padding"* for inline acts.

⛔ **TAKEN:** the mosaic-of-functional-rooms composition; separation by stark colour change rather
than by border or shadow; the translucent tag-over-its-own-block with a circular indicator; the
ghost text-link as the inline act.
⛔ **NOT TAKEN:** its 0px radius (`DESIGN.md` preserve rule 3 and `SYSTEM-9 §②` both forbid it —
every block below stays on `--r-card`/`--r-sm`/`--r-room`), its terracotta and lavender, its
Theinhardt, its pure black. **A reference may never decide what colour this product is.**

---

### P1 · ⛔ FIX THE RESTING STATE FIRST — three lines, `InboxView.tsx:54-63`

Nothing else in this file matters until the tab opens on something true.

```tsx
/* ⛔ The lens and the open thread are one decision, not two. A thread that is not
   in the visible list cannot be the open one — that is how the tab shipped
   opening on a society room under the People chip with nothing selected. */
const initial = React.useMemo(() => {
  const byOpenOn =
    openOn === "unread"  ? threads.find((t) => t.unread && t.kind !== "society")
  : openOn === "derived" ? threads.find((t) => t.kind === "venture")
  : undefined;
  const t = byOpenOn ?? threads.find((x) => x.kind !== "society") ?? threads[0];
  return { id: t?.id ?? "", lens: (t?.kind === "society" ? "societies" : "direct") as Lens };
}, [openOn, threads]);

const [lens, setLens] = React.useState<Lens>(initial.lens);
const [openId, setOpenId] = React.useState<string>(initial.id);

const list = threads.filter((t) => (lens === "societies" ? t.kind === "society" : t.kind !== "society"));
const open = list.find((t) => t.id === openId) ?? list[0];        // ⛔ search the LIST, never `threads`
```

and make the lens chips carry the open thread with them:

```tsx
const pick = (next: Lens) => {
  setLens(next);
  const target = threads.filter((t) => (next === "societies" ? t.kind === "society" : t.kind !== "society"));
  if (!target.some((t) => t.id === openId)) setOpenId(target[0]?.id ?? "");
};
```

### P2 · ⛔ ONE COMPOSER, AND ITS GROUND IS THE ACT — Fernand `b07c57cd`, FORA's colour-block rule

Delete the dead input and the duplicate `ActBtn` at `InboxView.tsx:278-282`. One composer, three
modes, each mode a colour of block, the button label being the act and carrying its shortcut.
`Message` is `--color-sunk`; `Cut a job` is `SURFACE_HUE.market.room` on `.deep` (the Market's own
hue, because that is where the object lands); `Ask Pantara` is `SURFACE_HUE.analyst.room` — the same
ground the Analyst's answers already use at `InboxView.tsx:178`.

```tsx
type Mode = "say" | "cut" | "ask";
const GROUND: Record<Mode, { bg: string; ink: string; verb: string; key: string }> = {
  say: { bg: "var(--color-sunk)",          ink: "var(--color-ink)",          verb: "Send",        key: "M" },
  cut: { bg: SURFACE_HUE.market.room,      ink: SURFACE_HUE.market.deep,     verb: "Mint it",     key: "J" },
  ask: { bg: SURFACE_HUE.analyst.room,     ink: SURFACE_HUE.analyst.deep,    verb: "Ask Pantara", key: "K" },
};

const [mode, setMode] = React.useState<Mode>("say");
const [draft, setDraft] = React.useState("");
const g = GROUND[mode];

<motion.form
  onSubmit={(e) => { e.preventDefault(); if (draft.trim()) send(mode, draft.trim()); }}
  animate={{ backgroundColor: g.bg }}
  transition={t("ui")}                                  /* motion.theme.ts — named, never raw */
  style={{ borderRadius: "var(--r-sm)", padding: 14, display: "grid", gap: 10, color: g.ink }}
>
  <div style={{ display: "flex", gap: 6 }}>
    {(Object.keys(GROUND) as Mode[]).map((m) => (
      <button key={m} type="button" onClick={() => setMode(m)}
        style={{ position: "relative", display: "inline-flex", alignItems: "center", gap: 7,
                 height: 28, padding: "0 12px", borderRadius: "var(--r-pill)", fontSize: 12.5, fontWeight: 650 }}>
        {mode === m && (
          /* MOTION SOURCE · the selected indicator travels rather than teleports.
             Shared layout animation, motion://examples/react/radix-toggle-group
             (MotionScore B) — one `layoutId` on the active pill, mix-blend for the
             label. Direction is information: the indicator moves toward the act
             you chose, so it does not read identically reversed. */
          <motion.span layoutId="composer-mode" transition={t("snap")}
            style={{ position: "absolute", inset: 0, borderRadius: "var(--r-pill)",
                     background: "rgba(255,255,255,.55)" }} />
        )}
        <span style={{ position: "relative" }}>{LABEL[m]}</span>
        {/* FORA's Subtle Tag Button: a translucent chip over the block's own colour */}
        <kbd style={{ position: "relative", fontSize: 10, fontWeight: 700, padding: "1px 5px",
                      borderRadius: "var(--r-xs)", background: "rgba(255,255,255,.45)" }}>{GROUND[m].key}</kbd>
      </button>
    ))}
  </div>

  <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
    <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={1}
      onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit(); }}
      placeholder={PLACEHOLDER[mode]} aria-label={g.verb}
      style={{ flex: 1, minHeight: 44, resize: "none", padding: "11px 16px",
               borderRadius: "var(--r-sm)", background: "var(--color-surface)", fontSize: 14.5, lineHeight: 1.45 }} />
    <Btn type="submit" tone="brand" disabled={!draft.trim()}>
      {g.verb} <kbd style={{ fontSize: 10, opacity: .8, marginLeft: 6 }}>⌘↵</kbd>
    </Btn>
  </div>
</motion.form>
```

⛔ **At 390 the row wraps to two lines — the textarea takes the full 358px and the button row sits
under it.** The measured 134px input is a direct consequence of `flex:1` competing with two buttons
on one line and it must not survive.

⛔ **AND THE CHAIN, WHICH IS LENS 4:** `cut` already has its whole mechanism in `CutBrick`
(`:247-287`) — keep it, but as the `cut` mode's expanded fields rather than as a third state of the
composer. `ask` posts a message with `analyst: true` into the thread, which the renderer already
supports at `:178-179` and which society threads already demonstrate — the capability is built and
unreachable from the composer.

### P3 · ⛔ THE LIST BECOMES A LIST — Twist `c9117dcf` + Intercom `b0107c63`

**Stop clipping it.** Remove `maxHeight` from `InboxView.tsx:94`; let the column be the grid's
height and make the *grid* the scroll boundary, which is one scroller instead of three. Where the
list must still clip at 390, it ends in a real row rather than a cut card:

```tsx
{hidden > 0 && (
  <button type="button" onClick={() => setShowAll(true)}
    style={{ height: 40, borderRadius: "var(--r-sm)", background: "var(--color-sunk)",
             fontSize: 12.5, fontWeight: 650, color: "var(--color-ink-2)" }}>
    {hidden} more {hidden === 1 ? "conversation" : "conversations"}
  </button>
)}
```

**Rename the lenses and count all three.** "People" currently contains four venture rooms and three
project rooms — measured, `V`-badged, sitting under a chip that says People. Twist's answer is that
the *kind* is a tag on the row, not a folder. Take it:

- The chips become **`Waiting 7` · `Conversations 18` · `Rooms 4` · `Outside 5`** — Intercom's rule,
  every row carries its count and a zero is shown, not hidden.
- Each row keeps a right-aligned **kind tag**: `Direct` · `Ostium ·  venture` · `Assurance · room`,
  in that hue's `room`/`deep` pair, so the venture rooms stop pretending to be people.

**Add the `Active | Done` split.** `readUpTo` already exists on every thread (`types.ts:428`). Twist
proves two states beat five folders, and it gives the tab a finish line: the subtitle becomes
**`5 conversations to empty`**, not `18 unread`.

**Give the row a hover.** Measured: none. `globals.css:239` already defines `.hoverable`
(`transform`/`background-color` on `--d` and `--d-fast`) and the row does not use it.

### P4 · ⛔ THE THREAD IS A DOCUMENT, NOT A CHAT — Fernand `e5e582d8`

Replace the bubble pair at `InboxView.tsx:169-193`. Reasons, in order of weight:

1. The measured society thread is **four different speakers, all "not me", so every bubble is the
   same grey shape in one column** — the bubble metaphor carries no information here and costs a
   non-token corner radius (`20px 20px 20px 6px`, B12).
2. Venture rooms have 25–28 members. Two-party bubble alignment is meaningless at that size.
3. Fernand's document form scales to any number of speakers and puts the author's identity where it
   is read: in the gutter, once per turn.

```tsx
/* Fernand, refero e5e582d8 — the message as a document row. Avatar in the gutter,
   author and time on one line, body full reading width on --color-surface.
   No bubble, no tail, no side. Radius is --r-sm because SYSTEM-9 §② says a row
   is a container, not an object you take. */
<div style={{ display: "grid", gridTemplateColumns: "28px minmax(0,1fr)", gap: 12, alignItems: "start" }}>
  <Avatar handle={msg.author} size={28} />
  <div style={{ display: "grid", gap: 5 }}>
    <span style={{ display: "flex", gap: 9, alignItems: "baseline" }}>
      <MemberName handle={msg.author} size={13} squareSize={0} />
      <span className="fig" style={{ fontSize: 11, color: "var(--color-ink-4)" }}>{ago(msg.at)}</span>
      {msg.author === me && <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: ".08em",
        textTransform: "uppercase", color: "var(--color-ink-4)" }}>You</span>}
    </span>
    <div style={{ padding: "12px 16px", borderRadius: "var(--r-sm)", fontSize: 14.5, lineHeight: 1.55,
      background: msg.analyst ? SURFACE_HUE.analyst.room : "var(--color-surface)",
      color:      msg.analyst ? SURFACE_HUE.analyst.deep : undefined,
      maxWidth: "68ch" }}>
      {msg.body}
    </div>
  </div>
</div>
```

**And the header becomes verbs, not two pills** (Fernand's `Assigned to you · Snooze · Mark as
done`), using FORA's Ghost Link Button: transparent, ink text, no padding, with a keycap. `Book a
call` and `Cut a job from this` stop appearing on 26-person rooms, and a society thread gains the
link it is missing (`/society/${open.society}`) plus `Mark read`, `Mute`, `Leave`.

### P5 · ⛔ THE REQUESTS COME ABOVE THE FOLD, AND EACH ONE GETS ITS OWN VERB

Measured: the `h3` is at y=855 on a 900px screen. **The tab is called "What needs an answer" and the
things that need an answer are the only thing you cannot see.** Move the section above the
list/pane grid in `InboxView.tsx` — the conversation is the *reference material* for the answer, not
the other way round.

**And Accept/Decline is one verb pair doing seven jobs.** Seven semantically different requests
render `Accept` in brand orange, including a **dispute**. The verbs are already stated in the seed
copy at `content.ts:459-489`; use them:

```tsx
const VERBS: Record<string, { yes: string; no: string; tone: BtnTone; then: string }> = {
  "hand-on":              { yes: "Take it on",       no: "Leave it",        tone: "brand", then: "It is in My Work" },
  invitation:             { yes: "Join the room",    no: "Not now",         tone: "brand", then: "You are in" },
  "society-application":  { yes: "Admit them",       no: "Refuse",          tone: "brand", then: "Admitted — the roster moved" },
  call:                   { yes: "That time works",  no: "Propose another", tone: "brand", then: "It is in the Workroom" },
  /* ⛔ both parties tick, and neither can tick for the other. The word is not "Accept". */
  verification:           { yes: "Tick it too",      no: "Raise a dispute", tone: "seal",  then: "Both ticked — settlement released" },
  /* ⛔ a disagreement is never "accepted". */
  dispute:                { yes: "Open the file",    no: "Withdraw",        tone: "quiet", then: "Held settlement stays held" },
  offer:                  { yes: "Give them the job", no: "Decline",        tone: "brand", then: "Hold written, clock started" },
};
```

Each card also gains **the thread it came out of**: `r.brick` is already carried, and
`THREADS.find(t => t.messages.some(m => m.brick === r.brick))` resolves the conversation that
produced it. *"Read the conversation"* opens that thread pinned, so nobody answers a request without
the thing it refers to.

### P6 · ⛔ THE TAB USES ITS OWN GROUND — FORA's mosaic, Pantara's hue

Measured: **0.23% of the page is painted in the Inbox's hue, and the only saturated band on the
surface is the Analyst's.** `page.tsx` imports `Room` and renders none. FORA's mechanism —
*"each large content area acts as a 'room' with its own color and function… stark colour change
rather than shadows or borders"* — is exactly the fix, and it is already this product's own first
preserve-rule.

Four blocks, in reading order, each one a *function* and each one distinguished by its ground alone:

| block | ground | what it is |
|---|---|---|
| **Waiting** | the Inbox hue's `room`, `--r-room` 40px, full width | the seven answers. The tab's subject |
| **Conversations** | `--color-paper` (no block) | the list + pane, unchanged in colour, so the answer block reads as raised against it without a shadow |
| **Outside** | `--color-sunk`, `--r-card` | what came from elsewhere |
| **Reach** | the Inbox hue's `room` again, `--r-card` | who may reach you, which is a fact about this tab |

⛔ **No shadow anywhere** — `SYSTEM-9 §②` and both of FORA's don'ts agree. The step is
paper → `--color-sunk` → hue `room`.

### P7 · MOTION, EACH PIECE NAMED AND BOUND

Measured at rest: **one keyframe, `rise`, on 15 elements, and no hover state anywhere on 25
interactive cards.** Every item below names its condition; none animates on a count that scales with
data (`SYSTEM-9` motion rule 3).

| what moves | when | token | source |
|---|---|---|---|
| the header figure | a request is answered | `lively` | `AnimateNumber` with `trend={-1}` — real signature at `node_modules/motion-plus/dist/react-entry.d.ts:70-108`, already used in `draw.tsx:5` |
| the answered card | on decide | `ui` | `AnimatePresence mode="popLayout"` — already correct at `InboxView.tsx:210`; only the exit vector changes (P-INV-1) |
| the composer's ground | mode switch | `ui` | Fernand `b07c57cd` — the ground *is* the mode |
| the mode indicator | mode switch | `snap` | `motion://examples/react/radix-toggle-group` (MotionScore B) — shared `layoutId` |
| the lens indicator | chip change | `snap` | same source, one `layoutId` across the four chips |
| a row's hover lift | pointer | `snap` | `.hoverable`, `globals.css:239` — exists, unused here |
| the derived roster (P-SIG) | a job changes hands | `gentle` | `AnimatePresence` + `layout` on the squares |
| the thread opening | row click | `ui` | `AnimateView` — `motion-plus/animate-view`, already mounted in `PageIn.tsx:4` |

⛔ **AT REST every one of these renders its finished value.** The figures are the real counts
server-rendered; the composer's resting ground is `say`; the roster squares are already drawn.

---

## REFERENCES

### refero — every id, and what each supplies

| id | what it is | what it supplies here |
|---|---|---|
| `c9117dcf-bf1d-4278-bf51-c7b89fa5f8c1` | **Twist inbox** — image opened, full | ⛔ *the furthest reference: no second pane at all.* The stated goal with a number ("13 threads to Inbox Zero"); `Active \| Done` as two states not five folders; **the channel as a right-aligned tag on the row, never a folder**; "Mark all done" behind one overflow. → P3 |
| `e5e582d8-ff41-4c36-9778-be18815cbec1` | **Fernand conversation** — image opened, full | the message as a **document card, no bubble, no side**; the header as **plain verbs with keycaps** not pills; the `↑/↓` next-conversation pager; a right rail of *other conversations with this person*. → P4 |
| `b07c57cd-be83-4196-bafa-5f1a8a994a9c` | **Fernand composer, Note mode** — image opened, full | ⛔ **the composer's GROUND is its mode.** `Reply R` / `Note N` single-key tabs, the whole block turns pale yellow, the button becomes `Add note ⌘+ENTER`. → P2 |
| `b0107c63-c860-43d8-bd6d-e5463f20b55f` | **Intercom Help Desk** — image opened, full | **every queue row carries its count, zeroes included**; `1 Open ▾` — the count is the filter; the kind as a labelled attribute on the row (`#3 · Bug report`); flat author+time message rows. → P3, P5 |
| `8e5c66ea-64f0-4e5c-9296-48e79aa15529` | **FORA** — full style pulled | *"each large content area acts as a 'room' with its own color and function"*; *"distinction between content blocks using stark color changes rather than shadows or borders"*; the **Subtle Tag Button** (translucent over its own block + 9999px circular indicator); the **Ghost Link Button** (transparent, no padding) as the inline act. **Taken: composition and separation rule. NOT taken: 0px radius, terracotta/lavender, Theinhardt, pure black.** → P6, P2, P4 |
| flow `11888` | Fernand · Conversation Detail (3 steps) | reply / add note / **mark done** as one row of peers, and a copy-confirmation step — the receipt B3 has none of |
| flow `11880` | Fernand · Conversation Onboarding (2 steps) | choosing between a public reply and an internal note **before** typing, with shortcuts and attachments in the same block. → P2 |
| `f4030934-8f07-4ef1-9379-28548942ab71` | Lemni inbox | surveyed, **not taken** — three columns, i.e. what this tab already is |
| `053b797e-c48b-404a-a544-6ce3a8c61080` | Wrike task inbox | surveyed, **not taken** — same reason |
| `5a1eb15f…`, `528dfb1e…`, `de23cf04…`, `00e38f53…` | Intercom variants | surveyed for the confirm/delete dialogs; not taken |
| `765d9056` (Matter · Manage Gmail) | already cited in `Outside.tsx:11-19` | the "state IS the label" pill — **correctly taken, incorrectly built**: it is a `<span>`, see B6 |
| style `99be9294-9ab4-4533-8e44-ccc274dc99ab` (Album Colors) | `SYSTEM-9 §①` | inherited, not re-derived: one free variable per tab. The Inbox currently spends 0.23% of it |

Searches run (all with `platform: "web"` where required): *inbox thread list with conversation pane
and request cards* · *approval queue, one request at a time, approve or reject decision card* ·
*Superhuman split inbox keyboard shortcuts triage done* · *Linear inbox notifications grouped list
with peek preview* · *daily agenda planner grouped by day, editorial single column* ·
flows: *replying to a message and marking a conversation done* · styles: *focused keyboard-driven
email triage product, one decision at a time, editorial calm* · *bold colour block editorial poster
layout, large flat coloured panels, no shadow*.

### Motion+

⛔ **A SOURCE GAP, STATED PLAINLY AS RULE 1b REQUIRES.**
`mcp__motion-plus__search-motion-source` returned `motion://` resource links, but **this session has
no tool that can read an MCP resource URI** — `ReadMcpResourceTool` is not in my tool list, and
`ToolSearch` for it returns *"No matching deferred tools found"*. I then tried
`WebFetch https://examples.motion.dev/react/clerk-card-stack`, which returned page metadata only, no
source. **So I have not read the example source for `clerk-card-stack`, `radix-toggle-group`,
`create-button`, `feature-expand`, `number-counter`, `number-trend` or `toast-stack`, and I have not
reconstructed any of them from their descriptions.**

What I *can* cite as real source, because it is installed in this tree:

| resource | status | what it supplies |
|---|---|---|
| `motion-plus` **2.12.0** (`@motionplus/core`) at `node_modules/motion-plus/` | **real, local, already imported by `draw.tsx:5`, `Tape.tsx:5`, `Ticker.tsx:4`, `Tiers.tsx:4`, `PageIn.tsx:4`** | `AnimateNumber` — exact props read from `dist/react-entry.d.ts:70-108`, including **`trend: number \| ((old, value) => number)`**, `-1` = always spin downward. This is the component for P-INV-1 |
| `motion://docs/react/react-animate-number` | link only, not read | named in `SYSTEM-9 §④` for "a figure that changed" |
| `motion://examples/react/radix-toggle-group` (MotionScore **B**) | link + description only | shared-`layoutId` selected indicator with mix-blend — the composer and lens indicators, P2/P7 |
| `motion://examples/react/exit-animation` (MotionScore **S**) | link only | already cited and correctly used at `InboxView.tsx:12-17` and `ActBtn.tsx:5-13` |
| `motion://examples/react/clerk-card-stack` (MotionScore **S**) | **link + description only — source unreachable** | *"AnimatePresence popLayout dimming the card behind it"* — the request stack, P-INV-1. **Must be fetched by the implementing pass before the stack is built** |
| `motion://examples/react/use-presence-data` (MotionScore **A**) | link + description only | passing the decision (`accepted` / `declined`) through `AnimatePresence` to the exiting card, so the exit vector can differ by decision — P-INV-1 |
| `motion://ui/react/feature-expand` | link only | a card expanding in place into its detail — the alternative to P5's "open the thread" |
| `motion://examples/react/toast-stack`, `radix-toast`, `base-toast` | **Motion+ content; the docs server disclosed that source was withheld** | the receipt B3 lacks. Demos are public: `https://examples.motion.dev/react/toast-stack`, `/radix-toast`, `/base-toast`. Full source is a Motion+ benefit (`https://motion.dev/plus`, one-time payment) delivered through the Motion+ MCP server; this editor's Motion+ server answers `search-motion-source` but this session cannot resolve the `motion://` URIs it returns |
| `motion.theme.ts` | read in full | `snap` / `ui` / `gentle` / `lively` / `ambient`, `travel.hover: 3`, `stagger.base: 0.045`. Every duration above resolves by name from here — no raw timing is proposed |

⛔ **Consequence for the implementing pass:** everything in PROPOSED is either (a) composition and
choice, which is mine to make, (b) code written against an API whose real signature I read on disk,
or (c) explicitly flagged above as needing its source fetched first. **Nothing below invents a shape
or a timing.**

---

## SIGNATURE

⛔ **Today this tab has no signature object, and `SYSTEM-9 §③4` says a tab with none has not finished
its round.** A two-pane conversation list is the single most-copied layout in software; measured, it
is also what nine of refero's first ten results for this query look like.

### THE DERIVED ROSTER — **the only thing in this product that no other inbox on earth can draw**

The genuinely novel claim this tab makes is written at `InboxView.tsx:141-145` and rendered as **12px
grey prose beside six avatars out of twenty-six**:

> *"Nobody set this room up. Its members are whoever holds the jobs cut from this venture."*

**That sentence should be an object.** Under the thread title, a single horizontal band — the
roster, drawn as the computation that produced it:

- One **10×22px vertical bar per member**, coloured by the `DOMAIN_HUE` of the job they hold, ordered
  by how many of the venture's jobs they hold. The band *is* the venture's domain mix; two venture
  rooms are instantly distinguishable by their colour signature, which fixes B8's identical previews
  without touching the copy.
- A member who holds a **delivered** job gets `STATE_HUE.delivered`; a member whose jobs are all
  **settled** fades to `STATE_HUE.settled`. The band shows the state of the work, not just of the
  people.
- Beside it, in mono: **`26 people · 41 of 58 jobs · nobody added anybody`**.
- ⛔ **It is live.** A job changing hands adds or removes a bar with `layout` + `AnimatePresence` on
  `gentle`. **The membership is the only thing in this product that moves because work moved**, and
  the founder should be able to watch it happen.
- On a **direct** thread the band is two bars — and reads, correctly, as *this is a two-party room*.
  On a **society** thread it is the roster against the door's bar. One object, three readings.

Nothing else in the product has this object, and no competitor can: it requires a market where a
job's holder is a first-class row. It costs one band of 22px and it makes the tab unmistakable.

---

## TWO INVENTIONS

### P-INV-1 · VISUAL / MOTION — **THE ANSWER WAKE**

**What.** An answered request does not vanish (B3). It **travels to the figure it belongs to**, and
that figure spins down by one as the card lands.

**Bound to:** the `decided` transition at `InboxView.tsx:227-228`, and to the header figure
`{requests.length} waiting on you` at `page.tsx:95`, which today is a static `<span className="fig">`
and does not move — measured: still `7` after accepting.

```tsx
/* The decision leaves in the direction of what it did. `usePresenceData` carries
   the verdict to the exiting card (motion://examples/react/use-presence-data,
   MotionScore A); `popLayout` closes the gap behind it — the pattern already
   correct at InboxView.tsx:210, only the exit vector is new. */
exit={{
  opacity: 0,
  x:     reduced ? 0 : verdict === "yes" ?  36 : -36,   /* taken on → out to the work. refused → back where it came from */
  scale: reduced ? 1 : 0.94,
  transition: t("ui"),
}}
```

and the figure, using the real installed component:

```tsx
import { AnimateNumber } from "motion-plus/react";   /* 2.12.0, dist/react-entry.d.ts:108 */

/* trend={-1} forces the digits to spin DOWNWARD. A count of things waiting on you
   should only ever be seen going down; auto-detection would spin it the short way
   and the direction would stop meaning anything. */
<AnimateNumber trend={-1} transition={t("lively")}
  className="fig" style={{ fontSize: 24, fontWeight: 800, letterSpacing: "-0.035em" }}>
  {pending.length}
</AnimateNumber>
```

**Reversed how.** Direction carries the verdict and the tab reads differently if you flip it: **taken
on leaves right, toward My Work; refused leaves left, back to the sender.** Confirm green is spent
only on `verification` — the one request where both parties ticking is what actually happened
(`SYSTEM-9 §②`: *"Confirm green means one thing"*). Under `prefers-reduced-motion` the `x` collapses
to 0 and the figure sets instead of spinning; nothing is load-bearing on movement.

**And it fixes the lie.** `page.tsx:67-68`'s `unread` and `derived` become the same live figures, and
the rail badge is recomputed off one definition (see PROPOSED — shared, S2).

### P-INV-2 · FUNCTIONAL — **THE WAITING CLOCK, AND THE LINE THAT SILENCE WRITES**

**The gap nobody has named.** Every request carries `at` (`content.ts:462`) and **nothing renders
it**. A hand-on that arrived twenty minutes ago and a dispute that has been open nine days are drawn
identically — same card, same size, same two buttons. On a tab called *What needs an answer*, how
long something has needed one is the most important fact about it and it is the one fact not shown.

**What it is.**

1. **Every request card carries a depleting bar.** `Deplete` already exists in `draw.tsx` and is
   already the product's shape for a deadline. Its window is not invented — it is the window the
   *other party* is actually waiting through: a `verification` against the brick's delivery clock, a
   `call` against the proposed time, an `offer` against the brick's `expires`, an `invitation`
   against the society's own reply window. **The bar is the counterparty's wait, not your to-do.**
2. **The Waiting block orders by the bar, not by `at`.** The thing closest to running out is first.
   With P5 moving that block above the fold, the first thing on the tab is the thing most overdue.
3. ⛔ **THE CHAIN, WHICH IS THE INVENTION.** When a window empties, **a line is written into the
   thread with that person**: *"Ines has not answered this. Sent 9 days ago, window closed
   yesterday."* Visible to both parties, in the conversation, on the record.

   *Why this and not an auto-decline:* this product's entire argument is that **nothing happens to
   somebody's position without a person doing it** — `ActBtn.tsx:19-25`, and both-parties-tick
   throughout. An auto-decline would be the platform taking a decision, which is the one thing it
   never does. So it takes **no** decision. It makes the silence **visible**, which is the honest
   half, and leaves the decision where it belongs.
4. **The escape is real, not a dismissal.** Beside the two verbs, a third ghost link: **`Not yet —
   say when`**. It writes a date into the thread (*"Ines will answer by Friday"*) and resets the bar
   to that date. **Deferring is an answer; ignoring is not.** That is the same distinction the
   product already makes between a returned brick and an expired one.

**Bound to:** `REQUESTS[].at` + the counterparty window on the referenced object · writes to
`THREADS[].messages` · reads `MEMBER_BY_HANDLE[r.from]`.

**Reversed how.** Answering it, or deferring it with a date, means the line is never written — so
the mechanism is falsifiable by acting, which is exactly what it exists to cause. The bar **only ever
depletes**; it never refills except by an explicit, recorded deferral, so it cannot be gamed by
waiting. And it is drawn, never written: the product's first complaint-fix is *"a rate is a ring, a
deadline is a depleting bar"* — this is that rule applied to the one figure the Inbox currently
hides.

**Why it earns the founder's benchmark.** He asked whether the Analyst deserves the Inbox's
centrality. The honest answer is that the Inbox earns centrality only if it is the place where
**unanswered obligation is visible**. A list of unread messages is not that. A ranked set of
counterparties waiting on you, each with its clock running and its silence on the record, is.

---

## PROPOSED — shared

*For the co-ordinating pass. No tab agent edits these.*

| # | file | change | why |
|---|---|---|---|
| **S1** | `src/lib/palette.ts:57,65` | ⛔ **`SURFACE_HUE.inbox` (FE Violet `#8b47e0`) and `SURFACE_HUE.analyst` (Iris `#6d4bff`) are the same colour to the eye.** Their `room` grounds are `#eee5fc` and `#ebe6ff` — 3/6/7 apart per channel. Two tabs cannot share the one free variable (`SYSTEM-9 §③1`). **Recommend the Inbox moves**, because the Analyst's iris is already spent across other tabs (it paints the analyst bubble at `InboxView.tsx:178` and the whole brief band at `Outside.tsx:64`) and the founder wants the Analyst to *gain* centrality, not lose its mark. A hue no other surface uses. ⚑ This also means the tab currently reads as the Analyst's tab, which is precisely the confusion in his note |
| **S2** | `src/components/Shell.tsx:19-28` | one definition of the Inbox badge. Today: rail 23, page 18 unread + 7 waiting = 25, topbar "18 unread". `Shell` counts only threads containing `ME`; `page.tsx:51` counts every society thread. §AA4's fault, live |
| **S3** | `src/components/prim.tsx:109-143` | `Chip` cannot render `count={0}` — call sites all use `count || undefined`. Intercom `b0107c63` shows the zeroes and it is right: a zero queue is information. Also `Chip`'s hue tick is `borderRadius: 2` (`:137`), off-token |
| **S4** | **new shared primitive** | ⛔ **there is no receipt anywhere in this product.** Every act that writes ends as an inline `ActBtn` pill, so an act on an element that *leaves the page* — every request card — has nowhere to report. Needs one shared `Receipt`. Sources: `motion://examples/react/toast-stack` / `radix-toast` / `base-toast`, **all Motion+, source withheld from this session** — the implementing pass must fetch them |
| **S5** | `src/app/globals.css:189-194` | `.noscroll` hides the scrollbar on a 1939px list in a 540px window, on a tab whose list is its navigation. Keep `.noscroll`, but the shared scroller needs a bottom edge-fade and an "N more" row. Measured on `/inbox`; likely wider |
| **S6** | `src/lib/types.ts:420` · `src/components/InboxView.tsx:21` · `src/app/inbox/page.tsx:138-146` | `Thread.kind === "contract"` has **no producer in the codebase**, and the "The contract room" panel describes it as though it exists. Either `content.ts` mints contract threads on acceptance, or the kind and the panel both go. A described mechanism with nothing behind it is the fault the AA4 commits were about |
| **S7** | `src/lib/outside.ts:162` | `MEMBERS.filter(...).slice(0, 4)` includes the `pantara` member, so the Analyst is rendered as one of your email contacts — a chip reading **"Pantara 0"**. Exclude non-human members |
| **S8** | `src/components/Outside.tsx:75-85` | `role="switch"` at `--r-xs` (10px), thumb at `--r-xs`. Radius grammar: interactive → `--r-pill` (`SYSTEM-9 §②`). Flagged as the round-one sweep asked every tab agent to flag |
| **S9** | `src/components/draw.tsx:30-58` | `SpringNum` re-implements what `AnimateNumber` does natively, and its own comment (`:53`) says so: *"Motion+ ships `AnimateNumber` for exactly this"*. `AnimateNumber` is already imported one line above at `:5`. It also lacks `trend`, which P-INV-1 needs to force a count downward |
| **S10** | `src/components/Room.tsx` | the Inbox imports `Room` and renders none (B13). Worth checking how many other tabs do the same — the 0.23%-hue measurement may not be unique to this surface |
