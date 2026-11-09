// agent.deleteThread: a member deletes one of their own Studio conversations (design/29 §Deleting a conversation).
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { forgetThreads } from "@/core/agent/forget";
import { DeleteThreadInput } from "../schema";

export const deleteThread = defineAct({
  name: "agent.deleteThread",
  input: DeleteThreadInput,
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    const mine = await tx.selectFrom("assistant_threads").select("id").where("id", "=", input.threadId).where("company_id", "=", actor.companyId!)
      .where("person_id", "=", actor.personId).where("surface", "=", "studio").forUpdate().executeTakeFirst();
    if (!mine) throw new Refused("That conversation is not yours to delete.", "not-found");
    await forgetThreads(tx, [mine.id]);
    return did("Conversation deleted.", {});
  },
});
