// A model call metered from inside an act's transaction never waits on the pool that transaction holds (4 parallel makes froze :3000, 2026-11-26).
import { it, expect } from "vitest";
import { sql } from "kysely";
import { db, tx } from "@/core/db/client";
import { metered } from "@/core/ports/engine";
import { makeCompany, makePerson } from "../../../../tests/setup/helpers";

it("eight metered calls, each inside a transaction of its own, all finish on a pool of five", async () => {
  const p = await makePerson(); const co = await makeCompany(p.id, { name: "Co" });
  await db().insertInto("credit_prices").values({ kind: "answer", credits: 0 }).onConflict((oc) => oc.doNothing()).execute();
  const one = () => tx(async (t) => {
    await sql`select pg_sleep(0.3)`.execute(t);
    return (await metered({ companyId: co.id, personId: p.id }, "answer", {}, async () => ({ outcome: "answered" as const }))).result.outcome;
  });
  expect(await Promise.all(Array.from({ length: 8 }, one))).toEqual(Array(8).fill("answered"));
}, 20_000);
