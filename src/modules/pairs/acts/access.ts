// pairs.openTo — SPEC §Two companies together · U4 (readable by both parties and nobody else, unless they choose otherwise)
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { OpenToInput } from "../schema";
import { stricter } from "../queries";

export const openTo = defineAct({
  name: "pairs.openTo",
  input: OpenToInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    if (input.otherCompanyId === actor.companyId) throw new Refused("A pair needs two companies.", "self");
    const [a, b] = [actor.companyId!, input.otherCompanyId].sort();
    const mine = actor.companyId === a ? "a_opens" : "b_opens"; // each side opens its own door; the page opens as far as both allow
    await tx.insertInto("pair_access").values({ company_a: a!, company_b: b!, [mine]: input.audience, opened_by: actor.personId })
      .onConflict((oc) => oc.columns(["company_a", "company_b"]).doUpdateSet({ [mine]: input.audience, opened_by: actor.personId, updated_at: new Date() })).execute();
    const row = await tx.selectFrom("pair_access").select(["a_opens", "b_opens"]).where("company_a", "=", a!).where("company_b", "=", b!).executeTakeFirstOrThrow();
    const theirs = actor.companyId === a ? row.b_opens : row.a_opens;
    const effective = stricter(input.audience, theirs);
    await emit({ name: "pair.opened", subjectType: "company", subjectId: actor.companyId!, data: { other: input.otherCompanyId, audience: input.audience, effective } });
    if (input.audience === "parties") return did("Only the two of you can read the shared page.");
    return did(effective === input.audience ? `The shared page is readable by ${input.audience}.` : `You opened it to ${input.audience}; it opens that far once the other company does too. Until then ${effective === "parties" ? "only the two of you can read it" : `it is readable by ${effective}`}.`);
  },
});
