# BRIEF-31 — THE RECORD SURVIVES BEING DEPLOYED

> **LIFT:** *After this round, the thing a member writes is still there on the next request, from a
> second process, after a redeploy — and if it is not, a screen says so and a person is told.*

⛔ **THIS IS THE LARGEST BLOCKER IN THE PRODUCT AND IT IS NOT A FEATURE.** *Everything below already
works on this machine. None of it survives leaving it.* **`.vercel/project.json` links this tree to a
deploy target today — `cat .vercel/project.json` names the project, and the id is deliberately not
typed here because it is his and it is one `vercel link` from being a different one** — *so the
distance between "it works" and "a stranger lost their account" is one command he is entitled to run.*

⛔ **AND THE BUILDER DOES NOT DEPLOY.** *"You never deploy, push or publish — he deploys"* —
`grep -n "never deploy, push or publish" CLAUDE.md` finds the line, **and the line number is not typed
because `CLAUDE.md` is edited every round.** **Every row below ends in something provable on this
machine, and where a row's end has a half that is his, the row says which half and the ledger names
it.** *`npm run ships` is the precedent and its own comment says it — `grep -n "his to confirm on the
first deploy" scripts/ships.mjs` — "the fourth — that the host installs what the lock file says — is
his to confirm on the first deploy."*

⛔ **EVERY CITATION BELOW OPENS FROM THIS TREE, AND THE TWO THAT DO NOT ARE WRITTEN IN FULL.**
*`arch/BACKEND.md` lives in the DESK's repository, not this one — **driven, `ls arch` from this tree
answers "No such file or directory"; run it rather than believing this sentence, and if it ever answers
with a listing, say what is in it before citing anything from it**.* **Wherever it is cited it is given
in full as `/Users/kirillpovarenkin/pantara-promptdesk/arch/BACKEND.md`, which opens from a shell in
this tree, and every quotation from it below is fetched by a `grep` for its words rather than by a line
number — the desk edits that file too.** ⚑ *`grep -n "pantara-promptdesk" src/lib/db/pg.ts` shows this
file already reaching for the same record in the tilde form `~/pantara-promptdesk/arch/BACKEND.md`,
which also opens; this brief uses the absolute one so nothing depends on whose home directory is
expanding it.* *Everything else — `CLAUDE.md`, `ROUND-25.md`, `STILL.md`, `notes/`, `scripts/`, `src/`
— is in this tree and opens as written.*

⛔ **AND THIS BRIEF NEVER NAMES WHICH BRIEF IS LIVE, INCLUDING ITSELF.** *The tree's law file is the
only home of that fact and it carries its own derivation:* `grep -- 'LIVE — START HERE' CLAUDE.md |
grep -E '^[[:space:]]*[|]'` *— the em dash is U+2014 and a hyphen is a silent miss.* **Run it before
you assume this brief is the one you are on. Every sentence below about another brief's state is a
`grep`, not a claim.**

---

## ⛔ WHAT WAS DRIVEN — 2026-09-24, in this tree, before a word of this was written

> ⛔ **THE BUILDER IS WRITING THIS TREE WHILE YOU READ THIS, SO EVERY COUNT BELOW CARRIES ITS COMMAND
> AND NONE OF THEM IS LOAD-BEARING.** *Driven during this brief's own cold read: `src/app` gained a
> page, `<Shell` mounts went 40 → 41 and `force-dynamic` went 54 → 55 inside twenty minutes — and
> every one of those numbers has moved again since.*
> **`grep -n "the same stale fact" scripts/chain.mjs` already rules on this — "a count of links in a
> file is the same stale fact as a route count".** ⚑ *Run the command. A row that turns on a number I
> typed is a row that will stop you for a reason that is mine, not the product's.*
>
> ⛔ **AND THE SAME GOES FOR A LINE NUMBER.** *A `file:line` survives below in exactly one case: it
> points at a line of PRODUCT SOURCE that a row actually changes, where you need to land on it. Every
> other citation — `package.json`, `.gitignore`, `next.config.ts`, the gate scripts, the law file, any
> other brief, and every import in a chain — is written as the `grep` that finds it.* **`package.json`
> is why: this brief once carried that file's line number in two places, the two disagreed, and the
> brief was marked faulty for a number that was correct when it was typed.**

| the fact | where |
|---|---|
| **The only store is a folder held open by one Node process.** `const DIR = process.env.PANTARA_DB_DIR ?? ".data/pantara"` · `mkdirSync(DIR, { recursive: true })` is the FIRST line of `boot()` · `new PGlite(DIR)` | `src/lib/db/pg.ts:77` · `:97` · `:102` |
| **It is real Postgres on real disk, not a toy.** `.data/pantara` carries `PG_VERSION`, `base/`, `global/`, `pg_commit_ts/`, and it is tens of megabytes — *the figure is not typed because it grows every time the dev server writes a row* | `ls .data/pantara` · `du -sh .data/pantara` |
| **A deploy ships ZERO rows.** `.data/` is ignored and **not one file under it is tracked** | `grep -n '^\.data/' .gitignore` · `git ls-files .data \| wc -l` *(drive it; if it is not `0`, rows ARE shipping and that changes `P3`)* |
| **An empty database is SILENT, not loud — the overlay is additive on top of the invented world.** The loader merges only non-null columns onto `MEMBER_BY_HANDLE` and pushes into `BRICKS`; with no rows the `for` body never runs, so it does nothing and — in its own words — *"never throws"* | `src/lib/db/members.ts:155-174` — *the merge loop, and it IS the line `P3` changes* · the "never throws" comment is a `grep`, not a range: `grep -n "never throws" src/lib/db/members.ts` ⛔ *(an earlier wording cited that comment as `:178-181` and it was already off by one — a comment is navigation, so it gets a command)* · `src/lib/db/jobs.ts:121-123` |
| **And the invented world is what most of `src/` reads.** `MEMBER_BY_HANDLE` and `BRICK_BY_CODE` are read across dozens of files, and **the page components that import `lib/seed` or `lib/content` DIRECTLY are about three quarters of the page components that exist.** ⛔ *Run both; the second number is `P3`'s starting population and it moved during this brief's own cold read* | `grep -rl MEMBER_BY_HANDLE src/ \| wc -l` · `grep -rl BRICK_BY_CODE src/ \| wc -l` · `find src/app -name page.tsx \| wc -l` · `grep -rl 'lib/seed\|lib/content' $(find src/app -name page.tsx) \| wc -l` |
| ⛔ **AND THE IMPORT GRAPH CANNOT SCOPE ANYTHING, WHICH IS WHY `P3` IS SCOPED BY THE SCREEN.** *Every page component but one reaches `src/lib/seed.ts` transitively, through the chrome: `Shell` → `MobileNav` → `prim` → `Picture` → `IdentitySquare` → `lib/seed`.* **"Reaches the fixture" is not a population — it is the product** | `P3` writes the five hops out as five `grep`s, *one per file* — **never as import line numbers, which one added import moves** |
| **The fallback banner only fires on a THROW.** `overlay()` calls `noteRead(name,false,e)` in a `.catch`; an empty table is not an error, so nothing is recorded and nothing renders | `src/lib/db/overlay.ts:53-61` · `src/lib/db/reached.ts:28-32` |
| **The banner is mounted everywhere, which is why its silence matters.** `<FellBack />` sits in `Shell`, and **all but a couple of the pages in `src/app` mount `<Shell`** — the count moved while this was written, the fact did not | `grep -n "<FellBack" src/components/Shell.tsx` · `grep -rln "<Shell" src/app \| wc -l` |
| **The migrations are read off disk by a path no bundler can follow.** `readdirSync(join(process.cwd(), "db/migrations"))`, and **not one `.sql` file is imported or required by any module**. ⛔ *The count is the single most volatile number in this brief — it was **26** at the first drive and **27** before this brief was finished, `0027_one_ask.sql` having been written the same evening. **Never type it; `P2` is written so no row turns on it*** | `src/lib/db/pg.ts:105-106` · `ls db/migrations/*.sql \| wc -l` · `grep -rnE 'from "[^"]*\.sql"\|require\([^)]*\.sql' src/` (nothing, exit `1`) |
| **`next.config.ts` is a dozen-odd lines and declares no `outputFileTracingIncludes`.** It declares the opposite — `serverExternalPackages: ["@electric-sql/pglite"]`, so the WASM database is left for Node to resolve at runtime | `grep -n "serverExternalPackages\|outputFileTracingIncludes" next.config.ts` *(the second finds nothing and exits `1`; if it finds something, tracing is already configured and `P2` starts from that)* |
| ⛔ **THE SHIPPING PACKAGE CONTRADICTS THE ARCHITECTURE RECORD, AND THIS ROW'S LINE NUMBER IS THE ONE THAT ALREADY MOVED.** `package.json` carries `"@electric-sql/pglite"` **inside `dependencies`, not `devDependencies`** — round 25 moved it there to close `F1`. ⛔ *An earlier wording typed the line number twice and the two disagreed, because a script was added to the file between the two reads.* **Compare the two commands' outputs: pglite's line falls after the `"dependencies"` line and that is the whole assertion.** The architecture record's §② rules it *"**dev only** — never ships"* and names the runtime driver `@neondatabase/serverless`, which appears in this tree **in comments only, never in an import** | `grep -n "electric-sql/pglite" package.json` · `grep -n '"dependencies"\|"devDependencies"' package.json` · `grep -rn "neondatabase" src/` *(read the hits — every one is inside a comment)* · `grep -n "dev only" /Users/kirillpovarenkin/pantara-promptdesk/arch/BACKEND.md` (§②) · `grep -n "MAY THE BACKEND ADD ONE PACKAGE" /Users/kirillpovarenkin/pantara-promptdesk/arch/BACKEND.md` (§⑨) · `grep -n "PGlite IS WASM" next.config.ts` *(the old rule, still stated in a comment there)* |
| **The file itself already says what the answer is.** *"Production is `@neondatabase/serverless` and is this file, replaced."* And the record's §④: *"Moving from PGlite to Neon, or from Neon to RDS, is one file."* | `grep -n "is this file, replaced" src/lib/db/pg.ts` · `grep -n "is one file" /Users/kirillpovarenkin/pantara-promptdesk/arch/BACKEND.md` |
| **Every request is a cold start.** `force-dynamic` appears in **fifty-odd files** under `src/app` — 54 at the first drive, 55 twenty minutes later, and it has moved again since. The architecture record's "37 of your routes" is stale by about half | `grep -rln force-dynamic src/app \| wc -l` · `grep -n "37 of your routes" /Users/kirillpovarenkin/pantara-promptdesk/arch/BACKEND.md` *(both places it says so)* |
| **There is no backup, no dump, no export, no snapshot, and no scheduled anything.** The search returns a few files and every one is unrelated — a drawing component and the two fixture modules. ⛔ **THE COMMAND IS IN `P4` AS A CODE BLOCK AND NOT IN THIS CELL, BECAUSE A TABLE CELL ESCAPES ITS PIPES** — *`grep -E` with a backslashed `\|` matches a literal pipe character, returns nothing, and exits `1`; copy it from `P4`, and if it comes back empty you have run the escaped one* | `P4`, "WHAT IS TRUE TODAY" — *and `P4` says to open each file it prints rather than trusting the word "unrelated"* |
| **The loss mode is not hypothetical and the evidence is on disk.** `pg.ts` catches `SIGTERM`/`SIGINT`/`SIGHUP` only. One `pkill` during round 21 left **tens of megabytes of Postgres unopenable**, and the corpse is still on disk beside the live one — *its directory name carries a timestamp, so it is found by glob and never typed* | `grep -n "SIGTERM" src/lib/db/pg.ts` *(the handler, and the comment above it records what the `pkill` cost)* · `du -sh .data/pantara .data/pantara-corrupt-*` |
| **Nobody is watching.** No `instrumentation.ts` at the repo root or in `src/`, so Next's `onRequestError` is unused. No Sentry, Datadog, OTel, pino or winston among the runtime dependencies. **Not one API route is a health or status route** | `ls instrumentation.ts src/instrumentation.ts` *(both "No such file"; if either exists, read it before `P5`)* · `node -e 'console.log(Object.keys(require("./package.json").dependencies))'` · `find src/app/api -name route.ts` *(read the list — count it, do not trust a number here)* |
| **`reachable()` exists and exactly one page asks it.** `/welcome` — and it is the only caller outside `db/pg.ts` itself. ⛔ *An earlier wording typed that page's line number and it was already wrong; the grep is the citation* | `grep -n "export async function reachable" src/lib/db/pg.ts` · `grep -rn "reachable(" src/` *(read every hit; the ones in `db/reached.ts` are comments, not callers)* |
| **Nobody currently knows whether this tree compiles.** Source files are newer than `.next/BUILD_ID`, and **both halves move while you read this** — the id is rewritten whenever the builder builds. ⛔ *Do not quote the number and do not quote the date — run both commands* | `ls -la .next/BUILD_ID` · `find src db -newer .next/BUILD_ID -type f \| wc -l` |
| ⛔ **AND THERE IS NO POSTGRES ON THIS MACHINE TO POINT ANYTHING AT.** `postgres`, `psql`, `pg_ctl`, `initdb`, `docker`, `podman`, `orbstack` and `brew` are **all absent** — `command -v` finds none of them. **`@electric-sql/pglite` is the only Postgres installed** | `for b in postgres psql pg_ctl initdb docker podman orbstack brew; do command -v $b; done` · `ls node_modules/@electric-sql/` = `pglite` |
| **The gate that guards a deploy asserts the fault.** `scripts/ships.mjs` §① *fails* if `@electric-sql/pglite` is missing from `dependencies` — so the gate currently demands the thing `P1` removes | `grep -n "electric-sql/pglite" scripts/ships.mjs` *(the `const DB` line, then the four assertions under it — this is the block `P6` rewrites)* |
| **There is no `.env.example`, though `.gitignore` whitelists one.** Every `PANTARA_*` variable read across `src/` is undocumented — *the count is not typed; the sorted list IS the answer, and `P1`'s ledger owes him all of it* | `grep -n "env.example" .gitignore` · `ls .env.example` *("No such file"; if it now exists, read it and say what it is missing)* · `grep -rho "PANTARA_[A-Z_]*" src/ \| sort -u` |

---

## ⛔ THE REFERENCE BASE — assemble it BEFORE the first line of `P3`

> ⛔ **NOTHING IS DESIGNED COLD, and this round is 90% backend precisely so that the 10% that is drawn
> gets its base properly.** *`P3` is the only row that puts anything new on a screen.*

**ANYTHING DRAWN NAMES `refero`, ALL THREE LAYERS, WITH THE IMAGES OPENED.** *Styles alone is the pass
this build has already run and it is why surfaces still read as generated — **styles explicitly do not
cover a record surface**.* For `P3` the three layers answer three different questions:

- **`refero_search_flows`** — how a product that has just been stood up carries a person through a
  record with nothing in it, rather than showing them a shell. **Open the flow.**
- **`refero_search_screens`** — the concrete surface: a first-run or empty-record state on a dense
  data product. ⛔ **Call `refero_get_screen_image` and LOOK AT IT.** *62 decompositions and 62 live
  URLs were collected in this project with **zero images opened**; that pass replicated a description
  of a design, which is why nothing it produced moves.*
- **`refero_search_styles`** — last, and only for the type and spacing of the sentence itself.

**Write what you took to `notes/the-empty-record.md`** as the base is assembled — the convention every
round in `notes/` already follows. *Name the screen, its URL, and the one thing you took from it.*

**ANYTHING THAT MOVES NAMES `motion.dev` / Motion+ FOR ITS MECHANISM AND `motion.theme.ts` FOR ITS
VALUES.** ⛔ **Read the token block rather than this sentence** — `grep -n "ease: \[" motion.theme.ts`
prints every named transition with its curve, one per line, *and the file is at the REPO ROOT, not
under `src/`.* At the drive that wrote this, the names were `snap` `ui` `gentle` `lively` `ambient`
`page` `signature`, all but `ambient` on one curve and `ambient` alone on another. **Use a token the
grep actually prints. Do not invent one, and do not assume the list is still that length** — *a round
that adds a token is exactly the kind of ordinary work this brief is written to survive.*

⚑ **AND THE DEFAULT FOR THIS ROUND IS STILLNESS.** *`STILL.md`'s rule, which `FellBack.tsx` already
obeys in writing — `grep -n "asking to be admired" src/components/FellBack.tsx STILL.md` finds it in
both: a failure state that animates is a failure state asking to be admired.* **An empty record and a
store that cannot be reached are both in that class.** If something moves, it is the arrival of
content, not the announcement of its absence.

> **THE GROUND IS PAPER.** ⛔ *Print the five tokens and their values rather than trusting a line
> number in a stylesheet a thousand lines long:*
>
>     grep -n 'color-paper\|color-ink:\|color-brand:\|color-sunk\|color-surface' src/app/globals.css
>     grep -n 'background: var(--color-paper)' src/app/globals.css   # the body carries paper
>
> At the drive that wrote this: **`--color-paper: #fbf9f7`** is the page ground and sits on the body ·
> **`--color-ink: #1b1420`** · **`--color-brand: #ff4d2e`**. ⛔ **A RECESS STEPS DOWN INTO
> `--color-sunk: #f2eeea`, NEVER UP INTO WHITE** — *an empty place is a recess, not a card.* ⚑
> *`--color-surface: #ffffff` is the CARD ground; it is not forbidden, it is simply not what an
> absence is drawn on.* **If the grep prints a value this brief does not, the grep is right.**

---

## THE ROWS

> ⛔ **EACH ROW STATES WHAT MUST BE TRUE WHEN IT CLOSES AND ALMOST NOTHING ABOUT HOW.** *Traps are
> NAMED, not solved. The construction is yours — six of eleven faults in `BRIEF-28`'s first three cold
> reads were this desk prescribing columns and indexes and getting the seams between rows wrong.*
>
> **Every row below is independently takeable in any order.** *Where one makes another easier it is
> said so; nothing below requires another row to have landed first.*

---

- [x] **P1 · THE STORE OUTLIVES THE PROCESS**

**THE END:** *Which store the product reads is decided by the environment and by nothing in the tree —
and against one store that two processes can both hold, two server processes started at the same time
see each other's work: an account created through the door on one is readable, signable-in and writable
on the other, and stopping and restarting both leaves every member, session, credential, invite, job
and settlement exactly where it was.* **And `npm run dev` is still one command that installs no daemon.**

⛔ **WHAT IS PROVED HERE AND WHAT IS HIS, BECAUSE THIS ROW IS THE ONE WHERE THEY SPLIT.** *Driven
today: `postgres`, `psql`, `pg_ctl`, `initdb`, `docker`, `podman`, `orbstack` and `brew` are **all
absent from this machine**, and `node_modules/@electric-sql/` holds exactly one package.* **So the two
processes sharing one store are proved here against whatever store you can stand up with no daemon
install — that is the row's construction and it is yours.** ⛔ **The HOSTED store is not provable here
at all**, and the round ledger must say so in the same breath as it names the variable, exactly the way
`grep -n "his to confirm on the first deploy" scripts/ships.mjs` shows that gate refusing to imply its
fourth claim. *A green tick on this row is not a statement about his host.*

⛔ **THE SHAPE IS ALREADY DECIDED AND THE DECISION IS IN THE FILE YOU ARE CHANGING.**
`grep -n "is this file, replaced" src/lib/db/pg.ts` — *"Production is `@neondatabase/serverless` and is
this file, replaced."* And `grep -n "is one file" /Users/kirillpovarenkin/pantara-promptdesk/arch/BACKEND.md`
— *"Moving from PGlite to Neon, or from Neon to RDS, is one file."* **You are not choosing an
architecture. You are cashing one that was ruled, priced and written down, and the price was one
runtime dependency.**

**WHAT IS TRUE TODAY:** `pg.ts:77` reads `PANTARA_DB_DIR` or falls to `.data/pantara`; `:97` calls
`mkdirSync` on it as the *first* line of `boot()`; `:102` constructs `new PGlite(DIR)`. **One folder,
one process, one writer.** Two `next start`s against it do not share rows; a serverless filesystem is
read-only, so `:97` is where a deploy dies before PGlite is ever constructed.

**NAMED TRAPS — do not solve them here:**

- ⛔ **THE CONNECTION STRING IS HIS AND SO IS THE ACCOUNT.** *His standing ruling: the builder builds
  all the tech, **he** organises rails and licences.* **Do not create a hosted account, and do not put
  a credential in this tree.** The row's end must be reachable with a URL supplied by the environment,
  and the round ledger must say plainly which environment variable he has to set and where.
- ⛔ **`npm run dev` MUST STAY ONE COMMAND.** *Both places the architecture record says so are found by
  `grep -n "no Docker\|There is no container runtime\|need \`npm run dev\` to work"
  /Users/kirillpovarenkin/pantara-promptdesk/arch/BACKEND.md`* — it names zero-daemons as the
  precondition for the served gates, and the driven row above says nothing that serves Postgres is
  installed here. *A local path is therefore not a convenience, it is a gate requirement — and it is
  the half of the end that this machine can actually prove.*
- ⛔ **`pg.ts:198` USES `db.transaction()` AND THE CHOICE WAS ABLATED, NOT ASSUMED** — bare
  `begin`/`commit` left **5 of 5 failed units' rows behind** against **0** (`pg.ts:183-197`). Whatever
  answers on the far side must keep that property; it is the shape of a `holds` row for a brick nobody
  claimed.
- ⛔ **`package.json` AND `scripts/ships.mjs` BOTH DEMAND THE OLD ANSWER, AND NEITHER LINE NUMBER IS
  WRITTEN HERE ON PURPOSE** — *an earlier wording of this brief typed that `package.json` line twice
  and the two copies disagreed, because the file moved between the two reads.* **Run
  `grep -n "electric-sql/pglite" package.json scripts/ships.mjs`: the gate fails if PGlite leaves
  `dependencies`.** **`P6` owns moving the gate, and `P6` is written so it does not care which order
  the two land in** — but closing this row while the gate still asserts the fault will read as a red
  that is actually a green, and *a crashed or stale check is not a failing one.*
- ⚑ **THE BOOT LEDGER AND THE `globalThis` HANDLE (`pg.ts:79-94`, `:142-143`) WERE BOTH DRIVEN INTO
  EXISTENCE.** Their comments carry what they cost. *A module-scope counter could only ever read 1.*

---

- [x] **P2 · THE MIGRATIONS TRAVEL WITH WHATEVER SHIPS**

**THE END:** *A production build, started from a directory that contains only what the build produced,
boots and applies **every `.sql` file in `db/migrations` at the moment of the build** against an empty
store — nobody copies a file by hand, and the run is recorded in `schema_migrations` so a second boot
applies none of them.*

⛔ **"EVERY FILE AT THE MOMENT OF THE BUILD" IS THE ACCEPTANCE AND A NUMBER IS NOT.** *`ls
db/migrations/*.sql | wc -l` answered **26** when this brief was started and **27** before it was
finished, and it has moved again since. A row that asserts a count is a row that goes red because the
builder beside you wrote a migration, which is exactly the fault `grep -n "the same stale fact"
scripts/chain.mjs` names in the gate chain's own words.* **Compare the directory listing to
`select version from schema_migrations`, not to anything written here.**

**WHAT IS TRUE TODAY:** `grep -n "readdirSync\|db/migrations" src/lib/db/pg.ts` shows the runner
building the path from `process.cwd()` and listing it with `readdirSync`. **Next's file tracing follows
imports. Nothing imports or requires a `.sql` file** — driven:

    grep -rnE 'from "[^"]*\.sql"|require\([^)]*\.sql' src/     # no output, exit 1

⛔ **If that ever prints a line, read it before you believe this row: something importing a migration
changes what the tracer already knows.** **Today the tracer has no reason to believe `db/migrations`
exists**, and `grep -n outputFileTracingIncludes next.config.ts` finds nothing there either. ⚑ *The
looser `grep -rn '\.sql"' src/` is NOT the command: it returns one line — the `.endsWith(".sql")`
filter inside the runner, which is a string test and not an import — and reading that one line as
"something imports a migration" is how this gets closed by mistake.* **Every file in that directory,
and zero of them traced.**

⚑ **AND THE END'S PHRASE NAMES SOMETHING THAT DOES NOT EXIST YET, DELIBERATELY.** *Driven:
`next.config.ts` declares no `output` mode at all and `.next/standalone` is "No such file or
directory" — so `next build` produces **no** self-contained directory today.* **Whether one comes to
exist, or the directory is assembled some other way, is the row's construction and it is yours. What
the end asserts is only that the migrations arrive without a human copying them.**

**NAMED TRAPS:**

- ⛔ **THE GATE THAT SHIPS CANNOT SEE THIS FAULT.** `npm run ships` starts the built product from the
  repo root, where `process.cwd()` happens to contain `db/migrations`. *It has passed over this the
  whole time.* **A run from the repo root proves nothing about this row** — the end says *a directory
  that contains only what the build produced*, and that phrasing is the assertion.
- ⛔ **AND `schema_migrations` IS A CONTRACT WITH A TOOL WE DO NOT RUN YET.** `pg.ts:72-74` chose that
  exact table name so a hosted Postgres's own CLI will not re-apply what already ran. *Whatever makes
  the files travel must not change what the runner writes into it.*
- ⚑ **`pg.ts:112-123` MAKES EACH MIGRATION ONE TRANSACTION**, and the comment says why: a migration
  that half-applies makes the next run's "already applied" check lie.

---

- [x] **P3 · A FRESH RECORD LOOKS FRESH**

**THE END:** *On a store whose migrations have run and which holds nothing but the one member who just
signed up, **a member walking the product is never shown a person, job, society, settlement or money
total that does not exist.** Every surface they can reach either shows what is actually there or says,
in the product's own words, that there is nothing yet and what would put something there.* **And the
invented record stays fully usable as the local development fixture — this row removes a lie, not a
fixture.**

⛔ **THE POPULATION IS NOT "THE RAIL", AND THAT WORD IS RETIRED FROM THIS ROW BECAUSE THE PRODUCT HAS
ALREADY SPENT IT.** *In this tree `the rail` is a named thing with a fixed meaning — a short
`DEFAULT_RAIL` array of destinations — and `readRail()` beside it lets a member pin or remove any of
them, so it is a browser preference and not even a fixed list.* **An earlier wording of this row said
"no place in the rail". Read literally, that scopes this row to those few screens.** ⛔ **It means every
screen.**

⚑ **AND THE GAP BETWEEN THE TWO READINGS IS ROUGHLY THE WHOLE ROW.** *Driven — run all three, take
none of the numbers:*

    find src/app -name page.tsx | wc -l                                       # every route
    grep -rl 'lib/seed\|lib/content' $(find src/app -name page.tsx) | wc -l   # direct fixture readers
    grep -n 'DEFAULT_RAIL\s*=' src/lib/rail.ts                                # the rail, all of it

⛔ **THE THIRD COMMAND IS A `grep`, NOT A `sed -n '38p'` — AND THAT IS NOT A STYLE PREFERENCE.** *An
earlier wording of this row printed the rail by line number, which is a typed line number wearing a
command's clothes: it goes silently wrong the moment an import is added above it, and prints whatever
is on line 38 as if it were the rail.* **At the last drive the routes were in the forties, about three
quarters of them importing the fixture directly, against a rail of six — so the narrow reading leaves
the large majority of surfaces free to present invented people to a stranger, and every rail
destination is inside the direct importers.** *The ratio is the point; the three numbers are not.*

⛔ **WHAT PUTS A SURFACE IN THIS ROW IS THE SCREEN, NOT THE IMPORT GRAPH — AND THE IMPORT GRAPH IS
PROVED USELESS FOR SCOPING IT.** *Follow the imports transitively and **every page component but one**
reaches `src/lib/seed.ts`. It does not take a script to see why; it takes five greps, and the chain runs
through the CHROME every page mounts.* ⛔ **THE HOPS ARE WRITTEN AS THE GREPS THAT FIND THEM AND NOT AS
LINE NUMBERS** — *an import line number is the most volatile citation there is: one added import at the
top of a chrome file moves every hop below it, and this chain is five files deep:*

    cd src/components
    grep -n 'MobileNav'      Shell.tsx          # the chrome every page mounts
    grep -n 'from "./prim"'  MobileNav.tsx
    grep -n 'from "./Picture"' prim.tsx
    grep -n 'IdentitySquare' Picture.tsx
    grep -n 'lib/seed'       IdentitySquare.tsx # the last hop

**Run them top to bottom; each one's output names the next file.** ⛔ *If a hop comes back empty the
chain has been re-cut — say what the file imports instead, and do not read an empty result as "the
chain is gone".* *(`src/app/throw-probe/page.tsx` — confirm with `ls` — exists only to throw for the
error-page round and is the one page component that does not reach the fixture;
`grep -rln "throw-probe" BRIEF-*.md` names the briefs that discuss it, this one included.)* ⚑ **AND THE
LAST HOP IS NOT AN ACCIDENT OF THE GRAPH — IT IS A FACE.** *That last grep prints
`import { MEMBER_BY_HANDLE } from "@/lib/seed"`, reached from `Avatar`, so an invented person's
likeness is one import away on every screen that has chrome.* **That is a fact for the row to hold, not
a population for it to use.**

**A surface is in this row when a member on an empty store can reach it AND it can put an invented
person, job, society, settlement or money total on screen.** *The direct importers are where to start
looking. They are not the definition, and the ledger states which surfaces were walked.*

⛔ **THIS IS THE FAULT THAT MAKES A DEPLOY DANGEROUS RATHER THAN MERELY BROKEN.** *A broken deploy
tells you it is broken. **This one does not.*** The ignored `.data/` means a deploy carries no rows;
the member loader merges only the columns a row actually has, and with no rows the loop body never
runs, so it merges nothing and **throws nothing** — `grep -n "never throws" src/lib/db/members.ts`
says so in as many words; the overlay records a fallback only in a `.catch`, and on success it calls
`noteRead(name, true)`, which **clears** the ledger — `grep -n "noteRead" src/lib/db/overlay.ts`
prints both calls, the clearing one and the recording one. **So the banner in `Shell` stays silent and
every page that reaches `lib/seed`/`lib/content` renders the invented members** — *`grep -n "invented
members" src/lib/db/members.ts` prints a comment naming a count; that is a COMMENT, not a measurement,
and no row below turns on the number* — **complete with their settlements and their standing, to a
real stranger, identically to a healthy product.**

**WHAT THE PRODUCT ALREADY KNOWS HOW TO SAY, and the row should reuse rather than reinvent:** the
vocabulary the empty-walk gate collected off the surfaces that already do this well — *`grep -n
"SAYS_NOTHING" scripts/empty.mjs` prints the regex, which carries* "nothing yet" · "nobody has" ·
"there is nothing" · "appears here when" · "fills from". **The three components already exist and are
found by name, never by line:**

    grep -n 'export function Empty\|export function Refusal' src/components/prim.tsx
    grep -n 'function Generated' src/components/Generated.tsx

*`prim.tsx` is hundreds of lines long and is edited most rounds, which is why `Empty` and `Refusal`
are cited by their declarations; `Generated` is the disclosure that a surface is drawn around an
invented life.* ⚑ *`Generated` is mounted on a handful of page components and no more; run
`grep -rl '<Generated' $(find src/app -name page.tsx)` and read the list, which is short.*
**The sentence exists. The condition that fires it does not, and the disclosure sits on a fraction of
the surfaces that would need it.**

**NAMED TRAPS:**

- ⛔ **`npm run empty` DOES NOT COVER THIS AND IT LOOKS LIKE IT DOES — AND IT IS THE UNDER-SCOPE IN
  CODE.** *`grep -n "Date.now().toString(36)\|rail-item" scripts/empty.mjs` shows both halves: it mints
  a brand-new handle, then reads its places off the page's own `a.rail-item` hrefs — its comment says
  so, "the rail, read off the page rather than listed here".* **That is the rail-only reading of this
  row, running as a gate inside the walk** — *confirm with `node -e 'console.log(require("./package.json").scripts.walk)' | grep -o 'empty.mjs'`,
  because the walk's link list is long and its line number in `package.json` moves whenever a script is
  added* — **so it is green constantly and a green `npm run empty` is not this row closing.** ⚑ *It
  also runs against whatever store the dev server holds, which on this machine is the seeded
  `.data/pantara` (`du -sh .data/pantara`): a new member with no rows is not an empty record.* **A gate
  that cannot express the truth forces the file to lie**, and this build has paid for that four times.
- ⛔ **THE ROUTES WHOSE WHOLE SUBJECT IS AN INVENTED PERSON, AND THIS ROW DOES NOT RULE ON THEM.**
  *`/record/[handle]`, `/life/[handle]`, `/pair/[handle]`, `/society/[id]`, `/brick/[code]`,
  `/venture/[id]`, `/call/[id]`, `/block/[id]` each take an identifier, and on an empty store every
  identifier the fixture minted still resolves — `MEMBER_BY_HANDLE` is built at module load from the
  generated record and the database only TOPS IT UP; `grep -n "MEMBER_BY_HANDLE" src/lib/db/members.ts`
  shows the build and the top-up together.* **Whether an invented handle should 404, or say what it is,
  or stay as it is because nothing links to it on an empty store, is the row's construction and it is
  yours** — *`notFound()` is already reached from a dozen-odd files under `src/app`;
  `grep -rln "notFound()" src/app` prints them and the list is worth reading before choosing.* ⛔ **What
  this trap must not do is quietly shrink the population: if a route is ruled out, the ledger names it
  and says why.**
- ⛔ **DOZENS OF FILES READ `MEMBER_BY_HANDLE` AND `BRICK_BY_CODE`** — *run
  `grep -rl MEMBER_BY_HANDLE src/ | wc -l` and `grep -rl BRICK_BY_CODE src/ | wc -l`; both moved during
  this brief's own cold read.* **A row that tries to edit them all is a round, not a row.** **The end
  above is about what a member sees, not about how many modules changed** — and `src/lib/network.ts`,
  `src/lib/atlas.ts`, `src/lib/match.ts` and `src/lib/tuning.ts` derive whole populations from that
  object, which is where a naive emptying produces `NaN` rather than a sentence. *The empty-walk gate's
  second assertion exists because of exactly that:* `grep -n "object Object" scripts/empty.mjs` *—
  "nothing reads `undefined`, `NaN`, `Infinity` or `[object Object]`".*
- ⛔ **THE FIXTURE IS NOT THE ENEMY.** *`D3` ruled it and `E1` ruled it again: if the database cannot
  be reached the generated record stands and the product does not go down because a column is missing.*
  **That ruling is about a store that FAILED. This row is about a store that is EMPTY.** Those are two
  different facts and the product currently cannot tell them apart — which is the row.
- ⚑ **THIS IS THE ONLY ROW THAT DRAWS.** The reference base above is not optional for it.

---

- [x] **P4 · THE DATA CAN BE PUT BACK**

**THE END:** *A copy of the store can be taken while the product is running, and that copy can be
opened into a fresh empty store and served — with every member, credential, session, invite, job and
settlement where it was. **Driven once, end to end, on this machine, before any member is let in**, and
the round ledger names where a copy lives and how often one is taken.*

**WHAT IS TRUE TODAY:** **nothing.** ⛔ *Drive it rather than taking the word "nothing" from a brief —
and read the hits, because the search is not empty:*

    grep -rlniE "pg_dump|dumpDataDir|snapshot|backup" scripts src

*At the last drive it returned a small handful of files and **every one was a false positive** — a
drawing component and the two fixture modules, none of which takes a copy of anything.* **Open each
file the command prints. If one of them is a real dump, this row starts somewhere else; if they are all
false positives, there is no dump, no export, no schedule, nowhere.**

⛔ **AND THE LOSS MODE IS NOT A WORRY, IT IS AN ARTEFACT ON DISK.** *`grep -n "SIGTERM" src/lib/db/pg.ts`
finds the handler — it catches `SIGTERM`, `SIGINT` and `SIGHUP`.* **It cannot catch `SIGKILL`, an OOM
kill, or a host that goes away** — and the comment above that line records what one ordinary `pkill`
already did to a live store: *real Postgres, unopenable.* **That corpse is still on disk beside the
live one; `du -sh .data/pantara .data/pantara-corrupt-*` prints both, and the corrupt directory's name
carries a timestamp, so it is reached by glob and never typed.** *Beta moves real money. A settlement
ledger with no way back is the one fault that cannot be apologised for.*

**NAMED TRAPS:**

- ⛔ **A RESTORE PROVED AGAINST AN EMPTY DATABASE PROVES NOTHING.** The end says *"every member,
  credential, session, invite, job and settlement where it was"* — so the copy has to be taken from a
  store that has rows a real journey put there, and the proof is reading them back, not exit code 0.
- ⛔ **THE ARCHITECTURE RECORD ALREADY NAMES THE EXIT — *"`pg_dump` is a real exit"*** —
  `grep -n "a real exit" /Users/kirillpovarenkin/pantara-promptdesk/arch/BACKEND.md`. *What it does not
  name is where a copy lives, who pays for it, or how often one is taken.* ⚑ **And `pg_dump` is not on
  this machine** — `command -v pg_dump` finds nothing and exits non-zero; *run it, because a host that
  has it changes this row's construction entirely* — **so the copy this row drives is taken with what
  the tree already has.** **Whether the copy lands somewhere he pays for is HIS** — name what you need
  in the ledger, do not open an account.
- ⛔ **A BACKUP NOBODY HAS RESTORED IS A FOLDER, NOT A BACKUP.** The word "driven" in the end is
  load-bearing.

---

- [ ] **P5 · WHEN IT BREAKS FOR A MEMBER, SOMEBODY KNOWS**

**THE END:** *A failure that reaches a member in production is recorded somewhere a person will
actually look, with enough to say what broke and for whom. And one request answers three things: the
product is up, its store is reachable, and its migrations are at the version this build expects.*

**WHAT IS TRUE TODAY:** **there is no `instrumentation.ts`** at the repo root or under `src/` —
`ls instrumentation.ts src/instrumentation.ts` says *No such file* for both, *and if either now exists,
read it before assuming this* — **so Next's `onRequestError` hook is unused**, which is the one place
the framework hands you every server-side throw for free. **No Sentry, Datadog, Bugsnag, Rollbar, OTel,
pino or winston** among the runtime dependencies —
`node -e 'console.log(Object.keys(require("./package.json").dependencies))'` prints the whole list and
it is short. **Every API route is a product route and not one is a health or status route** —
`find src/app/api -name route.ts` prints them; read the list rather than a count.
`grep -n "export async function reachable" src/lib/db/pg.ts` finds the probe, built and correct —
**and exactly one page in the product asks it** (`grep -rn "reachable(" src/`).

**NAMED TRAPS:**

- ⛔ **THE PRODUCT ALREADY HAS A FALLBACK LEDGER AND IT DESCRIBES ONE PROCESS.**
  `grep -n "globalThis" src/lib/db/reached.ts` — the ledger is kept there. *That was the right call for
  its job: a route handler and a page are two bundles and two copies of a module* — **but `globalThis`
  is per-instance, and most files under `src/app` are `force-dynamic`
  (`grep -rln force-dynamic src/app | wc -l`, against `find src/app -name page.tsx | wc -l`), so every
  request may be a different one.** A health answer assembled from it describes the lambda that
  happened to answer.
- ⛔ **"SOMEWHERE A PERSON WILL ACTUALLY LOOK" IS THE WHOLE ROW.** `console.error` into a log nobody
  opens is the state we are already in — *`grep -n "console.error" src/lib/db/overlay.ts` does exactly
  that, inside the `.catch` that also feeds the ledger* — and `ROUND-23` spent three dev-server
  restarts on a fault whose message existed and was thrown away.
- ⛔ **A HEALTH ROUTE THAT ANSWERS `200` BECAUSE THE PROCESS IS ALIVE IS A LIE WITH A GREEN TICK.** The
  end names three things on purpose. *A product whose store is gone is not up.* ⚑ **The third — "at the
  version this build expects" — needs the build to know the migration list, and today nothing pins
  one:** `grep -n "schema_migrations" src/lib/db/pg.ts` shows it records only what ran, and the
  expected set is whatever `ls db/migrations/*.sql` lists at build time. *`P2` makes that set travel;
  on THIS machine `process.cwd()` already contains it, so this row is provable here whether or not
  `P2` has landed.*
- ⚑ **IF THIS NEEDS A PAID SERVICE, IT IS HIS.** Name it in the ledger; do not sign up.

---

- [ ] **P6 · THE TREE BUILDS, AND THE GATE THAT GUARDS A DEPLOY IS TRUE ABOUT THE PRODUCT THAT EXISTS**

**THE END:** *`npm run build && npm run ships` passes on the tree as it stands, and `ships`'s database
claim is DERIVED from what the product actually reads rather than typed as a package name — so the same
gate is true both before and after `P1` lands, and neither order makes it green by accident.* **And its
own report states plainly which of its claims it proved and which one only he can — so nobody reads a
green tick as permission to deploy.**

⚑ **THAT WORDING IS THE ROW.** *The tempting end — "`ships` asserts the store the product actually
uses" — is an acceptance that cannot fail if this row is taken before `P1`: the store the product
actually uses today IS PGlite in `dependencies`, which is exactly what the gate already asserts.*
**A check that passes without being changed has not been changed.**

**WHAT IS TRUE TODAY:** `find src db -newer .next/BUILD_ID -type f | wc -l` is **not zero**, and both
halves of it move: *at the first drive `.next/BUILD_ID` was 23 September and the count was 184; hours
later the id had been rewritten and the count was 36; at the drive that hardened this brief it had been
rewritten again and the count was different a third time — the builder is building and writing in the
same window you are reading this in.* ⛔ **Run `ls -la .next/BUILD_ID` and the `find` yourself. Do not
quote a date and do not quote a number; the three readings above are this row's ARGUMENT, not its
citation.** ⚑ *And a fresh `BUILD_ID` is not this row: the row is `npm run build && npm run ships`
passing on the tree AS IT STANDS WHEN YOU TAKE IT, and `npm run dev` cannot tell you that.*
`grep -n "Turbopack\|green on it for twenty minutes" ROUND-25.md` records `reachable()` in
`db/reached.ts` pulling `node:fs` into a client chunk, **Turbopack failing the production build
outright**, and *"`npm run dev` had been green on it for twenty minutes."*
***The mode that ships is a different mode.***

⛔ **AND THE GATE NOW ASSERTS A FAULT AS IF IT WERE THE FIX.** `grep -n "electric-sql/pglite" scripts/ships.mjs`
prints the `const DB` line and the assertions under it: the gate fails when `@electric-sql/pglite` is
absent from `dependencies`. **That assertion was correct in round 25, when the fault was that the
deployed install contained no database at all** — *the same grep's first hit is inside the comment
block that carries that original fault verbatim; read it before you change the assertion.* It is the
opposite of correct once the store is not a folder in the deployment.

**NAMED TRAPS:**

- ⛔ **THIS ROW DOES NOT DEPLOY AND MUST NOT.** *`grep -n "Never deploy, publish, push" CLAUDE.md` —*
  "Never deploy, publish, push to a production host, or make anything reachable outside the local dev
  server." **Committing to the local git repository is normal work and is not a deployment.**
- ⛔ **`ships` COSTS A PRODUCTION BUILD AND IS DELIBERATELY OUTSIDE `npm run walk`** — *the gate says so
  in its own header:* `grep -n "NOT IN \`npm run walk\`" scripts/ships.mjs`. *The walk is the thing run
  between every two lines of work; **its link count is `node scripts/chain.mjs --count`** — and
  `grep -n "the same stale fact" scripts/chain.mjs` is explicit that a typed count is a stale fact,
  which is why it is a command here and not a number.* ⚑ *It answered 52 at the first drive, 55 hours
  later, and a different number again when this brief was hardened — three readings, which is the rule
  proving itself three times.* **Do not put this in the walk.**
- ⛔ **AND THE FOURTH CLAIM STAYS HIS.** *`grep -n "his to confirm on the first deploy" scripts/ships.mjs`
  — the gate already refused to imply it:* whether the host installs what the lock file says is
  confirmed on his first deploy and nowhere else.

---

## § AUDIT

> **Late findings land here as lines, and an open line blocks the turn.** *The channel was `BRIEF-21`'s
> and it works — `grep -n "§ AUDIT" BRIEF-21.md` finds the original, and the line number is not typed
> here because a brief that is still taking late findings is still growing.*

*(none yet — this section is opened, not filled)*

---

## ⛔ WHAT THIS BRIEF DELIBERATELY DOES NOT HOLD, AND WHY

**① THE CLOCK — AND THE DESK GOT THIS WRONG ONCE, SO HERE IS WHAT IS ACTUALLY TRUE.**
`grep -n "export const NOW" src/lib/taxonomy.ts` still pins `NOW` to a September 2026 constant, *but it
no longer breaks session expiry, reset-code expiry or the rate-limit windows.* ⛔ **Drive it — one
command, and it is the citation:**

    grep -rn "ROUND 30 · M1" src/lib/db/

*Every hit it prints is a comment written in the PAST tense — "This read `NOW`, the fixture pin … so
the comparison **was** a constant false" — across the session, reset and rate-limit modules.* ⛔ *An
earlier wording named those three files with line numbers and one of them was already off by one.*
**Whether the row that did it is closed is a question for `grep -n "^- \[" BRIEF-30.md`, not for this
paragraph.** The pin survives on purpose: that row's own trap says it also dates the generated record,
which must stay reproducible. **Nothing in this round touches that line, and no row below depends on
it.**

**② THE ERROR PAGE — AND IT LANDED WHILE THIS BRIEF WAS BEING COLD-READ, WHICH IS THE POINT.** ⛔ **This
paragraph states NO brief's state and NO row's state. It states two commands:**

    find src \( -name error.tsx -o -name not-found.tsx -o -name global-error.tsx \)
    grep -n "^- \[" BRIEF-30.md

*At the first drive the `find` returned **nothing**; by the second it returned an error page, a
global-error page and a not-found page, alongside a new `src/components/Broke.tsx` (`ls` it).* ⚑ **THIS
PARAGRAPH HAS BEEN WRONG ABOUT THAT OTHER BRIEF TWICE IN ONE EVENING** — *it called the error-page row
open after it closed, then named a different row as the only one left open, which stopped being true
within the hour. Both wordings were correct when written and stale when read, which is the entire
reason this pass exists.* ⛔ **The second command is the answer to "what is open there"; this brief is
not, and neither is any sentence in it.** *If you need the commit as well, `git log --oneline --grep="M2"`
finds it without a hash being typed here.* `P5` here owns *whether anyone finds out*, which is the
other half and does not touch the same files.

**③ THE INVITE DOOR AND THE MAIL PROVIDER.** *The door rows — issuing an invitation and shutting it
again, and getting back in — were taken in an earlier round; `grep -n "^- \[" BRIEF-29.md` is where
their state lives, and no line number for them is typed here.* **What remains is configuration and a
licence: `PANTARA_MAIL_URL`/`PANTARA_MAIL_KEY` need a real provider, which is HIS** — *the builder
builds all the tech, he organises rails and licences.* ⛔ **A code that never leaves the building is a
launch blocker and it is not one a builder can close.**

**④ THE ENVIRONMENT CONTRACT.** ⛔ **The list is a command, never a typed set, precisely because `P1`
adds one to it** — *`grep -rho "PANTARA_[A-Z_]*" src/ | sort -u` prints every variable the product
reads, and at the last drive they covered the database directory, the invite gate, mail, payout and a
support address.* *`grep -n "env.example" .gitignore` whitelists an `.env.example` that `ls .env.example`
says is "No such file or directory" — drive both; if the file now exists, the gap is what it omits
rather than that it is missing.* **And a deployed Pantara with no configuration at all currently has
its invite gate OFF** — *`grep -n "INVITE_ONLY" src/lib/db/invites.ts` shows the check is
`=== "1"`, so unset means open.* **This belongs in the same act as `P1`'s connection string and is
deliberately left to the ledger rather than made a seventh row** — *six rows is the ceiling this form
sets, and an incomplete list of variables written down is worse than none.* ⚑ **`P1`'s ledger must name
every variable the command above prints, including the ones this round did not introduce.**

**⑤ WHAT TWO INSTANCES DO TO DERIVED POPULATIONS.** `src/lib/network.ts`, `src/lib/atlas.ts`,
`src/lib/match.ts` and `src/lib/tuning.ts` compute whole populations over module-level objects. **`P1` makes the STORE shared;
it does not make those caches agree.** *That is a real fault and it is a round of its own — naming it
here so the next sweep does not re-discover it as new.*

**⑥ MONEY.** `PANTARA_PAYOUT_URL` and `PANTARA_PAYOUT_KEY` are read in this tree and **beta moves real
money.** *Custody, the payments partner and who releases funds are his, are on the queue as `R26` and
`R-LOCK`, and nothing here touches them.* ⛔ **`P4` exists because of money and stops there.**
