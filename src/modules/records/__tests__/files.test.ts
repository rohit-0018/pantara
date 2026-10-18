import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { fileForViewer, fileCachePolicy, fileCaching } from "@/core/files";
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

  it("a logo anybody may see is kept a day; one some may not see is asked about every time; a document is never kept (25 F-18)", async () => {
    const op = await makePerson(); const co = await makeCompany(op.id);
    const logo = await image(co.id, "logo"); const photo = await image(co.id, "photo");
    const row = async (id: string) => (await db().selectFrom("files").select(["kind", "owner_company_id"]).where("id", "=", id).executeTakeFirstOrThrow());
    expect(await fileCachePolicy(await row(logo))).toBe("shared");
    await db().insertInto("record_visibility").values({ company_id: co.id, field: "photo", audience: "members" }).execute();
    expect(await fileCachePolicy(await row(photo))).toBe("gated");
    expect(await fileCachePolicy({ kind: "document", owner_company_id: co.id })).toBe("none");
    expect(await fileCachePolicy({ kind: "attachment", owner_company_id: null })).toBe("none");
    expect(await fileCachePolicy({ kind: "photo", owner_company_id: null })).toBe("shared");

    // the headers follow the policy; the browser's copy is "not modified" only for a kept kind (the route asks fileForViewer first)
    // a public logo is kept an hour, not a day and not immutable, so one made members-only stops within the hour (28 K-8)
    expect(fileCaching("shared", logo, null)).toEqual({ notModified: false, headers: { "cache-control": "private, max-age=3600, must-revalidate", etag: `"${logo}"` } });
    expect(fileCaching("shared", logo, `W/"${logo}"`).notModified).toBe(true);
    expect(fileCaching("gated", photo, `"${photo}"`)).toEqual({ notModified: true, headers: { "cache-control": "private, no-cache", etag: `"${photo}"` } });
    expect(fileCaching("gated", photo, `"${logo}"`).notModified).toBe(false);
    expect(fileCaching("none", logo, `"${logo}"`)).toEqual({ notModified: false, headers: { "cache-control": "private, no-store" } });
  });
});
