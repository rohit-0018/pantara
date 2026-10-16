// What holds each capped slot, so the plans page can name it (legacy/src/app/premium/page.tsx "Holding the slots"): the projects
// and the rooms this company runs, newest first. The counts themselves stay premiumOf's.
import { db } from "@/core/db/client";

export async function capHolders(companyId: string) {
  const [projects, rooms] = await Promise.all([
    db().selectFrom("projects").select(["code", "title"]).where("company_id", "=", companyId).orderBy("created_at", "desc").limit(20).execute(),
    db().selectFrom("societies").select(["slug", "name"]).where("owner_company_id", "=", companyId).orderBy("created_at", "desc").limit(20).execute(),
  ]);
  return { projects, rooms };
}
