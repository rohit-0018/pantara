// agent.openProject: the conversation about one project (design/29 §Projects).
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { sql } from "kysely";
import { OpenProjectInput, OpenJobInput } from "../schema";

export const openProject = defineAct({
  name: "agent.openProject",
  input: OpenProjectInput,
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    const p = await tx.selectFrom("projects").select(["id", "title", "company_id"]).where("id", "=", input.projectId).where("company_id", "=", actor.companyId!).forUpdate().executeTakeFirst();
    if (!p) throw new Refused("No such project.", "not-found");
    const had = input.fresh ? undefined : await tx.selectFrom("assistant_threads as t").select("t.id").where("t.project_id", "=", p.id).where("t.company_id", "=", actor.companyId!).where("t.person_id", "=", actor.personId)
      .orderBy(sql`(select max(u.created_at) from assistant_turns u where u.thread_id = t.id) desc nulls last`).orderBy("t.created_at", "desc").executeTakeFirst(); // the one last talked in
    const threadId = had?.id ?? uuidv7();
    if (!had) await tx.insertInto("assistant_threads").values({ id: threadId, company_id: actor.companyId!, person_id: actor.personId, title: p.title.slice(0, 80), screen: "/studio", surface: "studio", project_id: p.id }).execute();
    return did("Opened.", { shows: { threadId } });
  },
});

export const openJob = defineAct({
  name: "agent.openJob",
  input: OpenJobInput,
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    const j = await tx.selectFrom("jobs").select(["id", "title"]).where("id", "=", input.jobId).where("holder_company_id", "=", actor.companyId!).forUpdate().executeTakeFirst();
    if (!j) throw new Refused("No such job.", "not-found");
    const had = await tx.selectFrom("assistant_threads as t").select("t.id").where("t.job_id", "=", j.id).where("t.company_id", "=", actor.companyId!).where("t.person_id", "=", actor.personId)
      .orderBy(sql`(select max(u.created_at) from assistant_turns u where u.thread_id = t.id) desc nulls last`).orderBy("t.created_at", "desc").executeTakeFirst(); // the one last talked in
    const threadId = had?.id ?? uuidv7();
    if (!had) await tx.insertInto("assistant_threads").values({ id: threadId, company_id: actor.companyId!, person_id: actor.personId, title: j.title.slice(0, 80), screen: "/studio", surface: "studio", job_id: j.id }).execute();
    return did("Opened.", { shows: { threadId } });
  },
});
