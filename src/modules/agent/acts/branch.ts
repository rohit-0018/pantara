// agent.switchBranch: the member switches a conversation to another version of one of their messages (design/31 G9, branching: ‹ 1/2 ›
// as in Claude). The version in use from that point is set aside in its turn, nothing is deleted, and what any version did stays done.
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { switchTo } from "@/core/agent/branches";
import { isRunning } from "@/core/agent/running";
import { SwitchBranchInput } from "../schema";

export const switchBranch = defineAct({
  name: "agent.switchBranch",
  input: SwitchBranchInput,
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    const t = await tx.selectFrom("assistant_threads").select("id").where("id", "=", input.threadId).where("company_id", "=", actor.companyId!).where("person_id", "=", actor.personId).forUpdate().executeTakeFirst();
    if (!t) throw new Refused("No such conversation.", "not-found");
    if (isRunning(input.threadId)) throw new Refused("An answer is still coming here; switch once it ends, or stop it.", "running");
    if (!(await switchTo(tx, input.threadId, input.branchId))) throw new Refused("That version is not in this conversation any more.", "not-found");
    return did("Switched.", {});
  },
});
