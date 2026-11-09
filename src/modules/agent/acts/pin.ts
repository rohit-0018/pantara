// agent.pin: pin or unpin a conversation, project or held job in the Studio sidebar (design/29 §Sidebar sections).
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { PinInput } from "../schema";

export const pin = defineAct({
  name: "agent.pin",
  input: PinInput,
  requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    const co = actor.companyId!;
    const mine = input.pinned && input.kind === "thread"
      ? await tx.selectFrom("assistant_threads").select("id").where("id", "=", input.refId).where("company_id", "=", co).where("person_id", "=", actor.personId).where("surface", "=", "studio").forShare().executeTakeFirst()
      : input.pinned && input.kind === "project"
        ? await tx.selectFrom("projects").select("id").where("id", "=", input.refId).where("company_id", "=", co).forShare().executeTakeFirst()
        : input.pinned ? await tx.selectFrom("jobs").select("id").where("id", "=", input.refId).where("holder_company_id", "=", co).forShare().executeTakeFirst() : true;
    if (!mine) throw new Refused("That is not yours to pin.", "not-found");
    if (input.pinned) await tx.insertInto("studio_pins").values({ id: uuidv7(), person_id: actor.personId, company_id: co, kind: input.kind, ref_id: input.refId }).onConflict((oc) => oc.doNothing()).execute();
    else await tx.deleteFrom("studio_pins").where("person_id", "=", actor.personId).where("company_id", "=", co).where("kind", "=", input.kind).where("ref_id", "=", input.refId).execute();
    return did(input.pinned ? "Pinned." : "Unpinned.", {});
  },
});
