// What holds each capped slot, so the plans page can name it (legacy/src/app/premium/page.tsx "Holding the slots"): the projects
// and the rooms this company runs, newest first. The counts themselves stay premiumOf's.
import { db } from "@/core/db/client";

export async function capHolders(companyId: string) {
  const [projects, rooms] = await Promise.all([
    db().selectFrom("projects").select(["code", "title"]).where("company_id", "=", companyId) // an open block holds a slot: a job of it still open (Plans p1)
      .where((eb) => eb.exists(eb.selectFrom("jobs").select("jobs.id").whereRef("jobs.project_id", "=", "projects.id").where("jobs.state", "=", "open"))).orderBy("created_at", "desc").limit(20).execute(),
    db().selectFrom("society_members as m").innerJoin("societies as s", "s.id", "m.society_id").select(["s.slug", "s.name"]).where("m.company_id", "=", companyId).where("m.left_at", "is", null).orderBy("m.joined_at", "desc").limit(20).execute(),
  ]);
  return { projects, rooms };
}
