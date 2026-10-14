# ROUND 29 · THE REFERENCE BASE, ASSEMBLED BEFORE THE DESIGN ACT

> ⛔ **THE BRIEF'S OWN INSTRUCTION:** *"`N1`…`N5` all change what a member reads or presses — a door
> appearing, a refusal reworded, a name becoming pressable… Where a repair changes a layout, the base is
> **`refero`, all three layers with the images opened**, and this round's notes file shows it."*

---

## N1 · A PERSON WHO HAS AN ACCOUNT CAN GET BACK INTO IT

### ⓪ WHAT WAS DRIVEN BEFORE ANYTHING WAS DESIGNED

*`ROUND-17`'s rule: a claim about the product goes stale — drive it before you build against it. Every
premise below was driven over HTTP against the running product, 2026-09-24.*

| driven | result |
|---|---|
| `curl /` cookieless | **307 → `/welcome`** *(and the middleware strips `?to=` for `/` itself)* |
| `curl /market`, `curl /trust` | **307 → `/welcome?to=%2Fmarket`**, `?to=%2Ftrust` |
| `curl /enter` cookieless | **200** — the door works and needs nothing built |
| every inbound link to `/enter` in the tree | **ONE**, `app/forgot/page.tsx:83` — and `/forgot`'s only public inbound is on `/enter`. **The two sign-in surfaces reference only each other** |
| `/welcome`'s own HTML, signed out | ⛔ **`Log out` × 2** · `href="/work"`, `/wire`, `/inbox`, `/make` × 2 each *(all 307)* · **`href="/enter"` × 0** · `Sign in` → `href="/"` |
| `PUBLIC` in `lib/public.ts` | eleven entries. **`/` is not among them, and neither are `/market` or `/trust`** — so all three nav links on the front door loop |
| does `/welcome` read `?to=`? | **No.** It takes `searchParams` for the which-side-are-you-on toggle only. `/enter` reads `to` and defaults to `/` |

> # ⛔ **SO THE FOUNDER'S SENTENCE IS EXACTLY REPRODUCIBLE: *"evry time i click log out i must make a new accoutn."***
> *Sign out → `logOut.ts:29` lands you on `/welcome` → the only `Sign in` there is `href="/"` → 307 back
> to `/welcome` → the only control that answers is **Join**.* **The door is not broken. Nothing links
> to it.**

⚑ **AND THE RULE THAT SHOULD HAVE CAUGHT IT WAS WRITTEN AND HALF-APPLIED.** *`Rail.tsx:68` states it:
"A VISITOR AT THE DOOR GETS NO 'You' AND NO COUNTS… a stranger has no work to count." **True of the
avatar and the credit meter, which are gated on `handle`. False of the nav and the log-out form, which
are not.*** ⛔ **`ROUND-15`'s rule in its half-read form: the record states a rule, and the half nobody
wired is the half that makes a visitor press a dead door.**

### ① REFERO — ALL THREE LAYERS, AND THE SCREEN'S IMAGE WAS OPENED

**SCREENS · adidas homepage, anonymous · `86abca2b-22e3-4017-8150-e73653a8d174`**
https://refero.design/pages/86abca2b-22e3-4017-8150-e73653a8d174

**What the opened image actually shows:** a thin utility strip (`help · orders and returns · gift cards ·
join adiClub`), the category nav, and at the top right **a single person icon** — the whole account
surface a stranger is given. *No dashboard nav. No orders. **No sign-out, because there is nobody to
sign out.*** The only filled control on the page is the brand CTA.

⛔ **THE LESSON, AND IT IS THE ONE THIS ROW NEEDS: THE SIGNED-OUT CHROME OFFERS EXACTLY THE ACTS A
STRANGER CAN PERFORM, AND NOTHING ELSE.** *Pantara does the opposite today — it hands a visitor the
member rail (`/work`, `/wire`, `/inbox`, `/make`, all 307) and a **Log out** button.*

**FLOWS · adidas "adiClub sign-in and onboarding" · flow `10233`, 8 steps**
https://refero.design/flows/10233

*Its entry point is the header of the anonymous homepage; its exit is the authenticated state **of the
page they were already on** — the homepage stays behind the drawer the whole way through.*
⛔ **TAKEN: the journey ends where it was going, not at the door.** *Which is the `?to=` machinery this
product already has and does not connect: the middleware preserves the destination and the front door
discards it.*

| taken | ⛔ refused, and why |
|---|---|
| the anonymous header carries the one account entry point | **the right-side drawer.** *`enter/page.tsx` already rules this: "A PLAIN FORM POST TO A ROUTE HANDLER, NOT A SERVER ACTION… it works with scripting off, which the way IN to a product had better do." **A drawer is a client component; the door would stop working without JavaScript.*** |
| the destination survives the whole journey | **the social sign-in row** — there is no such thing here |
| an email step, then a password step | **the welcome splash.** *A green full-screen "WELCOME TO adiclub" between the press and the destination is a delay dressed as an event; `STILL.md`'s rule is that a wait which is usually nothing should look like nothing* |

**STYLES · `imgs.so` "Sign in" · `b7df8424-4714-4bb8-a4e1-48760f76d909`** — *"a tiny centered login form
floating in a large field of negative space… a quiet command-line or utility-shell feel… **the primary
action button is compact and dark charcoal, creating the strongest contrast on the screen without
feeling heavy, while the surrounding text links remain muted and understated**."*
**STYLES · `medium.com` · `4784cf2e-58ed-4b0c-8e6d-8758f595d997`** — *"a slim top navigation bar… a
single pill-shaped dark CTA… muted gray for secondary links."*

⛔ **AND THE STYLES LAYER'S VERDICT IS THAT THE COMPOSITION IS ALREADY RIGHT AND MUST NOT BE
REDRAWN.** *`/welcome`'s header is exactly that grammar today — one dark pill (`Join`) and three muted
links.* **The fault is not the design; it is that the muted link points at a loop.** ⚑ *Written down
because "the reference says keep it" is a finding, and a round that redraws a correct header to look
like it did the work is the thing `CLAUDE.md` §④ warns about.*

### ② MOTION

⛔ **NOTHING IN `N1` ANIMATES, AND THAT IS THE DECISION.** *The brief: "any state change they introduce
— a link becoming pressable, a door appearing — takes its timing from `motion.theme.ts` rather than
from a default."* **No state changes: a link's `href` changes and a control is rendered or not rendered
by the server.** *There is no transition to time, and `motion.theme.ts` is not opened for a row that
adds no mechanism —* `MECHANISMS.md`'s rule is that no mechanism is counted twice, and inventing one
here to satisfy a checklist is how a product acquires motion nobody asked for. ⚑ *`STILL.md` is where
this is recorded.*

### ③ THE DESIGN

**THREE CHANGES, AND THE FIRST ONE ALONE ANSWERS HIS SENTENCE.**

1. ⛔ **`/welcome` READS `?to=` AND HANDS IT TO THE DOOR.** *The middleware already preserves the
   destination on every one of the 35 private routes; the front door already receives it and throws it
   away; `/enter` already reads it and already returns you there.* **Connecting those two facts makes
   the whole surface behave, not one link** — a visitor who clicked `Market`, got bounced, and signs in
   lands on `/market`.
2. **THE SIGNED-OUT RAIL SHOWS THE WAY IN, NOT THE WAY OUT.** *Round 25 gated the figures on the viewer
   and left the doors.* **A visitor gets no member tiles and no `Log out`; they get `Sign in`, in the
   place a member's `Log out` occupies** — the adidas lesson, and the symmetry is the point.
3. **A SIGNED-IN MEMBER AT `/enter` IS SENT ON RATHER THAN SHOWN THE FORM.**

---

## N4 · A PERSON IS REACHABLE FROM WHERE YOU SEE THEM

### ⓪ WHAT WAS DRIVEN, AND THE INSTRUMENT HAD TO BE BUILT FIRST

⛔ **THIS PRODUCT DREW A PERSON'S FACE AT 53 SITES AND NOTHING IN THE DOM SAID WHO IT WAS** — the
root of the row and the reason it could not be counted. *A first attempt guessed at the markup, matched
**zero elements on ten routes**, and printed `TOTAL faces 0 · not pressable 0` — `ROUND-19` §③ exactly,
and it only read as a fault because the total was printed beside the verdict.*

**`Avatar` stamps `data-who`. `npm run reachable` then measured: 227 faces on eleven routes, 194 of
them drawing a person nobody could get to.** *`/wire` 53/53 · `/market` 58/58 · `/societies` 78/78 ·
`/race` 3/36 · six routes clean.*

### ① REFERO — ALL THREE LAYERS, IMAGE OPENED

**SCREENS · Duolingo friend search · `b64b8515-2e4a-441f-8bad-1d4a36d02d0c`**
https://refero.design/pages/b64b8515-2e4a-441f-8bad-1d4a36d02d0c

**What the opened image shows:** result rows where **the identity cluster — avatar, name, @handle — is
the left-hand target**, and the row's other act is **a bounded pill at the right edge** (`FOLLOW` /
`FOLLOWING`). ⛔ **TWO TARGETS IN ONE ROW, SEPARATED BY POSITION RATHER THAN BY NESTING.** *That is the
whole answer to the row's design question, and it is why the repair is never "wrap the card in the
person".*

**FLOWS · Meta AI "Followers Search Modal" · `12769`** — *browse a list of people, search it, and open
one.* **TAKEN: the list is a list OF PEOPLE, so every row's primary target is the person; where a
Pantara row's primary is a JOB, the person has to be given a target of their own rather than losing
one.**

**STYLES · Threads · `004f146f-605f-462d-8250-ff199854ca15`** — *"thin hairline separations, compact
vertical rhythm… controls are understated: tiny outline icons, minimal metadata."* ⛔ **TAKEN AS A
REFUSAL: the person's target is not DRAWN.** *It is the identity cluster that was already there, raised
above the row's own cover. Nothing new appears on any surface — which is why `npm run measure`'s word
counts are untouched.*

### ② ⛔ AND THE IDIOM ALREADY EXISTED, WHICH IS A FINDING ABOUT ME

*I wrote a `.row-door` rule into `globals.css`.* **`.card-link` has been three lines above it since
round 16** — a stretched anchor at `z-index: 1` and `.over` for *"anything inside the card that is its
own door"* — with the paint-order lesson already paid for in its own comment. ⛔ **`ROUND-20B` §③ is
the same fault: a grep that cannot see a template.** *The rule was deleted and every site uses the
product's own.*

### ③ THE FOUR CAUSES, WHICH ARE NOT THE ONE THE BRIEF NAMED

*The brief: "the desk said the fault was surface-specific. It is not — it is one component."* **It is
four, and only the second is a component:**

| cause | where | repair |
|---|---|---|
| ⛔ **a member who joined at the door does not resolve in a CLIENT bundle** | `PostCard.tsx` is `"use client"`; `hydrate()` tops up the SERVER's `MEMBER_BY_HANDLE`, so `MemberName` fell to its `!m` branch and rendered a linkless span | **not knowing somebody's name is not a reason to hide them** — the branch keeps the handle and keeps the door. `/wire` 53 → 0 **in one line** |
| **`noLink` that was simply a leftover** | `societies/page.tsx:265,267` — a plain `div` inside no anchor at all | remove it. `/societies` 78 → 0 |
| **`noLink` inside a card whose door is a COVER** | `brick.tsx:241,307`, `BrickWall.tsx:188`, `lenses.tsx:300` | `.over` — the flag was right while the anchor WRAPPED the content and wrong the moment it became a cover. `/market` 58 → 0 |
| **a face inside no door at all** | `TheClose.tsx`'s two closing parties · `race/page.tsx:434`'s five | a link each |

### ④ ⛔ THE AVATAR STACK, RULED RATHER THAN PATCHED

*The row names them: "a group of faces standing for a group of people, and not one of them opens."*
**A constellation of ten members on a society card is not ten portraits — it is one object meaning
"these people", and what it owes a reader is the LIST of them, which the card already opens onto.**
⛔ **SO IT IS A DECLARATION, NOT AN EXEMPTION:** *`<Avatar stack />` stamps `data-stack`, the gate
counts them separately and prints the count (`62 more in a declared stack whose card is the door`),
and **a declared stack that is inside no door at all is still a finding.*** *A stack can never quietly
become the way to hide a face that should have been a door.*

### ⑤ MOTION

⛔ **NOTHING IN `N4` ANIMATES EITHER, AND FOR THE SAME REASON AS `N1`:** *a paint order changes and an
`href` appears. There is no state change to time.* **`motion.theme.ts` is not opened for a row that
adds no mechanism.**

---

# ROUND 30 · M2 · WHEN SOMETHING BREAKS, THE MEMBER IS STILL IN PANTARA

### ⓪ DRIVEN FIRST, AGAINST A PRODUCTION BUILD

*`find src -name 'error.tsx' -o -name 'global-error.tsx' -o -name 'not-found.tsx'` → **zero of all
three**. 13 routes call `notFound()`. 20 of 26 acts have no `catch`.*
**And in a production build a missing route served the body `404: This page could not be found.` on a
bare unbranded page** — exactly as the row says.

### ① REFERO — ALL THREE LAYERS, IMAGE OPENED

**SCREENS · Medium's 404 · `27acaebf-1c90-4b68-9dfa-f5c7d7397544`** — https://refero.design/pages/27acaebf-1c90-4b68-9dfa-f5c7d7397544

**What the opened image shows:** the **entire product header stays** — wordmark, search, every control
— then a small `PAGE NOT FOUND` eyebrow, a muted `404`, a sentence in the product's own voice, a quiet
underlined `Home`, **and then a grid of real stories**.
⛔ **THE LESSON IS THE LAST PART: the page is not a dead end. It is the product with one thing
missing** — which is this row's end in one sentence.

| taken | ⛔ refused, and why |
|---|---|
| the chrome survives · an eyebrow names the state · the way on is a quiet link | **the joke** — *"Out of nothing, something."* `VOICE.md`, and it could be on any product |
| **real content below**, so the page continues | **the monumental `404`** — *a figure in this product means something a reader can act on; a status code is a number nobody can use* |

**STYLES · `imgs.so` `b7df8424`** — *"the primary action is compact and dark charcoal… the surrounding
text links remain muted."* **FLOWS · Stellate `4417`** — *its second of two steps is a designed EMPTY
state*, the same reference `N1` used and for the same reason: a state that is usually empty still gets
designed.

### ② THREE DEPTHS, THREE AMOUNTS OF CHROME, ONE SET OF WORDS

| boundary | chrome it keeps | why it cannot keep more |
|---|---|---|
| `app/not-found.tsx` | **all of it** — it uses `Shell` | — |
| `app/error.tsx` | the root layout: rail, fonts, motion theme | ⛔ **a boundary must be `"use client"`** and `Shell` reaches `lib/db/reached` through `FellBack` |
| `app/global-error.tsx` | **none — it carries its own `<html>`** | ⛔ **it replaces the root layout, and it imports NOTHING**: a boundary that reaches for a component can throw while reporting that something threw |

⚑ **AND THE ROW'S CORRECTION TO THE DESK IS KEPT:** *the layout's three hydrates are each wrapped by
`overlay.ts:53-61`, which swallows every rejection.* **A database failure does not take the site down,
and this is not for that.**

### ③ ⛔ WHAT DRIVING IT AGAINST PRODUCTION ACTUALLY TAUGHT

- ⛔ **A `_`-PREFIXED FOLDER IS OPTED OUT OF ROUTING.** *`src/app/_throw` answered 404 and read exactly
  like a route that was not public yet.*
- ⛔ **`curl` CANNOT SEE EITHER BOUNDARY.** *A thrown page answers **200** and a thrown layout **500**,
  and neither BODY carries a word of it — React attaches an error boundary on the CLIENT.* **A gate
  reading HTML would have reported that neither exists.**
- ⛔ **NO GATE THAT SIGNS IN THROUGH THE DOOR CAN RUN AGAINST A PRODUCTION BUILD.** *`mail.ts:38` —
  `shipping()` is `NODE_ENV === "production"`, and in production nothing is sent and the act refuses by
  name.* **Driven: `/api/join` answers 200 with a real member id and `.data/last-code.json` is never
  written.** *Round 27's design working — and it is why every case in `npm run broke` is on a public
  route.*
