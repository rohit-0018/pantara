// accounts.updateSettings / updateProfile / addSocialLink / removeSocialLink / acceptTerms / setConsent
// SPEC §Settings · 1, 5 (timezone, currency, date format), 4 (contact rule); §Account · 10; §Terms · 1–3, 5
import { defineAct, did, forgetTermsCache } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { personNameProblem, handleReserved, handleVerdict } from "@/modules/companies/names";
import { SettingsInput, ProfileInput, SocialLinkInput, RemoveSocialLinkInput, AcceptTermsInput, ConsentInput } from "../schema";

export const updateSettings = defineAct({
  name: "accounts.updateSettings",
  input: SettingsInput,
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const patch: Record<string, string> = {};
    if (input.timezone) {
      try { new Intl.DateTimeFormat("en-GB", { timeZone: input.timezone }); } catch { throw new Refused("That timezone is not on the list. Use one like Europe/London.", "bad-timezone"); }
      patch.timezone = input.timezone;
    }
    if (input.currency) patch.currency = input.currency;
    if (input.dateFormat) patch.date_format = input.dateFormat;
    if (input.contactRule) patch.contact_rule = input.contactRule;
    if (!Object.keys(patch).length) return did("Nothing to change.");
    await tx.updateTable("persons").set(patch).where("id", "=", actor.personId).execute();
    await emit({ name: "settings.changed", subjectType: "person", subjectId: actor.personId, data: patch });
    return did("Saved. Every screen uses it from now.", { href: "/settings" });
  },
});

export const updateProfile = defineAct({
  name: "accounts.updateProfile",
  input: ProfileInput,
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const bad = input.name && input.name !== actor.personName ? personNameProblem(input.name, actor.operator) : null; // 25 I-1
    if (bad) throw new Refused(bad, "name");

    const patch: Record<string, string | null> = {};
    if (input.name !== undefined) patch.name = input.name || null;
    if (input.headline !== undefined) patch.headline = input.headline || null;
    if (input.bio !== undefined) patch.bio = input.bio || null;
    if (input.country !== undefined) patch.country = input.country || null;
    if (input.contractLaw !== undefined) patch.contract_law = input.contractLaw || null;
    if (input.handle !== undefined && input.handle) {
      const h = input.handle.trim().toLowerCase();
      if (handleReserved(h)) throw new Refused("That handle is reserved: it would read as Pantara's own. Try another.", "handle-taken");
      const badH = await handleVerdict(tx, h, null, actor.personId);
      if (badH) throw new Refused(badH, "handle-taken");
      patch.handle = h;
    }

    if (Object.keys(patch).length > 0) {
      await tx.updateTable("persons").set(patch).where("id", "=", actor.personId).execute();
    }
    await emit({ name: "profile.changed", subjectType: "person", subjectId: actor.personId });
    return did("Your profile is updated.", { href: "/settings#account" });
  },
});

export const addSocialLink = defineAct({
  name: "accounts.addSocialLink",
  input: SocialLinkInput,
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    if (input.onCompany) { may(actor, "company.live", null); may(actor, "company.edit", null); } else may(actor, "person.self", null); // 24 A-1
    if (!/^https?:\/\//.test(input.url)) throw new Refused("Links start with http:// or https://.", "bad-url");
    const id = uuidv7();
    await tx.insertInto("social_links").values({ id, company_id: input.onCompany ? actor.companyId : null, person_id: input.onCompany ? null : actor.personId, kind: input.kind, url: input.url }).execute();
    await emit({ name: "social_link.added", subjectType: input.onCompany ? "company" : "person", subjectId: input.onCompany ? actor.companyId! : actor.personId, data: { id, kind: input.kind } });
    return did("Link added.", { shows: { id } });
  },
});

export const removeSocialLink = defineAct({
  name: "accounts.removeSocialLink",
  input: RemoveSocialLinkInput,
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    const link = await tx.selectFrom("social_links").selectAll().where("id", "=", input.id).executeTakeFirst();
    if (!link) throw new Refused("That link is already gone.", "gone");
    if (link.company_id) { if (link.company_id !== actor.companyId) throw new Refused("That link is not yours.", "not-yours"); may(actor, "company.live", null); may(actor, "company.edit", null); } // 24 A-1
    else if (link.person_id !== actor.personId) throw new Refused("That link is not yours.", "not-yours");
    await tx.deleteFrom("social_links").where("id", "=", input.id).execute();
    await emit({ name: "social_link.removed", subjectType: link.company_id ? "company" : "person", subjectId: link.company_id ?? link.person_id!, data: { id: input.id } });
    return did("Link removed.");
  },
});

export const acceptTerms = defineAct({
  name: "accounts.acceptTerms",
  input: AcceptTermsInput,
  requires: "session",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const v = await tx.selectFrom("terms_versions").select(["id", "version", "kind"]).where("id", "=", input.termsVersionId).executeTakeFirst();
    if (!v) throw new Refused("That version of the terms does not exist.", "no-version");
    await tx.insertInto("terms_acceptances").values({ id: uuidv7(), person_id: actor.personId, terms_version_id: v.id }).execute();
    await emit({ name: "terms.accepted", subjectType: "person", subjectId: actor.personId, data: { version: v.version, kind: v.kind } });
    forgetTermsCache(); // the gate and /promises read the current versions afresh on the next request (26 Q-14)
    return did(`You accepted version ${v.version}.`, { href: "/" });
  },
});

export const setConsent = defineAct({
  name: "accounts.setConsent",
  input: ConsentInput,
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    await tx.insertInto("consents").values({ person_id: actor.personId, key: input.key, allowed: input.allowed })
      .onConflict((oc) => oc.columns(["person_id", "key"]).doUpdateSet({ allowed: input.allowed, at: new Date() })).execute();
    await emit({ name: "consent.changed", subjectType: "person", subjectId: actor.personId, data: { key: input.key, allowed: input.allowed } });
    return did(input.allowed ? "Allowed." : "Turned off.");
  },
});

