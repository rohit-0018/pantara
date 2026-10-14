// jobs.saveJob / unsaveJob / saveSearch / deleteSearch — SPEC §The market · 6, 7, U3, U4
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { JobIdInput, SaveSearchInput, SearchIdInput } from "../schema";

export const saveJob = defineAct({
  name: "jobs.saveJob",
  input: JobIdInput,
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    const job = await tx.selectFrom("jobs").select(["id", "code", "visibility", "society_id"]).where("id", "=", input.jobId).executeTakeFirst();
    if (!job) throw new Refused("No such job.", "not-found");
    if (job.visibility === "society") {
      const inRoom = job.society_id ? await tx.selectFrom("society_members").select("society_id").where("society_id", "=", job.society_id).where("company_id", "=", actor.companyId!).where("left_at", "is", null).executeTakeFirst() : null;
      if (!inRoom) throw new Refused("No such job.", "not-found");
    }
    await tx.insertInto("saved_jobs").values({ company_id: actor.companyId!, job_id: job.id, person_id: actor.personId }).onConflict((oc) => oc.doNothing()).execute();
    return did("Saved. Find it under Market → Saved.", { href: `/jobs/${job.code}` });
  },
});

export const unsaveJob = defineAct({
  name: "jobs.unsaveJob",
  input: JobIdInput,
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    await tx.deleteFrom("saved_jobs").where("company_id", "=", actor.companyId!).where("job_id", "=", input.jobId).execute();
    return did("Removed from your saved jobs.");
  },
});

export const saveSearch = defineAct({
  name: "jobs.saveSearch",
  input: SaveSearchInput,
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    const n = await tx.selectFrom("saved_searches").select((eb) => eb.fn.countAll<number>().as("n")).where("company_id", "=", actor.companyId!).executeTakeFirstOrThrow();
    if (Number(n.n) >= 20) throw new Refused("Twenty saved searches is the ceiling; delete one first.", "too-many");
    const id = uuidv7();
    await tx.insertInto("saved_searches").values({ id, company_id: actor.companyId!, person_id: actor.personId, name: input.name, params: JSON.stringify(input.params), last_run_at: new Date() }).execute();
    return did(`Saved as "${input.name}". You are told when something new matches.`, { href: "/market/saved", shows: { searchId: id } });
  },
});

export const deleteSearch = defineAct({
  name: "jobs.deleteSearch",
  input: SearchIdInput,
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    await tx.deleteFrom("saved_searches").where("id", "=", input.searchId).where("company_id", "=", actor.companyId!).execute();
    return did("Search removed.", { href: "/market/saved" });
  },
});
