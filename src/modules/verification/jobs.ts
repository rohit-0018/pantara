// verification.lapse — daily: an investor check that rests on a UK statement lapses 12 months after the statement was signed
// (Pantara-Capital-Tab.pdf "renewed every 12 months"; 0090). A month before, the company is told once and may start the renewal; on the day
// the check goes expired and the Capital tab locks until a renewal passes. The gates read expires_at themselves, so a day's lag here never
// shows a raise to a lapsed investor.
import { registerJob } from "@/core/jobs";
import { db, tx } from "@/core/db/client";
import { emitEvent } from "@/core/events";
import { notifyCompany } from "@/core/notify";
import { sql } from "kysely";
import { LAPSE_NOTICE_DAYS } from "./capital";
import { KIND_LABEL } from "./schema";

const label = (kind: string) => KIND_LABEL[kind as keyof typeof KIND_LABEL] ?? "Check";
const day = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" });

registerJob("verification.lapse", async () => {
  const lapsed = await db().selectFrom("identity_checks").select(["id", "kind", "company_id", "expires_at"]).where("state", "=", "passed")
    .where("expires_at", "<=", sql<Date>`now()`).where("company_id", "is not", null).limit(1000).execute();
  for (const c of lapsed) {
    await tx(async (t) => {
      const r = await t.updateTable("identity_checks").set({ state: "expired" }).where("id", "=", c.id).where("state", "=", "passed").executeTakeFirst();
      if (Number(r.numUpdatedRows) === 0) return; // a renewal or another runner moved it first
      const ev = await emitEvent(t, null, { name: "identity.lapsed", subjectType: "company", subjectId: c.company_id!, data: { checkId: c.id, kind: c.kind } });
      await notifyCompany(t, c.company_id!, {
        category: "security", kind: "identity.lapsed", title: `${label(c.kind)} lapsed`,
        body: "The statement it rested on is more than 12 months old, so raises in the Capital tab are out of sight until a new one passes. Start the check again from Settings, with a statement signed in the last 12 months.",
        href: "/settings#verification", eventId: ev.id,
      });
    });
  }
  const soon = await db().selectFrom("identity_checks").select(["id", "kind", "company_id", "expires_at"]).where("state", "=", "passed").where("reminded_at", "is", null)
    .where("expires_at", ">", sql<Date>`now()`).where("expires_at", "<=", sql<Date>`now() + make_interval(days => ${LAPSE_NOTICE_DAYS})`).where("company_id", "is not", null).limit(1000).execute();
  for (const c of soon) {
    await tx(async (t) => {
      const r = await t.updateTable("identity_checks").set({ reminded_at: sql`now()` }).where("id", "=", c.id).where("reminded_at", "is", null).executeTakeFirst();
      if (Number(r.numUpdatedRows) === 0) return;
      const ev = await emitEvent(t, null, { name: "identity.lapsing", subjectType: "company", subjectId: c.company_id!, data: { checkId: c.id, kind: c.kind } });
      await notifyCompany(t, c.company_id!, {
        category: "security", kind: "identity.lapsing", title: `${label(c.kind)} lapses on ${day(c.expires_at!)}`,
        body: "A UK investor statement lasts 12 months. Start the check again from Settings with a newly signed statement; the current one keeps counting until the new one passes or this one lapses.",
        href: "/settings#verification", eventId: ev.id,
      });
    });
  }
});
