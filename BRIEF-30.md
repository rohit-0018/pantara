# BRIEF-30 — THE THINGS THAT WOULD END A LAUNCH ON DAY ONE

> **LIFT:** *Six faults that a real member hits within their first hour. One line of code causes all
> three faults inside the first row. None is a feature — every one is something already built that
> does not work.*

⛔ **DRIVEN BY THE DESK, 2026-09-24, IN A TWELVE-DIMENSION LAUNCH SWEEP THAT FOUND 95 BLOCKERS.** *These
six are the ones a person meets first. The remainder are on the queue, blockers first.*

---

## ⛔ THE REFERENCE BASE

**Five of these six rows change no layout — they are repairs to logic that already exists.** *The one
that draws anything new is `M2`, the page a member sees when something breaks: its base is **`refero`,
all three layers with the images opened**, and this round's notes file is written as the base is assembled.* ⛔ **Anything that
moves names `motion.dev` / Motion+ for its mechanism and `motion.theme.ts` for its values** — the theme
holds seven named transitions, six on one curve. **Use one of the seven.**

> **THE GROUND IS PAPER:** `globals.css:18` `--color-paper: #fbf9f7` · `:21` ink `#1b1420` · `:10`
> `--color-brand: #ff4d2e`.

---

## THE ROWS — top to bottom

> ⛔ **EACH ROW STATES WHAT MUST BE TRUE WHEN IT CLOSES, AND ALMOST NOTHING ABOUT HOW.** *Traps are
> NAMED, not solved. The construction is yours.*

- [x] **M1 · THE PRODUCT KNOWS WHAT TIME IT IS**

**THE END:** *a password-reset code is dead ten minutes after it was sent, a session is dead thirty days
after sign-in, and a rate-limit window slides — so an office that hit a cap this morning can sign in
this afternoon.*

⛔ **ONE LINE CAUSES THREE SEPARATE FAULTS.** `src/lib/taxonomy.ts:3` — `export const NOW = Date.UTC(2026,
8, 12, 9, 0, 0)` — is a fixture pin, and **the product's own `npm run clock` reports it as 12.4 days
behind the present.** It is then used as wall-clock time in three places that each write `NOW + n` and
test it against the same frozen `NOW`:

| what it breaks | how |
|---|---|
| ⛔ **sessions never expire** | `db/session.ts` writes `expires_at = NOW + 30 days` and kills a session when `expires_at < NOW`. **The comparison is a constant false.** A copied cookie is a permanent key to that account |
| ⛔ **password-reset codes never expire** | `db/reset.ts` mints `expires_at = NOW + 10 minutes` and accepts any code where `expires_at > NOW`. **The screen says ten minutes.** A code that reaches an inbox once works forever |
| ⛔ **every rate limit is a LIFETIME cap** | `db/limit.ts` stamps each attempt `at = NOW` and counts `at > NOW - windowMs`. **Always true.** Three join attempts per address *ever*; forty sign-ins per source *ever* — and an office, a VPN or a mobile network is one source |

⚑ **AND IT EXPLAINS A WRONG DIAGNOSIS THIS DESK MADE THIS MORNING:** the `429` on the join endpoint was
blamed on a test harness's missing header. *The header matters, but the reason the bucket never drains
is this constant.*

**DONE WHEN:** the three timing paths read the real clock · the fixture keeps whatever pinned value it
needs for reproducibility, **and the product does not share it** · **driven: a code expires, a window
slides, and a session that should be dead is refused.**

> ⛔ **THE TRAP: `NOW` IS USED FOR TWO DIFFERENT JOBS AND ONLY ONE IS WRONG.** *It also dates the
> generated record, which must stay reproducible. Changing it everywhere would move the fixture under
> every gate in the build.* **Separate the two before touching either.**

- [x] **M2 · WHEN SOMETHING BREAKS, THE MEMBER IS STILL IN PANTARA**

**THE END:** *a member who hits a missing page, a stale link or a server fault sees a Pantara page that
says what happened and offers a way onward, and one database hiccup does not replace the whole product
with a grey error screen.*

⛔ **THERE IS NO ERROR BOUNDARY ANYWHERE.** *`find src -name 'error.tsx' -o -name 'global-error.tsx' -o
-name 'not-found.tsx'` returns **zero of all three**.*

- ⛔ **THIRTEEN ROUTES CALL `notFound()`** — a stale brick link, a handle that left, a forwarded society URL. **Driven: the body is literally *"404: This page could not be found."* on a bare unbranded page.**
- ⛑ **THE ROOT LAYOUT'S DATABASE READS ARE ALREADY SAFE, AND THE DESK GOT THIS WRONG.** *The three hydrate functions carry no `catch` of their own — but they are each wrapped by `src/lib/db/overlay.ts:53-61`, which swallows every rejection and lets the generated record stand, and `components/Shell.tsx:110` already renders `FellBack` to say so.* ⛔ **So a database failure does NOT take the site down, and a row written against that belief would have an acceptance check that cannot fail.** ⚑ *What is missing is a boundary for anything that DOES throw — and it is driven against a deliberate throw, never against a database failure.*
- **Nineteen of the twenty-six acts have no error handling at all**, including every act that moves money.

**DONE WHEN:** a missing page, a thrown page and a thrown root layout each render a Pantara page naming
what happened and a way on · the root layout cannot take the site down · **driven against a production build (`npm run build && npm start`), because the dev overlay masks a boundary — force a missing page, a thrown page and a thrown root layout, and read what the member sees.**

- [x] **M3 · A MEMBER WHO JOINS CAN ACTUALLY USE THE PRODUCT**

**THE END:** *a person who joins reaches the screen that proves their address, is told the truth about
whether a code was sent, and every refusal caused by an unproven address carries the way to fix it.*

⛔ **THIS IS THE ONE THAT WOULD MAKE EVERY BETA MEMBER INERT.** **23 of the 26 acts refuse until an
address is proven** ⚑ *(`_shape.ts` is not an act — its own header says so)* — and:

- ⛔ **ONE NAVIGATIONAL LINK TO `/verify` EXISTS AND IT IS IN THE WRONG PLACE.** *`grep -rn '/verify' src/ | grep -v '^src/app/verify/'` returns seven hits; exactly one is a link — `lib/promises.ts:88`, rendered on `/promises?d=held`, **two clicks from a footer.*** ⛔ **Nothing in the join funnel and no refusal points at it:** `api/join/route.ts:49` returns only `{handle, id}` — dropping **both** the act's sentence and its `/verify` href, and `Onboard.tsx:496` sends the member to their own record instead.
- ⛔ **AND THE JOIN ACT DISCARDS WHAT THE MAIL LAYER SAID AND SUBSTITUTES ITS OWN CLAIM.** *`joinPantara.ts:141` awaits `deliverCode` without binding the result, then asserts **"A six-digit code is on its way"**.* ⚑ **BOTH BRANCHES OF `mail.ts` ARE HONEST AND NEITHER REACHES THE MEMBER:** outside production an absent provider returns `ok:true` saying the code *"was written to the server log rather than sent"*; **in production it returns `ok:false` saying it could not be sent at all.** ⛔ *The member is told delivery either way.*
- **A member who mistyped their address can never correct it** — the address is written once at join and updated nowhere.

**DONE WHEN:** joining lands on the screen that proves the address · **a failed send says so rather than
claiming delivery** · every refusal for an unproven address links to the fix · a mistyped address can be
corrected and re-proven · **driven end to end with the mail provider absent AND present.**

> ⚑ **THE PROVIDER VALUES ARE HIS AND THE BUILDER NEVER READS ONE.** *This row must work correctly in
> both states, because the state at launch is his to set.*

- [ ] **M4 · THE PRODUCT WORKS ON A PHONE**

**THE END:** *a member on a phone can open the navigation and move around the product.*

⛔ **THE ONLY WAY TO REACH ANY TAB ON A PHONE CRASHES THE WHOLE APPLICATION, ON EVERY ROUTE, SIGNED IN OR
OUT.** *`MobileNav.tsx:70` reads a hue by slug with no fallback, and the slug `projects` is in `surfaces.ts` but NOT in `palette.ts`'s hue map — so the lookup is `undefined` and line 79 throws **whenever the sheet is opened, on any route**, not only on `/projects`. Below 900px the rail is hidden by `globals.css:4175`, so the sheet is the only way to reach any tab.* ⚑ *`app/page.tsx:342` carries the fallback that `MobileNav` lacks.* ⚑ **And with no error boundary
(`M2`), the crash is a terminal white screen with no way back except the browser button.**

**DONE WHEN:** the phone navigation opens on every route for every slug · **driven at 390px, signed out and signed in, opening the sheet on any route.**

- [ ] **M5 · PRIVATE THINGS ARE PRIVATE**

**THE END:** *a stranger cannot read two members' private dispute positions, and no act moves money on a
figure the browser supplied.*

⛔ **`/api/settled` HAS NO AUTHENTICATION AT ALL.** *It returns every settlement row for any job — kind,
cause, who decided, the amount in GBP — **plus both parties' stated resolutions**, to anyone who sends a
made-up cookie value.*

⛔ **AND A PAYOUT REQUEST TRUSTS THE AMOUNT THE BROWSER SENT.** *It is never checked against what the
member is owed.* ⚑ **Two presses write two payout rows** — no unique constraint, no idempotency key, no
check for an outstanding request. ⚑ **A REPLAYED DISPUTE RESOLUTION IS ALREADY SAFE and the desk got this wrong: `sayHowItEnds` inserts `where j.state = 'disputed'` and moves the job out of that state in the same transaction, so a second press finds nothing. Only a genuine concurrency race can double it — which is a different fault and is named here rather than claimed.**

**DONE WHEN:** the settlement endpoint answers only a party to that job · **a payout is checked against what the record says is owed rather than against what the browser sent** · **a second press within one outstanding window returns the request already recorded rather than writing another** · **driven by replaying each request twice and by requesting another member's job.**

> ⛔ **THE TRAP, AND IT IS WHY THIS ROW DOES NOT SAY "ONE ROW, NOT TWO".** *The product RULES that every ask writes a row **including the ones it refuses itself** — `askToBePaid.ts:9` and migration `0018` both say so, because a refusal with no row is a member who asked and has nothing to read.* ⚑ **And today every payout row IS a refusal**, because nothing in the tree ever writes the proof a destination needs. **So a blanket no-duplicate rule would overrule a deliberate decision.** *The duplicate this row closes is a second ask against the same outstanding one.*

- [ ] **M6 · A JOB IS POSTED AT THE PRICE THE MEMBER WAS SHOWN**

**THE END:** *the price on the screen when a member agrees a cut is the price the job carries in the
record.*

⛔ **EVERY JOB EVER AGREED OUT OF THE STUDIO SITS IN THE DATABASE AT ZERO — 120 OF 120 WHEN THIS WAS WRITTEN, AND THE COUNT IS TAKEN AT EXECUTION, NOT FROM THIS SENTENCE.** *The cutter stamps
`openingPrice: 0` on every row; the real price is computed at render time and never written back; the
agree act posts the stored zero.* ⚑ **Driven: the same objective renders at £281,000 and stores £0.** ⛑ *And the trap below is measurable: the database also holds zero-priced jobs that are LEGITIMATE — at the last count 142 jobs sit at zero and 120 of them came from a cut.*

**DONE WHEN:** an agreed cut carries the price the member saw · **every job posted from a cut that carries a zero price is dealt with — counted when the row is taken, not quoted from here — and what was done to them is written down** · **driven: agree a cut, read the row back.**

> ⚑ **THE TRAP: A ZERO PRICE IS ALSO A LEGITIMATE STATE.** *The product deliberately allows posting
> without a price where a type has settled fewer than three times, and says so on screen.* **That is why
> 113 zeros looked normal. Whatever distinguishes them must be explicit.**

---

## § AUDIT

*Late findings land here as `- [ ] ` lines. An open audit line blocks the close.*

---

## WHAT THIS BRIEF DELIBERATELY DOES NOT HOLD

- ⛔ **A REAL DATABASE.** *The store is an in-process Postgres writing to a local folder, single-writer, with no backup — and a Vercel project is linked. **A deploy would serve an empty database that looks identical to a healthy one.*** ⚑ *That is the largest blocker of all and it is a round of its own, not a row beside five others.*
- ⛔ **MONEY MOVING.** *No payment provider exists. It waits on his custody ruling.*
- ⛔ **THE GENERATED POPULATION** — *1,470 invented jobs a real member can take. A round of its own.*
- **The other 89 blockers, the 182 visual rows and the 84 backend rows** — *all on the queue, blockers first.*
