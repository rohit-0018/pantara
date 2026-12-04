// What Pantara AI did in the member's Google, shown beside the chat: reads for the owner only, the Doc and Sheet drawn, the mail kept in step.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { docBlocks, type DocsBody } from "@/core/ports/google";
import type { Part } from "@/core/agent/turns";
import { connectGoogle, sealGrant, saveToDrive } from "../acts/google";
import { driveView, driveHere } from "../queries";
import { googleItems, changedBlocks } from "../ui/driveItems";
import { draftOf, setDraft } from "../ui/mailDraft";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";
import { withFakeGoogle, google, grant, stranger } from "./google-fixture";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {}, replace: () => {} }), usePathname: () => "/studio" }));
vi.mock("@/app/_actions/connectors", () => ({ driveViewAction: async () => ({ ok: false, says: "" }), sendMailAction: async () => null }));
vi.mock("@/app/_actions/studio-ai", () => ({ workLiveAction: async () => null }));
const { DocView, SheetTable } = await import("@/modules/agent/ui/DrivePanel");
const { MailCard } = await import("../ui/MailCard");

withFakeGoogle();

async function member() {
  const p = await makePerson(); const co = await makeCompany(p.id, { name: "Harbour Bakery" });
  await db().updateTable("companies").set({ state: "active" }).where("id", "=", co.id).execute();
  const actor = await actorFor(p.id, co.id, "owner");
  expect((await connectGoogle({ grant: sealGrant(grant()) }, { actor })).ok).toBe(true);
  const save = async (title: string, w: { office?: unknown; svg?: string } = {}) => {
    const plan = uuidv7(); const work = uuidv7();
    await db().insertInto("studio_plans").values({ id: plan, company_id: co.id, person_id: p.id, objective: title, state: "draft", rows: "[]", path: "piece" } as never).execute();
    await db().insertInto("studio_ai_works").values({ id: work, company_id: co.id, person_id: p.id, plan_id: plan, seq: 1, kind: w.svg ? "visual" : "text", title, state: "done", credits: 5, body: "## Why now\n\n- Fresh bread daily", office: w.office ? JSON.stringify(w.office) : null, svg: w.svg ?? null, version: 1 } as never).execute();
    expect((await saveToDrive({ workId: work }, { actor })).ok).toBe(true);
    return { plan, work, file: google.fake.drive.at(-1)! };
  };
  return { p, actor, save };
}
const mail = (over: Partial<Extract<Part, { type: "mail" }>> = {}): Extract<Part, { type: "mail" }> => ({ type: "mail", id: uuidv7(), from: "owner@example.test", to: ["a@example.com"], subject: "The pitch", body: "Here it is.", unasked: [], ...over });

describe("the panel's reads of a saved Doc or Sheet", () => {
  it("returns a Doc's blocks and a Sheet's rows to the person it was saved for, and the piece of a saved file", async () => {
    // @spec owner 2026-12-05: everything Pantara AI does in the member's Google shows beside the chat
    const m = await member();
    const doc = await m.save("Bakery pitch");
    const v = await driveView(m.actor, doc.file.id);
    expect(v).toMatchObject({ ok: true, kind: "doc" });
    expect(v.ok && v.kind === "doc" && v.blocks.some((b) => b.list && b.runs[0]?.text === "Fresh bread daily")).toBe(true);
    const sheet = await m.save("Costs", { office: { kind: "xlsx", spec: { sheets: [{ name: "Costs", columns: [{ header: "Item" }, { header: "Cost" }], rows: [["Flour", 120]] }] } } });
    expect(sheet.file.as).toContain("spreadsheet");
    google.fake.sheets.set(sheet.file.id, [["Item", "Cost"], ["Flour", "120"]]);
    expect(await driveView(m.actor, sheet.file.id)).toEqual({ ok: true, kind: "sheet", rows: [["Item", "Cost"], ["Flour", "120"]] });
    const logo = await m.save("Logo", { svg: "<svg xmlns=\"http://www.w3.org/2000/svg\"/>" });
    expect(await driveView(m.actor, logo.file.id)).toEqual({ ok: true, kind: "file", work: logo.work });
    expect((await driveHere(m.p.id, [doc.plan, logo.plan])).map((d) => [d.id, d.plan])).toEqual([[logo.file.id, logo.plan], [doc.file.id, doc.plan]]);
  });

  it("refuses a file saved for someone else, an id that is not one, and nobody signed in, without asking Google", async () => {
    // @spec owner 2026-12-05: only files with a drive.saved event for this person
    const m = await member();
    const doc = await m.save("Bakery pitch");
    const other = await stranger();
    expect(await driveView(other, doc.file.id)).toMatchObject({ ok: false });
    expect(await driveView(m.actor, "../../etc")).toMatchObject({ ok: false });
    expect(await driveView(m.actor, "unknownfile123")).toMatchObject({ ok: false });
    expect(await driveView(null, doc.file.id)).toMatchObject({ ok: false });
    expect(await driveHere(other.personId, [doc.plan])).toEqual([]);
  });
});

describe("a Doc drawn by Pantara", () => {
  const body: DocsBody = {
    lists: { n: { listProperties: { nestingLevels: [{ glyphType: "DECIMAL" }] } }, b: { listProperties: { nestingLevels: [{}] } } },
    body: { content: [
      { paragraph: { paragraphStyle: { namedStyleType: "HEADING_1" }, elements: [{ textRun: { content: "The ask\n" } }] } },
      { paragraph: { elements: [{ textRun: { content: "Amount sought: ", textStyle: { bold: true } } }, { textRun: { content: "£50,000\n" } }] } },
      { paragraph: { bullet: { listId: "n" }, elements: [{ textRun: { content: "Ovens\n" } }] } },
      { paragraph: { bullet: { listId: "b" }, elements: [{ textRun: { content: "Our site", textStyle: { link: { url: "https://example.com/" } } } }, { textRun: { content: "\n" } }] } },
      { paragraph: { elements: [{ textRun: { content: "bad", textStyle: { link: { url: "javascript:alert(1)" } } } }] } },
    ] },
  };
  it("keeps headings, ordered and bulleted lists, bold and safe links; a script link is dropped", () => {
    // @spec owner 2026-12-05: rendered from documents.get in the app's own type, not a Google frame
    const blocks = docBlocks(body);
    expect(blocks.map((b) => [b.style, b.list?.ordered ?? null])).toEqual([["h1", null], ["p", null], ["p", true], ["p", false], ["p", null]]);
    const html = renderToStaticMarkup(<DocView blocks={blocks} changed={[1]} />);
    expect(html).toContain("<h3");
    expect(html).toContain("The ask");
    expect(html).toMatch(/<ol[^>]*><li[^>]*>Ovens<\/li><\/ol><ul[^>]*><li[^>]*><a href="https:\/\/example.com\/" target="_blank" rel="noopener noreferrer"/);
    expect(html).toMatch(/<p class="doc-changed"><strong[^>]*>Amount sought: <\/strong>£50,000<\/p>/);
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("<iframe");
  });
  it("marks only the paragraphs an edit changed", () => {
    // @spec owner 2026-12-05: after an edit the changed passage is highlighted
    expect(changedBlocks(["The ask", "Amount sought: £40,000", "Ovens", ""], ["The ask", "Amount sought: £50,000", "Ovens", ""])).toEqual([1]);
    expect(changedBlocks(["A", "A"], ["A", "A", "A"])).toEqual([2]);
    expect(changedBlocks(["A"], ["A"])).toEqual([]);
  });
  it("draws a Sheet's first row as the head and pads short rows", () => {
    // @spec owner 2026-12-05: the first sheet's values as a table
    const html = renderToStaticMarkup(<SheetTable name="Costs" rows={[["Item", "Cost"], ["Flour"]]} />);
    expect(html).toContain("<caption class=\"sr-only\">Costs</caption>");
    expect(html.match(/<th /g)).toHaveLength(2);
    expect(html.match(/<td /g)).toHaveLength(2);
  });
});

describe("the items a conversation's turns opened in Google", () => {
  it("one tab per file: a save then an edit of the same Doc is one item, the edit its newest touch; a draft is its own; the newest is opened", () => {
    // @spec owner 2026-12-05: opened by themselves when a turn saves, edits or drafts one; nothing duplicated
    const link = "https://docs.google.com/document/d/doc123/edit";
    const m = mail();
    const turns = [
      { id: "t1", parts: [{ type: "did", act: "connectors.saveToDrive", ok: true, says: "Saved \"Bakery pitch\" to your Google Drive as a Google Doc, in the Pantara folder.", href: link } as Part] },
      { id: "t2", parts: [{ type: "text", text: "Done" } as Part, { type: "did", act: "connectors.editDoc", ok: true, says: "In the Google Doc \"Bakery pitch\", changed the passage.", href: link } as Part] },
    ];
    const a = googleItems(turns, []);
    expect(a.items).toEqual([{ key: "doc123", kind: "doc", name: "Bakery pitch", link, touch: "t2:1" }]);
    expect(a.last?.touch).toBe("t2:1");
    const b = googleItems([...turns, { id: "t3", parts: [m] }], [{ id: "doc123", name: "Bakery pitch", link, as: "doc", work: "w1", plan: "p1" }]);
    expect(b.items.map((x) => [x.key, x.kind, x.plan ?? null])).toEqual([["doc123", "doc", "p1"], [`mail:${m.id}`, "mail", null]]);
    expect(b.last?.key).toBe(`mail:${m.id}`);
    expect(googleItems([{ id: "t", parts: [{ type: "did", act: "connectors.editDoc", ok: false, says: "no", href: link } as Part] }], []).items).toEqual([]);
  });
});

describe("a mail draft in the chat and in the panel", () => {
  it("is one draft: typed in one shows in the other, and Send in either says Sent in both", () => {
    // @spec owner 2026-12-05: the email draft visible beside the chat, editable and sendable, one source of truth
    const m = mail();
    const card = draftOf(m); const panel = draftOf(m);
    expect(panel).toBe(card);
    setDraft(m.id, { subject: "The pitch, v2" });
    expect(draftOf(m).subject).toBe("The pitch, v2");
    setDraft(m.id, { sent: "Sent to a@example.com." });
    expect(draftOf(m).sent).toBe("Sent to a@example.com.");
    const html = renderToStaticMarkup(<MailCard m={mail({ sent: true })} bare />);
    expect(html).toContain("Sent to a@example.com.");
    expect(renderToStaticMarkup(<MailCard m={mail()} bare />)).toContain("value=\"The pitch\"");
  });
});
