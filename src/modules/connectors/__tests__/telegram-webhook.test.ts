// The webhook takes an update only with the secret Telegram sends back, and never answers Telegram with a fault (client 2026-12-12).
import { describe, it, expect, vi, afterEach } from "vitest";
const secret = vi.hoisted(() => ({ value: "s".repeat(32) as string | null }));
vi.mock("@/core/ports/telegram", async (orig) => ({ ...(await orig<typeof import("@/core/ports/telegram")>()), telegramSecret: () => secret.value }));
import { FakeTelegram, setTelegramPort } from "@/core/ports/telegram";
import { POST } from "@/app/api/webhooks/telegram/route";

const hit = (body: string, token?: string) => POST(new Request("http://x/api/webhooks/telegram", { method: "POST", body, headers: token ? { "x-telegram-bot-api-secret-token": token } : {} }));
afterEach(() => { setTelegramPort(null); secret.value = "s".repeat(32); });

describe("Telegram's webhook", () => {
  it("is not found while Telegram is off, refuses a wrong secret, and takes the rest without a fault", async () => {
    // @spec client 2026-12-12: connectors in the Studio, Telegram first
    expect((await hit("{}", "s".repeat(32))).status).toBe(404);
    setTelegramPort(new FakeTelegram());
    expect((await hit("{}")).status).toBe(403);
    expect((await hit("{}", "t".repeat(32))).status).toBe(403);
    const bad = await hit("not json", "s".repeat(32));
    expect(bad.status).toBe(200); expect(await bad.json()).toMatchObject({ taken: "ignored" });
    expect(await (await hit(JSON.stringify({ update_id: 1 }), "s".repeat(32))).json()).toMatchObject({ ok: true, taken: "ignored" });
    secret.value = null;
    expect((await hit("{}", "s".repeat(32))).status).toBe(404);
  });
});
