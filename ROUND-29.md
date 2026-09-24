# ROUND 29 — THE DOOR, AND THE THINGS A STRANGER TRIPS OVER

**CLOSED 2026-09-24 — 5 of 5, 7 commits.**
`BRIEF-29.md` · `grep -c '^- \[ \]' BRIEF-29.md` → `0`

---

## ① ⛔ THE ROUND'S FINDING, AND IT IS ABOUT THE TWO INSTRUMENTS I BUILT

> # ⛔ **I BUILT TWO NEW GATES THIS ROUND, AND ON ITS FIRST RUN EACH ONE COMMITTED THE EXACT FAULT IT WAS BUILT TO FIND.**

**`npm run reachable`** was written to count faces that lead nowhere. *Its first version guessed at
the markup, matched **zero elements on ten routes**, and printed `TOTAL faces 0 · not pressable 0`.*
**A gate reporting an absence as a pass — which is the sentence `BRIEF-29` opens its own `N6` with.**

**`npm run chain`** was written so that a fault could never again hide thirty links. *Its first
version also grepped each gate's OUTPUT, so the door's rate limit would read as "could not measure" —
and on the first full run it classified `walk`, whose one finding is* **"too many routes share one
design"**, *as could-not-measure.* **A fault reported as a blind spot, because a pattern matched
product copy.**

⚑ **BOTH WERE CAUGHT THE SAME WAY, AND IT IS THE ONLY WAY EITHER COULD HAVE BEEN: the instrument
printed its own denominator beside its verdict.** *`TOTAL faces 0` is only alarming next to a claim of
success. A per-link table is only useful when `walk`'s row can be read against what `walk` actually
said.*

> ### ⛔ **THE RULE: A NEW GATE'S FIRST RUN IS EVIDENCE ABOUT THE GATE, NOT ABOUT THE PRODUCT.**
> *`ROUND-19` §③ found 862 of 876 findings were the instrument describing itself. `ROUND-24` §④ found
> six more. `ROUND-25` found a gate asserting facts about scenery.* **This round found two in one
> sitting, written by somebody who had read all three.**

---

## ② WHAT THE FIVE ROWS BUILT

| row | what is true now that was not |
|---|---|
| **N1 · a person who has an account can get back into it** | `/welcome`'s `Sign in` goes to `/enter` and carries `?to=` · a bounced visitor is told where they were going, by name · the signed-out rail offers the way IN, not the way out · a signed-in member is turned round by the router · and the destination cannot be another host |
| **N2 · an invitation can be issued, and shut again** | `members.tier` is a column. **The first invitation this product has ever issued: `ad66ag9udk`, good for 3, one used, then withdrawn.** |
| **N3 · one place has one name** | six rendered sites read `SURFACES` instead of typing it · **197 stored rows rewritten** · `npm run onename` makes the retirement real |
| **N4 · a person is reachable from where you see them** | `data-who` on every face · **194 unreachable faces → 0** · a stack declares itself and is counted |
| **N6 · the chain reports every link** | `npm run chain` — 51 links, a verdict each, **and it still fails the round** |

---

## ③ ⛔ N1 · THE DOOR WAS NEVER BROKEN. NOTHING LINKED TO IT.

*Driven first: `GET /enter` answered **200** and `POST /api/signin` answered **303** with a working
session.* ⛔ **`/enter` had exactly ONE inbound link in the whole tree — from `/forgot`, whose own only
public inbound is on `/enter`.** *Two sign-in surfaces referencing only each other.*

**And the front page's one `Sign in` pointed at `/`, which is not public and answers 307 back to the
page you are standing on.** ⚑ **When it broke: the link was written 2026-09-18 when every route was
open and `Sign in` honestly meant "go to the app". The rule that made routes private landed
2026-09-23.** *The link never changed; the ground under it did.*

> ### ⛔ **AND THE REPAIR WAS TO CONNECT TWO FACTS THAT ALREADY EXISTED.**
> *`middleware.ts` preserved the destination on all 35 private routes. `/enter` read it and returned
> people to it. `/welcome`, the only thing between them, threw it away.* **One line, and the whole
> surface behaves: press `My Work`, get bounced, sign in, land on `/work`.**

### ⛔ AND THE PRODUCT TAUGHT ME THE NEXT.JS I DID NOT READ FIRST

*The "already signed in" guard was written as `redirect()` inside `app/enter/page.tsx`, and the product
answered **200 with the sign-in form on it** plus* `<meta http-equiv="refresh" content="1;url=/market">`.
**`redirect()` in a STREAMING context emits a client-side tag rather than an HTTP status** — which
`node_modules/next/dist/docs/01-app/03-api-reference/04-functions/redirect.md` states in its second
paragraph and whose last line names the fix: *"use Proxy"*.
⛔ **The real fault was the ONE SECOND, not the status code:** a member was shown a form asking them to
prove what the cookie already proves. ⚑ **`AGENTS.md` says read this Next's own docs before writing
code. I wrote first and read second, and a gate is what sent me back.**

### ⛔ AND ONE FOUND ON THE WAY: AN OPEN REDIRECT ON THE CREDENTIAL PAGE

*`api/signin/route.ts:52` resolved the destination with `new URL(to, req.url)` — which resolves
`https://evil.test/x`, and the one-slash-shorter `//evil.test/x`, to somebody else's host.*
**It was unreachable until this row gave `/enter` its first public inbound link, and that is not a
defence: the row that makes a hole reachable is the row that closes it.**

---

## ④ ⛔ N2 · A GUARD THAT CRASHES IS NOT A GUARD THAT REFUSES

*`makeInvite.ts:42` and `revokeInvite.ts:26` filtered on `m.tier = 'house'` and `members` had no
`tier` — Postgres `42703`, HTTP 500.* **So the sentence *"Only the house makes invitations"* was
unreachable code, and a token could never be withdrawn.**

⛔ **AND THE GATE WENT GREEN ON IT.** *`scripts/lock.mjs:140` asked only `body.ok !== true`, which is
true of a crash — printing `✓ only the house makes an invitation` about a guard that had never once
run.* **The strongest false green there is: a check reading the product's failure as the product's
refusal.** *It now asks for the refusal — 403, `why === "not-yours"`, and a sentence — and the route
returns the KIND, which is `G2`'s ruling applied one level out.*

⚑ **GRANTING `house` IS A SPANNER AND NOT A PRODUCT CONTROL, BECAUSE THE QUESTION IS HIS.** *`N5` /
`M-LOCK` asks whether issuing invitations stays a £320 purchase or becomes Pantara's own control.
Building a grant control would answer it by building it.* **Evidence for him rather than a decision
here: `house` is true of ONE member out of 65, and it is `pantara` itself.**

⚑ **AND MAKING THE TIER REAL WOKE A DEAD COMPONENT.** *`npm run type` went red on `PremiumMark`'s
`size = 14` — a default never drawn, because the resolver hardcoded `tier: "standard"` so the mark
returned `null` for everybody.* **A dead component keeps its faults perfectly.**

---

## ⑤ ⛔ N3 · THE RULING THAT LETS A MIGRATION TOUCH THE RECORD

> # **A SENTENCE THE PRODUCT WROTE ABOUT ITSELF MAY BE CORRECTED. A SENTENCE A MEMBER WROTE MAY NOT.**

*`postBrick.ts:93` wrote the old name into `jobs.brief` on every job posted — **197 rows of the 310
that have a brief**.* **Rewriting a member's own words would be the product editing the record, the one
thing `/record` tells every member it cannot do.**
⛔ **So `0026_one_name.sql`'s `where` is the TEMPLATE and not the word** — *driven before writing it:
197 match the template exactly and **ZERO** contain the word any other way.*

⚑ **AND THE REPAIR IS NOT SIX EDITS.** *`SURFACES` has said `Pantara Studio` the whole time; the six
sites had TYPED it.* **Every one reads the list now, `npm run onename` stops the next author typing it
again, and its own first version tested whether a line STARTS like a comment — in a repo whose comments
are paragraphs.**

---

## ⑥ ⛔ N4 · THE BRIEF SAID "ONE COMPONENT". IT WAS FOUR.

| cause | repair | measured |
|---|---|---|
| **a member who joined at the door does not resolve in a CLIENT bundle** — `hydrate()` tops up the SERVER's map, so `MemberName` fell to its `!m` branch | **not knowing somebody's name is not a reason to hide them** | `/wire` **53 → 0, one line** |
| **`noLink` that was a leftover** — a plain `div` inside no anchor | remove it | `/societies` 78 → 0 |
| **`noLink` inside a card whose door is a COVER** | `.over` | `/market` 58 → 0 |
| **a face inside no door at all** | a link each | `/` 2 → 0, `/race` 3 → 0 |

⛔ **THE STACK IS RULED, NOT PATCHED.** *A constellation of ten members is one object meaning "these
people"; what it owes a reader is the LIST, which the card opens onto.* **`<Avatar stack />` declares
it, the gate PRINTS the count, and a declared stack inside no door at all is still a finding.** *An
exemption nobody can see is how a rule dies.*

⚑ **AND A FINDING ABOUT ME: I wrote a `.row-door` rule and `.card-link` had done the job since round
16** — stretched anchor, `.over`, paint-order lesson already paid for in its own comment. **`ROUND-20B`
§③: a grep that cannot see a template.**

---

## ⑦ WHAT THE NEXT ROUND INHERITS

- ⛔ **NINE LINKS ARE FAULTY AND TWO CANNOT MEASURE, AND FOR THE FIRST TIME THAT IS A LIST RATHER THAN A
  STOP:** `seed`*(now clean)* · `walk` · `job` · `studio-walk` · `join` · `reset` · `profile` ·
  `empty` · `deny` · `scoped`, with `edit` blind. **`npm run chain` names every one on every run.**
  *`FOUND-NOT-FIXED.md` carries what is known about them and, honestly, that eight have no baseline.*
- ⛔ **`N5` IS HIS AND IT IS BLOCKED** — *does issuing invitations stay something a member can buy at
  £320 a month, or become Pantara's own control that no money opens?* **`M-LOCK` on the queue.**
  ⚑ *Seven tier refusals sit outside the four the row named, and `BRIEF-29` lists them.*
- **Rule 11 is still red on six routes**, and it is the link that used to stop the chain.
- ⚑ **`npm run chain` takes about half an hour.** *That is the true cost of the suite and it was
  invisible while `&&` stopped at link 18.*
