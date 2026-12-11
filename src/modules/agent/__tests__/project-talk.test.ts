// @spec call 2026-12-07 40:05 · plan review 2026-12-09 · a project's conversations share what was settled, the planning one too
import { describe, it, expect, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { setEngineForTests, type DecisionEngine, type ConverseRequest } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import type { Actor } from "@/core/session";
import { runTurn, assemble, turnScope, contextFor, systemFor, PROJECT_STATE_LINE, PROJECT_TALK_LINE, ELSEWHERE_LINE } from "../loop";
import { elsewhere, projectTalk, TALK_CHARS } from "../queries";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

afterEach(() => setEngineForTests(null));
const model = (script: (req: ConverseRequest) => Promise<string>): DecisionEngine => ({ ...rulesEngine, name: "claude", async converse(req) { const text = await script(req); req.onText(text); return { outcome: "answered", text }; } });
const day = (n: number) => new Date(Date.UTC(2026, 11, n, 12));

async function thread(actor: Actor, title: string, o: { projectId?: string; planIds?: string[]; companyId?: string; personId?: string } = {}) {
  const id = uuidv7();
  await db().insertInto("assistant_threads").values({ id, company_id: o.companyId ?? actor.companyId!, person_id: o.personId ?? actor.personId, title, screen: "/studio", surface: "studio", project_id: o.projectId ?? null, plan_ids: o.planIds ?? [] } as never).execute();
  return id;
}
const said = (threadId: string, turns: [string, string, Date][]) => db().insertInto("assistant_turns").values(turns.map(([role, body, at]) => ({ id: uuidv7(), thread_id: threadId, role, body, created_at: at }))).execute();

async function bakery() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  const actor = await actorFor(p.id, co.id, "owner");
  const projectId = uuidv7();
  await db().insertInto("projects").values({ id: projectId, code: `P-T${projectId.slice(-5).toUpperCase()}`, company_id: co.id, title: "Hearth & Crumb", objective: "Open a bakery in Bristol" }).execute();
  const planId = uuidv7();
  await db().insertInto("studio_plans").values({ id: planId, company_id: co.id, person_id: p.id, project_id: projectId, objective: "Open a bakery in Bristol", state: "draft", rows: JSON.stringify([]) }).execute();
  const planning = await thread(actor, "Bakery idea", { planIds: [planId] });
  await said(planning, [["member", "We'll sell sourdough only", day(1)], ["assistant", "Done: the menu is sourdough only.", day(1)]]);
  const column = await thread(actor, "Hearth & Crumb", { projectId });
  const later = await thread(actor, "Menu talk", { projectId });
  await said(later, [["member", "Add croissants to the menu after all", day(3)]]);
  return { actor, co, projectId, planId, planning, column, later, project: { id: projectId, code: "P-T", title: "Hearth & Crumb" } };
}

describe("the project's other conversations", () => {
  it("reach the column under their own line, after the state, dated in order with the later-wins rule, and no other project's conversation does", async () => {
    const b = await bakery();
    const other = await thread(b.actor, "Wallet app"); // the same person's other work stays background
    await said(other, [["member", "Plan a crypto wallet", day(2)]]);
    let req: ConverseRequest | null = null;
    setEngineForTests(model(async (r) => { req = r; return "Sourdough, and croissants since."; }));
    await runTurn({ actor: b.actor, threadId: b.column, message: "what did we settle about the menu?", history: [], planIds: [], project: b.project, emit: () => {} });
    const sys = (req as unknown as ConverseRequest).system;
    const talkAt = sys.indexOf(PROJECT_TALK_LINE);
    expect(talkAt).toBeGreaterThan(sys.indexOf(PROJECT_STATE_LINE));
    expect(sys).toContain("the later date wins");
    const talk = sys.slice(talkAt, sys.indexOf("</record>", talkAt));
    expect(talk).toContain("We'll sell sourdough only");
    expect(talk.indexOf('Earlier conversation "Menu talk", last on 2026-12-03')).toBeLessThan(talk.indexOf('Planned in "Bakery idea", last on 2026-12-01'));
    expect(sys).not.toContain(ELSEWHERE_LINE); // another project's plans are never read here (status report 2026-12-11, B06)
    expect(sys).not.toContain("Wallet app");
    expect(sys.slice(0, (req as unknown as ConverseRequest).staticChars)).not.toContain("sourdough"); // never in the cached rules
  });

  it("keep what Pantara AI suggested while planning, so the project's chat can say it back (B06)", async () => {
    const b = await bakery();
    await said(b.planning, [["member", "Suggest two brand colours", day(2)], ["assistant", "Navy #1B2A49 for trust and green #2E7D32 for growth. Shall I plan it with these?", day(2)]]);
    const t = await projectTalk(b.actor, b.projectId, b.column);
    expect(t.text).toContain("- Pantara AI said: Navy #1B2A49 for trust and green #2E7D32 for growth.");
    expect(t.text).toContain("- Done: the menu is sourdough only."); // an outcome stays an outcome, never quoted as a reply
    expect(t.text.match(/Pantara AI said: Done/)).toBeNull();
    expect(PROJECT_TALK_LINE).toContain("never guess it and never answer with another project's details");
  });

  it("keep a suggestion made late in a long reply, after a refusal said several times (live check 2026-12-11)", async () => {
    const b = await bakery();
    const no = "Pantara AI does not make that on its own: it is work for a supplier. Describe the goal and I can plan it as jobs. ";
    await said(b.planning, [["member", "Go with what is usual", day(2)], ["assistant", `${no.repeat(4)}${"Here is one more thing about how the jobs would run. ".repeat(3)}${"x".repeat(700)}. I can retry them with navy and green.`, day(2)]]);
    const t = await projectTalk(b.actor, b.projectId, b.column);
    expect(t.text).toContain("I can retry them with navy and green.");
    expect(t.text.match(/it is work for a supplier/g)).toHaveLength(1);
  });

  it("a teammate's and another company's conversations about the same plan add nothing", async () => {
    const b = await bakery();
    const mate = await makePerson();
    await db().insertInto("memberships").values({ id: uuidv7(), person_id: mate.id, company_id: b.co.id, role: "member" } as never).execute().catch(() => {});
    const theirs = await thread(b.actor, "Teammate's bakery notes", { planIds: [b.planId], personId: mate.id });
    await said(theirs, [["member", "Teammate secret: gluten free", day(4)]]);
    const p2 = await makePerson(); const co2 = await makeCompany(p2.id);
    const foreign = await thread(b.actor, "Foreign", { planIds: [b.planId], projectId: b.projectId, companyId: co2.id, personId: p2.id });
    await said(foreign, [["member", "Foreign secret", day(4)]]);
    const t = await projectTalk(b.actor, b.projectId, b.column);
    expect(t.text).not.toMatch(/secret/);
    expect(t.ids.sort()).toEqual([b.planning, b.later].sort());
    expect((await projectTalk(await actorFor(p2.id, co2.id, "owner"), b.projectId, foreign)).text).toBe(""); // not their project
  });

  it("holds to its cap, newest kept, at most four conversations", async () => {
    const b = await bakery();
    for (let k = 0; k < 5; k++) {
      const id = await thread(b.actor, `Bulk ${k}`, { projectId: b.projectId });
      await said(id, Array.from({ length: 200 }, (_, i) => ["member", `Bulk ${k} ask ${i} ${"x".repeat(150)}`, new Date(day(5 + k).getTime() + i * 1000)] as [string, string, Date]));
    }
    const t = await projectTalk(b.actor, b.projectId, b.column);
    expect(t.text.length).toBeLessThanOrEqual(TALK_CHARS);
    expect(t.text).toContain("Bulk 4 ask 199");
    expect(t.text).not.toContain("Bulk 0");
    expect(t.ids.length).toBeLessThanOrEqual(4);
    expect(await elsewhere(b.actor, b.column)).toContain("Bulk 0"); // positional calls still read every other conversation
  });

  it("keeps the cached rules fixed, adds nothing to a job's turn, and the meter counts it", async () => {
    const b = await bakery();
    const a = { actor: b.actor, threadId: b.column, message: "", history: [], planIds: [], project: b.project };
    const got = await assemble(a, await turnScope(a));
    expect(got.staticChars).toBe(systemFor(b.actor, [], b.project, null, false, undefined, "plain").length);
    expect(got.system).toContain(PROJECT_TALK_LINE);
    const job = await assemble({ ...a, project: null, job: { id: uuidv7(), code: "J-1", title: "J" } }, await turnScope({ ...a, project: null }));
    expect(job.system).not.toContain(PROJECT_TALK_LINE);
    const talk = await projectTalk(b.actor, b.projectId, b.column);
    expect(got.sizes.scope).toBeGreaterThanOrEqual(talk.text.length);
    expect((await contextFor(b.column, b.actor, undefined))).not.toBeNull();
  });
});
