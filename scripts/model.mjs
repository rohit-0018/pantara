/* ─── ROUND 36 · N2 · NAME A CUT PROVIDER, OR TURN IT OFF ───────────────────

   > # ⛔ **NOTHING IN `scripts/`, `src/` OR `db/` HAD EVER INSERTED INTO `providers`.**
   > *So the second half of the model path — a row, enabled, naming a model —
   > had never been driven. The contract existed, the registry was empty, and
   > there was no way to reach either.*

   ⛔ **NO KEY IS EVER STORED HERE AND NONE IS EVER COMMITTED.** *This row names
   a provider, its model and what a cut costs.* **Where the credential lives is
   his:** `PANTARA_MODEL_URL` *and* `PANTARA_MODEL_KEY`, *read from the
   environment by `lib/cut/provider.ts`, exactly as `mail.ts` and `payout.ts`
   read theirs.*

   ⚑ **AND `label` MUST NAME AN IMPLEMENTATION.** *`BUILT` holds `http` today. A
   row naming a key nobody wrote is treated as NO PROVIDER rather than as a
   crash — which is correct, and is why this says so rather than letting a
   typo look like a disabled model.*

   ⛔ **THE SERVER MUST BE STOPPED** — PGlite is single-writer per folder.

     node scripts/model.mjs --list
     node scripts/model.mjs --on  http --model gpt-5 --cost 1
     node scripts/model.mjs --off http                                      */
import "./_ts.mjs";
const arg = (k, d = null) => { const i = process.argv.indexOf(k); return i === -1 ? d : process.argv[i + 1]; };
const { sql, ready } = await import("../src/lib/db/pg.ts");
const { MODEL_URL, MODEL_KEY } = await import("../src/lib/cut/provider.ts");

if (typeof ready === "function") await ready();
await sql(`select 1`);

const show = async () => {
  const rows = await sql(`select label, model, cost_per_cut, enabled from providers order by label`);
  console.log(`\n  MODEL — ${rows.length} provider row(s)\n`);
  for (const r of rows) console.log(`    ${r.enabled ? "ON " : "off"}  ${r.label.padEnd(12)} ${r.model}   ${r.cost_per_cut} credits a cut`);
  if (!rows.length) console.log("    (none — the Studio is template-only, which is the shipping state)");
  console.log(`\n    ⚑ the key is NOT here and never will be: ${MODEL_URL} and ${MODEL_KEY} are his,`);
  console.log(`      read from the environment. This table names a provider, not a credential.\n`);
};

const on = arg("--on");
const off = arg("--off");

if (on) {
  const { BUILT_LABELS } = await import("../src/lib/cut/provider.ts").then((m) => ({ BUILT_LABELS: m.BUILT_LABELS ?? [] }));
  if (BUILT_LABELS.length && !BUILT_LABELS.includes(on)) {
    console.log(`\n  ⛔ \`${on}\` is not an implementation. \`BUILT\` holds: ${BUILT_LABELS.join(", ")}.`);
    console.log(`     A row naming a key nobody wrote reads as NO PROVIDER, which looks exactly like a`);
    console.log(`     disabled model — so this refuses rather than letting a typo hide.\n`);
    process.exit(1);
  }
  const model = arg("--model", "unnamed");
  const cost = Number(arg("--cost", "0"));
  const { randomUUID } = await import("node:crypto");
  await sql(
    `insert into providers (id, label, model, cost_per_cut, enabled, created_at)
     values ($1::uuid, $2::text, $3::text, $4::bigint, true, $5::bigint)
     on conflict (label) do update set model = $3::text, cost_per_cut = $4::bigint, enabled = true`,
    [randomUUID(), on, model, cost, Date.now()]);
  console.log(`\n  ${on} is on, as ${model}, at ${cost} credits a cut.`);
}
if (off) {
  await sql(`update providers set enabled = false where label = $1::text`, [off]);
  console.log(`\n  ${off} is off. The library still answers.`);
}
await show();
process.exit(0);
