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
