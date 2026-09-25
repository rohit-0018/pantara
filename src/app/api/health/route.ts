/* ─── ROUND 31 · P5 · ONE REQUEST, THREE ANSWERS ────────────────────────────

   ⛔ **THE ROW'S END:** *"one request answers three things: the product is up,
   its store is reachable, and its migrations are at the version this build
   expects."*

   > # ⛔ **A HEALTH ROUTE THAT ANSWERS 200 BECAUSE THE PROCESS IS ALIVE IS A LIE WITH A GREEN TICK.**
   > *The end names three on purpose.* **A product whose store is gone is not
   > up** — and that is precisely this product's worst failure mode, because
   > with no rows it renders perfectly and says nothing (`P3`).

   ⚑ **EVERY API ROUTE IN THIS TREE IS A PRODUCT ROUTE AND NOT ONE WAS A STATUS
   ROUTE** — *driven: `like post join handle verify reset join-room settled
   invite signin profile forgot`.* **`reachable()` has existed in `pg.ts`,
   built and correct, and exactly ONE page asked it.**

   ⛔ **THE THIRD ANSWER NEEDS THE MIGRATION LIST, AND `P2` IS WHY IT IS HERE.**
   *The expected set is the `.sql` files this build shipped with; the applied set
   is `schema_migrations`. **Before `P2` those files did not necessarily travel,
   so this answer could not have been trusted away from the repo root.***

   ⛔ **AND IT IS PUBLIC, DELIBERATELY.** *A status endpoint behind a session is
   a status endpoint that cannot be polled by the thing that restarts the
   product.* ⚑ **So it carries no member content and no figures — three
   booleans, two counts and a version. Nothing here tells anybody who is on the
   platform.**                                                              */
import { NextResponse } from "next/server";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { sql } from "@/lib/db/pg";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const at = Date.now();

  /* ① the store, asked rather than assumed */
  const rows = await sql<{ version: string }>(`select version from schema_migrations`).catch(() => null);
  const store = rows !== null;

  /* ② what this build shipped with. `P2` makes these travel with the output. */
  let expected: string[] = [];
  try {
    expected = readdirSync(join(process.cwd(), "db/migrations"))
      .filter((f) => f.endsWith(".sql")).map((f) => f.replace(/\.sql$/, "")).sort();
  } catch { expected = []; }
  const applied = (rows ?? []).map((r) => r.version).sort();
  const missing = expected.filter((v) => !applied.includes(v));

  /* ─── ⛔ ROUND 38 · N3 · AND WHETHER ANYTHING HAS BROKEN LATELY ───────────

     > # ⛑ **THE LEDGER ALREADY WORKED AND NOBODY WAS LOOKING, WHICH IS THIS ROW'S TITLE WORD FOR WORD.**
     > *Driven 2026-09-25: the `faults` table held four rows reading "column
     > m.handle does not exist" — a fault this builder introduced and fixed
     > hours earlier — with the route, the phase and the handle, surviving
     > several process restarts. **`instrumentation.ts` has written them since
     > round 31 and nothing has ever read one.***

     ⛔ **A COUNT, AND ONLY A COUNT, BECAUSE THIS ADDRESS IS PUBLIC.** *A fault
     row carries a route and a member's handle; this endpoint's own header says
     "nothing here tells anybody who is on the platform" and a count keeps that
     true.* ⚑ **The count is what makes a failure NOTICEABLE by something that
     has never signed in** — which is the END's second half — and the rows
     themselves are read where a person is signed in.
     ⛒ **AND IT DOES NOT CHANGE `ok`.** *A product that served an error an hour
     ago is not unhealthy now, and a health check that latches on history is one
     an operator learns to ignore.* */
  const since = at - 3_600_000;
  const recent = await sql<{ n: string }>(
    `select count(*) as n from faults where at >= $1::bigint`, [since]).catch(() => null);
  const newest = await sql<{ at: string }>(
    `select at from faults order by at desc limit 1`).catch(() => null);

  /* ⛔ A BUILD THAT CANNOT SEE ITS OWN MIGRATIONS IS NOT HEALTHY EITHER. *That
     is `P2`'s fault exactly, and it would otherwise read as "nothing missing".* */
  const schema = store && expected.length > 0 && missing.length === 0;
  const ok = store && schema;

  return NextResponse.json({
    ok,
    up: true,
    store,
    schema,
    migrations: { expected: expected.length, applied: applied.length, missing },
    /* ⚑ `null` where the table could not be read — which is a different answer
       from zero, and the difference matters to whoever is polling. */
    faults: recent === null ? null : { lastHour: Number(recent[0]?.n ?? 0), newest: newest?.[0] ? Number(newest[0].at) : null },
    at,
  }, { status: ok ? 200 : 503 });
}
