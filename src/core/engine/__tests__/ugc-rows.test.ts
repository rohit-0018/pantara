// @spec client 2026-11-29 · UGC creator bricks in place of bought social accounts
import { describe, it, expect } from "vitest";
import { normaliseCut, FORMAT_RULES } from "../cut";
import { JOB_TYPES } from "../../../../db/seed/system/fields";

describe("UGC creator rows", () => {
  it("are a Growth job type the cut keeps", () => {
    expect(JOB_TYPES.find((j) => j.code === "GRO.UGC")).toMatchObject({ field: "GR", name: "UGC creator videos" });
    const registry = JOB_TYPES.map((j) => ({ code: j.code, field: j.field, name: j.name, active: !j.gap }));
    expect(normaliseCut([{ seq: 1, typeCode: "GRO.UGC", title: "Ten creator videos for TikTok", dependsOn: [] }], registry)).toMatchObject([{ typeCode: "GRO.UGC", field: "GR" }]);
  });
  it("the planner is told to cut them, never to buy accounts or followers", () => {
    expect(FORMAT_RULES).toMatch(/never a row to buy, rent or sell social media accounts/);
    expect(FORMAT_RULES).toMatch(/GRO\.UGC/);
  });
});
