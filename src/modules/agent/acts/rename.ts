// agent.renameThread: a member names one of their own Studio conversations (design/29 §Sidebar).
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { RenameThreadInput } from "../schema";

export const renameThread = defineAct({
  name: "agent.renameThread",
  input: RenameThreadInput,
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    const row = await tx.updateTable("assistant_threads").set({ title: input.title }).where("id", "=", input.threadId).where("company_id", "=", actor.companyId!)
      .where("person_id", "=", actor.personId).where("surface", "=", "studio").returning("id").executeTakeFirst();
    if (!row) throw new Refused("That conversation is not yours to rename.", "not-found");
    return did("Conversation renamed.", {});
  },
});
