// drive_save, and a mail sharing only files Pantara saved for this person.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { GOOGLE_SCOPES } from "@/core/ports/google";
import { connectGoogle, sealGrant, sendMail, saveToDrive } from "../acts/google";
import { runConnector, connectorSpecs } from "../tools";
import { afterSend } from "../words";
import { conversation } from "@/modules/agent/queries";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";
import { withFakeGoogle, google, grant } from "./google-fixture";

withFakeGoogle();

const DECK = { title: "Bakery pitch", slides: [{ title: "Why now", bullets: ["Fresh bread daily"] }] };
const SHEET = { sheets: [{ name: "Costs", columns: [{ header: "Item" }, { header: "Cost" }], rows: [["Flour", 120]] }] };

async function member(opts: { connect?: boolean } = {}) {
  const p = await makePerson(); const co = await makeCompany(p.id, { name: "Harbour Bakery" });
  await db().updateTable("companies").set({ state: "active" }).where("id", "=", co.id).execute();
  const actor = await actorFor(p.id, co.id, "owner");
  if (opts.connect !== false) expect((await connectGoogle({ grant: sealGrant(grant()) }, { actor })).ok).toBe(true);
  const thread = uuidv7();
  await db().insertInto("assistant_threads").values({ id: thread, company_id: co.id, person_id: p.id, title: "Bakery", plan_ids: [] }).execute();
  const piece = async (w: { title: string; kind?: string; body?: string; office?: unknown; svg?: string; state?: string }) => {
    const plan = uuidv7(); const work = uuidv7();
    await db().insertInto("studio_plans").values({ id: plan, company_id: co.id, person_id: p.id, objective: w.title, state: "draft", rows: "[]", path: "piece" } as never).execute();
    await db().insertInto("studio_ai_works").values({ id: work, company_id: co.id, person_id: p.id, plan_id: plan, seq: 1, kind: w.kind ?? "text", title: w.title, state: w.state ?? "done", credits: 5, body: w.body ?? "## Why now\n\n- Fresh bread daily", office: w.office ? JSON.stringify(w.office) : null, svg: w.svg ?? null, version: 1 } as never).execute();
    await db().updateTable("assistant_threads").set({ plan_ids: [plan] as never }).where("id", "=", thread).execute();
    return { plan, work };
  };
  return { p, co, actor, thread, piece };
}
const ask = "save it to my Drive";

describe("drive_save", () => {
  it("is offered only while the connection is live", async () => {
    // @spec client chat 2026-12-02: Notion-style integrations
    const off = await member({ connect: false });
    expect(await connectorSpecs(off.actor)).toEqual([]);
    const on = await member();
    expect((await connectorSpecs(on.actor)).map((s) => s.name)).toContain("drive_save");
    await db().updateTable("google_connections").set({ scopes: GOOGLE_SCOPES.filter((s) => !s.endsWith("drive.file")).join(" ") }).where("person_id", "=", on.p.id).execute();
    expect((await connectorSpecs(on.actor)).map((s) => s.name)).toEqual(["gmail_search", "gmail_read", "gmail_send"]); // Drive unticked on Google's screen
  });

  it("makes the Pantara folder once and reuses it; a document becomes a Google Doc of its text, a deck Slides, a sheet a Sheet, a logo a file", async () => {
    // @spec client chat 2026-12-02: Notion-style integrations
    const m = await member();
    const doc = await m.piece({ title: "Bakery pitch deck", office: { kind: "pptx", spec: DECK } });
    const r = await runConnector("drive_save", { piece: doc.plan, as: "doc", intent: ask }, m.actor, ["make a pitch deck", "turn it into a Google Doc and save it to my Drive"], m.thread);
    expect(r).toMatchObject({ ok: true, part: { type: "did", ok: true, href: expect.stringMatching(/^https:\/\/docs\.google\.com\//) } });
    expect(r.text).toContain(google.fake.drive[0]!.link);
    expect(google.fake.drive[0]).toMatchObject({ name: "Bakery pitch deck", mime: "text/markdown", as: "application/vnd.google-apps.document" });
    expect(google.fake.drive[0]!.body.toString()).toContain("# Bakery pitch deck\n\n## Why now");
    expect((await saveToDrive({ workId: doc.work, as: "slides" }, { actor: m.actor })).ok).toBe(true);
    expect(google.fake.drive[1]).toMatchObject({ mime: expect.stringContaining("presentationml"), as: "application/vnd.google-apps.presentation" });
    const sheet = await m.piece({ title: "Costs", office: { kind: "xlsx", spec: SHEET } });
    expect((await saveToDrive({ workId: sheet.work }, { actor: m.actor })).ok).toBe(true);
    expect(google.fake.drive[2]).toMatchObject({ as: "application/vnd.google-apps.spreadsheet" });
    const logo = await m.piece({ title: "Bakery logo", kind: "visual", svg: "<svg xmlns=\"http://www.w3.org/2000/svg\"/>" });
    expect((await saveToDrive({ workId: logo.work }, { actor: m.actor })).ok).toBe(true);
    expect(google.fake.drive[3]).toMatchObject({ mime: "image/svg+xml" });
    expect(google.fake.drive[3]!.as).toBeUndefined();
    expect(google.fake.folders).toHaveLength(1);
    expect(new Set(google.fake.drive.map((d) => d.folder))).toEqual(new Set([google.fake.folders[0]]));
  });

  it("is refused without the member's words this turn, for another conversation's piece, an unfinished one, and the wrong form", async () => {
    // @spec client chat 2026-12-02: Notion-style integrations
    const m = await member();
    const doc = await m.piece({ title: "Bakery pitch deck" });
    expect(await runConnector("drive_save", { piece: doc.plan, intent: ask }, m.actor, [ask, "thanks, now summarise the page"], m.thread)).toMatchObject({ ok: false });
    expect(await runConnector("drive_save", { piece: doc.plan, intent: "Save the price list to Drive" }, m.actor, ["what does this mail say?"], m.thread)).toMatchObject({ ok: false });
    const other = await member();
    expect(await runConnector("drive_save", { piece: doc.plan, intent: ask }, other.actor, [ask], other.thread)).toMatchObject({ ok: false });
    expect(await saveToDrive({ workId: doc.work }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-found" });
    const running = await m.piece({ title: "Menu", state: "running" });
    expect(await runConnector("drive_save", { piece: running.plan, intent: ask }, m.actor, [ask], m.thread)).toMatchObject({ ok: false });
    expect(await saveToDrive({ workId: doc.work, as: "sheet" }, { actor: m.actor })).toMatchObject({ ok: false, code: "form" });
    expect(google.fake.drive).toEqual([]);
  });
});

describe("a mail that links a saved Doc", () => {
  it("offers to share it; Send shares it read-only with each recipient, then sends", async () => {
    // @spec client chat 2026-12-02: Notion-style integrations
    const m = await member();
    const doc = await m.piece({ title: "Bakery pitch deck" });
    await runConnector("drive_save", { piece: doc.plan, intent: ask }, m.actor, [ask], m.thread);
    const f = google.fake.drive[0]!;
    const said = ["email it to ann@example.com from my Gmail"];
    const d = await runConnector("gmail_send", { to: ["ann@example.com"], subject: "Our pitch", body: `Here it is: ${f.link}`, intent: "email it to ann@example.com" }, m.actor, said, m.thread);
    expect(d.part).toMatchObject({ type: "mail", drive: [{ id: f.id, name: "Bakery pitch deck", link: f.link }] });
    expect(google.fake.shares).toEqual([]); // drafting shares nothing
    const draftId = (d.part as { id: string }).id;
    expect((await sendMail({ to: "ann@example.com, bo@example.com", subject: "Our pitch", body: `Here it is: ${f.link}`, draftId, share: [f.id] }, { actor: m.actor })).ok).toBe(true);
    expect(google.fake.shares).toEqual([{ file: f.id, email: "ann@example.com" }, { file: f.id, email: "bo@example.com" }]);
    expect(google.fake.sent).toHaveLength(1);
  });

  it("once sent, the card reads sent on reload and the reply that said it waits for Send is followed by Sent", async () => {
    // @spec client chat 2026-12-02: Notion-style integrations
    const m = await member();
    const d = await runConnector("gmail_send", { to: ["ann@example.com"], subject: "Hi", body: "Hello", intent: "email ann@example.com" }, m.actor, ["email ann@example.com"], m.thread);
    const said = "I've drafted it. It isn't sent yet. Press Send on the card to send it.";
    await db().insertInto("assistant_turns").values({ id: uuidv7(), thread_id: m.thread, role: "assistant", body: said, parts: JSON.stringify([d.part, { type: "text", text: said }]), sources: "[]", credits: 0 }).execute();
    const mail = async () => (await conversation(m.thread, m.actor))!.turns.at(-1)!.parts.find((p) => p.type === "mail");
    expect(await mail()).not.toHaveProperty("sent");
    expect((await sendMail({ to: "ann@example.com", subject: "Hi", body: "Hello", draftId: (d.part as { id: string }).id }, { actor: m.actor })).ok).toBe(true);
    expect(await mail()).toMatchObject({ sent: true });
    expect(afterSend(said, true)).toBe(`${said}\n\n**Sent.**`);
    expect(afterSend(said, false)).toBe(said);
    expect(afterSend("Here is the summary of your mail.", true)).toBe("Here is the summary of your mail.");
  });

  it("never shares a file Pantara did not save for this person, and sends nothing when sharing fails", async () => {
    // @spec client chat 2026-12-02: Notion-style integrations
    const m = await member(); const other = await member();
    const doc = await other.piece({ title: "Their deck" });
    await saveToDrive({ workId: doc.work }, { actor: other.actor });
    const theirs = google.fake.drive[0]!.id;
    const press = { to: "ann@example.com", subject: "Hi", body: "Hello", draftId: uuidv7() };
    expect(await sendMail({ ...press, share: [theirs] }, { actor: m.actor })).toMatchObject({ ok: false, code: "not-yours" });
    expect(await sendMail({ ...press, share: ["../x"] }, { actor: m.actor })).toMatchObject({ ok: false });
    const mine = await m.piece({ title: "My deck" });
    await saveToDrive({ workId: mine.work }, { actor: m.actor });
    const file = google.fake.drive[1]!.id;
    google.fake.drive.splice(1, 1); // gone from Drive: the share fails
    expect(await sendMail({ ...press, share: [file] }, { actor: m.actor })).toMatchObject({ ok: false, code: "share-failed" });
    expect(google.fake.sent).toEqual([]);
    expect(google.fake.shares).toEqual([]);
    expect((await sendMail({ ...press }, { actor: m.actor })).ok).toBe(true); // the same draft still sends once sharing is unticked
  });
});
