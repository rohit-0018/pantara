// pairs.openTo — SPEC §Two companies together · U4 (readable by both parties and nobody else, unless they choose otherwise)
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { OpenToInput } from "../schema";

export const openTo = defineAct({
  name: "pairs.openTo",
  input: OpenToInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    if (input.otherCompanyId === actor.companyId) throw new Refused("A pair needs two companies.", "self");
    const [a, b] = [actor.companyId!, input.otherCompanyId].sort();
    await tx.insertInto("pair_access").values({ company_a: a!, company_b: b!, opened_to: input.audience, opened_by: actor.personId })
      .onConflict((oc) => oc.columns(["company_a", "company_b"]).doUpdateSet({ opened_to: input.audience, opened_by: actor.personId, updated_at: new Date() })).execute();
    await emit({ name: "pair.opened", subjectType: "company", subjectId: actor.companyId!, data: { other: input.otherCompanyId, audience: input.audience } });
    return did(input.audience === "parties" ? "Only the two of you can read the shared page." : `The shared page is readable by ${input.audience}.`);
  },
});
