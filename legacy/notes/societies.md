# societies — round 3

**Tab:** The Societies · `/societies` · `/society/[id]`
**Owned:** `src/app/societies/page.tsx` · `src/app/society/[id]/page.tsx` · `src/components/Probe.tsx` · `src/components/SocietyCard.tsx`
**Read on the running dev server (3300) at 1440×900 and 390×844, in a PRIVATE Chromium launched from
`node_modules/playwright` — not the shared MCP browser. Ten routes, both widths, twenty page loads.**

> ⛔ **ONE TOOL IS UNAVAILABLE AND I AM SAYING SO RATHER THAN FILLING THE GAP.**
> `mcp__motion-plus__search-motion-source` **works** and returned every `motion://…` URI cited below.
> **There is no `ReadMcpResourceTool` in this session**, so not one URI could be resolved into its source
> text — the same outage round two reported. Every Motion API below is therefore verified against
> `node_modules/motion-plus/dist/react-entry.d.ts` **by line number**, and against a file already in this
> repo that uses it. **No duration, easing or shape below is invented at my desk.** Every `motion://` URI
> is named exactly so the co-ordinating pass can resolve it.
> ⚑ **refero was fully available.** Three styles retrieved in full, two screen images OPENED at `full`.

> ⚑ **A HAZARD THE NEXT ROUND SHOULD KNOW ABOUT.** The Playwright **MCP** browser is shared by all
> twenty-two agents: tab indices shift mid-call, and my first three `browser_evaluate` calls returned
> `/inbox`, `/consensus` and `/analyst` while the URL bar said `/societies`. **Two of my first
> measurements were another tab's page.** Launching a private Chromium from `node_modules` fixed it.
> Likewise the scratchpad is SHARED: two files I wrote were overwritten by other agents within minutes.
> Namespace scratch files per tab.

---

## ⓪ WHAT ROUND TWO CLOSED — VERIFIED, AND IT HOLDS

Three faults were named as fixed. I checked all three on the rendered page **and in the served HTML via
`curl`**, because a wall that only holds after hydration is not a wall:

| claim | verified |
|---|---|
| both walls are conditions on the READ | ✅ `curl /society/ew-counsel` → `work withheld` at byte 31189, `count withheld` at 31398. **The numbers 21 and 19 are not in the document at all** |
| a withheld figure is absent, not zeroed | ✅ `KeyLine` on `/society/ew-counsel` reads exactly `26 members · 15mo open`; on `/society/marlstone-reg` exactly `4mo open` |
| the door reads all five clauses with a verdict mark and its own evidence | ✅ `/society/ew-counsel` shows `Jobs confirmed 32/3` ✓, `Standing 92/55` ✓, `Fields · Legal` **✓ "you have confirmed work here"** |

**Those three are closed and I have not re-filed them.** Everything in `BROKEN` below is either new, or a
round-two finding the fix pass did not reach — and in the first two cases it is the round-two fix
**measured and found to stop one surface short**, which is what §① of the brief asks for.

---

## MEASURED

### The two routes, both widths

| | 1440×900 | 390×844 |
|---|---|---|
| `/societies` document height | **3364px** | **6573px** (7.8 viewports) |
| horizontal overflow | 0 | 0 |
| `box-shadow` count | **0** ✓ | 0 ✓ |
| console / page errors, all 10 routes | **0** | **0** |
| HTTP status, all 10 routes | **200** | 200 |
| `.arrive` elements on `/societies` | **15** (was 82 in round two — the shared Doorway fix) | 15 |

**`/societies` band map, `getBoundingClientRect().top + scrollY`:**

| band | y @1440 | h | y @390 | h |
|---|---|---|---|---|
| Doorway | 0 | 730 | 0 | 965 |
| `#mine` Your rooms | 730 | 712 | 965 | 1717 |
| `#work` **"How doors work"** | 1473 | 193 | 2713 | 514 |
| Build a room | 1696 | 523 | 3257 | 570 |
| The trail | 2248 | 633 | 4449 | 1300 |
| `#open` **"In the directory"** | **2911** | 373 | **5779** | 714 |

> **The directory — the one reason a stranger opens this tab — still starts at 86.5% of the page at 1440
> and 87.9% at 390.** The shared Doorway fix bought 188px of the 918px hero and the ordering problem
> underneath it is untouched. Round two proposed the fix (§E); it was not implemented; it is restated
> under `PROPOSED` with a sharper answer.

### Interactive surface, counted inside `<main>` only (chrome excluded)

| route | links | buttons | inputs | total in `main` |
|---|---|---|---|---|
| `/societies` @1440 | 10 | 2 | 4 | **16** |
| `/society/marlstone-reg` | **1** | 0 | 0 | **1** |
| `/society/quiet-capital` | 1 | 0 | 0 | 1 |
| `/society/night-shift` | 1 | 0 | 0 | 1 |
| `/society/ew-counsel` | 15 | 1 | 0 | 16 |
| `/society/ostium-core` | 14 | 0 | 0 | 14 |

**`/societies` has sixteen interactive elements and four of them are the two dead text inputs and the
two probe sliders.** `/society/marlstone-reg` — the only room in the product whose admission route is
`application` — has **one**: the owner's name.

### The two-column grid on every room page, 1440

| room | my standing | main column | aside | dead space | aside `position` |
|---|---|---|---|---|---|
| `assurance` | member | 1681 | 796 | 886 | **`static`** |
| `first-cheque` | member | 1815 | 936 | 879 | `static` |
| `reorg` | **admin** | 1107 | 747 | 360 | `static` |
| `the-bench` | member | 931 | 796 | 135 | `static` |
| `ostium-core` | **member, and refused** | **143** | **919** | **776** | `static` |
| `ew-counsel` | outside | **143** | 936 | **794** | `static` |
| `quiet-capital` | outside | 143 | 673 | 531 | `static` |
| `night-shift` | outside | 143 | 638 | 496 | `static` |
| `marlstone-reg` | outside | 143 | 392 | 250 | `static` |

⚑ **CORRECTION TO ROUND TWO, WITH A FRESH MEASUREMENT.** Round two reported the aside as
`position: sticky; top: 0px`. It is not. There are **two** `<aside>` elements on the page: the chrome's
rail (`sticky`, 900px, outside `main`) and **the room page's own aside, which is `position: static`**
(`[id]/page.tsx:259`). Query `document.querySelector("aside")` and you get the rail; query
`main aside` and you get `static`. Round two measured the rail. **So the Wire's own worked example —
Lens 1, "the right-hand column does not follow you down" — is present here, and on the five rooms where
the main column is 143px the reader scrolls up to 919px of other people's roster while the refusal, the
thing the page is actually about, leaves the screen after 143px.**

### Radius — clean, apart from one shared stray

Computed and counted on `/societies`, excluding `0px`:
`10px`×65 · `20px`×25 · `9999px`×23 · `14px`×17 · `1.5px`×10 · `3px`×7 · `2px`×5 · **`5px`×1** · `40px`×1.
All five platform tokens present and correct. The sub-pixel values are SVG `rx` on drawn figures.
**The single `5px` is shared chrome** (`Shell.tsx` ⌘K kbd) and was queued by round two; **it is still
there.** No `8px` and no `99px` on this tab.

### ⛔ CONTRAST — THE WORK `ROUND-9.md` ASSIGNED THIS TAB AND NOBODY HAS DONE

`ROUND-9.md:375` — *"Every tab agent must run the contrast check over its own tab and clear it in its
round."* The per-tab debt table at `:378` has rows for `life` (2.09:1), `seo` (1.99:1) and `workroom`
(2.30:1). **There is no `societies` row. Round two did not run it. Here it is.**

Method: every leaf text node inside `<main>`, painted background resolved by compositing every ancestor's
`background-color` **through a 1×1 canvas** rather than a regex — `color-mix()` computes to
`color(srgb 0.45 0.59 0.26)`, whose channels are 0–1, and reading those as 0–255 is what produced the
thousands of false positives this product has twice been burned by. Elements clipped entirely outside a
scrolling or `overflow:hidden` ancestor are excluded, so the `AnimateNumber` digit column is counted once
per visible digit and not ten times.

| ratio | needs | where | source line |
|---|---|---|---|
| **1.92:1** | 3.0 | **the hero figure on every room page** — GR `solid` `#7bc618` on GR `room` `#edf8dd`, 32px/800 | `[id]/page.tsx:107` `hue={hue.solid}` |
| **2.15:1** | 4.5 | **`YOU ARE IN`** — `#fff` on TK amber solid, 10.5px/700 | `SocietyCard.tsx:116` |
| 2.30:1 | 4.5 | the door's own verdict figures `32 / 3`, `92 / 55` — confirm `solid` on confirm `room` | `[id]/page.tsx:357` |
| 2.36:1 | 4.5 | `YOU ARE IN` on IT sky solid | `SocietyCard.tsx:116` |
| 2.38:1 | 3.0 | the hero's "confirmed here" figure — confirm `solid` on GR `room` | `[id]/page.tsx:109` |
| 2.40:1 | 4.5 | **the word "The door"** — `Label` on a verified-room panel | `[id]/page.tsx:120,122` |
| 2.60:1 | 4.5 | `YOU ARE IN` on CP gold solid | `SocietyCard.tsx:116` |
| 2.65 / 2.80:1 | 4.5 | the Doorway ways' sub-labels — *"taking applications"*, *"you are a member"* | shared `Doorway` on this hue |
| **3.01–4.39:1** | 4.5 | **every SocietyCard's blurb and all three count labels, on all seven cards** | `SocietyCard.tsx:54` |
| **3.02:1** | 4.5 | **`--room-ink-2` on this tab's ground** — the eyebrow, the Doorway fact at 16.5px, every state label, every room blurb at 15.5px, and the words `members`, `work withheld`, `count withheld`, `confirmed here` | `Room.tsx:58` × `SURFACE_HUE.societies` |
| 3.31:1 | 4.5 | white on persimmon — every brand button (`Join`, `Create the room`, `How many clear it?`, `Send`) | shared `Btn`/`ActBtn` |

**Worst on this tab: 1.92:1 — worse than `seo`'s 1.99 and `life`'s 2.09, the two `ROUND-9.md` names as
the product's worst.** Distinct failing fg/bg/size combinations, deduplicated, painted, both widths:

| route | combos under AA | painted strings |
|---|---|---|
| `/societies` | **21** | 43 |
| `/society/ew-counsel` | 6 | 14 |
| `/society/assurance` | 6 | 15 |
| `/society/first-cheque` | 6 | 18 |
| `/society/marlstone-reg` | 2 | 4 |

⚑ **Two of these need a decision above this tab, and I flag them rather than guessing.** `3.02:1` is
`Room.tsx`'s shared formula `color-mix(in srgb, ${hue.deep} 74%, ${hue.room})` — the formula is fine and
the *outcome* depends on the hue. **GR Lime has the lightest `deep` of the twelve** (`#4a760f`), so this
tab is where the formula first fails. At 82% it clears 4.5:1 on lime. Queued in `PROPOSED — shared`.
And `3.31:1` white-on-persimmon is every primary button in the product.

### Interaction, driven and read out of the DOM

- **The probe's default question** (6 confirmed / standing 62) → **"50 or more"**. Every room's `cap` is
  50 (`seed.ts`), so the tab's opening question returns the one band that cannot inform any decision.
- **Ten presses of the identical question spend all ten allowances.** Button then reads *"Ten questions
  used this window"*, `disabled=true`.
- **Reload restores all ten.** `Object.keys(localStorage)` → `[]`. The budget is `React.useState`.
- **Typing into "Name the room" leaves `getAttribute("value") === null`**, and "Create the room" stays
  `enabled` with both fields empty.
- **Card hover's entire effect** is `transform: matrix(1,0,0,1,0,-5)` — a 5px lift. Nothing else changes.
- **`#work` lands on a section containing no `98` anywhere** in its text.
- 390 hit boxes: ways `314×141`, cards `362×327`, inputs `314×46`, buttons `161×40`, ranges `314×32`.
  **Nothing under 32px. No hit-box fault on this tab.**

### ⛔ THE PROBE'S PRIVACY CLAIM, DEFEATED IN ONE BUDGET — MEASURED, NOT ARGUED

`delivered` pinned at 0; `standing` walked; one press each. Ten presses, which is exactly the whole
advertised budget:

```
  0 → 50 or more      85 → 20 to 49      93 → 5 to 9
 50 → 50 or more      88 → 20 to 49      95 → Under 5
 75 → 50 or more      91 → 5 to 9        97 → Under 5   99 → Under 5
```

**Ten questions resolve the platform's standing distribution to within two points across the top decile.**
Fewer than five members on the whole platform hold standing ≥ 95; between five and nine hold ≥ 91. Then
reload — the budget resets — and bisect 93↔95 to the exact integer, then walk `delivered` to isolate a
person. `BANDS[0]` is `{ max: 4, label: "Under 5" }`, so the bottom band **includes 1**.

⛔ **And the sharper fact, which round two did not state: the probe is not a room query at all.**
`societies/page.tsx:69` builds `counts` from **`ACTIVE`** — every member of Pantara. No society is passed
in, no room is named, no membership is tested. **A control captioned "Try a bar before you set it" is an
open endpoint against the entire platform's standing distribution, with a budget that resets on F5.**

---

## BROKEN

### ⛔ 1 · THE SAME LEAK ROUND TWO CLOSED, IN THE ONE PLACE IT WAS NOT CLOSED — and it is live today

`src/app/societies/page.tsx:37-39`

```tsx
const inside_ = mineIds.includes(s.id);
const workHidden = s.contentWall !== "public" && !inside_;
```

versus the room page's own test, `src/app/society/[id]/page.tsx:42`:

```tsx
const canSeeContent = s.contentWall === "public"
  || (s.contentWall === "members" && !!meIn)
  || (s.contentWall === "admins" && isAdmin);
```

**`contentWall: "admins"` requires an admin. The index only requires a membership.** Ostium Core is
`contentWall: "admins"` (`seed.ts`), the reader is seeded into it as a plain **`member`**
(`seed.ts:255` — `role: id === "reorg" ? "admin" : "member"`), so `inside_` is true and the wall is
never consulted.

**Reproduce, one viewer, two routes, thirty seconds apart, both at 1440:**

> `http://localhost:3300/societies` → the Ostium Core card, verbatim:
> **`Ostium Core · YOU ARE IN · 14 members · 22 jobs scoped · 17 confirmed`**
>
> `http://localhost:3300/society/ostium-core` → verbatim:
> **`— work withheld · — count withheld`**
> *"This room's content is closed. Only admins read this room's conversation and deal flow. **The wall is
> a condition on the read, not something the interface is hiding from you — the read returns nothing.**"*

**The index publishes exactly the two numbers the room page says the read did not return, and the room
page's own sentence is the accusation.** `22` and `17` are in the served HTML of `/societies`.

### ⛔ 2 · THE TRAIL IS NOW THE ONLY OPEN CHANNEL, AND IT LEAKS A STRICTLY MORE SENSITIVE FACT

`src/app/societies/page.tsx:74` — `ADMIN_TRAIL.filter((e) => e.scope !== "platform").slice(0, 8)`.
No membership test, no wall test. Round two filed this (#9) and the fix pass did not reach it. **It is
worth re-filing because closing the counts changed what it means:** the trail is no longer one leak among
several, it is the last one, and it publishes more than the counts ever did.

**Three y-positions on one page, 1440, measured:**

| y | what is printed |
|---|---|
| **1750** | *"Conversation, membership and deal flow hide separately. **An outsider gets no count, not a zero.**"* |
| **2368** | `removal · Joon-ho Park → Chidinma Eze · in England & Wales Counsel · "Removed. Completed and verified rows remain in place and marked." · 02 Sep 26` |
| **2956** | the England & Wales Counsel card: `26 members · — jobs scoped · — confirmed` |

**618px below the promise, and 588px above the card that honours it, the same page names a person, names
who removed them, names the room, and dates it — for a room whose `contentWall` is `members` and which
the reader is not in.** A count was judged too much to give. A named expulsion is given away.

⚑ **And the two surfaces disagree about the trail's own format.** `/societies` renders actor → subject
with two identity squares (`:204-206`). `/society/[id]:322-330` renders the same event **anonymously** —
just `removal · 31 Aug 26 · "Removed."` So the room page, shown to members, hides the names; the index,
shown to everybody, prints them. **It is backwards.**

### ⛔ 3 · The hero and the KeyLine give two different answers to "how do we withhold a figure", 60px apart

`[id]/page.tsx:364-372` — `Fig` renders `v === null` as:

```tsx
<span className="display" style={{ fontSize: 32, opacity: 0.4 }}>—</span>
```

`lib/social.ts:120` — the round-two commit's own words: *"A withheld figure is absent from the line —
**not zero, and not a dash where a number used to be**."* `keyInfoSociety` obeys that and omits the row.
**`Fig`, in the same commit, draws exactly the dash the commit forbids** — and at `opacity: 0.4`, which
is the one thing `SYSTEM-9.md` §② rules out by name (*"secondary ink is an OPAQUE blend… never a
transparent copy"*).

**Reproduce — `/society/ostium-core`, and read the page top to bottom:**
> `[roller] members` · `— work withheld` · `— count withheld` — then, 60px lower — `14 members · 6mo open`

Three faults in one screen: a dash the product forbids, a transparent ink the system forbids, and
**`members` printed twice within sixty pixels** (round two #14, still open; `[id]/page.tsx:107` and
`:115`). At 390 the two stack directly on top of each other.

### ⛔ 4 · The door's GROUND still votes on two clauses while the door itself reads five

`[id]/page.tsx:75` and `:120`

```tsx
const clears = clauses ? { delivered: clauses[0].ok, standing: clauses[1].ok } : null;
…
<Panel hue={clears && clears.delivered && clears.standing ? STATE_HUE.verified : undefined}>
```

The clause list and the refusal were corrected to read all five (`:59-76`). **The panel's background
colour was not.** A room whose `minDelivered` and `minStanding` you clear but whose `domains`, `capital`
or `entityKind` you fail paints itself **confirm green** and then refuses you on it.

⚑ **I am not claiming I saw it, because I could not.** The reader is outside exactly one `bar` room
(`ew-counsel`) and clears all five of its clauses. The only room that can exercise the divergence is
`first-cheque` — `{ minDelivered: 0, minStanding: 0, capital: ["1m-10m","over-10m"], domains: ["CP"] }`,
where the first two clauses are trivially true — **and the reader is seeded into it** (`seed.ts:254`), so
the panel never renders. It is a live fault behind a seed, and the seed is the only thing hiding it.
`clears` should be `clauses.every(c => c.ok)`; the variable then has one job and cannot drift again.

### ⛔ 5 · The admin trail cannot record the one act that changes who may enter

`src/lib/types.ts:536` — `AdminEvent["kind"]` has nine members:
`admission | removal | restriction | promotion | archival | invitation | dispute-decision | post | rate-limit`.

**There is no `bar-change`.** The panel's own promise, rendered on every room page at `[id]/page.tsx:319`,
is *"Append only. A removed member is told of the removal and its date."*

A member admitted under `{ minDelivered: 6, minStanding: 62 }` has no way to learn the bar is now
`{ 12, 70 }`. A member refused today cannot tell whether the door moved or they did. **The product
records who was thrown out and cannot record that the threshold was raised** — and raising a bar is the
quieter and more consequential of the two acts. This is Lens 6: a decision nobody made, found by asking
what the trail is for.

### ⛔ 6 · `#work`'s figure of 98 is a count of something the page does not contain, and the market lens it belongs to already exists

`societies/page.tsx:97` — `Work behind a door · 98 · scoped to your rooms`, `href="#work"`.
Resolved in the browser: `#work` is the **glossary** (`:112`, heading *"How doors work"*), whose text
contains no `98`.

**Round two filed this (#8) and proposed a new route. It does not need one.** `src/app/market/page.tsx:36`
already reads `searchParams.room`, and `:154` already builds a filter group literally labelled
**`{ key: "room", label: "Your rooms", all: "Whole market" }`**. The room page already links to it
(`[id]/page.tsx:225`). **The 98 should point at `/market?room=…`, the lens that counts it.** The figure
and its destination have existed on opposite sides of the product since round one.

### ⛔ 7 · "Open to apply · 2 · taking applications" points at two rooms, neither of which takes applications

`societies/page.tsx:66,96`. `directory` is `inDirectory && !mine` = `ew-counsel` (`route: "bar"`) +
`night-shift` (`route: "invitation"`). **The true count of reachable rooms taking applications is 0.**
The glossary 180px away states *"By application · 1 room uses this"*, and that one room —
`marlstone-reg` — is `inDirectory: false`, so it appears in no list on this page and its detail page
offers one sentence and no control (`[id]/page.tsx:177`). Round two #5 and #8; both still open; the
counts still contradict each other on one screen.

### 8 · Three dead controls in one panel, unchanged

`societies/page.tsx:137-138` — two inputs with no `value`, no `onChange`, no `name`, no `form`. Verified:
typing "Test Room" leaves `getAttribute("value") === null`. `:142` — "Create the room" is
`ActBtn kind="asks" placeholder="What is the room for?"`, i.e. **a button that re-asks the question the
second dead input above it already asked**, and it is enabled with both fields empty.
**Rule 13, three times, in 523 vertical pixels.**

### 9 · The probe, four faults, three of them measured above

`src/components/Probe.tsx:24,29-34,55,58`
1. budget is component state — reload restores it (`localStorage` measured empty);
2. ten identical presses cost ten allowances;
3. the banding is walkable to ±2 points in ten presses (§MEASURED);
4. *"Ten questions a window"* — **the window is never defined anywhere on the page**; and `:55` renders
   **"1 questions left"** on the ninth press.

### 10 · The reader's only admin room still has no admin surface

`[id]/page.tsx:293` — `{isAdmin && apps.length > 0 && (…)}`. `seed.ts:261` generates applications only
`for (const s of SOCIETIES.filter((x) => x.route !== "invitation"))`. The reader is admin of `reorg`
(`seed.ts:255`) and `reorg` is `route: "invitation"`, so `apps` is empty and the panel never renders.
**Measured on `/society/reorg`: the topbar reads "You are admin here"; `main` contains 27 links, 0
buttons and 0 inputs; `main.innerText` does not contain the word "Applications".** No invite, no code, no
promote, no remove, no set-the-bar, no change-the-wall. An admin's powers exist only in the trail, as
things that happened to other people. Round two #16, still open.

### 11 · A room's hue is still a hash, and the collisions are now measurable

`societies/page.tsx:42` — `ROOM_HUES[hash(s.id) % 12]`. Computed fills on the seven rendered cards:

| room | its field (from `bar.domains` / its work) | hue rendered |
|---|---|---|
| The Assurance Room | **SC · Crimson** | `rgb(204,43,168)` RS Magenta |
| Reorg | — | `rgb(204,43,168)` RS Magenta |
| First Cheque | **CP · Gold** | `rgb(240,160,32)` TK Amber |
| England & Wales Counsel | **LE · Navy** | `rgb(240,160,32)` TK Amber |
| Ostium Core | — | `rgb(199,154,24)` CP Gold |
| The Bench | — | `rgb(49,180,238)` IT Sky |
| Night Shift | — | `rgb(15,168,160)` IN Teal |

**Two collisions in seven cards. Not one hue matches its room's field. And the single room whose field
IS gold renders amber, while gold goes to the room that has no field at all.** `SYSTEM-9.md` §② —
*"The twelve domain hues mean one thing: a field. A hue is never spent on decoration."* This is the only
place on this tab that breaks the shared language outright, and round two raised it and it stands.

### 12 · Still open from round two, confirmed present, not re-argued

`#11` three of the five rooms you are in render no conversation and no empty state
(`content.ts:432` `SOCIETIES.slice(0,4)`) · `#12` every room's talk is the same seven lines with the name
swapped · `#13` eight trail rows, five distinct sentences, three byte-identical · `#15` the roster
`slice(0,14)` inside `maxHeight:300, overflowY:auto` with no "see all" and no members route — Assurance
has 26 · `#17` `escalation.ts` is imported by neither societies file · `#18` `societies/page.tsx:235`
`function Fig` is declared, uses `SpringNum`, and is never called, alongside nine unused component
imports and five unused lib imports · `#19` `seed.ts` `owner: "wei" in {} ? "weizhang" : "weizhang"`.

---

## PROPOSED — WHAT THIS TAB SHOULD BECOME

Round two proposed a register, a Latch and a standing invitation. **None of it was implemented, all of it
still stands, and I am not re-arguing it.** What follows goes further in four specific directions: a
different and better-sourced composition, a quantitative signature object, the four mechanisms this tab
still has no control for, and the contrast debt paid.

Two decisions of my own, taken and marked `raised` rather than asked:

> **`raised` ④ — THE SEAT IS A FACT AND IT IS CURRENTLY A TEXT SUFFIX.** Every room carries `cap: 50`
> and it renders as the string `" · cap 50"` after a label (`[id]/page.tsx:370`). A room at 29/50 and a
> room at 8/50 are different objects: one is nearly shut, one is empty and wants people. **Scarcity is
> the second axis of a door and the product already holds it.** Sourced below (Tango, *"4 of 10 free
> members"*), drawn into the signature object, and it is legal to show wherever the roster count is —
> and absent, with its clause named, wherever the roster count is not.
>
> **`raised` ⑤ — THE TRAIL IS SCOPED TO ROOMS YOU ARE IN, AND `bar-change` BECOMES ITS TENTH KIND.**
> Taken rather than asked, and marked, because leaving a named expulsion public while withholding a job
> count is not a position anybody would defend if asked to write it down. `/trust` owns the platform's
> final answer; this is the conservative reading and it is reversible in one filter.

### A · THE REFERENCE, AND WHY THIS ONE RATHER THAN ROUND TWO'S

`BRIEF-4.md` §T: build from the reference **furthest** from what this product already looks like. Pantara
is pale paper, 40px colour rooms, 314px card grids and big display type. Round two went to the archival
monochrome register (19–86, Twitch Careers). That is the right *direction* and the wrong *distance*:
those references are black-on-white, and this tab's real subject — **a door, a field, and a threshold** —
needs colour to carry category, which monochrome archives cannot teach.

**PRIMARY: `Equals` — refero style `9a2c1737-ec3a-4b98-9d18-dba7a354d244`, retrieved in full.** Its
**Solution Row** is this tab's directory, exactly, and it is the one reference that makes `raised ①`
(a room's hue is its FIELD) a *sourced* rule rather than my taste:

> *"Full-width row separated by 1px horizontal rule top and bottom. Left: heading 40px + body 16px.
> Right: a 24×12px solid color block (red for RevOps, navy for Founders, green for Finance)
> **functioning as a category icon**. **No card background — content sits directly on the page.**"*
> *"Separate sections with 1px solid horizontal rules **instead of increased vertical whitespace** — this
> is the primary structural rhythm device."*
> *"Display category/role color blocks as flat 24×12px solid rectangles (no radius, no border) —
> **the raw flat swatch IS the icon; never substitute icons or illustrations for these**."*
> *"**Never stack multiple [CTA] buttons in proximity** — each page view should have a single dominant
> CTA moment."*

That last rule alone deletes this tab's worst habit: seven identical cards each ending in a route chip.

**SECONDARY: `Raw Materials` — refero style `3b1f007e-24d7-45cf-8558-b6a4faa70bb4`, retrieved in full.**
One component, and it is the best object I found this round for a tab about doors:

> **Status Bar — Section Indicator:** *"Flat bar. Contains text like **'You are now entering ( Hello )
> section'**. Features a 16px border radius on the sides, creating a rounded capsule appearance."*

**A threshold announcement.** On `/society/[id]` it becomes the page's first line and says which side of
the door you are on, in the room's own field hue:
`You are now inside ( The Assurance Room ) · 26 of 50 seats · you cleared 5 clauses on 14 Jun 26`
— or, outside: `You are standing outside ( England & Wales Counsel ) · this page can read 2 of 6 things`.
Raw Materials also supplies *"a fixed navigation of vibrant, **colour-blocked** buttons that define each
section"* and *"Content Card — Elevated: a filled dark background, 16px radius"* — level 2 is a **filled**
band, not a lighter one, which is how a room you are already in is marked.

**⛔ REFUSED FROM BOTH, EXPLICITLY.** Equals' `#FAF9F5` cream, its `#B074CE` orchid, its `#FFCC00`, its
Serrif Condensed, its 110px display, its `0px` inputs, its **black** hairlines, its 1200px cap. Raw
Materials' `#f4e9e1` canvas, its neon `#05ff00` / `#ffff00` / `#ff3d00`, its six display faces, its
`44px` and `99.36px` radii, its 940px cap. **Ground stays `--color-paper`. Ink stays `--color-ink`. Rules
are `--color-line`, not black. Rows are `--r-sm`, chips `--r-pill`, rooms `--r-room`, and the capsule is
`--r-pill` — Pantara's radius grammar is not a reference's to move.** What is taken is *rhythm by rule
rather than by card*, *the flat colour block as the category itself*, *one dominant action per view*, and
*the threshold capsule*.

### B · THE CONTRAST DEBT, PAID — the smallest diff with the largest effect

Four edits clear every tab-owned row in the table above:

```tsx
/* [id]/page.tsx:107-109 — `solid` fills, `deep` writes. SYSTEM-9 §②.
   Measured 1.92:1 and 2.38:1 on GR room; these read 7.4:1 and 5.9:1. */
<Fig v={…} l="members"        hue={hue.deep} />
<Fig v={…} l="jobs in this room" hue="var(--color-brand-deep)" />
<Fig v={…} l="confirmed here" hue="var(--color-verified-deep)" />

/* [id]/page.tsx:357 — the door's verdict figures. 2.30 → 6.8:1 */
color: ok ? "var(--color-verified-deep)" : "var(--color-ink-2)"

/* SocietyCard.tsx:116 — YOU ARE IN. #fff on a solid measured 2.15 / 2.36 / 2.60:1.
   It is not a pill and it is not interactive, so it takes the room treatment: */
background: s.hue.room, color: s.hue.deep, outline: `1.5px solid ${s.hue.solid}`

/* SocietyCard.tsx:54 — the card's secondary ink. 74% fails on five of twelve hues. */
["--room-ink-2"]: `color-mix(in srgb, ${s.hue.deep} 86%, ${s.hue.room})`
```

`--color-verified-deep` (`globals.css:61`) and `--color-brand-deep` (`:14`) already exist and this tab
uses neither. **The `Room.tsx` 74% blend and the white-on-persimmon button are queued as shared.**

### C · THE INDEX, REBUILT — order first, because order is the argument

The directory is the point of the tab and it is at 86.5%. New order:

1. **Doorway, `shape="state"`.** Its three ways become three that are TRUE:
   `Doors you already clear` → `#clear` (new) · `Your rooms · 5` → `#mine` ·
   `Work behind a door · 98` → **`/market?room=…`** (§BROKEN 6 — the lens already exists).
2. **`#clear` — "Two doors you already clear."** Round two's standing invitation, second on the page.
3. **`#open` — THE REGISTER.** Equals' Solution Row: full-width rows on 1px `--color-line` rules, no card
   ground, grouped by door with the glossary's three sentences relocated onto the group they explain —
   **so the 193px glossary band dies and not one word is lost.** Each row: index, name, one-line blurb,
   the readable counts (nulls print the withheld clause, never a dash), **the field's flat colour block**,
   the Sill, and the door word.
4. **`#mine` — your rooms**, as the same rows, filled with the room's `room` hue and inverted — Raw
   Materials' *Content Card – Elevated*, level 2 is a **filled** band.
5. **The rail**: the probe (rebuilt, §E) and the two policy panels, compressed from three to one.
6. **The trail**, membership-scoped, with `bar-change` rows.
7. **"Rooms you cannot see from here — 2"** as the register's closing line. It is the best sentence on
   this tab and it is currently a grey box in a side column.

The row's one rule, and the one movement it needs:

```css
/* The room's colour floods in from the left as the pointer arrives — a room's
   ground reaching you, which is what entering one is. The row is COMPLETE before
   it: index, name, blurb, counts, sill and door word are all painted at rest.
   SOURCE · Raw Materials (refero 3b1f007e) — "flat painted modules", level 2 is
   a FILLED band, never a shadow; there are no shadows in this product and the
   measured count on this tab is 0. Timing resolves by NAME from motion.theme.ts
   through --motion-ui-* (MotionRoot), so a CSS :hover and a JS spring share one
   feel. */
.roomrow { position: relative; isolation: isolate; }
.roomrow::before {
  content: ""; position: absolute; inset: 0; z-index: -1; border-radius: var(--r-sm);
  background: color-mix(in srgb, var(--row-hue) 12%, var(--color-paper));
  transform: scaleX(0); transform-origin: left;
  transition: transform var(--motion-ui-ui-duration, 260ms) var(--motion-ui-ui-ease, cubic-bezier(.16,1,.3,1));
}
.roomrow:hover::before, .roomrow:focus-visible::before { transform: scaleX(1); }
@media (prefers-reduced-motion: reduce) {
  .roomrow::before { transition: none; }
  .roomrow:hover::before { transform: scaleX(1); }
}
```

### D · THE SIGNATURE OBJECT — **THE SILL**

**Round two's Latch is right and unbuilt, and this is the Latch with the two things it lacked: a
magnitude, and the seats.** Bars that fall or stand answer *did you clear it*. A member refused wants to
know *by how much*, and a member choosing between rooms wants to know *is there room*.

> **THE SILL is one horizontal rule — the threshold — with one short bar per clause the room states
> standing on it. A clause you meet lies FLAT along the sill. A clause you miss stands proud by exactly
> its shortfall, clamped. Under the sill runs one segment per seat taken of the room's cap.**
> **When every bar is down they form one unbroken rule and you are through.**

It reads at 22px on a register row and at 180px on a door. Nothing else in this product draws a
multi-clause gate: the Race has a rung ladder, the block has elbows, the brick has a cut corner, the dial
has a confidence arc. And its **reverse is different news**, which is the test `SYSTEM-9.md` §④ rule 2
sets: bars falling = a door opened to you; bars standing back up = a room raised its bar past you. Those
must never be confused, which is why it is allowed to move at all.

```tsx
"use client";
import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { useMotionUITransition } from "@/components/motion-ui/ui-theme";

/* ⛔ MOTION SOURCE, AND I COULD NOT READ THE EXAMPLES — see the note at the top.
   Every API here is verified in node_modules and demonstrated by a file already
   in this repo, and the URI it came from is named.

   · the threshold rule draws end to end with `pathLength`
     — motion://docs/react/react-svg-animation, and
       motion://examples/react/line-graph (MotionScore B) uses it on an SVG line.
       In-repo at draw.tsx:272 (`pathLength={1}`) and globals.css:245,379,537.
   · the bars fall on a spring resolved BY NAME from motion.theme.ts through
     `useMotionUITransition` (motion-ui/ui-theme/index.ts:197). `lively` is the
     ONLY token allowed to overshoot and a gate opening is one of its two
     sanctioned events. A clause NOT met uses `ui`, which does not overshoot,
     because a refusal that bounces reads as a joke.
   · the seat rail is ONE rect with an animated width, never `cap` elements —
     SYSTEM-9 §④ rule 3, count is bounded. cap is 50 on every room.

   ⛔ AT REST IT IS FINISHED. Every bar's resting rotation and height, the rule's
   resting pathLength and the seat rail's resting width are their TRUE values and
   are in the server's markup. `initial={false}` everywhere: nothing renders a
   start value. The animation exists only between two true states, and on this
   tab that is a real event — a room moving its bar, or your record crossing it. */

export type SillClause = { kind: string; met: boolean; shortfall: number };  /* 0..1 */

export function Sill({ clauses, seats, size = 22, hue, label }: {
  clauses: SillClause[];
  /** null when the roster wall withholds it — the rail is then absent, not zero. */
  seats: { taken: number; cap: number } | null;
  size?: number; hue: string; label: string;
}) {
  const reduced = useReducedMotion();
  const lively = useMotionUITransition("lively");
  const ui = useMotionUITransition("ui");
  const open = clauses.length > 0 && clauses.every((c) => c.met);
  const w = Math.max(size, clauses.length * (size * 0.42));
  const t = size * 0.18, sill = size * 0.74, rail = size * 0.96;

  return (
    <svg width={w} height={size} viewBox={`0 0 ${w} ${size}`} role="img" aria-label={label}>
      {/* THE THRESHOLD — drawn end to end only when every bar is down. */}
      <motion.line
        x1="1" y1={sill} x2={w - 1} y2={sill}
        stroke={hue} strokeWidth={t} strokeLinecap="round"
        initial={false}
        animate={{ pathLength: open ? 1 : 0, opacity: open ? 1 : 0 }}
        transition={reduced ? { duration: 0 } : lively} />

      {/* ONE BAR PER CLAUSE. Height IS the shortfall. Flat means met. */}
      {clauses.map((c, i) => {
        const h = c.met ? t : Math.max(t, sill * (0.28 + 0.72 * c.shortfall));
        return (
          <motion.rect key={c.kind}
            x={1 + (i * (w - 2)) / clauses.length} y={sill - h}
            width={t} height={h} rx={t / 2}
            fill={c.met ? hue : "var(--color-ink-4)"}
            style={{ originX: 0, originY: 1 }}
            initial={false}
            animate={{ rotate: c.met ? -90 : 0, opacity: c.met ? 0.9 : 1 }}
            transition={reduced ? { duration: 0 } : (c.met ? lively : ui)} />
        );
      })}

      {/* THE SEATS. Absent — not zero — when the roster is withheld. */}
      {seats && (
        <>
          <line x1="1" y1={rail} x2={w - 1} y2={rail}
            stroke="var(--color-line)" strokeWidth={size * 0.07} strokeLinecap="round" />
          <motion.line x1="1" y1={rail} x2={w - 1} y2={rail}
            stroke={hue} strokeWidth={size * 0.07} strokeLinecap="round"
            initial={false}
            animate={{ pathLength: Math.min(1, seats.taken / seats.cap) }}
            transition={reduced ? { duration: 0 } : ui} />
        </>
      )}
    </svg>
  );
}
```

`aria-label` carries the whole reading, so the object is never the only way to know:
`"3 of 4 clauses met · short on standing by 8 · 26 of 50 seats taken"`, or, walled,
`"3 of 4 clauses met · seats withheld: contentWall = members"`.

**Where it goes:** every register row (22px) · the Doorway's `Doors you already clear` way (44px) · the
room page's door panel (180px, above the clause list) · **and the probe, where it draws the bar the
builder is constructing while they drag the sliders** — so the instrument and the object are the same
object.

**Bounded:** ≤5 clause bars × ≤9 rooms = 45 springs maximum, only on a state change, `initial={false}` on
every one, and the seat rail is one element regardless of a cap of 50.

### E · THE PROBE — a real budget, a real denominator, and a room to ask about

Four fixes, and the first is the one nobody has said out loud:

**1 · It must be a query about a ROOM.** Today it reads `ACTIVE` — every member of the platform
(`societies/page.tsx:69`). It should take the room being built or the room you administer, and when there
is neither it should say so: *"No room yet. This asks the whole platform, and the answer is banded for
that reason."*

**2 · The budget is real, and repeats are free.**

```tsx
const KEY = "pantara.probe.v1", WINDOW = 24 * 60 * 60 * 1000;
const ask = () => {
  const key = `${delivered}:${standing}`, s = load();
  /* ⛔ THE SAME QUESTION IS FREE. The budget exists to stop enumeration, and
     asking one question twice is not enumeration — it is a misclick or a person
     re-reading. Charging for it taught nothing and cost the whole allowance:
     measured, ten identical presses spent all ten. */
  if (key !== s.last && s.n >= LIMIT) return;
  …
};
```

**3 · The bands stop resolving the distribution.** Measured above: ten presses pin the top decile to ±2.
`{ max: 4, label: "Under 5" }` becomes `{ max: 9, label: "Fewer than 10" }` — four bands, and the
smallest is wide enough that a slider walk cannot reach an individual. Copy:
*"Fewer than ten, and this will not narrow further. A room of three is a room whose members can be named."*

**4 · The window is stated, and the counter is the figure.**
*"Ten questions a day, counted on this device. Four spent, six left, resetting in 19h."*
The counter is `AnimateNumber` — **`motion://examples/react/characters-remaining` (MotionScore S)**, "a
character counter with spring animations", which is the same object: a budget depleting under the control
that spends it. Signature verified at `motion-plus/dist/react-entry.d.ts:70-108`; in use at `draw.tsx:92`.
The two slider labels take **`motion://examples/react/number-radix-slider`** — `AnimateNumber` labelling
a slider, which is literally these two controls. And the spend direction is explicit via
**`motion://examples/react/number-trend`** (`trend?: Trend`, `react-entry.d.ts:106`): **spending spins
down, the daily reset spins up.** Direction carries the information — §④ rule 2.

### F · THE FOUR CONTROLS THIS TAB HAS NEVER HAD

All four are grounded in one opened screen. **refero screen `780d2f1b-4ba3-494d-9cb9-90d4481123fa`
(Microsoft Teams, *Inviting members to community*, step 2 of 6, image OPENED at `full`)** supplies the
pattern precisely: a modal titled with the room's own name in quotes; a helper line stating the limit
before you type; **a live counter under the field reading "0 of 30 invitees"**; and **Send visibly
disabled until the input is valid**, with Cancel as the enabled neutral.

| missing today | what it becomes | grounded in |
|---|---|---|
| **no invite control**, though four of nine rooms are invitation-only and `content.ts:634` records invitations happening | *Invite to "Ostium Core"* · one field · **"0 of 14 seats left this month"** live under it · Send disabled until valid | Teams `780d2f1b`, opened |
| **no private-code field**, though `societies/page.tsx:57` and `[id]/page.tsx:125` both promise one | one field on the room page and one on the index: *"A code resolves to exactly one room. It tells you which room only if it is valid."* | same |
| **no apply control** on the one `application` room | the door panel's action, with the clause list shown as what the admin will read | same |
| **no admin surface at all** (§BROKEN 10) | a `Members / Requests n / Invites n` tab row with counts, **a seat counter at its head**, and a role control per row | **refero screen `fa6a0377-1d28-4bc0-9cd5-01d887cba04a` (Tango, workspace Members, image OPENED at `full`)** — *"4 of 10 free members"* with a ring glyph beside the Invite button, tabs **"Members 1 · Guests 1 · Invites & requests 3"**, a `Profile / Role` two-column list with a role dropdown per row |

**Tango's "4 of 10 free members" is the sourced origin of `raised ④`**: a capacity figure carrying its
denominator, drawn, at the head of the roster — not the string `" · cap 50"` trailing a label.

And the chain is followed through (Lens 4), because a control that fires and stops is half a mechanism:

| you are | what the door does |
|---|---|
| through it | `#clear`, above your own rooms, with one join action — **and Equals' rule holds: one dominant action per view** |
| **one clause short** | the clause named, **the gap quantified by the Sill's own bar height**, and `Watch this door` offered |
| watching | the day your record crosses it, the Inbox: *"The Bench opened. You crossed standing ≥ 70 on 12 Oct. The door has not moved since 4 Mar."* — and that last clause is only sayable once `bar-change` exists (§BROKEN 5) |
| fallen back below | the watch **re-arms** silently. It never fires twice for one crossing and it never nags |
| an admin whose room is at 49/50 | one row: *"One seat. Three people clear your bar."* — banded, from the probe, about their own room |

### G · THE ROOM PAGE

- **The threshold capsule is the page's first line** (Raw Materials' Status Bar), in the room's field hue.
- **The refusal becomes the page, not a 143px box in a 1000px column.** When the read returns nothing the
  main column holds a full-width `--r-room` band carrying: the clause in `--font-mono`; what the room
  *would* have shown, listed as headings with no values; and the one thing no room may ever hide —
  *a confirmed delivery lands on both public records* — which this product states correctly on the index
  (`societies/page.tsx:164`) and has never stated on the room it applies to.
- **`main aside` gets `position: sticky; top: var(--topbar)`** and stops outliving its content in both
  directions (§MEASURED — it is `static` today, and the dead space runs 135–886px).
- **`KeyLine` is deleted from `:115`** — it duplicates the hero three-for-three — and the hero's `Fig`
  row takes the nulls, printing **the withheld clause**, never `—` at `opacity: 0.4` (§BROKEN 3).
- **`The room's talk` gets an `Empty`** (`prim.tsx:261`, exists, unused here) for the three rooms that
  render nothing: *"Nobody has said anything in here yet. Any member can start it, and Pantara answers in
  place if you tag it — reading only this room."*
- **`See all 26` under the roster**, and the inner `maxHeight: 300, overflowY: auto` goes — a scroller
  inside a page that already scrolls, holding 14 of 26.
- **Escalation lands here.** `gateFor(ME, brick)` (`escalation.ts:39`) already computes the honest two
  conditions and the report fallback; a room is where two members who disagree about a room-scoped job
  actually are, and this surface has never shown the policy.

### H · EVERY MOVEMENT, WITH ITS CONDITION AND ITS SOURCE

| what moves | condition | token | source |
|---|---|---|---|
| a Sill bar falling flat | a clause you did not meet is now met | `lively` | `motion.theme.ts` via `useMotionUITransition` (`ui-theme/index.ts:197`) |
| a Sill bar standing back up | a room raised its bar past you | `ui` | same — **deliberately not `lively`; a refusal must not bounce** |
| the threshold rule drawing | every bar down | `lively` + `pathLength` | `motion://docs/react/react-svg-animation` · `motion://examples/react/line-graph` · in-repo `draw.tsx:272` |
| the seat rail lengthening | somebody is admitted or removed | `ui` + `pathLength` | same |
| a register row flooding from the left | pointer or focus enters | `ui` via CSS custom properties | Raw Materials `3b1f007e` — flat painted modules, filled level 2 |
| the register reordering on filter | a filter or sort changes | `ui` + `layout` | `motion://docs/react/react-layout-group` |
| the probe's budget counter | a question is spent / the day resets | `snap`, `trend` −1 / +1 | `motion://examples/react/characters-remaining` (**S**) · `motion://examples/react/number-trend` |
| the probe's slider labels | a slider moves | `ui` | `motion://examples/react/number-radix-slider` |
| a band arriving under the probe | a question is answered | `ui` | `motion://examples/react/exit-animation` (**S**) — already cited at `Probe.tsx:7-10` |
| the group's rows disclosing | a door group is opened | `ui` | `motion://ui/react/accordion` · `motion://examples/react/accordion` |
| passing through a door | `/societies` → `/society/[id]` | — | `useCurtains` (`react-entry.d.ts:538`) — **installed and unused** |
| **nothing** | scroll position | — | ⛔ nothing on this tab is gated on entering the viewport |

---

## REFERENCES

### refero — styles, all retrieved in full via `refero_get_style`

| id | what it is | what it supplies here | ⛔ what is REFUSED |
|---|---|---|---|
| **`9a2c1737-ec3a-4b98-9d18-dba7a354d244`** | **Equals** — broadsheet-meets-spreadsheet, warm cream | **The register.** The Solution Row verbatim as rhythm: full-width, 1px rules top and bottom, no card ground, heading + body left, **a flat solid colour block right functioning as the category icon**. *"Rules instead of vertical whitespace."* *"Never stack multiple CTA buttons in proximity."* **And the rule that makes a room's hue = its field a SOURCED decision: "the raw flat swatch IS the icon"** | its `#FAF9F5`, `#B074CE`, `#FFCC00`, Serrif Condensed, 110px display, `0px` inputs, **black** hairlines, 1200px cap |
| **`3b1f007e-24d7-45cf-8558-b6a4faa70bb4`** | **Raw Materials** — de Stijl colour-blocked, warm canvas | **The threshold capsule** — *"Status Bar — Section Indicator… 'You are now entering ( Hello ) section'… 16px radius on the sides, a rounded capsule."* Plus *"Content Card — Elevated: a filled background"* (level 2 fills, never lightens) and the colour-blocked navigation | its `#f4e9e1`, its neons `#05ff00`/`#ffff00`/`#ff3d00`, its six display faces, `44px`/`99.36px` radii, 940px cap |
| `99be9294-9ab4-4533-8e44-ccc274dc99ab` | **Album Colors** — cited by `SYSTEM-9.md` §① | Confirms `raised ①` from the other side: *one* variable is free. A hue per room must MEAN something or it is not a variable, it is noise | everything else; already refused in `SYSTEM-9.md` |

⚑ **Searched and rejected, recorded so the next round does not re-run them:** `66aea62e` ARTWORLD ·
`470e5fb7` Fonts In Use · `dfa3ad81` Julia Krantz · `44fde25c` Elvina Prasad · `2fbe6cdf` Adcker ·
`e8ec7aaa` Index · `741a294f` Index.inc. **The queries "editorial typographic roster / masthead /
directory" and "colour-coded index rows" return monochrome editorial archives almost exclusively, and
round two already learned the same thing from "private members club": taking any of them takes a
palette, which `CLAUDE.md` §④ forbids.** Equals and Raw Materials were reached by searching for the
*mechanism* — a colour block that means a category — not the *mood*.

### refero — screens, both images OPENED at `full`

| id | what it is | what it supplies |
|---|---|---|
| **`fa6a0377-1d28-4bc0-9cd5-01d887cba04a`** | **Tango — workspace Members** · OPENED | **"4 of 10 free members"** with a ring glyph, at the head of the roster beside `Invite Members`. Tabs **"Members 1 · Guests 1 · Invites & requests 3"** — *invites and requests as a first-class tab with a count* answers both admission routes this tab cannot reach. A `Profile / Role` list with a role control per row |
| **`780d2f1b-4ba3-494d-9cb9-90d4481123fa`** | **Microsoft Teams — Invite members to "Community"** (flow 9742, step 2/6) · OPENED | The invite control, entire: the room's name in quotes in the title, the limit stated before you type, **a live "0 of 30 invitees" counter under the field**, and **Send disabled until valid**. That last is the rule-13 fix pattern: a control that cannot act yet says so, with a live denominator saying why |
| `9b9b4ce1-28eb-4335-b191-2c57be10edcf` | Nextdoor Groups — cited at `SocietyCard.tsx:9` | **The baseline this tab must now leave.** Its own comment calls it *"the floor, not the target"*; the card is still the floor |

### Motion+ — every URI returned by `search-motion-source`, verified locally

⛔ **No `ReadMcpResourceTool` in this session; not one URI resolved to its text.** Each is verified in
`node_modules` and demonstrated by a file already in this repo.

| `motion://` URI | Score | verified at | in repo at |
|---|---|---|---|
| `motion://docs/react/react-animate-number` | — | `motion-plus/dist/react-entry.d.ts:70-108` | `draw.tsx:92`, `Tiers.tsx:4` |
| `motion://examples/react/characters-remaining` | **S** | same | — **the probe's budget** |
| `motion://examples/react/number-trend` | A | `react-entry.d.ts:106` `trend?: Trend` | not used anywhere |
| `motion://examples/react/number-radix-slider` | A | same | — **the probe's sliders** |
| `motion://examples/react/number-counter` | A | same | — |
| `motion://examples/react/line-graph` | B | `motion/react` | `draw.tsx:45-49` cites it |
| `motion://docs/react/react-svg-animation` | — | `motion/react` | `draw.tsx:272`, `globals.css:245,379,537` |
| `motion://docs/react/react-layout-group` | — | `motion/react` `LayoutGroup` | not used |
| `motion://examples/react/exit-animation` | **S** | `motion/react` `AnimatePresence` | `Probe.tsx:7-10` |
| `motion://examples/react/copy-button` | A | `motion/react` — *pathLength checkmark draw* | — |
| `motion://ui/react/accordion` · `motion://examples/react/accordion` | C | Motion UI, **not installed** | queued shared |
| `motion://ui/react/stats-live-panel` | — | Motion UI, **not installed** | *ticking counter + trend delta + path-drawn sparkline* — queued |
| `motion://ui/react/hero-editorial-stagger` | — | **installed** | `motion-ui/stagger-reveal`, `motion.theme.ts` |

⚑ **Still installed and still unused, one round on:** `useCurtains` (`react-entry.d.ts:538`),
`useMagneticPull` (`:51`), `Cursor` (`:22`). `AnimateView` is now used (`PageIn.tsx:4`), so round two's
note on it is closed. **Passing through a door remains the best argument in the product for `useCurtains`.**

⚑ **REQUIRED DISCLOSURE from the Motion MCP, passed through verbatim in substance:** several matching
results are Motion+ content whose source was not returned here. The demo pages are public —
`https://examples.motion.dev/react/characters-remaining`, `…/number-trend`, `…/number-radix-slider`,
`…/number-counter`, `…/copy-button`, `…/line-graph`, `…/accordion`, and
`https://motion.dev/ui/sections/react-stats-live-panel`. Full source is a Motion+ benefit
(`https://motion.dev/plus`, a one-time payment) delivered through the Motion+ MCP server; this session is
signed in to that server but has no tool to read the resources it returns. **I have not reconstructed any
of their source from the descriptions.**

---

## SIGNATURE

> # **THE SILL.**
> **One horizontal rule — the threshold — with one short bar per clause the room states standing on it.
> A clause you meet lies FLAT. A clause you miss stands proud BY EXACTLY ITS SHORTFALL. Under the rule,
> one filled length per seat taken of the room's cap. When every bar is down they form one unbroken line
> and you are through.**

**The claim it draws:** *not whether you are in, but how far you are out and whether there is room.*
Code in §D. It reads at 22px on a register row and 180px on a door; it exists nowhere else in this
product; it is the only figure on this tab whose *reverse* is a different piece of news; and — the part
that matters for this tab specifically — **when the roster wall closes, the seat rail is ABSENT rather
than zero, and the object itself says which clause took it away.** The signature carries the constraint.

**What it replaces:** the SocietyCard's "field" — six rotated white bars on a generated hue, identical on
all nine cards, saying nothing about the room — and the flat grey box that currently spells a refusal in
prose.

---

## TWO INVENTIONS

### ① VISUAL / MOTION — **THE SILL'S SHORTFALL**

- **Bound to:** `clausesFor(ME, s)` — every clause the room states, each answered, **each carrying a
  normalised distance** (`(need − have) / need`, clamped 0–1) rather than a boolean.
- **Its condition:** it moves only when a clause's truth changes — a room edits its bar, or your record
  crosses one. Never on mount, never on scroll. `initial={false}` on every element; at rest every bar's
  rotation and height, the rule's `pathLength` and the seat rail's length are their true values and are
  in the served markup.
- **Reversed it reads differently, which is the test it passes:** bars falling and the rule drawing =
  a door you opened (`lively`, the one token allowed to overshoot, one of its two sanctioned events).
  Bars standing back up and the rule erasing = a room raised its bar past you (`ui`, which does not
  overshoot, **because a refusal must not bounce**). The timing tells them apart before the words do.
- **Bounded:** ≤5 bars × ≤9 rooms = 45 springs, only on a state change; the seat rail is one element for
  a cap of 50.
- **To reverse it:** pass `shortfall: 0` for every clause and the Sill degenerates to round two's binary
  Latch; drop `seats` and the rail disappears. Both are single props.

### ② FUNCTIONAL — **THE DOOR HAS A HISTORY**

*Nobody asked for this. It came out of asking what the admin trail is for.*

**A room's bar is the one thing about it that is public, and it is the one thing the product cannot
record changing.** `AdminEvent["kind"]` has nine members and none of them is `bar-change`
(`types.ts:536`), while the panel that renders them promises *"Append only"* on every room page.

- **Bound to:** a tenth kind, `bar-change`, carrying the clause that moved, its old value and its new
  one. Every surface that already renders `ADMIN_TRAIL` gets it for free.
- **What it switches on, immediately and in three places:**
  - the door panel gains one line — *"This bar has not moved since 4 Mar 26"*, or *"Raised on 12 Sep:
    standing 62 → 70. You cleared the old one."* **A refusal that names its clause is better; a refusal
    that names its clause and its date is honest.**
  - the watch (§F) can say *"the door has not moved"* when it fires, which is the difference between a
    notification and a promise kept;
  - a member admitted under an old bar can see they were, which is the answer to the question a private
    room always eventually raises: *would I get in today?*
- **Reversed:** a lowered bar is news to the people outside; a raised bar is news to the people inside,
  because it tells them what the room now thinks it is. The same row means two different things to two
  audiences and **it is shown to both** — which is the strongest argument for putting it in an append-only
  trail rather than a notification.
- **To reverse it:** the kind is additive. Remove it from `ADMIN_TRAIL` and every surface renders exactly
  what it renders today.

---

## PROPOSED — shared

**Queued for the co-ordinating pass. No tab agent edits these and this one has not.**

1. ⛔ **`src/components/Room.tsx:58` — `--room-ink-2` is `color-mix(… ${hue.deep} 74%, ${hue.room})`, and
   74% is not enough for the lighter `deep`s.** Measured **3.02:1** on GR Lime, which is this tab's ground
   and therefore its eyebrow, its 16.5px fact sentence, every state label and every room blurb. **86%
   clears 4.5:1 on lime and does not harm the darker hues.** This is a one-number shared fix that pays
   several tabs' contrast debt at once — `life` (DS Peach) and `race` (TK Amber) have the next-lightest
   `deep`s and should be re-measured in the same pass.
2. ⛔ **White on `--color-brand` measures 3.31:1** at 14px/600 — every primary button in the product
   (`Btn`, `ActBtn`). Four instances on this tab alone. A platform decision: either the label goes to
   `--color-brand-deep` on a `--color-brand-soft` ground, or brand buttons accept 3.31 as a documented
   exception. **It cannot be decided inside a tab.**
3. ⛔ **`src/lib/types.ts:536` — `AdminEvent["kind"]` needs `bar-change`** (invention ②). Shared type,
   shared seed, read by `/trust` as well as here.
4. ⛔ **`src/lib/seed.ts:261` — `SOCIETIES.filter((x) => x.route !== "invitation")`** is why the reader's
   only admin room has no applications and therefore no admin panel at all (§BROKEN 10). Either seed a
   room the reader admins that takes applications, or the admin surface must stop being gated on
   `apps.length` — §F does the latter and is the better fix.
5. **`src/components/prim.tsx` — `Refusal` needs a `clause` prop.** It takes `label` + children and
   renders 13.5px prose. **A named clause is a different kind of thing from a sentence and belongs in
   `--font-mono` at the top of the box.** Every wall in the product is supposed to name its clause and
   the shared component has no slot for one. (Round two raised this; still open.)
6. **`src/components/Follow.tsx` — `KeyLine` should render an `absent` figure with its clause underneath.**
   It already accepts `absent`; it needs one more line, and then `keyInfoSociety` can return *why* rather
   than omitting the row.
7. **`src/lib/content.ts:432` `SOCIETIES.slice(0, 4)`** — three of the five rooms the reader belongs to
   have no conversation at all; and **`:436`** — every society thread is the same seven lines with
   `${s.name}` swapped; and **`:625-637`** — nine fixed `detail` strings across ~80 trail rows, of which
   **three of the eight rendered on `/societies` are byte-identical**. A bar-room and an
   invitation-room do not argue about the same things and should not be seeded as if they do.
8. **`Shell.tsx` — the `5px` ⌘K kbd radius is still not a platform token.** Round two queued it; it is
   the only stray radius on this tab; it is one character.
9. **Motion UI sections wanted** (a tab may not run `npx shadcn@latest add`):
   `motion://ui/react/accordion` for the register's group disclosure and the room page's clause
   expansion; `motion://ui/react/stats-live-panel` for its **path-drawn sparkline**, which is the shape
   the Sill's threshold and seat rail both need and which nothing in this repo currently demonstrates.
10. ⚑ **`useCurtains` (`motion-plus/react`, `react-entry.d.ts:538`) is installed and unused, one round
    on.** `SYSTEM-9.md` §④ names *"moving between places"*; `AnimateView` now covers page arrival
    (`PageIn.tsx`), and `useCurtains` is the React-19-correct cover that holds across Suspense.
    **Passing through a door is the best argument for it in the product.** A platform decision.
11. ⛔ **A product question this tab cannot settle alone: is the admin trail public?** Today it is, on the
    index, for every room, to everybody, naming both actor and subject, 588px above a card that refuses
    the same room's job count (§BROKEN 2). This tab has scoped it to rooms the reader is in as the
    conservative reading and marked it `raised ⑤`. **`/trust` owns the platform's answer and the decision
    belongs above a tab.**
12. ⚑ **A hazard for the fan-out itself, not a design change.** The Playwright MCP browser and the
    scratchpad directory are both **shared across all twenty-two agents**: tab selection drifts mid-call
    and scratch files are overwritten within minutes. Three of my first measurements came back from
    another tab's page. **Round four's agent brief should say: launch a private Chromium from
    `node_modules/playwright`, and namespace every scratch path by tab.**
