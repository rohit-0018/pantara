// A network scanned again every week (network.watchScans; client status 2026-12-07, always-on monitoring "recurring checks beyond these
// two"). The hourly network.watch job scans each due company as the member who switched it on, keeps the scan marked weekly, and tells
// that member only when it found something the scan before it did not. It ends when that member has left the company, or the company
// is no longer active.
import { registerJob } from "@/core/jobs";
import { db, tx } from "@/core/db/client";
import { GUEST } from "@/core/act";
import { notify } from "@/core/notify";
import { log } from "@/core/log";
import type { Actor } from "@/core/session";
import { scanFor, WATCH_MS } from "./scan-queries";
import { keepScan, countsSaid } from "./acts/scan";

/** Scans every company whose week is up; returns how many were due. */
export async function runNetworkWatches(now = new Date()) {
  const due = await db().selectFrom("network_watches").select("company_id").where("next_at", "<=", now).orderBy("next_at").limit(50).execute();
  for (const d of due) {
    // claimed first, in its own transaction, so two runners never both scan it and a failed scan waits a week, not an hour
    const w = await tx(async (t) => {
      const row = await t.selectFrom("network_watches").selectAll().where("company_id", "=", d.company_id).where("next_at", "<=", now).forUpdate().skipLocked().executeTakeFirst();
      if (!row) return null; // another runner has it, or it was moved
      const member = await t.selectFrom("memberships as m").innerJoin("companies as c", "c.id", "m.company_id").select("m.id")
        .where("m.company_id", "=", row.company_id).where("m.person_id", "=", row.person_id).where("m.removed_at", "is", null).where("c.state", "=", "active").executeTakeFirst();
      if (!member) { await t.deleteFrom("network_watches").where("company_id", "=", row.company_id).execute(); return null; }
      await t.updateTable("network_watches").set({ next_at: new Date(now.getTime() + WATCH_MS) }).where("company_id", "=", row.company_id).execute();
      return row;
    });
    if (!w) continue;
    try {
      // the member it is told to reads it, so it is scanned as they would see it: their own companies left out, hidden fields not used
      const as: Actor = { ...GUEST, personId: w.person_id, companyId: w.company_id };
      const scan = await scanFor(as);
      await tx(async (t) => {
        const { fresh, first } = await keepScan(t, w.company_id, w.person_id, scan, true);
        if (!fresh.length) return; // nothing new: a quiet week says nothing
        await notify(t, {
          personId: w.person_id, companyId: w.company_id, category: "system", kind: "network.scan_found",
          title: first ? `Your weekly network scan found ${countsSaid(fresh, true)}` : `New in your network this week: ${countsSaid(fresh, true)}`,
          body: "Each says why it was found. Open the Network to see them; anything new is marked.", href: "/network#scan",
        });
      });
    } catch (e) {
      log.warn({ company: w.company_id, err: String(e) }, "weekly network scan failed; tried again next week");
    }
  }
  return due.length;
}
registerJob("network.watch", async () => { await runNetworkWatches(); });
