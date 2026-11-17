// The tiles' daily charts count UTC days whatever zone the database session is in (review 2026-11-17).
import { describe, it, expect, beforeAll } from "vitest";
import postgres from "postgres";
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { env } from "@/core/env";
import { overviewOf } from "../overview";
import { makeCompany, makePerson } from "../../../../tests/setup/helpers";

beforeAll(async () => { // every pooled connection opens 12 hours behind UTC
  const admin = postgres(env().DATABASE_URL, { max: 1, onnotice: () => {} });
  await admin.unsafe(`alter database ${env().DATABASE_URL.split("/").pop()} set timezone = 'Etc/GMT+12'`);
  await admin.end();
});

describe("Your Pantara's daily series", () => {
  it("puts a view made just after UTC midnight today in today's slot", async () => {
    expect((await sql<{ tz: string }>`select current_setting('timezone') as tz`.execute(db())).rows[0]!.tz).toBe("Etc/GMT+12");
    const p = await makePerson(); const co = await makeCompany(p.id);
    const q = await makePerson(); const them = await makeCompany(q.id);
    const at = new Date(); at.setUTCHours(0, 1, 0, 0);
    await db().insertInto("record_views").values({ company_id: co.id, viewer_kind: "member", viewer_person_id: q.id, viewer_company_id: them.id, at } as never).execute();
    const { daily } = await overviewOf(co.id, p.id);
    expect([daily.views.at(-2), daily.views.at(-1)]).toEqual([0, 1]);
  });
});
