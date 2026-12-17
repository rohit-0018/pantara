// companies.updateCompany / setFields / changeHandle — SPEC §Company record · 4, §How a record looks · 4, 9, U4
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { UpdateCompanyInput, SetFieldsInput, ChangeHandleInput } from "../schema";
import { companyNameProblem, handleVerdict } from "../names";


export const updateCompany = defineAct({
  name: "companies.updateCompany",
  input: UpdateCompanyInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.record", null);
    const patch: Record<string, unknown> = {};
    if (input.name !== undefined) {
      const bad = await companyNameProblem(tx, input.name, { operator: actor.operator, selfCompanyId: actor.companyId, current: actor.companyName }); // 25 I-1
      if (bad) throw new Refused(bad, "name");
      patch.name = input.name;
    }
    if (input.trade !== undefined) patch.trade = input.trade || null;
    if (input.location !== undefined) patch.location = input.location || null;
    if (input.size !== undefined) patch.size = input.size;
    if (input.description !== undefined) patch.description = input.description || null;
    if (input.registeredIn !== undefined) patch.registered_in = input.registeredIn || null;
    if (input.website !== undefined) patch.website = input.website || null;
    if (input.registrationNumber !== undefined) patch.registration_number = input.registrationPending ? null : input.registrationNumber || null;
    if (input.registrationPending !== undefined) patch.registration_pending = input.registrationPending;
    if (input.inDirectory !== undefined) patch.in_directory = input.inDirectory;
    if (input.hideConnections !== undefined) patch.hide_connections = input.hideConnections;
    if (!Object.keys(patch).length) return did("Nothing to change.");
    await tx.updateTable("companies").set(patch).where("id", "=", actor.companyId!).execute();
    await emit({ name: "company.changed", subjectType: "company", subjectId: actor.companyId!, data: { fields: Object.keys(patch) } });
    return did("Saved.", { href: "/settings#company" });
  },
});

export const setFields = defineAct({
  name: "companies.setFields",
  input: SetFieldsInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.record", null);
    const all = await tx.selectFrom("fields").select(["id", "retired_to"]).execute();
    const known = new Set(all.map((f) => f.id));
    const bad = [...input.worked, ...input.wanted].find((f) => !known.has(f));
    if (bad) throw new Refused(`"${bad}" is not a field on Pantara. Pick one from the list.`, "bad-field");
    // Capital and Introductions are not types of work (client checklist, item 77.2): raising money is the Capital tab's, introductions Synergy's
    const retired = all.find((f) => f.retired_to && input.worked.includes(f.id));
    if (retired) throw new Refused(retired.retired_to === "capital" ? "Capital is not a field of work: raising money and backing raises are in the Capital tab." : "Introductions are not a field of work any more: they belong to Synergy.", "retired-field");
    await tx.deleteFrom("company_fields").where("company_id", "=", actor.companyId!).execute();
    const rows = [
      ...input.worked.map((f) => ({ company_id: actor.companyId!, field_id: f, kind: "worked" as const })),
      ...input.wanted.map((f) => ({ company_id: actor.companyId!, field_id: f, kind: "wanted" as const })),
    ];
    if (rows.length) await tx.insertInto("company_fields").values(rows).execute();
    await emit({ name: "company.fields_changed", subjectType: "company", subjectId: actor.companyId!, data: input });
    return did("Fields saved.", { href: "/settings#company" });
  },
});

export const changeHandle = defineAct({
  name: "companies.changeHandle",
  input: ChangeHandleInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.record", null);
    const current = await tx.selectFrom("companies").select("handle").where("id", "=", actor.companyId!).forUpdate().executeTakeFirstOrThrow();
    if (current.handle === input.handle) return did("That is already your address.");
    const bad = await handleVerdict(tx, input.handle, actor.companyId, actor.personId); // taken, reserved, or a look-alike of another company's (25 I-11)
    if (bad) throw new Refused(bad, "handle-taken");
    const history = await tx.selectFrom("handle_history").select("company_id").where("old_handle", "=", input.handle).executeTakeFirst();
    if (history) await tx.deleteFrom("handle_history").where("old_handle", "=", input.handle).execute();
    await tx.insertInto("handle_history").values({ old_handle: current.handle, company_id: actor.companyId! })
      .onConflict((oc) => oc.column("old_handle").doUpdateSet({ company_id: actor.companyId!, changed_at: new Date() })).execute();
    await tx.updateTable("companies").set({ handle: input.handle }).where("id", "=", actor.companyId!).execute();
    await emit({ name: "company.handle_changed", subjectType: "company", subjectId: actor.companyId!, data: { from: current.handle, to: input.handle } });
    return did(`Your address is now /record/${input.handle}. The old one redirects here.`, { href: `/record/${input.handle}` });
  },
});
