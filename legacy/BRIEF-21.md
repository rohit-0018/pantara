# ROUND TWENTY-ONE — THE SPINE: EVERY THING GETS AN ID, THE WIRE REMEMBERS, AND THE APP KNOWS WHO IS TYPING

⚠ **DRAFT — NOT LIVE. REVISION 4. It has now failed its own gauntlet TWICE and been rewritten twice.** *`BRIEF-20` is live with
6 of its 15 rows ticked. This file goes live when round twenty closes. **Nothing here has been written
into the product.***

> ⛔ **A LINE IS NOT A STOPPING POINT. THIS FILE FINISHING IS.**
>
> ⚑ **IF YOU COMPACT MID-ROUND:** the `SessionStart` hook re-prints this brief, its tick counts and
> the tree state on every start, resume AND compaction — it stores nothing and re-derives all of it.
> Read what it prints, then `git log --oneline -8` and `git status --short`. **Never work from a
> summary.**

> **THE LIFT SENTENCE.** *I opened your Wire, typed a post, pressed **Say**, watched it render at the
> top of the feed, reloaded the page — and it was gone. The composer writes to a variable inside the
> browser and there is nowhere else for it to go. This round gives it somewhere; gives the product a
> way to know that the person typing is you and not a name hard-coded on line 188 of a file; and
> gives every thing in the record an identity, so that a job named in a post is the same job the
> Clerk draws a contract for.*

**Round:** THE SPINE — identity, sign-in, and the Wire saving what a member writes.
**His words, verbatim, 2026-09-22, all four messages:**
- *"i need the wire data to be saved somewhere i need profile data and brick data to have a backend and data base so they can interact with live data externally inputed via users."*
- *"start with the sign in and wire saving."*
- *"along side the wire and sign in i need all data and backend to be interoprable with each features, like brick sent in dm linking to the right people and the right blocks and bricks and if i tag someone on the wire it can work smoothly along side the clerk and all other functionalities in the app."*
- *"i want the app to be production ready to onboard external users."* · *"happy to go one feature at a time to ensure everything is robust and nothing is missed."*

**Tree:** derived, never typed — the newest-commit sibling of `~/pantara-promptdesk` that is a product tree.
**The architecture this obeys:** `~/pantara-promptdesk/arch/BACKEND.md`. **This brief does not re-argue
it. It spends it.**

---

## ⓪ ⛔ THIS BRIEF FAILED ITS OWN GAUNTLET, AND THAT IS WHY YOU ARE READING REVISION 2

**Revision 1 was handed to four independent cold readers who had never seen the conversation that
produced it — one reading as the builder who must execute it, one re-deriving every number in it, one
attacking it as a production adversary, one attacking its interoperability claim.** All four returned
the same verdict: ***a builder would stop, and it would stop on row two.*** One scored it **5 out of
10.**

**WHAT THEY FOUND, AND IT WAS STRUCTURAL RATHER THAN COSMETIC:**

| | the fault in revision 1 | what revision 2 does |
|---|---|---|
| ⛔ **the killer** | `D1` left members, bricks, blocks and societies in the generated record, and `D2` then ordered a foreign key on **4,629 references — of which only 33 had both ends in a table this round creates.** The two rows also disagreed outright about whether a post's author column holds a **handle** or an **id** | `D1` is rewritten: **every entity gets an identity row now, and only its identity.** The foreign keys become real without moving a single attribute |
| ⛔ **the one I missed entirely** | I wrote *"`export const ME` no longer exists"* as though it were a display constant. **It is a key the record is GENERATED FROM** — `content.ts` builds your inbox, your requests, your contract and your meeting tables around it, and it is referenced **306 times** | `D4` is rewritten around the real fact, and the round's honest boundary is stated instead of discovered |
| ⛔ | `D4` (old) made **all six composer acts** real writes. Four of them change the state of somebody else's work — approve, verify, offer, cut — **which is an authorisation hole with no authorisation model in the brief** | only **two acts** become writes this round. The other four go to the acts round, with a permission model, where they belong |
| ⛔ | `D5`'s checker ordered *"assert the row stores the member's id"* and *"rename the member"* — **neither is possible when members are not in the database** | fixed by `D1`; the rename test now operates on a real label column |
| ⛔ | `D7`'s end-condition claimed nothing else changes. **Making the age reading real moves all 149 seeded posts ten days older on screen** | stated as the intended, correct consequence instead of denied |
| ⛔ | `§③` said a stranger has **"no way to become a member."** ⚑ **`/onboarding` exists, is 80 lines, and is linked from four places on the front door** | corrected — the surface is built; what is missing is that nothing it collects becomes a member |
| ⚑ | `D4` ordered the builder to re-run **"gates in floor three"** — *three of the four readers independently found that floor three does not exist in this repository* | removed |
| ⚑ | I claimed **18 posts** name a job as plain prose against 46 carrying a reference, *as two disjoint sets* | ⛔ **I re-drove it: 14 of the 18 ALSO carry the reference. The genuinely unlinkable case is 4, not 18.** Corrected everywhere |
| ⚑ | `src/app/record/page.tsx` — I called it *"the member's own record"* | it is a **six-line redirect** to `/record/${ME}`. **The conclusion survives and the mechanism was wrong**, so both are restated |
| ⚑ | *"Six files read `POSTS`"* | **two of the six are a name collision** — `house.ts` exports its own unrelated `POSTS`. *That is the exact fault this brief warns about, committed inside the brief* |
| ⚑ | *"48 files import the record directly"* | **86 do.** Round 22 is bigger than §② priced it |
| ⚑ | nothing in revision 1 mentioned **secrets or the database directory** | `.gitignore` covers `.env*.local` but **not a bare `.env` and not a data directory** — and this round creates the repo's first of both. Now `§④` |

### ⛔ AND REVISION 2 FAILED THE SAME GAUNTLET AGAIN — TWO MORE BLOCKING FAULTS, BOTH MINE

**I rewrote the brief substantially after the first gauntlet and then nearly shipped it untested —
*the version that passed was not the version that existed*. It was re-read cold. It failed again.**

| | the fault in revision 2 | what revision 3 does |
|---|---|---|
| ⛔ **`D2` over-promised a SECOND time** | revision 1 ordered foreign keys on 4,629 references when **33** had both ends in a table it created. `D1`'s identity rows moved that to **1,333** — **and I left the promise at 4,629.** *The number moved and the sentence did not.* Worse, the row gave **"a message's project"** as its worked example of a key to create, on a messages table nothing builds | **a fourth class — `DEFERRED`** — with the full split printed in the row: **1,333 constrained now, ~3,296 routed to the round that owns them.** ⚑ **A job's issuer and holder alone are 2,847 references, 61.5% of the whole walk, and they were in no class at all** |
| ⛔ **`D4`'s session rule would have killed every gate in the repo on the day it landed** | *"every route requires a session; no session goes to the front door."* **DRIVEN: nine scripts open a browser context and not one carries a cookie — `storageState` and `addCookies` appear ZERO times in `scripts/`.** Every gate would have redirected to the front door and measured it — **and `D5` and `D7` both require `npm run walk` green and both land after `D4`, so their exit condition was unreachable through no fault of their own** | **the gates get a session IN `D4`**, and the row does not close until `npm run walk` is green signed-in **and fails, by name, cookieless** |

> ⚑ **THE PATTERN ACROSS BOTH GAUNTLETS IS ONE SENTENCE, AND IT IS THE THING TO WATCH FOR IN ROUND 22:
> I write against the RECORD and not against the MACHINERY THAT HOLDS IT.** *Twice the measurements
> were perfect and twice the engineering was not.*

> # ⚑ **AND THE ONE THING THE READERS COULD NOT BREAK: THE MEASUREMENTS.**
> **Every headline number in revision 1 reproduced exactly, independently, by readers who re-ran them
> from the record** — 149 posts · 1,086 likes · 33 replies · 0 uses of the mention field · 65 members ·
> 1,470 bricks · 35 of 36 routes dynamic · `FOLD_WORDS = 20` · 7 runtime dependencies · 0 API routes ·
> `ago()` returning `1m` for every real timestamp. **The observation was sound and the ENGINEERING was
> not** — *the brief was written against the record and never against the machinery that holds it.*

### ⛔ AND ONE CLAIM I AM WITHDRAWING RATHER THAN REPEATING

Revision 1 said: **"4,629 references, 0 dangling."** ⚑ **That is true of the fifteen kinds of reference
I walked, and I did not walk them all** — one reader puts the record's real total near ninety kinds and
says some of them do not resolve. **I could not reproduce that result and I am not asserting it either
way.** *So the number below is stated with its population attached, which is what it always owed:*

> **Of the fifteen reference kinds I walked — 4,629 references — none is broken. What the other
> reference kinds do is `D2`'s first job, and `D2` is not allowed to assume the answer.**

---

## ① THE EIGHT THINGS I DROVE MYSELF, BEFORE WRITING A WORD OF THIS

| | what I did | what came back |
|---|---|---|
| **① The composer already posts — into nothing** | Opened the Wire on the running product, typed *"DESK PROOF 22 SEPT"*, pressed **Say**, confirmed it rendered, reloaded, searched again | **rendered, then gone.** `Composer.tsx:119` holds `setPosted(...)` — React state, one component deep |
| **② The like never leaves the browser** | Read `PostCard.tsx` | the handler is `setLiked((l) => !l)` and the figure beside it is drawn as `p.post.likes.length + (liked && !p.liked ? 1 : 0)` — **an optimistic number with nothing behind it** |
| **③ Nor does the reply** | Same file | the reply control sets local state and opens a panel. The panel has no destination |
| **④ There is nothing to write TO** | Counted the tree | **0 API routes · 0 server actions · 0 database clients · 0 auth · 7 runtime dependencies** |
| **⑤ ⛔ The viewer is not a setting — it is a key the record is BUILT FROM** | `grep -n "\bME\b"` across `src/lib` and the app | `seed.ts:188` — `export const ME = "ines";` — **306 references.** `content.ts` uses it to decide **which threads you are in, which requests are addressed to you, which jobs are yours to call or verify, and who your contract is with.** *Changing the viewer does not change a label. It changes the record* |
| **⑥ ⛔ The clock will silently break every real post** | Ran `ago()` against real timestamps | `fmt.ts:44` measures against `NOW`, **frozen at 2026-09-12**, **10.1 days back.** A post written today reads **"1m"**. A post written thirty days from now also reads **"1m"** |
| **⑦ ⚑ Everything already points at the right thing — and nothing is guarding it** | Walked fifteen kinds of cross-reference and resolved each against its target | **4,629 references · 0 broken.** **One generator wrote every one of them.** *The day a human types, the only guarantor this product has ever had stops being involved* |
| **⑧ ⛔ Tagging a person does not exist — the field for it does** | Counted the mention field across all 149 posts | `types.ts:459` declares `person?: string`. **Used 0 times.** So is `venture`. **0 posts contain an `@` of any kind** — and **4 posts name a job in prose in a way nothing can resolve** |

> ⚑ **READ ⑤ AND ⑥ TOGETHER — THEY ARE THE TWO THAT WOULD HAVE SHIPPED.** The rest are absences:
> visible, admitted, in nobody's way. **These two are live behaviour that returns a wrong answer
> quietly.** ⑥ is row `D8`. ⑤ is the reason `D4` is written the way it is, and it is the single fact
> revision 1 got most wrong.
>
> ⚑ **AND READ ⑦ AND ⑧ TOGETHER, BECAUSE THEY ARE HIS INTEROPERABILITY MESSAGE AND THEY POINT
> OPPOSITE WAYS.** *"a brick sent in a dm linking to the right people and the right blocks and
> bricks"* — **half of that is already true and completely undefended (⑦), and the other half was
> never built at all (⑧).** So the round owes two different things: **`D2` keeps what is already right
> from breaking the day a person types, and `D6` builds the half that is missing.**

---

## ② WHAT THIS ROUND IS, IN ONE PARAGRAPH OF PLAIN ENGLISH

**Every person, job, project, room and society in the record gets a permanent identity — a row with an
id — and nothing else about them moves.** A member signs in as themselves. They write on the Wire and
it saves. Somebody else, in another browser, sees it, and it is still there after the server is
restarted. **Everything they name while writing — a person, a job, a project — is stored as the thing
itself rather than as the words they typed, and the database refuses to store a link that points at
nothing.**

**Why the identity rows come first, and it is the whole repair of revision 1.** A foreign key needs
something to point at. **Moving a whole entity — its attributes, its consumers, its 86 importing
files — is a round of its own.** Moving only its *identity* costs six thin tables seeded from the
arrays that already exist, touches no surface, and makes every reference real on day one. **And it
takes the one genuinely irreversible decision — the id scheme — once, now, instead of five times
later.** *Round 22 then does not create the members table. It adds columns to one that exists.*

---

## ③ WHAT THIS ROUND DOES NOT DO — named, so each absence is a decision and not an oversight

*(§LAW 3: nothing thins silently.)*

| not in this round | why | where it goes |
|---|---|---|
| **A member's attributes in the database** — name, bio, consent, standing | the identity row lands now; the attributes need the **86 files** that import the record directly to stop doing so | **round 22** |
| **Editing your profile** | needs the row above | **round 22** |
| **Four of the six composer acts** — `cut`, `quote`, `offer`, `verify` | ⛔ **every one of them changes the state of somebody else's work.** Making them real writes without a permission model lets any member stamp any job's approval | **round 23, WITH the permission model** |
| **Posting a brick · the DM** | a brick has a price, a deadline, acceptance criteria and a two-party escrow. It is not a text box | **round 23** |
| **Money of any kind** | he has not ruled whether Pantara **holds** money or only **records** it, and the schema differs | ⛔ **blocked on him.** Asked, unanswered |
| **A length ceiling on a post** | there is none in the product today and this round does not invent one — **but an open text box that reaches a database needs one before strangers reach it** | **round 24**, named here so it is a decision |
| **Anything reachable from the internet** | see §④ | **his call, and his hands** |
| ⚑ **THE STUDIO'S WRITES** — the five acts it offers, the Gantt's stored dates, the room it shows | **his instruction, 2026-09-22: *"Make sure for the backend pass the studio is assessed."*** It IS assessed — driven, `Studio.tsx` and its whole stack carry **0 `onAct` callbacks, 0 API routes, 0 server actions**, so all five acts render a "written" pill and change nothing. **Its reads are the most connected thing in the product; its writes are the least** | **round 23 (the acts) and round 25 (projects).** ⛔ **Named in this table so the assessment is on the record rather than assumed** |

> ⛔ **AND A SURFACE INSTRUCTION THAT IS NOT THIS ROUND'S AND MUST NOT BE LOST — HIS WORDS, 2026-09-22:**
> *"i want the functioanlity of the pantara workroom to be left alone, i had previously mentioned the
> workshop, which… should be merged into a new tab called **pantara studio** which is where all the
> stuff we were talking about gantt charts and the like were being discussed."*
>
> ✅ **THE WORKROOM RULING IS CLOSED: LEAVE IT ALONE.** *Open since round 19, asked three rounds
> running, and the answer is that the question was pointed at the wrong room.*
> ⛔ **AND THE REAL INSTRUCTION, WHICH THE DESK MIS-ROUTED ONCE ALREADY: the WORKSHOP and the STUDIO
> become ONE TAB CALLED PANTARA STUDIO** — the place you post a brick or a block **and** manage the
> project, with the Gantt in it. *Round twenty built the Workshop a front door and a floor and left it
> named "The Workshop" beside a separate `Studio.tsx` mounted on a project page. **Both halves exist and
> they were never joined.*** **It is a surface act, it is owed, and it is the first row of the next
> surface round — not a row here.**

---

## ④ ⛔ "PRODUCTION READY TO ONBOARD EXTERNAL USERS" — ANSWERED STRAIGHT

**His words:** *"i want the app to be production ready to onboard external users."*

**THE HONEST ANSWER: four rounds, not one — and every one of them is short.**

| round | what it is | ⚑ **could a stranger use it the day it lands?** |
|---|---|---|
| **21 — this one** | the spine: every thing has an id · one database · the app knows who is looking · the Wire saves · references are enforced | ⛔ **no** — sign-in has no credential, and nothing turns a visitor into a member |
| **22 — THE DOOR** | a stranger proves an email, **becomes a member**, and edits their own profile | **almost** — they can join and they can speak |
| **23 — THE ACTS** | posting a brick · the DM · the four composer acts that change work, with the permission model they need | **yes, for the whole core loop** |
| **24 — THE HARDENING** | rate limits, abuse, a post length ceiling, backups, data deletion, terms and privacy, secrets, and a staging environment that is not your laptop | ⚑ **yes, safely — and this is the round the word *production* actually names** |

**AND HE HAS ALREADY RULED ON THE SHAPE OF IT.** *"happy to go one feature at a time to ensure
everything is robust and nothing is missed."* ⚑ **That binds this brief in two places: every row below
is ONE thing that can be looked at on a screen and judged on its own, and no row's checker may be
satisfied by a later row's work.** *A round that can only be judged at the end is exactly the round he
has just refused.*

**⚑ AND ONE CORRECTION TO MY OWN MAP, FOUND BY A COLD READER.** I wrote that a stranger has no way to
become a member. **`/onboarding` is built — 80 lines, `force-dynamic`, linked from the front door in
four places, and it already asks the questions and computes which rooms the answers clear.** *What is
missing is only that nothing it collects becomes a member.* **Round 22 is therefore smaller than I
priced it: it is a write path behind a surface that exists.**

> # ⛔ **AND THE LINE THAT DOES NOT MOVE UNTIL ROUND TWENTY-FOUR:**
> # **THE BUILDER DEPLOYS NOTHING. YOU DEPLOY.**
> **Not because the work is not ready — because sign-in in round twenty-one has no credential, and a
> build that lets anybody be anybody is not a product with a login, it is an open door. The builder
> never pushes, never publishes, and never makes anything reachable outside the dev server.**

### ✅ AND THE DECISION THAT WAS BLOCKING IS RULED — BY HIM, 2026-09-22

**The question was: when a stranger signs up, do they walk into 65 invented members and 1,470 invented
jobs, an empty world, or a marked one?** *I recommended marked. He ruled otherwise and his ruling
stands.*

> **His words:** *"when someone is onboarded they should be able to see the simulated accounts there
> for the meantime and we can always remove them there is no rush in that regard."*

⚑ **RULED: THE SEEDED WORLD STAYS VISIBLE, AND REMOVING IT IS A LATER, UNHURRIED ACT.** **Round 22 is
unblocked.** *The cost is recorded once here under §LAW 3 and then not raised again: a real member
will see invented people beside real ones, and until they are marked or removed the record cannot be
cited as proof. **He has weighed that and chosen depth now over purity now**, and the removal path he
named — "we can always remove them" — is what keeps it reversible.*

**WHAT THE RULING BUYS THE BUILD, AND IT IS MORE THAN IT COSTS:** a new member's first screen is a
live market rather than an empty one, **and one real problem a cold reader found disappears with it** —
a member who follows nobody would have opened an empty Following lens onto consecutive house posts.
*With the seeded world present there is something there to follow.*

## ⑤ THE STACK — already argued, restated so the builder does not re-derive it

**From `arch/BACKEND.md`, which took sixteen agents and is not reopened by this brief:**

- **ONE package ships:** `@neondatabase/serverless` — Postgres over HTTP, because **35 of 36 routes are
  `force-dynamic`** and a connection per request against ordinary Postgres is the standard way this
  falls over.
- **ONE package never leaves the laptop:** `@electric-sql/pglite`, a dev dependency — Postgres compiled
  to WASM, in-process, stored in a folder. **There is no Docker, Podman, OrbStack or Colima on this
  machine** — I checked all four — so `npm run dev` must stay one command with zero daemons.
- **ZERO packages for migrations.** `~/pantara-next/lib/db/pg.ts` — **139 lines**, already written and
  already driven, one transaction per file, `schema_migrations` named to match Supabase's own so the
  two never fight. **Copying a file we wrote is not installing.**
- **ZERO packages for sessions.** A random opaque token in a table plus a cookie. No hand-rolled
  crypto — we are not making a stateless token, we have a database, which also buys instant revocation.
- **7 → 8 runtime dependencies.** That is the entire cost.

> ⛔ **AND A FINDING THAT IS NOT ABOUT PACKAGES, FOUND BY A COLD READER AND CONFIRMED BY ME.**
> **This round creates the repository's first local database directory and its first secret, and
> `.gitignore` covers neither.** It holds `.env*.local` and `.env.local` — ⚑ **a bare `.env` is not
> covered, and no data directory is.** **The ignore rules land in the same commit as the first
> migration, before any secret or data file exists to be caught by them.** *§FOUR-M: anything we write
> about a hazard gets checked for the hazard.*

> ⚑ **THE THREE DECISIONS THE ARCHITECTURE TOOK, WHICH `D1` SPENDS BECAUSE THEY ARE THE ONE-WAY
> DOORS:** ids are **UUIDv7**, with the handle and the brick code demoted to unique **labels** · the
> routing key is a **column**, never baked into an id · **money rows are append-only.** *This round
> writes no money, but it mints the first ids, and an id scheme chosen in round twenty-one is the id
> scheme of round two hundred.*

---

## ⛔ THE SOURCES — NOTHING IN THIS ROUND IS DESIGNED COLD

**His standing instruction, 2026-09-22, and his own note that he has given it many times:**
> *"for all new features and animations as we have done prior **only reffero design and motion.dev
> plus** and use those resources i have iterated this many time."*

⚑ **IT IS A GATE NOW, NOT A REMINDER: `node ~/pantara-promptdesk/check-sources.mjs` fails any open
brief that designs something and does not name its sources.** *It was built because two briefs
written on the day he said it — including a round whose whole subject is a NEW TAB — named refero
zero times.*

**BEFORE ANY DESIGN ACT IN THIS ROUND — a surface, a layout, a component, a state, a movement:**

| for | use | and specifically |
|---|---|---|
| **anything DRAWN** | ⛔ **refero** — the `refero-design` skill, and the MCP when it is live | **all three layers, not one.** *`styles` is visual direction and explicitly does NOT cover dashboards — a dense terminal sourced from styles alone is how this product came to read as generated. `screens` is the concrete pattern; `flows` is the journey.* |
| **anything that MOVES** | ⛔ **motion.dev and Motion+** — the `motion` skill, and `motion` / `motion-plus`, which are already dependencies | **search the codex before writing a line of animation.** Naming the npm package is not naming a source |

**AND THE RULE THAT MAKES IT MORE THAN A CITATION — LAW 5:** *the reference base is assembled
**first**, captured and decomposed to numbers, and the session's own ledger shows it.* ⚑ **A design
act with no reference base is INCOMPLETE — not wrong, incomplete — in the same sense a surface
without its screenshots is incomplete.**

> ⛔ **AND WHAT IS FORBIDDEN IS INVENTING FROM A BLANK PAGE, NEVER DEVIATING FROM THE REFERENCE.**
> *Where our own answer beats the reference, keep ours and say why. The rule is that there IS a
> reference, studied, before the drawing starts.*

---

## ⑥ THE ROWS

- [x] **D1 · EVERY THING IN THE RECORD GETS AN IDENTITY ROW — AND NOTHING ELSE MOVES**

  ✅ **CLOSED. There is a real Postgres in this tree and `npm run dev` is still one command with no
  daemon.** *`npm run walk` — now **fourteen** links — green with the database in it.*

  | | seeded | the row said |
  |---|---:|---:|
  | members | **65** | 65 |
  | jobs | **1,470** | 1,470 |
  | projects · ventures · societies · rooms | **24 · 14 · 9 · 27** | 24 · 14 · 9 · 27 |

  ✅ **AND NOT ONE ATTRIBUTE MOVED.** *Six tables, each `id` + `label`. None of the 86 files that
  import the record is touched, and every one of them still resolves a member by handle because the
  label column is still there and still unique.*

  ⚑ **THE MACHINERY WAS DRIVEN BEFORE THE RECORD, WHICH IS `§⓪`'S OWN LESSON** — *"I write against
  the RECORD and not against the MACHINERY THAT HOLDS IT… twice the measurements were perfect and
  twice the engineering was not."* **`arch/BACKEND.md` answered every question it raised:** PGlite in
  dev (*a folder, not a service — `docker`, `podman` and `orbstack` are none of them installed*),
  `@neondatabase/serverless` in production, and a migration runner **copied rather than installed**.
  ⛔ **RUNTIME DEPENDENCIES ARE STILL 7.** *PGlite is a `devDependency` and `next.config.ts` now
  carries `serverExternalPackages` so the bundler leaves it alone.*

  ⚑ **I NEARLY REFUTED A TRUE PREMISE.** *`arch/BACKEND.md` is not in this tree and my first read
  was `ls arch/` here, which returned nothing.* **The brief cites it with its full path at line 29 —
  `~/pantara-promptdesk/arch/BACKEND.md`, 166 lines — and `D1`'s shorthand is the same file.**
  *Round twenty's rule again, this time saving the document rather than the measurement: suspect the
  definition — including my own reading of where a path points.*

  **THREE ENGINEERING DECISIONS THE ROW DID NOT CONTAIN, TAKEN AND WRITTEN DOWN:**
  - ⛔ **UUIDv7 IS MINTED IN JAVASCRIPT.** *Postgres grows `uuidv7()` natively at 18 and
    `gen_random_uuid()` is v4, which is not time-ordered.* **Minting it in the seeder is the only
    answer that is identical on PGlite today and Neon later** — which is the point of the column
    being `uuid` rather than `text`. ⚑ *And its time component is `taxonomy.ts`'s `NOW`, not the wall
    clock: a time-ordered id whose order is the seeder's run time lies about the record it describes.*
  - ⛔ **`import "server-only"` IS REMOVED FROM THE COPY, AND REPLACED BY A CHECK.** *It is a package,
    it is not installed, and `BACKEND.md` prices this round at 7 → 8 with the one that ships being
    the Neon driver — a second to buy a lint spends the budget on the wrong thing.* ⚑ *It would also
    have blocked every gate: it resolves inside Next's bundler and throws under plain Node.*
    **`db-check` fails if any `"use client"` file imports the spine. A guard that runs beats an import
    that asserts.**
  - ⚑ **`.gitignore` NOW COVERS A BARE `.env` AND `.data/`** — *§⓪ flagged that `.env*.local` covers
    neither, and this round creates the repo's first of both.* **Driven: `git check-ignore .data` ✓.**

  ✅ **THE CHECKER COUNTS BOTH DIRECTIONS AND SAYS WHY:** *every entity has exactly one row **and**
  every row has exactly one entity* — **a single `count(*) = 65` passes with one member missing and
  one member twice.** *It also asserts every id matches the UUIDv7 layout, which is `BACKEND.md`'s
  only one-way door.*
  ⛔ **DRIVEN TO FAIL FIRST, BOTH INJURIES NAMED SPECIFICALLY:**
  `⛔ members: 1 in the record with NO identity row — pantara` ·
  `⛔ rooms: 1 identity row(s) naming nothing in the record — __selftest_orphan` · **exit 0 only
  because both were named.**
  ✅ **And the seeder is safe to run twice — a second run reports `(unchanged)` on all six tables**,
  because the upsert is on the LABEL: *an id that changed between runs would silently re-point every
  foreign key written against it.*

  > ⚑ **AND THE SELFTEST CARRIES ITS OWN EXPIRY, BECAUSE IT STOPS BEING SAFE IN `D3`.** *It deletes a
  > member and the restore mints a NEW id. Harmless today because nothing points at one yet — **`D3`
  > writes the first foreign key at `members(id)`**, and from that commit the injury must delete
  > something nothing references or the database will refuse it.* **A selftest that stops being safe
  > without saying so is the fault this row warns about, committed by the row's own checker.**

  **THE END.** Every member, job, project, venture, society and room in the record has a permanent id
  in the database and its existing name beside it. **Not one attribute moves, not one surface changes,
  and not one of the 86 files that import the record is touched.**

  **⛔ WHY THIS ROW EXISTS AT ALL, AND IT IS THE REPAIR OF REVISION 1.** Revision 1 put only posts in
  the database and then ordered foreign keys on everything. **A foreign key needs a table to point at.**
  Of the 4,629 references I walked, **33 had both ends inside what that round created.** The choice was
  to shrink the guarantee to almost nothing, or to migrate the entire record in round one — *which §③
  itself calls the largest possible first migration.* **This row is the third answer: move the
  IDENTITY of everything and the ATTRIBUTES of nothing.**

  **WHAT THAT IS, CONCRETELY.** One thin table per entity kind — **id, and the label it is known by
  today** (`ines`, `PR-0346`, a project's code, a society's slug). Seeded from the arrays that already
  exist, in one migration, safe to run twice. **The label carries a uniqueness constraint, because it
  is what every existing file still looks things up by.**

  | | rows on day one |
  |---|---:|
  | members | 65 |
  | jobs | 1,470 |
  | projects · ventures · societies · rooms | 24 · 14 · 9 · 27 |

  **AND IT TAKES THE IRREVERSIBLE DECISION ONCE.** `arch/BACKEND.md` rules **UUIDv7**, with the handle
  and the code demoted to labels. **I checked and this is not a rename of something that exists:
  `Member` has no id field and `Brick` has no id field — they are keyed by `handle` and `code` today.**
  So the ids are minted here or they are minted five separate times later, in five rounds, against a
  record that by then has real members in it.

  **⛔ AND THE CLAUSE THAT KEEPS THIS ROW HONEST — BOTH KEYS COEXIST, DELIBERATELY.** The 86 files that
  resolve a member by handle keep working, untouched, because the label column is still there and still
  unique. **New columns written from this round on point at the id.** *Revision 1 said "a reference must
  point at the id, never at the label" while the row above it said posts reference a member by handle —
  two sentences in one brief that cannot both be obeyed. The rule is now scoped: **new references point
  at ids; existing lookups keep their labels until their own round moves them.***

  **THE CHECKER.** Every entity in the generated record has exactly one identity row and every identity
  row has exactly one entity — **counted in both directions, because a count in one direction cannot
  see a duplicate.** Then `npm run walk`. **Driven to fail first** by deleting one row and by inserting
  a duplicate label, and asserting each is named specifically.

- [x] **D2 · EVERY REFERENCE THAT CAN BE A FOREIGN KEY IS ONE, AND EVERY REFERENCE THAT CANNOT IS NAMED** ⚑ *his words: "all data and backend to be interoprable with each features"*

  ✅ **CLOSED. `scripts/refs.mjs` + `notes/references.tsv` — a file a reader can check, whose total is
  re-derived in the same run.** *`npm run walk` is fifteen links now.*

  > # ⛔ **THE ROW'S FIRST JOB WAS TO FINISH THE COUNT AND NOT TRUST ITS OWN. THE COLD READER WAS RIGHT AND THE TOTAL IS 20,983, NOT 4,629.**
  > *The row walked **15** kinds; `src/lib/types.ts` carries **73 candidate reference fields across 41
  > interfaces**, and resolving them gives **36 real kinds**.*
  > ⛔ **THE GAP IS ALMOST ENTIRELY MONEY AND APPROVALS, WHICH THE ORIGINAL WALK NEVER TOUCHED:**
  > *`SettlementRow` — brick, from, to — is **3,417 × 3 = 10,251**, and `Approval` — brick, handle —
  > is **2,512 × 2 = 5,024**. **15,275 of the 16,354 missing references are those two tables.***
  > ⚑ **And the row said so honestly in advance rather than being caught: *"a cold reader puts the
  > record's real total far higher… I could not reproduce that and I am not asserting it either
  > way."*** **Reproduced. Now asserted, with its population attached.**

  ✅ **AND THE OTHER HALF OF THAT READER'S CLAIM IS REFUTED: NOT ONE OF THE 20,983 IS BROKEN.**
  *Driven across all 36 kinds, resolved against the collection each names.* ⛔ **`0`.**

  ✅ **`CONSTRAINED THIS ROUND` IS EXACTLY 1,333 — the row's own figure, confirmed rather than
  assumed.** *`DEFERRED` 19,385 · `COMPUTED` 265 · and every kind carries a class and an owning
  row-or-round.*

  ⚑ **FOUR KINDS RESOLVE `0 of 0` AND ARE REPORTED AS `UNUSED`, NOT AS PASSING** — *`Post.venture`,
  `Post.person`, `Venture.society`, `Thread.brick`.* **An empty result is a hypothesis; so is a clean
  one**, and two of those four are `S21b`, which the seam audit found and this walk confirms.

  ✅ **`PROSE` CONFIRMED EXACTLY: 18 posts write a job's code into the sentence, and 4 carry no
  reference.** *The row's own correction of revision 1 — which presented two overlapping sets as
  disjoint — holds: the genuinely unlinkable case is four.*

  ⛔ **AND THE ASSERTION THAT EXISTS BECAUSE THIS ROW ALREADY FAILED WITHOUT IT — ROUTING IS NOT
  DELIVERY — IS BUILT AND IT FIRES.** *For every kind routed to another row, that row's own text in
  `BRIEF-21.md` is searched for the claim.* **Driven to fail by stripping `D7`'s claims:
  `⛔ D7: 1 kind(s) routed to it and its text claims no key — routing is not delivery`, exit 1.**

  ✅ **THREE FAIL-DRIVES, ALL THREE NAMED:** *a kind in two classes → `Post.author: appears twice — in
  CONSTRAINED and DEFERRED` · one member removed from the target set → **13 broken on `Post.author`,
  4 on `Message.author`, 1 on `Society.owner`** · and the routing drive above.*

  ⚑ **AND THE ROW DOES NOT BUILD THE KEYS, WHICH IS ITS OWN THIRD CORRECTION HONOURED.** *All 1,333
  live in tables `D3` and `D7` create, so at this position the database holds zero rows that could
  carry one.* **`§④` — no row's checker may be satisfied by a later row's work — and this row's
  checker now runs entirely at its own position.**

  **THE END.** ⛔ **Every cross-entity reference in the product is enumerated, put in exactly one of
  four classes, and routed to the row or round that constrains it** — a file on disk that a reader can
  check, whose total equals the walk. **This row builds the map and the ruling. It does not build the
  keys**, because the tables they sit on do not exist yet.

  > # ⛔ **AND THAT IS THE THIRD CORRECTION TO THIS ROW, WHICH HAS NOW OVER-PROMISED THREE TIMES.**
  > Revision 1 ordered foreign keys on **4,629** references when **33** were buildable. Revision 2 made
  > it **1,333** and left the sentence at 4,629. ⛔ **Revision 3's 1,333 was still wrong, and by the
  > widest margin yet: ALL 1,333 of them live in tables `D3` and `D7` create — so at the moment this row
  > closes the database holds ZERO rows that could carry a foreign key, and BOTH of its fail-drives were
  > unrunnable.**
  >
  > ⚑ **THE BRIEF'S OWN RULE CAUGHT IT — `§④`: *"no row's checker may be satisfied by a later row's
  > work."*** *`D2` was the pure violation of the one rule the founder set for this round, written into
  > the same file, four hundred lines above.* **The keys move to the rows that create their tables:
  > post references into `D3`, the like join into `D7`. What stays here is everything that is genuinely
  > buildable at this position — and it is the hard half.**

  ⛔ **AND THAT SCOPE IS A CORRECTION, NOT A HEDGE — IT IS THE SECOND TIME THIS ROW HAS OVER-PROMISED.**
  Revision 1 ordered foreign keys on 4,629 references when **33** had both ends in a table the round
  created. Revision 2's identity rows moved that to **1,333** and *left the promise at 4,629*. **The
  number moved and the sentence did not.** *§FOUR-U: a measurement without its population is not a
  measurement, and this row wrote its own population twice and read neither.*

  **⛔ THE DRIVE, WITH ITS POPULATION ATTACHED.** I walked fifteen kinds of cross-reference and resolved
  every one against the thing it names:

  | what points at what | references | broken |
  |---|---:|---:|
  | a job names who issued it · who holds it | 1,470 · 1,377 | 0 |
  | a like names a member | 1,086 | 0 |
  | a room names its members | 265 | 0 |
  | a post names its author · a message names its author | 149 · 148 | 0 |
  | **a post names a job · a project** | **46 · 11** | 0 |
  | a post names the post it answers | 33 | 0 |
  | **a message names a job · a project** | **11 · 12** | 0 |
  | a room names a venture · a project · a society | 5 · 4 · 4 | 0 |
  | a post names the society it is addressed to | 8 | 0 |
  | ⚑ **TOTAL, OF THE FIFTEEN KINDS I WALKED** | **4,629** | **0** |

  > # **NOT ONE OF THOSE 4,629 IS BROKEN — AND NOTHING WHATSOEVER IS PROTECTING THAT.**
  > ⚑ **1,333 of them get a real guard this round. The other ~3,296 keep exactly the protection they
  > have today, which is none — and that is FINE, because nothing writes them this round either.**
  > *The hole opens where a HUMAN writes, and this round is the only place a human writes.*
  > **One generator wrote all of them, and a generator does not make typos.** The day a human types,
  > the only thing that has ever kept this product coherent stops being involved. **So what he is
  > asking for is not something to build. It is something to KEEP** — and the way you keep it is that
  > the database refuses the row.

  **⛔ THE FIRST JOB OF THIS ROW IS TO FINISH THE COUNT, NOT TO TRUST MINE.** Fifteen kinds is not all
  of them — a cold reader puts the record's real total far higher and reports that some references do
  not resolve. **I could not reproduce that and I am not asserting it either way.** **So the row opens
  by enumerating every cross-entity reference field in `src/lib/types.ts` and resolving all of them,
  and the count it reports is its own.** *An empty result is a hypothesis; so is a clean one.*

  **⛔ WHAT IS ACTUALLY CONSTRAINED THIS ROUND — 1,333 OF 4,629, AND THE SPLIT IS THE ROW'S FIRST
  DELIVERABLE.** A foreign key needs the **referencing** row in the database, not only the thing it
  points at. `D1` gives every entity an identity row and deliberately moves no attributes — so a job's
  `issuer`, a room's `venture`, a message's `author` are columns on rows that are still generated.

  | | references | constrained this round |
  |---|---:|---|
  | a post names its author · its job · its project · its parent · its audience | 149 · 46 · 11 · 33 · 8 | ✅ **yes** — `D3` creates posts |
  | a like names a member and a post | 1,086 | ✅ **yes** — ⚑ **table in `D3`, keys and uniqueness in `D7`** |
  | ⛔ **a job names who issued it · who holds it** | ⛔ **1,470 · 1,377** | **round 23** — 2,847 references, **61.5% of the whole walk**, and the largest single block |
  | a message names its author · its job · its project | 148 · 11 · 12 | **round 23** — the DM round |
  | a room names its venture · project · society | 5 · 4 · 4 | **round 23** |
  | a room names its members | 265 | **split** — the venture rooms are COMPUTED and can never be a key; the rest are round 23 |
  | ⚑ **CONSTRAINED NOW** | ⛔ **1,333** | |

  **THE FOUR CLASSES, AND EVERY REFERENCE LANDS IN EXACTLY ONE.**

  1. **STORED AND CONSTRAINED NOW — it becomes a foreign key this round.** A post's author, a post's
     job, a like's member. ⚑ *Revision 2 gave "a message's project" as the worked example here and
     there is no messages table in this round — the example was an instruction to build one.*
  2. ⛔ **DEFERRED — the reference is real and stored, and its OWNING table arrives in a later round.**
     **~3,296 of the 4,629.** *This class exists because without it a builder must either invent the
     tables `D1` forbids, or silently deliver a third of the guarantee the row's title claims.* **Each
     one is listed with the round that constrains it. None is lost.**
  3. ⚑ **COMPUTED — it cannot be a foreign key and must not pretend to be, in any round.** `types.ts:486` says of a
     room's membership: *"for venture rooms this is computed, not stored."* **A derived set has no row
     to constrain.** These are named, listed, and checked by the same gate as a *consistency* assertion
     rather than a constraint.
  4. ⛔ **PROSE — it is not a reference at all, and this is his complaint in the record today.**
     **18 posts write a job's code into the sentence as plain text. 14 of them also carry the proper
     reference, so the genuinely unlinkable case is 4.** *Four is a small number and it is the right
     number, and revision 1 said eighteen because it presented two overlapping sets as disjoint.* **The
     4 cannot be clicked, will not follow a rename, and nothing knows they exist.** They are the shape
     to design against, not to repair.

  **AND ONE QUESTION THE ROW MUST ANSWER RATHER THAN ASSUME.** A foreign key answers *does this thing
  exist*. It does not answer *may this viewer see it*. **Revision 1 wrote "a message naming a project
  nobody can see is not written", which quietly promised both from one mechanism.** *Existence is this
  row. Visibility is the consent model, it is already in the record as `Consent`, and it is named here
  as NOT solved by a foreign key.*

  **THE CHECKER — and every part of it runs at THIS row's position, which is the whole point of the
  correction above.** The enumeration is a file: **its total equals the walk re-derived in the same
  run**, every reference kind carries a class and an owning row-or-round, and **no kind is in two
  classes or in none.** ⚑ **Driven to fail first** by deleting one kind from the file and asserting the
  total stops matching, and by putting one kind in two classes and asserting it is named.

  ⛔ **AND ONE ASSERTION THAT EXISTS ONLY BECAUSE THIS ROW ALREADY FAILED WITHOUT IT: THE OWNING ROW
  MUST CLAIM THE WORK.** For every kind routed to another row, **that row's own text is searched for
  the claim, and a key routed to a row which does not claim it is NAMED.** *Routing is not delivery.
  Checking that a destination was written down, without checking the destination received anything,
  is the exact fault this gate is for.* **Driven to fail first** by deleting one receiving paragraph
  and asserting the gate names that row.

  ⛔ **AND THE TWO FAIL-DRIVES MOVE WITH THEIR KEYS, BECAUSE THEY CANNOT RUN HERE:**
  - **into `D3`** — *insert a post naming a job that does not exist; assert **the database** refuses
    it, not the application.*
  - **into `D7`** — *delete an identity row that a like points at; assert the constraint names it.*

  **THE REFERENTIAL ACTION IS RULED HERE AND SPENT THERE.** The product already says on screen that a
  member's rows are never deleted, **so a cascade would contradict the product** — the ruling is this
  row's, the enforcement is `D3`'s and `D7`'s.

- [x] **D3 · THE WIRE'S POSTS ARE ROWS, AND THE PAGE DOES NOT CHANGE**

  ✅ **CLOSED. `/wire` reads a database. 149 posts and 1,086 like pairs in the table, 42 posts on the
  page, and it looks the same.** *`npm run walk` is **sixteen** links.*

  ✅ **THE CONSUMER COUNT IS CONFIRMED AND IT IS THREE, NOT SIX** — `atlas.ts`, `wire.ts`,
  `overlay.ts`. *The other two of that six are `house.ts:755`'s `export const POSTS: StepKind[]`, an
  unrelated array.* **The row that warns against reading a name instead of a thing was written by
  reading a name instead of a thing, and it said so.**
  ⚑ **AND THE FIELD AUDIT: 16 of 18 declared `Post` fields carry data; `venture` and `person` carry
  none** — which is `S21b`, found by the seam audit and confirmed twice more by `D2`'s walk.

  ⛔ **EVERY COLUMN HOLDS AN ID, WHICH IS `S21a`'s REPAIR SHIPPED RATHER THAN WRITTEN.** *`author`,
  `brick`, `block`, `venture`, `person`, `parent` and `society` are all `uuid ... references X(id)`.*
  ⚑ **AND `everyone` TURNED OUT TO BE THE INTERESTING ONE: it is a SENTINEL, not a society**, so it
  cannot live in a uuid column — the society moves to its own nullable key and the sentinel becomes
  *the absence of one*, which is what it always meant.

  ✅ **THE EXIT CONDITION IS THE STRENGTHENED ONE AND BOTH HALVES RUN:**
  *① **2,235 field comparisons** across 15 fields × 149 posts, ids resolved back to labels — clean.*
  *② **the stored value is not the label**: read raw, every `posts.author` is a uuid and none is any
  member's handle.* ⛔ **The second cannot be satisfied by the fault the first misses, which was the
  whole of `S21a`.**
  ✅ **③ AND `D2`'S ROUTED FAIL-DRIVE RUNS HERE, WHERE ITS TABLE EXISTS: a post naming a job that
  does not exist is refused by the DATABASE, not by the application.**

  ⛔ **DRIVEN TO FAIL: every post by `amara` re-pointed at `anand`.** *`⛔ p89.author: array "amara" ·
  table "anand"` — and two more, named individually.*

  ⚑ **THE DRIFT GATE IS UNMOVED AT `b14dc49016f7cef3`, AND IT WAS NOT RE-BLESSED.** *This row copies
  the generated array into a table; it does not change the array.* **A gate that turns green by
  being re-blessed has been switched off, not satisfied** — this one simply did not move.

  ✅ **AND THE PAGE DOES NOT CHANGE, WHICH COST ONE DESIGN DECISION.** *Five `wire.ts` functions read
  the module-level `POSTS`; each now TAKES its rows, defaulting to that same array.* **That is
  `lib/acts.ts`'s idiom already, and it is `BACKEND.md` §③ Stage 2's observation one type over —
  *"those functions already accept a subject and only the default is wrong."*** *The day the default
  is deleted is the day the seam closes, and that is Stage 3, not this round.*
  ⚑ **AND `/wire` FALLS BACK TO THE GENERATED ARRAY RATHER THAN FAILING, NAMED AND NOT SILENT** —
  *one surface reads a database that 35 other routes do not, and a Wire that 500s because a migration
  has not run would make the database a liability before it is an asset.*

  > ⚑ **AND THE SPINE'S OWN WARNING CAUGHT ME MID-ROW.** *Two node processes booting PGlite against
  > the same `.data/pantara` folder hung for ten minutes.* **`src/lib/db/pg.ts`'s comment documents
  > exactly this — *"the process opens a SECOND PGlite against the SAME folder"* — and the fix was to
  > do the work in one boot.** *A file whose comments carry what it cost to get right paid for itself
  > the first day it was in this tree.*

  **THE END.** The posts on the Wire come out of a table instead of an array, `npm run dev` is still
  one command with no daemon, and the Wire reads the same as it does today.

  **WHAT IS MOVING — counted by importing the record through the repo's own loader, not by grepping.**

  | | |
  |---|---:|
  | posts | **149** |
  | of which `say` / `quote` / `ask` / `cut` / `offer` / `verify` | 103 · 17 · 15 · 8 · 4 · 2 |
  | posts that are replies — they carry a `parent` | **33** |
  | posts the institution wrote | 13 |
  | posts carrying a chart · a deferred half | 7 · 16 |
  | ⚑ **likes, as pairs of member-and-post** | ⛔ **1,086** |

  **⛔ THE TRAP, AND THE NUMBER THAT SETTLES IT.** `Post.likes` is `string[]` — the handles of the
  people who liked it — **1,086 pairs today.** **That is a join table, not a column**, and storing it
  as JSON is the decision that makes `D7` a rewrite instead of an insert. ⚑ **THIS ROW CREATES THE
  LIKES JOIN AND SEEDS ITS 1,086 PAIRS, AND THE REASON IS THIS ROW'S OWN EXIT CONDITION.** Its checker
  compares the feed from the table against the feed from the array **field for field** — and
  `post.likes` is a REQUIRED field that drives three rendered things: `liked`, the visible tally, and
  every reply row's count. ⛔ **So this row cannot go green without the like data already in the
  database.** **`D7` adds the `(member, post)` uniqueness, the two foreign keys and the write path.**
  *Creation here, constraint there, and neither row may claim the other's half.*

  > ⛔ **AND THAT IS THE SECOND TIME THIS ROUND'S OWN RULE CAUGHT ME — §④, *"no row's checker may be
  > satisfied by a later row's work."*** *Revision 4 rewrote `D2` to obey it and then relocated the
  > violation into this row: it ordered the seeding of 1,086 rows into a table two sentences said `D7`
  > created.* **A move is not finished when the sender is updated. It is finished when the receiver
  > is.**

  ⛔ **AND THIS ROW NOW CARRIES `D2`'S POST FOREIGN KEYS, because this is the row that creates the table
  they sit on.** **247 references** — a post's author, its job, its project, the post it answers, the
  society it is addressed to — become real constraints here. **Plus `D2`'s first fail-drive, which
  could not run there: insert a post naming a job that does not exist, and assert the DATABASE refuses
  it rather than the application.**

  **⚑ AND A CORRECTION TO REVISION 1 THAT IS THE BRIEF COMMITTING ITS OWN WARNED-AGAINST FAULT.**
  Revision 1 said *"six files read `POSTS`"*, from a `grep`. **Two of the six are a name collision —
  `house.ts` exports its own unrelated `POSTS`.** *The row that warns against reading a name instead of
  a thing was written by reading a name instead of a thing.* **The row's first act is to enumerate the
  real consumers and their fields, and to state which `Post` fields actually carry data** — revision 1
  listed two that hold nothing and omitted four that do.

  > # ⛔ **WHAT THESE COLUMNS HOLD — WRITTEN IN BECAUSE `S21a` FOUND IT MISSING, AND THE REPRODUCE COMMAND CONFIRMED IT.**
  > *Driven: `id`, `label` and `uuid` appear **0 times** in this row's fifty-two lines against **18**
  > file-wide — so the pattern can match and its absence is a finding rather than an empty result.*
  > **`D1` rules *"new columns written from this round on point at the id"*, and this is the round's
  > first new table, so:**
  >
  > | column | holds | pointing at |
  > |---|---|---|
  > | `posts.author` | ⛔ **the member's id** — *never the handle, whatever the generated array holds* | `members(id)` |
  > | `posts.brick` · `posts.block` | the job's id · the project's id | `jobs(id)` · `projects(id)` |
  > | `posts.parent` | the post's id | `posts(id)` |
  > | `posts.audience` | the society's id, **or the literal `everyone`** — *a sentinel is not a reference and gets no key* | `societies(id)` |
  > | `posts.venture` · `posts.person` | the venture's id · the member's id — ⛔ **`S21b`, and it undercounted: there are TWO** | `ventures(id)` · `members(id)` |
  > | the likes join | ⛔ **`(member id, post id)`** — *the array's `string[]` of handles is the thing being migrated away from, not the shape to copy* | both |
  >
  > ⚑ **AND `Post.venture` AND `Post.person` ARE USED 0 TIMES IN THE RECORD, WHICH IS WHY BOTH WERE
  > MISSED.** *`types.ts:458` and `:459` declare them; `D2` enumerates fifteen reference kinds and
  > neither is among them.* **A column that is empty now is the cheapest possible thing to get
  > permanently wrong**, and it is on the one table this round creates — so both get their column and
  > their key here, where it costs nothing, rather than in the round that first writes to them.

  > ⛔ **AND THE EXIT CONDITION IS STRENGTHENED, BECAUSE `S21a`'S SHARPEST HALF IS THAT THE OLD ONE
  > PASSES ON THE WRONG ANSWER.** *A field-for-field comparison against the generated array succeeds
  > trivially if the columns store handles, because the array's `author` IS a handle — and
  > `REFERENCES members(label)` is legal Postgres, so "it has a foreign key" does not disambiguate
  > it either.*
  > **SO THE COMPARISON RESOLVES IDS BACK TO LABELS BEFORE COMPARING, AND ASSERTS SEPARATELY THAT
  > THE STORED VALUE IS NOT THE LABEL.** *Two assertions, because one of them can be satisfied by
  > the fault.* ⚑ **Driven to fail first BOTH ways: store a handle in `author` and watch the
  > not-the-label assertion fire; change one body and watch the field-for-field comparison name that
  > row.**

  **THE CHECKER.** `npm run walk` — twelve gates — green against a reset-and-reseeded database. **Plus
  one assertion before anything is believed: the feed rendered from the table and the feed rendered
  from the array compared post-for-post and field-for-field, DRIVEN TO FAIL first** by changing one
  field in one row and watching it name that row. ⚑ **And the row must handle the record's own drift
  gate**, which hashes the posts it is about to stop owning — *a gate that turns green by being
  re-blessed has been switched off, not satisfied.*

- [x] **D4 · THE PRODUCT KNOWS WHO IS LOOKING — AND SAYS OUT LOUD THAT THE RECORD STILL HAS ONE PROTAGONIST**

  ✅ **CLOSED. `npm run walk` — SEVENTEEN links — green signed in.** *Two browsers are two members;
  a request with no session reaches the front door; signing out deletes the row.*

  ✅ **`npm run viewer` IS THE CHECKER AND IT IS THE NON-COSMETIC ONE:**
  `ines → /record/ines · Ines Okonkwo-Barreto` · `bea → /record/bea · Bea Whitmore` — *two contexts,
  the same route, the same second, each reading its own SUBJECT-MATTER.*
  ⛔ **IT FOUND THE LEAK THE ROW NAMED, BEFORE I FIXED IT: `⛔ both contexts landed on /record/ines —
  the viewer is not request-scoped`.** *`src/app/record/page.tsx` was six lines and the one route of
  36 that was not `force-dynamic` — a statically-built `redirect(/record/${ME})`.* **The rail already
  showed two different names, which is exactly the cosmetic pass this gate exists to refuse.**
  ✅ *Driven to fail: both contexts pinned to one member → `✓ the gate named the collision`.*

  ✅ **THE NEGATIVE TEST, BOTH WAYS:** *cookieless → the front door from **6 of 6** closed routes;
  cookieless → **200 on 3 of 3** public routes.* ⛔ **And the public set is one list in one file** —
  `lib/public.ts` — *because a per-route decision is how a public set becomes an accident.*
  ⚑ **The row was right that without it this breaks the front door: `/onboarding` is `force-dynamic`
  and all four links to it are on `/welcome`.**

  ✅ **AND D4'S OWN EXIT CONDITION IS MET: `job` is green signed in and RED cookieless, by name** —
  *`⛔ 107 findings · / @1440 declared "Browse the market", rendered "Get started →"`.* **Every route
  reporting the front door's own primary is the rule working, and a gate suite that passed both ways
  would not be testing it.**

  > # ⛔ **THE GATES' SESSION WAS A CORRECTION I WAS FORCED INTO, AND THE FORCED ANSWER IS THE BETTER ONE.**
  > *The first version minted the row directly — `open(handle)` from a node script. **It hung.**
  > PGlite is single-writer per folder and the dev server already holds `.data/pantara`.* **The spine's
  > comment documents the two-boot hazard; this is its other face — not two boots in one process, but
  > two processes on one folder.**
  > ✅ **So a gate signs in the way a person does: it opens `/enter`, presses a member, and keeps the
  > cookie the product gave it.** *Once per run, reused across contexts.* ⛔ **The brief's alternative
  > — "a viewer the resolver honours only when the environment is not production" — stays refused:
  > that is a door shut by a convention, and a convention is what gets shipped.**

  ⚑ **THREE THINGS THE GATES CAUGHT THAT I WOULD NOT HAVE:**
  - ⛔ **The middleware 500'd on `node:fs`.** *It imported `COOKIE` from the session module, which
    imports the spine.* **My own comment two lines above the import said middleware runs where PGlite
    cannot go, and the import reached it anyway.** *The cookie name now lives in `lib/public.ts`,
    which imports nothing — that is what makes it safe to read from the edge.*
  - ⛔ **Round nineteen's derived-screen gate noticed `/record` CHANGED CHARACTER.** *Its redirect
    detector was `redirect(` AND no `export default async` AND under 900 characters — and `D4` made
    the file async, dynamic and commented, so it stopped being seen.* **A detector keyed to a file's
    SHAPE breaks when the shape changes for an unrelated reason.** *It reads the body now.*
  - ⛔ **`at-rest` reported `/ shows "£38.3k", record says "38.4k"` INSIDE `walk` and clean
    standalone.** *Round twenty replaced a flat wait with boundary waits and kept 1400ms for the
    count-ups; under the chain's load that is not enough.* **A settle that is right alone and wrong
    under load is the same guess with a better number** — it polls every `[data-figure]` until two
    consecutive reads match.

  ⛔ **AND THE BOUNDARY IS ON SCREEN, WHICH IS THE ROW'S REAL DELIVERABLE.** *`/enter` says it before
  the choice rather than after:* **"`ME` is not a label — it is the key the seeded record is generated
  from… signing in as anybody but ines shows you ines's record with your name on it."** *A product
  that discloses its own incompleteness is the deliverable; one that hides it is a lie with a session
  table.* ⚑ *And the protagonist is the one of 65 wearing the brand — the boundary restated as a
  control rather than said twice in prose.*

  **THE END.** Who the viewer is comes from their own request. Two browsers on one machine can be two
  different members at the same time. **Log out** logs you out. **And where a surface is still
  generated around one protagonist, it says so instead of quietly showing one member another member's
  life.**

  **⛔ THE FACT REVISION 1 MISSED, AND IT IS THE MOST IMPORTANT ONE IN THIS BRIEF.** I wrote *"`export
  const ME` no longer exists"* as though it were a label. **It is a key the record is generated from.**
  `content.ts` uses it to decide **which rooms you are in** (`parties = [ME, otherHandle]`), **which
  requests are addressed to you** (`to: ME`), **which jobs are yours to hand on, call in or verify**
  (`b.holder === ME`, `b.issuer === ME`), **which contract you are party to**, and **who appears in the
  meeting tables.** It is referenced **306 times** across the app.

  > # ⚑ **SO SIGNING IN AS A SECOND MEMBER DOES NOT SHOW THEM THEIR OWN RECORD. IT SHOWS THEM INES'S
  > # RECORD WITH THEIR NAME ON THE RAIL.**
  > **That is not a defect this round can fix — the record is generated, and generating a second life
  > for a second member is not a session change.** **It is a boundary, and the round's job is to make
  > it TRUE ON SCREEN rather than to hide it.** *A product that discloses its own incompleteness is the
  > deliverable.*

  **WHAT SIGNING IN IS, IN THIS ROUND.** The door lists the members who exist and you choose one. A row
  in `sessions` — a random opaque token, the member's id, when it was made, when it expires — and the
  token in an httpOnly, SameSite cookie. **One server-side function answers *who is this request*, and
  every surface that needs the viewer asks it.** Signing out deletes the row, not just the cookie.

  **⛔ AND THE STATE THIS ROUND INVENTS AND REVISION 1 NEVER NAMED: NOT SIGNED IN.** It does not exist
  today — every request is Ines. **The ruling, so the builder does not have to invent one: every route
  requires a session, and a request without one goes to the front door — EXCEPT the closed set of
  routes a person who is not yet anybody must be able to reach.** *One rule and one list, in one file
  the resolver reads. **Never a per-route judgement.***

  > # ⛔ **AND THE LIST IS NOT A DETAIL — WITHOUT IT THIS ROW BREAKS THE FRONT DOOR ON THE DAY IT LANDS.**
  > **"No exceptions" was my own words and it is wrong.** ⚑ **DRIVEN: `/onboarding` is a route, it is
  > `force-dynamic`, and ALL FOUR links to it are on the front door** — `welcome/page.tsx:194` and
  > `:497`, `Canvas.tsx:152` and `:313`, and `Canvas` is mounted only on `welcome`. **So a signed-out
  > visitor clicks *Join*, `/onboarding` finds no session, and this rule sends them back to the page
  > they just left.** *A visible, reachable product defect, shipped by the row that was meant to make
  > the product safe, a whole round before anyone would have looked for it.*
  >
  > **THE PUBLIC SET, STATED SO THE BUILDER DOES NOT HAVE TO JUDGE:** the front door · the join funnel ·
  > the sign-in act · the handle-availability check. ⛔ **Nothing else, and it lives in ONE file the
  > resolver reads** — *a per-route decision is how a public set becomes an accident.*
  >
  > ⚑ **AND THE NEGATIVE TEST IS REWRITTEN IN THE SAME BREATH, BECAUSE A RULE THAT ONLY FAILS ONE WAY
  > IS UNTESTED:** a cookieless request reaches the front door from every route **except** that set,
  > **and reaches every member of that set with a 200.** *Driven both ways.*

  > # ⛔ **AND THAT RULING BREAKS EVERY GATE IN THIS REPOSITORY THE MOMENT IT LANDS, SO IT SHIPS WITH ITS OWN REPAIR.**
  > **DRIVEN: nine scripts open a browser context and NOT ONE of them carries a cookie** — `walk.mjs:65`
  > and `job.mjs:480` are a bare `browser.newContext()`; `at-rest.mjs:70` and six others pass a viewport
  > and nothing else. **`grep -rl "storageState\|addCookies" scripts/*.mjs` returns ZERO.**
  >
  > **So on the day "every route requires a session" is true, every gate redirects to the front door and
  > measures THAT** — and it would read as a product fault rather than a harness one. ⚑ **`D5` and `D7`
  > both require `npm run walk` green and both land after this row, so their exit condition would be
  > unreachable through no fault of their own.**
  >
  > **THE GATES GET A SESSION, IN THIS ROW, NOT A LATER ONE:** a seeded session row the harness holds,
  > carried as a cookie — or a viewer the resolver honours **only when the environment is not
  > production**, which is a door that must be shut by a check rather than by a convention.

  **⚑ AND THE ROUTE THAT LEAKS, WITH THE MECHANISM CORRECTED.** Revision 1 called
  `src/app/record/page.tsx` *"the member's own record"* and it is **a six-line redirect to
  `/record/${ME}`** — and it is **the one route of 36 that is not `force-dynamic`. The conclusion was
  right and the reasoning was wrong: a statically-built redirect sends every member to Ines's record.**

  **THE REAL SIZE OF THIS ROW, FROM A COLD READER AND NOT FROM ME.** The viewer has to be threaded
  through the surfaces that use it. **The row is not finished when the rail shows the right name** —
  that is the cosmetic version, and the checker below exists to refuse it.

  **THE CHECKER.** Two independent browser contexts, signed in as two different members, loading the
  same route in the same second, **each reading its own name AND its own subject-matter**, not just its
  own name in the rail. **Driven to fail first** by pinning the viewer to a constant and watching the
  check name the collision. **Plus one negative test: a request with no session reaches the front door
  from every route.** ⚑ **And the round's gate suite must be green with a new route in the tree** — a
  cold reader reports the screen registry exits non-zero on any page it has not been told about.

  ⛔ **AND THE ROW DOES NOT CLOSE UNTIL `npm run walk` IS GREEN FROM A SIGNED-IN CONTEXT, DRIVEN TO FAIL
  FIRST FROM A COOKIELESS ONE** — the cookieless run MUST fail, by name, naming the front door. *A gate
  suite that passes both ways is not testing the rule this row exists to add.*

- [x] **D5 · THE WIRE SAVES — TWO ACTS, NOT SIX**

  ✅ **CLOSED. A member says something on the Wire and it becomes a row — and all THREE proofs pass,
  including the one that distinguishes a table from a variable.**

  | | |
  |---|---|
  | **it survives a reload** | ✅ |
  | **a second member sees it** | ✅ |
  | ⛔ **it survives the server being stopped and started** | ✅ — `npm run writes:restart` |

  ⚑ **AND THE FIRST TWO PASS AGAINST A MODULE-LEVEL ARRAY, WHICH IS WHY THE THIRD EXISTS.** *One
  process, one memory, two readers.* **Only stopping the server tells a table from a variable.**

  ✅ **TWO ACTS, AND THE OTHER FOUR REFUSE OUT LOUD.** *`say` and `ask` write. `cut`, `quote`, `offer`
  and `verify` change the state of somebody else's work — `verify` is half of what closes a job and
  releases money — and there is no permission model in this round.* **`/api/post` returns 403 naming
  round 23 rather than ignoring them: a write path that silently drops an act is how an act comes
  back as a bug report.**

  ✅ **THE FAILURE PATH IS PART OF THE ACT.** *The words stay in the box, the refusal says what
  happened in one sentence, where the press was, and nothing renders as if it saved.*
  ⛔ **Driven to fail: the API made to return success and write nothing** → `✗ it survives a reload ·
  ✗ a second member sees it`, exit 1. **The gate catches an act that pretends.**

  ✅ **AND THE MASTHEAD, WHICH THE ROW SAID THE FIRST REAL POST WOULD BREAK.** *`WireClock.tsx:135`
  was `NOW + elapsed - newestAt` — it counts forward from the pinned clock. A written post carries a
  wall-clock stamp ten days AHEAD, becomes the newest, `age` goes negative, and the band reads
  **"Live · 0 seconds ago"** for as long as the server is up.* ⛔ **The origin is now whichever clock
  the newest post was written by** — *a seeded post from the pinned present, a written one from the
  wall clock it carries.* **That is not two clocks on one screen; it is one clock per fact.**

  > # ⛔ **AND THE THIRD PROOF DESTROYED THE DATABASE THE FIRST TIME IT RAN, WHICH IS THE ROUND'S SHARPEST FINDING.**
  > *`writes-restart.mjs` stops the server with `pkill` — a SIGTERM — and the next boot threw
  > **`Uncaught RuntimeError: Aborted()`** on `new PGlite(DIR)`.* **PGlite is Postgres compiled to
  > WASM inside the node process: a signal that ends the process without closing the database leaves
  > the data directory unopenable. 39MB of real Postgres, dead.**
  > ⚑ *The corrupt copy is kept beside the live one as evidence rather than deleted.*
  > ✅ **THE SPINE NOW CLOSES ON `SIGTERM`, `SIGINT`, `SIGHUP` AND `beforeExit`.** *The original file
  > had no shutdown path and did not need one — it was never asked to survive a restart.* **`D5` is
  > the row that asks, and it found out the way you find these out.**

  ⚑ **TWO ASSERTIONS HAD TO CHANGE BECAUSE THIS ROW MAKES THE TABLE GROW:**
  - *`db-posts` asserted the table EQUALS the array and reported `151 against 149`.* **The array is
    the seed, not the ceiling — a gate that requires the table to stay seed-sized forbids the product
    from working.** ✅ *Containment now: every seeded post present field-for-field, what the product
    wrote reported, and a table SMALLER than the seed still a finding.*
  - ⛔ *`db-check` and `db-posts` came OUT of `walk`.* **PGlite is single-writer per folder and the
    dev server holds it** — *driven twice, once as a ten-minute hang and once as the corruption
    above.* **The chain keeps the gates that read THROUGH the product and `npm run db:verify` runs
    beside it.** *`walk` still proves the database is real, through `writes.mjs`: a post that
    survives a reload and appears in a second browser is a database fact reached the way a member
    reaches it.* ⚑ **A gate that must open the database behind the server's back cannot run while the
    product is running, and saying so is better than a chain that crashes on its fourteenth link.**

  **THE END.** A member says something or asks for something on the Wire and it becomes a row. Three
  proofs, in order of how much they prove: **it survives a reload · it appears in somebody else's
  browser · it survives the server being stopped and started.**

  **HOW MUCH IS ALREADY BUILT, WHICH IS MORE THAN ANYONE EXPECTS.** `Composer.tsx` is **357 lines** and
  already has six acts, the object binding each act requires, an audience selector reading the real
  societies, the deferred second half, and **a live fold-length reading against the twenty-word ceiling
  at `wire.ts:79`.** It is not a mock. **The missing part is the last inch: the act that calls
  `setPosted` must write a row and let the page re-render from the record.**

  **⛔ AND ONLY TWO OF THE SIX ACTS, WHICH IS THE SECOND BIG REPAIR OF REVISION 1.** `say` and `ask`
  are a member speaking. **`cut`, `quote`, `offer` and `verify` change the state of somebody else's
  work** — `verify` is half of what closes a job and releases money. **Revision 1 made all six real
  writes and contained no permission model, which means any member could stamp any job's approval.**
  *Those four go to round 23, with the permission model, where they belong.* **The composer keeps
  showing all six; the four that do not write say plainly that they do not yet.**

  **⛔ THE RULES THAT DO NOT GET SUSPENDED BECAUSE A POST IS NOW REAL.** The Wire's house rules —
  *a member speaks first · no two house posts adjacent · the institution's share above the fold* — are
  real and they run on the feed **whatever its source.** A real post at the top of the feed changes
  what is above the fold, **which is the exact region those thresholds were derived for.** ⚑ **Revision
  1 ordered the builder to re-run "the gates in floor three" and three of four cold readers found
  independently that floor three does not exist in this repository. The rules are real; that gate is
  not.** **The row re-runs whichever of the twelve gates actually measure the fold, and names them.**

  > # ⛔ **AND THE FIRST REAL POST BREAKS THE HEADLINE ABOVE THE FEED — DRIVEN, AND THE COMPONENT ITSELF ALREADY RECORDS THIS FAULT HAPPENING ONCE.**
  > **`src/components/WireClock.tsx:135` is `const age = NOW + elapsed - newestAt;`** — it does not read
  > a clock, it **counts forward from the pinned one.** A member's post carries a wall-clock timestamp
  > about **ten days AHEAD** of `NOW`; the feed sorts newest-first, so that post becomes the newest;
  > `age` goes **negative**; the split clamps at zero and `live = age < HOUR` is true. ⛔ **The Wire's
  > masthead reads "Live · 0 seconds ago" and stays there for as long as the server is up.**
  >
  > ⚑ **AND `WireClock.tsx:62` IS THE SAME FAULT, WRITTEN UP BY ITS OWN AUTHOR:** *"the band immediately
  > said **Newest 6 days ago** beside a feed whose own rows said `4m`… Two clocks on one screen
  > disagreeing by six days."* **They were right to pin it then and it is exactly wrong now** —
  > *because this is the row that puts a row in the feed the pinned clock did not generate.*
  >
  > **SO THE ROW'S END GAINS A CLAUSE: the masthead reads the TRUE age of the newest post, whether that
  > post was seeded or written.** *And the checker gains one line — after posting, the masthead's figure
  > and the top row's own age agree.* **Without it `D5` goes green while the largest text on the surface
  > is wrong.** ⚑ *`D8` is where the general repair lives; this is the one instance `D5` cannot leave
  > for it, because `D5` is what creates it.*

  **THE FAILURE PATH IS PART OF THE ROW, NOT A POLISH ITEM.** Database unreachable, or the write
  refused: **the member's words stay in the box, the refusal says what happened in one sentence, and
  nothing renders as if it had saved.**

  **THE CHECKER.** The drive I ran to write this brief, as a gate: open the Wire, post a distinctive
  string, reload, assert it is present. **Then the two harder ones** — a second browser context asserts
  it sees the same string, and the dev server is stopped, started and asked again. **Drive the reload
  check to fail first** against the current build, where it must fail. *I have already done exactly
  that and it took two minutes.*

- [x] **D6 · TAGGING SOMEBODY IS A REFERENCE, NOT A PIECE OF TEXT** ⚑ *his words: "if i tag someone on the wire it can work smoothly along side the clerk and all other functionalities"*

  ✅ **CLOSED. A post names any number of people, jobs and projects; every one is a row with a
  foreign key; and the four surfaces that already know how to draw those things draw them.**
  *`npm run walk` is **seventeen** links — `mentions` joins it; `db:mentions` joins `db:verify`.*
  ⚑ **THE COUNT IS DERIVED, NEVER TYPED** — `node -e 'console.log(require("./package.json").scripts.walk.split("&&").length)'`.
  *I wrote "eighteen" first, from counting the rows above rather than the chain itself. Round
  twenty's rule, one more time: drive the figure before you write it down.*

  ⛔ **THE JOIN IS THREE NULLABLE KEYS, NOT ONE POLYMORPHIC COLUMN, AND THAT IS THE WHOLE ROUND IN
  ONE DECISION.** *`post_refs.member_id references members(id)`, `job_id references jobs(id)`,
  `project_id references projects(id)`, with `num_nonnulls(...) = 1` and a check per kind.* **A
  `target uuid` that could name any of the three can carry NO foreign key** — and `D2`'s sentence is
  that the way you keep this product coherent is that *the database refuses the row*. The cost is
  three columns and four constraints; the alternative is the guarantee this round exists to build.

  ✅ **THE ROW'S OWN CHECKER, ALL FOUR CLAUSES, AND THE FIRST COULD NOT RUN BEFORE THIS ROUND:**
  *two members in ONE post* — `person?: string` is singular and cannot express it — *the rows store
  ids not strings · the rendered post links to both records · **and a member renamed in the label
  column is still named by the post**.* ⛔ **Driven: `marguerite` → `marguerite-renamed`, and the
  post drew the NEW name and still landed on the same member.**

  ⛔ **AND ONE ASSERTION THAT CANNOT BE SATISFIED BY THE FAULT, WHICH IS `S21a`'s LESSON APPLIED
  BEFORE IT WAS NEEDED: `@nobody-at-all` AND `ZZ-9999` ARE IN THE POST AND ARE NOT LINKED.** *A
  renderer that found `@ines` with a regex would link both. `Named.tsx` draws only what `post_refs`
  holds, so the ABSENCE of a link is the proof that the row is the source and the text is not.*

  ✅ **THE CONSENT RULING IS STATED AND ONLY ONE FIELD IS SPENT.** *Naming somebody in a sentence is
  public speech and reads no consent field. Naming them **beside a job or a project** is
  `mayTagIntoWork`, which defaults OFF because in this record silence is refusal — refused by name,
  before the press, with what would make it pass.* ⛔ **`contactable` IS NOT READ ANYWHERE IN THIS
  ROW, and that is the point: being named is not an introduction.** *Driven: `@tomasl` beside
  `PR-0108` is refused, the post still goes, and the name stays as words.*

  ✅ **THE NOTICE IS BUILT, NOT CLAIMED — AND `mention` HAS BEEN IN `Notice["kind"]` SINCE ROUND NINE
  AND WAS PRODUCED ZERO TIMES.** *Round fifteen found eleven of these; this is the twelfth, and this
  round is where it stops being a word in a union.* **A named member opens their own Wire and is
  told, in the panel whose own rule is that every notification names the row that caused it** —
  `rowWords()` gained the new table, because a panel that once printed `posts.likes[p105,ferrous]`
  at a person would have printed `post_refs[...]` at them.

  ⚑ **AND THE SAME ROW READ BACKWARDS: `/record/<handle>` CARRIES *NAMED IN*.** ⛔ *Public posts
  only — `p.society is null`. A post written into a room is readable by that room, and listing it on
  a page a stranger can open would publish it.* **`D2` ruled this in advance: a foreign key answers
  *does this thing exist*, never *may this viewer see it*.**

  > # ⛔ **§⑦'s SECOND DEMONSTRATION IS WALKED, AND WALKING IT FOUND TWO FAULTS NOTHING ELSE WOULD HAVE.**
  > *The cold reader warned that the route from a post to a job and on to the Clerk **is not
  > currently a path a person can walk** and told the row to make it one or report that it did not.*
  > **It was right, and for two reasons neither of us had:**
  > - ⛔ **`/brick/[code]` CARRIED A DOOR TO THE CLERK ONLY WHEN A CONTRACT ALREADY EXISTED** — so on
  >   every OPEN job, which is every job a post is likely to name, the path stopped dead. *A job with
  >   no contract is not a job with nothing to say about one: the Clerk is what drafts it.* **The
  >   door is always there now and says which of the two it is.**
  > - ⛔ **AND THE DOOR THAT DID EXIST WAS LYING. `/clerk?c=<id>` HAS BEEN LINKED SINCE ROUND NINE
  >   AND THE CLERK NEVER READ THE PARAMETER** — it opened `CONTRACTS[0]` whatever the link said. *A
  >   door that names one document and opens a different one is worse than no door.* **It honours
  >   `?c=` and `?b=` now, carries them through the Operator gate's own preview, and says so when the
  >   job you followed has no contract yet rather than silently showing you somebody else's.**
  >
  > ⚑ **WHAT IS NOT CLAIMED: the Clerk is an Operator surface and a standard member meets its gate.**
  > *That is a pre-existing product ruling, not a missing link — the walk goes through the gate's
  > preview, which now carries the job.*

  **THE SOURCES, ASSEMBLED FIRST AND DECOMPOSED — `notes/mention-sources.md`.** *refero screens
  `76eab7dd` (Cushion: **tagging is a CONTROL, not a syntax**, in the composer's own footer),
  `5bc943cb` (Nextdoor: the position), two rejected type-`@`-to-summon patterns and why · refero flow
  `12512`, whose step 5 — *the selected person is shown as a tagged participant* — is the whole of
  what the product did not have · refero styles `7a8c99db` (19–86) for the ruled token and
  `a0f473eb` (Operate) for the flat popover · and `motion://examples/react/base-menu`, MotionScore
  **S**, whose five numbers the picker uses exactly, `whileFocus` included.*

  ⚑ **TWO DELIBERATE DEVIATIONS FROM THE REFERENCE, BOTH OURS AND BOTH IN `INVENTED.md`:** *the
  picker is a door and the SENTENCE is the truth — no tag list in state that can disagree with the
  words on screen — and what stayed as words is said out loud before the press and after it.*

  > ⛔ **AND ONE FINDING FROM MY OWN SELFTEST, WHICH IS THE ROUND'S SMALLEST AND MOST EMBARRASSING.**
  > *`db-mentions --selftest` re-pointed **every** member reference on a post at one member — and the
  > post names two, so the injury collided with `post_refs_post_member`, **the very uniqueness index
  > three clauses above it assert is real.*** The insert threw, the restore threw on the same
  > collision, and the record was left holding a member called `marguerite-renamed`. **A selftest that
  > injures a live database restores in an order its own injury cannot block** — the reference first,
  > while the labels are still moved, then the label, each in its own catch. *Driven: the injury fires
  > the rename clause, and the record comes back.*

  > # ⛔ **AND THE DRIVE FOUND TWO FAULTS IN `D5`'s WRITE PATH THAT `D5`'s OWN GATE COULD NOT SEE, BECAUSE BOTH NEED A SECOND POST.**
  > - ⛔ **EVERY POST WRITTEN INSIDE THE SAME MINUTE WAS REFUSED BY THE DATABASE.** *The label was
  >   `p-live-${id.slice(0, 8)}` and a UUIDv7's first eight hex characters are the **top 32 bits of a
  >   48-bit millisecond stamp — they change once every 65.5 seconds**.* So the second post of any
  >   minute collided on `posts_label_key` and came back a 500. **`writes.mjs` posts exactly one post
  >   per run and could never have seen it; `mentions.mjs` posts two.** *The label now carries the
  >   full stamp and four random characters.*
  > - ⛔ **AND THE 500 SAID NOTHING ANYWHERE.** *The catch returned one honest sentence to the member
  >   and wrote not a word to the log, so the only evidence was a status code.* **A refusal that tells
  >   the member one sentence must tell the log the reason**, and that is what turned an hour into a
  >   minute the second time it happened.
  > - ⛔ **THE WIRE'S MASTHEAD THREW A HYDRATION MISMATCH ON EVERY LOAD WHERE THE NEWEST POST WAS A
  >   WRITTEN ONE.** *`D5` put `Date.now()` inside a client component's render — a different number on
  >   the server and on the client — so React discarded the subtree and re-rendered it.* **The route
  >   is `force-dynamic` and the server already knows the number: it is a prop now, `served`, and the
  >   first client render is identical.** *Driven before and after: the console goes from that error
  >   to silent.*

  ⚑ **AND TWO SMALL THINGS THE ROW DID NOT ORDER AND THE WORK REQUIRED.** *The composer and the
  notification panel now read `viewer()` rather than `ME` — a post you are about to write is written
  by you, and a notice that somebody named you is a fact about a row with your id in it. **The feed,
  the lenses and `liked` stay on `ME`**, because those are generated around one protagonist and
  pretending otherwise is the cosmetic pass `D4` refused.* **And `posts.brick` is NOT set by a name
  in prose** — that column is the act's OBJECT, which the four bound acts set and round 23 owns; the
  reference is the row.

  **THE END.** You name a person, a job or a project while writing; the product stores **which one**
  rather than **what you typed**; and every surface that already knows how to draw that thing draws it
  the same way.

  **⛔ THE DEFECT, DRIVEN — AN ABSENCE HIDING INSIDE A DECLARATION.** `types.ts:459` declares
  `person?: string` on a post. **Of 149 posts, 0 use it. 0 use `venture`. 0 posts contain an `@` of any
  kind.** **The field for tagging a person exists, is typed, is read by nothing, and has never once
  been written.** *He is right that it does not work: it does not exist.*

  **⛔ AND THE SCHEMA WILL NOT HOLD WHAT HE ASKED FOR — A COLD READER FOUND THIS AND IT IS RIGHT.**
  `person?: string` is **singular. It can hold exactly one tag per post.** Naming two people in one
  sentence is not expressible. **So the row's first act is a join — a post names any number of things —
  and the singular field becomes what it always was: a convenience, or gone.**

  **AND IT MUST OBEY THE CONSENT ALREADY IN THE RECORD.** `Member.consent` holds `contactable`,
  `mayTagIntoWork` and `mayNameOnVenture`, **and `mayTagIntoWork` defaults to off, because in this
  record silence is refusal.** ⚑ **The row must not reach for the wrong one: naming a person in prose is
  public speech; attaching them to a piece of work is `mayTagIntoWork`; whether being named creates a
  right to be contacted is `contactable`.** **Three different fields, three different acts, and the row
  states which it is spending.**

  **⛔ AND "THE NAMED PERSON IS TOLD" NAMES NO CHANNEL, WHICH IS A REAL GAP AND NOT A WORDING PROBLEM.**
  The product's only notice producer is single-viewer. **Either this row builds the smallest honest
  channel — a notice a member sees on their own next visit, which §FOUR-F allows because a real event
  caused it — or it does not claim the person is told.** *It may not claim it and leave it unbuilt.*

  **WHAT IT TOUCHES THAT IS ALREADY BUILT.** The Clerk resolves a job through `BRICK_BY_CODE`; the
  Inbox already models **a job sent in a message — 11 of them, and 12 projects.** *So "a brick sent in
  a DM linking to the right people and the right blocks and bricks" is already the record's shape and
  is simply not writable.* **This row does not invent it. It makes the same reference writable from the
  composer and resolvable everywhere it already lands.**

  **THE CHECKER.** Tag two members in one post — *which the current schema cannot express, so the check
  fails before the row starts.* Assert the rows store ids, not strings. Assert the rendered post links
  to both records. **Then change a member's display name in the label column and assert the post still
  resolves** — *which is the whole reason it is a reference.*

- [x] **D7 · A LIKE AND A REPLY ARE WRITES TOO, AND A COUNT THIS PRODUCT SHOWS IS A COUNT IT CAN DEFEND**

  ✅ **CLOSED. The number beside a post is the number of rows, and one member counts once however many
  times they press it.** *`npm run walk` is **eighteen** links — `likes` joins it; `db:likes` joins
  `db:verify`, which is four gates now.*

  ✅ **THE ROW'S CHECKER, CLAUSE FOR CLAUSE, AND THE GATE WRITES ITS OWN SUBJECT FIRST.** *A post
  written a second ago is liked by nobody, so every figure below is an absolute number rather than a
  delta against whatever the feed happened to hold — **and a delta against a number nobody checked is
  precisely the arithmetic this row exists to delete.***
  *0 → one press reads **1** → a second press reads **0**, and a reload agrees · a second member's
  browser reads 1 and their own press makes **2** · the first member reloads and reads 2 with their
  own mark lit · a reply names its row, survives a reload, and appears in somebody else's browser.*

  ⛔ **THE COUNT ON SCREEN IS THE SERVER'S COUNT OF ROWS, NEVER THIS COMPONENT'S OPINION OF IT.** *It
  was `p.post.likes.length + (liked && !p.liked ? 1 : 0)`.* **A press that fails now leaves nothing
  behind** — no lit mark, no raised figure, and one sentence where the press was.

  ✅ **`post_likes_pair` IS THE FIRST THING THAT HAS EVER ENFORCED "ONE MEMBER COUNTS ONCE".**
  *`types.ts` has said it in a comment on `Post.likes` since round one, and until this migration the
  only thing making it true was that a generator wrote every row.* **1,086 seeded pairs, 0 duplicates,
  and the index built over them without a single row to drop.**

  ✅ **AND `D2`'S SECOND FAIL-DRIVE RUNS HERE, WHERE ITS CONSTRAINT LIVES: deleting a member a like
  points at is refused by the DATABASE.** ⛔ *The keys are `on delete restrict` and that is `D2`'s
  ruling spent, not a default — the product says on screen that a member's rows are never deleted, so
  a cascade would make deleting a member silently delete the evidence that they were ever here.*

  > ⛔ **AND THE DRIVE WAS WRONG THE FIRST TIME IN A WAY WORTH KEEPING.** *It deleted any member who
  > had a like — and that member had also WRITTEN posts, so the constraint that fired was
  > `posts_author_fkey`.* **The database refused, correctly, and named a different table, and the
  > assertion read as a failure of the thing it was testing.** *A fail-drive that asserts WHICH
  > constraint fires must pick a row whose only blocker is that constraint; otherwise it is testing
  > the planner's order.* **It isolates its subject now — `@callum`, whose only blocker is a like.**

  ⚑ **AND BOTH FAIL-DRIVES ARE PROBES THAT ROLL BACK.** *Each asks the database to accept something it
  must refuse, and if it ever DOES accept one, the gate must not be the thing that deleted a member or
  double-counted a like.* **The refusal is caught on the way out of a transaction that always rolls
  back.**

  ⛔ **A REPLY GOES THROUGH THE COMPOSER'S WRITE PATH, CARRYING A PARENT — NOT A SECOND ENDPOINT.** *A
  reply is already a row in this table: 33 of them in the record, `Post.parent`.* **A second write
  path would be a second viewer check, a second refusal, a second transaction and a second copy of
  `D6`'s name resolution — which is how one of them quietly stops resolving names.** *So a reply
  carries `@handles` and job codes exactly as a post does, because it IS one.*

  > # ⛔ **AND THE STATE THE ROW WARNED ABOUT WAS ALREADY HALF-BUILT IN THE OTHER DIRECTION: `PostCard`'s THREE ACTS ALL CONFIRMED WITH "WRITTEN · UNDER YOUR NAME" AND NONE OF THEM WROTE ANYTHING.**
  > *`D5` made the composer's four unbuilt acts say so and left these two saying it over nothing at
  > all.* **Now the reply says *Written · under your name* and names its row — `posts[p-live-…]` —
  > and the quote and the offer say *Not written*, in a quiet ground, with the reason and the round
  > that owns them.** ⚑ *That is the whole of "a Wire where one act persists and two lie, with nothing
  > on screen telling them apart", answered on the screen rather than in the brief.*

  > ⚑ **AND ONE FINDING ABOUT INSTRUMENTS, WHICH COST TEN MINUTES AND IS WORTH MORE THAN THAT.** *The
  > gate's first reader took the like count off the button's `innerText` and one press read
  > **2345678901234567700**.* **A number in this product goes to `SpringNum`, which ROLLS its digits,
  > so the text of the element is the whole odometer column.** *`Tally` and `SpringNum` both write the
  > resting value to `data-figure` for exactly this reason and `at-rest.mjs` has polled it since round
  > twenty.* ⛔ **An animated figure cannot be read with `innerText`, and a gate that tries reports a
  > number nobody has ever seen.**

  ⚑ **AND `liked` NOW READS THE VIEWER RATHER THAN `ME`** — *it was `post.likes.includes(ME)`, so
  every member saw Ines's likes lit.* **The feed and the lenses stay on `ME`, because those are
  generated around one protagonist; `post_likes` is real, so this is not.**

  **THE END.** Liking a post and replying to one both leave the browser. The number beside a post is
  the number of rows, and one member counts once however many times they press it.

  **WHY IT IS IN THIS ROUND.** It is the same defect as the composer's, in the same file, found in the
  same read: the like handler is `setLiked((l) => !l)` and the figure is drawn as
  `p.post.likes.length + (liked && !p.liked ? 1 : 0)`. **Leaving it while the composer becomes real
  produces the worst state available — a Wire where one act persists and two acts lie, with nothing on
  screen telling them apart.**

  **AND IT IS A TRUST CLAIM.** `Post.likes` is `string[]` for a reason the record already states —
  **one member counts once** — and this repo has already killed one figure for being arithmetic wearing
  a measurement's clothes. **A product whose moat is trust does not ship a count it cannot name the
  rows behind.**

  **THE SCALE IS NOT HYPOTHETICAL.** **1,086 likes and 33 replies** across 149 posts. **Those are rows
  on day one**, so the join is exercised by the seed itself and a bad shape shows immediately.

  ⛔ **AND THIS ROW NOW CARRIES `D2`'S LIKE FOREIGN KEYS, because this is the row that CONSTRAINS the
  table they sit on** — `D3` creates and seeds it. **1,086 references — a like names a member and a
  post — become real constraints here**, and they are `ON DELETE RESTRICT` per `D2`'s ruling, *because
  the product already says on screen that a member's rows are never deleted and a cascade would
  contradict the product.*

  **PLUS `D2`'S SECOND FAIL-DRIVE, WHICH COULD NOT RUN THERE:** *delete an identity row that a like
  points at, and assert **the constraint** names it — not the application.*

  > ⚑ **THIS PARAGRAPH EXISTS BECAUSE ITS ABSENCE WAS THE FOURTH GAUNTLET'S FIRST FINDING.** Revision 4
  > moved the keys out of `D2` and wrote the inheritance into `D3` **and not into here** — so **1,086 of
  > the round's 1,333 constrained references, 81.5% of its headline guarantee, sat in two rows' prose
  > and in no row's exit condition.** *`D2`'s checker could not catch it: it verified that every
  > reference kind NAMES an owning row, never that the named row CONTAINS the work.* **§FOUR-V arriving
  > at the level of the brief — a reader reporting an absence as a pass.**

  **THE CHECKER.** Press like twice as one member: the count returns to where it started and the table
  holds no row. Press it as two members: two rows, count of two. **Then reload.** A reply asserts the
  same three things as `D5`. **And over the seed: the 1,086 pairs survive with no duplicates —
  `(member, post)` unique, driven to fail first by inserting a duplicate.**

- [x] **D8 · A REAL POST READS ITS REAL AGE — AND THE SEEDED RECORD MOVES TEN DAYS OLDER, WHICH IS CORRECT**

  ✅ **CLOSED. A post written now reads as written now, and every seeded post reads older by the age
  of the pin — which today is 11.1 days, not the 10.1 the row measured when it was written.** *That
  is the pin drifting a day further every day, exactly as `CLAUDE.md` says it does, and it is why the
  figure is DRIVEN by `npm run clock` and never typed.* **`npm run walk` is nineteen links.**

  ✅ **THE CHECKER IS THE ROW'S OWN: FIVE AGES, EACH ASSERTED TWICE.**
  *a minute · an hour · a day · a week · a year — **as a real row read against the present** and **as
  a seeded row read as the fixture**, which is unchanged.* ⛔ **And a third assertion the row did not
  ask for: the same seeded row read against the PRESENT must MOVE**, because a record that never ages
  is the defect wearing the fix's clothes.

  ⛔ **DRIVEN TO FAIL, AND THE FAILURE IS STILL RUNNABLE.** *The gate carries the pinned reading as it
  stood before this row and prints it beside the new one:* **4 of 5 real rows read `1m`** — a minute,
  an hour, a day and a week, all `1m`; the year reads `12mo`. **A defect whose fix cannot be
  un-applied is driven to fail by keeping the old answer, not by describing it.**

  > # ⛔ **§FOUR-J — THE LAW IS NOT WEAKENED BY ONE WORD, AND THE BOUNDARY IS IN THE CODE RATHER THAN IN THIS FILE.**
  > **`CLAUDE.md`: *"Nothing measuring days-ago may call `Date.now()`."*** *Earned honestly: four times
  > in round twenty the builder measured the fixture with the wall clock, disagreed with the brief, and
  > was wrong.*
  > ⛔ **THE LAW BINDS MEASURING THE FIXTURE. THIS ROW CHANGES DISPLAYING AN AGE.** *`ago(ms, now =
  > present())` — a gate, a drive or any figure about the seeded record still reads `NOW`, **and can
  > still get it, by passing it**. The gate above asserts both readings of every case, so the law has
  > a check rather than a promise.*
  > ⚑ **WHAT RETIRES IS THE SENTENCE "`NOW` IS THE PRESENT". It never was — it is the instant the
  > FIXTURE WAS GENERATED**, and this is the first round where the two can differ, because it is the
  > first round with a row the pinned clock did not write.

  > ⛔ **AND THE ROW WOULD HAVE LEFT TWO CLOCKS ON ONE SCREEN IN TWO MORE PLACES. BOTH WERE FOUND BY
  > FOLLOWING THE CHANGE RATHER THAN BY A GATE.**
  > - **`wire.ts`'s DAY AXIS read `dayKey(NOW)`** — so a seeded post would have sat under a mark
  >   reading **TODAY** with `11d` printed on its own row, and the masthead's *"{today} today"* is
  >   counted from the same function. *`WireClock.tsx:62` wrote this fault down once already: one
  >   screen, two presents, disagreeing by the age of the pin.*
  > - **`WireClock` ITSELF still had `D5`'s TWO origins** — the wall clock for a written post and the
  >   pin for a seeded one. **Right for exactly one round**: once every row reads the present, a
  >   pinned band over wall-clock rows is the same fault turned around. **One present now, passed down
  >   from the page as `served`, so the band, the mark, the count and every age under them are one
  >   reading — and a client re-render cannot land on the other side of a minute boundary.**

  ⚑ **AND ONE BOUNDARY, NAMED RATHER THAN DISCOVERED: `until()` IS NOT TOUCHED.** *A deadline is the
  fixture's own future. Reading it against the wall clock would retire jobs the record says are open
  and move every countdown on `/work`, the Gantt and every brick card by the age of the pin* — which
  is a change to what the record SAYS, not to how an age is READ. **Round 22 owns a deadline that is a
  real date.** ⚑ *`InboxView.tsx` keeps its own local day label for the same reason: the DM round owns
  it, and nothing writes a message yet.*

  ⛔ **AND THE CONSEQUENCE THE ROW ORDERED STATED RATHER THAN DENIED: all 149 seeded posts read older
  by 11.1 days today.** *`/wire` drew it: the masthead reads **"newest 27 seconds ago · 26 today"**,
  the day axis says TODAY over the rows written today and names the real weekday over the rest, and
  every seeded row underneath carries its true age. **Revision 1 promised "the seeded record keeps
  reading exactly as it reads today" while ordering this; both could not be true, and this is the half
  that is.**

  **THE END.** A post written now reads as written now; a post written last week reads as last week;
  **and every seeded post reads ten days older than it does today, because it is.**

  **THE DEFECT, DRIVEN, AND IT IS THE ONLY ONE IN THIS BRIEF THAT IS INVISIBLE.** `src/lib/fmt.ts:44`
  measures age against `NOW`, a constant frozen at **2026-09-12**. I ran it against real timestamps:

  | the post | what `ago()` returns |
  |---|---|
  | written **right now** | ⛔ **`1m`** |
  | written **thirty days from now** | ⛔ **`1m`** |
  | a **seeded** post three days before the frozen clock | `3d` — correct |

  **The frozen clock is 10.1 days behind today.** Every real timestamp is in its future, every branch
  collapses, and the function floors at one minute. **Your first real post would read *1m* for the rest
  of its life, and so would every post after it** — and nothing would ever look broken enough to
  investigate.

  **⛔ AND HERE REVISION 1 CONTRADICTED ITSELF, WHICH TWO COLD READERS CAUGHT.** It promised *"the
  seeded record keeps reading exactly as it reads today"* while ordering the reading to be measured
  from the real present. **Both cannot be true: a post that reads `3d` against a frozen clock reads
  `13d` against a real one.** ⚑ **All 149 seeded posts move, by ten days, and that is the CORRECT
  behaviour** — they were written relative to an instant that has since passed, and a record that
  never ages is a record pretending time stopped. *The round states the change rather than denying it.*

  > # ⛔ **§FOUR-J — WHAT THIS ROW PULLS AGAINST, AND IT IS A LAW THE BUILDER WROTE TODAY.**
  > **`CLAUDE.md:114`, added when round twenty closed: *"Nothing measuring days-ago may call
  > `Date.now()`."*** It was earned honestly — **four times in round twenty the builder measured with
  > the wall clock, disagreed with the brief, and was wrong**, because `NOW` is pinned and every such
  > figure is off by exactly the pin's age while looking for all the world like a stale document.
  >
  > **A BUILDER READING THAT LAW WOULD REFUSE THIS ROW, AND IT WOULD BE RIGHT TO, UNTIL THE BOUNDARY IS
  > STATED. SO HERE IT IS:**
  >
  > **THE LAW BINDS MEASURING THE FIXTURE. THIS ROW CHANGES DISPLAYING AN AGE. They are two different
  > acts and they are both correct.**
  > - ⚑ **A gate, a drive or any figure about the SEEDED record still uses `NOW` and never the wall
  >   clock.** *Unchanged. That law is not weakened by one word.*
  > - ⛔ **What this row retires is the sentence `NOW` *is the present*. It never was — it is the instant
  >   the FIXTURE WAS GENERATED**, and a seeded row's timestamp is a real instant that has already
  >   passed. **The moment a member writes a row the pinned clock did not generate, "the present" must
  >   be the present, or the two kinds of row cannot be ordered against each other at all.**
  >
  > ⚑ **AND THIS IS THE ROW THAT MAKES THAT DISTINCTION EXIST, WHICH IS WHY IT LANDS HERE AND NOT
  > EARLIER.** *Before this round every row in the product was generated, so `NOW` and the present were
  > the same thing and nothing could tell them apart. `D8` is the first moment they can differ.* **The
  > law's own clause — `taxonomy.ts`'s `NOW` "drifts a day further every day" — is this row's argument
  > stated by its author.**

  **⛔ WHAT I AM EXPLICITLY NOT ORDERING, AND WHY.** *Do not unfreeze `NOW` itself.* The whole record is
  derived from it and twelve gates assert served figures that depend on it; a record that drifts with
  wall-clock time makes every one of them non-deterministic. **The seeded record keeps its frozen
  generation clock — that is what makes it a fixture. What becomes real is the READING.** **And the
  gates that assert an age string are updated in the same commit, because they will change.**

  **THE CHECKER.** A unit drive of the freshness reading across five ages — a minute, an hour, a day, a
  week, a year — **each asserted for a real row and for a seeded row**, and **driven to fail first** on
  the current build, where four of the five real cases return `1m`.

---

## ⑦ HOW THIS ROUND IS JUDGED — and it is not by a gate

**§FOUR-P: no surface arrives empty, and every delivery is populated and live.** At the end of this
round he should be handed, in one message: **two browser windows side by side, signed in as two
different members, one typing a post and the other seeing it after a refresh.** Not a description of
that. That, as the thing itself.

> ⚑ **AND THE SENTENCE THAT SAYS WHETHER THE ROUND SUCCEEDED, WHICH IS HIS AND NOT MINE:** *can live
> data, externally input by a user, be interacted with by another user?* **A green gate does not answer
> that. Two browsers do.**

**AND THE SECOND DEMONSTRATION, WHICH IS HIS INTEROPERABILITY MESSAGE.** In one of those browsers,
**write a post that names a job and names a person.** Then follow the job into the place that lists it
and into the Clerk and find the same job; open the named person's record and find the mention waiting.
**One sentence, three surfaces, one row underneath all of them.** ⚑ *A cold reader warns that the
route from a post to a job and on to the Clerk is not currently a path a person can walk — **so `D6`
either makes it one or the round reports that it did not**, and either answer is honest. Claiming the
demonstration without walking it is not.*

---

## ⑧ THE DISSENT

**ONE — THE WORD *PRODUCTION*, AND IT IS NOT A DISAGREEMENT ABOUT THE WORK.** He asked for the app to
be production ready to onboard external users. **I am not arguing with that; §④ is the real answer and
every round in it is short.** What I will not do is let the word be satisfied cheaply. **A build with a
member picker on it, reachable from the internet, is not a product with a login — it is an open door**,
and the distance is round twenty-two, not a configuration flag. *If he reads §④ and tells me to
compress it, I will. What I will not do is quietly describe round twenty-one as production ready.*

**TWO — THE ORDER, WHICH IS HIS TO CHOOSE.** `D7` and `D8` correct defects that exist today and would
exist if this round never ran. They are here because a Wire where one act persists and two lie is worse
than one that is uniformly a sketch. **But `D1 → D2 → D3 → D4 → D5` is a complete, honest, shippable
round on its own** and the last three follow it.

**NO DISSENT ON THE REQUIREMENT, AND THE CONCESSIONS ARE LARGER THAN THE DISSENT.** He asked for the
smallest thing that makes the product real and named the right one. **The architecture document I handed
him first was correct and did not answer his question — he said so and he was right.** **His
interoperability message found rows I had not written, and they are now `D2` and `D6`, the two most
load-bearing rows here.** ⛔ **And revision 1 of this brief was wrong in ways that would have stopped
the builder inside an hour; four cold readers found it, the record of what they found is §⓪, and it
stays in the file.**

## ⑨ THE DRIFT CHECK

**MOVED:** nothing in the product — this is a brief, and round twenty is still live.
**PREPARED:** this file, twice. **⚑ Three consecutive desk artifacts now prepare rather than move
(`arch/BACKEND.md`, revision 1, revision 2), which is drift by §FOUR's own definition and is stated
here rather than discovered.** *The second revision is not drift of the same kind — it is the gauntlet
doing its job, and the alternative was a builder stopping on row two.* **The drift ends when round
twenty closes and this one starts, and it ends by building.**

---

## § AUDIT

> # ⛔ **`S21c` IS CONFIRMED AND IT IS A FAULT IN MY OWN GATE, WHICH MAKES IT THE MOST USEFUL LINE IN THIS SECTION.**
> **Driven: `notes/references.tsv` column 3 reads `26 round 23 · 7 D3 · 2 never · 1 D7`.** *The
> predicate was `/^D\d$/`, applied before the claim search, so **26 of 36 kinds — 19,385 of 20,983
> references, 92% of the gate's own subject — were dropped and then reported as passing**.*
> ⛔ **THE GUARD WRITTEN TO CATCH "ROUTING IS NOT DELIVERY" COMMITTED §FOUR-V INSIDE ITSELF: a reader
> reporting an absence as a pass.** *An empty filter result is a hypothesis; mine was printed as a
> verdict.*
>
> ✅ **BOTH HALVES OF THE FIX ARE IN.** *The predicate is any owner. A row owner is searched in this
> brief; **a ROUND owner is resolved against that round's brief** — and `BRIEF-23.md` exists and
> claims keys five times, so the pass is real rather than trivial.* ⛔ **And when a round has no
> brief, the claim must live where rounds are recorded and outlive this file — `THE-ORDER.md` — or
> it is a finding.** *Driven: routing `Brick.issuer` to a `round 99` gives
> `⛔ round 99: 1 kind(s) · 1470 references routed to a round with no brief AND no entry in
> THE-ORDER.md — nothing will build them`, exit 1.*
>
> ⚑ **`S21d` IS CORRECT ON EVERY POINT AND IS NOT A FAULT.** *`jobs` has two columns because `D1`
> moves identity and nothing else; the 2,847 issuer/holder references are routed rather than built
> because `D2` routes rather than builds.* **It is named because `S21c` is the reason nobody noticed
> — and now something does: those 2,847 are checked against `BRIEF-23.md` on every run of `walk`.**

> # ⛔ **BOTH CONFIRMED ON THEIR OWN REPRODUCE COMMANDS, AND `S21b` UNDERCOUNTED. NEITHER IS REFUTED; BOTH ARE REPAIRED IN `D3`.**
> **`S21a` — driven: `id`, `label` and `uuid` appear `0` times inside `D3` against `18` file-wide.**
> *The pattern matches elsewhere in the file, so the absence is a finding and not an empty result —
> which is the distinction that makes this one worth acting on.* ⛔ **And its sharpest half is that
> `D3`'s OLD exit condition passes on the wrong answer**, so the repair is two assertions rather than
> a better sentence: *resolve ids back to labels before comparing, **and** assert separately that the
> stored value is not the label.* **Driven to fail both ways.**
>
> ⚑ **`S21b` IS CONFIRMED AND THERE ARE TWO, NOT ONE.** *`Post.venture` is used **0** times — and so
> is `Post.person`, `types.ts:459`, in exactly the same position: a cross-entity reference on the one
> table this round creates, in none of `D2`'s four classes, named by no row.* **The audit found one
> and the same reasoning finds the other**, which is the useful half of a seam audit: it is the
> *class* that was missed, not the instance.
>
> ⛔ **AND BOTH ARE THE SAME FAULT `§⓪` CALLS "THE KILLER", RECURRING INSIDE ITS OWN REPAIR: THE
> SENDER WAS REWRITTEN AND THE RECEIVER WAS NOT.** *`D1` was rewritten to rule that new references
> point at ids; `D3` was not told.* **A move is finished when the receiver is updated, which is `D3`'s
> own sentence about a different move two paragraphs up.**

<!-- appended by the desk's seam audit, 2026-09-22 — three lenses, adversarially verified.
     These are DESK findings about THIS brief, not product faults. Work them or refute them IN
     PLACE with the command that refutes them; a refutation is a close. -->

- [x] `S21a` — ⛔ **`D1 → D3`: `D1` says new references point at ids and `D3` never says what its columns hold.** `D1` carries *"New columns written from this round on point at the id"* and *"existing lookups keep their labels until their own round moves them."* **`D3` creates the posts table and its 247 keys and states the representation NOWHERE** — its body's only words on the subject are `Post.likes` being *"the handles of the people who liked it"*. ⛔ **And `D3`'s own exit condition is satisfied by the WRONG answer:** a field-for-field comparison against the generated array passes trivially if the columns store handles, because the array's `author` IS a handle — *and `REFERENCES members(label)` is legal Postgres, so "foreign key" does not disambiguate it either.* ⚑ **This is §⓪'s own "killer" fault recurring inside its own repair: the sender was rewritten and the receiver was not.** · **reproduce:** `cd /Users/kirillpovarenkin/pantara-live && awk 'NR>=443 && NR<=494' BRIEF-21.md | grep -cE '\b[Ii]ds?\b|label|uuid' ; grep -cE '\b[Ii]ds?\b' BRIEF-21.md` — *0 inside `D3` against 17 file-wide, so the pattern can match and its absence is a finding, not an empty result.*

- [x] `S21b` — ⛔ **`D2 → D3`: `Post.venture` is a cross-entity reference on the one table this round creates, and it belongs to none of `D2`'s four classes and is claimed by no row.** `types.ts` declares it; `D2` enumerates fifteen reference kinds and this is not among them; `D3` lists the fields it must preserve and does not name it. **It is used 0 times in the record today, which is exactly why it was missed — and a column that is empty now is the cheapest possible thing to get permanently wrong.** · **reproduce:** `cd /Users/kirillpovarenkin/pantara-live && grep -n 'venture?' src/lib/types.ts && grep -c 'venture' BRIEF-21.md`

- [x] `S21c` — ⛔ **`scripts/refs.mjs:150` — THE GATE YOU BUILT FOR "ROUTING IS NOT DELIVERY" IS BLIND TO THE MAJORITY OF ITS OWN SUBJECT, AND IT IS PRINTING GREEN.** The filter is `rows.filter((r) => /^D\d$/.test(r.owner))`, applied **before** the claim search — so **every kind whose owner names a ROUND rather than a ROW (`"round 23"`, `"round 26"`) is dropped before the check runs**, and the gate reports *"every owning row claims its keys"* about a population it never looked at. ⚑ **The gate also reads `BRIEF-21.md` and only that file**, so a key routed to another brief could never be checked even if the filter admitted it. ⛔ **THIS IS THE `D2` GUARD FAILING IN EXACTLY THE SHAPE `D2` EXISTS TO CATCH — a reader reporting an absence as a pass (§FOUR-V), and the desk wrote the row that asked for it.** **The fix is two-part and both halves are needed: widen the predicate to any owner, and resolve an owner that names a round against that round's brief rather than skipping it.** · **reproduce:** `cd /Users/kirillpovarenkin/pantara-live && sed -n '150p' scripts/refs.mjs && awk -F'\t' 'NR>1{print $(NF)}' notes/references.tsv | sort | uniq -c | sort -rn | head`

- [x] `S21d` — ⛔ **`db/migrations/0001_identity.sql` gives `jobs` two columns — `id` and `label` — and `D2` routed 2,847 references to a job's `issuer` and `holder` at "round 23", where no row claims them.** *That is correct for `D1`, which moves identity and nothing else, and it is correct for `D2`, which routes rather than builds.* ⚑ **It is named here because `S21c` is the reason nobody noticed: the gate that would have said so filtered the owner out.** **Nothing in this round changes — `D1` and `D2` are right. This line exists so the debt is on the record and the round that owns it inherits a named thing rather than a surprise.** ⛔ **Refute it by pointing at the row that claims them, and tick it.** · **reproduce:** `cd /Users/kirillpovarenkin/pantara-live && grep -A4 'create table if not exists jobs' db/migrations/0001_identity.sql && grep -c 'issuer' db/migrations/*.sql`

> ⚑ **HOW TO READ THESE.** They came from an audit aimed at nothing but the SEAMS between rows, because **all ten blocking faults found in five cold reads of this brief lived at a seam and not inside a row.** *The desk shipped this brief knowing more would be found — that is what this section is for, and an open line here blocks a turn on a clean tree or a dirty one.*
