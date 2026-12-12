// A member's Telegram, read only by that member (client 2026-12-12: the Studio reads the apps a member connects). The messages are the
// member's own chats, kept sealed 30 days: nobody else on Pantara, their company included, ever reads them.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { decrypt } from "@/core/secret";
import type { Actor } from "@/core/session";

/** How long a message is kept after it was sent (connectors/jobs.ts telegram.sweep). */
export const TELEGRAM_KEEP_DAYS = 30;

export type TelegramConnection = {
  /** the Telegram account linked to this person, by name; null while the link code waits */
  name: string | null;
  /** Telegram Business → Chatbots: "on" with Pantara added and enabled, "paused" added but turned off, "none" not added yet */
  business: "on" | "paused" | "none";
  /** Telegram lets Pantara reply in the member's chats */
  canReply: boolean;
  chats: number;
};

export async function telegramOf(viewer: Actor | null): Promise<TelegramConnection | null> {
  if (!viewer?.personId) return null;
  const l = await db().selectFrom("telegram_links as l").leftJoin("telegram_business as b", "b.tg_user_id", "l.tg_user_id")
    .select(["l.tg_user_id", "l.tg_name", "b.enabled", "b.can_reply"]).where("l.person_id", "=", viewer.personId).executeTakeFirst();
  if (!l) return null;
  const chats = l.tg_user_id ? Number((await db().selectFrom("telegram_messages").select(db().fn.count<string>("chat_id").distinct().as("n")).where("person_id", "=", viewer.personId).executeTakeFirst())?.n ?? 0) : 0;
  return { name: l.tg_user_id ? (l.tg_name ?? "Your Telegram") : null, business: l.enabled === null ? "none" : l.enabled ? "on" : "paused", canReply: !!l.can_reply && !!l.enabled, chats };
}

/** The business connection a reply goes out through, for a linked member; null when there is none. */
export async function telegramReach(personId: string): Promise<{ connectionId: string; canReply: boolean; enabled: boolean; tgUserId: string } | null> {
  const r = await db().selectFrom("telegram_links as l").innerJoin("telegram_business as b", "b.tg_user_id", "l.tg_user_id")
    .select(["b.connection_id", "b.can_reply", "b.enabled", "l.tg_user_id"]).where("l.person_id", "=", personId).executeTakeFirst();
  return r ? { connectionId: r.connection_id, canReply: r.can_reply, enabled: r.enabled, tgUserId: String(r.tg_user_id) } : null;
}

const open = (enc: string) => { try { return decrypt(enc); } catch { return "[could not be read]"; } };

export type TelegramChat = { chatId: string; name: string; last: string; lastFromMe: boolean; at: Date; messages: number };
/** The member's chats, the one with the newest message first. */
export async function telegramChats(personId: string, max = 20): Promise<TelegramChat[]> {
  const rows = await db().selectFrom("telegram_messages as m")
    .select(["m.chat_id", "m.chat_name", "m.text_enc", "m.from_me", "m.at", (eb) => eb.fn.count<string>("m.id").over((o) => o.partitionBy("m.chat_id")).as("n"),
      sql<string>`row_number() over (partition by m.chat_id order by m.at desc, m.message_id desc)`.as("rn")])
    .where("m.person_id", "=", personId).execute();
  return rows.filter((r) => Number(r.rn) === 1).sort((a, b) => +b.at - +a.at).slice(0, max)
    .map((r) => ({ chatId: String(r.chat_id), name: r.chat_name, last: open(r.text_enc), lastFromMe: r.from_me, at: r.at, messages: Number(r.n) }));
}

export type TelegramMessage = { from: string; fromMe: boolean; text: string; at: Date };
/** One chat's newest messages, oldest first, as they read; null when the member has no such chat. */
export async function telegramChat(personId: string, chatId: string, max = 30): Promise<{ name: string; messages: TelegramMessage[] } | null> {
  if (!/^-?\d{1,20}$/.test(chatId)) return null;
  const rows = await db().selectFrom("telegram_messages").select(["chat_name", "from_name", "from_me", "text_enc", "at"])
    .where("person_id", "=", personId).where("chat_id", "=", chatId).orderBy("at", "desc").orderBy("message_id", "desc").limit(max).execute();
  if (!rows.length) return null;
  return { name: rows[0]!.chat_name, messages: rows.reverse().map((r) => ({ from: r.from_name, fromMe: r.from_me, text: open(r.text_enc), at: r.at })) };
}
