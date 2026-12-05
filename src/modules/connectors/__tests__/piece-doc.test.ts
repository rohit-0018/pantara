// @spec owner 2026-12-05: one download menu, edit a document piece; its Google Doc copy kept in step
import { describe, it, expect, vi } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import type { Actor } from "@/core/session";
import { connectGoogle, sealGrant, saveToDrive } from "../acts/google";
import { mdToEditor } from "@/modules/studio/piece-text";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";
import { withFakeGoogle, google, grant } from "./google-fixture";

const as: { actor: Actor | null } = { actor: null };
vi.mock("@/core/session", async (orig) => ({ ...(await orig<typeof import("@/core/session")>()), viewer: async () => as.actor }));
const fails = { copy: false };
vi.mock("../queries", async (orig) => { const q = await orig<typeof import("../queries")>(); return { ...q, docCopyOf: async (...a: Parameters<typeof q.docCopyOf>) => { if (fails.copy) throw new Error("database gone"); return q.docCopyOf(...a); } }; });
const { editPieceAction, pieceDocCopyAction } = await import("@/app/_actions/piece-edit");

withFakeGoogle();
const MD = "A loaf costs £3.\n\n## Prices\n\n- Rye\n- Spelt";

async function piece() {
  const p = await makePerson(); const co = await makeCompany(p.id, { name: "Harbour Bakery" });
  await db().updateTable("companies").set({ state: "active" }).where("id", "=", co.id).execute();
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  const actor = await actorFor(p.id, co.id, "owner"); as.actor = actor;
  expect((await connectGoogle({ grant: sealGrant(grant()) }, { actor })).ok).toBe(true);
  const plan = uuidv7(), work = uuidv7();
  await db().insertInto("studio_plans").values({ id: plan, company_id: co.id, person_id: p.id, objective: "Pitch", state: "draft", rows: "[]", path: "piece" } as never).execute();
  await db().insertInto("studio_ai_works").values({ id: work, company_id: co.id, person_id: p.id, plan_id: plan, seq: 1, kind: "text", title: "Bakery pitch", state: "done", credits: 5, body: MD, version: 1, finished_at: new Date() } as never).execute();
  expect((await saveToDrive({ workId: work }, { actor })).ok).toBe(true);
  return { work, plan, file: google.fake.drive.at(-1)! };
}
const edited = () => { const d = mdToEditor(MD.replace("£3", "£4")); return JSON.stringify(d); };
const versions = (plan: string) => db().selectFrom("studio_ai_works").select(["version", "body"]).where("plan_id", "=", plan).orderBy("version").execute();

describe("a document piece's Google Doc copy (owner 2026-12-05)", () => {
  it("finds the copy with its revision, and writes the edit to it after the new version", async () => {
    // @spec owner 2026-12-05: a piece's Google Doc copy kept in step
    const s = await piece();
    const c = await pieceDocCopyAction(s.work);
    expect(c).toMatchObject({ name: s.file.name, revision: expect.any(String) });
    const out = await editPieceAction(s.work, edited(), c!.revision);
    expect(out).toMatchObject({ ok: true, shows: { version: 2, drive: { ok: true, says: "The Google Doc in your Drive is updated too.", link: expect.stringContaining(s.file.id) } } });
    expect((await versions(s.plan)).map((v) => v.version)).toEqual([1, 2]);
    expect(google.fake.writes).toHaveLength(1);
    expect(JSON.stringify(google.fake.writes[0])).toContain("£4");
    expect(JSON.stringify(google.fake.writes[0])).toContain('"namedStyleType":"HEADING_1"');
    expect(JSON.stringify(google.fake.writes[0])).not.toContain('"namedStyleType":"TITLE"');
  });
  it("keeps a Title on a Doc that opens with one, as a Doc made from a Word file does", async () => {
    // @spec owner 2026-12-05: a piece's Google Doc copy kept in step
    const s = await piece();
    const was = (await google.fake.docForEdit("", s.file.id))!.pieces;
    google.fake.rich.set(s.file.id, was.flatMap((b, i) => ("style" in b ? [{ ...b, style: i === 0 ? ("title" as const) : b.style }] : [])));
    const c = await pieceDocCopyAction(s.work);
    expect(await editPieceAction(s.work, edited(), c!.revision)).toMatchObject({ ok: true, shows: { drive: { ok: true } } });
    expect(JSON.stringify(google.fake.writes[0])).toContain('"namedStyleType":"TITLE"');
  });
  it("keeps the new version and says so plainly when the Doc changed in Google meanwhile", async () => {
    // @spec owner 2026-12-05: a piece's Google Doc copy kept in step
    const s = await piece();
    const c = await pieceDocCopyAction(s.work);
    const out = await editPieceAction(s.work, edited(), `${c!.revision}-stale`);
    expect(out).toMatchObject({ ok: true, says: "Saved as version 2.", shows: { drive: { ok: false, says: "The Google Doc was not updated: Someone changed this Doc in Google meanwhile. Reload it and edit again." } } });
    expect((await versions(s.plan)).at(-1)!.body).toContain("£4");
    expect(google.fake.writes).toHaveLength(0);
  });
  it("says the version is saved when the Doc step fails on Pantara's side, never that nothing saved", async () => {
    // @spec owner 2026-12-05: a piece's Google Doc copy kept in step
    const s = await piece();
    const c = await pieceDocCopyAction(s.work);
    fails.copy = true;
    const out = await editPieceAction(s.work, edited(), c!.revision).finally(() => { fails.copy = false; });
    expect(out).toMatchObject({ ok: true, says: "Saved as version 2.", shows: { drive: { ok: false, says: expect.stringContaining("Your version is saved"), link: "" } } });
    expect((await versions(s.plan)).map((v) => v.version)).toEqual([1, 2]);
    expect(google.fake.writes).toHaveLength(0);
  });
  it("leaves the Doc alone when the member unticks it, and has no copy for another person's piece", async () => {
    // @spec owner 2026-12-05: a piece's Google Doc copy kept in step
    const s = await piece();
    expect(await editPieceAction(s.work, edited(), null)).not.toHaveProperty("shows.drive");
    expect(google.fake.writes).toHaveLength(0);
    as.actor = await actorFor((await makePerson()).id, (await makeCompany((await makePerson()).id)).id, "owner");
    expect(await pieceDocCopyAction(s.work)).toBeNull();
  });
});
