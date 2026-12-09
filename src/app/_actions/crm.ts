"use server";
// Contacts (design/42): each form's act, the reply that goes through the inbox when the contact's company is on Pantara, and the draft.
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { opFrom } from "@/core/op"; // every form's op id reaches its act (24 L-18)
import { viewer } from "@/core/session";
import { addContact, editContact, removeContact, addHandle, removeHandle, markContact, setPrivacy, mergeContacts, linkContact } from "@/modules/crm/acts/contacts";
import { logEvent, logReply } from "@/modules/crm/acts/timeline";
import { importContacts } from "@/modules/crm/acts/import";
import { startWatch, stopWatch, addTopic, removeTopic, askChannel } from "@/modules/crm/acts/watch";
import { open } from "@/modules/messages/acts/conversations";
import { draftFor } from "@/modules/crm/draft";
import { companiesNamed } from "@/modules/crm/queries";
import { CHANNELS, EVENT_CHANNELS, type EventChannel } from "@/modules/crm/schema";
import { isHidden } from "@/ui/nav-places";

const str = (d: FormData, k: string) => (typeof d.get(k) === "string" ? (d.get(k) as string) : undefined);
const opt = (d: FormData, k: string) => { const v = str(d, k)?.trim(); return v ? v : undefined; };
// Contacts is hidden (ui/nav-places HIDDEN_PLACES): a stale tab or a replayed action writes nothing
const closed = () => isHidden("/contacts");
const CLOSED: Outcome = { ok: false, refused: true, says: "Contacts is not open yet.", code: "closed" };
const on = (d: FormData, k: string) => d.get(k) === "1" || d.get(k) === "on";

export async function addContactAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); if (closed()) return CLOSED;
  const handles = CHANNELS.map((channel) => ({ channel, value: opt(d, `h_${channel}`) })).filter((h): h is { channel: (typeof CHANNELS)[number]; value: string } => !!h.value);
  const marks = (["priority", "close", "favourite"] as const).filter((m) => on(d, `m_${m}`));
  return addContact({ name: str(d, "name"), headline: opt(d, "headline"), org: opt(d, "org"), private: on(d, "private"), handles, marks, linkedCompanyId: opt(d, "linkedCompanyId"), linkedPersonId: opt(d, "linkedPersonId") });
}
export async function editContactAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); if (closed()) return CLOSED;
  return editContact({ contactId: str(d, "contactId"), name: str(d, "name"), headline: opt(d, "headline"), org: opt(d, "org"), topics: (str(d, "topics") ?? "").split(",").map((t) => t.trim()).filter((t) => t.length >= 2) });
}
export async function removeContactAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); if (closed()) return CLOSED; return removeContact({ contactId: str(d, "contactId") }); }
export async function addHandleAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); if (closed()) return CLOSED; return addHandle({ contactId: str(d, "contactId"), channel: str(d, "channel"), value: str(d, "value") }); }
export async function removeHandleAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); if (closed()) return CLOSED; return removeHandle({ contactId: str(d, "contactId"), channel: str(d, "channel"), value: str(d, "value") }); }
export async function markAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); if (closed()) return CLOSED; return markContact({ contactId: str(d, "contactId"), mark: str(d, "mark"), on: on(d, "on") }); }
export async function privacyAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); if (closed()) return CLOSED; return setPrivacy({ contactId: str(d, "contactId"), private: on(d, "private") }); }
export async function mergeAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); if (closed()) return CLOSED; return mergeContacts({ keepId: str(d, "keepId"), dropId: str(d, "dropId") }); }
export async function linkAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); if (closed()) return CLOSED; return linkContact({ contactId: str(d, "contactId"), companyId: opt(d, "companyId") ?? null }); }
export async function logAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); if (closed()) return CLOSED;
  return logEvent({ contactId: str(d, "contactId"), kind: str(d, "kind"), channel: opt(d, "channel"), direction: opt(d, "direction"), title: opt(d, "title"), body: str(d, "body"), url: opt(d, "url") });
}
export async function importAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); if (closed()) return CLOSED; return importContacts({ text: str(d, "text"), private: on(d, "private") }); }
export async function watchAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); if (closed()) return CLOSED; return startWatch({ contactId: opt(d, "contactId"), companyId: opt(d, "companyId") }); }
export async function unwatchAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); if (closed()) return CLOSED; return stopWatch({ watchId: str(d, "watchId") }); }
export async function addTopicAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); if (closed()) return CLOSED; return addTopic({ topic: str(d, "topic") }); }
export async function removeTopicAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); if (closed()) return CLOSED; return removeTopic({ topic: str(d, "topic") }); }
export async function askChannelAction(_: Outcome | null, d: FormData): Promise<Outcome> { opFrom(d); if (closed()) return CLOSED; return askChannel({ channel: str(d, "channel") }); }

/** A reply from the contact's page: through the inbox when their company is on Pantara (the listener puts it on the timeline), otherwise
 *  kept on the timeline while the page opens the channel with the words in it. */
export async function replyAction(input: { contactId: string; channel: string; body: string; toCompanyId?: string | null }): Promise<Outcome> {
  if (closed()) return CLOSED;
  if (input.channel === "pantara") {
    if (!input.toCompanyId) return { ok: false, refused: true, says: "Link them to their company on Pantara first, or reply on another channel.", code: "no-company" };
    return open({ toCompanyId: input.toCompanyId, body: input.body });
  }
  return logReply({ contactId: input.contactId, channel: input.channel, body: input.body });
}

export async function draftAction(input: { contactId: string; channel: string; aim?: string }) {
  if (closed()) return { ok: false as const, says: CLOSED.says };
  const actor = await viewer();
  if (!actor?.companyId) return { ok: false as const, says: "Sign in as a company first." };
  if (!/^[0-9a-f-]{36}$/i.test(input.contactId)) return { ok: false as const, says: "No such contact." };
  const channel = (EVENT_CHANNELS as readonly string[]).includes(input.channel) ? (input.channel as EventChannel) : "pantara";
  return draftFor(actor, input.contactId, channel, input.aim?.trim().slice(0, 300) || null);
}

export async function findCompaniesAction(q: string) {
  if (closed()) return [];
  const actor = await viewer();
  if (!actor?.companyId) return [];
  return companiesNamed(String(q ?? ""), actor.companyId);
}
