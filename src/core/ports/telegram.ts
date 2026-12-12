// The Studio's Telegram (client 2026-12-12: "read data from the apps a member connects and do everything the Studio does"). Pantara has one
// bot; a member connects it under Telegram Business → Chatbots, and Telegram sends the bot the messages of the chats the member allowed
// (core.telegram.org/api/bots/connected-business-bots). Only what the Bot API offers: no history from before the connection, and a reply
// goes out through the member's business connection only while Telegram grants the bot the right to reply.
import { shown } from "@/core/features";
import { env } from "../env";

export class TelegramRefused extends Error {}

export interface TelegramPort {
  name: "telegram" | "fake";
  /** the bot's @username, for the t.me link a member opens to link their account */
  bot: string;
  /** a message to someone who wrote to the bot itself (the link's answer) */
  tell(chatId: number, text: string): Promise<void>;
  /** a message in one of the member's chats, sent as the member through their business connection */
  reply(connectionId: string, chatId: number, text: string): Promise<{ messageId: number }>;
  /** points Telegram at Pantara's webhook (scripts/telegram-webhook.ts) */
  setWebhook(url: string, secret: string): Promise<void>;
}

const TIMEOUT_MS = 15_000;

function client(token: string, bot: string): TelegramPort {
  const call = async <T>(method: string, body: Record<string, unknown>): Promise<T> => {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(TIMEOUT_MS) });
    const out = (await res.json().catch(() => null)) as { ok?: boolean; result?: T; description?: string } | null;
    // Telegram's own sentence for a refusal (no right to reply, chat too old): the member reads it; a fault stays a fault
    if (!out?.ok) { if (res.status >= 400 && res.status < 500) throw new TelegramRefused(String(out?.description ?? "Telegram refused it.").slice(0, 300)); throw new Error(`telegram ${res.status}`); }
    return out.result as T;
  };
  return {
    name: "telegram", bot,
    async tell(chatId, text) { await call("sendMessage", { chat_id: chatId, text }); },
    async reply(connectionId, chatId, text) { const m = await call<{ message_id: number }>("sendMessage", { business_connection_id: connectionId, chat_id: chatId, text }); return { messageId: m.message_id }; },
    async setWebhook(url, secret) {
      await call("setWebhook", { url, secret_token: secret, allowed_updates: ["message", "business_connection", "business_message", "edited_business_message", "deleted_business_messages"] });
    },
  };
}

/** Tests' Telegram: what was sent, and a refusal on demand. */
export class FakeTelegram implements TelegramPort {
  name = "fake" as const; bot = "PantaraTestBot";
  told: { chatId: number; text: string }[] = [];
  replies: { connectionId: string; chatId: number; text: string }[] = [];
  refuse: string | null = null;
  private next = 1000;
  async tell(chatId: number, text: string) { this.told.push({ chatId, text }); }
  async reply(connectionId: string, chatId: number, text: string) {
    if (this.refuse) throw new TelegramRefused(this.refuse);
    this.replies.push({ connectionId, chatId, text });
    return { messageId: this.next++ };
  }
  async setWebhook() {}
}

let override: TelegramPort | null = null;
/** Tests put a FakeTelegram here. */
export function setTelegramPort(p: TelegramPort | null) { override = p; }

/** The bot this host offers, or null: hidden until "telegram" is on (core/features.ts), and only with its token and username set. */
export function telegramPort(): TelegramPort | null {
  if (override) return override;
  if (!shown("telegram")) return null;
  const e = env();
  return e.TELEGRAM_BOT_TOKEN && e.TELEGRAM_BOT_USERNAME ? client(e.TELEGRAM_BOT_TOKEN, e.TELEGRAM_BOT_USERNAME) : null;
}

/** The webhook's secret; without one no update is taken. */
export const telegramSecret = (): string | null => env().TELEGRAM_WEBHOOK_SECRET ?? null;
