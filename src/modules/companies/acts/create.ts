// companies.create — create your own record (individual) or a company, you as owner.
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { takeFile, prepareFile } from "@/core/files";
import { CreateCompanyInput } from "../schema";
import { companyNameProblem, handleReserved, handleVerdict, personNameProblem } from "../names";

export type CreateCompanyShows = { companyId: string; handle: string };

const normalizeSize = (s?: string): string | null => {
  if (!s) return null;
  if (s === "Just me" || s === "1") return "1";
  if (s === "2–10" || s === "2-10") return "2-10";
  if (s === "11–50" || s === "11-50") return "11-50";
  if (s === "51–200" || s === "51-200") return "51-200";
  if (s === "200+" || s === "201+") return "201+";
  return s;
};

export const createCompany = defineAct({
  name: "companies.create",
  input: CreateCompanyInput,
  requires: "session",
  async prepare(input, actor) {
    may(actor, "person.self", null);
    if (input.cvFile) {
      return { ...input, cvFile: await prepareFile(input.cvFile, ["application/pdf"]) };
    }
    return input;
  },
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);

    // SPEC §Account · 1: resubmitting cannot create a second company
    if (actor.companyId) throw new Refused("You already have a company set up.", "company-exists");
    const existingOwner = await tx.selectFrom("memberships").select("company_id").where("person_id", "=", actor.personId).where("role", "=", "owner").where("removed_at", "is", null).executeTakeFirst();
    if (existingOwner) throw new Refused("You already have a company set up.", "company-exists");

    const person = await tx.selectFrom("persons").selectAll().where("id", "=", actor.personId).executeTakeFirst();
    if (!person) throw new Refused("You are not signed in.", "person.self");

    const name = (input.name?.trim() || (input.kind === "individual" ? person.name : "") || "").trim();
    if (!name) throw new Refused("Say the name: your own, or the company's.", "name");

    const badName = await companyNameProblem(tx, name, { operator: actor.operator, selfCompanyId: null });
    if (badName && input.kind === "company") throw new Refused(badName, "name");
    if (badName && input.kind === "individual") {
      // Individual names cannot read as a registered company
      throw new Refused(badName, "name");
    }
    if (input.kind === "individual") {
      const badPerson = personNameProblem(name, actor.operator);
      if (badPerson) throw new Refused(badPerson, "name");
    }

    const rawHandle = input.handle?.trim().toLowerCase() || (input.kind === "individual" ? person.handle : null);
    if (!rawHandle) throw new Refused("Pick a handle.", "handle-taken");
    const handle = rawHandle.trim().toLowerCase();
    if (handleReserved(handle)) throw new Refused("That handle is reserved: it would read as Pantara's own. Try another.", "handle-taken");
    // serialize handle reservation: two actors cannot claim the same address concurrently (SPEC §Account · 1).
    await sql`select pg_advisory_xact_lock(hashtext(${handle}))`.execute(tx);
    const badHandle = await handleVerdict(tx, handle, null, actor.personId);
    if (badHandle) throw new Refused(badHandle, "handle-taken");

    let cvFileId: string | null = input.cvFileId ?? null;
    if (input.cvFile) {
      const cvDoc = await takeFile(tx, input.cvFile, { kind: "cv", ownerPersonId: actor.personId, allow: ["application/pdf"] });
      cvFileId = cvDoc.id;
    }

    const location = input.city?.trim() || input.location?.trim() || null;
    const size = normalizeSize(input.size);
    const companyId = uuidv7();

    await tx
      .insertInto("companies")
      .values({
        id: companyId,
        name,
        handle,
        kind: input.kind,
        personal_profile_attached: input.kind === "individual",
        registered_in: input.registeredIn?.trim() || null,
        website: input.website?.trim() || null,
        registration_number: input.registrationNumber?.trim() || null,
        size,
        location,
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

    // Update person details if provided
    const personPatch: {
      name?: string;
      handle?: string;
      country?: string;
      contract_law?: string;
      currency?: string;
      timezone?: string;
      cv_file_id?: string | null;
      cv_public?: boolean;
    } = {};
    if (input.kind === "individual" && name && name !== person.name) personPatch.name = name;
    if (input.kind === "individual" && handle && handle !== person.handle) personPatch.handle = handle;
    if (input.country?.trim()) personPatch.country = input.country.trim();
    if (input.contractLaw?.trim()) personPatch.contract_law = input.contractLaw.trim();
    if (input.currency) personPatch.currency = input.currency;
    if (input.timezone?.trim()) personPatch.timezone = input.timezone.trim();
    if (cvFileId) personPatch.cv_file_id = cvFileId;
    if (typeof input.cvPublic === "boolean") personPatch.cv_public = input.cvPublic;

    if (Object.keys(personPatch).length > 0) {
      await tx.updateTable("persons").set(personPatch).where("id", "=", actor.personId).execute();
    }

    // Save place in social_cards if city given
    if (location) {
      await tx
        .insertInto("social_cards")
        .values({ person_id: actor.personId, place: location })
        .onConflict((oc) => oc.column("person_id").doUpdateSet({ place: location, updated_at: new Date() }))
        .execute();
    }

    // Save optional social links: private by default, kept attached to person when private (SPEC §A company record · 1)
    if (input.links) {
      const linkEntries: { kind: "website" | "x" | "other"; url: string; public: boolean }[] = [];
      if (input.links.website?.trim()) {
        linkEntries.push({
          kind: "website",
          url: input.links.website.trim(),
          public: input.kind === "company" || Boolean(input.links.websitePublic),
        });
      }
      if (input.links.x?.trim()) {
        linkEntries.push({
          kind: "x",
          url: input.links.x.trim(),
          public: Boolean(input.links.xPublic),
        });
      }
      if (input.links.other?.trim()) {
        linkEntries.push({
          kind: "other",
          url: input.links.other.trim(),
          public: Boolean(input.links.otherPublic),
        });
      }
      for (const l of linkEntries) {
        await tx.insertInto("social_links").values({
          id: uuidv7(),
          company_id: l.public ? companyId : null,
          person_id: actor.personId,
          kind: l.kind,
          url: l.url,
        }).execute();
      }
    }

    // Switch the current session to this company so the actor immediately acts as it
    if (actor.sessionId) {
      await tx.updateTable("sessions").set({ company_id: companyId }).where("id", "=", actor.sessionId).execute();
    }

    // If the person joined via an invite link, link this new company to the invite use
    await tx
      .updateTable("invite_uses")
      .set({ company_id: companyId })
      .where("person_id", "=", actor.personId)
      .where("company_id", "is", null)
      .execute();

    const inviteUse = await tx
      .selectFrom("invite_uses")
      .select("invite_link_id")
      .where("person_id", "=", actor.personId)
      .where("company_id", "=", companyId)
      .executeTakeFirst();

    await emit({
      name: "company.created",
      subjectType: "company",
      subjectId: companyId,
      data: { handle, personId: actor.personId, inviteLinkId: inviteUse?.invite_link_id ?? null },
    });

    const says = input.kind === "individual" ? "Your record is ready." : `${name} is created.`;
    return did<CreateCompanyShows>(says, { href: "/start?step=work", shows: { companyId, handle } });
  },
});
