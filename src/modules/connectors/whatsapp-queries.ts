// A member's WhatsApp, read only by that member (client 2026-12-12). The messages are the member's own chats, kept sealed 30 days:
// nobody else on Pantara, their company included, ever reads them.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { decrypt } from "@/core/secret";
import type { Actor } from "@/core/session";

/** How long a message is kept after it was sent (connectors/jobs.ts whatsapp.sweep). */
export const WHATSAPP_KEEP_DAYS = 30;
/** WhatsApp's customer service window: a free-form reply only within this long of the person's last message. */
export const WHATSAPP_WINDOW_MS = 24 * 3600_000;

export type WhatsAppConnection = { phone: string; name: string; state: "live" | "reconnect"; chats: number; since: Date };

export async function whatsappOf(viewer: Actor | null): Promise<WhatsAppConnection | null> {
  if (!viewer?.personId) return null;
  const c = await db().selectFrom("whatsapp_connections").select(["display_phone", "name", "state", "created_at"]).where("person_id", "=", viewer.personId).executeTakeFirst();
  if (!c) return null;
  const n = await db().selectFrom("whatsapp_messages").select(db().fn.count<string>("contact").distinct().as("n")).where("person_id", "=", viewer.personId).executeTakeFirst();
  return { phone: c.display_phone, name: c.name, state: c.state === "live" ? "live" : "reconnect", chats: Number(n?.n ?? 0), since: c.created_at };
}

const open = (enc: string) => { try { return decrypt(enc); } catch { return "[could not be read]"; } };

export type WhatsAppChat = { contact: string; name: string; last: string; lastFromMe: boolean; at: Date; messages: number; lastFromThem: Date | null };
/** The member's chats, the one with the newest message first. */
export async function whatsappChats(personId: string, max = 20): Promise<WhatsAppChat[]> {
  const rows = await db().selectFrom("whatsapp_messages as m")
    .select(["m.contact", "m.contact_name", "m.text_enc", "m.from_me", "m.at",
      sql<string>`count(*) over (partition by m.contact)`.as("n"),
      sql<Date | null>`max(case when not m.from_me then m.at end) over (partition by m.contact)`.as("them"),
      sql<string>`row_number() over (partition by m.contact order by m.at desc, m.id desc)`.as("rn")])
    .where("m.person_id", "=", personId).execute();
  return rows.filter((r) => Number(r.rn) === 1).sort((a, b) => +b.at - +a.at).slice(0, max)
    .map((r) => ({ contact: r.contact, name: r.contact_name, last: open(r.text_enc), lastFromMe: r.from_me, at: r.at, messages: Number(r.n), lastFromThem: r.them ? new Date(r.them) : null }));
}

export type WhatsAppMessage = { fromMe: boolean; text: string; at: Date };
/** One chat's newest messages, oldest first, as they read; null when the member has no such chat. */
export async function whatsappChat(personId: string, contact: string, max = 30): Promise<{ name: string; messages: WhatsAppMessage[] } | null> {
  if (!/^\d{1,20}$/.test(contact)) return null;
  const rows = await db().selectFrom("whatsapp_messages").select(["contact_name", "from_me", "text_enc", "at"])
    .where("person_id", "=", personId).where("contact", "=", contact).orderBy("at", "desc").orderBy("id", "desc").limit(max).execute();
  if (!rows.length) return null;
  return { name: rows[0]!.contact_name, messages: rows.reverse().map((r) => ({ fromMe: r.from_me, text: open(r.text_enc), at: r.at })) };
}

/** When this person last wrote to the member, for the 24-hour window; null when they never did (in what Pantara kept). */
export async function lastFromThem(personId: string, contact: string): Promise<Date | null> {
  const r = await db().selectFrom("whatsapp_messages").select((eb) => eb.fn.max("at").as("at")).where("person_id", "=", personId).where("contact", "=", contact).where("from_me", "=", false).executeTakeFirst();
  return r?.at ? new Date(r.at as Date) : null;
}
