// settle-credits — one-off repair (27 R-6): a company whose paid plan expired or was cancelled before 25 T-24 kept the month's grant above
// its plan ("1,997 of 360"). For each company with no active subscription, an ended one (cancelled, past_due, expired) and more credits
// than its plan grants a month, applies settleCreditsToPlan to the plan it is on now: what this month granted above that plan is given
// back, never more than it still holds. The same function the expiry job and plan cancel use, so nothing new is decided here.
// Dry run by default (each settlement is run and rolled back, so the figures are exact). Production refuses unless --yes is given too.
//   npx tsx scripts/settle-credits.ts                  # dry run: who is above their plan and what would be given back
//   npx tsx scripts/settle-credits.ts --apply          # write the settle rows (local / staging)
//   APP_ENV=production npx tsx scripts/settle-credits.ts --apply --yes
// A company still above its plan after this (an over-grant from an earlier month) is listed for an operator, not guessed at.
import { sql } from "kysely";
import { loadEnvFiles } from "../src/core/env-files";

loadEnvFiles();
const { env } = await import("../src/core/env");
const { db, tx } = await import("../src/core/db/client");
const { settleCreditsToPlan } = await import("../src/core/ports/engine");

const apply = process.argv.includes("--apply");
const yes = process.argv.includes("--yes");
if (env().APP_ENV === "production" && !yes) { console.error("settle-credits refuses APP_ENV=production without --yes (add --apply to write)"); process.exit(1); }

const rows = await sql<{ id: string; name: string; plan: string; credits_monthly: number; bal: number }>`
  select c.id, c.name, c.plan, p.credits_monthly, coalesce((select sum(l.delta) from credit_ledger l where l.company_id = c.id), 0)::int as bal
  from companies c join plans p on p.code = c.plan
  where not exists (select 1 from subscriptions s where s.company_id = c.id and s.state = 'active')
    and exists (select 1 from subscriptions s where s.company_id = c.id and s.state in ('cancelled', 'past_due', 'expired'))
    and coalesce((select sum(l.delta) from credit_ledger l where l.company_id = c.id), 0) > p.credits_monthly
  order by c.name`.execute(db());

class DryRun extends Error {}
let back = 0, still = 0;
for (const r of rows.rows) {
  let after = r.bal;
  try {
    after = await tx(async (t) => { const a = await settleCreditsToPlan(t, r.id, r.plan); if (!apply) throw Object.assign(new DryRun("dry-run"), { after: a }); return a; });
  } catch (e) {
    if (e instanceof DryRun) after = (e as DryRun & { after: number }).after; else throw e;
  }
  back += r.bal - after;
  const left = after > r.credits_monthly;
  if (left) still++;
  console.log(`- ${r.name} (${r.plan}, ${r.credits_monthly} a month): ${r.bal} → ${after}${r.bal === after ? " (nothing granted above the plan this month)" : ""}${left ? " · still above the plan: an operator looks" : ""}`);
}
console.log(`${rows.rows.length} compan${rows.rows.length === 1 ? "y" : "ies"} above their plan; ${back} credits ${apply ? "given back" : "would be given back"}; ${still} still above after settling.`);
if (!apply) console.log("dry run: nothing written (pass --apply to write)");
await db().destroy();
process.exit(0);
