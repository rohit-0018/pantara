import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { fileForViewer } from "@/core/files";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

async function image(companyId: string, kind: "logo" | "photo") {
  const id = uuidv7();
  await db().insertInto("files").values({ id, owner_company_id: companyId, kind, mime: "image/png", bytes: 10, sha256: id.replace(/-/g, "").padEnd(64, "0"), storage_key: `t/${id}`, scan_result: "clean", scanned_at: new Date() }).execute();
  await db().updateTable("companies").set(kind === "logo" ? { logo_file_id: id } : { photo_file_id: id }).where("id", "=", companyId).execute();
  return id;
}

describe("a record's logo and photo files", () => {
  it("follow the record's visibility at their /f/ address: hidden from those the company hid them from, served to the rest (P1-4)", async () => {
    const op = await makePerson(); const co = await makeCompany(op.id); const owner = await actorFor(op.id, co.id, "owner");
    const sp = await makePerson(); const other = await makeCompany(sp.id); const member = await actorFor(sp.id, other.id, "owner");
    const logo = await image(co.id, "logo"); const photo = await image(co.id, "photo");
    expect((await fileForViewer(logo, null))?.id).toBe(logo); // default public
    expect((await fileForViewer(photo, member))?.id).toBe(photo);
    await db().insertInto("record_visibility").values([{ company_id: co.id, field: "logo", audience: "members" }, { company_id: co.id, field: "photo", audience: "counterparties" }]).execute();
    expect(await fileForViewer(logo, null)).toBeNull(); // a stranger with a copied link
    expect((await fileForViewer(logo, member))?.id).toBe(logo);
    expect(await fileForViewer(photo, member)).toBeNull(); // members, but not a counterparty
    expect((await fileForViewer(photo, owner))?.id).toBe(photo); // the company itself
    const operator = await actorFor((await makePerson({ operator: true })).id);
    expect((await fileForViewer(photo, operator))?.id).toBe(photo);
  });
});
