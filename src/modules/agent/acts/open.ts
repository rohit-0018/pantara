// agent.openProject: the conversation about one project (design/29 §Projects).
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { OpenProjectInput, OpenJobInput } from "../schema";

export const openProject = defineAct({
  name: "agent.openProject",
  input: OpenProjectInput,
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    const p = await tx.selectFrom("projects").select(["id", "title", "company_id"]).where("id", "=", input.projectId).where("company_id", "=", actor.companyId!).forUpdate().executeTakeFirst();
    if (!p) throw new Refused("No such project.", "not-found");
    const had = await tx.selectFrom("assistant_threads").select("id").where("project_id", "=", p.id).where("company_id", "=", actor.companyId!).where("person_id", "=", actor.personId).orderBy("created_at", "desc").executeTakeFirst();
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
    const had = await tx.selectFrom("assistant_threads").select("id").where("job_id", "=", j.id).where("company_id", "=", actor.companyId!).where("person_id", "=", actor.personId).orderBy("created_at", "desc").executeTakeFirst();
    const threadId = had?.id ?? uuidv7();
    if (!had) await tx.insertInto("assistant_threads").values({ id: threadId, company_id: actor.companyId!, person_id: actor.personId, title: j.title.slice(0, 80), screen: "/studio", surface: "studio", job_id: j.id }).execute();
    return did("Opened.", { shows: { threadId } });
  },
});
