// The planning rules as a skill (design/31 G10): with ENGINE_PLANNING_SKILL on, a turn's system prompt leaves them out and says to read them;
// asking about or cutting a new objective waits until the model has read them in that turn; off, they ride in every turn as before.
import { describe, it, expect, vi, beforeAll, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { _resetEnvForTests } from "@/core/env";
import { setEngineForTests, type DecisionEngine, type ConverseRequest } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { BUDGET_LINE } from "@/core/engine/converse";
import { runTurn, systemFor, SKILL_LINE } from "../loop";
import { say } from "../acts/say";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";
import { FIELDS } from "../../../../db/seed/system/fields";

const model = (script: (req: ConverseRequest) => Promise<string>): DecisionEngine => ({ ...rulesEngine, name: "claude", async converse(req) { const text = await script(req); req.onText(text); return { outcome: "answered", text }; } });
beforeAll(async () => { await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute(); });
afterEach(() => { setEngineForTests(null); vi.unstubAllEnvs(); _resetEnvForTests(); });

describe("the planning skill", () => {
  it("on: the rules are read on demand, and asking waits for them; off: they ride in every turn", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id, "owner");
    expect(systemFor(actor, [])).toContain(BUDGET_LINE); // off in tests by default
    vi.stubEnv("ENGINE_PLANNING_SKILL", "true"); _resetEnvForTests();
    // @spec design/31 G10
    const sys = systemFor(actor, []);
    expect(sys).not.toContain(BUDGET_LINE);
    expect(sys).toContain(SKILL_LINE);
    const back: string[] = []; let offered: string[] = [];
    setEngineForTests(model(async (req) => {
      offered = req.tools.map((t) => t.name);
      back.push(await req.call("ask_member", { questions: [{ q: "Which city?", options: ["Leeds", "York"], multi: false }] }));
      back.push(await req.call("planning_rules", {}));
      back.push(await req.call("ask_member", { questions: [{ q: "Which city?", options: ["Leeds", "York"], multi: false }] }));
      return "";
    }));
    const message = "I want to open a bakery";
    const s = shows(await say({ threadId: null, message }, { actor })) as { threadId: string; history: { role: "member" | "assistant"; body: string }[] };
    const r = await runTurn({ actor, threadId: s.threadId, message, history: s.history, planIds: [], emit: () => {} });
    expect(offered).toContain("planning_rules");
    expect(back[0]).toBe("Not done yet: call planning_rules first and follow it, then call ask_member again.");
    expect(back[1]).toContain(BUDGET_LINE);
    expect(back[2]).toMatch(/The questions are shown to the member/);
    expect(r.parts.filter((x) => x.type === "ask")).toHaveLength(1);
    expect(r.parts.some((x) => x.type === "tool" && x.name === "planning_rules")).toBe(false); // never drawn
  });
});
