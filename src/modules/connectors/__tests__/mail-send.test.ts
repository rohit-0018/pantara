// gmail_send: a draft card the member sends with their own press, never the model.
import { describe, it, expect } from "vitest";
import { googleAccess } from "@/core/google-access";
import { uuidv7 } from "@/core/ids";
import { db } from "@/core/db/client";
import { sendMail, rawMail, connectGoogle, sealGrant } from "../acts/google";
import { runConnector, CONNECTOR_TOOLS, mailTime } from "../tools";
import { say } from "@/modules/agent/acts/say";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";
import { MailDraft } from "../schema";
import { withFakeGoogle, google, connected, stranger, grant } from "./google-fixture";

const shown = (o: unknown) => (o as { shows: unknown }).shows;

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

describe("the Studio knows what the member sent and when mail came (owner 2026-12-05)", () => {
  it("reads a draft the member sent from its card back to the model as sent", async () => {
    // @spec owner 2026-12-05: the Studio knows a sent draft, mail times in the member's zone
    const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id, "owner");
    await connectGoogle({ grant: sealGrant(grant()) }, { actor });
    const said = ["write to orders@example.com to say the cards ship on friday"];
    const d = await runConnector("gmail_send", { to: ["orders@example.com"], subject: "Cards", body: "Friday.", intent: said[0] }, actor, said);
    const t = uuidv7(); const draftId = (d.part as { id: string }).id;
    await db().insertInto("assistant_threads").values({ id: t, company_id: co.id, person_id: p.id, title: "t", screen: "/studio", surface: "studio" }).execute();
    await db().insertInto("assistant_turns").values({ id: uuidv7(), thread_id: t, role: "assistant", body: "Drafted. Press Send.", parts: JSON.stringify([d.part]) }).execute();
    const history = async () => (shown(await say({ threadId: t, message: "anything new?" }, { actor })) as { history: { body: string }[] }).history;
    expect((await history()).at(-1)?.body).not.toContain("pressed Send");
    expect((await sendMail({ to: "orders@example.com", subject: "Cards", body: "Friday.", draftId }, { actor })).ok).toBe(true);
    expect((await history()).find((h) => h.body.startsWith("Drafted."))?.body).toContain("The member pressed Send on this draft");
  });

  it("gives every mail's time in the member's own zone, not its sender's", () => {
    // @spec owner 2026-12-05: the Studio knows a sent draft, mail times in the member's zone
    expect(mailTime("2026-12-05T07:35:00.000Z", "Asia/Kolkata")).toMatch(/Sat, 5 Dec 2026, 13:05/);
    expect(mailTime("not a date", "Asia/Kolkata")).toBe("not a date");
  });
});
