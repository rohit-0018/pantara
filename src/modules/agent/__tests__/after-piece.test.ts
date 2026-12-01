// After Pantara AI makes one piece the conversation can do anything again (Kirill, 2026-12-01: "after you ask the ai system to make something
// for you it also stops being able to do anything"). The piece is kept as a one-row plan in the conversation; it is not a cut, so a new goal is
// still asked about and planned, and an earlier round of questions (for the piece) is not this goal's.
import { describe, it, expect, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { setEngineForTests, type DecisionEngine, type ConverseRequest } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { runTurn, AFTER_CUT, askedRounds, piecesLine } from "../loop";
import { say } from "../acts/say";
import { attachPlan } from "@/core/agent/turns";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

afterEach(() => setEngineForTests(null));

const model = (script: (req: ConverseRequest) => Promise<string>): DecisionEngine => ({ ...rulesEngine, name: "claude", async converse(req) { const text = await script(req); req.onText(text); return { outcome: "answered", text }; } });

async function withPiece() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  const actor = await actorFor(p.id, co.id, "owner");
  const s = shows(await say({ threadId: null, message: "make me a website for my coffee beans" }, { actor })) as { threadId: string };
  const pieceId = uuidv7(); const cutId = uuidv7();
  const row = { seq: 1, title: "Coffee beans website", fieldId: "DS", typeCode: null, price: null, currency: "GBP", criteria: ["Done"], scope: null, dependsOn: [], phase: "build", ai: { kind: "website", what: null, aiHours: null, marketWeeks: null }, by: "ai" };
  await db().insertInto("studio_plans").values([
    { id: pieceId, company_id: co.id, person_id: p.id, objective: "Coffee beans website", state: "draft", path: "piece", rows: JSON.stringify([row]) },
    { id: cutId, company_id: co.id, person_id: p.id, objective: "Open a cafe", state: "draft", rows: JSON.stringify([{ ...row, title: "Kitchen fit-out", ai: undefined, by: "market" }]) },
  ]).execute();
  await attachPlan(s.threadId, pieceId); await attachPlan(s.threadId, cutId); // as the real tools do
  return { actor, threadId: s.threadId, pieceId, cutId };
}

describe("after a piece is made", () => {
  it("a new goal gets the new-objective rules, not 'work on the plan on the canvas', and the model still knows the piece by id", async () => {
    const { actor, threadId, pieceId } = await withPiece();
    let system = "";
    setEngineForTests(model(async (req) => { system = req.system; return "Sure."; }));
    const history = [{ role: "member" as const, body: "make me a website for my coffee beans" }, { role: "assistant" as const, body: "Your website is ready." }];
    await runTurn({ actor, threadId, message: "I want to raise capital for my coffee shop", history, planIds: [pieceId], emit: () => {} });
    expect(system).not.toContain(AFTER_CUT);
    expect(system).toContain(pieceId); // still priced or changed by its id
    expect(system).toContain("They are not a plan of jobs");
  });

  it("a real cut in the same conversation still puts it on the plan", async () => {
    const { actor, threadId, pieceId, cutId } = await withPiece();
    let system = "";
    setEngineForTests(model(async (req) => { system = req.system; return "Sure."; }));
    await runTurn({ actor, threadId, message: "change job 1", history: [], planIds: [pieceId, cutId], emit: () => {} });
    expect(system).toContain(AFTER_CUT);
    expect(system).toContain(cutId);
  });
});

describe("rounds of questions", () => {
  it("count only the ones just before this message", () => {
    const ask = { role: "assistant" as const, body: "Pick from the choices.\nAsked: What should the site show?" };
    const plain = { role: "assistant" as const, body: "Your website is ready." };
    const me = { role: "member" as const, body: "x" };
    expect(askedRounds([me, ask, me, plain, me])).toBe(0); // the piece's questions are behind a reply that asked nothing
    expect(askedRounds([me, ask, me])).toBe(1);
    expect(askedRounds([me, ask, me, ask, me])).toBe(2);
  });
  it("say nothing when no piece was made", () => expect(piecesLine([])).toBe(""));
});
