// "Build my export" (client call 2026-10-19, item 20): the file holds every column that names the person, or says why not, and only they can
// download it, for the days the page promises.
import { describe, it, expect } from "vitest";
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { fileForViewer } from "@/core/files";
import { EXPORTED, NOT_EXPORTED, EXPORT_DAYS } from "../export-contents";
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
});
