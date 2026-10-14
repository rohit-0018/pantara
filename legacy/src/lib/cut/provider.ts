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

/** ⛔ HIS VALUES, NAMED HERE AND READ FROM THE ENVIRONMENT — `lib/db/mail.ts`'s
 *  shape exactly, for exactly the same reason. **The builder reads no key.** */
export const MODEL_URL = "PANTARA_MODEL_URL";
export const MODEL_KEY = "PANTARA_MODEL_KEY";
import type { CutProvider } from "./types";

type Row = { label: string; model: string; cost_per_cut: number };

/** ⛔ THE REGISTRY OF IMPLEMENTATIONS, AND IT IS EMPTY ON PURPOSE. *A provider
 *  row names a key in this map; a row naming a key nobody wrote is a row that
 *  cannot run, and `cutFor` treats it as no provider at all rather than as a
 *  crash.* **`R25` is where the first implementation lands.** */
const BUILT: Record<string, (r: Row) => CutProvider> = {
  /* ─── ROUND 36 · N2 · THE FIRST ONE, AND IT HOLDS NO CREDENTIAL ──────────

     > # ⛔ **NO KEY IS EVER COMMITTED AND NONE IS EVER STORED IN `providers`.**
     > *That table names a provider, its model and what a cut costs. **Where the
     > credential lives is his business**, and it is read from the environment
     > here exactly as `lib/db/mail.ts` and `lib/money/payout.ts` read theirs.*

     ⛔ **AND THE ORDERING IS UNTOUCHED.** *`cutter.ts`'s dissent, verbatim:
     "template first means the common case is deterministic and auditable, and
     the model is the fallback rather than the default. If that ordering is ever
     inverted for convenience, this round's honesty goes with it."* **This
     registers an implementation; it does not move where it is consulted.**

     ⚑ **IT POSTS THE REGISTRY WITH THE OBJECTIVE, WHICH IS THE WHOLE POINT.**
     *A cutter that does not know the 44 codes can only invent type codes, and a
     row with an invented `typeCode` cannot be priced or matched — so the
     registry travels and the answer is checked against it.*
     ⛔ **A ROW NAMING A CODE THE REGISTRY DOES NOT HOLD IS DROPPED, NOT
     RENAMED.** *Inventing a nearest code is the one thing this product refuses;
     if that empties the cut, `cutFor` already calls that "a refusal wearing a
     success".* */
  http: (r) => ({
    label: r.label,
    model: r.model,
    costPerCut: r.cost_per_cut,
    async cut({ objective, registry, signal }) {
      const url = process.env[MODEL_URL];
      if (!url) return {
        ok: false,
        says: `${r.label} is enabled but ${MODEL_URL} is not set, so there is nowhere to ask.`,
        wouldPass: `Set ${MODEL_URL} and ${MODEL_KEY}, or disable the provider row — the library still answers either way.`,
      };
      const res = await fetch(url, {
        method: "POST", signal, cache: "no-store",
        headers: {
          "content-type": "application/json",
          ...(process.env[MODEL_KEY] ? { authorization: `Bearer ${process.env[MODEL_KEY]}` } : {}),
        },
        body: JSON.stringify({ model: r.model, objective, registry }),
      });
      if (!res.ok) return {
        ok: false,
        says: `${r.label} refused the request, so there is nothing to show you.`,
        wouldPass: "Ask again. If it keeps happening the provider row can be disabled and the library still answers.",
      };
      const got = await res.json() as { rows?: unknown[] };
      const known = new Set(registry.map((t) => t.code));
      const rows = (Array.isArray(got.rows) ? got.rows : [])
        .map((x, i) => x as Record<string, unknown>)
        .filter((x) => typeof x.typeCode === "string" && known.has(x.typeCode))
        .map((x, i) => ({
          seq: i + 1,
          typeCode: String(x.typeCode),
          domain: registry.find((t) => t.code === x.typeCode)!.domain,
          title: String(x.title ?? "").slice(0, 120),
          dependsOn: Array.isArray(x.dependsOn) ? (x.dependsOn as unknown[]).map(Number).filter((n) => Number.isFinite(n)) : [],
          /* ⛔ ZERO, AND `making.ts` PRICES IT. *The contract's own note: a
             provider may never return a price.* */
          openingPrice: 0,
          timing: "on-confirmation" as const,
          upfront: 0,
        }))
        .filter((x) => x.title.length > 0);
      return { ok: true, path: "model", confidence: 0.5, from: `${r.label} · ${r.model}`, rows };
    },
  }),
};

/** ⛔ WHICH IMPLEMENTATIONS EXIST, SO A SPANNER CAN REFUSE A TYPO. *A row naming
 *  a key nobody wrote reads as NO PROVIDER — correct at runtime, and
 *  indistinguishable from a disabled model to whoever typed it.* */
export const BUILT_LABELS = Object.keys(BUILT);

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
