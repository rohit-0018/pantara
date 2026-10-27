import { sql } from "kysely";
import { db } from "@/core/db/client";
import { faceSql } from "@/core/faces";
/** What a company reported and appealed, with where each has got to (SPEC §A company record · 10, 11). */
export async function myCases(companyId: string) {
  const [reports, appeals] = await Promise.all([
    // reports you made, and decisions against you (a company report, or one of your posts); only the latter are appealable
    db().selectFrom("reports").select(["id", "kind", "reason", "state", "decision", "decision_reason", "created_at", "decided_at", "by_company_id", "subject_company_id",
      // the reporter learns how an appeal against their report ended (upheld reverses it), never the appeal's reasons (verify B18)
      sql<string | null>`(select a.decision from appeals a where a.report_id = reports.id and a.state = 'decided' order by a.decided_at desc limit 1)`.as("appeal_decision")])
      .where((eb) => eb.or([eb("by_company_id", "=", companyId), eb.and([eb("subject_company_id", "=", companyId), eb("decision", "=", "upheld")])]))
      .orderBy("created_at", "desc").limit(50).execute().then((rows) => rows.map((r) => ({ ...r, against: r.subject_company_id === companyId && r.by_company_id !== companyId }))),
    db().selectFrom("appeals").select(["id", "about", "state", "decision", "decision_reason", "created_at", "decided_at", "report_id"]).where("company_id", "=", companyId).orderBy("created_at", "desc").limit(50).execute(),
  ]);
  return { reports, appeals };
}

/** The suspended companies this person may appeal for besides the one the session is on: a suspension detaches sessions, and sign-in
 *  attaches the first active company, so a person running one active and one suspended company finds the suspended one here (review 23 R-1). */
/** A company this person belongs to, named by a notification's ?for=, so Help can show its cases while the session acts as another (24 T-4). */
export async function caseCompanyOf(personId: string, companyId: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(companyId)) return null;
  return (await db().selectFrom("memberships as m").innerJoin("companies as c", "c.id", "m.company_id").select(["c.id", "c.name", "c.state"])
    .where("m.person_id", "=", personId).where("m.company_id", "=", companyId).where("m.removed_at", "is", null).executeTakeFirst()) ?? null;
}
export async function suspendedToAppeal(personId: string, sessionCompanyId: string | null) {
  return db().selectFrom("memberships as m").innerJoin("companies as c", "c.id", "m.company_id").select(["c.id", "c.name", "c.handle"])
    .where("m.person_id", "=", personId).where("m.removed_at", "is", null).where("m.role", "=", "owner").where("c.state", "=", "suspended")
    .$if(!!sessionCompanyId, (q) => q.where("c.id", "<>", sessionCompanyId!)).orderBy("m.created_at").execute();
}

/** The reports a company filed, with what each was about and where it has got to (Trust & Safety). The reporter's own rows only. */
export async function reportsFiledBy(companyId: string, limit = 50) {
  return db().selectFrom("reports as r").leftJoin("companies as s", "s.id", "r.subject_company_id")
    .select(["r.id", "r.kind", "r.reason", "r.state", "r.decision", "r.created_at", "r.decided_at", "s.name as subjectName", "s.handle as subjectHandle", faceSql("s.id").as("subjectFace"),
      sql<string | null>`(select a.decision from appeals a where a.report_id = r.id and a.state = 'decided' order by a.decided_at desc limit 1)`.as("appeal_decision")])
    .where("r.by_company_id", "=", companyId).orderBy("r.created_at", "desc").limit(limit).execute();
}
