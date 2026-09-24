# BRIEF-32 — THE DOOR A STRANGER MEETS

> **LIFT:** *After this round, everything a person with no account can see, press or forward on Pantara
> is true: no control bounces them back to where they stand, no figure is contradicted by the next
> screen, no promise is made by a panel that can never render, and a link somebody forwards arrives
> looking like Pantara.*

⛔ **DRIVEN BY THE DESK AGAINST THE LIVE TREE, 2026-09-24**, at `ade4ad6` (*ROUND 30 IS LIVE*). Every
line below was produced by a command against `/Users/kirillpovarenkin/pantara-live`, not by an audit
file. **Four claims the round's own scope handed me were WRONG and are corrected in the table.**

> ⚑ **THE BASELINE, SO YOU CAN TELL WHAT IS YOURS.** *`git diff --stat 3fbb517 ade4ad6` touches only
> `BRIEF-30.md` and `CLAUDE.md` — **nothing under `src/` moved.** But the working tree already carries
> uncommitted `src/lib/db/limit.ts`, `src/lib/db/reset.ts`, `src/lib/db/session.ts`, `src/lib/fmt.ts`
> and a new `src/lib/clock.ts`: that is `BRIEF-30` `M1` in flight, and it is not this brief's.*

> ⛔ **ROW IDS: THIS BRIEF'S ROWS ARE `P1`…`P6`.** *A bare `N1`, `K5`, `L5`, `M1`, `G15` below always
> means **another round's** row and is always given with a file you can open. **The desk's own recorded
> fault is mixing the two.** Where this brief points at itself it says `P`.*

---

## ⛔ WHAT WAS DRIVEN — AND WHAT IS ALREADY FIXED

> ⛔ **READ THE REFUTATIONS FIRST.** *The sweep this round came from is a day old and three of its
> premises have already been closed by round 29. Building against them costs you a round.*

| claim | verdict | the command, and the line |
|---|---|---|
| "the member sidebar renders on every public route **including a Log out button** for someone with no account" | ⛔ **REFUTED — round 29 `N1` closed it (`ROUND-29.md:46`)** | `Rail.tsx:108` gates `<Nav>` on `handle` · `:116` the credit meter · `:117` the "You" avatar · **`:145` is a ternary: a member gets `Log out`, a visitor gets `Sign in` to `/enter`.** Driven: `curl -s localhost:<port>/welcome \| grep -c 'Log out'` → **0**. And it is DEFENDED — `scripts/door.mjs:51-55` fails the build if a signed-out visitor is shown a `Log out` control or a member rail tile |
| "the bell renders for a visitor" | ⛔ **NOT A FAULT** | `Bell.tsx:36-40` — `bellState()` returns `null` with no session, so `BellSlot` (`BellFeed.tsx:33-36`) renders nothing. **Do not chase it** |
| "the visitor rail is clean" | ⛔ **REFUTED THE OTHER WAY — ROUND 29 FIXED ONE OF ITS TWO LINKS** | **Driven, cookieless, on all six public pages: the `<aside class="rail">` holds exactly two links — `/` and `/enter`.** `Rail.tsx:97` is an ungated `<Link href="/" aria-label="Pantara home">`, and **`GET /` cookieless answers `307 → /welcome`** with *no* `?to=` (`middleware.ts:86`). **That is round 29 `N1`'s exact fault surviving in the component `N1` was written about.** It is `P1`'s first line |
| "**five of seven** public pages share one browser tab title" | ⚑ **RIGHT FAULT, WRONG POPULATION — TWICE** | there are **SIX** public pages — `lib/public.ts:30-62` lists `/welcome` `/onboarding` `/enter` `/forgot` `/promises` `/help` and **five** API routes. **Five FILES call `pageMeta("welcome")` and one of them, `verify/page.tsx:20`, is not public.** ⛔ *And `/onboarding` is already right:* **driven, it serves `<title>Onboarding · Pantara</title>`.** The true count is in `P5` |
| "of 21 links in a band headed *Twenty places*, twenty bounce back to `/welcome`" | ✅ **CONFIRMED, and it is a quarter of the problem** | `SURFACES` holds **21** entries (`surfaces.ts:19-61`, counted by script). `Places.tsx:84` renders one `<Link href={/${p.slug}}>` each. Only `onboarding` is in the public set. **The band is 21 of 78 — driven, see `P1`** |
| "every figure on the door is computed from 288 generated fixtures while `/enter` says the members are scenery" | ✅ **CONFIRMED** | `seed.ts:561` `const TOTAL_BRICKS = 288` · `welcome/page.tsx:113,114,115,119,124,157,174,593` · `enter/page.tsx:158` |
| "the join funnel's last screen shows *rooms you already clear*, structurally always zero, and the panel below it is unreachable code" | ✅ **CONFIRMED, and the cause is ONE string comparison** | `Onboard.tsx:354-355` stores a display LABEL · `seed.ts:307` holds a band CODE · `Onboard.tsx:181` compares them. Proof in `P3` |
| "`/invites` has ZERO inbound links anywhere" | ✅ **CONFIRMED — but not by the mechanism the sweep named** | `grep -rn "/invites" src --include='*.tsx' --include='*.ts'` outside `src/app/invites/` returns **three** hits: `makeInvite.ts:48` and `revokeInvite.ts:33`, which are the **`href` argument of `did()`** (`server/acts/_shape.ts:43`), and `server/acts/joinPantara.ts:40`, an **import** of `@/lib/db/invites`. ⛔ *`revalidatePath` appears **nowhere** in `src/` — do not go looking for it.* **None of the three is a link** |

**⚑ THE PATTERN UNDER ALL SIX ROWS OF THIS BRIEF.** Round 29 `N1` fixed *part of* the RAIL for a visitor
and proved that part with a gate. *It did not fix the rail's own brand mark, the topbar, the mobile
sheet, the door's own nav, or the palette.* **The rule was right and it was applied to three links out
of eighty-eight. This round applies it to the rest of the door.**

---

## ⛔ THE REFERENCE BASE

> ⛔ **NOTHING HERE IS DESIGNED COLD.** *Five of six rows repair logic and copy that already exists. The
> parts that are DRAWN — a public topbar, a gate panel, a forwarded-link preview — take their base from
> refero, all three layers, both screen images opened at full size before this was written.*

**THE GROUND IS PAPER.** `globals.css:18` `--color-paper: #fbf9f7` · `:21` `--color-ink: #1b1420` ·
`:10` `--color-brand: #ff4d2e`. ⛔ *The luminance step goes DOWN into `--color-sunk: #f2eeea` (`:20`),
never up into white.* **All four driven at those exact lines.**

**FLOW — refero `7971`, "B150 New Member Onboarding"** (b150.ai, 28 screens, `refero.design/flows/7971`).
*A public marketing site → create account → verify email → **invite code** → a short wizard → the
authenticated feed.* **It is our exact shape: a professional network, gated by a forwardable invite,
whose door has to work for somebody who has nothing.** Read its step ordering before touching `P3`.

**SCREEN ① — refero `166fc30c-366a-4cdf-88d1-c2b89cf38f5b`, B150 Marketing Landing, IMAGE OPENED, full.**
*The signed-out top bar carries **four text items and nothing else** — `CONTACT · LOGIN · SIGN UP · JOIN
BETA`. There is no product navigation on it at all.* The hero is one image, a three-line display
headline and **one pill**. Section boundaries are small centred mono-caps eyebrows. The closing band
repeats **the same single pill**. The dark footer is three link columns plus a fourth that repeats the
pill under one line of copy. **The lesson for `P1` and `P2`: a signed-out door offers only the acts a
stranger can perform, and it offers the same one repeatedly rather than twenty they cannot.**

**SCREEN ② — refero `d1ffb940-7c27-4189-bf57-3a0f1545cbf3`, B150 "Invite Code Required", IMAGE OPENED, full.**
*One centred card on a warm off-white, hairline border, no shadow. Heading. Then a paragraph that names
**who you are signed in as**, **what is missing**, and **where to get one**. A labelled field. One dark
pill with an arrow. A small mono `SIGN OUT` underneath — the way back out. Nothing else on the page: no
nav, no footer, no product chrome.* **The lesson for `P3` and `P6`: a gate names the one thing missing,
the one act available and the way back out — and a screen that cannot offer a thing says so in words
rather than printing a zero.**

**STYLE — refero `9d0e9f91-616f-49af-9e04-4ad33ce711d6`, Poly (poly.app).** *"A warm canvas-white base
with strong black typography… a single orange-red gradient accent used sparingly for the brand mark and
primary action."* **That is structurally our palette already** — paper, violet-black ink, one persimmon.
Take its restraint on where the accent is spent: **the brand mark and the primary action, and nowhere
else.**

**ANYTHING THAT MOVES** names `motion.dev` / Motion+ for its mechanism and the theme for its values.

> ⛔ **THE THEME IS `motion.theme.ts` AT THE REPO ROOT — `/Users/kirillpovarenkin/pantara-live/motion.theme.ts`,
> NOT under `src/`.** *The desk looked in `src/lib/` first and found nothing; so will you.* **Driven:
> it holds seven named transitions at `:102-108` — `snap` `ui` `gentle` `lively` `ambient` `page`
> `signature` — and six of the seven are on one curve, `[0.16, 1, 0.3, 1]`; only `ambient` differs
> (`[0.45, 0, 0.15, 1]`, `:106`).** ⚑ *Do not confuse it with `src/components/motion-ui/ui-theme/index.ts`,
> which is the library's own bundled `defaultTheme` on a different curve and is not what this product
> reads.*

⛔ **PREFER ONE OF THE SEVEN, AND IF YOU WRITE A NUMBER, SAY WHICH OF THE SEVEN IT STANDS IN FOR AND
WHY.** *A flat "never write a number" would be a rule the reference base itself breaks —
`Places.tsx:65` writes `spring={{ stiffness: 420, damping: 32 }}` and `:74` writes another, because
Motion+'s `Cursor` takes a spring rather than a token.* **`Places.tsx:22-49` is the form the note takes:
the Motion+ source by URL (`motion://examples/react/cursor-custom-content`), the amplitude measured
(`:36-39`, "the largest hover response in the product") and the at-rest rule that survives no-JS
(`:41-45`).** *If you change what is in that list, that block is what you update.*

---

## THE ROWS

> ⛔ **EACH ROW STATES WHAT MUST BE TRUE WHEN IT CLOSES, AND ALMOST NOTHING ABOUT HOW.** *Traps are
> NAMED, not solved. The construction is yours, and the desk's record is that when it prescribes the
> construction it gets the seams wrong.*
> **Every row below is takeable on its own, in any order.**

---

- [x] **P1 · NOTHING ON THE FRONT DOOR SENDS A STRANGER BACK TO THE FRONT DOOR**

**THE END:** *a person with no account can press anything on `/welcome` and something happens. No
control on that page answers `307` back to the page they are standing on.*

⛔ **DRIVEN BY FETCHING THE SERVED, COOKIELESS `/welcome` AND COUNTING EVERY `<a href>` IN IT** — the
rule is `middleware.ts:79-87`: *`isPublic(path)` is false → no cookie → `redirect("/welcome")`.*

**THE COUNT, MEASURED NOT DERIVED: 88 anchors. 10 answer `200`. 78 answer `307` back to this page.**

| where | how many | the destination |
|---|---|---|
| ⛔ **`Rail.tsx:97`** | **1** | **the rail's own Pantara mark — `href="/"`, and `/` is not public** |
| `welcome/page.tsx:222` · `:223` | 2 | the door's own nav — `Market` → `/market`, `How it holds` → `/trust` |
| `welcome/page.tsx:381` | 12 | the twelve field tiles — `/market?d=` · `/make?t=make&d=` (`/network?m=fields` on `?side=need`) |
| `Canvas.tsx:197` (wide) **and** `:123` (narrow) | 24 | **both faces are in the served HTML** — driven: 12 `class="cv-block"` *and* 12 `class="cv-bar"` |
| `Canvas.tsx:164` **and** `:321` | 2 | `Look around first` → `/market`, once per face |
| `welcome/page.tsx:333` · `:581` | 2 | `All N open jobs →` and the closing `Look around first` |
| `TheWay.tsx:244` | 1 | `What else it will not do →` → `/trust` |
| `SettledStrip.tsx:67` | 14 | every settled row on the ticker → `/brick/<code>` (`welcome:159` slices 14) |
| `Places.tsx:84` | 20 of 21 | the band — only `/onboarding` is public |
| *(the remainder)* | — | measured total `/market` ×39 · `/brick` ×14 · `/make` ×4 · `/trust` ×3 · `/` ×1 · seventeen single place links |

**⛔ THE TEN THAT WORK, ALL OF THEM:** `/onboarding` ×5 (`welcome:247`, `welcome:576`, `Canvas:152`,
`Canvas:313`, the `Places` tile) · `/enter` ×2 (`Rail:145`, `welcome:245`) · `/welcome` ×1
(`welcome:217`, the header wordmark) · `/welcome?side=do` and `?side=need` (`welcome:368`, `:372`).
*That is the whole door.* ⚑ *A seventh public control, `welcome:277`, renders only when `?to=` is set.*

> ⛔ **THE RAIL MARK IS THE WORST OF THE 78 AND IT IS FIRST.** *`Rail` is rendered by `app/layout.tsx:105`
> on **every route**, so `Rail.tsx:97` is on all six public pages — driven, the visitor rail on `/welcome`,
> `/enter`, `/forgot`, `/promises`, `/help` and `/onboarding` holds exactly `/` and `/enter`.* **And
> `middleware.ts:86` is `pathname === "/" ? "" : ...`, so `/` redirects with NO `?to=` — the bounced
> strip at `welcome:270-279` does not render and the press is completely silent.** *`welcome/page.tsx:224-235`
> records round 29 `N1` finding this exact `href="/"` on a different control and fixing it there.*

> ⛔ **AND THE FILE SAYS SO ITSELF, IN A CLAIM THAT IS NOW FALSE.** `welcome/page.tsx:65-67`, under the
> `§INVENTED` heading at `:61`: ***"the door is navigable without an account. Every block and every rail
> tile is a link into that field, so a stranger can enter at Security & Audit rather than at the top."***
> **That was true when it was written. `lib/public.ts` landed on 2026-09-23 and killed it, and the
> comment was never revisited** — the same failure mode round 29 `N1` recorded for the `Sign in` link:
> *"the link never changed; the ground under it did."* ⚑ *`:68-69` claims both inventions are
> "reversible in one commit"; that sentence is now part of what is false.*

⚑ **AND THE HEADING IS OFF BY ONE.** `welcome/page.tsx:552` reads **"Twenty places. Walk into any of
them."** `SURFACES` holds **twenty-one** (`surfaces.ts:19-61`, counted by script). *Its caption, `:555`, is*
**"No account, no form."**

**DONE WHEN:** *a cookieless `GET /welcome` yields no anchor whose destination answers a `307` — press
every one of the 88 and read the status, do not read the list* · *the heading and the list agree on a
number* · **driven in a browser with no session, not by grep.**

> ⚑ **WHAT IS NOT A FAULT, SO YOU DO NOT "FIX" IT.** *Four anchors point at `/welcome` ON PURPOSE and
> answer `200`: the header wordmark `welcome:217` and the side switch `welcome:368` / `:372`, whose own
> comment at `:363-366` explains that it re-reads rather than navigates.* **The test is the status code,
> never the href.**
> ⛔ **THE TRAP — THIS IS A DECISION, NOT A LINK EDIT, AND THE DESK IS NOT MAKING IT.** *Three answers
> are each defensible: remove the link, keep it and make it an honest door into `/enter?to=` with a line
> saying what is behind it, or open a read-only public view of that place. **They are different
> products.** Take the one you can justify and say which in the commit.*
> ⛔ **THE SECOND TRAP: `?to=` ALREADY WORKS AND MUST KEEP WORKING.** *`middleware.ts:86` preserves the
> destination · `welcome/page.tsx:85-86` validates it as a relative path (an absolute URL here is an
> open redirect) · `:245` and `:277` hand it to `/enter`.* **Round 29 paid for that chain. Do not break
> it while removing the links that feed it.** ⚑ *Driven: `GET /work` → `/welcome?to=%2Fwork`.*
> ⚑ **THE THIRD TRAP: `Places` is `"use client"` and its Motion+ `Cursor` zones are the place's JOB
> string** (`Places.tsx:84`, `data-cursor-zone={p.job}`). *Changing what is in the list changes what the
> pointer says, and `Places.tsx:36-39` declares that amplitude as the largest hover response in the
> product.*
> ⚑ **THE FOURTH TRAP: `Canvas` SERVES BOTH FACES AND HIDES ONE WITH CSS** — `globals.css:726-729`,
> `.cv-wide`/`.cv-narrow` are `display:none` to each other below 900px. **Fixing only the face you can
> see at your own window width leaves twelve live links in the HTML.**

---

- [x] **P2 · THE CHROME ON A PUBLIC PAGE BELONGS TO A VISITOR**

**THE END:** *on all six public pages — `/welcome`, `/enter`, `/forgot`, `/promises`, `/help`,
`/onboarding` — every control in the shared chrome either does something for a person with no account,
or is not on the screen.*

⛔ **ROUND 29 GATED PART OF THE RAIL AND LEFT THE REST.** *`Shell` is rendered by the five inner public
pages (`enter:79`, `forgot:74`, `promises:76`, `help:41`, `onboarding:50`) and `Rail` is rendered above
all of them by `app/layout.tsx:105`. Three ungated children:*

- ⛔ **THE RAIL'S BRAND MARK — `Rail.tsx:97`.** *`href="/"`, on all six, for a visitor, `307` back to the
  door.* **It is `P1`'s first row seen from the chrome side; close it in whichever row you take first
  and say so in the other's commit.**
- ⛔ **`MobileNav` — `Shell.tsx:36`.** *It maps **all 21 `SURFACES`** into a sheet grouped by `JOBS`
  (`MobileNav.tsx:66-87`), **with no reference to a session**, and the hamburger appears below 900px —
  `MobileNav.tsx:107` — **which is how most strangers arrive.** Twenty of those twenty-one bounce.
  ⚑ **AND IT IS INVISIBLE TO A STATIC READ: driven, a cookieless `GET /enter` contains ZERO
  `href="/work"`.** *`MobileNav.tsx:36-38` is `<AnimatePresence>{open && …}` — the links enter the DOM
  only once the hamburger is pressed, so this one must be **pressed**, not fetched.*
- ⛔ **`PaletteHandle` — `Shell.tsx:88`.** *A pill in the top right of the five inner public pages
  reading **"Find anywhere, anyone, any job ⌘K"** (`PaletteHandle.tsx:53-55`).* **It is dead for a
  visitor, and the chain is three files long:** `openPalette()` dispatches `PALETTE_EVENT`
  (`PaletteHandle.tsx:35`, `:38-40`) → the event has **exactly one listener in the tree**, `Nav.tsx:70`
  → `Nav` is mounted **only** at `Rail.tsx:108`, **behind `handle`**. *A stranger presses it and nothing
  at all happens.* ⚑ **It carries `hide-sm` (`PaletteHandle.tsx:47`) and `globals.css:4177` hides that
  class at ≤700px, so it is a 1440 fault and absent at 390** — *do not read its absence on a phone as
  the row being done.*

⚑ **`/welcome` IS NOT EXEMPT, AND THE DESK GOT THIS WRONG ONCE ALREADY.** *It is true that `/welcome`
does not render `Shell` — it is its own `<div>` at `welcome:199` — and it is **false** that it therefore
has no shared chrome.* **Driven: the served `/welcome` carries `<aside class="rail">`, because round 15
lifted the rail into the layout (`app/layout.tsx:75-80`, `:105`) and it has been above every page ever
since.** *So `MobileNav` and `PaletteHandle` are the five inner pages; the rail mark is all six.*

**DONE WHEN:** *a cookieless render of each of the six public pages shows no control that is inert or
that leads somewhere the caller may not go* · **driven signed-out at 1440 AND at 390, with the mobile
sheet actually OPENED at 390.**

> ⛔ **THE TRAP — `npm run door` WILL PASS A FIX THAT IS NOT A FIX, FOR THREE REASONS.** *`scripts/door.mjs:54`
> looks at `aside.rail` only, and only for three hrefs:* `aside.rail a[href="/work"], a[href="/inbox"],
> a[href="/wire"]`. **① It does not look for `a[href="/"]`, so the rail mark passes it today. ② The mobile
> sheet is a portal into `document.body` (`MobileNav.tsx:106`) and is not inside `aside.rail`. ③ The whole
> script runs in one context at `{ width: 1440 }` (`door.mjs:41`), where the hamburger is `display:none`
> and the sheet never opens.** *A green `door` is not evidence for this row. Extend what it looks at, or
> the next round inherits this.*
> ⛔ **THE SECOND TRAP: `Shell` IS SYNCHRONOUS ON PURPOSE AND MUST STAY SO.** *`Shell.tsx:89-96` carries
> round 28 `L5`: an async child of this shell is a streaming boundary in the header of every route, and
> it put a React warning on the console of fifteen of them.* **Whatever tells the topbar who is looking
> must not make `Shell` async** — `app/layout.tsx:72` (`const bell = await bellState();`) already does
> exactly this read once, for the bell, and `Rail` (`Rail.tsx:75-76`) is already the component that knows.
> ⚑ **THE THIRD TRAP: THE FOOTER IS THE SHELL'S, NOT THE DOOR'S.** *`Shell.tsx:121-134` is round 27
> `K4`'s footer with `/promises` and `/help`; `/welcome` has its own at `welcome:593`.* **They are two
> objects and a change to one is not a change to the other.**

---

- [ ] **P3 · THE LAST SCREEN OF THE JOIN FUNNEL TELLS THE TRUTH ABOUT WHICH ROOMS YOU CLEAR**

**THE END:** *a person finishing the six answers sees the real number of rooms their answers open — and
if that number is zero, the screen says something true instead of printing a zero under a promise. The
panel that lists them renders when there are any to list.*

⛔ **THE CAUSE IS ONE STRING COMPARISON, AND EVERY PIECE OF IT IS ON DISK:**

| file:line | what it holds |
|---|---|
| `Onboard.tsx:354-355` | the capital picker's six options are **display labels** — `"None declared"`, `"Under £50k"`, `"£50k – £250k"`, `"£250k – £1m"`, **`"£1m – £10m"`**, `"Over £10m"` — and `:355` `setCapital(c)` stores the label |
| `seed.ts:307` | `first-cheque`'s bar holds **band codes** — `capital: ["1m-10m", "over-10m"]` |
| `Onboard.tsx:181` | `!s.bar.capital.includes(capital)` — **`"£1m – £10m"` is never `"1m-10m"`** |
| `types.ts:4` and `:6-13` | both vocabularies **and** the map between them (`CAPITAL_BAND_LABEL`) already exist |

⛔ **AND `first-cheque` IS THE ONLY ROOM THAT COULD EVER QUALIFY.** *`Onboard.tsx:179` drops any society
whose `route` is not `"bar"` — driven, `grep -n 'route: "bar"' src/lib/seed.ts` returns **four**:
`:286` `:293` `:306` `:313`. `Onboard.tsx:180` then refuses any with `minDelivered > 0` or
`minStanding > 0`, and of those four bars — `seed.ts:287` `:294` `:307` `:314` — **only `:307` has both
at zero**.* **So `clearsFor` is structurally `[]`, always. Therefore:**

- `Onboard.tsx:400` — the `<Stat>` labelled **"rooms you already clear"** prints **`0`**, for everybody, forever;
- `Onboard.tsx:510` — `{clearsFor.length > 0 && step >= 3 && (` — **the whole "Rooms whose door you already clear" panel at `:513` is unreachable code.**

> ⚑ **WHY THE `minDelivered: 0` GREP IS NOT THE PROOF.** *`onboarding/page.tsx:42` rewrites every
> society as `minDelivered: s.bar?.minDelivered ?? 0`, so a `null` bar arrives at the client as a zero.*
> **The grep over `seed.ts` is evidence about the fixture; the four bars above are the proof about the
> value `clearsFor` actually tests.**

⚑ **THE OTHER TWO LEGS ARE SOUND — DO NOT TOUCH THEM.** *`picked` holds `DomainId` codes
(`Onboard.tsx:337`, `setPicked` with `d.id`), so `:182` matches correctly. `first-cheque`'s `entityKind`
is `null` (`seed.ts:307`), so `:183` is skipped.* ⛔ **AND THE SERVER IS ALREADY RIGHT:**
`src/server/acts/joinPantara.ts:69` runs the answer through `toCapital` (`lib/answers.ts:26-30`) before
it is stored. **What is stored is correct. Only this screen is wrong.**

**THE COPY THAT DEPENDS ON IT**, verbatim — `Onboard.tsx:396`: ***"Your first screen is already full…
You arrive in a Market filtered to what you declared, and in the rooms whose doors you already clear.
You are not shown an empty state and asked to fill it."***

**DONE WHEN:** *a member who answers `£1m – £10m` at step 4 and, at step 3, picks the field chip labelled
**`Capital`** — that is the `CP` domain, `taxonomy.ts:20`, and there is no chip reading "Capital
Projects" — sees `First Cheque`* · *a member who answers `None declared` sees the honest count and a
sentence they can act on* · **driven through the funnel twice, once each way.**

> ⛔ **THE TRAP — THE OPPOSITE FAULT IS THE ONE THIS CODE ALREADY PAID FOR.** *`onboarding/page.tsx:27-39`
> carries round nine's finding verbatim: an earlier version **told a new member they cleared a room they
> did not**, because it read two of the five legs of the bar.* **The end is the TRUE number. If that
> number is usually zero, the row is closed by a screen that says so well — not by a screen that finds
> something to show.**
> ⚑ **HIS STANDING RULING GOVERNS THAT CHOICE:** *every member has their own account and **a fresh empty
> one is NORMAL**.* **A funnel that has to manufacture a non-zero figure to feel finished is arguing
> against him.**
> ⛔ **THE THIRD TRAP: `first-cheque`'s BAR MAY SIMPLY BE WRONG FOR A BETA.** *It asks a person joining a
> marketplace on day one to declare £1m–£10m of capital behind them.* **That is his call, not yours —
> name it and move on.**

---

- [ ] **P4 · WHAT THE DOOR CLAIMS AND WHAT THE NEXT SCREEN ADMITS DO NOT CONTRADICT EACH OTHER**

**THE END:** *a stranger cannot read a settlement total, a member count and twelve field valuations on
`/welcome` and then be told, one click later on `/enter`, that the people behind them are scenery.*

⛔ **THE DOOR IS COMPUTED ENTIRELY FROM THE GENERATED RECORD:**

| `welcome/page.tsx` | what is printed |
|---|---|
| `:113` `:114` `:115` | `settled`, `open`, and the money paid — all from `BRICKS` |
| `:119` | `people` — members with a delivery, from `MEMBERS` |
| `:124-144` | **all twelve field volumes, medians, people-counts and settled-counts** — the hero composition's areas are these numbers |
| `:157-169` | the fourteen rows on the settled ticker |
| `:174-184` | the eight rows on the open board |
| `:593` | the footer — `{settled.length} settled · {people} members` |

**`seed.ts:561` — `const TOTAL_BRICKS = 288`.** *Every figure above is a slice of those 288.*

⛔ **AND `enter/page.tsx:158-159` SAYS, TO THE SAME PERSON, ONE CLICK LATER:** ***"The members the
platform wrote are scenery: they have no password and nobody can sign in as them."***

⚑ **THE PRODUCT ALREADY HOLDS THE RULE IT IS BREAKING.** *`welcome/page.tsx:195` prints, as one of the
four things Pantara refuses to do:* ***"A thin record is not priced — under `THIN` settlements a field
carries no median, and under `DISTRIBUTION_FLOOR` it carries no distribution — left blank rather than
given a number nobody can stand behind."*** **The door states that rule and then prices twelve fields
off fixtures.**

**DONE WHEN:** *nothing on `/welcome` asserts a quantity about real people or real money that `/enter`
contradicts* · **driven by reading the two screens in sequence, signed out, as one person would.**

> ⛔ **THE TRAP — EMPTYING THE DOOR IS NOT THE END EITHER.** *`welcome/page.tsx:153-156` carries round
> three's finding: a stranger could read the entire front door and **never see one job**; 900px of it
> held zero text elements. Two real objects were put into that space on purpose.* **A door that shows
> nothing fails a different, already-recorded test.**
> ⛔ **THE SECOND TRAP: THE MECHANISM FOR "IS THIS REAL" ALREADY EXISTS TWICE.** *`lib/db/overlay.ts`
> merges real rows over the generated record and says so when it cannot (`:51-61`), and `FellBack`
> (`Shell.tsx:110`) is the component that tells a member when the record they are reading is not the
> live one.* **A third expression of the same idea is a fourth copy of a definition — the fault
> `atlas.ts` was created to end (`Rail.tsx:51-55`).**
> ⚑ **THE THIRD TRAP: THIS ROW IS ABOUT THE CLAIM, NOT ABOUT THE FIXTURES.** *Replacing 288 generated
> bricks with real ones is not a door question and is not in this brief.*

---

- [ ] **P5 · EVERY PUBLIC PAGE HAS ITS OWN NAME, AND A FORWARDED LINK LOOKS LIKE PANTARA BEFORE IT IS OPENED**

**THE END:** *each of the six public pages carries a title and a description that name **that page**, and
a Pantara link pasted into a message, an email or a chat renders as Pantara rather than as a bare URL.*

⛔ **FIVE FILES ASK FOR METADATA UNDER A SLUG THAT DOES NOT EXIST:**

```
verify/page.tsx:20 · enter/page.tsx:37 · promises/page.tsx:35 · forgot/page.tsx:58 · help/page.tsx:26
    export const metadata = pageMeta("welcome");
```

*`SURFACES` holds 21 slugs and **`welcome` is not one of them** (driven by script over
`surfaces.ts:19-61`). So `surfaces.ts:96-97` takes the `if (!s)` branch and returns* **`{ title:
"Pantara" }`.**

⛔ **AND `/welcome` ITSELF EXPORTS NO `metadata`.** *Its only module-level exports are `dynamic` at `:22`
and the page component at `:74`, so it inherits `layout.tsx:48-51` — the same `"Pantara"`.*

> ⛔ **WHAT IS ACTUALLY SERVED, DRIVEN, NOT INFERRED — AND IT IS NOT "NO DESCRIPTION".** *Next merges
> metadata field by field, so `{ title: "Pantara" }` overrides the title and **inherits the layout's
> description**. Fetched cookieless:*
>
> | page | `<title>` | `<meta name="description">` |
> |---|---|---|
> | `/welcome` `/enter` `/forgot` `/promises` `/help` | **`Pantara`**, all five | **the root layout's one line**, all five |
> | `/onboarding` | `Onboarding · Pantara` | `How you joined, and what you told us.` |
>
> **So it is FIVE of six sharing one tab, not six — `/onboarding` is already right and must not be
> rewritten — and the fault is that five pages describe themselves with one generic sentence, not that
> they describe themselves with none.** ⚑ *`/verify` is not public: cookieless it `307`s to `/welcome`,
> which is why it is absent from the table — and it still carries the bug for a member who reaches it.*

⛔ **AND THERE IS NO LINK PREVIEW ANYWHERE.** *`grep -rn "openGraph\|twitter:" src/` returns **zero**.
`find src/app -name "opengraph-image*" -o -name "twitter-image*"` returns **zero**. The only image asset
in the route tree is `src/app/icon.svg`.*

⚑ **THIS IS THE ROW HIS OWN RULING RESTS ON, verbatim:** ***1000 beta members** on a **forwardable
invite link** that makes an account.* **The link is `/onboarding?i=<code>` (`invites/page.tsx:100-102`),
and forwarding is the point** — `src/app/invites/page.tsx:4` says *"A link forwarded to a thousand
people is forwarded again by some of them."* **Today that link previews as the word `Pantara`, nothing
else, on whatever platform it lands in.**

**DONE WHEN:** *the six public pages serve six distinguishable titles and six descriptions that are
about those pages* · *`/verify` is not left carrying the bug* · *a link to `/welcome` and a link to
`/onboarding?i=<code>` each produce a preview with a title, a description and an image* · **driven by
fetching the served HTML of each and reading the tags, not the source.**

> ⛔ **THE TRAP — WRITING NEW STRINGS IS HOW THIS BECAME A BUG.** *`surfaces.ts:80-94` carries round
> eleven's ruling: the human description of each place **already existed three times and the three
> disagreed**, with SEO & GEO describing itself three different ways, and "a title fix that wrote an
> eighteenth-and-nineteenth string would have made a fourth set."* **`pageMeta` derives from one table on
> purpose.**
> ⛔ **THE SEAM, AND IT IS THE REASON THE BUG EXISTS: THE PUBLIC PAGES ARE NOT PLACES.** *`/enter`,
> `/forgot`, `/promises` and `/help` are not in `SURFACES` and must not be added to it — `SURFACES` feeds
> the rail, the switcher, `findIndex()` (`find.ts:16`), `MobileNav` (`MobileNav.tsx:69`), the map's live
> figures and `TOTAL_OBJECTIVES` (`surfaces.ts:78`).* **Adding four rows there puts four new tiles in the
> member rail. Find the other answer.**
> ⚑ **THE THIRD TRAP: `pageMeta("welcome")` FAILS SILENTLY BY DESIGN.** *`surfaces.ts:97` returns a valid
> object for an unknown slug rather than throwing, which is why nobody noticed for eleven rounds.*

---

- [ ] **P6 · THE INVITATION IS REACHABLE, AND "THE THOUSAND" IS A NUMBER HE CAN SEE WITHOUT TYPING A URL**

**THE END:** *the person who runs this platform can reach the invitation roster from inside the product,
and the page hands over something that can actually be forwarded.*

⛔ **`/invites` HAS NO INBOUND LINK IN THE TREE.** *`grep -rn "/invites" src --include='*.tsx'
--include='*.ts'` outside `src/app/invites/` returns exactly three hits, and **not one is a link**:
`makeInvite.ts:48` and `revokeInvite.ts:33` pass `"/invites"` as the fourth argument of `did()`
(`server/acts/_shape.ts:43` — `did(says, row?, shows?, href?)`), and `server/acts/joinPantara.ts:40` is
an `import` of `@/lib/db/invites`.* **Zero links. Zero rail tiles. Zero switcher entries** — `invites` is
not in `SURFACES`, so it is not in `findIndex()` (`find.ts:16`) and not in the mobile sheet
(`MobileNav.tsx:69`). ***It is a page that can only be reached by knowing it is there.***

⛔ **AND THE TOKEN IS PRINTED AS TEXT, NOT HANDED OVER.** *`invites/page.tsx:100-102`:* **"The link is
`/onboarding?i={r.code}`"** — *a relative path in a `<span className="fig">`. Not a link, not a full URL,
nothing to copy.* **The row it was built for asks for a link somebody forwards.**

⚑ **THE GATE ITSELF IS CORRECT AND STAYS.** *`invites/page.tsx:40` — `if (!isHouse(you))` — returning a
`HouseGate` at `:41-43` for everyone else. That is `G15`'s rule, quoted in this same file at `:8`:
**no special path; one extra FIELD, never a route.*** *`G15` itself is in `BRIEF-12.md`.*

**HIS RULING, verbatim:** ***1000 beta members** on a **forwardable invite link** that makes an account.*

**DONE WHEN:** *a House account can reach the roster by pressing something* · *the page yields a link a
person can send* · **driven as a House account and as an ordinary member, and the ordinary member still
gets the `HouseGate`.**

> ⛔ **THE TRAP — A WAY IN MUST NOT BECOME A TWENTY-SECOND PLACE.** *`G15` is explicit: House is a field
> on an account, not a route in the map. Adding `invites` to `SURFACES` gives it a rail tile, a switcher
> row, a live figure on the front page's map (`atlas.ts`) and a line in `TOTAL_OBJECTIVES` — and
> `surfaces.ts:54-60` already records what happens when a surface is added with nothing behind it.*
> ⛔ **THE SECOND TRAP: THE LOCK IS OFF AND THAT IS HIS DECISION, NOT YOURS.** *`inviteOnly()` reads
> `process.env.PANTARA_INVITE_ONLY === "1"` (`lib/db/invites.ts:22-27`) and round 27 `K5`
> (`BRIEF-27.md:220`, closed) wrote down why — verbatim at `lib/db/invites.ts:3-7`:* **"locking the front
> door of a product that has not launched, on a builder's own initiative, is a decision about his
> launch."** ***This row is about reachability. Do not flip the flag.***
> ⚑ **THE THIRD TRAP: THE PAGE ALREADY SAYS THE RIGHT THING ABOUT ITS OWN STATE** — `invites/page.tsx:55-61`
> renders a `Refusal` when the lock is off, because *"a roster of tokens on a door that is not locked is
> a list of keys to an open room"* (`invites/page.tsx:13-15`). **Keep it.**
> ⛔ **`STILL.md` — NO MOTION ON THIS PAGE.** `invites/page.tsx:17`.
> ⚑ *Unrelated and out of scope, named so the next sweep does not report it as new: this page's own tab
> reads "Premium · Pantara" — `invites/page.tsx:32` is `pageMeta("premium")`.*

---

## § AUDIT

**What this brief deliberately does NOT hold, and why.**

- ⛔ **THE 404 AND THE ERROR BOUNDARY.** *`BRIEF-30.md:59` `M2` already owns it and is still open, with
  the same driven finding — `find src -name 'error.tsx' -o -name 'global-error.tsx' -o -name
  'not-found.tsx'` returns zero of all three.* **Two briefs owning one row is how a builder gets a merge
  conflict with itself.** ⚑ *And a signed-out stranger cannot reach a 404 at all: `middleware.ts:79-87`
  sends any unknown path to `/welcome` before Next ever renders one. It is a member's fault, not a door
  fault.*

- ⛔ **THE CLOCK.** *`BRIEF-30.md:30` `M1` owns `taxonomy.ts:3`. It breaks sessions, reset codes and rate
  limits — all of which a stranger meets — **and it is already marked `[x]` with its edits sitting
  uncommitted in the working tree.*** *Do not re-open it and do not commit its files with yours.*

- ⛔ **WHETHER THE FRONT DOOR SHOULD BE LOCKED AT ALL.** *`PANTARA_INVITE_ONLY` is unset, so anybody who
  reaches the funnel can make an account. That is a launch decision and it is **his**, recorded in round
  27 `K5` (`BRIEF-27.md:220`) and quoted at `lib/db/invites.ts:3-7`. `P6` makes the switch reachable and
  readable; it does not touch it.*

- ⛔ **REPLACING THE 288 GENERATED BRICKS WITH REAL ROWS.** *`P4` is about the claim the door makes, not
  about the record behind it. Seeding is a different round and a different risk.*

- ⛔ **ANY REDESIGN OF THE DOOR'S COMPOSITION.** *`welcome/page.tsx:25-70` records that this page was
  rejected twice and is on its third build, with its references named and its two inventions declared.*
  **This brief asks only that what is drawn there is true and pressable.** ⚑ *`P1`'s trap notes that one
  of its three possible answers — a public read-only view of a place — IS a design question; if you take
  that answer, it comes back to the desk with a rendered proposal first.*

- ⛔ **`robots.txt` AND `sitemap.ts`.** *Neither exists — driven as `find src -maxdepth 3 \( -name
  "robots*" -o -name "sitemap*" \)`, which returns nothing. **Note the corrected command: there is no
  `public/` directory in this repo at all**, so the obvious `find src public …` exits non-zero and an
  unread crash is not a finding.* **`P5` touches metadata without touching them on purpose: no crawler
  policy has ever been ruled on, and a desk-invented one is a decision about his launch** — the same
  class as the invite lock. *Named here so the next sweep does not report it as undiscovered.*

- ⛔ **EMAIL DELIVERY AND THE ONE-TIME CODE.** *His ruling is email + password + a one-time code. Whether
  mail is configured is not a door-surface question and is not measured here.*

- ⛔ **EVERYTHING BEHIND THE DOOR.** *No row above touches a member surface. `P2` stops at the shared
  chrome of the six public pages; `P6` stops at the reachability of one House page.*

**What this brief folded rather than split:** *the "Twenty places" heading against 21 surfaces sits
inside `P1` — it is the same list, the same file and the same press, and a separate row for a numeral
would be a row the builder closes in nine seconds while `P1` is still open beside it.* **And the rail's
`href="/"` is written into both `P1` and `P2` on purpose: it is one link, it is the first line of `P1`
and the first bullet of `P2`, and whichever row you take first closes it — say which in the commit so
the other row is not reopened for it.**
