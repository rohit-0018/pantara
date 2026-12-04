// The Studio opens a project when asked (Kirill, 2026-12-01: "if i ask the studio to open a new project … sometimes it cannot do it"):
// projects_create and projects_fromPlan are tools outside a project's conversation, drawn as a card, and the press opens the project.
import { describe, it, expect, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import type { Actor } from "@/core/session";
import { confirmProposal } from "@/core/agent/proposals";
import { callTool, actOf, specs } from "../catalogue";
import { fromPieces } from "@/modules/projects/acts/project";
import { systemFor, runTurn, OPEN_LINE, NEXT_STEPS_LINE, ASKS_PROJECT } from "../loop";
import { pieceGroups } from "../queries";
import { aiWorkById, workLive } from "@/modules/studio/ai-queries";
import { say } from "../acts/say";
import { setEngineForTests, type DecisionEngine, type ConverseRequest } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import type { Part } from "@/core/agent/turns";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

afterEach(() => setEngineForTests(null));
const model = (script: (req: ConverseRequest) => Promise<string>): DecisionEngine => ({ ...rulesEngine, name: "claude", async converse(req) { const text = await script(req); req.onText(text); return { outcome: "answered", text }; } });

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  return { co, actor: await actorFor(p.id, co.id, "owner") };
}
async function thread(actor: Actor) {
  const id = uuidv7();
  await db().insertInto("assistant_threads").values({ id, company_id: actor.companyId!, person_id: actor.personId, title: "t", screen: "/studio", surface: "studio" }).execute();
  return id;
}
const projectsOf = (companyId: string) => db().selectFrom("projects").select(["id", "title", "objective"]).where("company_id", "=", companyId).execute();

describe("opening a project from the Studio", () => {
  it("is offered in the Studio, never inside a project's or a job's conversation", () => {
    const names = specs(false).map((s) => s.name);
    expect(names).toEqual(expect.arrayContaining(["projects_create", "projects_fromPlan"]));
    for (const scope of [true, "job"] as const) expect(specs(scope).map((s) => s.name)).not.toContain("projects_create");
  });

  it("draws a card, and the press opens an empty project with the member's goal", async () => {
    const { co, actor } = await company(); const t = await thread(actor);
    const said = "open a new project for my coffee shop in Leeds";
    const c = await callTool("projects_create", { title: "Coffee shop in Leeds", objective: "Open a coffee shop in Leeds", intent: said }, { actor, threadId: t, memberSaid: [said] });
    expect(c.kind).toBe("proposed");
    if (c.kind !== "proposed") return;
    expect(c.card.title).toContain("Coffee shop in Leeds");
    expect(await projectsOf(co.id)).toHaveLength(0); // nothing until the press
    const r = await confirmProposal(c.proposal.id, actor, actOf);
    expect(r.ok).toBe(true);
    expect(await projectsOf(co.id)).toEqual([expect.objectContaining({ title: "Coffee shop in Leeds", objective: "Open a coffee shop in Leeds" })]);
  });

  it("is not drawn when the member never asked for a project", async () => {
    const { co, actor } = await company(); const t = await thread(actor);
    const c = await callTool("projects_create", { title: "Coffee shop", intent: "open a project" }, { actor, threadId: t, memberSaid: ["what does a coffee shop cost to run?"] });
    expect(c.kind).toBe("refused");
    expect(await projectsOf(co.id)).toHaveLength(0);
  });

  it("gathers the conversation's own pieces (a logo, a website) into one project on the press, and nobody else's (owner 2026-12-03)", async () => {
    // @spec owner 2026-12-03 · "what if I want the logo and website job to be part of one single project"
    const { co, actor } = await company(); const t = await thread(actor);
    const piece = async (objective: string, person = actor.personId) => { const id = uuidv7(); await db().insertInto("studio_plans").values({ id, company_id: co.id, person_id: person, objective, state: "draft", path: "piece", rows: JSON.stringify([]) }).execute(); return id; };
    const logo = await piece("Spoke & Chain logo"), site = await piece("Spoke & Chain website");
    await db().updateTable("assistant_threads").set({ plan_ids: [logo, site] }).where("id", "=", t).execute();
    const said = "make the logo and the website one project";
    const c = await callTool("projects_fromPieces", { title: "Spoke & Chain", intent: said }, { actor, threadId: t, memberSaid: [said] });
    expect(c.kind).toBe("proposed");
    if (c.kind !== "proposed") return;
    expect(c.card.lines.join(" ")).toContain("2 pieces");
    expect(await projectsOf(co.id)).toHaveLength(0);
    expect((await confirmProposal(c.proposal.id, actor, actOf)).ok).toBe(true);
    const [p] = await projectsOf(co.id);
    expect(p).toMatchObject({ title: "Spoke & Chain" });
    const homes = await db().selectFrom("studio_plans").select("project_id").where("id", "in", [logo, site]).execute();
    expect(homes.every((h) => h.project_id === p!.id)).toBe(true);
    const other = await makePerson();
    const theirs = await piece("Their logo", other.id);
    const r = await fromPieces({ planIds: [theirs], title: "Not mine" }, { actor });
    expect(r).toMatchObject({ ok: false });
  });

  it("is told to the model in the Studio only", () => {
    const actor = { companyName: "Co" } as Actor;
    expect(systemFor(actor, [])).toContain(OPEN_LINE);
    expect(systemFor(actor, [], { id: "x", code: "P-RJ1", title: "P" })).not.toContain(OPEN_LINE);
  });

  it("next steps are asked for as who does each, Pantara AI, software or people, in a project too but not in a job", () => {
    const actor = { companyName: "Co" } as Actor;
    expect(systemFor(actor, [])).toContain(NEXT_STEPS_LINE);
    expect(systemFor(actor, [], { id: "x", code: "P-RJ1", title: "P" })).toContain(NEXT_STEPS_LINE);
    expect(systemFor(actor, [], null, { id: "x", code: "J-1", title: "J" })).not.toContain(NEXT_STEPS_LINE);
  });

  it("a project card the member's message asked for starts by itself; one from a bare yes waits for its press (owner 2026-12-03)", async () => {
    // @spec owner 2026-12-03 · "why is this again asking in the conversation for open project if I have already mentioned"
    const { actor } = await company();
    const cardFor = async (message: string, history: { role: "member" | "assistant"; body: string }[], intent: string) => {
      const s = shows(await say({ threadId: null, message }, { actor })) as { threadId: string };
      setEngineForTests(model(async (req) => { await req.call("projects_create", { title: "Petal Post", intent }); return ""; }));
      const r = await runTurn({ actor, threadId: s.threadId, message, history, planIds: [], emit: () => {} });
      return r.parts.find((p): p is Extract<Part, { type: "proposal" }> => p.type === "proposal");
    };
    const asked = "merge both the jobs into one project and then open that project";
    expect(await cardFor(asked, [], asked)).toMatchObject({ act: "projects.create", auto: true });
    const s = shows(await say({ threadId: null, message: "make a logo and a website" }, { actor })) as { threadId: string };
    const piece = async (o: string) => { const id = uuidv7(); await db().insertInto("studio_plans").values({ id, company_id: actor.companyId!, person_id: actor.personId, objective: o, state: "draft", path: "piece", rows: JSON.stringify([]) }).execute(); return id; };
    const ids = [await piece("Hearth logo"), await piece("Hearth website")];
    await db().updateTable("assistant_threads").set({ plan_ids: ids }).where("id", "=", s.threadId).execute();
    const merge = "Merge both the jobs into one project and open it";
    setEngineForTests(model(async (req) => { await req.call("projects_fromPieces", { title: "Hearth & Crumb", intent: merge }); return ""; }));
    const r = await runTurn({ actor, threadId: s.threadId, message: merge, history: [], planIds: ids, emit: () => {} });
    expect(r.parts.find((p) => p.type === "proposal")).toMatchObject({ act: "projects.fromPieces", auto: true });
    const opened = "open a project for Petal Post";
    expect((await cardFor("yes", [{ role: "member", body: opened }, { role: "assistant", body: "Shall I open it?" }], opened))?.auto).toBeUndefined();
    expect(ASKS_PROJECT("Merge both jobs into one project and open it")).toBe(true);
    expect(ASKS_PROJECT("Don't make a project yet")).toBe(false);
    expect(ASKS_PROJECT("Should I make a project for this?")).toBe(false);
    expect(ASKS_PROJECT("What is a project?")).toBe(false);
    expect(ASKS_PROJECT("Make a logo for my project")).toBe(false);
    expect(ASKS_PROJECT("I want you to merge both the jobs into one project and then open that project")).toBe(true);
    expect(ASKS_PROJECT("Open a new project for my bike repair shop")).toBe(true);
    // a message about a project that exists, or about where to put a piece, never starts a new one by itself (review of #49)
    for (const m of ["open my projects", "Open the project page please", "start the project tomorrow", "Put the logo into the project", "open that project"])
      expect(ASKS_PROJECT(m)).toBe(false);
  });

  it("the canvas shows pieces gathered into one project as that project, and keeps tabs otherwise (owner 2026-12-03)", async () => {
    // @spec owner 2026-12-03 · "on the right side also it should have created a single project and shown it"
    const { co, actor } = await company(); const t = await thread(actor);
    const plan = async (objective: string, path: string) => { const id = uuidv7(); await db().insertInto("studio_plans").values({ id, company_id: co.id, person_id: actor.personId, objective, state: "draft", path, rows: JSON.stringify([]) }).execute(); return id; };
    const logo = await plan("Petal Post logo", "piece"), site = await plan("Petal Post website", "piece"), cut = await plan("Open the shop", "cut");
    expect(await pieceGroups([logo, site], actor)).toEqual([]); // in no project yet
    await db().updateTable("assistant_threads").set({ plan_ids: [logo, site] }).where("id", "=", t).execute();
    const said = "put the logo and the website in one project";
    const c = await callTool("projects_fromPieces", { title: "Petal Post", intent: said }, { actor, threadId: t, memberSaid: [said] });
    if (c.kind !== "proposed") throw new Error(c.kind);
    await confirmProposal(c.proposal.id, actor, actOf);
    const [g] = await pieceGroups([logo, site], actor);
    expect(g).toMatchObject({ title: "Petal Post", code: expect.stringMatching(/^P-/), planIds: [logo, site] });
    // a piece in a project opens there with the piece open, not on a page of its own (client 2026-12-04: "so many pages")
    const made = uuidv7();
    await db().insertInto("studio_ai_works").values({ id: made, company_id: co.id, person_id: actor.personId, plan_id: site, seq: 1, kind: "site", title: "Petal Post website", state: "done", credits: 25, body: "# Site" } as never).execute();
    expect((await aiWorkById(made, co.id))?.href).toBe(`/projects/${g!.code}?open=${made}`);
    expect((await workLive(made, co.id))?.project).toBe(g!.code);
    const newer = uuidv7();
    await db().insertInto("studio_ai_works").values({ id: newer, company_id: co.id, person_id: actor.personId, plan_id: site, seq: 1, kind: "site", title: "Petal Post website", state: "done", credits: 25, body: "# Site", root_id: made, version: 2, created_at: new Date(Date.now() + 60_000) } as never).execute();
    expect((await aiWorkById(made, co.id))?.href).toBe(`/studio/${site}/ai/${made}`); // an older version keeps its own page: the project opens only the newest
    await db().updateTable("studio_plans").set({ project_id: g!.id }).where("id", "=", cut).execute();
    // another business's pieces and a cut plan keep their own tabs beside the project's one (owner 2026-12-03)
    const others = await Promise.all(["Wick & Wax logo", "Wick & Wax website", "Wick & Wax labels", "Fern menu", "Fern website", "Fern signs"].map((o) => plan(o, "piece")));
    const all = [logo, ...others.slice(0, 3), site, cut, ...others.slice(3)];
    expect(await pieceGroups(all, actor)).toEqual([expect.objectContaining({ id: g!.id, planIds: [logo, site] })]);
    expect(await pieceGroups([logo, ...others], actor)).toEqual([]); // one piece of a project is just that piece
    const { co: other, actor: stranger } = await company();
    expect(other.id).not.toBe(co.id);
    expect(await pieceGroups([logo, site], stranger)).toEqual([]); // another company's plans group into nothing
  });
});
