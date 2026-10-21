// Home's dial says where the score has been over 90 days, from score_history; one value, or none, says nothing.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { recordSummary } from "../queries";
import { makeCompany, makePerson } from "../../../../tests/setup/helpers";

describe("the score's range", () => {
  it("is the low and high of the last 90 days, the score now included; older history is not", async () => {
    const co = await makeCompany((await makePerson()).id);
    expect((await recordSummary(co.id)).range).toBeNull();
    await db().updateTable("companies").set({ score: 44 }).where("id", "=", co.id).execute();
    const at = (days: number) => new Date(Date.now() - days * 86_400_000);
    await db().insertInto("score_history").values([{ id: uuidv7(), company_id: co.id, score: 38, at: at(10) }, { id: uuidv7(), company_id: co.id, score: 12, at: at(200) }]).execute();
    expect((await recordSummary(co.id)).range).toEqual({ lo: 38, hi: 44 });
    await db().updateTable("companies").set({ score: 38 }).where("id", "=", co.id).execute();
    await db().deleteFrom("score_history").where("score", "=", 12).execute();
    expect((await recordSummary(co.id)).range).toBeNull(); // 38 then and now: no range to say
  });
});
