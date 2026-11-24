// A Pantara AI result changed from the conversation (client call 2026-11-24, 01:43:19: "reference it on the right and change it"): the
// Studio finds it with ai_results, prices the change for free on a card, and the confirm draws the card that spends the credits.
import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { setEngineForTests, type DecisionEngine, type ConverseRequest } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { confirmProposal, proposalsOf } from "@/core/agent/proposals";
import type { Part } from "@/core/agent/turns";
import { runTurn, systemFor, AFTER_CUT, PIECE_LINE, PRICE_ASK, reCut, AUDIENCE, type TurnEvent } from "../loop";
import { actOf, specs } from "../catalogue";
import { partsAfter } from "../cards";
import { say } from "../acts/say";
import { workWords, WORKING_LINES } from "../ui/steps";
import { planWeeks, sizedWeeks, aiMinutes, planCost } from "@/modules/studio/board";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";

beforeAll(async () => {
  await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("job_types").values(JOB_TYPES.map((j, i) => ({ code: j.code, field_id: j.field, name: j.name, position: i, active: !j.gap }))).onConflict((oc) => oc.doNothing()).execute();
});
afterEach(() => setEngineForTests(null));

const AI = { kind: "brand identity", what: "Brand guide with palette and type", aiHours: 3, marketWeeks: 2 };
const row = (seq: number, o: Record<string, unknown> = {}) => ({ seq, title: `Job ${seq}`, fieldId: "GN", typeCode: null, price: "50000", currency: "GBP", criteria: ["Done"], scope: "Scope", dependsOn: [], phase: "build", ...o });
const ROWS = [row(1, { title: "Brand identity for the cafe", fieldId: "DS", ai: AI, by: "market" }), row(2, { title: "Kitchen fit-out", fieldId: "CT" }), row(3, { title: "Landing page with a waitlist", fieldId: "FE", ai: { kind: "website preview", what: null, aiHours: null, marketWeeks: null } })];

async function setUp() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  const actor = await actorFor(p.id, co.id, "owner");
  const planId = uuidv7();
  await db().insertInto("studio_plans").values({ id: planId, company_id: co.id, person_id: p.id, objective: "Open a cafe", state: "draft", rows: JSON.stringify(ROWS) }).execute();
  const at = async () => new Date((await db().selectFrom("studio_plans").select("updated_at").where("id", "=", planId).executeTakeFirstOrThrow()).updated_at).toISOString();
  const rows = async () => (await db().selectFrom("studio_plans").select("rows").where("id", "=", planId).executeTakeFirstOrThrow()).rows as { seq: number; title: string; by?: string }[];
  const turn = async (message: string) => {
    const s = shows(await say({ threadId: null, message }, { actor })) as { threadId: string; history: { role: "member" | "assistant"; body: string }[] };
    const events: TurnEvent[] = [];
    const r = await runTurn({ actor, threadId: s.threadId, message, history: s.history, planIds: [planId], emit: (e) => events.push(e) });
    return { ...r, threadId: s.threadId, events };
  };
  return { actor, co, planId, at, rows, turn };
}
const model = (script: (req: ConverseRequest) => Promise<string>): DecisionEngine => ({ ...rulesEngine, name: "claude", async converse(req) { const text = await script(req); req.onText(text); return { outcome: "answered", text }; },
  async work() { return { outcome: "answered", title: "Brand guide", body: "A guide.", svg: null, sources: [] }; } });
const proposal = (parts: Part[]) => parts.find((p): p is Extract<Part, { type: "proposal" }> => p.type === "proposal");

describe("changing a result from the conversation", () => {
  it("ai_results lists the conversation's results; the free price is a card whose Confirm draws the card that spends it", async () => {
    const s = await setUp();
    const workId = uuidv7();
    await db().insertInto("studio_ai_works").values({ id: workId, company_id: s.co.id, person_id: s.actor.personId, plan_id: s.planId, seq: 1, kind: "text", title: "Biography text for the site", body: "Kiln opened in 2026.", state: "done", credits: 3, finished_at: new Date() }).execute();
    const said = "change the biography text to sound warmer and shorter";
    let listed = ""; let threadId = "";
    setEngineForTests(model(async (req) => {
      listed = await req.call("ai_results", {});
      await req.call("studio_sizeAiChange", { workId, ask: "Warmer and shorter", intent: said });
      return "Here is the price of that change.";
    }));
    const p = shows(await say({ threadId: null, message: said }, { actor: s.actor })) as { threadId: string; history: { role: "member" | "assistant"; body: string }[] };
    threadId = p.threadId;
    await db().updateTable("assistant_threads").set({ plan_ids: [s.planId] }).where("id", "=", threadId).execute();
    const r = await runTurn({ actor: s.actor, threadId, message: said, history: p.history, planIds: [s.planId], emit: () => {} });
    expect(listed).toContain(workId);
    expect(listed).toContain("Biography text for the site");
    const card = proposal(r.parts)!;
    expect(card).toMatchObject({ act: "studio.sizeAiChange", title: "Price this change, free", yes: "Price it" });
    const out = await confirmProposal(card.id, s.actor, actOf, (act, input, o, t) => partsAfter(act, input, o.ok ? o.shows : undefined, s.actor, t));
    expect(out.ok).toBe(true);
    const spend = (await proposalsOf(threadId, s.actor)).find((x) => x.act === "studio.changeAiWork");
    expect(spend).toMatchObject({ state: "pending", input: { quoteId: (out as { shows: { quoteId: string } }).shows.quoteId } });
    expect(specs(true).map((x) => x.name)).toEqual(expect.arrayContaining(["ai_results", "studio_sizeAiChange"])); // a project's conversation has them too
    expect(actOf("studio.changeAiWork")).not.toBeNull();
  });
  it("a conversation with no results says so", async () => {
    const s = await setUp();
    let listed = "";
    setEngineForTests(model(async (req) => { listed = await req.call("ai_results", {}); return "Nothing yet."; }));
    await s.turn("what has Pantara AI made here?");
    expect(listed).toMatch(/made nothing here yet/);
  });
});
