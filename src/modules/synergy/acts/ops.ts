// synergy.setFactor / setSupply / setComplement / setNeed — the operator changes how much each factor counts, the supply map, the complement
// pairs and the fields each industry needs, without code (Checklist 95.8; /ops/synergy). A weight of 0 switches a row off without losing it.
// Links are worked out again with the new numbers at the next night run.
import { defineAct, did } from "@/core/act";
import { may } from "@/core/authz";
import { Refused } from "@/core/errors";
import type { Tx } from "@/core/db/client";
import { FACTORS } from "../factors";
import { SetFactorInput, SetSupplyInput, SetComplementInput, SetNeedInput } from "../schema";

/** An industry id the lists know: a bracket or a sub-bracket. */
async function known(tx: Tx, id: string): Promise<boolean> {
  return !!(await tx.selectFrom("industries").select("id").where("id", "=", id).executeTakeFirst()) || !!(await tx.selectFrom("industry_brackets").select("id").where("id", "=", id).executeTakeFirst());
}

export const setFactor = defineAct({
  name: "synergy.setFactor",
  input: SetFactorInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    const f = FACTORS.find((x) => x.key === input.key);
    if (!f) throw new Refused("There is no such factor.", "not-found");
    await tx.insertInto("synergy_factors").values({ key: f.key, label: f.label, about: f.about, weight: String(input.weight), updated_by: actor.personId })
      .onConflict((oc) => oc.column("key").doUpdateSet({ weight: String(input.weight), updated_by: actor.personId, updated_at: new Date() })).execute();
    await emit({ name: "synergy.factor_set", subjectType: "synergy_factor", subjectId: actor.personId, data: { key: f.key, weight: input.weight } });
    return did(`${f.label} now counts ${input.weight}. Links are worked out again with it tonight.`, { href: "/ops/synergy" });
  },
});

export const setSupply = defineAct({
  name: "synergy.setSupply",
  input: SetSupplyInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    if (input.seller === input.buyer) throw new Refused("A line on the map joins two different industries.", "same");
    if (!(await known(tx, input.seller)) || !(await known(tx, input.buyer))) throw new Refused("One of those is not an industry on the list.", "unknown-industry");
    const row = { weight: String(input.weight), why: input.why, source: "operator", updated_at: new Date() };
    await tx.insertInto("supply_map").values({ seller: input.seller, buyer: input.buyer, ...row }).onConflict((oc) => oc.columns(["seller", "buyer"]).doUpdateSet(row)).execute();
    await emit({ name: "synergy.supply_set", subjectType: "supply_map", subjectId: actor.personId, data: { seller: input.seller, buyer: input.buyer, weight: input.weight } });
    return did(input.weight === 0 ? "That line is off the map now." : "Saved on the supply map.", { href: "/ops/synergy#supply" });
  },
});

export const setComplement = defineAct({
  name: "synergy.setComplement",
  input: SetComplementInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    if (input.a === input.b) throw new Refused("A pair joins two different industries.", "same");
    if (!(await known(tx, input.a)) || !(await known(tx, input.b))) throw new Refused("One of those is not an industry on the list.", "unknown-industry");
    const [a, b] = input.a < input.b ? [input.a, input.b] : [input.b, input.a];
    const row = { weight: String(input.weight), why: input.why, source: "operator", updated_at: new Date() };
    await tx.insertInto("complement_pairs").values({ a, b, ...row }).onConflict((oc) => oc.columns(["a", "b"]).doUpdateSet(row)).execute();
    await emit({ name: "synergy.complement_set", subjectType: "complement_pair", subjectId: actor.personId, data: { a, b, weight: input.weight } });
    return did(input.weight === 0 ? "That pair is off." : "Saved as a pair with the same customers.", { href: "/ops/synergy#pairs" });
  },
});

export const setNeed = defineAct({
  name: "synergy.setNeed",
  input: SetNeedInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    if (!(await known(tx, input.industry))) throw new Refused("That is not an industry on the list.", "unknown-industry");
    if (!(await tx.selectFrom("fields").select("id").where("id", "=", input.fieldId).executeTakeFirst())) throw new Refused("That is not a field of work on the list.", "unknown-field");
    const row = { weight: String(input.weight), source: "operator", updated_at: new Date() };
    await tx.insertInto("industry_field_needs").values({ industry: input.industry, field_id: input.fieldId, ...row }).onConflict((oc) => oc.columns(["industry", "field_id"]).doUpdateSet(row)).execute();
    await emit({ name: "synergy.need_set", subjectType: "industry_field_need", subjectId: actor.personId, data: { industry: input.industry, fieldId: input.fieldId, weight: input.weight } });
    return did("Saved.", { href: "/ops/synergy#needs" });
  },
});
