// A contact's timeline (design/42 C3, C5, C6): log a note, an update, a life update or an article, and every handle the words mention is
// added to them by itself; log a reply sent on another channel. Nothing leaves Pantara from here: the member sends it in the channel.
import { defineAct, did } from "@/core/act";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { handlesIn } from "../handles";
import { LogInput, ReplyInput, CHANNEL_NAME, KIND_NAME } from "../schema";
import { contactFor, holderOf, keepHandle, scopeOf } from "./load";

export const logEvent = defineAct({
  name: "crm.log",
  input: LogInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "crm.keep", null);
    const c = await contactFor(tx, actor, input.contactId);
    const at = new Date();
    await tx.insertInto("crm_events").values({ id: uuidv7(), contact_id: c.id, company_id: c.company_id, person_id: actor.personId, kind: input.kind, channel: input.channel, direction: input.direction,
      title: input.title ?? null, body: input.body, url: input.url ?? null, at }).execute();
    // self-enriching (C5): what the note mentions joins the contact, unless another contact already has it
    let found = 0;
    for (const h of handlesIn(`${input.body}\n${input.url ?? ""}`)) {
      const holder = await holderOf(tx, c.company_id, scopeOf(c), h.channel, h.value);
      if (!holder && (await keepHandle(tx, c, h.channel, h.value, "note"))) found++;
    }
    await tx.updateTable("crm_contacts").set({ last_touch_at: at, updated_at: at }).where("id", "=", c.id).execute();
    await emit({ name: "contact.logged", subjectType: "crm_contact", subjectId: c.id, data: { kind: input.kind, channel: input.channel, found } });
    return did(`${KIND_NAME[input.kind]} kept on ${c.name}${found ? `; ${found} new ${found === 1 ? "handle" : "handles"} found in it` : ""}.`, { href: `/contacts/${c.id}` });
  },
});

/** A reply typed in Pantara for a channel outside it: kept on the timeline as sent by you; the page has already opened the channel with it. */
export const logReply = defineAct({
  name: "crm.reply",
  input: ReplyInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "crm.keep", null);
    const c = await contactFor(tx, actor, input.contactId);
    const at = new Date();
    await tx.insertInto("crm_events").values({ id: uuidv7(), contact_id: c.id, company_id: c.company_id, person_id: actor.personId, kind: "reply", channel: input.channel, direction: "out", body: input.body, at }).execute();
    await tx.updateTable("crm_contacts").set({ last_touch_at: at, updated_at: at }).where("id", "=", c.id).execute();
    await emit({ name: "contact.replied", subjectType: "crm_contact", subjectId: c.id, data: { channel: input.channel } });
    return did(`Reply to ${c.name} kept, sent on ${CHANNEL_NAME[input.channel]}.`, { href: `/contacts/${c.id}` });
  },
});
