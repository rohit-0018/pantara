// What Telegram sends Pantara's bot (api/webhooks/telegram), and the daily sweep of old messages. A member links their account with
// /start <code> from the link Settings gives them; Telegram reports the business connection when they add the bot under Telegram Business →
// Chatbots, and from then on the messages of the chats they allowed. A message of a Telegram account linked to nobody is never kept.
import { z } from "zod";
import { tx } from "@/core/db/client";
import { registerJob } from "@/core/jobs";
import { uuidv7 } from "@/core/ids";
import { encrypt, sha256 } from "@/core/secret";
import { log } from "@/core/log";
import { telegramPort } from "@/core/ports/telegram";
import { TELEGRAM_KEEP_DAYS } from "./telegram-queries";
import { WHATSAPP_KEEP_DAYS } from "./whatsapp-queries";

const Who = z.object({ id: z.number().int(), first_name: z.string().optional(), last_name: z.string().optional(), title: z.string().optional(), username: z.string().optional() }).passthrough();
const Msg = z.object({
  message_id: z.number().int(), date: z.number().int(), chat: Who, from: Who.optional(), business_connection_id: z.string().max(200).optional(),
  text: z.string().optional(), caption: z.string().optional(),
}).passthrough();
const Connection = z.object({
  id: z.string().min(1).max(200), user: Who, is_enabled: z.boolean(),
  // Bot API 9.0 moved can_reply into rights; both are read
  can_reply: z.boolean().optional(), rights: z.object({ can_reply: z.boolean().optional() }).passthrough().optional(),
}).passthrough();
const Update = z.object({
  update_id: z.number().int(),
  message: Msg.optional(), business_connection: Connection.optional(), business_message: Msg.optional(), edited_business_message: Msg.optional(),
  deleted_business_messages: z.object({ business_connection_id: z.string().max(200), chat: Who, message_ids: z.array(z.number().int()).max(1000) }).optional(),
}).passthrough();

const nameOf = (w: z.infer<typeof Who>) => (w.title ?? [w.first_name, w.last_name].filter(Boolean).join(" ") ?? "").trim().slice(0, 200) || (w.username ? `@${w.username}`.slice(0, 200) : "Someone");
/** What a message says; a photo, a voice note or a file is named, never fetched. */
const textOf = (m: z.infer<typeof Msg>) => {
  const t = (m.text ?? m.caption ?? "").slice(0, 8000);
  const kind = ["photo", "video", "voice", "audio", "document", "sticker", "video_note", "location", "contact", "poll"].find((k) => k in m);
  return kind ? `[${kind.replace("_", " ")}]${t ? ` ${t}` : ""}` : t;
};

/** The person a business connection belongs to, by Telegram account; null when it is linked to nobody. */
async function ownerOf(t: Parameters<Parameters<typeof tx>[0]>[0], connectionId: string) {
  return t.selectFrom("telegram_business as b").innerJoin("telegram_links as l", "l.tg_user_id", "b.tg_user_id").select(["l.person_id", "b.tg_user_id"])
    .where("b.connection_id", "=", connectionId).executeTakeFirst();
}

/** One update from Telegram; returns what it did, for the log and the tests. Never throws for an update it does not use. */
export async function takeTelegramUpdate(raw: unknown): Promise<"linked" | "link-unknown" | "connection" | "kept" | "dropped" | "edited" | "deleted" | "ignored"> {
  const u = Update.safeParse(raw);
  if (!u.success) return "ignored";
  const { message, business_connection: bc, business_message, edited_business_message, deleted_business_messages: del } = u.data;

  // the link: "/start <code>" in the bot's own chat, from the t.me link Settings gave the member
  if (message) {
    const code = /^\/start\s+([A-Za-z0-9_-]{16,64})$/.exec(message.text?.trim() ?? "")?.[1];
    if (!code || !message.from || message.chat.id !== message.from.id) return "ignored";
    const from = message.from;
    const linked = await tx(async (t) => {
      const l = await t.selectFrom("telegram_links").select(["id", "code_expires_at"]).where("code_hash", "=", sha256(code)).forUpdate().executeTakeFirst();
      if (!l || !l.code_expires_at || +l.code_expires_at < Date.now()) return false;
      // one Telegram account is one person on Pantara: linked again from another account, the old link lets go
      await t.updateTable("telegram_links").set({ tg_user_id: null, tg_name: null, updated_at: new Date() }).where("tg_user_id", "=", String(from.id)).where("id", "!=", l.id).execute();
      await t.updateTable("telegram_links").set({ tg_user_id: String(from.id), tg_name: nameOf(from), code_hash: null, code_expires_at: null, updated_at: new Date() }).where("id", "=", l.id).execute();
      return true;
    });
    const port = telegramPort();
    await port?.tell(message.chat.id, linked
      ? "Linked to Pantara. Last step: in Telegram open Settings → Telegram Business → Chatbots, add this bot, and choose the chats Pantara AI may read. Pantara AI never sends anything until you press Send in the Studio."
      : "That link has expired or was used already. Open Settings → Connections on Pantara and press Link Telegram again.").catch((e) => log.warn({ err: String(e) }, "telegram tell failed"));
    return linked ? "linked" : "link-unknown";
  }

  // the bot added, changed or removed under Telegram Business → Chatbots
  if (bc) {
    const canReply = bc.rights?.can_reply ?? bc.can_reply ?? false;
    await tx(async (t) => {
      await t.deleteFrom("telegram_business").where("connection_id", "=", bc.id).where("tg_user_id", "!=", String(bc.user.id)).execute();
      await t.insertInto("telegram_business").values({ tg_user_id: String(bc.user.id), connection_id: bc.id, can_reply: canReply, enabled: bc.is_enabled, updated_at: new Date() })
        .onConflict((oc) => oc.column("tg_user_id").doUpdateSet({ connection_id: bc.id, can_reply: canReply, enabled: bc.is_enabled, updated_at: new Date() })).execute();
    });
    return "connection";
  }

  if (del) {
    const n = await tx(async (t) => {
      const o = await ownerOf(t, del.business_connection_id);
      if (!o || !del.message_ids.length) return 0;
      const r = await t.deleteFrom("telegram_messages").where("person_id", "=", o.person_id).where("chat_id", "=", String(del.chat.id)).where("message_id", "in", del.message_ids.map(String)).executeTakeFirst();
      return Number(r.numDeletedRows);
    });
    return n ? "deleted" : "dropped";
  }

  const m = business_message ?? edited_business_message;
  if (!m?.business_connection_id) return "ignored";
  const text = textOf(m);
  if (!text) return "dropped";
  return tx(async (t) => {
    const o = await ownerOf(t, m.business_connection_id!);
    if (!o) return "dropped"; // a Telegram account linked to nobody on Pantara: nothing of it is kept
    const row = { chat_name: nameOf(m.chat), from_name: m.from ? nameOf(m.from) : nameOf(m.chat), from_me: m.from?.id === Number(o.tg_user_id), text_enc: encrypt(text) };
    if (edited_business_message) {
      const r = await t.updateTable("telegram_messages").set(row).where("person_id", "=", o.person_id).where("chat_id", "=", String(m.chat.id)).where("message_id", "=", String(m.message_id)).executeTakeFirst();
      if (Number(r.numUpdatedRows)) return "edited";
    }
    await t.insertInto("telegram_messages").values({ id: uuidv7(), person_id: o.person_id, chat_id: String(m.chat.id), message_id: String(m.message_id), at: new Date(m.date * 1000), ...row })
      .onConflict((oc) => oc.columns(["person_id", "chat_id", "message_id"]).doUpdateSet(row)).execute();
    return edited_business_message ? "edited" : "kept";
  });
}

/** Messages older than the keeping time go, and link codes nobody used; returns how many messages went. */
export async function sweepTelegram(now = new Date()): Promise<number> {
  return tx(async (t) => {
    const r = await t.deleteFrom("telegram_messages").where("at", "<", new Date(now.getTime() - TELEGRAM_KEEP_DAYS * 86_400_000)).executeTakeFirst();
    await t.updateTable("telegram_links").set({ code_hash: null, code_expires_at: null }).where("code_expires_at", "<", now).execute();
    await t.deleteFrom("telegram_links").where("tg_user_id", "is", null).where("code_hash", "is", null).execute(); // a link never finished
    return Number(r.numDeletedRows);
  });
}

registerJob("telegram.sweep", async () => { const n = await sweepTelegram(); if (n) log.info({ n }, "telegram messages swept"); });


// ── WhatsApp (client 2026-12-12) ─────────────────────────────────────────────────────────────────────────────────────────────────────
// What Meta sends Pantara's webhook (api/webhooks/whatsapp) for a connected number: `messages` (what people write to it) and, with the
// WhatsApp Business app on the same number, `smb_message_echoes` (what the member wrote from the app). A number connected to nobody keeps
// nothing; statuses (sent, delivered, read) are not kept.
const WaText = z.object({ body: z.string() }).partial();
const WaMsg = z.object({ id: z.string().min(1).max(200), from: z.string().max(30).optional(), to: z.string().max(30).optional(), timestamp: z.string().regex(/^\d{1,12}$/), type: z.string().max(40), text: WaText.optional() }).passthrough();
const WaValue = z.object({
  metadata: z.object({ phone_number_id: z.string().regex(/^\d{1,30}$/) }).passthrough(),
  contacts: z.array(z.object({ wa_id: z.string(), profile: z.object({ name: z.string().optional() }).partial().optional() }).passthrough()).max(100).optional(),
  messages: z.array(WaMsg).max(100).optional(),
  message_echoes: z.array(WaMsg).max(100).optional(),
}).passthrough();
const WaUpdate = z.object({ object: z.literal("whatsapp_business_account"), entry: z.array(z.object({ changes: z.array(z.object({ field: z.string(), value: z.unknown() })).max(50) })).max(50) });

const digits = (s: string | undefined) => (s ?? "").replace(/\D/g, "").slice(0, 20);
/** What a message says; a picture, a voice note or a file is named, never fetched. */
const waTextOf = (m: z.infer<typeof WaMsg>) => (m.type === "text" ? (m.text?.body ?? "").slice(0, 8000) : `[${m.type.replace(/_/g, " ")}]`);

/** One webhook call from Meta; returns how many messages it kept. Never throws for a call it does not use. */
export async function takeWhatsAppUpdate(raw: unknown): Promise<number> {
  const u = WaUpdate.safeParse(raw);
  if (!u.success) return 0;
  let kept = 0;
  for (const change of u.data.entry.flatMap((e) => e.changes)) {
    if (change.field !== "messages" && change.field !== "smb_message_echoes") continue;
    const v = WaValue.safeParse(change.value);
    if (!v.success) continue;
    const names = new Map((v.data.contacts ?? []).map((c) => [digits(c.wa_id), (c.profile?.name ?? "").trim().slice(0, 200)]));
    const rows = [...(v.data.messages ?? []).map((m) => ({ m, fromMe: false, contact: digits(m.from) })), ...(v.data.message_echoes ?? []).map((m) => ({ m, fromMe: true, contact: digits(m.to) }))]
      .filter((r) => r.contact && r.m.type !== "reaction");
    if (!rows.length) continue;
    kept += await tx(async (t) => {
      const c = await t.selectFrom("whatsapp_connections").select("person_id").where("phone_number_id", "=", v.data.metadata.phone_number_id).executeTakeFirst();
      if (!c) return 0; // a number connected to nobody on Pantara: nothing of it is kept
      let n = 0;
      for (const r of rows) {
        const text = waTextOf(r.m);
        if (!text) continue;
        // a name Meta sent now, else the one kept before, else the number
        const prior = await t.selectFrom("whatsapp_messages").select("contact_name").where("person_id", "=", c.person_id).where("contact", "=", r.contact).orderBy("at", "desc").limit(1).executeTakeFirst();
        const name = names.get(r.contact) || prior?.contact_name || `+${r.contact}`;
        const out = await t.insertInto("whatsapp_messages").values({ id: uuidv7(), person_id: c.person_id, contact: r.contact, contact_name: name, message_id: r.m.id, from_me: r.fromMe, text_enc: encrypt(text), at: new Date(Number(r.m.timestamp) * 1000) })
          .onConflict((oc) => oc.columns(["person_id", "message_id"]).doNothing()).returning("id").executeTakeFirst();
        if (out) n++;
      }
      return n;
    });
  }
  return kept;
}

/** Messages older than the keeping time go; returns how many went. */
export async function sweepWhatsApp(now = new Date()): Promise<number> {
  return tx(async (t) => Number((await t.deleteFrom("whatsapp_messages").where("at", "<", new Date(now.getTime() - WHATSAPP_KEEP_DAYS * 86_400_000)).executeTakeFirst()).numDeletedRows));
}

registerJob("whatsapp.sweep", async () => { const n = await sweepWhatsApp(); if (n) log.info({ n }, "whatsapp messages swept"); });
