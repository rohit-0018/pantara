// companies.create — create your own record (individual) or a company, you as owner.
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { CreateCompanyInput } from "../schema";
import { companyNameProblem, handleReserved, handleVerdict } from "../names";

export type CreateCompanyShows = { companyId: string; handle: string };

export const createCompany = defineAct({
  name: "companies.create",
  input: CreateCompanyInput,
  requires: "session",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);

    const name = input.name.trim();
    if (!name) throw new Refused("Say the name: your own, or the company's.", "name");

    const badName = await companyNameProblem(tx, name, { operator: actor.operator, selfCompanyId: null });
    if (badName) throw new Refused(badName, "name");

    const handle = input.handle.trim().toLowerCase();
    if (handleReserved(handle)) throw new Refused("That handle is reserved: it would read as Pantara's own. Try another.", "handle-taken");
    const badHandle = await handleVerdict(tx, handle, null);
    if (badHandle) throw new Refused(badHandle, "handle-taken");

    const companyId = uuidv7();
    await tx
      .insertInto("companies")
      .values({
        id: companyId,
        name,
        handle,
        kind: input.kind,
        registered_in: input.registeredIn?.trim() || null,
        website: input.website?.trim() || null,
        registration_number: input.registrationNumber?.trim() || null,
        location: input.location?.trim() || null,
        trade: input.trade?.trim() || null,
      })
      .execute();

    await tx
      .insertInto("memberships")
      .values({
        id: uuidv7(),
        person_id: actor.personId,
        company_id: companyId,
        role: "owner",
        created_by: actor.personId,
      })
      .execute();

    // Update person jurisdiction / country if given
    const personPatch: { country?: string; contract_law?: string } = {};
    if (input.country?.trim()) personPatch.country = input.country.trim();
    if (input.contractLaw?.trim()) personPatch.contract_law = input.contractLaw.trim();
    if (Object.keys(personPatch).length > 0) {
      await tx.updateTable("persons").set(personPatch).where("id", "=", actor.personId).execute();
    }

    // Switch the current session to this company so the actor immediately acts as it
    if (actor.sessionId) {
      await tx.updateTable("sessions").set({ company_id: companyId }).where("id", "=", actor.sessionId).execute();
    }

    await emit({
      name: "company.created",
      subjectType: "company",
      subjectId: companyId,
      data: { handle, personId: actor.personId, inviteLinkId: null },
    });

    const says = input.kind === "individual" ? "Your record is ready." : `${name} is created.`;
    return did<CreateCompanyShows>(says, { href: "/start?step=work", shows: { companyId, handle } });
  },
});
