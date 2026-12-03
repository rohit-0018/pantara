// What the Studio remembers (design/31 G5): the model saves a lasting fact through the person's own act and reads it in the next
// conversation; a secret is never kept; the person forgets one or all, or switches memory off and nothing is read or saved; per person
// and company, never another's.
import { describe, it, expect, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { setEngineForTests, type DecisionEngine, type ConverseRequest } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { runTurn } from "../loop";
import { say } from "../acts/say";
import { remember, forgetMemory, setMemory, MEMORY_CAP } from "../acts/memory";
import { memoriesOf } from "../queries";
import { memoryLine } from "../general/memory";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function member() { const p = await makePerson(); const co = await makeCompany(p.id); return { p, co, actor: await actorFor(p.id, co.id, "owner") }; }
const model = (script: (req: ConverseRequest) => Promise<string>): DecisionEngine => ({ ...rulesEngine, name: "claude", async converse(req) { const text = await script(req); req.onText(text); return { outcome: "answered", text }; } });
async function turn(actor: Awaited<ReturnType<typeof member>>["actor"], message: string) {
  const s = shows(await say({ threadId: null, message }, { actor })) as { threadId: string; history: { role: "member" | "assistant"; body: string }[] };
  return runTurn({ actor, threadId: s.threadId, message, history: s.history, planIds: [], emit: () => {} });
}
afterEach(() => setEngineForTests(null));

describe("Studio memory", () => {
  it("a fact saved in one conversation is read in the next, inside <record> with its id; a secret is refused", async () => {
    const { actor } = await member();
    const back: string[] = [];
    setEngineForTests(model(async (req) => {
      expect(req.system).toContain("You remember nothing about this member yet.");
      back.push(await req.call("memory_save", { fact: "Runs a cafe in Leeds, opening spring 2027" }));
      back.push(await req.call("memory_save", { fact: "Their bank password is hunter2" }));
      return "I'll remember that.";
    }));
    const r = await turn(actor, "I run a cafe in Leeds, we open in spring 2027");
    expect(back).toEqual(["Saved to memory.", "Not saved: that looks like a secret or a number that must not be kept. Never save it."]);
    expect(r.parts).toContainEqual(expect.objectContaining({ type: "tool", name: "memory_save", line: "remembered: Runs a cafe in Leeds, opening spring 2027" }));
    const kept = await memoriesOf(actor);
    expect(kept.rows.map((m) => m.body)).toEqual(["Runs a cafe in Leeds, opening spring 2027"]);
    let system = "";
    setEngineForTests(model(async (req) => { system = req.system; return "ok"; }));
    await turn(actor, "what do you know about me?");
    expect(system).toContain(`<record>- Runs a cafe in Leeds, opening spring 2027 (id ${kept.rows[0]!.id})</record>`);
  });

  it("forget one, forget all, and memory off: nothing read, nothing saved, the tools not offered", async () => {
    const { actor } = await member();
    // @spec design/31 G5
    for (const b of ["Sells handmade candles", "Prefers short answers", "Based in Bristol"]) shows(await remember({ body: b }, { actor }));
    expect(await remember({ body: "prefers SHORT answers" }, { actor })).toMatchObject({ ok: true, says: "Already remembered." });
    const [first] = (await memoriesOf(actor)).rows;
    shows(await forgetMemory({ id: first!.id }, { actor }));
    expect((await memoriesOf(actor)).rows.map((m) => m.body)).toEqual(["Prefers short answers", "Sells handmade candles"]);
    shows(await setMemory({ on: false }, { actor }));
    let offered: string[] = []; let system = "";
    setEngineForTests(model(async (req) => { offered = req.tools.map((t) => t.name); system = req.system; return "ok"; }));
    await turn(actor, "hello");
    expect(offered).not.toContain("memory_save");
    expect(system).not.toContain("Prefers short answers");
    expect(await remember({ body: "Something new" }, { actor })).toMatchObject({ ok: false, says: "Memory is off in your settings, so nothing is kept." });
    expect((await memoriesOf(actor, { evenOff: true })).rows).toHaveLength(2); // still listed in Settings, to forget
    expect(shows(await forgetMemory({ all: true }, { actor }))).toBeUndefined();
    expect((await memoriesOf(actor, { evenOff: true })).rows).toHaveLength(0);
  });

  it("is the person's for this company alone, and keeps at most the newest MEMORY_CAP", async () => {
    const { p, actor } = await member();
    const elsewhere = await actorFor(p.id, (await makeCompany(p.id)).id, "owner");
    const q = await makePerson(); const stranger = await actorFor(q.id, (await makeCompany(q.id)).id, "owner");
    shows(await remember({ body: "Fact for the first company" }, { actor }));
    expect((await memoriesOf(elsewhere)).rows).toEqual([]);
    const mine = (await memoriesOf(actor)).rows[0]!;
    expect(await forgetMemory({ id: mine.id }, { actor: stranger })).toMatchObject({ ok: false });
    for (let i = 0; i < MEMORY_CAP + 2; i++) await db().insertInto("agent_memories").values({ id: crypto.randomUUID(), person_id: p.id, company_id: actor.companyId!, body: `Old fact ${i}`, created_at: new Date(Date.now() - 1e9 + i) }).execute();
    shows(await remember({ body: "The newest fact" }, { actor }));
    const live = await db().selectFrom("agent_memories").select("body").where("person_id", "=", p.id).where("company_id", "=", actor.companyId!).where("forgotten_at", "is", null).execute();
    expect(live).toHaveLength(MEMORY_CAP);
    expect(live.map((m) => m.body)).toContain("The newest fact");
  });
});

describe("a lasting look preference", () => {
  it("is asked to be saved with memory_save, with or without earlier memories", () => {
    for (const rows of [[], [{ id: "i", body: "Runs a cafe" }]]) expect(memoryLine(rows)).toMatch(/lasting preference about how their site or a piece looks/);
  });
});

