import { describe, it, expect } from "vitest";
import { boardOf } from "@/modules/studio/board";
import { whatsNext } from "@/modules/agent/whats-next";
import { latestPair } from "@/modules/agent/ui/retry";

const row = (seq: number, price: string | null, extra: object = {}) => ({ seq, title: `Step ${seq}`, fieldId: "PR", typeCode: null, price: price ? BigInt(price) : null, currency: "GBP", criteria: ["Done"], scope: "S", dependsOn: seq > 1 ? [seq - 1] : [], phase: "build", ...extra });
const next = (rows: object[], state = "draft") => whatsNext(boardOf({ id: "p", objective: "Ship it", state, updated_at: new Date(0), rows, estimate: { cost: {}, weeks: 1 } } as never, {}, {}));

describe("what's next", () => {
  it("prices the unpriced first, whatever else is true", () => {
    expect(next([row(1, "100"), row(2, null), row(3, null)])).toMatchObject({ title: "Price 2 jobs from settled work", go: { say: "Price the 2 steps with no price yet" } });
  });
  it("then posts what is ready, and says how many wait", () => {
    expect(next([row(1, "100"), row(2, "100")])).toMatchObject({ title: "Post 1 job ready now", go: { say: "Post only the 1 step that can start now" } });
    expect(next([row(1, "100", { dependsOn: [] }), row(2, "100", { dependsOn: [] })])).toMatchObject({ title: "Post 2 jobs ready now", go: { say: "Post the plan" } });
  });
  it("names the job a blocked one waits on when nothing is ready", () => {
    expect(next([row(1, "100", { dependsOn: [2] }), row(2, "100", { dependsOn: [1] })])).toMatchObject({ title: "Job 1 waits on job 2", go: { open: 2 } });
  });
  it("offers nothing for a posted plan or one with every row posted", () => {
    expect(next([row(1, "100")], "posted")).toBeNull();
    expect(next([row(1, "100", { postedJobId: "j" })])).toBeNull();
  });
});

describe("retry and edit", () => {
  const t = (id: string, role: "member" | "assistant", live = false) => ({ id, role, live });
  it("pairs the last member message with its finished answer only", () => {
    const turns = [t("a", "member"), t("b", "assistant"), t("c", "member"), t("d", "assistant")];
    expect(latestPair(turns)).toMatchObject({ mine: { id: "c" }, reply: { id: "d" } });
    expect(latestPair([...turns.slice(0, 3), t("d", "assistant", true)])).toBeNull();
    expect(latestPair(turns.slice(0, 3))).toBeNull();
    expect(latestPair([])).toBeNull();
  });
});
