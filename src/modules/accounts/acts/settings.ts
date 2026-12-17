import { z } from "zod";
// accounts.updateSettings / updateProfile / addSocialLink / removeSocialLink / acceptTerms / setConsent
// SPEC §Settings · 1, 5 (timezone, currency, date format), 4 (contact rule); §Account · 10; §Terms · 1–3, 5
import { sql } from "kysely";
import { faceSql } from "@/core/faces";
import { defineAct, did, forgetTermsCache } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { planFor } from "@/core/plans";
import { personNameProblem } from "@/modules/companies/names";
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
    if (input.country) patch.country = input.country;
    if (input.contractLaw) patch.contract_law = input.contractLaw;
    if (input.contactRule) patch.contact_rule = input.contactRule;
    if (input.browseMode) {
      const plan = input.browseMode !== "visible" && actor.companyId ? await planFor(tx, actor.companyId) : null;
      // Plans p2 "Browse privately": Operator and House
      if (input.browseMode !== "visible" && !plan?.features.browse_private) throw new Refused(`Browsing privately comes with Operator and House; ${plan ? `${plan.name} does not include it` : "join or start a company on one of them first"}.`, "plan");
      patch.browse_mode = input.browseMode;
    }
    if (!Object.keys(patch).length) return did("Nothing to change.");
    await tx.updateTable("persons").set(patch).where("id", "=", actor.personId).execute();
    await emit({ name: "settings.changed", subjectType: "person", subjectId: actor.personId, data: patch });
    return did("Saved. Every screen uses it from now.", { href: "/settings" });
  },
});

/** Your own name and words, before the address is confirmed too (B07). */
export const updateProfile = defineAct({
  name: "accounts.updateProfile",
  input: ProfileInput,
  requires: "session",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const bad = input.name && input.name !== actor.personName ? personNameProblem(input.name, actor.operator) : null; // 25 I-1
    if (bad) throw new Refused(bad, "name");
    // a line kept from the person's own pages stays marked "Said by them" (0166) only while it is the words that came from there
    const was = await tx.selectFrom("persons").select(["headline", "bio"]).where("id", "=", actor.personId).forUpdate().executeTakeFirstOrThrow();
    const headline = input.headline ?? null, bio = input.bio ?? null;
    await tx.updateTable("persons").set({ name: input.name ?? null, headline, bio, ...(headline !== was.headline ? { headline_said_by: null } : {}), ...(bio !== was.bio ? { bio_said_by: null } : {}) }).where("id", "=", actor.personId).execute();
    await emit({ name: "profile.changed", subjectType: "person", subjectId: actor.personId });
    return did("Your profile is updated.", { href: "/settings#account" });
  },
});

export const addSocialLink = defineAct({
  name: "accounts.addSocialLink",
  input: SocialLinkInput,
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    if (input.onCompany) { may(actor, "company.live", null); may(actor, "company.record", null); } else may(actor, "person.self", null); // 24 A-1
    if (!/^https?:\/\//.test(input.url)) throw new Refused("Links start with http:// or https://.", "bad-url");
    const owner = input.onCompany ? ["company_id", actor.companyId!] as const : ["person_id", actor.personId] as const;
    const had = await tx.selectFrom("social_links").select("id").where(owner[0], "=", owner[1]).where("kind", "=", input.kind).where("url", "=", input.url).executeTakeFirst();
    if (had) return did("Link added.", { shows: { id: had.id } }); // the onboarding "me" step can be sent again from Check your details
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
    if (link.company_id) { if (link.company_id !== actor.companyId) throw new Refused("That link is not yours.", "not-yours"); may(actor, "company.live", null); may(actor, "company.record", null); } // 24 A-1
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

/** accounts.setPicture — the person's profile picture, one of the drawn designs (client call 2026-11-26, 41:14): a default one; a House one
 *  while the company is on House; a Race one once the company has earned that face. Null puts the initials back. */
export const SetPictureInput = z.object({ picture: z.string().regex(/^(default:[0-7]|house:[0-5]|race:(Iron|Verdigris|Gold))$/).nullable() });
const RANK: Record<string, number> = { Iron: 1, Verdigris: 2, Gold: 3 };
export const setPicture = defineAct({
  name: "accounts.setPicture",
  input: SetPictureInput,
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const p = input.picture;
    if (p?.startsWith("house:")) {
      const plan = actor.companyId ? await planFor(tx, actor.companyId) : null;
      if (!plan || (plan.code !== "house" && plan.code !== "operator")) throw new Refused("The premium pictures come with House.", "plan", { href: "/premium#plan-house" });
    }
    if (p?.startsWith("race:")) {
      const want = p.slice(5);
      const face = actor.companyId ? (await sql<{ face: string | null }>`select ${faceSql("c.id")} as face from companies c where c.id = ${actor.companyId}`.execute(tx)).rows[0]?.face ?? null : null;
      if (!face || RANK[face]! < RANK[want]!) throw new Refused(`The ${want} picture is earned on the Race.`, "not-earned", { href: "/race" });
    }
    await tx.updateTable("persons").set({ picture: p }).where("id", "=", actor.personId).execute();
    await emit({ name: "profile.changed", subjectType: "person", subjectId: actor.personId, data: { picture: p } });
    return did(p ? "Your picture is saved." : "Your initials are back.", { href: "/settings#account" });
  },
});

