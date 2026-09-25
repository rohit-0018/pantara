/* ─── ROUND 31 · P1 · THE STORE, AS A PROCESS OF ITS OWN ────────────────────

   > # ⛔ **`pg.ts` IS ONE FOLDER, ONE PROCESS, ONE WRITER.**
   > *`new PGlite(DIR)` takes the folder. Two `next start`s against it do not
   > share rows, and a serverless filesystem is read-only, so `mkdirSync(DIR)`
   > is where a deploy dies before PGlite is ever constructed.*

   ⛔ **AND THE ROW SAYS THE CONSTRUCTION IS THE BUILDER'S, BECAUSE THE MACHINE
   HAS NO DAEMON TO INSTALL ONE ON.** *Driven: `postgres`, `psql`, `pg_ctl`,
   `initdb`, `docker`, `podman`, `orbstack` and `brew` are all absent, and
   `node_modules/@electric-sql/` holds exactly one package.*

   > # ⛔ **SO THE STORE BECOMES A PROCESS AND THE WRITER BECOMES A WIRE.**
   > *One process owns the folder and runs the migrations. Every other process —
   > two `next start`s, a gate, a spanner — asks it. That is a store two
   > processes can both hold, proved on this machine, with nothing installed.*

   ⚑ **AND IT IS THE SAME SEAM THE ARCHITECTURE RECORD ALREADY RULED:**
   *`pg.ts` — "Production is `@neondatabase/serverless` and is this file,
   replaced" — and `arch/BACKEND.md`: "Moving from PGlite to Neon, or from Neon
   to RDS, is one file."* **`PANTARA_DATABASE_URL` is that switch. This is one
   thing it can point at; a hosted Postgres is another, and which one he uses is
   his.**

   ⛔ **`npm run dev` IS UNCHANGED AND STILL ONE COMMAND.** *With no
   `PANTARA_DATABASE_URL`, `pg.ts` opens the folder exactly as it always has —
   `BACKEND.md` names zero-daemons as the precondition for five of the twelve
   gates, so a local path is a gate requirement rather than a convenience.*

     node scripts/store.mjs --port 5544 --dir .data/pantara-shared             */
import { createServer } from "node:http";
import { readFileSync, readdirSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";

const arg = (k, d) => { const i = process.argv.indexOf(k); return i === -1 ? d : process.argv[i + 1]; };
const PORT = Number(arg("--port", "5544"));
const DIR = arg("--dir", ".data/pantara-shared");

mkdirSync(DIR, { recursive: true });

/* ⛔ ROUND 31 · P4 · AND IT CAN BE STARTED FROM A COPY. *`--load <file>` opens a
   `dumpDataDir()` tarball into this folder as the store's initial contents,
   which is the other half of "the data can be put back" — a copy nobody has
   restored is a folder, not a backup.* ⚑ **It is a FRESH folder by
   construction: `loadDataDir` is only read when the directory has nothing in
   it, so this never silently overwrites a live store.** */
const LOAD = arg("--load", null);
const db = LOAD
  ? new PGlite(DIR, { loadDataDir: new Blob([readFileSync(LOAD)]) })
  : new PGlite(DIR);
if (LOAD) console.log(`[store] opened from a copy: ${LOAD}`);

/* ⛔ THE MIGRATIONS RUN HERE AND NOWHERE ELSE, WHICH IS THE POINT OF A SINGLE
   OWNER. *Two processes each running them against one store is the race
   `schema_migrations` cannot arbitrate: both read "not applied", both apply.* */
await db.exec(`create table if not exists schema_migrations (
  version text primary key, applied_at timestamptz not null default now())`);
const mdir = join(process.cwd(), "db/migrations");
for (const f of readdirSync(mdir).filter((x) => x.endsWith(".sql")).sort()) {
  const version = f.replace(/\.sql$/, "");
  const done = await db.query("select count(*)::int as n from schema_migrations where version = $1", [version]);
  if (done.rows[0]?.n) continue;
  await db.exec("begin");
  try {
    await db.exec(readFileSync(join(mdir, f), "utf8"));
    await db.query("insert into schema_migrations (version) values ($1)", [version]);
    await db.exec("commit");
    console.log(`[store] migration applied: ${version}`);
  } catch (e) { await db.exec("rollback"); throw e; }
}

/* ─── ⛔ A TRANSACTION IS HELD OPEN, AND THE FIRST DESIGN WAS WRONG ─────────

   > # ⛔ **THE FIRST VERSION COLLECTED THE WHOLE UNIT AND SENT IT ONCE, AND IT CANNOT WORK.**
   > *Driven: joining through the real door answered **403 — "That handle or that
   > address is already here"**, on a store with no members in it.* **A
   > transaction whose statements depend on earlier RESULTS cannot be recorded
   > blind:** *the recording pass sees empty rows, takes a different branch, and
   > the replay then reads back the rows the real pass had just written and
   > refuses on them.*
   > ⛑ **And what caught it was this round's own `undefined` throw** — *`pg.ts`
   > now refuses to return a rollback as a result, so the failure arrived as
   > "the transaction did not commit, and nothing was written" instead of as a
   > silent empty answer.*

   ⛔ **SO THE UNIT IS HELD OPEN HERE, WHERE THE MUTEX IS.** *`pg.ts` proved by
   ablation that one CONNECTION has one transaction — thirty callers issuing
   bare `begin` produce one, and the first `commit` commits a caller about to
   fail: **5 of 5 failed units left their rows behind** against 0.* **That fault
   is about callers SHARING a connection. Here the store owns
   `db.transaction()`, which takes PGlite's own mutex, and feeds it one client's
   statements until that client commits — so the property the ablation wanted is
   the property this has.**

   ⚑ **AND A CLIENT THAT DIES DOES NOT HOLD THE MUTEX FOR EVER.** *`TX_IDLE`
   rolls one back and lets the next caller in; a store that can be wedged by a
   dropped socket is a store that stops the product.* */
const TX_IDLE = 15_000;
let txSeq = 0;
const live = new Map();

const openTx = () => {
  const id = `t${++txSeq}`;
  let feed, finish;
  /* ⛔ THE QUEUE BUFFERS, AND THE FIRST VERSION DROPPED. *`send` tested `if
     (feed)` and threw the message away otherwise — and `openTx()` returns
     BEFORE the async `db.transaction` callback reaches its first `await
     next()`, so the very first statement of every transaction raced it and
     lost.* ⛑ **Driven end to end: zero members in the store, and joining
     answered 403 "already here" — because `joinPantara` maps any throw to that
     refusal, so the message on the screen was about the wrong thing entirely.**
     ⚑ *The failure that reached the log was this round's own `undefined` throw:
     "the transaction did not commit, and nothing was written."* */
  const waiting = [];
  const next = () => (waiting.length
    ? Promise.resolve(waiting.shift())
    : new Promise((r) => (feed = r)));
  const entry = { id, send: null, done: new Promise((r) => (finish = r)), timer: null };
  entry.send = (msg) => {
    if (feed) { const f = feed; feed = null; f(msg); return; }
    waiting.push(msg);
  };
  const arm = () => {
    clearTimeout(entry.timer);
    entry.timer = setTimeout(() => { live.delete(id); entry.send({ op: "rollback", why: "idle" }); }, TX_IDLE);
  };
  live.set(id, entry);
  arm();
  /* the transaction runs for as long as the client keeps feeding it */
  db.transaction(async (t) => {
    for (;;) {
      const msg = await next();
      if (msg.op === "q") {
        try { msg.reply({ rows: (await t.query(msg.text, msg.params ?? [])).rows }); }
        catch (e) { msg.reply({ error: String(e?.message ?? e) }); }
        arm();
        continue;
      }
      clearTimeout(entry.timer);
      if (msg.op === "commit") { msg.reply?.({ ok: true }); return; }
      /* ⛔ A ROLLBACK IS A THROW, because that is how `db.transaction()` is told
         not to commit — returning normally commits. */
      msg.reply?.({ ok: true, rolledBack: true });
      throw new Error(msg.why === "idle" ? "the client stopped feeding this transaction" : "rolled back");
    }
  }).then(() => finish({ ok: true })).catch((e) => finish({ ok: false, error: String(e?.message ?? e) }))
    .finally(() => { clearTimeout(entry.timer); live.delete(id); });
  return entry;
};

const ask = (entry, msg) => new Promise((reply) => entry.send({ ...msg, reply }));

const server = createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", async () => {
    const send = (code, o) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
    if (req.method !== "POST") return send(405, { error: "post a statement" });
    let b; try { b = JSON.parse(body); } catch { return send(400, { error: "unreadable" }); }
    try {
      if (req.url === "/q") {
        const r = await db.query(b.text, b.params ?? []);
        return send(200, { rows: r.rows });
      }
      if (req.url === "/tx/begin") {
        const e = openTx();
        return send(200, { id: e.id });
      }
      if (req.url === "/tx/q") {
        const e = live.get(b.id);
        if (!e) return send(200, { error: "that transaction is not open — it was committed, rolled back, or left idle" });
        return send(200, await ask(e, { op: "q", text: b.text, params: b.params ?? [] }));
      }
      if (req.url === "/tx/end") {
        const e = live.get(b.id);
        if (!e) return send(200, { error: "that transaction is not open" });
        await ask(e, { op: b.commit ? "commit" : "rollback" });
        const r = await e.done;
        /* ⛔ THE COMMIT'S OWN VERDICT TRAVELS. *A client told "committed" for a
           transaction the store rolled back is the orphan this whole design is
           about, one layer up.* */
        return send(200, b.commit ? r : { ok: true, rolledBack: true });
      }
      if (req.url === "/ping") return send(200, { ok: true, dir: DIR, pid: process.pid });
      /* ⛔ ROUND 31 · P4 · A COPY, TAKEN WHILE THE PRODUCT IS RUNNING. *The row's
         end says "while the product is running", and only the process holding
         the folder can take one — `dumpDataDir()` is PGlite's own, and
         `pg_dump` is not on this machine (driven: `command -v pg_dump` exits
         1).* **So the store serves it, and nothing has to be stopped.** */
      if (req.url === "/copy") {
        const blob = await db.dumpDataDir("gzip");
        const buf = Buffer.from(await blob.arrayBuffer());
        res.writeHead(200, { "content-type": "application/gzip", "content-length": buf.length });
        return res.end(buf);
      }
      return send(404, { error: "no such route" });
    } catch (e) {
      /* ⛔ THE ERROR TRAVELS. *A wire that swallows a constraint violation is a
         product that cannot tell "refused" from "written" — round 23's lesson
         about a gate that swallows an error, one layer lower.* */
      return send(200, { error: String(e?.message ?? e) });
    }
  });
});

/* ⛔ CLOSED ON THE WAY OUT. *`pg.ts` §D5, driven and it cost a database: a
   SIGTERM that ends the process without closing PGlite leaves the data
   directory in a state it cannot reopen — `Uncaught RuntimeError: Aborted()`,
   39MB of real Postgres, unopenable.* */
const shut = async () => { try { await db.close(); } catch {} };
for (const sig of ["SIGTERM", "SIGINT", "SIGHUP"]) process.once(sig, () => void shut().then(() => process.exit(0)));

server.listen(PORT, () => console.log(`[store] pid=${process.pid} dir=${DIR} on http://127.0.0.1:${PORT}`));
