# BRIEF-31 — THE RECORD SURVIVES BEING DEPLOYED

> **LIFT:** *After this round, the thing a member writes is still there on the next request, from a
> second process, after a redeploy — and if it is not, a screen says so and a person is told.*

⛔ **THIS IS THE LARGEST BLOCKER IN THE PRODUCT AND IT IS NOT A FEATURE.** *Everything below already
works on this machine. None of it survives leaving it.* **`.vercel/project.json` links this tree to a
deploy target today** — `prj_fPsSr6k1vQhFr1eLVSFhF2wOZaWo` — *so the distance between "it works" and
"a stranger lost their account" is one command he is entitled to run.*

⛔ **AND THE BUILDER DOES NOT DEPLOY.** `CLAUDE.md:150` — *"You never deploy, push or publish — he
deploys."* **Every row below ends in something provable on this machine, and where a row's end has a
half that is his, the row says which half and the ledger names it.** *`npm run ships` is the precedent
and its own comment at `scripts/ships.mjs:20-22` says it: "the fourth — that the host installs what the
lock file says — is his to confirm on the first deploy."*

⛔ **EVERY CITATION BELOW OPENS FROM THIS TREE, AND THE TWO THAT DO NOT ARE WRITTEN IN FULL.**
*`arch/BACKEND.md` lives in the DESK's repository, not this one — `ls arch` here is "No such file or
directory".* **Wherever it is cited it is given as `/Users/kirillpovarenkin/pantara-promptdesk/arch/BACKEND.md`,
which is the same form `src/lib/db/pg.ts:3-4` already uses.** *Everything else — `CLAUDE.md`,
`ROUND-25.md`, `STILL.md`, `notes/`, `scripts/`, `src/` — is in this tree and opens as written.*

---

## ⛔ WHAT WAS DRIVEN — 2026-09-24, in this tree, before a word of this was written

> ⛔ **THE BUILDER IS WRITING THIS TREE WHILE YOU READ THIS, SO EVERY COUNT BELOW CARRIES ITS COMMAND
> AND NONE OF THEM IS LOAD-BEARING.** *Driven during this brief's own cold read: `src/app` gained a
> page, `<Shell` mounts went 40 → 41 and `force-dynamic` went 54 → 55 inside twenty minutes.*
> **`scripts/chain.mjs:23` already rules on this — "a count of links in a file is the same stale fact
> as a route count".** ⚑ *Run the command. A row that turns on a number I typed is a row that will
> stop you for a reason that is mine, not the product's.*

| the fact | where |
|---|---|
| **The only store is a folder held open by one Node process.** `const DIR = process.env.PANTARA_DB_DIR ?? ".data/pantara"` · `mkdirSync(DIR, { recursive: true })` is the FIRST line of `boot()` · `new PGlite(DIR)` | `src/lib/db/pg.ts:77` · `:97` · `:102` |
| **It is real Postgres on real disk, not a toy.** `.data/pantara` is **61MB** and carries `PG_VERSION`, `base/`, `global/`, `pg_commit_ts/` | `ls .data/pantara` · `du -sh` |
| **A deploy ships ZERO rows.** `.gitignore:21` is `.data/` and `git ls-files .data \| wc -l` returns **0** | `.gitignore:21` |
| **An empty database is SILENT, not loud — the overlay is additive on top of the invented world.** The loader merges only non-null columns onto `MEMBER_BY_HANDLE` and pushes into `BRICKS`; with no rows the `for` body never runs, so it does nothing and — in its own words — *"never throws"* | `src/lib/db/members.ts:155-174` · the "never throws" comment at `:178-181` · `src/lib/db/jobs.ts:121-123`, `:131` |
| **And the invented world is what most of `src/` reads.** `MEMBER_BY_HANDLE` — **75 files**. `BRICK_BY_CODE` — **16**. **32 page components reach `lib/seed` or `lib/content`, out of the low forties that exist** | `grep -rl MEMBER_BY_HANDLE src/ \| wc -l` · `grep -rl 'lib/seed\|lib/content' $(find src/app -name page.tsx) \| wc -l` |
| **The fallback banner only fires on a THROW.** `overlay()` calls `noteRead(name,false,e)` in a `.catch`; an empty table is not an error, so nothing is recorded and nothing renders | `src/lib/db/overlay.ts:53-61` · `src/lib/db/reached.ts:28-32` |
| **The banner is mounted everywhere, which is why its silence matters.** `<FellBack />` sits in `Shell`, and **all but a couple of the pages in `src/app` mount `<Shell`** — the count moved while this was written, the fact did not | `src/components/Shell.tsx:110` · `grep -rln "<Shell" src/app \| wc -l` |
| **The migrations are read off disk by a path no bundler can follow.** `readdirSync(join(process.cwd(), "db/migrations"))` — **26 `.sql` files**, and not one of them is imported by any module | `src/lib/db/pg.ts:105-106` · `ls db/migrations/*.sql \| wc -l` = 26 |
| **`next.config.ts` is 13 lines and declares no `outputFileTracingIncludes`.** It declares the opposite — `serverExternalPackages: ["@electric-sql/pglite"]`, so the WASM database is left for Node to resolve at runtime | `next.config.ts:10` |
| ⛔ **THE SHIPPING PACKAGE CONTRADICTS THE ARCHITECTURE RECORD.** `package.json:84` carries `"@electric-sql/pglite": "^0.5.8"` in **`dependencies`** — round 25 moved it there to close `F1`. The architecture record's §② rules it *"**dev only** — never ships"* and names the runtime driver `@neondatabase/serverless`, which appears in this tree **only in three comments**. ⚑ *`next.config.ts:6-9` still states the old rule in a comment too* | `package.json:83-84` · `/Users/kirillpovarenkin/pantara-promptdesk/arch/BACKEND.md:43` (§②) and `:161` (§⑨) · `src/lib/db/pg.ts:19,40` · `src/lib/db/secret.ts:4` |
| **The file itself already says what the answer is.** *"Production is `@neondatabase/serverless` and is this file, replaced."* And the record's §④: *"Moving from PGlite to Neon, or from Neon to RDS, is one file."* | `src/lib/db/pg.ts:19-20` · `/Users/kirillpovarenkin/pantara-promptdesk/arch/BACKEND.md:72` |
| **Every request is a cold start.** `force-dynamic` appears in **fifty-odd files** under `src/app` — 54 at the first drive, 55 twenty minutes later. The architecture record's "37 of your routes" is stale by about half | `grep -rln force-dynamic src/app \| wc -l` · `/Users/kirillpovarenkin/pantara-promptdesk/arch/BACKEND.md:42`, `:161` |
| **There is no backup, no dump, no export, no snapshot, and no scheduled anything.** `grep -rlniE "pg_dump\|dumpDataDir\|snapshot\|backup" scripts src` returns **three** files and all three are unrelated — `draw.tsx`, `seed.ts`, `content.ts` | driven |
| **The loss mode is not hypothetical and the evidence is on disk.** `pg.ts` catches `SIGTERM`/`SIGINT`/`SIGHUP` only. One `pkill` during round 21 left **39MB of Postgres unopenable**, and the corpse is still beside the live one at `.data/pantara-corrupt-1790115075` | `src/lib/db/pg.ts:144-160` · `du -sh .data/pantara-corrupt-1790115075` = 39M |
| **Nobody is watching.** No `instrumentation.ts` at the repo root or in `src/` (`ls` on both: No such file), so Next's `onRequestError` is unused. No Sentry, Datadog, OTel, pino or winston among the **8 runtime dependencies**. **12 API routes and not one is a health or status route** | `find src/app/api -name route.ts` |
| **`reachable()` exists and exactly one page asks it.** `/welcome` — and it is the only caller outside `db/pg.ts` itself | `src/lib/db/pg.ts:218-221` · `src/app/welcome/page.tsx:109` · `grep -rn "reachable(" src/` |
| **Nobody currently knows whether this tree compiles.** `.next/BUILD_ID` is **23 Sep 19:47** and the count of source files newer than it was **184 when this was driven and is still rising**. ⛔ *Do not quote the number — run the command* | `find src db -newer .next/BUILD_ID -type f \| wc -l` |
| ⛔ **AND THERE IS NO POSTGRES ON THIS MACHINE TO POINT ANYTHING AT.** `postgres`, `psql`, `pg_ctl`, `initdb`, `docker`, `podman`, `orbstack` and `brew` are **all absent** — `command -v` finds none of them. **`@electric-sql/pglite` is the only Postgres installed** | `for b in postgres psql pg_ctl initdb docker podman orbstack brew; do command -v $b; done` · `ls node_modules/@electric-sql/` = `pglite` |
| **The gate that guards a deploy asserts the fault.** `scripts/ships.mjs` §① *fails* if `@electric-sql/pglite` is missing from `dependencies` — so the gate currently demands the thing `P1` removes | `scripts/ships.mjs:44-48`, the assertion at `:45` |
| **There is no `.env.example`, though `.gitignore:19` whitelists one.** Seven `PANTARA_*` variables are read across `src/` and none is written down anywhere | `.gitignore:19` · `grep -rhno "PANTARA_[A-Z_]*" src` |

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
VALUES.** The theme holds **seven named transitions** — `snap` `ui` `gentle` `lively` `ambient` `page`
`signature` — and **six of the seven sit on one curve, `[0.16, 1, 0.3, 1]`**; `ambient` alone is
`[0.45, 0, 0.15, 1]` (`motion.theme.ts:103-109` — all seven, `signature` included).
**Use one of the seven. Do not invent an eighth.**

⚑ **AND THE DEFAULT FOR THIS ROUND IS STILLNESS.** *`STILL.md`'s rule, which `FellBack.tsx:17` already
obeys in writing: a failure state that animates is a failure state asking to be admired.* **An empty
record and a store that cannot be reached are both in that class.** If something moves, it is the
arrival of content, not the announcement of its absence.

> **THE GROUND IS PAPER:** `src/app/globals.css:18` `--color-paper: #fbf9f7` — and it is on the body
> at `:230` · `:21` `--color-ink: #1b1420` · `:10` `--color-brand: #ff4d2e`. ⛔ **A RECESS STEPS DOWN
> INTO `--color-sunk: #f2eeea` (`:20`), NEVER UP INTO WHITE** — *an empty place is a recess, not a
> card.* ⚑ *`--color-surface: #ffffff` exists at `:19` and is the CARD ground; it is not forbidden,
> it is simply not what an absence is drawn on.*

---

## THE ROWS

> ⛔ **EACH ROW STATES WHAT MUST BE TRUE WHEN IT CLOSES AND ALMOST NOTHING ABOUT HOW.** *Traps are
> NAMED, not solved. The construction is yours — six of eleven faults in `BRIEF-28`'s first three cold
> reads were this desk prescribing columns and indexes and getting the seams between rows wrong.*
>
> **Every row below is independently takeable in any order.** *Where one makes another easier it is
> said so; nothing below requires another row to have landed first.*

---

- [ ] **P1 · THE STORE OUTLIVES THE PROCESS**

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
`scripts/ships.mjs:20-22` refuses to imply its fourth claim. *A green tick on this row is not a
statement about his host.*

⛔ **THE SHAPE IS ALREADY DECIDED AND THE DECISION IS IN THE FILE YOU ARE CHANGING.** `src/lib/db/pg.ts:19-20`:
*"Production is `@neondatabase/serverless` and is this file, replaced."*
`/Users/kirillpovarenkin/pantara-promptdesk/arch/BACKEND.md:72`: *"Moving from PGlite to Neon, or from
Neon to RDS, is one file."* **You are not choosing an architecture. You are cashing one that was ruled,
priced and written down, and the price was one runtime dependency.**

**WHAT IS TRUE TODAY:** `pg.ts:77` reads `PANTARA_DB_DIR` or falls to `.data/pantara`; `:97` calls
`mkdirSync` on it as the *first* line of `boot()`; `:102` constructs `new PGlite(DIR)`. **One folder,
one process, one writer.** Two `next start`s against it do not share rows; a serverless filesystem is
read-only, so `:97` is where a deploy dies before PGlite is ever constructed.

**NAMED TRAPS — do not solve them here:**

- ⛔ **THE CONNECTION STRING IS HIS AND SO IS THE ACCOUNT.** *His standing ruling: the builder builds
  all the tech, **he** organises rails and licences.* **Do not create a hosted account, and do not put
  a credential in this tree.** The row's end must be reachable with a URL supplied by the environment,
  and the round ledger must say plainly which environment variable he has to set and where.
- ⛔ **`npm run dev` MUST STAY ONE COMMAND.**
  `/Users/kirillpovarenkin/pantara-promptdesk/arch/BACKEND.md:43` and `:161` both name zero-daemons as
  the precondition for **five of the twelve gates**, and the driven row above says nothing that serves
  Postgres is installed here. *A local path is therefore not a convenience, it is a gate requirement —
  and it is the half of the end that this machine can actually prove.*
- ⛔ **`pg.ts:198` USES `db.transaction()` AND THE CHOICE WAS ABLATED, NOT ASSUMED** — bare
  `begin`/`commit` left **5 of 5 failed units' rows behind** against **0** (`pg.ts:183-197`). Whatever
  answers on the far side must keep that property; it is the shape of a `holds` row for a brick nobody
  claimed.
- ⛔ **`package.json:84` AND `scripts/ships.mjs:45` BOTH DEMAND THE OLD ANSWER.** The gate fails if
  PGlite leaves `dependencies`. **`P6` owns moving the gate, and `P6` is written so it does not care
  which order the two land in** — but closing this row while the gate still asserts the fault will read
  as a red that is actually a green, and *a crashed or stale check is not a failing one.*
- ⚑ **THE BOOT LEDGER AND THE `globalThis` HANDLE (`pg.ts:79-94`, `:142-143`) WERE BOTH DRIVEN INTO
  EXISTENCE.** Their comments carry what they cost. *A module-scope counter could only ever read 1.*

---

- [ ] **P2 · THE MIGRATIONS TRAVEL WITH WHATEVER SHIPS**

**THE END:** *A production build, started from a directory that contains only what the build produced,
boots and applies all 26 migrations against an empty store — nobody copies a file by hand, and the run
is recorded in `schema_migrations` so a second boot applies none of them.*

**WHAT IS TRUE TODAY:** `pg.ts:105-106` builds the path from `process.cwd()` and lists it with
`readdirSync`. **Next's file tracing follows imports. Nothing imports a `.sql` file** — driven:
`grep -rn '\.sql"' src/` finds no import or require — **so the tracer has no reason to believe
`db/migrations` exists**, and `next.config.ts` is thirteen lines with no `outputFileTracingIncludes` in
it. **26 files. Zero of them traced.**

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

- [ ] **P3 · A FRESH RECORD LOOKS FRESH**

**THE END:** *On a store whose migrations have run and which holds nothing else, no place in the rail
presents an invented member, job, society, settlement or money total as something that happened. Every
such place either shows what is actually there or says, in the product's own words, that there is
nothing yet and what would put something there.* **And the invented record stays fully usable as the
local development fixture — this row removes a lie, not a fixture.**

⛔ **THIS IS THE FAULT THAT MAKES A DEPLOY DANGEROUS RATHER THAN MERELY BROKEN.** *A broken deploy
tells you it is broken. **This one does not.*** `.gitignore:21` means a deploy carries no rows;
`db/members.ts:155-174` merges only the columns a row actually has, and with no rows the loop body
never runs, so it merges nothing and **throws nothing** (`:178-181` says so in as many words);
`db/overlay.ts:53-61` records a fallback only in a `.catch`, and on success it calls `noteRead(name,
true)` at `:54`, which **clears** the ledger. **So the banner at `Shell.tsx:110` stays silent and the
32 pages that reach `lib/seed`/`lib/content` render the 65 invented members — `src/lib/db/members.ts:157`
names them — complete with their settlements and their standing, to a real stranger, identically to a
healthy product.**

**WHAT THE PRODUCT ALREADY KNOWS HOW TO SAY, and the row should reuse rather than reinvent:** the
vocabulary `scripts/empty.mjs:35-39` collected off the surfaces that already do this well — the
`SAYS_NOTHING` regex at `:39` carries *"nothing yet" · "nobody has" · "there is nothing" · "appears
here when" · "fills from"*. **`Empty` is built at `src/components/prim.tsx:423` and `Refusal` at
`:411`. The sentence exists; the condition that fires it does not.**

**NAMED TRAPS:**

- ⛔ **`npm run empty` DOES NOT COVER THIS AND IT LOOKS LIKE IT DOES.** *`scripts/empty.mjs:33` mints a
  brand-new handle and walks the rail — **against whatever store the running dev server holds, which on
  this machine is the seeded 61MB `.data/pantara`**.* A new member with no rows is not an empty record.
  **A gate that cannot express the truth forces the file to lie**, and this build has paid for that
  four times.
- ⛔ **75 FILES READ `MEMBER_BY_HANDLE` AND 16 READ `BRICK_BY_CODE`.** *A row that tries to edit 75
  files is a round, not a row.* **The end above is about what a member sees, not about how many
  modules changed** — and `src/lib/network.ts`, `src/lib/atlas.ts`, `src/lib/match.ts` and
  `src/lib/tuning.ts` derive whole populations from that object, which is where a naive emptying
  produces `NaN` rather than a sentence. *`scripts/empty.mjs:15`'s second assertion — "nothing reads
  `undefined`, `NaN`, `Infinity` or `[object Object]`" — exists because of exactly that.*
- ⛔ **THE FIXTURE IS NOT THE ENEMY.** *`D3` ruled it and `E1` ruled it again: if the database cannot
  be reached the generated record stands and the product does not go down because a column is missing.*
  **That ruling is about a store that FAILED. This row is about a store that is EMPTY.** Those are two
  different facts and the product currently cannot tell them apart — which is the row.
- ⚑ **THIS IS THE ONLY ROW THAT DRAWS.** The reference base above is not optional for it.

---

- [ ] **P4 · THE DATA CAN BE PUT BACK**

**THE END:** *A copy of the store can be taken while the product is running, and that copy can be
opened into a fresh empty store and served — with every member, credential, session, invite, job and
settlement where it was. **Driven once, end to end, on this machine, before any member is let in**, and
the round ledger names where a copy lives and how often one is taken.*

**WHAT IS TRUE TODAY:** **nothing.** `grep -rlniE "pg_dump|dumpDataDir|snapshot|backup" scripts src`
returns three files and all three are false positives. **No dump, no export, no schedule, nowhere.**

⛔ **AND THE LOSS MODE IS NOT A WORRY, IT IS AN ARTEFACT ON DISK.** `pg.ts:144-160` catches `SIGTERM`,
`SIGINT` and `SIGHUP`. **It cannot catch `SIGKILL`, an OOM kill, or a host that goes away** — and the
comment at `:146-153` records what one ordinary `pkill` already did: *"39MB of real Postgres,
unopenable."* **That copy is still sitting at `.data/pantara-corrupt-1790115075` beside the live 61MB
one.** *Beta moves real money. A settlement ledger with no way back is the one fault that cannot be
apologised for.*

**NAMED TRAPS:**

- ⛔ **A RESTORE PROVED AGAINST AN EMPTY DATABASE PROVES NOTHING.** The end says *"every member,
  credential, session, invite, job and settlement where it was"* — so the copy has to be taken from a
  store that has rows a real journey put there, and the proof is reading them back, not exit code 0.
- ⛔ **THE ARCHITECTURE RECORD ALREADY NAMES THE EXIT — *"`pg_dump` is a real exit"*, at
  `/Users/kirillpovarenkin/pantara-promptdesk/arch/BACKEND.md:42`.** *What it does not name is where a
  copy lives, who pays for it, or how often one is taken.* ⚑ **And `pg_dump` is not on this machine** —
  `command -v pg_dump` finds nothing — *so the copy this row drives is taken with what the tree
  already has.* **Whether the copy lands somewhere he pays for is HIS** — name what you need in the
  ledger, do not open an account.
- ⛔ **A BACKUP NOBODY HAS RESTORED IS A FOLDER, NOT A BACKUP.** The word "driven" in the end is
  load-bearing.

---

- [ ] **P5 · WHEN IT BREAKS FOR A MEMBER, SOMEBODY KNOWS**

**THE END:** *A failure that reaches a member in production is recorded somewhere a person will
actually look, with enough to say what broke and for whom. And one request answers three things: the
product is up, its store is reachable, and its migrations are at the version this build expects.*

**WHAT IS TRUE TODAY:** **there is no `instrumentation.ts`** at the repo root or under `src/` — `ls` on
both says *No such file* — **so Next's `onRequestError` hook is unused**, which is the one place the
framework hands you every server-side throw for free. **No Sentry, Datadog, Bugsnag, Rollbar, OTel,
pino or winston** among the 8 runtime dependencies. **Twelve API routes and not one of them is a health
or status route.** `reachable()` is built and correct at `pg.ts:218-221` — **and exactly one page in
the product asks it.**

**NAMED TRAPS:**

- ⛔ **THE PRODUCT ALREADY HAS A FALLBACK LEDGER AND IT DESCRIBES ONE PROCESS.** `db/reached.ts:24-25`
  keeps it on `globalThis`. *That was the right call for its job — a route handler and a page are two
  bundles and two copies of a module* — **but `globalThis` is per-instance, and fifty-odd files under
  `src/app` are `force-dynamic`, so every request may be a different one.** A health answer assembled
  from it describes the lambda that happened to answer.
- ⛔ **"SOMEWHERE A PERSON WILL ACTUALLY LOOK" IS THE WHOLE ROW.** `console.error` into a log nobody
  opens is the state we are already in — `db/overlay.ts:60` does exactly that, and `ROUND-23` spent
  three dev-server restarts on a fault whose message existed and was thrown away.
- ⛔ **A HEALTH ROUTE THAT ANSWERS `200` BECAUSE THE PROCESS IS ALIVE IS A LIE WITH A GREEN TICK.** The
  end names three things on purpose. *A product whose store is gone is not up.* ⚑ **The third — "at the
  version this build expects" — needs the build to know the migration list, and today nothing pins
  one:** `schema_migrations` records only what ran (`pg.ts:103-104`), and the expected set is
  `db/migrations` on disk. *`P2` makes that set travel; on THIS machine `process.cwd()` already
  contains it, so this row is provable here whether or not `P2` has landed.*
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

**WHAT IS TRUE TODAY:** `.next/BUILD_ID` is **23 September, 19:47**, and `find src db -newer
.next/BUILD_ID -type f | wc -l` returned **184 when this brief was driven and is still climbing** —
including migrations `0015` through `0026`. ⛔ *Run the command; do not quote the number.* **Nobody in
this project currently knows whether this compiles**, and `npm run dev` cannot tell you: `ROUND-25.md:61-62`
records `reachable()` in `db/reached.ts` pulling `node:fs` into a client chunk, **Turbopack failing the
production build outright**, and *"`npm run dev` had been green on it for twenty minutes."*
***The mode that ships is a different mode.***

⛔ **AND THE GATE NOW ASSERTS A FAULT AS IF IT WERE THE FIX.** `scripts/ships.mjs:45` fails when
`@electric-sql/pglite` is absent from `dependencies`. **That assertion was correct in round 25, when
the fault was that the deployed install contained no database at all** — `scripts/ships.mjs:9-13`
carries that fault verbatim. It is the opposite of correct once the store is not a folder in the
deployment.

**NAMED TRAPS:**

- ⛔ **THIS ROW DOES NOT DEPLOY AND MUST NOT.** `CLAUDE.md:459-460` — *"Never deploy, publish, push to a
  production host, or make anything reachable outside the local dev server."* **Committing to the local
  git repository is normal work and is not a deployment.**
- ⛔ **`ships` COSTS A PRODUCTION BUILD AND IS DELIBERATELY OUTSIDE `npm run walk`**
  (`scripts/ships.mjs:24-27` says so). *The walk is the thing run between every two lines of work;
  **its link count is `node scripts/chain.mjs --count`, which answered 52 today** — and
  `scripts/chain.mjs:23` is explicit that a typed count is a stale fact, which is why it is a command
  here and not a number.* **Do not put this in the walk.**
- ⛔ **AND THE FOURTH CLAIM STAYS HIS.** `scripts/ships.mjs:20-22` already refused to imply it: whether
  the host installs what the lock file says is confirmed on his first deploy and nowhere else.

---

## § AUDIT

> **Late findings land here as lines, and an open line blocks the turn.** *That channel is
> `BRIEF-21.md:1341`'s and it works.*

*(none yet — this section is opened, not filled)*

---

## ⛔ WHAT THIS BRIEF DELIBERATELY DOES NOT HOLD, AND WHY

**① THE CLOCK — AND THE DESK GOT THIS WRONG ONCE, SO HERE IS WHAT IS ACTUALLY TRUE.** `src/lib/taxonomy.ts:3`
still pins `NOW` to **12 September 2026**, *but it no longer breaks session expiry, reset-code expiry or
the rate-limit windows.* ⛔ **Driven: `BRIEF-30`'s `M1` is `- [x]`, closed, and `src/lib/db/session.ts:81`,
`src/lib/db/reset.ts:59` and `src/lib/db/limit.ts:86` each carry a `ROUND 30 · M1` comment written in the
past tense — "*This read `NOW`, the fixture pin … so the comparison **was** a constant false*".** The
pin survives on purpose: `M1`'s own trap says it also dates the generated record, which must stay
reproducible. **Nothing in this round touches that line, and no row below depends on it.**

**② THE ERROR PAGE. ⛔ AND IT MOVED WHILE THIS BRIEF WAS BEING COLD-READ, WHICH IS THE POINT.** *At the
first drive `find src \( -name error.tsx -o -name not-found.tsx -o -name global-error.tsx \)` returned
**nothing**. Twenty minutes later it returned `src/app/error.tsx`, `src/app/global-error.tsx` and
`src/app/not-found.tsx`, alongside a new `src/components/Broke.tsx`.* **`BRIEF-30`'s `M2`
(`BRIEF-30.md:59`) is still `- [ ]` and owns that screen — run the `find` yourself before you believe
either number.** `P5` here owns *whether anyone finds out*, which is the other half and does not touch
the same files.

**③ THE INVITE DOOR AND THE MAIL PROVIDER.** *`BRIEF-29`'s `N2` (`BRIEF-29.md:74`) closed "an
invitation can be issued, and the door it opens can be shut again", and `N1` (`:41`) closed getting
back in — both are `- [x]`.* **What remains is configuration
and a licence: `PANTARA_MAIL_URL`/`PANTARA_MAIL_KEY` need a real provider, which is HIS** — *the
builder builds all the tech, he organises rails and licences.* ⛔ **A code that never leaves the
building is a launch blocker and it is not one a builder can close.**

**④ THE ENVIRONMENT CONTRACT.** *Seven `PANTARA_*` variables are read across `src/` —
`DB_DIR` · `INVITE_ONLY` · `MAIL_KEY` · `MAIL_URL` · `PAYOUT_KEY` · `PAYOUT_URL` · `SUPPORT_ADDRESS`
(`grep -rho "PANTARA_[A-Z_]*" src/ | sort -u`) — `.gitignore:19` whitelists an `.env.example` that
`ls` says is "No such file or directory", and a deployed Pantara with no configuration at all currently
has its invite gate OFF: `src/lib/db/invites.ts:24-26` is `process.env[INVITE_ONLY] === "1"`, so unset
means open.* **This belongs in the same act as `P1`'s connection string and is
deliberately left to the ledger rather than made a seventh row** — *six rows is the ceiling this form
sets, and an incomplete list of variables written down is worse than none.* ⚑ **`P1`'s ledger must name
every variable he has to set, including the ones this round did not introduce.**

**⑤ WHAT TWO INSTANCES DO TO DERIVED POPULATIONS.** `src/lib/network.ts`, `src/lib/atlas.ts`,
`src/lib/match.ts` and `src/lib/tuning.ts` compute whole populations over module-level objects. **`P1` makes the STORE shared;
it does not make those caches agree.** *That is a real fault and it is a round of its own — naming it
here so the next sweep does not re-discover it as new.*

**⑥ MONEY.** `PANTARA_PAYOUT_URL` and `PANTARA_PAYOUT_KEY` are read in this tree and **beta moves real
money.** *Custody, the payments partner and who releases funds are his, are on the queue as `R26` and
`R-LOCK`, and nothing here touches them.* ⛔ **`P4` exists because of money and stops there.**
