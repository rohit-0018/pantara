// A raise's documents (Capital Tab; 0116): the raiser attaches and replaces them; checked investors whose plan reads the raise open them,
// nobody else; the card counts how many of the three needed it has.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { fileForViewer } from "@/core/files";
import { post } from "../acts/post";
import { attachRaiseDocument, removeRaiseDocument } from "../acts/raise-docs";
import { raiseDocumentsOf } from "../queries";
import { cardFacts } from "../market-queries";
import { actorFor, makeCompany, makePerson, shows, passInvestorCheck, passRaiserCheck } from "../../../../tests/setup/helpers";

const PDF = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(64, 2)]);
async function company(plan?: "house") { const p = await makePerson(); const co = await makeCompany(p.id, plan ? { plan } : {}); return { p, co, actor: await actorFor(p.id, co.id, "owner") }; }

describe("raise documents", () => {
  it("attached and replaced by the raiser, opened by a checked investor, not by others; counted on the card", async () => {
    // @spec docs/Pantara-Capital-Tab.pdf · full view: documents; document completeness on the card
    await db().insertInto("fields").values({ id: "CP", name: "Capital", hue_solid: "#7c3aed", hue_room: "#ede9fe", hue_deep: "#4c1d95", position: 9 }).onConflict((oc) => oc.doNothing()).execute();
    const raiser = await company("house"); await passRaiserCheck(raiser.co.id);
    const { jobId } = shows(await post({ title: "Seed round", description: "", fieldId: "CP", price: "2000000", currency: "GBP", deadline: new Date(Date.now() + 30 * 86400_000), criteria: [{ text: "Closed" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: raiser.actor })) as { jobId: string };
    shows(await attachRaiseDocument({ jobId, kind: "pitch", title: "Seed deck", file: PDF }, { actor: raiser.actor }));
    expect(await attachRaiseDocument({ jobId, kind: "pitch", title: "Seed deck v2", file: PDF }, { actor: raiser.actor })).toMatchObject({ ok: true, says: expect.stringMatching(/replaced/) });
    shows(await attachRaiseDocument({ jobId, kind: "financials", title: "2026 accounts", file: PDF }, { actor: raiser.actor }));
    const docs = await raiseDocumentsOf(jobId);
    expect(docs.map((d) => [d.kind, d.title])).toEqual([["pitch", "Seed deck v2"], ["financials", "2026 accounts"]]);
    const pro = await company(); await passInvestorCheck(pro.co.id, "investor_pro");
    const stranger = await company();
    expect(await fileForViewer(docs[0]!.fileId, pro.actor)).not.toBeNull();
    expect(await fileForViewer(docs[0]!.fileId, stranger.actor)).toBeNull();
    expect(await fileForViewer(docs[0]!.fileId, raiser.actor)).not.toBeNull();
    expect((await cardFacts([jobId], pro.actor)).docs.get(jobId)).toBe(2);
    expect(await attachRaiseDocument({ jobId, kind: "cap_table", title: "Cap table", file: PDF }, { actor: stranger.actor })).toMatchObject({ ok: false, code: "not-found" });
    shows(await removeRaiseDocument({ documentId: docs[1]!.id }, { actor: raiser.actor }));
    expect((await raiseDocumentsOf(jobId)).map((d) => d.kind)).toEqual(["pitch"]);
  });
});
