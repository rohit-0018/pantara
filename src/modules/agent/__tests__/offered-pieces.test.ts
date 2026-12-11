// A piece only offered (its card not pressed, declined or not run) is not made: a plan for the goal still cuts it as a job (QA 2026-12-11 #5).
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { madePieces, pieceTitles } from "../queries";
import { piecesLine } from "../loop";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

describe("pieces offered but not made", () => {
  it("are never counted or described as made", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id, "owner");
    const logo = uuidv7(), site = uuidv7(), thread = uuidv7();
    await db().insertInto("studio_plans").values([logo, site].map((id, i) => ({ id, company_id: co.id, person_id: p.id, objective: i ? "Bookkeeping website" : "Bookkeeping logo", state: "draft", path: "piece", rows: "[]" }))).execute();
    await db().insertInto("assistant_threads").values({ id: thread, company_id: co.id, person_id: p.id, title: "t", screen: "/studio", surface: "studio", plan_ids: [logo, site] }).execute();
    expect(await madePieces([logo, site], actor)).toEqual([]);
    expect(await pieceTitles(thread, actor)).toEqual(["Bookkeeping logo", "Bookkeeping website"]); // still in the conversation, so not offered twice
    await db().insertInto("studio_ai_works").values({ id: uuidv7(), company_id: co.id, person_id: p.id, plan_id: logo, seq: 1, kind: "text", title: "Logo", state: "done", credits: 3 }).execute();
    await db().insertInto("studio_ai_works").values({ id: uuidv7(), company_id: co.id, person_id: p.id, plan_id: site, seq: 1, kind: "text", title: "Site", state: "failed", credits: 3 }).execute();
    expect(await madePieces([logo, site], actor)).toEqual([logo]);
    const line = piecesLine([logo, site], [logo]);
    expect(line).toContain(`made in this conversation, newest last: ${logo}.`);
    expect(line).toContain(`Offered here but not made: ${site}; a plan for the goal still cuts each as a job`);
    expect(piecesLine([logo])).not.toContain("Offered here"); // unchanged when every piece is made
  });
});
