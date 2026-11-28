// The Dock is the Studio (design/34 cycle 3): asked from a page, the model is told the page; with no model a question about the page is
// answered from its guide, as the help did; a conversation started there keeps the page it started on.
import { describe, it, expect, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { setEngineForTests, type ConverseRequest, type DecisionEngine } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { runTurn, pageLine } from "../loop";
import { say } from "../acts/say";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

afterEach(() => setEngineForTests(null));
async function member() { const p = await makePerson(); const co = await makeCompany(p.id); return actorFor(p.id, co.id, "owner"); }

describe("the Studio in the Dock", () => {
  it("tells the model the page it is asked from, and a new conversation keeps that page", async () => {
    const actor = await member();
    let system = "";
    setEngineForTests({ ...rulesEngine, name: "claude", async converse(req: ConverseRequest) { system = req.system; req.onText("It lists open work."); return { outcome: "answered", text: "It lists open work." }; } } as DecisionEngine);
    // @spec design/34 cycle 3
    const s = shows(await say({ threadId: null, message: "Which of these jobs suit a designer?", screen: "/market" }, { actor })) as { threadId: string };
    expect((await db().selectFrom("assistant_threads").select("screen").where("id", "=", s.threadId).executeTakeFirstOrThrow()).screen).toBe("/market");
    await runTurn({ actor, threadId: s.threadId, message: "Which of these jobs suit a designer?", history: [], planIds: [], emit: () => {}, page: { path: "/market", name: "Market" } });
    expect(system).toContain(pageLine({ path: "/market", name: "Market" }));
    expect(pageLine({ path: "/market", name: "Market" })).toMatch(/screen_help/);
  });

  it("with no model, a question about the page is answered from its guide", async () => {
    const actor = await member();
    setEngineForTests(rulesEngine);
    const s = shows(await say({ threadId: null, message: "What can I do on this page?", screen: "/money" }, { actor })) as { threadId: string };
    const r = await runTurn({ actor, threadId: s.threadId, message: "What can I do on this page?", history: [], planIds: [], emit: () => {}, page: { path: "/money", name: "Money" } });
    expect(r.outcome).toBe("answered");
    expect(r.text).toMatch(/Money/);
    expect(r.text.length).toBeLessThan(420); // a few plain lines, not the whole guide
    expect(r.parts.some((p) => p.type === "proposal")).toBe(false); // never a cut of a question about the page
  });

  it("a screen that is not a path is refused before anything is kept", async () => {
    const actor = await member();
    expect(await say({ threadId: null, message: "Hello there", screen: "javascript:alert(1)" }, { actor })).toMatchObject({ ok: false, code: "input" });
  });
});

import { pageAnswer } from "../loop";
describe("a page explained in a few plain lines", () => {
  it("says what the page is for in one sentence, then up to three short things to do there", () => {
    const a = pageAnswer("What can I do on this page?", "/market")!;
    const lines = a.split("\n");
    expect(lines[0]).toMatch(/^\*\*Market\*\*: Every open job you may see/);
    expect(lines.filter((l) => l.startsWith("- "))).toHaveLength(3);
    for (const l of lines) expect(l.length, l).toBeLessThan(140);
    expect(a.length).toBeLessThan(420);
  });
  it("a task says where it is done, in two sentences at most", () => {
    const a = pageAnswer("How do I post a job?", "/market")!;
    expect(a.split(/(?<=\.)\s/).length).toBeLessThanOrEqual(2);
  });
});

import { vi } from "vitest";
const who: { actor: unknown } = { actor: null };
vi.mock("@/core/session", async (orig) => ({ ...(await orig<typeof import("@/core/session")>()), viewer: async () => who.actor }));
vi.mock("@/core/same-origin", () => ({ sameOrigin: () => true }));
describe("what is this page, from the Dock", () => {
  it("is answered from the page's guide at once, with no model and no credits; anything more goes to the model", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); const actor = await actorFor(p.id, co.id, "owner"); who.actor = actor;
    let asked = 0;
    setEngineForTests({ ...rulesEngine, name: "claude", async converse(req: ConverseRequest) { asked++; req.onText("From the model."); return { outcome: "answered", text: "From the model." }; } } as DecisionEngine);
    const { POST } = await import("@/app/api/studio/turn/route");
    // what the turns spent (a plan's monthly grant may land on the first turn, so the balance alone is not the measure)
    const balance = async () => -Number((await db().selectFrom("credit_ledger").select((eb) => eb.fn.sum<number>("delta").as("n")).where("company_id", "=", co.id).where("reason", "not like", "grant:%").executeTakeFirst())?.n ?? 0); // spent net of what came back
    const before = await balance();
    const res = await POST(new Request("http://x/api/studio/turn", { method: "POST", body: JSON.stringify({ message: "What can I do on this page?", screen: "/market", screenName: "Market" }) }));
    const body = await res.text();
    expect(body).toMatch(/\*\*Market\*\*/);
    expect(asked).toBe(0);
    expect(await balance()).toBe(before);
    const tid = /"threadId":"([0-9a-f-]{36})"/.exec(body)![1]!;
    await (await POST(new Request("http://x/api/studio/turn", { method: "POST", body: JSON.stringify({ threadId: tid, message: "Find me a logo designer for my bakery", screen: "/market", screenName: "Market" }) }))).text();
    expect(asked).toBe(1);
    expect(await balance()).toBeGreaterThan(before); // the model's answer is charged
  });
});
