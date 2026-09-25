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
    at,
  }, { status: ok ? 200 : 503 });
}
