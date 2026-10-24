import { describe, it, expect } from "vitest";
import { refusal } from "../rules";

const t = { label: "audit", title: "Smart contracts audited and shipped", field: "SC", matches: [], rows: [], source: "platform", confidence: 1, questions: [] } as never;

describe("a refusal says its frame once (walkthrough 2026-10-24 S2)", () => {
  it("the model's own 'Pantara cannot break this down because' is not said twice", () => {
    const r = refusal("open a vegan bakery in Lisbon", [t], [], "Pantara cannot break this down because the heart of it, baking and selling food, is work none of our fields covers.", [{ id: "SC", name: "Smart Contracts" }]);
    expect(r.reason).toMatch(/^Pantara cannot break this into jobs: the heart of it, baking and selling food, is work none of our fields covers\. Pantara can break down work in 1 field so far: Smart Contracts\.$/);
    expect(r.wouldPass).toContain("Smart contracts audited and shipped");
  });
  it("a plain reason is kept as it is", () => {
    expect(refusal("x", [t], [], "It is a food business.").reason).toBe("Pantara cannot break this into jobs: it is a food business.");
  });
});
