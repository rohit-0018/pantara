// Connectors as they work in Claude (client 2026-12-12): each app on or off in the member's chats, read without asking or after an Allow
// card, "Allow in this chat" kept on the conversation; sending is a card the member presses whatever is set.
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { FakeTelegram, setTelegramPort } from "@/core/ports/telegram";
import { linkTelegram } from "../acts/telegram";
import { setConnectorPrefs, allowConnectorRead } from "../acts/prefs";
import { takeTelegramUpdate } from "../jobs";
import { connectorSpecs, runConnector } from "../tools";
import { appsOf, prefsOf } from "../apps";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

beforeEach(() => setTelegramPort(new FakeTelegram()));
afterEach(() => setTelegramPort(null));

let seq = 1;
async function connected() {
  const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id, "owner");
  const tgId = 900_000 + seq++, conn = `bc_p_${tgId}`;
  const out = await linkTelegram({}, { actor });
  const code = new URL(out.ok ? out.href! : "https://t.me/x").searchParams.get("start");
  await takeTelegramUpdate({ update_id: seq++, message: { message_id: 1, date: 1, chat: { id: tgId }, from: { id: tgId, first_name: "Ana" }, text: `/start ${code}` } });
  await takeTelegramUpdate({ update_id: seq++, business_connection: { id: conn, user: { id: tgId }, is_enabled: true, rights: { can_reply: true } } });
  await takeTelegramUpdate({ update_id: seq++, business_message: { business_connection_id: conn, message_id: seq++, date: Math.floor(Date.now() / 1000), chat: { id: 42, first_name: "Ben" }, from: { id: 42, first_name: "Ben" }, text: "Invoice?" } });
  const thread = async () => { const id = uuidv7(); await db().insertInto("assistant_threads").values({ id, company_id: co.id, person_id: p.id, title: "t" }).execute(); return id; };
  return { p, actor, thread };
}

describe("connectors as in Claude", () => {
  it("reads a connected app when the request needs it, with no need to quote the member", async () => {
    // @spec client 2026-12-12: "these connectors should work the same way as they work in Claude"
    const m = await connected();
    expect(await prefsOf(m.p.id)).toMatchObject({ telegram: { enabled: true, reads: "auto" } });
    expect(await runConnector("telegram_chats", {}, m.actor, ["anything new from Ben?"], await m.thread())).toMatchObject({ ok: true, rows: 1 });
  });

  it("an app switched off offers no tools and reads nothing; on again, it does", async () => {
    const m = await connected();
    expect((await setConnectorPrefs({ app: "telegram", enabled: false }, { actor: m.actor })).ok).toBe(true);
    expect((await connectorSpecs(m.actor)).map((s) => s.name)).toEqual([]);
    expect(await runConnector("telegram_chats", {}, m.actor, ["hi"], await m.thread())).toMatchObject({ ok: false, text: expect.stringContaining("switched Telegram off") });
    expect((await appsOf(m.actor)).find((a) => a.app === "telegram")).toMatchObject({ state: "on", prefs: { enabled: false } });
    await setConnectorPrefs({ app: "telegram", enabled: true }, { actor: m.actor });
    expect((await connectorSpecs(m.actor)).map((s) => s.name)).toEqual(["telegram_chats", "telegram_read", "telegram_reply"]);
  });

  it("Ask first: an Allow card instead of a read; Allow in this chat opens this conversation only, Always allow every one", async () => {
    const m = await connected();
    await setConnectorPrefs({ app: "telegram", reads: "ask" }, { actor: m.actor });
    const here = await m.thread(), there = await m.thread();
    const asked = await runConnector("telegram_chats", {}, m.actor, ["what did Ben say?"], here);
    expect(asked).toMatchObject({ ok: false, part: { type: "allow", app: "telegram" } });
    // drafting is not reading: the card is the member's to send either way
    expect(await runConnector("telegram_reply", { chat: "42", text: "Today.", intent: "tell Ben today" }, m.actor, ["tell Ben today"], here)).toMatchObject({ ok: true, part: { type: "chat" } });
    expect((await allowConnectorRead({ app: "telegram", threadId: here }, { actor: m.actor })).ok).toBe(true);
    expect(await runConnector("telegram_chats", {}, m.actor, ["go on"], here)).toMatchObject({ ok: true });
    expect(await runConnector("telegram_chats", {}, m.actor, ["go on"], there)).toMatchObject({ ok: false, part: { type: "allow" } });
    await allowConnectorRead({ app: "telegram", threadId: there, always: true }, { actor: m.actor });
    expect((await prefsOf(m.p.id)).telegram.reads).toBe("auto");
    expect(await runConnector("telegram_chats", {}, m.actor, ["go on"], await m.thread())).toMatchObject({ ok: true });
  });

  it("only the member answers for their own conversation", async () => {
    const m = await connected(), other = await connected();
    expect(await allowConnectorRead({ app: "telegram", threadId: await m.thread() }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect(await setConnectorPrefs({ app: "telegram" }, { actor: m.actor })).toMatchObject({ ok: false });
  });
});
