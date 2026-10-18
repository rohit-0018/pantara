// notifications.digest — one mail per person per run for everything not yet emailed (SPEC §Notifications · 5, U4).
import "./mail";
import { sql } from "kysely";
import { registerJob } from "@/core/jobs";
import { db, tx } from "@/core/db/client";
import { queueMail } from "@/core/ports/mailer";

registerJob("notifications.digest", async () => {
  const pending = await db().selectFrom("notifications as n").innerJoin("persons as p", "p.id", "n.person_id")
    .select(["n.id", "n.person_id", "n.title", "n.body", "n.href", "p.email", "p.name"])
    .where("n.emailed_at", "is", null).where("n.digested_at", "is", null)
    // a removed member is no longer mailed the company's notices (24 E-2/E-3); the rows are left for the record, never digested
    .where(sql<boolean>`(n.company_id is null or exists (select 1 from memberships m where m.person_id = n.person_id and m.company_id = n.company_id and m.removed_at is null))`)
    .orderBy("n.created_at").limit(5000).execute();
  const byPerson = new Map<string, typeof pending>();
  for (const n of pending) byPerson.set(n.person_id, [...(byPerson.get(n.person_id) ?? []), n]);
  for (const [, items] of byPerson) {
    const first = items[0]!;
    await tx(async (t) => {
      await queueMail(t, { to: first.email, template: "digest", data: { name: first.name ?? "", items: items.map((i) => ({ title: i.title, body: i.body ?? "", href: i.href })) } });
      await t.updateTable("notifications").set({ digested_at: new Date() }).where("id", "in", items.map((i) => i.id)).execute();
    });
  }
});
