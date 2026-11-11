// A project's documents (client call 2026-11-07, 16:18 and 16:50): kept sealed, opened only by the project's own company, read once (a text
// file as it is, a PDF by the model for its credit price, nothing charged when it cannot be read), and given to the project's Studio
// conversation through studio_project.
import { describe, it, expect, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { runOnce } from "@/core/jobs";
import { fileForViewer, readStored } from "@/core/files";
import { setEngineForTests, creditPrice, type DecisionEngine } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { callTool } from "@/modules/agent/catalogue";
import "../events";
import "../jobs";
import { create } from "../acts/project";
import { addDocument, removeDocument, PROJECT_DOCS } from "../acts/documents";
import { projectDocuments, documentsForModel } from "../document-queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
const text = (s: string) => Buffer.from(s, "utf8");
const PDF = Buffer.from("%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n", "latin1");
const reader = (answer: string): DecisionEngine => ({ ...rulesEngine, name: "claude", async converse(req) { expect(req.documents?.[0]?.kind).toBe("pdf"); return { outcome: "answered", text: answer, usage: { inputTokens: 100, outputTokens: 20, model: "test" } }; } });
const spent = (companyId: string) => db().selectFrom("credit_ledger").select(["delta", "reason"]).where("company_id", "=", companyId).where("reason", "like", "%answer_doc%").orderBy("at").execute();
afterEach(() => setEngineForTests(null));

describe("a project's documents", () => {
  it("keeps a text file sealed, reads it as it is, and gives its facts to the project's Studio conversation", async () => {
    const me = await company();
    const pr = shows(await create({ title: "Open a second cafe", jobIds: [] }, { actor: me.actor }));
    const added = shows(await addDocument({ projectId: pr.id, name: "plan.md", file: text("Cafe in Hackney, 8 staff, £42k a month in sales.") }, { actor: me.actor }));
    const row = await db().selectFrom("project_documents as d").innerJoin("files as f", "f.id", "d.file_id").select(["d.state", "f.sealed", "f.kind", "f.mime", "f.storage_key", "f.id as file_id"]).where("d.id", "=", added.documentId).executeTakeFirstOrThrow();
    expect(row).toMatchObject({ state: "reading", sealed: true, kind: "project_document", mime: "text/plain" });
    expect((await readStored({ storage_key: row.storage_key, sealed: true })).toString()).toContain("Hackney");
    await runOnce(10_000, "t");
    expect((await projectDocuments(pr.id))[0]).toMatchObject({ name: "plan.md", state: "read", credits: 0 });
    expect(await documentsForModel(me.co.id, pr.id)).toEqual([{ name: "plan.md", read: true, facts: "Cafe in Hackney, 8 staff, £42k a month in sales." }]);
    const c = await callTool("studio_project", {}, { actor: me.actor, threadId: uuidv7(), projectId: pr.id, memberSaid: [] });
    expect(c.kind).toBe("read");
    expect(JSON.parse((c as { result: { text: string } }).result.text).documents).toEqual([{ name: "plan.md", facts: "Cafe in Hackney, 8 staff, £42k a month in sales." }]);
  });

  it("is opened by the project's company only: another company can neither add to it, open the file nor read its facts", async () => {
    const me = await company(); const them = await company();
    const pr = shows(await create({ title: "Mining company", jobIds: [] }, { actor: me.actor }));
    const added = shows(await addDocument({ projectId: pr.id, name: "notes.txt", file: text("Licence in Ontario") }, { actor: me.actor }));
    const fileId = (await db().selectFrom("project_documents").select("file_id").where("id", "=", added.documentId).executeTakeFirstOrThrow()).file_id;
    expect(await fileForViewer(fileId, me.actor)).not.toBeNull();
    expect(await fileForViewer(fileId, them.actor)).toBeNull();
    expect(await fileForViewer(fileId, null)).toBeNull();
    const theirs = await addDocument({ projectId: pr.id, name: "x.txt", file: text("hi there") }, { actor: them.actor });
    expect(theirs.ok).toBe(false);
    await runOnce(10_000, "t");
    expect(await documentsForModel(them.co.id, pr.id)).toEqual([]);
    expect((await removeDocument({ documentId: added.documentId }, { actor: them.actor })).ok).toBe(false);
  });

  it("reads a PDF with the model for its price, and charges nothing when the PDF cannot be read or no model is connected", async () => {
    const me = await company();
    const price = await creditPrice(db(), "answer_doc");
    const pr = shows(await create({ title: "Raise for the cafe", jobIds: [] }, { actor: me.actor }));
    setEngineForTests(reader("Two sites in London; rent £6,000 a month."));
    const a = shows(await addDocument({ projectId: pr.id, name: "deck.pdf", file: PDF }, { actor: me.actor }));
    await runOnce(10_000, "t");
    const [read] = await projectDocuments(pr.id);
    expect(read).toMatchObject({ id: a.documentId, kind: "pdf", state: "read", credits: price });
    expect((await documentsForModel(me.co.id, pr.id))[0]).toMatchObject({ read: true, facts: "Two sites in London; rent £6,000 a month." });

    setEngineForTests(reader("UNREADABLE"));
    const b = shows(await addDocument({ projectId: pr.id, name: "scan.pdf", file: PDF }, { actor: me.actor }));
    await runOnce(10_000, "t");
    expect((await projectDocuments(pr.id)).find((d) => d.id === b.documentId)).toMatchObject({ state: "unread", credits: 0 });

    setEngineForTests({ ...rulesEngine, converse: undefined });
    const c = shows(await addDocument({ projectId: pr.id, name: "offline.pdf", file: PDF }, { actor: me.actor }));
    await runOnce(10_000, "t");
    expect((await projectDocuments(pr.id)).find((d) => d.id === c.documentId)).toMatchObject({ state: "unread", credits: 0 });
    // one charge for the read PDF; the unreadable one paid and was given back
    const net = (await spent(me.co.id)).reduce((s, r) => s + r.delta, 0);
    expect(net).toBe(-price);
  });

  it("refuses a file that is neither PDF nor text, and an eleventh document; removing one deletes its file", async () => {
    const me = await company();
    const pr = shows(await create({ title: "Shop fit-out", jobIds: [] }, { actor: me.actor }));
    const bin = await addDocument({ projectId: pr.id, name: "a.txt", file: Buffer.from([0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b, 0x0c, 0x0d]) }, { actor: me.actor });
    expect(bin.ok).toBe(false);
    const ids: string[] = [];
    for (let i = 0; i < PROJECT_DOCS; i++) ids.push(shows(await addDocument({ projectId: pr.id, name: `n${i}.txt`, file: text(`note ${i}`) }, { actor: me.actor })).documentId);
    const over = await addDocument({ projectId: pr.id, name: "more.txt", file: text("one more") }, { actor: me.actor });
    expect(over.ok).toBe(false);
    const fileId = (await db().selectFrom("project_documents").select("file_id").where("id", "=", ids[0]!).executeTakeFirstOrThrow()).file_id;
    shows(await removeDocument({ documentId: ids[0]! }, { actor: me.actor }));
    expect(await db().selectFrom("files").select("id").where("id", "=", fileId).executeTakeFirst()).toBeUndefined();
    expect(await projectDocuments(pr.id)).toHaveLength(PROJECT_DOCS - 1);
  });
});
