// "Build my export" (client call 2026-10-19, item 20): the file holds every column that names the person, or says why not, and only they can
// download it, for the days the page promises.
import { describe, it, expect } from "vitest";
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { fileForViewer } from "@/core/files";
import { EXPORTED, NOT_EXPORTED, EXPORT_DAYS } from "../export-contents";
import { enqueue, runOnce } from "@/core/jobs";
import { readStored } from "@/core/files";
import "../jobs";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

describe("the export's contents", () => {
  it("covers every column in the schema that names a person, or says why it is left out", async () => {
    const cols = await sql<{ c: string }>`select c.table_name || '.' || c.column_name as c from information_schema.columns c
      join information_schema.tables t using (table_schema, table_name)
      where c.table_schema = 'public' and t.table_type = 'BASE TABLE' and c.column_name like '%person_id'`.execute(db());
    const covered = new Set([...EXPORTED.map((p) => `${p.table}.${p.col}`), ...Object.keys(NOT_EXPORTED)]);
    expect(cols.rows.map((r) => r.c).filter((c) => !covered.has(c))).toEqual([]);
    // and nothing listed that is not in the schema (a renamed column would otherwise read as covered)
    const real = new Set([...cols.rows.map((r) => r.c), "persons.id"]);
    expect([...covered].filter((c) => !real.has(c))).toEqual([]);
  });

  it("is downloaded only by its person, not their company or Pantara staff, and not after the days it was promised", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id);
    const colleague = await makePerson();
    await db().insertInto("memberships").values({ id: uuidv7(), person_id: colleague.id, company_id: co.id, role: "owner" }).execute();
    const staff = await makePerson({ operator: true });
    const id = uuidv7();
    await db().insertInto("files").values({ id, owner_person_id: p.id, owner_company_id: null, kind: "export", mime: "application/json", bytes: 2, sha256: "x", storage_key: `exports/${p.id}/x.json`, scan_result: "clean", sealed: true }).execute();
    expect(await fileForViewer(id, await actorFor(p.id, co.id))).not.toBeNull();
    expect(await fileForViewer(id, await actorFor(colleague.id, co.id))).toBeNull();
    expect(await fileForViewer(id, await actorFor(staff.id))).toBeNull();
    expect(await fileForViewer(id, null)).toBeNull();
    await db().updateTable("files").set({ created_at: new Date(Date.now() - (EXPORT_DAYS * 86_400_000 + 60_000)) }).where("id", "=", id).execute();
    expect(await fileForViewer(id, await actorFor(p.id, co.id))).toBeNull();
  });

  it("lists what Pantara learned for the business apart from the lines that came from the person (QA 18 Dec E-OUT6)", async () => {
    // @spec client call 2026-10-19 item 20 · the file says what each part is
    const p = await makePerson(); const co = await makeCompany(p.id);
    await db().insertInto("business_notes").values([
      { id: uuidv7(), company_id: co.id, kind: "fact", body: "We sell coffee beans", source: "owner", person_id: p.id },
      { id: uuidv7(), company_id: co.id, kind: "fact", body: "Website work moved the result up", source: "plan", person_id: p.id },
    ]).execute();
    const exportId = uuidv7();
    await db().insertInto("data_exports").values({ id: exportId, person_id: p.id }).execute();
    await enqueue("accounts.export", { exportId, personId: p.id });
    await runOnce(120_000, "test");
    const ex = await db().selectFrom("data_exports as e").innerJoin("files as f", "f.id", "e.file_id").select(["f.storage_key", "f.sealed"]).where("e.id", "=", exportId).executeTakeFirstOrThrow();
    const file = JSON.parse((await readStored(ex)).toString()) as { tables: Record<string, { body: string }[]>; readme: { parts: Record<string, string> } };
    expect(file.tables.business_notes!.map((n) => n.body)).toEqual(["We sell coffee beans"]);
    expect(file.tables.business_notes_learned!.map((n) => n.body)).toEqual(["Website work moved the result up"]);
    expect(file.readme.parts.business_notes_learned).toBe("Lines Pantara learned for your business");
  });
});
