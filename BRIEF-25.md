# BRIEF-25 — A REAL PERSON GETS A REAL ACCOUNT THAT IS REALLY THEIRS

> **LIFT:** *Today anyone with the URL can sign in as anyone — including Pantara's own house account
> — every page shows one seeded character's life to everybody, and a deploy would serve the invented
> world with no database and say nothing. This round ends all three.*

⛔ **WHY THIS ROUND AND WHY NOW.** He has ruled that **beta moves REAL MONEY**, that the door is an
**invite link anyone can forward**, and that **each of 1000 members gets their own account**. With a
forwardable link and real money, *the credential and the identity check are the only things between
a stranger and a transaction.* **Nothing else on the list matters until this is true.**

**HIS WORDS, and they are the specification:**
> *"I want there to be email link and password"* → refined the same evening to
> ⛔ *"Email and password and the email gets a one time code for verification of the email."*
> *"No oeveryone msut have their own accounts, seeing it though someone elses lense is not useful,
> if they sign on and they have some gaps becasue they ahve a fresh account that is normal."*
> *"no i meant 1000 users and they can make an account and use the platform thats how it works"*

⚑ **AND THE RELIEF THAT COMES WITH IT: A FRESH EMPTY ACCOUNT IS RULED NORMAL.** *"If their trust
score is 0 and they have not done any kyc that is normal, as they use their account things will fall
into place."* **No row here owes a designed empty state. Empty is the honest answer.**

---

## THE ROWS

- [x] **J1 · THE PRODUCT CAN BE DEPLOYED AT ALL**

✅ **CLOSED. `npm run build && npm run ships` starts the BUILT product in production mode and reads a
job that exists only in the database — and `--selftest` starts it with `PANTARA_DB_DIR` pointing at
nothing and requires the product to SAY SO.** *`npm run walk` is **thirty-six** links and `ships` is
not one of them: it needs a production build, so it belongs with `contrast` and `red` — run before a
deploy, and the gate's own header is the only place that says so.*

✅ **`@electric-sql/pglite` IS A DEPENDENCY, AND THE LOCK FILE AGREES** — the gate asserts both, plus
that nothing under `src/` imports a package a production install would not have.

> # ⛔ **AND THE SELFTEST FOUND TWO THINGS THE ROW DID NOT NAME, BOTH BY POINTING A BUILT PRODUCT AT NO DATABASE.**
> **① `viewer()` THREW.** *So with no database every private route answered with a stack trace and the
> door never rendered at all.* ✅ **A missing database is a visitor, not a five hundred** — it catches,
> notes, and returns null, and `INVENTED.md` carries why that is the honest answer rather than a
> swallow.
> **② WHICH MEANS THE ONLY PAGE ANYBODY CAN SEE IS `/welcome`, AND IT HAD NOTHING TO SAY.** ✅ *The
> door asks the database directly now — one round trip — because a door that cannot take a new member
> is the thing a stranger most needs told.*

> ⛔ **AND ONE FAULT ONLY THE MODE THAT SHIPS COULD HAVE FOUND, WHICH IS THE WHOLE ARGUMENT FOR THIS ROW.**
> *`reachable()` was first written in `lib/db/reached.ts` — which `FellBack` imports and `Shell`
> imports — so a dynamic `import("./pg")` pulled `node:fs` into a CLIENT chunk.* **Turbopack failed
> the production build outright: *"the chunking context does not support external modules (request:
> node:fs)"*.** ⚑ *`npm run dev` had been green on it for twenty minutes.* ✅ It lives in `db/pg.ts`,
> beside the connection it tests.

✅ **THE SILENT FALLBACK IS DEAD.** *`lib/db/reached.ts` is one ledger; `overlay()`, the Wire, the
session, the cuts read and the door all report through it; `components/FellBack.tsx` renders on every
surface and renders NOTHING when nothing fell back.* ⛔ **The Wire's `source` variable — computed
since round 21 and never printed, named by line in this row — is printed.**

⚑ **WHAT THIS CANNOT PROVE, SAID RATHER THAN IMPLIED: that the HOST installs what the lock file
says.** *This session does not deploy — `CLAUDE.md` §⑦ — so the first deploy is his to confirm, and
`ROUND-25.md` will say so rather than letting a green tick stand for it.*

**THE END:** *a production install has a working database, and if it ever does not, the product says
so on screen instead of serving fiction.*

⛔ **DRIVEN BY THE DESK, 2026-09-23:** `package.json` `dependencies` holds exactly seven entries and
**`@electric-sql/pglite` is not among them — it is in `devDependencies`.** A production install does
not install those. **`.vercel/project.json` exists**, so this tree is already linked to a deploy
target. Put together: **deploy it and the database module cannot load, every read falls into its
catch, and the product serves the INVENTED world with nothing on screen saying so.**

**DONE WHEN:**
- The database dependency is where a production install will find it.
- ⚑ **A PRODUCTION-MODE INSTALL IS DRIVEN** — install without dev dependencies, start, and read a
  real row out of the database. **Not `npm run dev`. The mode that ships.**
- ⛔ **THE SILENT FALLBACK IS KILLED.** Every surface that falls back to the fixture when the
  database read fails **says so on screen, naming what it fell back from.** This build's own words:
  *a silent fallback is a bug with a press release.* The Wire computes a `source` variable today and
  never prints it — **print it, or remove the fallback.**
- **The check is driven to FAIL first:** break the database deliberately, confirm the surface says
  it fell back, then repair.

- [x] **J2 · NO FABRICATED REGULATOR CREDENTIAL SURVIVES**

✅ **CLOSED. `npm run credentials` reads every credential the product actually holds and fails on
anything shaped like an issued registration — and no source file holds one as a literal either.**
*`npm run walk` is **thirty-seven** links.*

✅ **THE FORM CANNOT COLLIDE AND IS INVALID ON SIGHT: `SRA SPECIMEN-0001` and its three siblings.** *A
registry issues digits; it does not issue the word SPECIMEN.* ⛔ **`meridian`'s hardcoded duplicate is
gone — no two members share a real-shaped string, and the three orgs have their own.**

> # ⛔ **AND THE POOL IS STILL EXACTLY FOUR LONG, WHICH IS NOT A COINCIDENCE.**
> *`CLAUDE.md` §①: `pick(rr, xs)` scales the draw by `xs.LENGTH`, so a pool that grew or shrank here
> would have re-rolled every draw after it across the whole record — with a green build, green types
> and a green walk.* **Only the values moved.**

⛑ **AND THE COUNT LOOKED LIKE A RE-ROLL UNTIL THE ARITHMETIC WAS CLOSED.** *`npm run seed` reported
**30 rows moved** against **15 members carrying a credential**.* ⛔ **Driven rather than assumed:
reverted to the old strings (green), then changed the three ORG rows alone — 6 rows for 3 members.**
**Every member is digested in TWO chapters, `ACTIVE/<handle>` and `MEMBERS/<handle>`.** *`--accept`
travels in this commit with `notes/seed.lock.json`.*

⚑ **THE RULE IS ABOUT A REGISTRATION, NOT A REGULATOR'S NAME.** *The Wire quotes "FCA Register" as a
publisher of news — a real public register named as a source, which is honest and stays.* **What is
forbidden is a prefix followed by digits, because that is the thing that can belong to a person.**

⛔ **AND THE COMMENTS EXPLAINING THE DELETION DO NOT REPEAT THE STRINGS.** *The first version did, and
the gate named its own documentation — correctly.* **The shape is described; the digits are in the
commit and in `ROUND-25.md`, where nobody can copy them out of a source file.**

**THE END:** *no member in this product wears a credential that could belong to a real firm.*

⛔ **DRIVEN:** `src/lib/seed.ts:117` deals one of `["SRA 8241173", "SRA 6690142", "FCA 913442",
"CREST-registered"]` to **18% of generated members**, and `:138` **hardcodes `SRA 8241173` onto a
second member** — so one solicitor's number is worn by two people, **on a platform whose entire
pitch is proof rather than claims.**

**DONE WHEN:**
- Every invented credential uses a form that **cannot collide with a real registration** and is
  obviously invalid on sight.
- ⚑ **A CHECK EXISTS THAT FAILS THE BUILD** if any credential string in the fixture matches a
  plausible real-registry format. **Driven to fail first** by reintroducing one.

- [x] **J3 · A STRANGER SETS A PASSWORD AND PROVES THE EMAIL IS THEIRS**

✅ **CLOSED. `npm run join` drives every line of this row's DONE-WHEN in order, in one gate:** *the
funnel with no session · a taken handle refused as it is typed · **a wrong code refused, and the
refusal says nothing about the address** · the code that was sent proving it · **and only then can
the account write.*** *`npm run walk` is **thirty-six** links.*

✅ **THE CREDENTIAL IS ITS OWN TABLE AND THAT IS THE RULING RATHER THAN A SCHEMA CHOICE** — the
absence of a row IS the boundary between real and invented, and a nullable column would have made
that boundary a value somebody can set by accident. **Joining is one transaction: the member, the
credential and the first code, or none of them.**

✅ **`scrypt` FROM NODE'S OWN CRYPTO — no eighth runtime dependency — and the CODE is hashed too**,
because a code readable out of the table is a password reset for anybody with the table. **Ten
minutes, single use, and one sentence covers wrong, used and expired.**

✅ **AN UNVERIFIED ACCOUNT MAY READ AND MAY NOT ACT: fourteen acts take one line from one home.**
*`_shape.ts` carries why it is an `if` where rule 3 says every guard is a `where` — that rule's
reason is a guard a new CALLER forgets, and no write path exists outside `src/server/acts/`.*

✅ **MAIL READS `PANTARA_MAIL_URL` AND `PANTARA_MAIL_KEY`.** *No secret is committed and the builder
reads no key.* ⛔ **With none set, PRODUCTION REFUSES TO SEND rather than pretending** — outside it
the code goes to the log and to `.data/last-code.json`, which is the only way a machine can drive a
journey whose middle step is an inbox.

> # ⛔ **AND THE ROW'S REAL COST WAS THE HARNESS, WHICH IT DOES NOT MENTION.**
> *Every gate in the suite signed in by clicking a seeded member out of the list at the door, and
> that member now has no credential.* ✅ **`signIn` JOINS**, `postAJob` posts a brick, and the gates
> got stronger for it: **`life` drives a job's whole life between two members it made, with nothing
> seeded in it**, and **`studio` hands the job back** — it had been eating the open jobs one run at a
> time until the walk said *"none of 18 projects offers a take to a stranger"*.
> ⚑ **Four `SCREENS.md` rows were written against the protagonist's data and now describe what a
> member with no history sees**, which is the state every instrument is in from here.

⛑ **THREE THINGS THE MIGRATION FOUND THAT NOTHING ELSE WOULD HAVE.** *A member who joined and is then
named in a post could not see it on their own record — `D6` built that panel on the generated branch
only.* ✅ **Fixed.** *A member who joined cannot be found in the composer's people search, and a
member who joined is in no room at all* — ⛔ **both are `E2`'s and `S12`'s own deferred derivations
and both are in `FOUND-NOT-FIXED.md` with what each would take.** **`npm run room` is out of the walk
and its own header says why.**

**THE END:** *joining requires an email and a password, and the address is verified by a one-time
code before the account can act.*

**DONE WHEN:**
- The join funnel takes **an email and a password**, and neither is optional.
- ⚑ **A ONE-TIME CODE IS SENT TO THAT ADDRESS AND MUST BE ENTERED.** *His words exactly.*
- ⛔ **AN UNVERIFIED ACCOUNT MAY READ AND MAY NOT ACT** — the same shape as every other gate in this
  product: *a check stops an ACT, never a READ.*
- The code **expires**, is **single-use**, and a wrong code says so without saying whether the
  address exists.
- Passwords are stored **hashed, never recoverable**. ⛔ **No secret is committed. No key is read by
  the builder.** Where sending mail needs a provider, the code reads an environment variable and the
  brief says which — **the founder puts the value in place.**
- **DRIVEN:** join with a real address, receive the code, enter a wrong one and be refused by name,
  enter the right one, and act.

- [x] **J4 · SIGNING IN REQUIRES THE CREDENTIAL, AND THE PERSONA SWITCHER DIES**

✅ **CLOSED, AND ALL FOUR OF ITS LINES ARE DRIVEN IN `npm run join`:** *signing in takes an email and
a password · **the door names no members at all** · **a bare handle posted at the sign-in route is
refused** · and **an invented member cannot be signed in as at all**, driven against the protagonist,
who is the one anybody would try.* *`npm run walk` is **thirty-six** links.*

✅ **THE LIST IS GONE AND NOTHING REPLACES IT.** *Round 21's door listed every member in the system
with a button beside each name — Pantara's own house account included — and `D4` wrote it that way on
purpose, saying so out loud: "a product that discloses its own incompleteness is the deliverable; one
that hides it is a lie with a session table."* **It was right, and the incompleteness is over.**

✅ **ONE SENTENCE FOR BOTH HALVES OF A REFUSAL, AND THE WORK IS DONE EITHER WAY** — `whoOwns` compares
against a dummy hash when there is no row, so a missing address and a wrong password cost the same.
⛔ *Telling them apart would turn the form into a list of who has an account, on the page that just
deleted one.*

✅ **SIGNING IN IS A READ AND THE ROUTE COMPOSES IT.** *It was written as an act and `npm run acts`
refused it in one line — "writes nothing — an act that changes nothing is a read".* **The only write
in signing in is the session, and `db/session.ts` has owned that since round 22 because an act may
not own the thing that makes a viewer.**

⚑ **AND THE OLD DOOR'S THREE CSS RULES ARE DELETED RATHER THAN ORPHANED** — `npm run dead` named all
three the moment the list went, and `ROUND-17`'s rule is that a retraction removes the arguments too.

**THE END:** *knowing a handle gets you nothing.*

⛔ **TODAY:** `/enter` is on the public route set, **lists every member in the system with a button
beside each name**, and its sign-in reads only a handle. The seeder writes **every invented member
into that table, Pantara's own house account included.** *Anyone with the URL can be anyone.*

**DONE WHEN:**
- Signing in takes **an email and a password** and nothing else works.
- ⛔ **THE LIST OF MEMBERS AT THE DOOR IS GONE.**
- ⚑ **A DRIVE PROVES THE OLD PATH IS DEAD:** post a bare handle at the sign-in route and be refused.
- Invented members **cannot be signed in as at all** — they have no credential, and per the ruled
  design **the absence of a credential row IS the boundary between real and invented.**

- [x] **J5 · SIGNING OUT SIGNS YOU OUT**

✅ **CLOSED. `npm run out` presses it and then asks four questions: the private tree is left, the
cookie is gone, a private page is refused — and ⛔ A COPY OF THE TOKEN IS DEAD.** *`npm run walk` is
**thirty-seven** links.*

✅ **THE CONTROL WAS A PLAIN LINK TO THE FRONT PAGE, AND THE FUNCTION IT SHOULD HAVE CALLED HAD ZERO
CALLERS IN THE WHOLE TREE.** *`close(token)`'s own comment has argued the case since round 22: "a
cookie-only sign-out leaves a live credential on whatever copied it — which is the whole reason this
is a table and not a JWT."* **Written, and never spent.** ⚑ *It is a `<form>` and not a handler, so
the way OUT works with scripting off.*

> # ⛔ **AND THE GATE FOUND THE HOLE THE ROW ONLY IMPLIES, ON ITS FIRST RUN: THE ROW WAS DELETED AND A COPY OF THE TOKEN STILL WORKED.**
> *`src/middleware.ts` checks for the COOKIE and not for the row, deliberately — it runs on the edge
> and the spine reads `node:fs` — and its own comment says so.* **That was harmless until something
> deleted a row.** ✅ **`stale()` asks the database once per private request, in the layout, which is
> the only thing every private page shares.**
> ⛑ *Two faults found driving it: clearing the cookie in a layout answers **500** (Next allows a
> cookie write only from an action or a route handler), and checking every path redirected
> `/welcome` to itself — **`ERR_TOO_MANY_REDIRECTS`**. The path now comes from a header the
> middleware sets.*

⛑ **AND ONE MORE, FOUND BY A LOG RATHER THAN BY A GATE: the door's first version was a server action
and the cookie never reached the browser.** *`POST /enter` 200, then `GET /welcome` — the middleware
turning a cookieless request round.* ✅ **It is a form post to `/api/signin` now**, the shape
`/api/join` has used since round 22 without ever losing a session. ⚑ *And the door's control has an
id, because the rail's Log out is a submit button on every page and a gate reaching for "the submit
button" got the way out while it was trying to come in.*

**THE END:** *pressing Log out ends the session.*

⛔ **TODAY:** the control is a plain link to the front page. The correct function exists, **its own
comment argues at length why deleting the row is the whole reason sessions live in a table, and it
has zero callers in the entire source tree.**

**DONE WHEN:** pressing it deletes the session row and clears the cookie; **driven** by logging out
and then requesting a private page and being refused.

- [x] **J6 · THE RAIL SAYS YOU, AND THE PLACES A MEMBER LIVES IN READ THE VIEWER**

✅ **CLOSED, AND IT IS THE FIRST CUT THE ROW SAYS IT IS. `npm run me` prints `52 file(s) still read
the protagonist, ceiling 52` and REFUSES TO LET IT RISE** — driven to fail by lowering the ceiling one
below today's count. *`npm run walk` is **thirty-eight** links.*

✅ **THE RAIL IS THE VIEWER** — the avatar, the label and the link — **and the two badges beside it
count the viewer's work and the viewer's inbox.** ⚑ **A visitor gets no "You" and NO BADGES, which is
not a zero:** *a badge reading 0 says "you have nothing"; no badge says "this is not about you".*
⛑ *And the requests half of the inbox count was not scoped at all — driven on a fresh account, the
badge read **7**, every one addressed to somebody else.*

✅ **MY WORK AND BOTH MONEY SURFACES READ THE SESSION.** *`positionOf(ME)` was every figure on a
ledger; a member who joined at the door was shown somebody else's, in full, as theirs.*

> ⛔ **AND MOVING `/work` ONTO THE VIEWER MADE TWO CLAIMS FALSE AT ONCE, WHICH IS THE ROUND'S OWN
> LESSON ARRIVING ONE LAST TIME.**
> *Round 22's `Generated` panel said "This is Ines's work, not yours — the figures below belong to
> the member this record was written around". **True while the page read `ME`; false the moment it
> read the session**, because the figures below became the reader's own.* ✅ **Gone from this
> surface, kept on the ones still generated around the protagonist, which `npm run me` counts.**
> *And with it gone the page had NO primary action at all for a member with no work* — ✅ **the door
> carries `Find work that is open` beside the three zeros**, which is refero's rule ① and `BRIEF-16`'s
> whole subject. **`BRIEF-25` rules an empty account normal, not stranded.**

**THE END:** *a signed-in member sees their own name, their own record, and their own work.*

⛔ **TODAY:** of 37 pages, **8 ask who is looking.** The rest read a hardcoded constant meaning one
seeded character — **including the permanent left rail, which shows her avatar labelled "You" and
links to her record, on every screen, for everyone.**

**THIS ROW IS THE FIRST CUT OF A LARGER PIECE AND SAYS SO.** The whole problem is **332 references
across 60 files** and is several rounds. **This row takes the ones a member cannot avoid.**

**DONE WHEN:**
- ⚑ **THE RAIL** — the "You" avatar, its label and its link — **is the viewer.** *It is on every
  screen; it is the single highest-value fix in the product.*
- **My Work · My Record · Money** read the viewer.
- ⛔ **A COUNT IS PUBLISHED AND BECOMES A RATCHET:** how many files still read the hardcoded
  constant. **It may only go down**, and a check enforces it — the same shape as the acts counter
  that went 36 → 27.
- ⚑ **AND WHAT A FRESH MEMBER SEES IS SIMPLY WHAT THEY HAVE, WHICH IS NOTHING.** Per his ruling, an
  empty record is not a defect and needs no invented filler. *Say what is true and stop.*

---

## HOW THIS ROUND IS JUDGED

- **Every row is DRIVEN, not read.** The product enforces more than anyone has written.
- **Every gate is driven to FAIL once before its pass is believed.**
- ⛔ **THE SOURCES RULE BINDS EVERY ROW HERE.** Anything DRAWN names its **refero** source — flows,
  screens **with the image opened**, styles — never styles alone. Anything that MOVES names its
  **motion.dev / Motion+** example from the motion codex, with its condition and its **minimum
  amplitude** on the product's OWN served ground — **warm paper `#fbf9f7`, NOT near-black**. *J3 draws a code-entry screen and J6 redraws the rail; both are design
  acts and neither may be done cold.*
- **Commit by pathspec. Never `git add -A`.** ⛔ **Nothing is deployed, pushed or published — he
  deploys.**
- **A row that cannot be finished is marked `§ AUDIT` with what blocks it, and the round continues.**
