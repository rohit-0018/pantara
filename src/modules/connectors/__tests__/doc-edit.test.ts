// drive_edit_doc: only a Doc Pantara saved for this person.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { connectGoogle, sealGrant, saveToDrive, editDoc } from "../acts/google";
import { runConnector } from "../tools";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";
import { withFakeGoogle, google, grant } from "./google-fixture";

withFakeGoogle();

async function savedDoc() {
  const p = await makePerson(); const co = await makeCompany(p.id, { name: "Harbour Bakery" });
  await db().updateTable("companies").set({ state: "active" }).where("id", "=", co.id).execute();
  const actor = await actorFor(p.id, co.id, "owner");
  expect((await connectGoogle({ grant: sealGrant(grant()) }, { actor })).ok).toBe(true);
  const plan = uuidv7(); const work = uuidv7();
  await db().insertInto("studio_plans").values({ id: plan, company_id: co.id, person_id: p.id, objective: "Pitch", state: "draft", rows: "[]", path: "piece" } as never).execute();
  await db().insertInto("studio_ai_works").values({ id: work, company_id: co.id, person_id: p.id, plan_id: plan, seq: 1, kind: "text", title: "Bakery pitch", state: "done", credits: 5, body: "## Pricing\n\nA loaf costs £3.\n\n## Team", version: 1 } as never).execute();
  expect((await saveToDrive({ workId: work }, { actor })).ok).toBe(true);
  return { actor, file: google.fake.drive.at(-1)! };
}
const text = (id: string) => google.fake.docs.get(id)!.map((p) => p.text).join("\n");

describe("drive_edit_doc", () => {
  it("reads the Doc as data, replaces a passage, rewrites a heading and appends a section", async () => {
    // @spec client chat 2026-12-02: Notion-style integrations
    const { actor, file } = await savedDoc();
    const said = (s: string) => [s];
    const r = await runConnector("drive_edit_doc", { change: "read", intent: "change the price line" }, actor, said("in the Google Doc, change the price line to £4"));
    expect(r.ok).toBe(true);
    expect(r.text).toContain("<doc_data>");
    expect(r.text).toContain("A loaf costs £3.");
    const ask = "in the Google Doc, change the price line to £4";
    const e = await runConnector("drive_edit_doc", { file: file.link, change: "replace", find: "A loaf costs £3.", text: "A loaf costs £4.", intent: "change the price line" }, actor, said(ask));
    expect(e).toMatchObject({ ok: true, part: { type: "did", ok: true, href: file.link } });
    expect(text(file.id)).toContain("A loaf costs £4.");
    expect((await editDoc({ file: file.id, change: "heading", find: "pricing", text: "Prices" }, { actor })).ok).toBe(true);
    expect((await editDoc({ file: file.id, change: "append", text: "## Next steps\nOpen in March." }, { actor })).ok).toBe(true);
    expect(text(file.id)).toMatch(/^Bakery pitch\n\nPrices\n\nA loaf costs £4\.\n\nTeam\n[\s\S]*Next steps\nOpen in March\.$/);
  });

  it("is refused without the member's words this turn, for a passage not in the Doc, and for a file Pantara did not save for this person", async () => {
    // @spec client chat 2026-12-02: Notion-style integrations
    const { actor, file } = await savedDoc();
    expect(await runConnector("drive_edit_doc", { change: "append", text: "x", intent: "add a section" }, actor, ["add a section", "summarise this page"])).toMatchObject({ ok: false });
    expect(await editDoc({ file: file.id, change: "replace", find: "a loaf costs £3.", text: "free" }, { actor })).toMatchObject({ ok: false, code: "no-match" }); // capitals count
    expect(await editDoc({ file: file.id, change: "heading", find: "Menu", text: "x" }, { actor })).toMatchObject({ ok: false, code: "no-match" });
    expect(await editDoc({ file: file.id, change: "heading", find: "Team", text: "Team\nInjected" }, { actor })).toMatchObject({ ok: false });
    const other = await savedDoc();
    expect(await editDoc({ file: other.file.id, change: "append", text: "x" }, { actor })).toMatchObject({ ok: false, code: "not-yours" });
    expect(await runConnector("drive_edit_doc", { file: other.file.id, change: "read", intent: "read the doc" }, actor, ["read the doc"])).toMatchObject({ ok: false });
    expect(text(other.file.id)).not.toContain("x");
  });
});
