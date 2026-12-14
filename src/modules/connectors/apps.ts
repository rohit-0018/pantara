// The apps a member connects to the Studio, as Claude's connectors work (client 2026-12-12): one list for Settings and the menu beside the
// message box. Each app is the member's own; per app they choose whether the Studio uses it in chats, and whether it reads without asking
// or asks first. Sending never depends on these: a draft is always a card the member sends.
import { db } from "@/core/db/client";
import { env } from "@/core/env";
import type { Actor } from "@/core/session";
import { googlePort } from "@/core/ports/google";
import { telegramPort } from "@/core/ports/telegram";
import { xPort } from "@/core/ports/x";
import { whatsappPort } from "@/core/ports/whatsapp";
import { googleConnectionOf } from "./queries";
import { telegramOf } from "./telegram-queries";
import { xConnectionOf } from "./x-queries";
import { whatsappOf } from "./whatsapp-queries";

export const APPS = ["gmail", "telegram", "x", "whatsapp"] as const;
export type App = (typeof APPS)[number];
export const APP_NAME: Record<App, string> = { gmail: "Gmail", telegram: "Telegram", x: "X", whatsapp: "WhatsApp" };
export type Reads = "auto" | "ask";
export type Prefs = { enabled: boolean; reads: Reads };
const DEFAULT: Prefs = { enabled: true, reads: "auto" }; // as Claude: a connected app is on in chats and reads when it helps

/** Which app a connector tool belongs to; Drive goes with the Google account Gmail is. */
export const appOfTool = (name: string): App => (name.startsWith("telegram_") ? "telegram" : name.startsWith("x_") ? "x" : name.startsWith("whatsapp_") ? "whatsapp" : "gmail");
/** The tools that read the member's own messages: they follow the app's "reads" choice. */
export const READS = new Set(["gmail_search", "gmail_read", "telegram_chats", "telegram_read", "x_read", "x_messages", "whatsapp_chats", "whatsapp_read"]);

export async function prefsOf(personId: string): Promise<Record<App, Prefs>> {
  const rows = await db().selectFrom("connector_prefs").select(["app", "enabled", "reads"]).where("person_id", "=", personId).execute();
  const out = Object.fromEntries(APPS.map((a) => [a, { ...DEFAULT }])) as Record<App, Prefs>;
  for (const r of rows) if ((APPS as readonly string[]).includes(r.app)) out[r.app as App] = { enabled: r.enabled, reads: r.reads === "ask" ? "ask" : "auto" };
  return out;
}

/** Whether a read of this app may run in this conversation now: "yes", or "ask" (the member chose Ask first and has not allowed it here). */
export async function readGate(personId: string, threadId: string, app: App): Promise<"yes" | "ask"> {
  const p = (await prefsOf(personId))[app];
  if (p.reads === "auto") return "yes";
  if (!threadId) return "ask";
  const t = await db().selectFrom("assistant_threads").select("connectors_allowed").where("id", "=", threadId).where("person_id", "=", personId).executeTakeFirst();
  return t?.connectors_allowed.includes(app) ? "yes" : "ask";
}

export type AppView = {
  app: App; name: string;
  /** connected and ready ("on"), connected with a step left ("setup"), access lost ("reconnect"), or not connected ("off") */
  state: "on" | "setup" | "reconnect" | "off";
  account: string | null;
  says: string;
  prefs: Prefs;
  /** where Connect goes: an address for Gmail; Telegram connects from Settings with a one-time link */
  connect: string | null;
};

/** Every app this host offers, and any the member connected before it was hidden (so it stays removable), in one order. */
export async function appsOf(actor: Actor | null, back = "/studio"): Promise<AppView[]> {
  if (!actor?.personId) return [];
  const [g, t, x, w, prefs] = await Promise.all([googleConnectionOf(actor), telegramOf(actor), xConnectionOf(actor), whatsappOf(actor), prefsOf(actor.personId)]);
  const out: AppView[] = [];
  if (googlePort() || g) out.push({
    app: "gmail", name: "Gmail", prefs: prefs.gmail, account: g?.email ?? null,
    state: !g ? "off" : g.state === "reconnect" ? "reconnect" : "on",
    says: !g ? (env().GOOGLE_GMAIL_READ ? "Search and read your mail, and draft mails you send." : "Draft mails from your Gmail that you send, and save pieces to your Drive.") : g.state === "reconnect" ? "Google stopped Pantara's access. Reconnect to go on." : `Connected as ${g.email}.`,
    connect: googlePort() ? `/api/connectors/google?to=${encodeURIComponent(back)}` : null,
  });
  if (telegramPort() || t) out.push({
    app: "telegram", name: "Telegram", prefs: prefs.telegram, account: t?.name ?? null,
    state: !t?.name ? "off" : t.business === "on" ? "on" : "setup",
    says: !t ? "Read the chats you choose, and draft replies you send." : !t.name ? "Press Start in the chat with Pantara's bot in Telegram." : t.business === "none"
      ? "One step left: add Pantara's bot under Telegram Business → Chatbots." : t.business === "paused" ? "Pantara's bot is turned off under Telegram Business → Chatbots." : `Connected as ${t.name}.`,
    connect: telegramPort() ? "/settings#connections" : null,
  });
  if (xPort() || x) out.push({
    app: "x", name: "X", prefs: prefs.x, account: x ? `@${x.username}` : null,
    state: !x ? "off" : x.state === "reconnect" ? "reconnect" : "on",
    says: !x ? "Read your posts, mentions and messages, and draft posts and messages you send." : x.state === "reconnect" ? "X stopped Pantara's access. Reconnect to go on." : `Connected as @${x.username}.`,
    connect: xPort() ? `/api/connectors/x?to=${encodeURIComponent(back)}` : null,
  });
  if (whatsappPort() || w) out.push({
    app: "whatsapp", name: "WhatsApp", prefs: prefs.whatsapp, account: w?.phone ?? null,
    state: !w ? "off" : w.state === "reconnect" ? "reconnect" : "on",
    says: !w ? "A WhatsApp Business number: read its chats, and draft replies you send." : w.state === "reconnect" ? "WhatsApp stopped Pantara's access. Connect it again to go on." : `Connected: ${w.phone}.`,
    connect: whatsappPort() ? `/api/connectors/whatsapp?to=${encodeURIComponent(back)}` : null,
  });
  return out;
}
