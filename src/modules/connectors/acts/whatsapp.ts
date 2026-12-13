// connectors.connectWhatsApp / disconnectWhatsApp / sendWhatsApp: the person's own WhatsApp Business number, never the company's (client
// 2026-12-12). A reply goes out only by the member's press on its draft card; whatsapp_reply draws the card and never calls this (tiers: never).
import { z } from "zod";
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { log } from "@/core/log";
import { encrypt, openSecret } from "@/core/secret";
import { seal, unseal } from "@/core/login-flow";
import { whatsappPort, whatsappClient, WaAuthLost, WaRefused, WHATSAPP_TEXT_MAX, type WaNumber } from "@/core/ports/whatsapp";
import { markWhatsAppReconnect } from "@/core/whatsapp-access";
import { WHATSAPP_WINDOW_MS } from "../whatsapp-queries";

const GRANT_MS = 10 * 60_000;
type Grant = { token: string; number: WaNumber };
/** The callback hands the act Meta's answer sealed, so an act trusts nothing a form could type (connectGoogle's rule). */
export const sealWhatsAppGrant = (g: Grant) => seal("whatsapp-grant", g, GRANT_MS);
const openGrant = (blob: string) => unseal<"whatsapp-grant", Grant>("whatsapp-grant", blob);
const OFF = "WhatsApp is not set up on Pantara yet.";
export const RECONNECT_WA = "WhatsApp stopped accepting Pantara's access to your number (it was removed in the WhatsApp Business app or in Meta's Business settings). Connect WhatsApp again to go on.";

export const connectWhatsApp = defineAct({
  name: "connectors.connectWhatsApp",
  input: z.object({ grant: z.string().min(20).max(12_000) }),
  requires: "session",
  rate: { gate: "login.connect", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const g = openGrant(input.grant);
    if (!g) throw new Refused("That took too long. Connect WhatsApp again.", "bad-ticket");
    const n = g.number;
    // one number is one person on Pantara: Meta sends its messages to one place
    const taken = await tx.selectFrom("whatsapp_connections").select("person_id").where("phone_number_id", "=", n.phoneNumberId).where("person_id", "!=", actor.personId).forUpdate().executeTakeFirst();
    if (taken) throw new Refused(`${n.display || "That number"} is connected to another Pantara account. Turn it off there first.`, "taken");
    const prior = await tx.selectFrom("whatsapp_connections").select(["id", "phone_number_id"]).where("person_id", "=", actor.personId).forUpdate().executeTakeFirst();
    const row = { waba_id: n.wabaId, phone_number_id: n.phoneNumberId, display_phone: n.display.slice(0, 40), name: n.name.slice(0, 200), token_enc: encrypt(g.token), state: "live", updated_at: new Date() };
    if (prior && prior.phone_number_id !== n.phoneNumberId) await tx.deleteFrom("whatsapp_messages").where("person_id", "=", actor.personId).execute(); // another number: the old chats are not this one's
    if (prior) await tx.updateTable("whatsapp_connections").set(row).where("id", "=", prior.id).execute();
    else await tx.insertInto("whatsapp_connections").values({ id: uuidv7(), person_id: actor.personId, ...row }).execute();
    await emit({ name: "whatsapp.connected", subjectType: "person", subjectId: actor.personId, data: { again: !!prior } });
    return did(`WhatsApp connected: ${n.display || n.name}. New messages to this number reach the Studio from now on.`, { href: "/studio" });
  },
});

export const disconnectWhatsApp = defineAct({
  name: "connectors.disconnectWhatsApp",
  input: z.object({}),
  requires: "session",
  async run({ actor, tx, emit }) {
    may(actor, "person.self", null);
    const c = await tx.selectFrom("whatsapp_connections").select(["id", "waba_id", "display_phone", "token_enc"]).where("person_id", "=", actor.personId).forUpdate().executeTakeFirst();
    if (!c) throw new Refused("WhatsApp is not connected.", "not-connected");
    await tx.deleteFrom("whatsapp_messages").where("person_id", "=", actor.personId).execute();
    await tx.deleteFrom("whatsapp_connections").where("id", "=", c.id).execute();
    await emit({ name: "whatsapp.disconnected", subjectType: "person", subjectId: actor.personId });
    const token = openSecret(c.token_enc), port = whatsappPort() ?? whatsappClient();
    if (token && port) void port.unsubscribe(token, c.waba_id).catch((e) => log.warn({ err: String(e) }, "whatsapp unsubscribe failed")); // the row is gone either way
    return did(`WhatsApp (${c.display_phone}) disconnected, and every message Pantara kept from it is deleted. To remove Pantara fully, open the WhatsApp Business app → Settings → Business tools → Connected apps.`);
  },
});

/** Only a member's press on the draft card reaches this. */
export const sendWhatsApp = defineAct({
  name: "connectors.sendWhatsApp",
  input: z.object({ draftId: z.string().uuid(), chatId: z.string().regex(/^\d{1,20}$/), text: z.string().trim().min(1, "Write the message.").max(WHATSAPP_TEXT_MAX, `At most ${WHATSAPP_TEXT_MAX} characters in one WhatsApp message.`) }),
  requires: "session",
  rate: { gate: "connectors.send", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const port = whatsappPort();
    if (!port) throw new Refused(OFF, "off");
    // one draft is one message: two presses at once wait on the person's row, and the second finds the first
    await tx.selectFrom("persons").select("id").where("id", "=", actor.personId).forUpdate().executeTakeFirst();
    const spent = await tx.selectFrom("events").select("id").where("name", "=", "whatsapp.sent").where("subject_id", "=", actor.personId).where(sql<boolean>`data->>'draft' = ${input.draftId}`).executeTakeFirst();
    if (spent) throw new Refused("This message was sent already.", "sent");
    const c = await tx.selectFrom("whatsapp_connections").select(["id", "phone_number_id", "token_enc", "state"]).where("person_id", "=", actor.personId).executeTakeFirst();
    if (!c) throw new Refused("Connect WhatsApp first, from Settings → Connectors.", "not-connected", { href: "/settings#connections" });
    if (c.state !== "live") throw new Refused(RECONNECT_WA, "reconnect", { href: "/settings#connections" });
    // only a chat of the member's own, one Meta already sent Pantara, and within WhatsApp's 24 hours of their last message
    const chat = await tx.selectFrom("whatsapp_messages").select("contact_name").where("person_id", "=", actor.personId).where("contact", "=", input.chatId).orderBy("at", "desc").limit(1).executeTakeFirst();
    if (!chat) throw new Refused("That chat is not one Pantara can see on your WhatsApp.", "not-yours");
    const them = await tx.selectFrom("whatsapp_messages").select("at").where("person_id", "=", actor.personId).where("contact", "=", input.chatId).where("from_me", "=", false).orderBy("at", "desc").limit(1).executeTakeFirst();
    if (!them || Date.now() - +them.at > WHATSAPP_WINDOW_MS)
      throw new Refused(`More than 24 hours have passed since ${chat.contact_name} last wrote, so WhatsApp allows only a template Meta approved. Answer from the WhatsApp Business app instead.`, "window");
    const token = openSecret(c.token_enc);
    if (!token) throw new Refused(RECONNECT_WA, "reconnect");
    await emit({ name: "whatsapp.sent", subjectType: "person", subjectId: actor.personId, data: { draft: input.draftId, chars: input.text.length } });
    let sent: { id: string };
    const since = new Date();
    try { sent = await port.send(token, c.phone_number_id, input.chatId, input.text); }
    catch (e) {
      if (e instanceof WaAuthLost) { await markWhatsAppReconnect(actor.personId, since); throw new Refused(RECONNECT_WA, "reconnect", { href: "/settings#connections" }); }
      if (e instanceof WaRefused) throw new Refused(`Not sent: ${e.message}`, e.window ? "window" : "refused");
      throw e;
    }
    await tx.insertInto("whatsapp_messages").values({ id: uuidv7(), person_id: actor.personId, contact: input.chatId, contact_name: chat.contact_name, message_id: sent.id || `sent-${input.draftId}`,
      from_me: true, text_enc: encrypt(input.text), at: new Date() }).onConflict((oc) => oc.doNothing()).execute();
    return did(`Sent to ${chat.contact_name} on WhatsApp.`);
  },
});
