import { describe, it, expect, vi } from "vitest";

const seen: unknown[] = [];
vi.mock("@/modules/studio/acts/plan", () => ({ savePlan: async (i: unknown) => { seen.push(i); return { ok: true, says: "Saved." }; }, decompose: vi.fn(), postPlan: vi.fn(), deletePlan: vi.fn(), tailorPlan: vi.fn() }));
const { savePlanAction } = await import("@/app/_actions/studio");

describe("Save the plan carries its title (walkthrough 2026-10-24 S6: a rename never reached the save)", () => {
  it("the typed title goes to savePlan with the rows", async () => {
    const d = new FormData();
    d.set("planId", "00000000-0000-4000-8000-000000000000"); d.set("title", "Token launch, renamed");
    d.set("row.1.title", "Audit"); d.set("row.1.fieldId", "SC"); d.set("row.1.price", "1,000");
    await savePlanAction(null, d);
    expect(seen.at(-1)).toMatchObject({ title: "Token launch, renamed", rows: [{ seq: 1, title: "Audit" }] });
  });
  it("a board drawn before another change sends the plan's at, so savePlan refuses it rather than writing over the change", async () => {
    const d = new FormData();
    d.set("planId", "00000000-0000-4000-8000-000000000000"); d.set("at", "2026-10-29T10:00:00.000Z");
    d.set("row.1.title", "Audit"); d.set("row.1.fieldId", "SC");
    await savePlanAction(null, d);
    expect(seen.at(-1)).toMatchObject({ at: "2026-10-29T10:00:00.000Z" });
    d.set("reshape", "line"); d.set("row.2.title", "Ship"); d.set("row.2.fieldId", "SC");
    await savePlanAction(null, d);
    expect(seen.at(-1)).toMatchObject({ at: "2026-10-29T10:00:00.000Z" });
  });
});
