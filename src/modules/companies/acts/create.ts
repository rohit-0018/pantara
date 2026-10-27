// companies.create — the person's own record or a company they set up, with them as owner (Kirill 2026-10-21, stage 3)
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import { openAccess } from "@/core/plans";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { CreateCompanyInput } from "../schema";
import { companyNameProblem, handleVerdict } from "../names";

export const createCompany = defineAct({
  name: "companies.create",
  input: CreateCompanyInput,
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const person = await tx.selectFrom("persons").select(["name", "handle"]).where("id", "=", actor.personId).forUpdate().executeTakeFirstOrThrow();
    // onboarding makes one; another company comes later from Settings, not by answering the question twice
    const has = await tx.selectFrom("memberships").select("id").where("person_id", "=", actor.personId).where("removed_at", "is", null).executeTakeFirst();
    if (has) throw new Refused("You already have a record on Pantara. Switch to it, or add another company from Settings.", "already-member");
    const solo = input.kind === "individual";
    const name = solo ? person.name : input.name;
    const handle = solo ? person.handle : input.handle;
    if (!name) throw new Refused(solo ? "Say your name first, in Settings." : "Say the company's name.", "name");
    if (!handle) throw new Refused(solo ? "Pick a username first, in Settings." : "Pick a handle: it becomes the company's page address.", "input");
    if (handle) await sql`select pg_advisory_xact_lock(hashtext(${handle}))`.execute(tx); // persons and companies share one handle space, two unique indexes
    const badHandle = await handleVerdict(tx, handle, null, actor.personId); // their own @tag may become the company's address
    if (badHandle) throw new Refused(badHandle, "handle-taken");
    const badName = await companyNameProblem(tx, name, { operator: false, selfCompanyId: null });
    if (badName) throw new Refused(badName, "name");
    const companyId = uuidv7();
    await tx.insertInto("companies").values({
      id: companyId, handle, name, kind: input.kind, size: solo ? "1" : input.size ?? null,
      registered_in: input.registeredIn || null, website: input.website || null, registration_number: input.registrationPending ? null : input.registrationNumber || null, registration_pending: !!input.registrationPending,
    }).execute();
    await tx.insertInto("memberships").values({ id: uuidv7(), person_id: actor.personId, company_id: companyId, role: "owner", created_by: actor.personId }).execute();
    await openAccess(tx, companyId); // while testing is open, a new company starts on House (OPEN_ACCESS)
    await tx.updateTable("sessions").set({ company_id: companyId, moved_from_company_id: null }).where("id", "=", actor.sessionId).execute();
    await tx.updateTable("invite_uses").set({ company_id: companyId }).where("person_id", "=", actor.personId).where("company_id", "is", null).execute(); // the operator's link page counts what it produced
    await emit({ name: "company.created", subjectType: "company", subjectId: companyId, data: { handle, personId: actor.personId, kind: input.kind } });
    return did(`@${handle} exists, with you as its owner.`, { href: "/start?step=sectors", shows: { companyId, handle } });
  },
});
