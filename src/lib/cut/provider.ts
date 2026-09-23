/* ─── ROUND 24 · H2 · THE PROVIDER, WHICH IS A ROW AND IS NOT CONFIGURED ────

   ⛔ **WITH NO ROW ENABLED THE CUTTER IS TEMPLATE-ONLY AND SAYS SO. THAT IS THE
   DEFAULT, AND IT IS WHY THIS ROUND SHIPS WORKING BEFORE ANY KEY EXISTS.**

   ⛔ **NO KEY IS EVER COMMITTED AND NONE IS EVER STORED.** *The `providers`
   table names a provider, its model and what a cut costs; where the credential
   lives is the founder's business.* **The builder never reads one**, and the
   deny list already refuses the files secrets live in.

   ⚑ **AND THE ROUND'S OWN DISSENT IS HONOURED HERE RATHER THAN ARGUED WITH:**
   *"a model is the one component that cannot be made deterministic, so the
   gates for `H2` must assert its SHAPE and its REFUSALS rather than its
   content."* **This file is the shape. `npm run cutter` asserts it.**         */
import { sql } from "../db/pg";
import type { CutProvider } from "./types";

type Row = { label: string; model: string; cost_per_cut: number };

/** ⛔ THE REGISTRY OF IMPLEMENTATIONS, AND IT IS EMPTY ON PURPOSE. *A provider
 *  row names a key in this map; a row naming a key nobody wrote is a row that
 *  cannot run, and `cutFor` treats it as no provider at all rather than as a
 *  crash.* **`R25` is where the first implementation lands.** */
const BUILT: Record<string, (r: Row) => CutProvider> = {};

/** the enabled provider, or null — which is the shipping state today. */
export async function providerFor(): Promise<CutProvider | null> {
  const rows = await sql<Row>(
    `select label, model, cost_per_cut from providers where enabled = true order by label limit 1`)
    .catch(() => [] as Row[]);
  const r = rows[0];
  if (!r) return null;
  const make = BUILT[r.label];
  if (!make) return null;
  return make(r);
}
