// notifications.digest — one mail per person per run for everything not yet emailed (SPEC §Notifications · 5, U4).
import "./mail";
import { sql } from "kysely";
import { registerJob } from "@/core/jobs";
import { db, tx } from "@/core/db/client";
import { queueMail } from "@/core/ports/mailer";
import { noticeFooter, type Category } from "@/core/notify";
import { fmtDateTime } from "@/core/when";
import { DIGEST_MAX } from "./mail";

registerJob("notifications.digest", async () => {
  const pending = await db().selectFrom("notifications as n").innerJoin("persons as p", "p.id", "n.person_id").leftJoin("companies as c", "c.id", "n.company_id")
    .select(["n.id", "n.person_id", "n.title", "n.body", "n.href", "n.category", "n.read_at", "n.created_at", "c.name as company", "p.email", "p.name", "p.timezone", "p.date_format"])
    .where("n.emailed_at", "is", null).where("n.digested_at", "is", null)
    // a removed member is no longer mailed the company's notices (24 E-2/E-3); the rows are left for the record, never digested
    .where(sql<boolean>`(n.company_id is null or exists (select 1 from memberships m where m.person_id = n.person_id and m.company_id = n.company_id and m.removed_at is null))`)
    .orderBy("n.created_at").limit(5000).execute();
  const byPerson = new Map<string, typeof pending>();
  for (const n of pending) byPerson.set(n.person_id, [...(byPerson.get(n.person_id) ?? []), n]);
  for (const [, items] of byPerson) {
    const first = items[0]!;
    await tx(async (t) => {
      // claim before mailing: only rows this run marked go in its mail, so two runs at once never mail the same notice twice (24 L-8)
      const mine = new Set((await t.updateTable("notifications").set({ digested_at: new Date() }).where("id", "in", items.map((i) => i.id))
        .where("digested_at", "is", null).where("emailed_at", "is", null).returning("id").execute()).map((r) => r.id));
      // a notice already opened on the page is not mailed again (a grouped message read before the hour was up, 26 N-12)
      const claimed = items.filter((i) => mine.has(i.id) && !i.read_at);
      if (!claimed.length) return;
      const fmt = { timezone: first.timezone, dateFormat: first.date_format };
      const shown = claimed.slice(-DIGEST_MAX); // the newest, when there are more than one mail should carry (26 N-16)
      await queueMail(t, { to: first.email, template: "digest", data: {
        name: first.name ?? "", total: claimed.length,
        items: shown.map((i) => ({ title: i.title, body: i.body ?? "", href: `/n/${i.id}`, category: i.category, company: i.company ?? null, at: fmtDateTime(i.created_at, fmt) })),
        footer: noticeFooter({ categories: [...new Set(shown.map((i) => i.category as Category))], how: "digest" }),
      } });
    });
  }
});
