// connectors.linkTelegram / disconnectTelegram / sendTelegram: the person's own Telegram, never the company's (client 2026-12-12).
import { z } from "zod";
import { sql } from "kysely";
import { randomBytes } from "node:crypto";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { encrypt, sha256 } from "@/core/secret";
import { telegramPort, TelegramRefused } from "@/core/ports/telegram";

const OFF = "Telegram is not set up on Pantara yet.";
const CODE_MS = 15 * 60_000;
export const TELEGRAM_TEXT_MAX = 4096; // one Telegram message

/** A one-time t.me link that ties the member's Telegram account to them; the code is kept hashed and spent on use. */
export const linkTelegram = defineAct({
  name: "connectors.linkTelegram",
  input: z.object({}),
  requires: "session",
  rate: { gate: "connectors.link", subject: (_, a) => a.personId },
  async run({ actor, tx, emit }) {
    may(actor, "person.self", null);
    const port = telegramPort();
    if (!port) throw new Refused(OFF, "off");
    const code = randomBytes(24).toString("base64url"); // 32 characters, within /start's 64
    const at = new Date();
    await tx.insertInto("telegram_links").values({ id: uuidv7(), person_id: actor.personId, code_hash: sha256(code), code_expires_at: new Date(at.getTime() + CODE_MS) })
      .onConflict((oc) => oc.column("person_id").doUpdateSet({ code_hash: sha256(code), code_expires_at: new Date(at.getTime() + CODE_MS), updated_at: at })).execute();
    await emit({ name: "telegram.link_started", subjectType: "person", subjectId: actor.personId });
    return did("Telegram opens with Pantara's bot: press Start there. The link works for 15 minutes.", { href: `https://t.me/${port.bot}?start=${code}` });
  },
});

export const disconnectTelegram = defineAct({
  name: "connectors.disconnectTelegram",
  input: z.object({}),
  requires: "session",
  async run({ actor, tx, emit }) {
    may(actor, "person.self", null);
    const l = await tx.selectFrom("telegram_links").select(["id", "tg_user_id"]).where("person_id", "=", actor.personId).forUpdate().executeTakeFirst();
    if (!l) throw new Refused("Telegram is not connected.", "not-connected");
    await tx.deleteFrom("telegram_messages").where("person_id", "=", actor.personId).execute();
    if (l.tg_user_id) await tx.deleteFrom("telegram_business").where("tg_user_id", "=", l.tg_user_id).execute();
    await tx.deleteFrom("telegram_links").where("id", "=", l.id).execute();
    await emit({ name: "telegram.disconnected", subjectType: "person", subjectId: actor.personId });
    return did("Telegram disconnected, and every message Pantara kept from it is deleted. Remove Pantara's bot under Telegram Business → Chatbots too, so Telegram stops sending it your chats.");
  },
});

/** Only a member's press on the draft card reaches this; telegram_reply draws the card and never calls it (tiers.ts: never). */
export const sendTelegram = defineAct({
  name: "connectors.sendTelegram",
  input: z.object({ draftId: z.string().uuid(), chatId: z.string().regex(/^-?\d{1,20}$/), text: z.string().trim().min(1, "Write the message.").max(TELEGRAM_TEXT_MAX, `At most ${TELEGRAM_TEXT_MAX} characters in one Telegram message.`) }),
  requires: "session",
  rate: { gate: "connectors.send", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const port = telegramPort();
    if (!port) throw new Refused(OFF, "off");
    // one draft is one message: two presses at once wait on the person's row, and the second finds the first
    await tx.selectFrom("persons").select("id").where("id", "=", actor.personId).forUpdate().executeTakeFirst();
    const spent = await tx.selectFrom("events").select("id").where("name", "=", "telegram.sent").where("subject_id", "=", actor.personId).where(sql<boolean>`data->>'draft' = ${input.draftId}`).executeTakeFirst();
    if (spent) throw new Refused("This message was sent already.", "sent");
    const reach = await tx.selectFrom("telegram_links as l").innerJoin("telegram_business as b", "b.tg_user_id", "l.tg_user_id")
      .select(["b.connection_id", "b.can_reply", "b.enabled", "l.tg_name"]).where("l.person_id", "=", actor.personId).executeTakeFirst();
    if (!reach) throw new Refused("Connect Telegram first, from Settings → Connections.", "not-connected", { href: "/settings#connections" });
    if (!reach.enabled) throw new Refused("Pantara's bot is turned off under Telegram Business → Chatbots. Turn it on there, then send again.", "paused");
    if (!reach.can_reply) throw new Refused("Telegram does not let Pantara reply for you. Under Telegram Business → Chatbots, open Pantara's bot and allow it to reply to messages.", "no-reply-right");
    // only a chat of the member's own, one Telegram already sent Pantara
    const chat = await tx.selectFrom("telegram_messages").select("chat_name").where("person_id", "=", actor.personId).where("chat_id", "=", input.chatId).limit(1).executeTakeFirst();
    if (!chat) throw new Refused("That chat is not one Pantara can see. Choose it under Telegram Business → Chatbots, then try again.", "not-yours");
    await emit({ name: "telegram.sent", subjectType: "person", subjectId: actor.personId, data: { draft: input.draftId, chars: input.text.length } });
    let sent: { messageId: number };
    try { sent = await port.reply(reach.connection_id, Number(input.chatId), input.text); }
    catch (e) { if (e instanceof TelegramRefused) throw new Refused(`Not sent: Telegram said "${e.message}".`, "refused"); throw e; }
    await tx.insertInto("telegram_messages").values({ id: uuidv7(), person_id: actor.personId, chat_id: input.chatId, chat_name: chat.chat_name, message_id: String(sent.messageId),
      from_name: reach.tg_name ?? "You", from_me: true, text_enc: encrypt(input.text), at: new Date() }).onConflict((oc) => oc.doNothing()).execute();
    return did(`Sent to ${chat.chat_name} on Telegram.`);
  },
});
