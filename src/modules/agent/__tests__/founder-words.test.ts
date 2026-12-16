// The founder's own words first (Checklist 26): where they are, the money and time they have and how hands-off they want to be go
// straight into the business memory; a question they already answered is never asked; the cut reads them as answers, so "Hackney" stays
// Hackney and a savings figure holds the plan.
import { describe, it, expect, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { setEngineForTests, type DecisionEngine, type ConverseRequest } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { proposalsOf } from "@/core/agent/proposals";
import type { Part } from "@/core/agent/turns";
import { runTurn } from "../loop";
import { say } from "../acts/say";
import { setMemory, forgetMemory } from "../acts/memory";
import { businessMemoryOf } from "../queries";
import { founderFacts, unasked, founderBrief } from "../founder";
import { INDUSTRIES, industryLine } from "../industries";
import { budgetAnswer } from "../catalogue";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function member() { const p = await makePerson(); const co = await makeCompany(p.id); return { p, co, actor: await actorFor(p.id, co.id, "owner") }; }
const model = (script: (req: ConverseRequest) => Promise<string>): DecisionEngine => ({ ...rulesEngine, name: "claude", async converse(req) { const text = await script(req); req.onText(text); return { outcome: "answered", text }; } });
async function turn(actor: Awaited<ReturnType<typeof member>>["actor"], message: string, threadId?: string) {
  const s = shows(await say({ threadId: threadId ?? null, message }, { actor })) as { threadId: string; history: { role: "member" | "assistant"; body: string }[] };
  return { ...(await runTurn({ actor, threadId: s.threadId, message, history: s.history, planIds: [], emit: () => {} })), threadId: s.threadId };
}
const asked = (parts: Part[]) => (parts.find((p) => p.type === "ask") as Extract<Part, { type: "ask" }> | undefined)?.questions.map((x) => x.q) ?? [];
const OPENER = "I want to open a café in Hackney. Rent is about £2,000 a month and I have £20k in savings. I can give it 20 hours a week, hands-off ideally.";
afterEach(() => setEngineForTests(null));

describe("the founder's own words (Checklist 26)", () => {
  // @spec Checklist 26 · the founder's words go straight into the business memory
  it("reads where, money, time and how hands-off from what was typed, a later saying over an earlier one", () => {
    expect(founderFacts(OPENER)).toMatchObject({ place: { value: "Hackney" }, money: { value: "£20k (savings)" }, time: { value: "20 hours a week" }, handsOff: { value: "hands-off" } });
    expect(founderFacts("Open a small bakery in Lisbon, Portugal, launching in March.").place?.value).toBe("Lisbon, Portugal");
    expect(founderFacts("I live in London. Actually not in London, the shop is in Newcastle upon Tyne.").place?.value).toBe("Newcastle upon Tyne");
    expect(founderFacts("Rent is £2,000 a month and I have £15,000 saved, I'll run it myself full-time")).toMatchObject({ money: { value: "£15,000 (savings)" }, time: { value: "full-time" }, handsOff: { value: "hands-on (I'll run it)" } });
    expect(founderFacts("A cleaning firm near Leeds, I will hire a manager, budget of 12000").handsOff?.value).toBe("hands-off (hire a manager)");
    expect(founderFacts("Sell shoes online in 2027 with a turnover of £100k, in English and Spanish")).toEqual({}); // a year, a turnover and languages are none of them
  });

  // @spec Checklist 26 · template questions skip anything already answered
  it("takes out a question the founder's words answer, and keeps a premises question that also asks if a site is found", () => {
    const f = founderFacts(OPENER);
    const u = unasked([{ q: "Which city and area?" }, { q: "What is your budget for this?" }, { q: "How many hours a week can you give it?" }, { q: "How involved do you want to be day to day?" }, { q: "Premises: found, being fitted, or still to find, and the city and area" }, { q: "What style of food?" }], f);
    expect(u.kept.map((x) => x.q)).toEqual(["Premises: found, being fitted, or still to find, and the city and area", "What style of food?"]);
    expect(u.skipped.map((x) => x.kind)).toEqual(["place", "money", "time", "handsOff"]);
    const food = INDUSTRIES.find((p) => p.id === "food")!;
    expect(industryLine(food, f)).toContain("Premises"); // the pack's own premises question stays
    expect(founderBrief(f)[0]).toMatchObject({ q: expect.stringContaining('"I want to open a café in Hackney"'), a: "Hackney", state: "answered" });
    expect(budgetAnswer(founderBrief(f))).toEqual({ amount: 20000, over: false, currency: "GBP" }); // the savings hold the plan, as a budget answer does
    expect(budgetAnswer([...founderBrief(f), { q: "What is your budget for this?", a: "Up to £50,000", state: "answered" }])?.amount).toBe(50000); // a later answer wins
  });

  // @spec Checklist 26 · Why: "Hackney" turned into "Mayfair rents" and the savings figure was ignored
  it("keeps the words in the business memory, tells the model, asks nothing already answered, and cuts with them as answers", async () => {
    const { actor } = await member();
    let system = "";
    setEngineForTests(model(async (req) => {
      system = req.system;
      await req.call("ask_member", { questions: [{ q: "Which area of London?", options: ["Hackney", "Mayfair"] }, { q: "What is your budget for this?", options: ["Up to £20,000", "Up to £50,000"] }, { q: "What kind of café?", options: ["Coffee only", "Brunch"] }] });
      return "A few questions.";
    }));
    const r = await turn(actor, OPENER);
    expect(system).toContain("Said in this conversation, binding: Where: Hackney");
    expect(system).toContain("Money they have: £20k (savings)");
    expect(asked(r.parts)).toContain("What kind of café?");
    expect(asked(r.parts)).not.toContain("Which area of London?");
    expect(asked(r.parts)).not.toContain("What is your budget for this?");
    const kept = await businessMemoryOf(actor);
    expect(kept.facts).toMatchObject({ place: { value: "Hackney", said: "I want to open a café in Hackney" }, money: { value: "£20k (savings)" }, time: { value: "20 hours a week" }, handsOff: { value: "hands-off" } });
    expect(kept.threads.place).toBe(r.threadId);

    // every question answered already: nothing is asked, and the model is told why
    let told = "";
    setEngineForTests(model(async (req) => { told = await req.call("ask_member", { questions: [{ q: "Where will it be?", options: ["Hackney", "Elsewhere"] }] }); return "Noted."; }));
    const n = await turn(actor, "Brunch, please", r.threadId);
    expect(asked(n.parts)).toEqual([]);
    expect(told).toContain("Not asked: the member already answered every one in their own words (Where: Hackney)");

    // the cut reads the words as answers and the savings as the budget
    setEngineForTests(model(async (req) => { await req.call("studio_decompose", { objective: "Open a brunch café", intent: "Plan it" }); return "Here is the plan."; }));
    const c = await turn(actor, "Plan it", r.threadId);
    const cut = (await proposalsOf(c.threadId, actor)).find((p) => p.act === "studio.decompose");
    const input = cut?.input as { __brief?: { q: string; a: string }[]; budget?: number; budgetCurrency?: string };
    expect(input.__brief?.slice(0, 2).map((x) => x.a)).toEqual(["Hackney", "£20k (savings)"]);
    expect(input).toMatchObject({ budget: 20000, budgetCurrency: "GBP" });

    // a new conversation hears it as said before, and a newer saying replaces it
    setEngineForTests(model(async (req) => { system = req.system; return "Hello."; }));
    await turn(actor, "What should I do next?");
    expect(system).toContain("Said in an earlier conversation: Where: Hackney");
    await turn(actor, "We moved: the café is in Leeds now.");
    expect((await businessMemoryOf(actor)).facts.place?.value).toBe("Leeds");
    expect(await db().selectFrom("business_memory").select("kind").where("company_id", "=", actor.companyId!).execute()).toHaveLength(4);
    await forgetMemory({ all: true }, { actor }); // Settings → Studio memory → Forget everything takes it too
    expect((await businessMemoryOf(actor)).facts).toEqual({});
  });

  // @spec Checklist 26 · memory off keeps nothing
  it("keeps nothing with the person's Studio memory off; the words still count in that conversation", async () => {
    const { actor } = await member();
    await setMemory({ on: false }, { actor });
    let system = "";
    setEngineForTests(model(async (req) => { system = req.system; return "Hello."; }));
    await turn(actor, OPENER);
    expect(system).toContain("Where: Hackney");
    expect(await db().selectFrom("business_memory").select("kind").where("company_id", "=", actor.companyId!).execute()).toEqual([]);
    expect((await businessMemoryOf(actor)).facts).toEqual({});
  });
});
