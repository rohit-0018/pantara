// The member edits a Doc Pantara saved, in the side panel: read with its revision, written in one guarded batchUpdate.
import { describe, it, expect, vi, afterEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { docBlocks, docLayout, docWriteRequests, sendBatch, type DocsBody, type DocLayout } from "@/core/ports/google";
import { connectGoogle, sealGrant, saveToDrive, editDoc, writeDoc } from "../acts/google";
import { docForEdit } from "../queries";
import { EdDoc, type EdDoc as Doc } from "../schema";
import { toEditor, fromEditor } from "../doc-json";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";
import { withFakeGoogle, google, grant } from "./google-fixture";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {}, replace: () => {} }), usePathname: () => "/studio" }));
vi.mock("@/app/_actions/connectors", () => ({ driveViewAction: async () => ({ ok: false, says: "" }), docForEditAction: async () => ({ ok: false, says: "" }), sendMailAction: async () => null }));
vi.mock("@/app/_actions/studio-ai", () => ({ workLiveAction: async () => null }));
const { DocEditButton } = await import("@/modules/agent/ui/DrivePanel");

withFakeGoogle();

async function savedDoc() {
  const p = await makePerson(); const co = await makeCompany(p.id, { name: "Harbour Bakery" });
  await db().updateTable("companies").set({ state: "active" }).where("id", "=", co.id).execute();
  const actor = await actorFor(p.id, co.id, "owner");
  expect((await connectGoogle({ grant: sealGrant(grant()) }, { actor })).ok).toBe(true);
  const plan = uuidv7(); const work = uuidv7();
  await db().insertInto("studio_plans").values({ id: plan, company_id: co.id, person_id: p.id, objective: "Pitch", state: "draft", rows: "[]", path: "piece" } as never).execute();
  await db().insertInto("studio_ai_works").values({ id: work, company_id: co.id, person_id: p.id, plan_id: plan, seq: 1, kind: "text", title: "Bakery pitch", state: "done", credits: 5, body: "## Pricing\n\nA loaf costs £3.", version: 1 } as never).execute();
  expect((await saveToDrive({ workId: work }, { actor })).ok).toBe(true);
  return { p, actor, file: google.fake.drive.at(-1)! };
}

const edited: Doc = { type: "doc", content: [
  { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Prices", marks: [{ type: "bold" }] }] },
  { type: "paragraph", content: [{ type: "text", text: "A loaf " }, { type: "text", text: "costs £4.", marks: [{ type: "italic" }] }] },
  { type: "bulletList", content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Rye" }] }, { type: "bulletList", content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Dark rye" }] }] }] }] }] },
  { type: "orderedList", content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Order" }] }] }] },
] };

describe("connectors.writeDoc", () => {
  it("writes the member's headings, bold, italic and lists into one batchUpdate and reads back what it wrote", async () => {
    // @spec owner 2026-12-05: edit the Doc in the side panel
    const { p, actor, file } = await savedDoc();
    const r = await docForEdit(actor, file.id);
    expect(r).toMatchObject({ ok: true, revision: "r1", unsupported: null });
    const out = await writeDoc({ file: file.id, revision: "r1", doc: edited }, { actor });
    expect(out).toMatchObject({ ok: true, href: file.link });
    const req = google.fake.writes.at(-1)!.requests as Record<string, { range?: { startIndex: number; endIndex: number }; [k: string]: unknown }>[];
    expect(req[0]).toHaveProperty("deleteContentRange");
    expect(req.find((x) => x.insertText)?.insertText).toEqual({ location: { index: 1 }, text: "Prices\nA loaf costs £4.\nRye\n\tDark rye\nOrder" });
    expect(req.filter((x) => x.updateParagraphStyle).map((x) => x.updateParagraphStyle)).toContainEqual({ range: { startIndex: 1, endIndex: 8 }, paragraphStyle: { namedStyleType: "HEADING_1" }, fields: "namedStyleType,alignment,indentStart,indentEnd,indentFirstLine,spaceAbove,spaceBelow,lineSpacing" });
    expect(req.map((x) => x.updateTextStyle).filter(Boolean)).toEqual(expect.arrayContaining([
      { range: { startIndex: 1, endIndex: 7 }, textStyle: { bold: true }, fields: "bold" },
      { range: { startIndex: 15, endIndex: 24 }, textStyle: { italic: true }, fields: "italic" },
    ]));
    expect(req.filter((x) => x.createParagraphBullets).map((x) => x.createParagraphBullets)).toEqual([
      { range: { startIndex: 39, endIndex: 45 }, bulletPreset: "NUMBERED_DECIMAL_ALPHA_ROMAN" },
      { range: { startIndex: 25, endIndex: 39 }, bulletPreset: "BULLET_DISC_CIRCLE_SQUARE" },
    ]);
    const back = await docForEdit(actor, file.id);
    expect(back.ok && back.revision).toBe("r2");
    expect(back.ok && back.pieces).toEqual(fromEditor(edited).parts.flat());
    expect(await db().selectFrom("events").select("data").where("name", "=", "doc.written").where("subject_id", "=", p.id).executeTakeFirst()).toMatchObject({ data: { file: file.id, paragraphs: 5 } });
  });

  it("refuses a stale revision and keeps the Doc, a file not saved by this person, and an editor document with unknown nodes", async () => {
    // @spec owner 2026-12-05: edit the Doc in the side panel
    const { actor, file } = await savedDoc();
    expect((await editDoc({ file: file.id, change: "append", text: "Open in March." }, { actor })).ok).toBe(true);
    expect(await writeDoc({ file: file.id, revision: "r1", doc: edited }, { actor })).toMatchObject({ ok: false, code: "changed", says: "Someone changed this Doc in Google meanwhile. Reload it and edit again." });
    expect(google.fake.writes).toHaveLength(0);
    const other = await savedDoc();
    expect(await writeDoc({ file: other.file.id, revision: "r1", doc: edited }, { actor })).toMatchObject({ ok: false, code: "not-yours" });
    expect(await docForEdit(actor, other.file.id)).toMatchObject({ ok: false });
    expect(await writeDoc({ file: file.id, revision: "r2", doc: { type: "doc", content: [{ type: "table", content: [] }] } }, { actor })).toMatchObject({ ok: false, code: "input" });
  });

  it("opens the editor's read with the unsupported flag for a Doc holding footnotes", async () => {
    // @spec owner 2026-12-05: edit the Doc in the side panel
    const { actor, file } = await savedDoc();
    google.fake.unsupported.add(file.id);
    expect(await docForEdit(actor, file.id)).toMatchObject({ ok: true, unsupported: "footnotes" });
  });

  it("keeps a table locked: rewrites only the text around it, and refuses an editor document whose tables moved or went", async () => {
    // @spec owner 2026-12-05: tables stay locked blocks, only the text between them is rewritten
    const { actor, file } = await savedDoc();
    google.fake.bodies.set(file.id, withTable);
    const r = await docForEdit(actor, file.id);
    expect(r.ok && r.pieces.map((x) => ("locked" in x ? x.locked : x.style))).toEqual(["p", "table", "p", "p"]);
    const doc = toEditor(r.ok ? r.pieces : []);
    expect(doc.content[1]).toMatchObject({ type: "locked", attrs: { id: 0, kind: "table", rows: [["Item", "Cost"], ["Flour", "£120"]] } });
    const mine: Doc = { type: "doc", content: [
      { type: "paragraph", content: [{ type: "text", text: "Intro", marks: [{ type: "bold" }] }] }, { type: "locked", attrs: { id: 0 } },
      { type: "paragraph", content: [{ type: "text", text: "After" }] }, { type: "bulletList", content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "End" }] }] }] },
    ] };
    expect(await writeDoc({ file: file.id, revision: "r1", doc: mine }, { actor })).toMatchObject({ ok: true });
    const req = google.fake.writes.at(-1)!.requests;
    const spots = req.flatMap((x) => Object.values(x as Record<string, { range?: { startIndex: number; endIndex: number }; location?: { index: number } }>)).map((v) => v.range ?? (v.location && { startIndex: v.location.index, endIndex: v.location.index }));
    for (const sp of spots) if (sp) expect(sp.endIndex <= 7 || sp.startIndex >= 30, JSON.stringify(sp)).toBe(true);
    expect(req.slice(0, 2)).toEqual([{ deleteContentRange: { range: { startIndex: 30, endIndex: 39 } } }, { insertText: { location: { index: 30 }, text: "After\nEnd" } }]);
    expect(req).toContainEqual({ updateTextStyle: { range: { startIndex: 1, endIndex: 6 }, textStyle: { bold: true }, fields: "bold" } });
    const gone: Doc = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Intro" }] }] };
    expect(await writeDoc({ file: file.id, revision: "r2", doc: gone }, { actor })).toMatchObject({ ok: false, code: "layout" });
    const twice: Doc = { type: "doc", content: [{ type: "locked", attrs: { id: 0 } }, { type: "locked", attrs: { id: 0 } }] };
    expect(await writeDoc({ file: file.id, revision: "r2", doc: twice }, { actor })).toMatchObject({ ok: false, code: "layout" });
    expect(google.fake.writes).toHaveLength(1);
  });
});

const cell = (t: string) => ({ content: [{ paragraph: { elements: [{ textRun: { content: `${t}\n` } }] } }] });
const withTable: DocsBody = { body: { content: [
  { startIndex: 0, endIndex: 1, sectionBreak: {} },
  { startIndex: 1, endIndex: 7, paragraph: { elements: [{ startIndex: 1, endIndex: 7, textRun: { content: "Intro\n" } }] } },
  { startIndex: 7, endIndex: 30, table: { tableRows: [{ tableCells: [cell("Item"), cell("Cost")] }, { tableCells: [cell("Flour"), cell("£120")] }] } },
  { startIndex: 30, endIndex: 36, paragraph: { elements: [{ startIndex: 30, endIndex: 36, textRun: { content: "After\n" } }] } },
  { startIndex: 36, endIndex: 40, paragraph: { elements: [{ startIndex: 36, endIndex: 40, textRun: { content: "End\n" } }] } },
] } };

describe("the Doc read for the editor", () => {
  const lists = { b: { listProperties: { nestingLevels: [{}, {}] } }, n: { listProperties: { nestingLevels: [{ glyphType: "DECIMAL" }] } } };
  const para = (text: string, extra: object = {}) => ({ startIndex: 1, endIndex: 2, paragraph: { elements: [{ startIndex: 1, endIndex: 2, textRun: { content: `${text}\n` } }], ...extra } });
  it("maps a title, headings, bold, italic and nested lists to the editor's document and back", () => {
    // @spec owner 2026-12-05: edit the Doc in the side panel
    const body: DocsBody = { lists, body: { content: [
      { sectionBreak: {} },
      { paragraph: { paragraphStyle: { namedStyleType: "TITLE" }, elements: [{ textRun: { content: "Pitch\n" } }] } },
      { paragraph: { paragraphStyle: { namedStyleType: "HEADING_2" }, elements: [{ textRun: { content: "Ask\n", textStyle: { bold: true } } }] } },
      { paragraph: { elements: [{ textRun: { content: "now", textStyle: { italic: true } } }, { textRun: { content: "\n" } }] } },
      para("Rye", { bullet: { listId: "b" } }), para("Dark", { bullet: { listId: "b", nestingLevel: 1 } }), para("First", { bullet: { listId: "n" } }),
    ] } };
    const doc = toEditor(docBlocks(body));
    expect(EdDoc.safeParse(doc).success).toBe(true);
    expect(doc.content.map((n) => n.type)).toEqual(["heading", "heading", "paragraph", "bulletList", "orderedList"]);
    expect(doc.content[1]).toEqual({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Ask", marks: [{ type: "bold" }] }] });
    expect(doc.content[3]).toEqual({ type: "bulletList", content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Rye" }] }, { type: "bulletList", content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Dark" }] }] }] }] }] });
    expect(fromEditor(doc).parts[0]!.map((b) => [b.style, b.list?.ordered ?? null, b.list?.level ?? null])).toEqual([["title", null, null], ["h2", null, null], ["p", null, null], ["p", false, 0], ["p", false, 1], ["p", true, 0]]);
  });
  it("locks tables and pictures, and flags footnotes, floating pictures, later section breaks and suggestions", () => {
    // @spec owner 2026-12-05: tables stay locked blocks; footnotes and suggestions still go to Google Docs
    const with_ = (content: NonNullable<DocsBody["body"]>["content"], top: Partial<DocsBody> = {}) => docLayout({ ...top, body: { content } });
    const kinds = (l: ReturnType<typeof docLayout>) => (typeof l === "string" ? l : l.pieces.map((x) => ("locked" in x ? x.locked : x.style)));
    expect(kinds(with_(withTable.body!.content!))).toEqual(["p", "table", "p", "p"]);
    expect(kinds(with_([para("a"), { startIndex: 2, endIndex: 4, paragraph: { elements: [{ startIndex: 2, endIndex: 3, inlineObjectElement: {} } as never, { startIndex: 3, endIndex: 4, textRun: { content: "\n" } }] } }]))).toEqual(["p", "picture"]);
    expect(with_(withTable.body!.content!)).toMatchObject({ regions: [{ start: 1, end: 7, n: 1 }, { start: 30, end: 40, n: 2 }] });
    expect(typeof with_([para("a")], { footnotes: { f: {} } })).toBe("string");
    expect(typeof with_([para("a")], { positionedObjects: { f: {} } })).toBe("string");
    expect(typeof with_([{ sectionBreak: {} }, para("a"), { startIndex: 2, endIndex: 3, sectionBreak: {} }])).toBe("string");
    expect(typeof with_([{ startIndex: 1, endIndex: 2, paragraph: { elements: [{ textRun: { content: "x", suggestedInsertionIds: ["s1"] } } as never] } }])).toBe("string");
    expect(typeof with_([{ startIndex: 1, endIndex: 2, paragraph: { elements: [{ footnoteReference: {} } as never] } }])).toBe("string");
  });
});

describe("the editor's document at the boundary", () => {
  it("takes only paragraphs, headings 1 to 6, lists, bold, italic and web links", () => {
    // @spec owner 2026-12-05: edit the Doc in the side panel
    expect(EdDoc.safeParse(edited).success).toBe(true);
    const script = "javascript:alert(1)";
    const bad: unknown[] = [
      { type: "doc", content: [{ type: "image", attrs: { src: "x" } }] },
      { type: "doc", content: [{ type: "heading", attrs: { level: 7 }, content: [] }] },
      { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "x", marks: [{ type: "code" }] }] }] },
      { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "x", marks: [{ type: "link", attrs: { href: script } }] }] }] },
      { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "a\nb" }] }] },
      { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "x".repeat(20_001) }] }] },
      JSON.parse(`${'{"type":"bulletList","content":[{"type":"listItem","content":['.repeat(30)}{"type":"paragraph"}${"]}]}".repeat(30)}`),
    ];
    for (const b of bad) expect(EdDoc.safeParse(b).success).toBe(false);
  });
  it("sends one request set for an empty Doc, nothing when no region changed, and refuses text where the Doc has no paragraph", () => {
    // @spec owner 2026-12-05: edit the Doc in the side panel
    const empty: DocLayout = { pieces: [{ style: "p", runs: [] }], regions: [{ start: 1, end: 2, n: 1 }], linkLook: {} };
    expect(docWriteRequests(empty, [[{ style: "p", runs: [{ text: "x" }] }]])).toEqual([
      { insertText: { location: { index: 1 }, text: "x" } },
      { updateTextStyle: { range: { startIndex: 1, endIndex: 2 }, textStyle: {}, fields: "bold,italic,link,underline,foregroundColor" } },
      { deleteParagraphBullets: { range: { startIndex: 1, endIndex: 3 } } },
      { updateParagraphStyle: { range: { startIndex: 1, endIndex: 3 }, paragraphStyle: { namedStyleType: "NORMAL_TEXT" }, fields: "namedStyleType,alignment,indentStart,indentEnd,indentFirstLine,spaceAbove,spaceBelow,lineSpacing" } },
    ]);
    expect(docWriteRequests(empty, [[]])).toEqual([]);
    const l: DocLayout = { pieces: [{ style: "p", runs: [] }, { locked: "table", rows: [] }, { style: "p", runs: [] }], regions: [{ start: 1, end: 5, n: 1 }, { start: 20, end: 20, n: 0 }, { start: 40, end: 42, n: 1 }], linkLook: {} };
    expect(docWriteRequests(l, [[], [{ style: "p", runs: [{ text: "x" }] }], []])).toBe("near");
  });
});

describe("the Edit button", () => {
  it("shows only once the panel has drawn a Doc Pantara saved", () => {
    // @spec owner 2026-12-05: edit the Doc in the side panel
    const html = renderToStaticMarkup(<DocEditButton v={{ ok: true, kind: "doc", blocks: [] }} onEdit={() => {}} />);
    expect(html).toContain(">Edit</button>");
    expect(renderToStaticMarkup(<DocEditButton v={{ ok: true, kind: "sheet", rows: [] }} onEdit={() => {}} />)).toBe("");
    expect(renderToStaticMarkup(<DocEditButton v={{ ok: false, says: "Only a file Pantara saved to your Drive can be shown here." }} onEdit={() => {}} />)).toBe("");
    expect(renderToStaticMarkup(<DocEditButton v={null} onEdit={() => {}} />)).toBe("");
  });
});

const styled = (para: object, run: Record<string, unknown>, extra: Partial<DocsBody> = {}): DocsBody => ({
  namedStyles: { styles: [
    { namedStyleType: "NORMAL_TEXT", textStyle: { fontSize: { magnitude: 11, unit: "PT" }, weightedFontFamily: { fontFamily: "Arial", weight: 400 } }, paragraphStyle: { alignment: "START", direction: "LEFT_TO_RIGHT" } },
    { namedStyleType: "HEADING_1", textStyle: { fontSize: { magnitude: 20, unit: "PT" } }, paragraphStyle: {} },
  ] },
  ...extra,
  body: { content: [{ startIndex: 0, endIndex: 1, sectionBreak: {} }, { startIndex: 1, endIndex: 3, paragraph: { ...para, elements: [{ startIndex: 1, endIndex: 3, textRun: { content: "x\n", textStyle: run } }] } }] },
});

describe("what a save could not keep", () => {
  it("refuses to open on underline, colours, other fonts, alignment, checklists, in-Doc links, line breaks and tabs, naming which", () => {
    // @spec owner 2026-12-05: nothing outside the editor's model is dropped silently
    expect(docLayout(styled({}, { underline: true }))).toBe("underline");
    expect(docLayout(styled({}, { strikethrough: true }))).toBe("strikethrough");
    expect(docLayout(styled({}, { foregroundColor: { color: { rgbColor: { red: 1 } } } }))).toBe("text colours");
    expect(docLayout(styled({}, { fontSize: { magnitude: 14, unit: "PT" } }))).toBe("fonts or sizes");
    expect(docLayout(styled({}, { link: { headingId: "h.1" } }))).toBe("links to places in the Doc");
    expect(docLayout(styled({ paragraphStyle: { namedStyleType: "NORMAL_TEXT", alignment: "CENTER" } }, {}))).toBe("alignment or indents");
    expect(docLayout(styled({ bullet: { listId: "c" } }, {}, { lists: { c: { listProperties: { nestingLevels: [{}] } } } }))).toBe("checklists");
    const brk = styled({}, {}); brk.body!.content![1]!.paragraph!.elements![0]!.textRun!.content = "a\u000bb\n";
    expect(docLayout(brk)).toBe("line breaks or tabs inside a paragraph");
    const tab = styled({}, {}); tab.body!.content![1]!.paragraph!.elements![0]!.textRun!.content = "a\tb\n";
    expect(docLayout(tab)).toBe("line breaks or tabs inside a paragraph");
  });
  it("refuses to open on a heading that is also a list item, naming it", () => {
    // @spec review 2026-12-05: a listItem holds a paragraph first, never a heading
    expect(docLayout(styled({ paragraphStyle: { namedStyleType: "HEADING_1" }, bullet: { listId: "b" } }, {}, { lists: { b: { listProperties: { nestingLevels: [{ glyphSymbol: "●" }] } } } }))).toBe("headings inside lists");
  });
  it("opens when fonts and alignment only repeat the named style, a list's own indent, and a link's look, which a save writes back", () => {
    // @spec owner 2026-12-05: fonts that come from the style do not block the editor
    expect(typeof docLayout(styled({ paragraphStyle: { namedStyleType: "HEADING_1", alignment: "START", direction: "LEFT_TO_RIGHT" } }, { fontSize: { magnitude: 20, unit: "PT" }, weightedFontFamily: { fontFamily: "Arial", weight: 400 }, backgroundColor: {}, baselineOffset: "NONE" }))).toBe("object");
    expect(typeof docLayout(styled({ bullet: { listId: "b" }, paragraphStyle: { indentStart: { magnitude: 36, unit: "PT" }, indentFirstLine: { magnitude: 18, unit: "PT" } } }, {}, { lists: { b: { listProperties: { nestingLevels: [{ glyphSymbol: "●" }] } } } }))).toBe("object");
    const look = { underline: true, foregroundColor: { color: { rgbColor: { blue: 0.8 } } } };
    const l = docLayout(styled({}, { link: { url: "https://example.com/" }, ...look }));
    expect(typeof l === "object" && l.linkLook).toEqual(look);
    if (typeof l !== "object") return;
    const req = docWriteRequests(l, [[{ style: "p", runs: [{ text: "y", link: "https://example.com/" }] }]]) as object[];
    expect(req).toContainEqual({ updateTextStyle: { range: { startIndex: 1, endIndex: 2 }, textStyle: { link: { url: "https://example.com/" }, ...look }, fields: "link,underline,foregroundColor" } });
  });
  it("keeps Title, Subtitle and Headings 4 to 6 as they are", () => {
    // @spec owner 2026-12-05: heading levels and Title round-trip
    const blocks = [{ style: "title" as const, runs: [{ text: "T" }] }, { style: "subtitle" as const, runs: [{ text: "S" }] }, { style: "h5" as const, runs: [{ text: "H" }] }];
    const doc = toEditor(blocks);
    expect(doc.content[0]).toMatchObject({ type: "heading", attrs: { level: 1, named: "TITLE" } });
    expect(EdDoc.safeParse(doc).success).toBe(true);
    expect(fromEditor(doc).parts[0]).toEqual(blocks);
    const l: DocLayout = { pieces: [{ style: "p", runs: [] }], regions: [{ start: 1, end: 2, n: 1 }], linkLook: {} };
    const named = (docWriteRequests(l, [blocks]) as { updateParagraphStyle?: { paragraphStyle: { namedStyleType: string } } }[]).flatMap((x) => (x.updateParagraphStyle ? [x.updateParagraphStyle.paragraphStyle.namedStyleType] : []));
    expect(named).toEqual(["TITLE", "SUBTITLE", "HEADING_5"]);
  });
});

describe("a save that changed nothing, or could not be confirmed", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("sends nothing when no region changed, and only the changed region otherwise", async () => {
    // @spec owner 2026-12-05: a save rewrites only changed regions
    const { actor, file } = await savedDoc();
    google.fake.bodies.set(file.id, withTable);
    const r = await docForEdit(actor, file.id);
    const doc = toEditor(r.ok ? r.pieces : []);
    expect(await writeDoc({ file: file.id, revision: "r1", doc }, { actor })).toMatchObject({ ok: true, says: expect.stringContaining("Nothing changed") });
    expect(google.fake.writes).toHaveLength(0);
    const second: Doc = { ...doc, content: doc.content.map((n, i) => (i === 2 ? { type: "paragraph", content: [{ type: "text", text: "After all" }] } : n)) };
    expect(await writeDoc({ file: file.id, revision: "r1", doc: second }, { actor })).toMatchObject({ ok: true });
    const spots = google.fake.writes[0]!.requests.flatMap((x) => Object.values(x as Record<string, { range?: { startIndex: number }; location?: { index: number } }>)).map((v) => v.range?.startIndex ?? v.location?.index);
    expect(spots.every((i) => i === undefined || i >= 30)).toBe(true);
  });
  it("says it could not confirm a save whose answer never came, and the act keeps the text for another try", async () => {
    // @spec owner 2026-12-05: a timeout after the batchUpdate went out is a clear refusal, never a 500
    vi.stubGlobal("fetch", async () => { throw new DOMException("timed out", "TimeoutError"); });
    expect(await sendBatch("t", "https://docs.example/x:batchUpdate", {})).toBe("unsure");
    vi.stubGlobal("fetch", async () => new Response("", { status: 503 }));
    expect(await sendBatch("t", "https://docs.example/x:batchUpdate", {})).toBe("unsure");
    vi.stubGlobal("fetch", async () => new Response("The required revision ID does not match", { status: 400 }));
    expect(await sendBatch("t", "https://docs.example/x:batchUpdate", {})).toBe("changed");
    vi.unstubAllGlobals();
    const { actor, file } = await savedDoc();
    google.fake.unsure = true;
    expect(await writeDoc({ file: file.id, revision: "r1", doc: edited }, { actor })).toMatchObject({ ok: false, code: "unsure", says: "We couldn't confirm the save. Reload the Doc to check it before editing again." });
  });
});
