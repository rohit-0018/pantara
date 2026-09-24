/* ─── ROUND 21 · D1 · THE SPINE ──────────────────────────────────────────────

   ⛔ **COPIED, NOT WRITTEN, AND THAT IS THE DECISION.** `~/pantara-promptdesk/
   arch/BACKEND.md` §② refuses `drizzle-kit`, `prisma` and the `supabase` CLI
   and rules: *"`pantara-next/lib/db/pg.ts` already is one: 139 lines, one
   transaction per file, `schema_migrations`. **Copying a file we wrote and
   drove is not installing.**"*

   **Its own comments carry what it cost to get right and they are kept intact:**
   the `globalThis` boot ledger (a module-scope counter could only ever read 1,
   so it could never have caught a second boot), the `globalThis` handle (driven:
   editing THIS module under `next dev` re-evaluates it and opens a SECOND
   PGlite against the same folder), and `db.transaction()` over bare
   `begin`/`commit` (ablated: **5 of 5 failed units left their rows behind**
   against **0**).

   ⚑ **WHAT IS PGLITE-SPECIFIC IS THIS FILE AND ONLY THIS FILE — three lines.**
   The SQL is plain Postgres and `sql(text, params)` is the shape `postgres`,
   `pg` and `supabase-js` all express. **Production is `@neondatabase/serverless`
   and is this file, replaced.**

   ⛔ **AND IT IS A FOLDER, NOT A SERVICE.** *`docker`, `podman` and `orbstack`
   are none of them installed on this machine* — `npm run dev` stays one command
   with zero daemons, which `BACKEND.md` names as the precondition for five of
   the twelve gates.

   ── ROUND 21's ONE CHANGE TO IT ───────────────────────────────────────────

   The original reads its migrations from `db/migrations` relative to
   `process.cwd()`. **That is kept**, because this tree's gates run from the
   repo root and `scripts/_base.mjs` already proves a derived path beats a typed
   one. Nothing else is altered.                                             */

/* ⛔ ROUND 21 · D1 · `import "server-only"` IS REMOVED, AND THE REASON IS A
   BUDGET RATHER THAN A DISAGREEMENT.

   The original opens with it, and it is a real guard: it makes the BUILD fail
   if a client component imports this file. **But it is a package, it is not
   installed here, and `arch/BACKEND.md` §② prices this round at 7 → 8 runtime
   dependencies with the ONE that ships being `@neondatabase/serverless`.**
   Adding a second to buy a lint would spend the budget on the wrong thing.

   ⚑ **AND IT WOULD HAVE BLOCKED THE SEEDER ANYWAY:** `server-only` resolves
   inside Next's bundler and throws under plain Node, so every gate and script
   that touches the database would have had to route around it.

   ⛔ **WHAT REPLACES IT IS A CHECK RATHER THAN A HOPE** — `scripts/db-check.mjs`
   fails if any file under `src/app` or `src/components` carrying `"use client"`
   imports this module. *A guard that runs is worth more than an import that
   asserts.* */
import { PGlite } from "@electric-sql/pglite";
import { noteRead } from "./reached";
import { readFileSync, readdirSync, mkdirSync } from "node:fs";
import { join } from "node:path";

/** ⛔ THE SPINE'S CONNECTION — file-backed Postgres, in process.
 *
 *  LIFT SENTENCE: a real Postgres that lives in a folder, so what the product writes is still
 *  there after a restart.
 *
 *  ⚑ **FILE-BACKED, WHICH IS HIS CONDITION 2 AND NOT A DETAIL.** PGlite defaults to `memory://`
 *  and an in-memory database is the FIXTURE with more ceremony — the exact thing this commission
 *  exists to replace. The data directory is `.data/pantara`, gitignored, and a restart finds
 *  every row where it was left.
 *
 *  ⚑ **WHAT IS PGLITE-SPECIFIC, NAMED AS HE ASKED:** this file, and only this file. Three lines:
 *  the import, the `new PGlite(dir)` constructor, and `db.exec`/`db.query`. **The SQL is plain
 *  Postgres** (see `db/migrations/0001_spine.sql` for the clause-by-clause statement) and the
 *  call sites use `sql()` below, whose signature is the same one `postgres`/`pg`/`supabase-js`
 *  all offer. **Moving to Supabase is this file, replaced.**
 *
 *  ⚑ AND THE MIGRATIONS ARE FILES, RUN IN ORDER, RECORDED. `schema_migrations` is the same table
 *  Supabase's own CLI keeps, so the two will not fight when the switch happens: a migration that
 *  ran here is marked as run there.
 */

const DIR = process.env.PANTARA_DB_DIR ?? ".data/pantara";

/** ⚑ THE BOOT LEDGER LIVES ON `globalThis`, NOT IN MODULE SCOPE — and that is the whole point.
 *  A counter that is re-created every time this module is re-evaluated can only ever read 1, so
 *  it could never have caught a second boot. It is the reader, and §FOUR-V says the reader is the
 *  instrument nobody tests. This one is on the process, so it counts across re-evaluations. */
type Ledger = { boots: number; instances: string[]; dirs: string[];
                txInFlight: number; txMaxOverlap: number; txCount: number };
const G = globalThis as typeof globalThis & {
  __pantara_boot_ledger?: Ledger;
  __pantara_pg?: Promise<Store>;
};
const ledger: Ledger = (G.__pantara_boot_ledger ??= { boots: 0, instances: [], dirs: [],
                                                     txInFlight: 0, txMaxOverlap: 0, txCount: 0 });

export function bootLedger(): Ledger & { pid: number; dir: string } {
  return { ...ledger, pid: process.pid, dir: DIR };
}

/* ─── ROUND 31 · P1 · WHICH STORE, DECIDED BY THE ENVIRONMENT ───────────────

   > # ⛔ **ONE FOLDER, ONE PROCESS, ONE WRITER — AND A DEPLOY DIES AT `mkdirSync` BEFORE PGLITE IS EVER CONSTRUCTED.**
   > *Two `next start`s against this folder do not share rows, and a serverless
   > filesystem is read-only.*

   ⛔ **THIS FILE'S OWN HEADER ALREADY RULED THE ANSWER AND PRICED IT:**
   *"Production is `@neondatabase/serverless` and is this file, replaced",* and
   `arch/BACKEND.md`: *"Moving from PGlite to Neon, or from Neon to RDS, is one
   file."* **So nothing here is an architecture choice. It is cashing one.**

   ⚑ **`PANTARA_DATABASE_URL` IS THE SWITCH, AND UNSET IS THE LOCAL PATH.**
   *`npm run dev` is one command that installs no daemon — `BACKEND.md` names
   zero-daemons as the precondition for five of the twelve gates, so the folder
   is a gate requirement rather than a convenience.* **Set, the product talks to
   whatever answers there; two processes then share one store.**

   ⛔ **AND WHAT IS PROVED HERE IS NOT A STATEMENT ABOUT HIS HOST.** *Driven on
   this machine against `scripts/store.mjs`, which owns the folder and answers
   over a wire — because `postgres`, `psql`, `pg_ctl`, `initdb`, `docker`,
   `podman`, `orbstack` and `brew` are all absent from it.* **The connection
   string is his and so is the account; nothing in this tree creates either.**  */

/** ⚑ THE SHAPE EVERY STORE MUST ANSWER IN, and it is the shape PGlite already
 *  has — `query`, `transaction`, `close`. Nothing above this line knows which
 *  one it got. */
export interface Store {
  query<T>(text: string, params?: unknown[]): Promise<{ rows: T[] }>;
  transaction<T>(fn: (t: { query<R>(text: string, params?: unknown[]): Promise<{ rows: R[] }> }) => Promise<T>): Promise<T | undefined>;
  close(): Promise<void>;
}

const URL_ = process.env.PANTARA_DATABASE_URL ?? "";

/** ⛔ A TRANSACTION IS ONE REQUEST, NOT A SESSION. *`tx()` below proves by
 *  ablation that one connection has ONE transaction — thirty callers issuing
 *  `begin` produce one, and the first `commit` commits a caller that is about
 *  to fail: **5 of 5 failed units left their rows behind** against 0.* **A wire
 *  that let a client hold `begin` open across requests would hand that fault
 *  straight back, so the whole unit is collected and sent once.** */
function wire(url: string): Store {
  const post = async (path: string, body: unknown) => {
    /* ⛔ `cache: "no-store"` AND IT IS NOT DEFENSIVE. *Next patches the global
       `fetch` and DEDUPES identical requests inside one render — and two
       statements of one transaction can be byte-identical (`select … where
       label = $1` twice, a `commit` after a `commit`). A deduped store call
       returns the FIRST call's answer, so the second statement never reaches
       Postgres and the unit silently loses a write.*
       ⛔ **AND THIS IS NOT WHAT IS CURRENTLY BROKEN — SAID HERE BECAUSE A
       COMMENT THAT CLAIMS MORE THAN ITS EVIDENCE IS THE FAULT THIS REPO KEEPS
       FINDING.** *It was added on that reasoning and the drive stayed red, so
       the dedupe is a hazard closed rather than the cause found.* **What IS
       driven: the store's own transaction is correct — `curl` through
       `/tx/begin` → `/tx/q` → `/tx/end` inserts, commits, and the row is there
       — and the same sequence through `next start` does not commit.** *So the
       remaining fault is on THIS side of the wire, under a production build.* */
    const r = await fetch(`${url}${path}`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify(body), cache: "no-store",
    });
    const out = await r.json() as { rows?: unknown[]; results?: unknown[][]; error?: string };
    /* ⛔ THE ERROR TRAVELS RATHER THAN BECOMING AN EMPTY RESULT. *Round 23: a
       seam that swallows an error is not a quiet seam, it is a seam that has
       been off — and the product served perfect pages from the fixture for most
       of a round.* */
    if (process.env.PANTARA_WIRE_LOG) console.error(`[wire] ${path} -> ${JSON.stringify(out).slice(0, 160)}`);
    if (out.error) throw new Error(out.error);
    return out;
  };
  return {
    async query<T>(text: string, params: unknown[] = []) {
      return { rows: ((await post("/q", { text, params })).rows ?? []) as T[] };
    },
    async transaction<T>(fn: (t: { query<R>(text: string, params?: unknown[]): Promise<{ rows: R[] }> }) => Promise<T>) {
      /* ⛔ THE UNIT IS HELD OPEN ON THE STORE, AND THE FIRST DESIGN WAS WRONG.
         *It ran the callback twice — once against a recorder that answered
         empty rows, once against the replay. **A transaction whose statements
         depend on earlier RESULTS cannot be recorded blind:** the recording
         pass took a different branch, and the replay then read back the rows the
         real pass had just written.* ⛔ **Driven: joining through the real door
         answered 403 — "That handle or that address is already here" — against a
         store with no members in it.**
         ⛑ *What caught it was this round's own `undefined` throw, three lines
         from here: the failure arrived as "the transaction did not commit"
         instead of as a silent empty answer.*
         ⚑ **The store owns `db.transaction()`, which takes PGlite's own mutex,
         and feeds it this caller's statements until this caller commits — so
         the property the ablation below wanted is the property this has.** */
      const { id } = await post("/tx/begin", {}) as unknown as { id: string };
      try {
        const out = await fn({
          async query<R>(text: string, params: unknown[] = []) {
            const r = await post("/tx/q", { id, text, params });
            return { rows: (r.rows ?? []) as R[] };
          },
        });
        const end = await post("/tx/end", { id, commit: true }) as unknown as { ok?: boolean; error?: string };
        /* ⛔ THE COMMIT'S OWN VERDICT DECIDES, NOT THE FACT THAT NOTHING THREW. */
        if (end && end.ok === false) throw new Error(end.error ?? "the transaction did not commit");
        return out;
      } catch (e) {
        if (process.env.PANTARA_WIRE_LOG) console.error(`[wire] tx ${id} THREW: ${String((e as Error)?.message ?? e)}`);
        await post("/tx/end", { id, commit: false }).catch(() => {});
        throw e;
      }
    },
    async close() { /* a wire owns nothing to close */ },
  };
}

async function boot(): Promise<Store> {
  /* ⛔ THE WIRE FIRST, AND IT NEVER TOUCHES THE FILESYSTEM. *`mkdirSync` below
     is the line a read-only deploy dies on.* */
  if (URL_) {
    ledger.boots += 1;
    ledger.instances.push(`${process.pid}-${ledger.boots}-wire`);
    ledger.dirs.push(URL_);
    console.log(`[pantara] store #${ledger.boots} pid=${process.pid} url=${URL_}`);
    const w = wire(URL_);
    /* the owner ran the migrations; this asks whether it is there at all. */
    await w.query("select 1");
    return w;
  }
  return local();
}

async function local(): Promise<Store> {
  mkdirSync(DIR, { recursive: true });
  ledger.boots += 1;
  ledger.instances.push(`${process.pid}-${ledger.boots}-${Math.random().toString(36).slice(2, 8)}`);
  ledger.dirs.push(DIR);
  console.log(`[pantara] PGlite boot #${ledger.boots} pid=${process.pid} dir=${DIR}`);
  const db = new PGlite(DIR);
  await db.exec(`create table if not exists schema_migrations (
    version text primary key, applied_at timestamptz not null default now())`);
  const dir = join(process.cwd(), "db/migrations");
  const files = readdirSync(dir).filter(f => f.endsWith(".sql")).sort();
  for (const f of files) {
    const version = f.replace(/\.sql$/, "");
    const done = await db.query<{ n: number }>(
      "select count(*)::int as n from schema_migrations where version = $1", [version]);
    if (done.rows[0]?.n) continue;
    /* ⚑ EACH MIGRATION IS ONE TRANSACTION. A migration that fails half-way and leaves a table
       behind is the thing that makes the next run's "already applied" check lie. */
    await db.exec("begin");
    try {
      await db.exec(readFileSync(join(dir, f), "utf8"));
      await db.query("insert into schema_migrations (version) values ($1)", [version]);
      await db.exec("commit");
      console.log(`[pantara] migration applied: ${version}`);
    } catch (e) {
      await db.exec("rollback");
      throw e;
    }
  }
  return db;
}

/** the one accessor. Everything server-side goes through it, so there is one connection and one
 *  boot, and a caller cannot get a database whose migrations have not run.
 *
 *  ⛔ **THE HANDLE LIVES ON `globalThis`, NOT IN MODULE SCOPE, AND THIS WAS DRIVEN.** It held a
 *  module-level `let ready` until 2026-09-03. Under `next dev` an edit to THIS FILE re-evaluates
 *  the module, `ready` comes back `null`, and `boot()` runs again — so the process opens a
 *  SECOND PGlite against the SAME folder. Measured, not feared:
 *  `docs/desk/p0/P0.2-instance-FAIL-FIRST.json` records `boots: 2`, one pid, and
 *  `dirs: [".data/p0-drive", ".data/p0-drive"]`.
 *
 *  ⚑ **AND THE HAZARD IS SNEAKY IN A SPECIFIC WAY WORTH WRITING DOWN: editing an unrelated
 *  route did NOT reproduce it.** Only editing this module (or something upstream of it in the
 *  HMR graph) does. A developer could work for a week without seeing it and then hit it while
 *  touching the one file whose corruption is least recoverable. */
export function pg(): Promise<Store> {
  return (G.__pantara_pg ??= boot().then((db) => {
    /* ─── ROUND 21 · D5 · CLOSE IT ON THE WAY OUT ─────────────────────────

       ⛔ **DRIVEN, AND IT COST THE DATABASE.** `D5`'s third proof stops and
       starts the server. The stop was `pkill -f 'next dev'` — a SIGTERM — and
       the next boot threw **`Uncaught RuntimeError: Aborted()`** on
       `new PGlite(DIR)`. *PGlite is Postgres compiled to WASM running inside
       the node process: a signal that ends the process without closing it
       leaves the data directory in a state it cannot reopen.* **39MB of real
       Postgres, unopenable, and the corrupt copy is kept beside it as
       evidence rather than deleted.**

       ⚑ **THE ORIGINAL FILE HAD NO SHUTDOWN PATH AND DID NOT NEED ONE** — it
       was never asked to survive a restart. *`D5` is the row that asks.*   */
    const shut = async () => { try { await db.close(); } catch {} };
    for (const sig of ["SIGTERM", "SIGINT", "SIGHUP"] as const)
      process.once(sig, () => { void shut().then(() => process.exit(0)); });
    process.once("beforeExit", shut);
    return db;
  }).then(async (db) => {
    /* ⛔ ROUND 31 · P3 · AND BEFORE ANY SURFACE READS ANYTHING. *The generated
       population enters through `lib/seed.ts`'s module-level arrays, which every
       lens holds a reference to — so a fresh store has to be found BEFORE the
       first read, not after.* **This is the one place every path that touches
       the record passes through.** ⚑ *Its own module decides; this only makes
       sure the question is asked early enough.* */
    try {
      const { unseedIfFresh } = await import("./unseed");
      await unseedIfFresh(db);
    } catch { /* a fresh check that fails leaves the fixture standing, which is `D3` */ }
    return db;
  }));
}

/** ⚑ THE CALL SHAPE IS THE PORTABLE ONE — `sql(text, params)` returning rows. `postgres`, `pg`
 *  and `supabase-js`'s `.rpc`/REST all express this; nothing above this line knows which. */
export async function sql<T = Record<string, unknown>>(
  text: string, params: unknown[] = []): Promise<T[]> {
  const db = await pg();
  const r = await db.query<T>(text, params);
  return r.rows;
}

/** ⚑ A REAL TRANSACTION, because the loop's steps are not independent: taking a brick writes a
 *  `holds` row AND moves the brick's state, and a crash between them is a brick held by nobody
 *  that says it is claimed. */
export async function tx<T>(fn: (q: typeof sql) => Promise<T>): Promise<T> {
  const db = await pg();
  ledger.txCount += 1;
  ledger.txInFlight += 1;
  if (ledger.txInFlight > ledger.txMaxOverlap) ledger.txMaxOverlap = ledger.txInFlight;
  try {
    /* ⛔ `db.transaction()`, NOT `exec("begin")` … `exec("commit")`. **Ablated, not assumed** —
       `docs/desk/p0/tx-ablation.mjs` ran the same 30-good/5-failing workload through both shapes
       on two scratch databases and read the rows back:

         bare `begin`/`commit` → **5 of 5 failed units LEFT THEIR ROWS BEHIND**
         `db.transaction()`    → **0**

       One connection has ONE transaction. Thirty concurrent callers issuing `begin` produce one
       transaction and twenty-nine warnings; the first `commit` to arrive commits everybody's
       work, including the work of a caller that is about to fail. Its own `rollback` then finds
       nothing to undo. ⚑ **That is not a lost write — it is an ORPHAN**, and on this schema it is
       the shape of a `holds` row for a brick nobody ever claimed.

       `transaction()` takes PGlite's transaction mutex, so the sequence is atomic against other
       callers rather than merely against itself. */
    /* ⛔ ROUND 31 · P1 · THE RESULT IS BOXED, AND THE REASON IS A REGRESSION THIS
       ROUND CAUSED AND THEN SPENT FOUR CYCLES CHASING.
       *`transaction()` returns `T | undefined`, and `undefined` means TWO
       different things: the unit rolled back without throwing, **and** the
       callback simply returned nothing.* ⛔ **Most write-only units return
       nothing — `joinPantara.ts:99` is `await tx(async (q) => { await q(…) ×3
       })`, and `undefined` is its correct answer.** *So the guard added below
       to catch the first case caught the second as well, and broke joining on
       BOTH stores.*
       ⚑ **A box tells them apart: a rollback never reaches the `return`, so the
       box is missing; a callback that returns nothing gives `{ v: undefined }`.**
       ⛑ *Four cycles of blaming the wire, and the wire log was right all along —
       `/tx/end -> {"ok":true}`. The store had committed every time.* */
    const box = await db.transaction(async (t) => {
      /* the callback still receives `sql`'s exact signature, so no call site changes — but the
         queries now run on the TRANSACTION handle instead of the shared connection. */
      const q = (async <R = Record<string, unknown>>(text: string, params: unknown[] = []) =>
        (await t.query<R>(text, params)).rows) as typeof sql;
      return { v: await fn(q) };
    });
    /* ⛔ ROUND 31 · P1 · `undefined` MEANS THE TRANSACTION DID NOT COMMIT, AND
       IT IS NOT A RESULT. *PGlite's `transaction()` types its return as
       `T | undefined`; the `undefined` arm is a rollback that did not throw.*
       **Returning it would hand every caller of `tx` a silent empty answer for
       a unit of work that did not happen** — which is exactly the orphan the
       ablation above exists to prevent, arriving by a different door. */
    if (box === undefined) {
      /* ⛔ NO BOX MEANS THE UNIT DID NOT REACH ITS RETURN — a rollback that did
         not throw. *Handing that back as a result is the orphan the ablation
         above exists to prevent, arriving by a different door.* */
      throw new Error(URL_
        ? `the unit rolled back on the store and nothing was written (store at ${URL_})`
        : "the transaction did not commit, and nothing was written");
    }
    return box.v;
  } finally {
    ledger.txInFlight -= 1;
  }
}

/* ─── ROUND 25 · J1 · CAN THIS PRODUCT BE REACHED AT ALL ────────────────────
   ⛔ **THE DOOR ASKS DIRECTLY, AND IT IS THE ONLY PAGE THAT MUST.** *Driven:
   with the database gone there is no session, so every visitor is sent to
   `/welcome` and every other surface is unreachable — that was the one screen
   anybody could see and it had nothing to say.* **A door that cannot take a new
   member is the thing a stranger most needs told**, and it is one round trip.
   ⚑ IT LIVES HERE RATHER THAN IN `db/reached.ts` BECAUSE THAT FILE IS REACHED
   FROM A CLIENT CHUNK — see its own comment, and the build it cost. */
export async function reachable(): Promise<boolean> {
  try { await sql(`select 1`); noteRead("the database", true); return true; }
  catch (e) { noteRead("the database", false, e); return false; }
}
