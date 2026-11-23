// The Wire's chart: posts a day over 30 days, every day present, replies, deleted and demonstration posts left out.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { wirePulse } from "../queries";
import { makeCompany, makePerson } from "../../../../tests/setup/helpers";

describe("posts a day", () => {
  it("counts today's real top-level posts and keeps every day", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id);
    const before = (await wirePulse()).at(-1)!.n;
    const row = (over: Record<string, unknown> = {}) => ({ id: crypto.randomUUID(), company_id: co.id, person_id: p.id, body: "Hello Wire", ...over });
    const top = row();
    await db().insertInto("posts").values([top, row({ parent_id: top.id }), row({ deleted_at: new Date() }), row({ demo: true })]).execute();
    const days = await wirePulse();
    expect(days).toHaveLength(30);
    expect(days.at(-1)!.n).toBe(before + 1);
  });
});
