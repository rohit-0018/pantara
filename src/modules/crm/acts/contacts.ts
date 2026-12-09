// Contacts kept by a company (design/42 C1, C2, C8): add, change, remove, mark, keep private, link to a Pantara company, merge two.
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { normalise } from "../handles";
import { AddContactInput, EditContactInput, ContactRef, AddHandleInput, RemoveHandleInput, MarkInput, PrivacyInput, MergeInput, LinkInput, MARK_NAME, CHANNEL_NAME } from "../schema";
import { contactFor, holderOf, keepHandle, companyByEmail, scopeOf } from "./load";

const CAP = 5000; // contacts a company keeps

export const addContact = defineAct({
  name: "crm.add",
  input: AddContactInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "crm.keep", null);
    const companyId = actor.companyId!;
    const scope = input.private ? actor.personId : "team";
    const handles = input.handles.map((h) => ({ channel: h.channel, value: normalise(h.channel, h.value) }));
    const bad = handles.findIndex((h) => !h.value);
    if (bad >= 0) throw new Refused(`That does not read as ${CHANNEL_NAME[input.handles[bad]!.channel]}: check it and try again.`, "bad-handle");
    // a member added from their profile is one contact however often the button is pressed
    if (input.linkedPersonId) {
      const had = await tx.selectFrom("crm_contacts").select("id").where("company_id", "=", companyId).where("linked_person_id", "=", input.linkedPersonId)
        .where((eb) => (input.private ? eb("owner_person_id", "=", actor.personId).and("private", "=", true) : eb("private", "=", false))).executeTakeFirst();
      if (had) return did(`${input.name} is already in your contacts.`, { href: `/contacts/${had.id}` });
    }
    for (const h of handles) {
      const at = await holderOf(tx, companyId, scope, h.channel, h.value!);
      if (at) return did(`${input.name} is already in your contacts, by that ${CHANNEL_NAME[h.channel]}.`, { href: `/contacts/${at}` });
    }
    const n = await tx.selectFrom("crm_contacts").select((eb) => eb.fn.countAll<number>().as("n")).where("company_id", "=", companyId).executeTakeFirstOrThrow();
    if (Number(n.n) >= CAP) throw new Refused(`${CAP.toLocaleString("en-GB")} contacts is the ceiling for a company; remove some first.`, "too-many");
    const linked = input.linkedCompanyId
      ? (await tx.selectFrom("companies").select("id").where("id", "=", input.linkedCompanyId).where("state", "=", "active").where("in_directory", "=", true).executeTakeFirst())?.id ?? null
      : await companyByEmail(tx, handles.find((h) => h.channel === "email")?.value ?? undefined);
    const id = uuidv7();
    await tx.insertInto("crm_contacts").values({ id, company_id: companyId, owner_person_id: actor.personId, private: input.private, name: input.name, headline: input.headline ?? null, org: input.org ?? null, linked_company_id: linked, linked_person_id: input.linkedPersonId ?? null }).execute();
    const c = { id, company_id: companyId, private: input.private, owner_person_id: actor.personId };
    for (const h of handles) await keepHandle(tx, c, h.channel, h.value!, "manual");
    for (const m of input.marks) await tx.insertInto("crm_marks").values({ contact_id: id, person_id: actor.personId, mark: m }).onConflict((oc) => oc.doNothing()).execute();
    await emit({ name: "contact.added", subjectType: "crm_contact", subjectId: id, data: { private: input.private, linked: !!linked } });
    return did(`${input.name} is in your contacts${input.private ? ", kept private" : ""}.`, { href: `/contacts/${id}` });
  },
});

export const editContact = defineAct({
  name: "crm.edit",
  input: EditContactInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "crm.keep", null);
    const c = await contactFor(tx, actor, input.contactId);
    const topics = [...new Set(input.topics.map((t) => t.toLowerCase()))];
    await tx.updateTable("crm_contacts").set({ name: input.name, headline: input.headline ?? null, org: input.org ?? null, topics, updated_at: new Date() }).where("id", "=", c.id).execute();
    await emit({ name: "contact.edited", subjectType: "crm_contact", subjectId: c.id });
    return did(`${input.name} is saved.`, { href: `/contacts/${c.id}` });
  },
});

export const removeContact = defineAct({
  name: "crm.remove",
  input: ContactRef,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "crm.keep", null);
    const c = await contactFor(tx, actor, input.contactId);
    await tx.deleteFrom("crm_contacts").where("id", "=", c.id).execute();
    await emit({ name: "contact.removed", subjectType: "crm_contact", subjectId: c.id });
    return did(`${c.name} is no longer in your contacts.`, { href: "/contacts/all" });
  },
});

export const addHandle = defineAct({
  name: "crm.addHandle",
  input: AddHandleInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "crm.keep", null);
    const c = await contactFor(tx, actor, input.contactId);
    const value = normalise(input.channel, input.value);
    if (!value) throw new Refused(`That does not read as ${CHANNEL_NAME[input.channel]}: check it and try again.`, "bad-handle", { field: "value" });
    const at = await holderOf(tx, c.company_id, scopeOf(c), input.channel, value);
    if (at && at !== c.id) throw new Refused(`Another contact already has that ${CHANNEL_NAME[input.channel]}: merge the two instead.`, "taken", { href: `/contacts/${at}` });
    await keepHandle(tx, c, input.channel, value, "manual");
    if (input.channel === "email" && !c.linked_company_id) {
      const linked = await companyByEmail(tx, value);
      if (linked) await tx.updateTable("crm_contacts").set({ linked_company_id: linked }).where("id", "=", c.id).execute();
    }
    await tx.updateTable("crm_contacts").set({ updated_at: new Date() }).where("id", "=", c.id).execute();
    await emit({ name: "contact.handleAdded", subjectType: "crm_contact", subjectId: c.id, data: { channel: input.channel } });
    return did(`${CHANNEL_NAME[input.channel]} added to ${c.name}.`, { href: `/contacts/${c.id}` });
  },
});

export const removeHandle = defineAct({
  name: "crm.removeHandle",
  input: RemoveHandleInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "crm.keep", null);
    const c = await contactFor(tx, actor, input.contactId);
    const value = normalise(input.channel, input.value) ?? input.value;
    await tx.deleteFrom("crm_handles").where("contact_id", "=", c.id).where("channel", "=", input.channel).where("value", "=", value).execute();
    await emit({ name: "contact.handleRemoved", subjectType: "crm_contact", subjectId: c.id, data: { channel: input.channel } });
    return did(`${CHANNEL_NAME[input.channel]} taken off ${c.name}.`, { href: `/contacts/${c.id}` });
  },
});

export const markContact = defineAct({
  name: "crm.mark",
  input: MarkInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "crm.keep", null);
    const c = await contactFor(tx, actor, input.contactId);
    if (input.on) await tx.insertInto("crm_marks").values({ contact_id: c.id, person_id: actor.personId, mark: input.mark }).onConflict((oc) => oc.doNothing()).execute();
    else await tx.deleteFrom("crm_marks").where("contact_id", "=", c.id).where("person_id", "=", actor.personId).where("mark", "=", input.mark).execute();
    await emit({ name: "contact.marked", subjectType: "crm_contact", subjectId: c.id, data: { mark: input.mark, on: input.on } });
    return did(input.on ? `${c.name} is marked ${MARK_NAME[input.mark].toLowerCase()}, for you alone.` : `${c.name} is no longer marked ${MARK_NAME[input.mark].toLowerCase()}.`, { href: `/contacts/${c.id}` });
  },
});

export const setPrivacy = defineAct({
  name: "crm.privacy",
  input: PrivacyInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "crm.keep", null);
    const c = await contactFor(tx, actor, input.contactId);
    if (c.owner_person_id !== actor.personId) throw new Refused("Only the teammate who added a contact decides whether it is private.", "not-owner");
    if (c.private === input.private) return did(input.private ? `${c.name} is already private.` : `${c.name} is already shared with your team.`, { href: `/contacts/${c.id}` });
    const scope = input.private ? actor.personId : "team";
    const clash = await sql<{ id: string }>`select h.contact_id as id from crm_handles mine join crm_handles h on h.company_id = mine.company_id and h.channel = mine.channel and h.value = mine.value and h.scope = ${scope} and h.contact_id <> mine.contact_id where mine.contact_id = ${c.id} limit 1`.execute(tx);
    if (clash.rows[0]) throw new Refused(input.private ? "You already keep a private contact with one of these handles: merge the two first." : "Your team already has a contact with one of these handles: merge into it instead.", "taken", { href: `/contacts/${clash.rows[0].id}` });
    await tx.updateTable("crm_handles").set({ scope }).where("contact_id", "=", c.id).execute();
    await tx.updateTable("crm_contacts").set({ private: input.private, updated_at: new Date() }).where("id", "=", c.id).execute();
    // made private: a teammate's watch on them stops, so no notice names them to someone who can no longer open them
    if (input.private) await tx.updateTable("crm_watches").set({ stopped_at: new Date() }).where("contact_id", "=", c.id).where("person_id", "<>", actor.personId).where("stopped_at", "is", null).execute();
    await emit({ name: "contact.privacyChanged", subjectType: "crm_contact", subjectId: c.id, data: { private: input.private } });
    return did(input.private ? `${c.name} is private: only you see them.` : `${c.name} is shared with your team.`, { href: `/contacts/${c.id}` });
  },
});

export const linkContact = defineAct({
  name: "crm.link",
  input: LinkInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "crm.keep", null);
    const c = await contactFor(tx, actor, input.contactId);
    let name: string | null = null;
    if (input.companyId) {
      const co = await tx.selectFrom("companies").select(["id", "name"]).where("id", "=", input.companyId).where("state", "=", "active").where("in_directory", "=", true).executeTakeFirst();
      if (!co) throw new Refused("No such company on Pantara.", "not-found");
      name = co.name;
    }
    await tx.updateTable("crm_contacts").set({ linked_company_id: input.companyId, updated_at: new Date() }).where("id", "=", c.id).execute();
    await emit({ name: "contact.linked", subjectType: "crm_contact", subjectId: c.id, data: { companyId: input.companyId } });
    return did(name ? `${c.name} is linked to ${name}: their news reaches Today.` : `${c.name} is no longer linked to a company.`, { href: `/contacts/${c.id}` });
  },
});

export const mergeContacts = defineAct({
  name: "crm.merge",
  input: MergeInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "crm.keep", null);
    if (input.keepId === input.dropId) throw new Refused("Pick two different contacts.", "same");
    const keep = await contactFor(tx, actor, input.keepId);
    const drop = await contactFor(tx, actor, input.dropId);
    if (keep.private !== drop.private) throw new Refused("A private contact and a shared one cannot be merged: make them both private or both shared first.", "mixed");
    // the dropped one's handles, marks and timeline move over; what the kept one already has stays as it is
    // taken off the dropped one and put on the kept one in one statement: the scope's unique index would refuse a copy while both exist
    await sql`with moved as (delete from crm_handles where contact_id = ${drop.id} returning company_id, scope, channel, value, source, created_at)
      insert into crm_handles (contact_id, company_id, scope, channel, value, source, created_at) select ${keep.id}, company_id, scope, channel, value, source, created_at from moved
      on conflict do nothing`.execute(tx);
    await sql`insert into crm_marks (contact_id, person_id, mark, created_at) select ${keep.id}, person_id, mark, created_at from crm_marks where contact_id = ${drop.id} on conflict do nothing`.execute(tx);
    await sql`update crm_events e set contact_id = ${keep.id} where contact_id = ${drop.id} and not (message_id is not null and exists (select 1 from crm_events k where k.contact_id = ${keep.id} and k.message_id = e.message_id))`.execute(tx);
    await tx.updateTable("crm_watches").set({ contact_id: keep.id }).where("contact_id", "=", drop.id).execute();
    await sql`update crm_contacts k set linked_company_id = coalesce(k.linked_company_id, d.linked_company_id), headline = coalesce(k.headline, d.headline), org = coalesce(k.org, d.org),
      topics = array(select distinct unnest(k.topics || d.topics)), last_touch_at = greatest(k.last_touch_at, d.last_touch_at), updated_at = now()
      from crm_contacts d where k.id = ${keep.id} and d.id = ${drop.id}`.execute(tx);
    await tx.deleteFrom("crm_contacts").where("id", "=", drop.id).execute();
    await emit({ name: "contact.merged", subjectType: "crm_contact", subjectId: keep.id, data: { dropped: drop.id } });
    return did(`${drop.name} is merged into ${keep.name}.`, { href: `/contacts/${keep.id}` });
  },
});
