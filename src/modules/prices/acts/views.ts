// prices.saveView / deleteView / setAlert / removeAlert — SPEC §Prices · 6, 7, U3, U4
import { fmt } from "@/core/money";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { SaveViewInput, ViewIdInput, SetAlertInput, AlertIdInput } from "../schema";

export const saveView = defineAct({
  name: "prices.saveView", input: SaveViewInput, requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    const id = uuidv7();
    await tx.insertInto("price_views").values({ id, company_id: actor.companyId!, person_id: actor.personId, name: input.name, params: JSON.stringify(input.params) }).execute();
    return did(`"${input.name}" is saved; it is answered every time you open Prices.`, { href: `/prices?view=${id}`, shows: { viewId: id } });
  },
});
export const deleteView = defineAct({
  name: "prices.deleteView", input: ViewIdInput, requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    const r = await tx.deleteFrom("price_views").where("id", "=", input.viewId).where("company_id", "=", actor.companyId!).executeTakeFirst();
    return did(Number(r.numDeletedRows) ? "View removed." : "That view was already gone.", { href: "/prices" });
  },
});
export const setAlert = defineAct({
  name: "prices.setAlert", input: SetAlertInput, requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    const f = await tx.selectFrom("fields").select("name").where("id", "=", input.fieldId).executeTakeFirst();
    if (!f) throw new Refused("That field is not on Pantara. Pick one from the list.", "bad-field");
    const id = uuidv7();
    await tx.insertInto("price_alerts").values({ id, company_id: actor.companyId!, person_id: actor.personId, field_id: input.fieldId, metric: input.metric, direction: input.direction, threshold: input.threshold, currency: input.currency }).execute();
    await emit({ name: "price_alert.set", subjectType: "company", subjectId: actor.companyId!, data: { alertId: id, fieldId: input.fieldId, direction: input.direction, threshold: input.threshold.toString() } });
    const what = { p50: "median price", p25: "lower-quartile price", p75: "upper-quartile price" }[input.metric]; // never "p50" on a screen
    return did(`You are told when ${f.name}'s ${what} goes ${input.direction} ${fmt(input.threshold, input.currency)}.`, { href: "/prices", shows: { alertId: id } });
  },
});
export const removeAlert = defineAct({
  name: "prices.removeAlert", input: AlertIdInput, requires: "company",
  async run({ input, actor, tx }) {
    may(actor, "company.act", null);
    const r = await tx.deleteFrom("price_alerts").where("id", "=", input.alertId).where("company_id", "=", actor.companyId!).executeTakeFirst();
    return did(Number(r.numDeletedRows) ? "Alert removed." : "That alert was already gone.", { href: "/prices" });
  },
});
