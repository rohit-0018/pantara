// Documents for a check (client call 2026-10-19, items 21–22; 0048): sealed at rest, opened only by the person who attached them and by
// Pantara's reviewers, taken only while the check is under review, and removable.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { storage } from "@/core/ports/storage";
import { fileForViewer, readStored } from "@/core/files";
import { sealBytes, openBytes } from "@/core/secret";
import { startCheck } from "../acts/start";
import { recordResult } from "../acts/record";
import { attachDocument, removeDocument, MAX_CHECK_DOCUMENTS } from "../acts/documents";
import { documentsOf } from "../queries";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

const PDF = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.from("passport scan, page 1, name and number"), Buffer.alloc(64, 2)]);

async function started(kind: "person" | "entity" = "person") {
  const me = await makePerson(); const co = await makeCompany(me.id);
  const actor = await actorFor(me.id, co.id, "owner");
  const s = await startCheck({ kind }, { actor });
  if (!s.ok) throw new Error(JSON.stringify(s));
  return { me, co, actor, checkId: (s.shows as { checkId: string }).checkId };
}

describe("sealBytes", () => {
  it("round-trips, and refuses a file that was not sealed or was changed", () => {
    const sealed = sealBytes(PDF);
    expect(sealed.includes(Buffer.from("passport"))).toBe(false);
    expect(openBytes(sealed).equals(PDF)).toBe(true);
    expect(() => openBytes(PDF)).toThrow();
    const bent = Buffer.from(sealed); bent.writeUInt8(bent.readUInt8(bent.length - 1) ^ 1, bent.length - 1);
    expect(() => openBytes(bent)).toThrow();
  });
});

describe("verification.attachDocument", () => {
  it("stores the document sealed, and serves it to its owner and a reviewer only", async () => {
    const { me, co, actor, checkId } = await started();
    const out = await attachDocument({ checkId, label: "Passport", file: PDF }, { actor });
    expect(out).toMatchObject({ ok: true, says: expect.stringMatching(/encrypted/) });
    const [doc] = await documentsOf([checkId]);
    expect(doc).toMatchObject({ label: "Passport", mime: "application/pdf", added_by: me.id });
    const file = await db().selectFrom("files").selectAll().where("id", "=", doc!.file_id).executeTakeFirstOrThrow();
    expect(file).toMatchObject({ kind: "check_document", sealed: true, owner_person_id: me.id, owner_company_id: null });
    const onDisk = await storage().get(file.storage_key);
    expect(onDisk.includes(Buffer.from("passport scan"))).toBe(false); // a copy of the disk reads nothing
    expect((await readStored(file)).equals(PDF)).toBe(true);

    expect(await fileForViewer(file.id, actor)).not.toBeNull();
    const reviewer = await makePerson({ operator: true });
    expect(await fileForViewer(file.id, await actorFor(reviewer.id))).not.toBeNull();
    const colleague = await makePerson();
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: colleague.id, company_id: co.id, role: "manager" }).execute();
    expect(await fileForViewer(file.id, await actorFor(colleague.id, co.id, "manager"))).toBeNull(); // not even a manager of the same company
    expect(await fileForViewer(file.id, await actorFor((await makePerson()).id))).toBeNull();
    expect(await fileForViewer(file.id, null)).toBeNull();
  });

  it("takes documents only for your own check while it is under review, of an allowed type, up to the cap", async () => {
    const { actor, checkId } = await started();
    const stranger = await actorFor((await makePerson()).id);
    expect(await attachDocument({ checkId, label: "Passport", file: PDF }, { actor: stranger })).toMatchObject({ ok: false, code: "not-found" });
    expect(await attachDocument({ checkId, label: "Notes", file: Buffer.from("just some text, not a document") }, { actor })).toMatchObject({ ok: false });
    expect(await attachDocument({ checkId, label: "", file: PDF }, { actor })).toMatchObject({ ok: false });
    for (let i = 0; i < MAX_CHECK_DOCUMENTS; i++) expect((await attachDocument({ checkId, label: `Page ${i + 1}`, file: PDF }, { actor })).ok).toBe(true);
    expect(await attachDocument({ checkId, label: "One more", file: PDF }, { actor })).toMatchObject({ ok: false, code: "too-many" });

    const reviewer = await makePerson({ operator: true });
    expect((await recordResult({ checkId, result: "passed" }, { actor: await actorFor(reviewer.id) })).ok).toBe(true);
    const [first] = await documentsOf([checkId]);
    expect(await removeDocument({ documentId: first!.id }, { actor })).toMatchObject({ ok: false, code: "not-open" }); // decided: kept as it was
  });

  it("removes a document and its file while the check is under review; only its owner can", async () => {
    const { actor, checkId } = await started();
    await attachDocument({ checkId, label: "Driving licence", file: PDF }, { actor });
    const [doc] = await documentsOf([checkId]);
    const file = await db().selectFrom("files").select(["id", "storage_key"]).where("id", "=", doc!.file_id).executeTakeFirstOrThrow();
    expect(await removeDocument({ documentId: doc!.id }, { actor: await actorFor((await makePerson()).id) })).toMatchObject({ ok: false, code: "not-found" });
    expect(await removeDocument({ documentId: doc!.id }, { actor })).toMatchObject({ ok: true });
    expect(await documentsOf([checkId])).toEqual([]);
    expect(await db().selectFrom("files").select("id").where("id", "=", file.id).executeTakeFirst()).toBeUndefined();
    await expect(storage().get(file.storage_key)).rejects.toThrow();
  });

  it("lets a company's editor attach to its company check, and not a viewer", async () => {
    const { co, actor, checkId } = await started("entity");
    expect((await attachDocument({ checkId, label: "Certificate of incorporation", file: PDF }, { actor })).ok).toBe(true);
    const viewer = await makePerson();
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: viewer.id, company_id: co.id, role: "viewer" }).execute();
    expect((await attachDocument({ checkId, label: "Board letter", file: PDF }, { actor: await actorFor(viewer.id, co.id, "viewer") })).ok).toBe(false);
  });
});
