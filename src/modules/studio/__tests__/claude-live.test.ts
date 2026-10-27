// Runs only when asked for by name: proves the model adapter end to end, which no other test touches. It spends real credit, so a key in
// .env.local is not enough (2026-10-27: every `npm test` in every worktree ran it, and the account ran dry; tests/setup/each.ts).
// `CLAUDE_LIVE_TEST=true npx vitest run src/modules/studio/__tests__/claude-live.test.ts`
import { describe, it, expect } from "vitest";
import { env } from "@/core/env";
import { claudeEngine } from "@/core/engine/claude";
import { JOB_TYPES } from "../../../../db/seed/system/fields";

const key = env().ANTHROPIC_API_KEY ?? "";

describe.skipIf(!key || !env().CLAUDE_LIVE_TEST)("claude, live", () => {
  it("decomposes an objective no template fits into registry types only, and refuses what is not work", async () => {
    const registry = JOB_TYPES.map((j) => ({ code: j.code, field: j.field, name: j.name, active: !j.gap }));
    const cut = await claudeEngine.decompose({ objective: "A mobile wallet for a Cosmos chain with staking, a fiat on-ramp, a security review and a launch page.", registry, templates: [] });
    expect(cut.outcome).toBe("answered");
    if (cut.outcome === "answered") { expect(cut.path).toBe("model"); expect(cut.rows.length).toBeGreaterThan(1); for (const r of cut.rows) expect(registry.some((t) => t.code === r.typeCode) || (r.gap && registry.some((t) => t.field === r.field))).toBe(true); } // a need with no exact kind is a general row in a known field (26 C-5)
    const nope = await claudeEngine.decompose({ objective: "Write me a limerick about a lighthouse keeper who loves soup.", registry, templates: [] });
    expect(nope.outcome).toBe("refused");
  }, 240_000);
  it("answers from tools only: with no tool rows it refuses rather than estimates", async () => {
    const out = await claudeEngine.answer({ question: "What does Protocol Engineering pay?", history: [], tools: [{ name: "market_prices", description: "What a field settles at.", input_schema: { type: "object", properties: { field: { type: "string" } } } }], call: async () => ({ text: "Protocol Engineering: only 0 settled jobs, too few to state a price.", sources: [], rows: 0, thin: true }) });
    expect(out.outcome).toBe("refused");
  }, 60_000);
});
