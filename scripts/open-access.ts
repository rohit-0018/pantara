// open-access — testing open and closed again (Rohit 2026-10-27; env OPEN_ACCESS). `npm run open-access` moves every company on Free to
// House now, as the hourly premium.openAccess does while OPEN_ACCESS=true. `npm run open-access -- --close` ends it: every company on
// House with no paid subscription goes back to Free, and its credits come down to Free's grant, as a lapsed plan does. Set
// OPEN_ACCESS=false first, or the hourly job moves them up again.
import { loadEnvFiles } from "../src/core/env-files";
loadEnvFiles();
const { db, tx } = await import("../src/core/db/client");
const { env } = await import("../src/core/env");
const { openAccess } = await import("../src/core/plans");
const { settleCreditsToPlan } = await import("../src/core/ports/engine");

async function main() {
  const close = process.argv.includes("--close");
  if (close) {
    if (env().OPEN_ACCESS) throw new Error("OPEN_ACCESS is still true: set it to false first, or the hourly job moves them back to House");
    const open = await db().selectFrom("companies").select("id").where("plan", "=", "house")
      .where((eb) => eb.not(eb.exists(eb.selectFrom("subscriptions").select("subscriptions.id").whereRef("subscriptions.company_id", "=", "companies.id").where("subscriptions.plan_code", "=", "house").where("subscriptions.state", "in", ["active", "past_due"])))).execute();
    for (const c of open) await tx(async (t) => { await t.updateTable("companies").set({ plan: "standard" }).where("id", "=", c.id).execute(); await settleCreditsToPlan(t, c.id, "standard"); });
    console.log(`open-access closed — ${open.length} companies back on Free`);
  } else {
    if (!env().OPEN_ACCESS) throw new Error("OPEN_ACCESS is not true: set it to open testing");
    const free = await db().selectFrom("companies").select("id").where("plan", "=", "standard").execute();
    let moved = 0;
    for (const c of free) if (await tx((t) => openAccess(t, c.id))) moved++;
    console.log(`open-access — ${moved} companies moved to House`);
  }
  await db().destroy();
}
main().catch((e) => { console.error(e); process.exit(1); });
