// telegram-webhook — points Pantara's bot at this host's /api/webhooks/telegram with the secret Telegram must send back (core/ports/telegram.ts).
// Run once per host after TELEGRAM_BOT_TOKEN, TELEGRAM_BOT_USERNAME and TELEGRAM_WEBHOOK_SECRET are set: `npm run telegram:webhook`.
// `-- --check` only says where the bot points now. It works whether or not "telegram" is on in core/features.ts.
import { loadEnvFiles } from "../src/core/env-files";
loadEnvFiles();
const { env } = await import("../src/core/env");

const e = env();
if (!e.TELEGRAM_BOT_TOKEN || !e.TELEGRAM_WEBHOOK_SECRET) { console.error("Set TELEGRAM_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET first."); process.exit(1); }
const api = (method: string, body: Record<string, unknown> = {}) =>
  fetch(`https://api.telegram.org/bot${e.TELEGRAM_BOT_TOKEN}/${method}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
    .then((r) => r.json() as Promise<{ ok: boolean; result?: unknown; description?: string }>);

if (process.argv.includes("--check")) {
  const info = await api("getWebhookInfo");
  const r = info.result as { url?: string; pending_update_count?: number; last_error_message?: string } | undefined;
  console.log(`Points at: ${r?.url || "nowhere"}; waiting updates: ${r?.pending_update_count ?? 0}${r?.last_error_message ? `; last error: ${r.last_error_message}` : ""}`);
} else {
  const url = `${e.APP_URL.replace(/\/+$/, "")}/api/webhooks/telegram`;
  const out = await api("setWebhook", { url, secret_token: e.TELEGRAM_WEBHOOK_SECRET, allowed_updates: ["message", "business_connection", "business_message", "edited_business_message", "deleted_business_messages"] });
  console.log(out.ok ? `The bot now sends its updates to ${url}.` : `Telegram refused: ${out.description}`);
  if (!out.ok) process.exit(1);
}
