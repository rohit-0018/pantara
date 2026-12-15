// design/19: one door for every cut. Pure: no database, no network.
import { describe, it, expect } from "vitest";
import { normaliseCut, LIMITS } from "../cut";
import { fits, clears, cutFromTemplates, cutFromNamedTemplate } from "../rules";
import { CUT_TEMPLATES } from "../../../../db/seed/system/cuts";
import { fromLine } from "@/modules/studio/ui/hue";
import { JOB_TYPES } from "../../../../db/seed/system/fields";
import type { Registry, CutTemplate } from "../../ports/engine";

const registry: Registry = JOB_TYPES.map((j) => ({ code: j.code, field: j.field, name: j.name, active: true }));
const templates: CutTemplate[] = CUT_TEMPLATES.map((c) => ({ ...c, source: "platform" }));

describe("normaliseCut", () => {
  it("drops unknown types, keeps gap rows with a real field, dedupes, caps criteria, and numbers densely", () => {
    const rows = normaliseCut([
      { seq: 1, typeCode: "SEC.AUDIT.FULL", title: "Full review", dependsOn: [], criteria: ["a", "a", "b", "c", "d", "e", "f"], scope: "  in   and out " },
      { seq: 2, typeCode: "MADE.UP", title: "x", dependsOn: [1] },
      { seq: 3, typeCode: "INFRA.RELEASE", title: "Release", dependsOn: [1, 2, 9] },
      { seq: 4, typeCode: "INFRA.RELEASE", title: "release", dependsOn: [] },
      { seq: 5, typeCode: "GAP.X", field: "PR", title: "Something the registry lacks", dependsOn: [3], gap: true, phase: "ground" },
      { seq: 6, typeCode: "GAP.Y", field: "ZZ", title: "Gap with a made-up field", dependsOn: [], gap: true },
    ], registry);
    expect(rows.map((r) => [r.seq, r.typeCode, r.dependsOn])).toEqual([[1, "SEC.AUDIT.FULL", []], [2, "INFRA.RELEASE", [1]], [3, "GAP.X", [2]]]);
    expect(rows[0]!.criteria).toEqual(["a", "b", "c", "d", "e"]);
    expect(rows[0]!.scope).toBe("in and out");
    expect(rows[2]).toMatchObject({ gap: true, field: "PR", phase: "ground" });
  });

  it("orders by dependency, keeps a hand-ordered template as written, and breaks a loop at the row written first", () => {
    const late = normaliseCut([
      { seq: 1, typeCode: "INFRA.RELEASE", title: "Release", dependsOn: [2] },
      { seq: 2, typeCode: "SEC.AUDIT.FULL", title: "Review", dependsOn: [] },
    ], registry);
    expect(late.map((r) => [r.seq, r.typeCode, r.dependsOn])).toEqual([[1, "SEC.AUDIT.FULL", []], [2, "INFRA.RELEASE", [1]]]);
    const loop = normaliseCut([
      { seq: 1, typeCode: "SEC.FUZZ", title: "Suite", dependsOn: [2] },
      { seq: 2, typeCode: "SEC.AUDIT.FULL", title: "Review", dependsOn: [1] },
    ], registry);
    expect(loop.map((r) => [r.seq, r.dependsOn])).toEqual([[1, []], [2, [1]]]);
    for (const t of templates) {
      const out = normaliseCut(t.rows, registry);
      expect(out.map((r) => r.typeCode)).toEqual(t.rows.map((r) => r.typeCode)); // written in order, comes out in order
      expect(out.map((r) => r.dependsOn)).toEqual(t.rows.map((r) => r.dependsOn));
      for (const r of out) { expect(r.scope).toBeTruthy(); expect(r.criteria!.length).toBeGreaterThanOrEqual(2); expect(r.phase).toBeTruthy(); }
    }
    expect(normaliseCut("nonsense", registry)).toEqual([]);
    expect(normaliseCut(Array.from({ length: 40 }, (_, i) => ({ seq: i + 1, typeCode: "SEC.FUZZ", title: `Suite ${i}`, dependsOn: [] })), registry).length).toBe(LIMITS.rows);
  });
});

describe("a trade picked by name", () => {
  it("cuts from that template while its sentence is unchanged, and lets the words decide once edited", () => {
    const t = templates.find((x) => x.label === "token-launch")!;
    const picked = cutFromNamedTemplate({ objective: t.title, registry, templates }, t.label);
    expect(picked).toMatchObject({ outcome: "answered", path: "template", from: `"${t.title}", picked by name` }); // the title in words, never the slug (verify-CD D-COULD-3)
    expect(cutFromNamedTemplate({ objective: `${t.title} on Solana`, registry, templates }, t.label)).toBeNull();
    expect(cutFromNamedTemplate({ objective: t.title, registry, templates }, "no-such-trade")).toBeNull();
  });
});

describe("the template bar", () => {
  it("a wallet is not an audit: two colliding words clear the floor and not the strong bar; a sentence of the trade clears both", () => {
    const wallet = fits("A mobile wallet for a Cosmos chain with staking, a fiat on-ramp, a security review and a launch page.", templates);
    const audit = wallet.find((h) => h.t.label === "audit-and-ship")!;
    expect(audit.n).toBe(2);
    expect(clears(audit, "floor")).toBe(true);
    expect(clears(audit, "strong")).toBe(false);
    expect(cutFromTemplates({ objective: "A mobile wallet for a Cosmos chain with staking, a fiat on-ramp, a security review and a launch page.", registry, templates }, "strong")).toBeNull();
    const audited = fits("Harden and audit our settlement contracts, add an invariant fuzz suite, then deploy to production", templates)[0]!;
    expect(audited.t.label).toBe("audit-and-ship");
    expect(clears(audited, "strong")).toBe(true);
    const twoTrades = "Launch a GBP stablecoin on mainnet: audit the mint contracts with an invariant suite, a legal opinion and a reserve dashboard.";
    expect(cutFromTemplates({ objective: twoTrades, registry, templates }, "strong")).toBeNull(); // audit + a stablecoin's mainnet: the model cuts it whole
    expect(cutFromTemplates({ objective: twoTrades, registry, templates }, "floor")).not.toBeNull(); // no model: the near fit still beats a refusal
    const plain = fits("I want to review my marriage and ship my divorce to production", templates);
    expect(plain.every((h) => !clears(h, "floor"))).toBe(true);
  });
});

describe("the plan's source line", () => {
  it("never prints a slug or match-term counts, for new plans or ones stored the old way (verify-CD D-COULD-3)", () => {
    expect(fromLine('"An existing codebase reviewed and put into production"')).toBe('"An existing codebase reviewed and put into production"');
    expect(fromLine("audit-and-ship · 7 of 14 terms")).toBe('"audit and ship"');
    expect(fromLine("app-surface · picked as written up")).toBe('"app surface", picked by name');
    expect(fromLine(null)).toBe("");
    expect(fromLine('"Audit the wallet front" · claude-fable-5-1')).toBe('"Audit the wallet front"'); // a model id never reaches a member (26 V-15)
    expect(fromLine("A bakery website · claude-fable-5-1")).toBe("A bakery website"); // no model id (26 C-22)
    expect(fromLine("claude-fable-5-1")).toBe("a plan written for this sentence");
  });

  it("the audit template's first row fits a first audit: it reviews from a baseline commit, not from a past audit (verify-CD D-COULD-7)", () => {
    const rows = CUT_TEMPLATES.find((c) => c.label === "audit-and-ship")!.rows;
    expect(rows[0]!.title).toBe("Review of what changed since the baseline commit");
    expect(rows[0]!.scope).toMatch(/never audited before/);
    for (const r of rows) expect(`${r.title} ${r.scope}`).not.toMatch(/since the last audit|previous audit/i);
  });
});
