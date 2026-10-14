# ROUND 28 — THE THREE THINGS THAT WRITE NOTHING, AND THE THREE THAT WERE NEVER BUILT

**CLOSED 2026-09-24 — 6 of 6, twenty commits.**
`BRIEF-28.md` · `grep -c '^- \[ \]' BRIEF-28.md` → `0`

---

## ① THE ROUND'S FINDING, AND IT IS ABOUT WHAT A GREEN CHECK CANNOT SEE

> # ⛔ **FIFTEEN CHECKS WENT GREEN ON A SCREEN SHOWING SIX NOTICES FOR ONE DELIVERED BRICK.**

*`npm run real` drove two brand-new members through the whole round and reported fifteen passes,
including three about the bell: it names the brick, it offers no bar for a room they are already in,
pressing one lands on the thing.* **All three were true. And the screenshot showed this:**

    @gatemufs99c20 ticked PR-2327 — it counts on your record now
    PR-2327 took you over drive-mufp8nxf's bar — you can walk in
    PR-2327 took you over drive-mufpblt4's bar — you can walk in
    PR-2327 took you over drive-mufpcmti's bar — you can walk in
    PR-2327 took you over drive-mufpdkpf's bar — you can walk in
    PR-2327 took you over drive-mufpfe3x's bar — you can walk in

*Five rooms, every one with a bar of ZERO, each claiming a brick took the member over it. **Nothing
takes you over a bar of zero.** They cleared it the minute they joined.*

⛔ **THE LAW HAD ALREADY SAID SO AND THE CODE HAD NOT.** *`BRIEF-28` L5, in writing: "a member who
always cleared the bar is never told, and that is the law working rather than a gap."* **The rule was
in the brief, it was in the file's own header, and the function did not implement it — which is
`ROUND-15`'s eleven unread rules one more time, six rounds later, written by somebody who had read
that ledger.**

⚑ **AND THE CHECK THAT SHOULD HAVE CAUGHT IT ASKED THE WRONG QUESTION.** *It asked whether the room
they had JOINED appeared. The rooms that appeared were five they had NOT joined, so it passed.*
**The check now counts every "took you over" line and requires zero.**

> ### ⛔ **THE RULE: A CHECK ASKS WHAT YOU THOUGHT OF WHEN YOU WROTE IT. RULE 2 ASKS WHAT IS THERE.**
> *`CLAUDE.md` rule 2 — "look at the rendered screen at 1440 and 390 before calling anything done" —
> is not a politeness about polish. **It is the only instrument in this repo that can see a fault
> nobody anticipated**, and it found the one thing in this round that would have made the product
> read as engagement machinery.*

---

## ② WHAT THE SIX ROWS BUILT

| row | what is true now that was not |
|---|---|
| **L1 · a posted brick carries what it pays in** | `jobs.kind`, an `accepts` table, and `acceptKind` as one data-modifying CTE. ⛔ *What looked like a declaration was `lib/accept.ts`'s ONE browser-global key, not keyed by member, that no server act could read — and whose fallback derived a new member's accepted kinds from fixture bricks they do not hold.* |
| **L2 · a society is a row, and a member can join one** | 14 columns on `societies`, a `society_members` roster, `lib/bar.ts` as the one home both the page and the act read, and a cap where `null` means none — **his ruling, carried as a value the comparison cannot get wrong.** |
| **L3 · work moves your standing** | `standing_events`, written by `tickJob` on the both-ticked transition with `1/(1+k)` per repeat counterparty, and by `returnJob`/`disputeJob` as failures. ⛔ *`standing.ts` cached per handle and nothing ever cleared it; `forgetStanding()` exists and the overlay calls it.* |
| **L4 · the trust score** | `lib/trust.ts`, `components/Trust.tsx`, and **every `minStanding` in the product re-derived onto one scale in one act.** |
| **L5 · the bell** | `lib/db/notices.ts`, `readNotices`, `components/Bell{,Panel}.tsx`, `0024_notices.sql`. ⛔ **No notices table, and an orphan notice is unconstructible.** |
| **L6 · the drive** | `npm run real` — fifteen checks, two members, one run. ⚑ *The chain's length was typed here as 48 and is now derived — `npm run chain -- --count`, round 29 `N6`.* |

---

## ③ ⛔ THE TRUST SCORE, AND THE ONE DECISION THE WHOLE DESIGN TURNS ON

> **NO COMPONENT OF THIS FIGURE MAY BE AN OPINION TYPED BY ANOTHER MEMBER.**

*Uber's rating measures how a stranger felt, in a scale whose whole working range is four tenths of a
star, and it does not come apart. LinkedIn's endorsement costs the giver nothing and is therefore
unbounded in supply.* **Pantara sees the whole transaction, and a completion exists only because two
people independently ticked it.**

    score = min(100, identity[20] + profile[30] + delivery[50] + paying[25])

⛔ **THE DELIVERY COMPONENT IS THE FIFTH PERCENTILE OF THE POSTERIOR SHIFTED BY THE PRIOR, NOT ITS
MEAN.** *`standingOf().score` reads `60` after ONE delivery and would read `50` on a Beta(2,2) prior
with no evidence at all.* **A component built on the mean hands a brand-new account half the range
for nothing — Uber's compression in different clothes.** Driven: nothing `0` · one clean `7` · ten
`32` · a hundred `47` · **a hundred to ONE counterparty `23`** · one failure alone `0`.

⛔ **`0` AT THE DOOR IS LITERALLY TRUE AND NOTHING IS SUBTRACTED TO GET IT.** *`joinPantara.ts:101`
writes kind, domains, capital, consent and joined_at; the address is unproven until the code is
entered; and the profile component counts six facts **the door does not ask**.*

⛔ **AND THE DARK HALF RESERVES NO HEADROOM.** *Today's maximum is already 100.* **`paying` is added
on top of a full scale and clamped, so the day a payments table exists no score falls.**

### THE THREE GAMING VECTORS, AND WHAT STOPS EACH (`notes/bell-and-score.md` §④)

1. **A thousand accounts.** ⛔ *Everything an account can supply about itself tops out at 50, so **any
   bar above 50 is unreachable by forgery.** That is what the ceiling is for* — and it is also his
   shape, which turns out to be the anti-Sybil argument.
2. **Farm one friendly counterparty.** ⛔ *The `1/k` weight: a hundred deliveries to one person add
   `5.19` to α and buy `23` of 50, against `47` for a hundred to a hundred people.*
3. **Type an opinion.** ⛔ *There is no control anywhere in the product for saying anything about
   another member, and the figure reads no field that could hold one.*

---

## ④ ⛔ SIX POPULATIONS OF `minStanding`, NOT THE TWO THE BRIEF NAMED

*The brief named the society bars and `personal.bars`.* **There were six:** the nine societies ·
`personal.bars` on every member · `viewBar` on the dearest 30% of open jobs · the three largest jobs'
hand-set bar · **and TWO ranges of attachment bars in `lib/attach.ts` that no draft mentioned.**

**THE MAP IS DERIVED, NOT CHOSEN: each new bar is the value that keeps the SAME NUMBER OF MEMBERS
CLEARING IT.** *The old scale runs 0–95 with a median of 85; the new one 20–80 with a median of 62.*

    0→0   40→28   55→30   62→36   65→39   70→46   72→48   84→59   94→75

⛔ **`0` STAYS `0`, AND IT IS THE ONE VALUE THE MAP REFUSES TO MOVE** — a room with no standing bar
must not acquire one.

⚑ **AND NOT ONE DRAW MOVED.** *`npm run seed --accept`: "seed — 9079 rows becomes 9079 · attach — 363
becomes 363."* **`pick` scales by pool LENGTH and `int` consumes one draw whatever its range** — the
re-roll landmine's fourth form avoided rather than survived. Lock `a722d01a4dfc222d` →
`7feea41d1910a34d`.

---

## ⑤ ⛔ THE 500 THAT COST AN HOUR, AND IT IS THE THIRD TIME THIS REPO HAS PAID FOR IT

*`Shell.tsx` also exported `Mark`, and two `"use client"` files imported it from there.*

> # **A MODULE A CLIENT COMPONENT IMPORTS ONE SYMBOL FROM IS A MODULE WHOSE WHOLE GRAPH GOES TO THE BROWSER.**

**The moment `Shell` imported the bell, PGlite went into the client chunk** and Turbopack panicked —
*"the chunking context (unknown) does not support external modules (request: node:fs)"* — with
`/welcome` serving 500 and every route behind it.

⚑ **`Mark` moved to `components/Mark.tsx`, and both callers point at it DIRECTLY: a re-export from
`Shell` would have fixed nothing.** *The act reaches `BellPanel` as a PROP for the same reason.*
⛔ *`lib/joined.ts` and `lib/public.ts` both exist for this exact fault and say so in their headers.
That is three.*

---

## ⑤b ⛔ AND THE SECOND ONE, WHICH THE OBVIOUS REPAIR MADE SEVEN TIMES WORSE

*`Bell` was an async server component inside `Shell`. `npm run walk` rule 7 went red:*

    Can't perform a React state update on a component that hasn't mounted yet.

**On `/` in one run. On `/record/ines` at both widths in the next.** ⛔ *A finding that MOVES ROUTES
between runs is a finding about whichever route was compiling — and reading it once would have sent
the next hour into `Trust.tsx`, which is on `/record/ines` and not on `/`.*

⛔ **THE OBVIOUS REPAIR WAS THE WRONG DIRECTION AND THE INSTRUMENT SAID SO IN ONE RUN: wrapping it in
`Suspense` took it from 1 route to 15.**

⚑ **SO IT WAS DRIVEN TO THE CAUSE RATHER THAN GUESSED.** *The same component made to return
synchronously behind an env flag, one route walk:* **1 finding and a clean console, against 2 and 15.**
*`Shell` is synchronous and all forty routes mount it; an async child of it is a streaming boundary in
the header of every page in the product.*

**THE READ MOVED TO `app/layout.tsx`, WHICH IS ROUND 15'S RULING ABOUT THE RAIL SPENT A SECOND TIME**
— *"a layout child React never unmounts"* — with `BellFeed` carrying the state down as context and
`BellSlot` drawing it in the topbar, so **"next to the prompt button" is unchanged**.

> ### ⛔ **THE RULE: WHEN A FINDING MOVES BETWEEN RUNS, IT IS NOT ABOUT THE THING IT NAMED. RUN IT AGAIN BEFORE YOU BELIEVE THE ROUTE.**

---

## ⑥ THE SOURCES, AND THE THINGS REFUSED FROM THEM

**`notes/bell-and-score.md` is the base and it was committed BEFORE either design act.**

| layer | taken | ⛔ refused, with the reason |
|---|---|---|
| **refero `screens`** · Teal `43037b5d`, image opened | components beside the figure, each carrying **the count of what is behind it** | **the donut** · **"Improve Analysis Score"** — *a score with a button for raising it is a score you are being asked to farm* · **a component whose only content is a count** |
| **refero `screens`** · Hashnode `d9643a97`, image opened | the anchored popover, sentence-rows, the right-edge unread dot, `Mark all read` | **the four tabs** — *a filter over a list that is short by construction spends a control to hide three rows* · **"See all notifications"** — *pressing a notice goes to the THING* |
| **refero `styles`** · `operate.so` `a0f473eb`, `19-86.fr` `7a8c99db` | the ruled sheet, and a figure as a typographic monument over 1px rules — **and it is the reference FURTHEST from this page's rounded hue rooms, which is rule 5** | — |
| **refero `flows`** · Stellate `4417` | **the designed EMPTY state**, which is why this flow beat three richer ones | — |
| **Motion+** · `motion://ui/react/stats-counters` | `StatRule`'s origin-left `scaleX` growth, as `@keyframes draw-rule` | ⛔ **a `motion.span`** — *`initial={{scaleX:0}}` is rendered into the SERVED markup and would leave every bar a permanent zero with JavaScript off* |
| **Motion+** · `motion://examples/react/number-counter` | — | ⛔ **`AnimateNumber` ENTIRELY, under rule 1** — *a counter rolling up from `0` displays `0`, the value this product uses for "nothing has happened", on the first frame a stranger reads* |
| **Motion+** · `motion://examples/react/notifications-stack` | parent variants driving children by index, `initial={false}`, `delay: index * 0.04` — ⚑ *which is `motion.theme.ts`'s `stagger.tight` to the digit* | ⛔ **the stacked-card pile** — *rows at `opacity: 1 - index * 0.4`, and a row at 0.2 opacity is not legible at rest* |

---

## ⑦ WHAT THE GATES CAUGHT THAT NOTHING ELSE WOULD HAVE

- ⛔ **`npm run asked`, the LAST link in the chain:** *"Member.addressProven: read 2 time(s) and nobody
  is ever asked — no ruling in lib/asked.ts."* **A field the product reads that the member was never
  given a chance to set is round 22's `E3` exactly, and the trust score's first ground was one.**
- ⛔ **`npm run walk` rule 15 on FOUR LINES OF `L2`'s OWN CODE:** *`scripts/jargon.mjs:39` bans
  `curated`, and L2 had written a `societies.curated` column beside a `types.ts:384 house: boolean`
  that had carried the same fact since round one.* **`0023_house.sql` renames it. A schema that
  disagrees with the type it fills is the two-homes fault in SQL.** *The one rendered line — "Pantara
  curated", his word — narrowed the RULE with its reason beside it, the `end-to-end` precedent four
  lines below.*
- ⛔ **`npm run type` on SEVENTEEN `fontSize` values, every one written this round.** *11 in
  `Trust.tsx`, 1 in `BellPanel.tsx`, 5 in CSS.* **A 12.5 looks right on the surface you are building.**
- ⛔ **`npm run walk` rule 6 on EIGHTY findings from ONE `border-radius`** — *the bell was a circle
  where this product draws a rounded square, on all forty routes at both widths.* **A 34px square
  control here wears `--r-xs`, which is what the rail tiles beside it wear; a pill is for something
  wider than it is tall, like the handle next to it.**
- ⛔ **`npm run walk` rule 7, twice, and the second time was the lesson: §⑤b.**
- ⚑ **And the one the screen caught that no gate did: §① above.**

---

## ⑧ WHAT THE NEXT ROUND INHERITS

- ⛔ **NINE LINKS BEHIND THE CHAIN'S STOP ARE RED, AND EIGHT OF THEM HAVE NO BASELINE.** *`walk.mjs`
  is link 18 and `&&` stops there, so links 19–48 have not run in the chain for rounds. Driven one at
  a time: `job` (34 findings), `studio-walk`, `join`, `reset`, `profile`, `edit` (could not measure),
  `empty`, `deny`, `scoped` — twenty of twenty-nine green.* ⚑ **The one most likely to be this round's
  was driven to its own cause rather than assumed:** `profile.mjs` dies on `/record/<door member>`,
  **which answers 200 to another member and draws the trust figure** — its failure is one step earlier,
  at its own `/enter` sign-in. ⛔ *`FOUND-NOT-FIXED.md` says what the other seven would take and
  explicitly does not claim they share a cause.*
- ⛔ **`npm run walk` rule 11 is still red on six routes** — `/call/call-15`, `/clerk`, `/inbox`,
  `/invites`, `/pair/lucia`, `/promises` share one fingerprint. *Recorded in `FOUND-NOT-FIXED.md`; it
  needs a sourced design pass and all three refero layers, because rule 11 is about composition.*
- ⛔ **`paying` is `0` and reads *not yet measured*.** *Nothing in this product records that anybody
  paid anybody. The day the money round lands, the component fills and **no score falls** — the scale
  was built for it.*
- **The four named environment variables still wait on him:** `PANTARA_MAIL_URL`/`_KEY`,
  `PANTARA_PAYOUT_URL`/`_KEY`, `PANTARA_SUPPORT_ADDRESS`, `PANTARA_INVITE_ONLY`.
- ⚑ **`npm run real` is the last link and the slowest — about four minutes.** *It is the only gate that
  drives the whole round with two members, and it is where the next round's end-to-end claim belongs.*
- ⛔ **`S3` — the Workroom ruling — is still his**, and `THE-ORDER.md` §① carries it.
