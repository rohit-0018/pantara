// @spec owner 2026-12-05: one download menu, edit a document piece
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { EdDoc } from "@/modules/connectors/schema";
import { editPiece } from "../acts/edit-piece";
import { mdToEditor, editorToMd, lockedSources, docSpecOf, deckSpecOf } from "../piece-text";
import { officeOf } from "../ai-download";
import { renderOffice } from "@/core/engine/office";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

const MD = `Five taglines for **Crumb & Co**, a *Leeds* bakery. See [the brief](https://example.com/brief).

## The options

| # | Tagline |
|---|---|
| 1 | Good bread, good company. |
| 2 | Every crumb counts. |

## How to use them

- **Signage:** option 1
  - read from across the street
- Website: option 2

1. Pick one
2. Test it`;

async function setUp(o: { kind?: string; body?: string; svg?: string | null; office?: unknown } = {}) {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  const actor = await actorFor(p.id, co.id, "owner");
  const planId = uuidv7(), workId = uuidv7();
  await db().insertInto("studio_plans").values({ id: planId, company_id: co.id, person_id: p.id, objective: "Open a bakery", state: "draft", rows: JSON.stringify([]) }).execute();
  await db().insertInto("studio_ai_works").values({ id: workId, company_id: co.id, person_id: p.id, plan_id: planId, seq: 1, kind: o.kind ?? "text", title: "Crumb & Co: Taglines", body: o.body ?? MD, svg: o.svg ?? null,
    office: o.office === undefined ? null : JSON.stringify(o.office), state: "done", credits: 10, version: 1, finished_at: new Date() }).execute();
  return { actor, planId, workId, co };
}
/** The editor's document as the browser sends it, with the first paragraph's first word set bold. */
const bolden = (md: string) => {
  const d = JSON.parse(JSON.stringify(mdToEditor(md))) as { content: { type: string; content?: { text: string; marks?: unknown[] }[] }[] };
  const p = d.content.find((b) => b.type === "paragraph")!;
  p.content![0] = { ...p.content![0]!, marks: [{ type: "bold" }] };
  return d;
};
const credits = (companyId: string) => db().selectFrom("credit_ledger").select("delta").where("company_id", "=", companyId).execute();

describe("the markdown round-trip (owner 2026-12-05)", () => {
  it("keeps headings, bold, italic, links, nested and numbered lists, and tables locked in place", () => {
    const doc = EdDoc.parse(mdToEditor(MD));
    expect(editorToMd(doc, lockedSources(MD))).toBe(MD);
    expect(doc.content.filter((b) => b.type === "locked")).toEqual([{ type: "locked", attrs: { id: 0 } }]);
  });
  it("keeps a tab inside a line as a space the editor's schema accepts", () => {
    const md = "A\tline with\ta **bo\tld** tab\n\n- item\tone";
    expect(editorToMd(EdDoc.parse(mdToEditor(md)), [])).toBe("A line with a **bo ld** tab\n\n- item one");
  });
  it("keeps an interrupted numbered list's own numbers, so an untouched document is written back as it was", () => {
    const md = "1. A\n\nA paragraph between.\n\n2. B\n3. C\n\n- bullet\n\n5. E";
    expect(editorToMd(EdDoc.parse(mdToEditor(md)), lockedSources(md))).toBe(md);
  });
  it("shows a table's cells read-only, and code or quotes as kept parts", () => {
    const d = mdToEditor("Intro\n\n```js\nx()\n```\n\n> a quote\n\n| a | b |\n|---|---|\n| 1 | 2 |");
    expect(d.content.filter((b) => b.type === "locked").map((b) => b.attrs)).toMatchObject([{ id: 0, kind: "other", text: "```js\nx()\n```" }, { id: 1, kind: "other" }, { id: 2, kind: "table", rows: [["a", "b"], ["1", "2"]] }]);
  });
  it("refuses a document whose locked parts were removed or moved", () => {
    const doc = EdDoc.parse(mdToEditor(MD));
    expect(editorToMd({ ...doc, content: doc.content.filter((b) => b.type !== "locked") }, lockedSources(MD))).toBeNull();
  });
  it("makes Word and PowerPoint specs that render from the edited text", async () => {
    expect((await renderOffice("docx", docSpecOf("Taglines", MD))).ok).toBe(true);
    const deck = deckSpecOf("Taglines", MD, { title: "Crumb & Co", accent: "#aa5500" });
    expect(deck.slides.map((s) => s.title)).toEqual(["Taglines", "The options", "How to use them"]);
    expect(deck.slides[1]!.table).toEqual({ header: ["#", "Tagline"], rows: [["1", "Good bread, good company."], ["2", "Every crumb counts."]] });
    expect((await renderOffice("pptx", deck)).ok).toBe(true);
  });
});

describe("studio.editPiece (owner 2026-12-05)", () => {
  it("saves the edit as the next version, keeps the old one, and charges nothing", async () => {
    // @spec owner 2026-12-05: edit a document piece
    const s = await setUp();
    const out = await editPiece({ workId: s.workId, doc: bolden(MD) }, { actor: s.actor });
    expect(out).toMatchObject({ ok: true, says: "Saved as version 2." });
    const rows = await db().selectFrom("studio_ai_works").select(["id", "version", "body", "root_id", "credits"]).where("plan_id", "=", s.planId).orderBy("version").execute();
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ id: s.workId, version: 1, body: MD });
    expect(rows[1]).toMatchObject({ version: 2, root_id: s.workId, credits: 0 });
    expect(rows[1]!.body).toMatch(/^\*\*Five taglines for\*\* \*\*Crumb & Co\*\*, a \*Leeds\*/);
    expect(await credits(s.co.id)).toEqual([]);
    expect(await db().selectFrom("events").select("name").where("name", "=", "piece.edited").where("subject_id", "=", s.planId).execute()).toHaveLength(1);
  });
  it("remakes a Word file from the edited text", async () => {
    // @spec owner 2026-12-05: edit a document piece
    const s = await setUp({ office: { kind: "docx", spec: { title: "Old", blocks: [{ type: "paragraph", text: "old" }] } } });
    const out = await editPiece({ workId: s.workId, doc: bolden(MD) }, { actor: s.actor });
    const v2 = await db().selectFrom("studio_ai_works").select("office").where("id", "=", (out as { shows: { workId: string } }).shows.workId).executeTakeFirstOrThrow();
    const f = officeOf(v2.office)!;
    expect(f.kind).toBe("docx");
    expect(JSON.stringify(f.spec)).toContain("**Five taglines for** **Crumb & Co**");
  });
  it("refuses another company's piece", async () => {
    // @spec owner 2026-12-05: edit a document piece
    const s = await setUp();
    const other = await makePerson(); const co = await makeCompany(other.id);
    await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: other.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
    expect(await editPiece({ workId: s.workId, doc: bolden(MD) }, { actor: await actorFor(other.id, co.id, "owner") })).toMatchObject({ ok: false, code: "not-found" });
  });
  it("refuses a logo or a website", async () => {
    // @spec owner 2026-12-05: edit a document piece
    const logo = await setUp({ kind: "visual", svg: "<svg/>", body: "A guide" });
    expect(await editPiece({ workId: logo.workId, doc: bolden("A guide") }, { actor: logo.actor })).toMatchObject({ ok: false, code: "not-text" });
    const site = await setUp({ kind: "site", body: "A page" });
    expect(await editPiece({ workId: site.workId, doc: bolden("A page") }, { actor: site.actor })).toMatchObject({ ok: false, code: "not-text" });
  });
  it("rejects bad editor JSON: unknown nodes, script links, control characters", async () => {
    // @spec owner 2026-12-05: edit a document piece
    const s = await setUp();
    const bad = [
      { type: "doc", content: [{ type: "codeBlock", content: [{ type: "text", text: "x" }] }] },
      { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "x", marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }] }] }] },
      { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "a\u0007b" }] }] },
    ];
    for (const doc of bad) expect(await editPiece({ workId: s.workId, doc }, { actor: s.actor })).toMatchObject({ ok: false });
    expect(await db().selectFrom("studio_ai_works").select("id").where("plan_id", "=", s.planId).execute()).toHaveLength(1);
  });
  it("refuses a save that changed nothing, or moved a table", async () => {
    // @spec owner 2026-12-05: edit a document piece
    const s = await setUp();
    expect(await editPiece({ workId: s.workId, doc: mdToEditor(MD) }, { actor: s.actor })).toMatchObject({ ok: false, code: "unchanged" });
    const d = bolden(MD); d.content = d.content.filter((b) => b.type !== "locked");
    expect(await editPiece({ workId: s.workId, doc: d }, { actor: s.actor })).toMatchObject({ ok: false, code: "layout" });
  });
  it("refuses an edit made on a version that is no longer the newest, so two saves at once keep one", async () => {
    // @spec owner 2026-12-05: edit a document piece
    const s = await setUp();
    const both = await Promise.all([editPiece({ workId: s.workId, doc: bolden(MD) }, { actor: s.actor }), editPiece({ workId: s.workId, doc: bolden(MD) }, { actor: s.actor })]);
    expect(both.filter((r) => r.ok)).toHaveLength(1);
    expect(both.find((r) => !r.ok)).toMatchObject({ code: "stale", says: "A newer version of this piece was made since you opened it. Close the editor and edit again." });
    expect(await editPiece({ workId: s.workId, doc: bolden(MD) }, { actor: s.actor })).toMatchObject({ ok: false, code: "stale" });
    expect((await db().selectFrom("studio_ai_works").select("version").where("plan_id", "=", s.planId).orderBy("version").execute()).map((r) => r.version)).toEqual([1, 2]);
  });
  it("edits an older version when the save names the newest one the editor saw", async () => {
    // @spec owner 2026-12-05: edit a document piece
    const s = await setUp();
    const v2 = ((await editPiece({ workId: s.workId, doc: bolden(MD) }, { actor: s.actor })) as { shows: { workId: string } }).shows.workId;
    const d = bolden(MD); d.content.push({ type: "paragraph", content: [{ text: "From the first version." }] });
    (d.content.at(-1)!.content![0] as { type?: string }).type = "text";
    expect(await editPiece({ workId: s.workId, head: v2, doc: d }, { actor: s.actor })).toMatchObject({ ok: true, says: "Saved as version 3." });
    const v3 = await db().selectFrom("studio_ai_works").select(["from_id", "body"]).where("plan_id", "=", s.planId).where("version", "=", 3).executeTakeFirstOrThrow();
    expect(v3).toMatchObject({ from_id: s.workId, body: expect.stringContaining("From the first version.") });
  });
  it("refuses the save when the file to download cannot be rebuilt, and stores no version", async () => {
    // @spec owner 2026-12-05: edit a document piece
    const s = await setUp({ office: { kind: "xlsx", spec: { sheets: "not a workbook" } } });
    expect(await editPiece({ workId: s.workId, doc: bolden(MD) }, { actor: s.actor })).toMatchObject({ ok: false, code: "office" });
    expect(await db().selectFrom("studio_ai_works").select("id").where("plan_id", "=", s.planId).execute()).toHaveLength(1);
  });
  it("stops a company's saves at 120 an hour", async () => {
    // @spec owner 2026-12-05: edit a document piece
    const s = await setUp();
    for (let i = 0; i < 120; i++) expect(await editPiece({ workId: s.workId, doc: mdToEditor(MD) }, { actor: s.actor })).toMatchObject({ code: "unchanged" });
    expect(await editPiece({ workId: s.workId, doc: bolden(MD) }, { actor: s.actor })).toMatchObject({ ok: false, code: "rate-limited" });
  });
});
