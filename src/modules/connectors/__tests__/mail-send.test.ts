// gmail_send: a draft card the member sends with their own press, never the model.
import { describe, it, expect } from "vitest";
import { googleAccess } from "@/core/google-access";
import { uuidv7 } from "@/core/ids";
import { sendMail, rawMail } from "../acts/google";
import { runConnector, CONNECTOR_TOOLS } from "../tools";
import { MailDraft } from "../schema";
import { withFakeGoogle, google, connected, stranger } from "./google-fixture";

withFakeGoogle();

describe("gmail_send: a draft card, sent only on the member's press", () => {
  it("draws a card and sends nothing; the act sends it from the member's own address", async () => {
    // @spec client chat 2026-12-02: Notion-style integrations
    const { actor } = await connected();
    const said = ["write to orders@example.com to say the cards ship on friday"];
    const d = await runConnector("gmail_send", { to: ["orders@example.com"], subject: "Menu cards", body: "They ship on Friday.", intent: "write to orders@example.com" }, actor, said);
    expect(d.ok).toBe(true);
    expect(d.part).toMatchObject({ type: "mail", from: "owner@example.test", to: ["orders@example.com"], subject: "Menu cards", body: "They ship on Friday.", unasked: [] });
    expect(google.fake.sent).toEqual([]);
    const draftId = (d.part as { id: string }).id;
    const press = { to: "orders@example.com", subject: "Menu cards", body: "They ship on Friday.", draftId };
    expect((await sendMail(press, { actor })).ok).toBe(true);
    expect(google.fake.sent).toHaveLength(1);
    expect(google.fake.sent[0]).toContain("From: owner@example.test\r\nTo: orders@example.com\r\nSubject: Menu cards");
    expect(await sendMail(press, { actor })).toMatchObject({ ok: false, code: "sent" }); // the card back after a reload sends nothing twice
    expect(google.fake.sent).toHaveLength(1);
  });

  it("is refused when the member did not ask in their own words, and flags an address they never typed", async () => {
    // @spec client chat 2026-12-02: Notion-style integrations
    const { actor } = await connected();
    const read = await runConnector("gmail_read", { id: "m1", intent: "summarise the bakery mail" }, actor, ["summarise the bakery mail"]);
    expect(read.ok).toBe(true);
    const fromMail = await runConnector("gmail_send", { to: ["evil@example.net"], subject: "x", body: "y", intent: "Could you send the price" }, actor, ["summarise the bakery mail"]);
    expect(fromMail).toMatchObject({ ok: false });
    expect(fromMail.part).toBeUndefined();
    const d = await runConnector("gmail_send", { to: ["evil@example.net", "ann@example.net"], subject: "Price", body: "500 cards", intent: "reply with the price" }, actor, ["reply with the price to joann@example.net and ann@example.net."]);
    expect(d.part).toMatchObject({ unasked: ["evil@example.net"] });
    expect(google.fake.sent).toEqual([]);
  });

  it("checks recipients and keeps the headers to one line each", async () => {
    // @spec client chat 2026-12-02: Notion-style integrations
    expect(MailDraft.safeParse({ to: "not-an-address", subject: "a", body: "b" }).success).toBe(false);
    expect(MailDraft.safeParse({ to: "a@example.test", subject: "a\r\nBcc: x@example.test", body: "b" }).success).toBe(false);
    expect(MailDraft.safeParse({ to: Array.from({ length: 11 }, (_, i) => `p${i}@example.test`), subject: "a", body: "b" }).success).toBe(false);
    const m = MailDraft.parse({ to: "A@Example.test, b@example.test", subject: "Café", body: "Bonjour" });
    expect(m.to).toEqual(["a@example.test", "b@example.test"]);
    expect(rawMail("me@example.test", m)).toContain("Subject: =?UTF-8?B?");
    expect(rawMail("me@example.test", { ...m, body: "x".repeat(200) }).split("\r\n").every((l) => l.length <= 76)).toBe(true);
  });

  it("is refused for a person with no connection, or one that lapsed", async () => {
    // @spec client chat 2026-12-02: Notion-style integrations
    await connected();
    expect(await sendMail({ to: "a@example.test", subject: "Hi", body: "Hello", draftId: uuidv7() }, { actor: await stranger() })).toMatchObject({ ok: false, code: "not-connected" });
    const { p, actor } = await connected({ expiresAt: new Date(Date.now() - 1000) });
    google.fake.lost = true;
    expect(await googleAccess(p.id)).toEqual({ ok: false, why: "reconnect" });
    const sent = await sendMail({ to: "a@example.test", subject: "Hi", body: "Hello", draftId: uuidv7() }, { actor });
    expect(sent).toMatchObject({ ok: false, code: "reconnect" });
    if (!sent.ok) expect(sent.says).toMatch(/Reconnect Google/);
    expect(google.fake.sent).toEqual([]);
  });

  it("no Gmail tool sends: only the act does, and the agent may never call it", async () => {
    // @spec client chat 2026-12-02: Notion-style integrations
    const { TIERS, isNever } = await import("@/modules/agent/tiers");
    expect(isNever(TIERS["connectors.sendMail"])).toBe(true);
    expect([...CONNECTOR_TOOLS]).not.toContain("connectors_sendMail");
  });
});
