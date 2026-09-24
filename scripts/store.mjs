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
const db = new PGlite(DIR);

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

/* ⛔ AND A TRANSACTION IS ONE REQUEST, NOT A SESSION. *`pg.ts` proved by
   ablation that one connection has ONE transaction: thirty callers issuing
   `begin` produce one transaction and the first `commit` commits everybody's
   work, including a caller about to fail — **5 of 5 failed units left their
   rows behind** against 0 for `db.transaction()`.* **So a client sends the
   whole unit and this takes PGlite's transaction mutex around it.** A wire that
   let a client hold `begin` open across requests would hand that fault back. */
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
      if (req.url === "/tx") {
        const out = await db.transaction(async (t) => {
          const rows = [];
          for (const s of b.statements ?? []) rows.push((await t.query(s.text, s.params ?? [])).rows);
          return rows;
        });
        return send(200, { results: out });
      }
      if (req.url === "/ping") return send(200, { ok: true, dir: DIR, pid: process.pid });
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
