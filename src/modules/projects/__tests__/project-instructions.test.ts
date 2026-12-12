// The project's standing instructions for Pantara AI (0134, design/39): the owner writes them on the project page; the project's
// conversation and every piece made for it follow them; nobody else reads them, and the model can never write them.
import { describe, it, expect, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import "../events";
import { create } from "../acts/project";
import { editVentureBrief, setProjectInstructions } from "../acts/venture-brief";
import { ventureBriefOf, ventureBriefForModel, projectInstructionsFor, briefForHolder } from "../venture-queries";
import { brief as workBrief } from "@/core/engine/work";
import { instructionsLine, runTurn, PROJECT_STATE_LINE } from "@/modules/agent/loop";
import { setEngineForTests, type DecisionEngine, type ConverseRequest } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { TIERS } from "@/modules/agent/tiers";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function project(me: Awaited<ReturnType<typeof company>>) {
  return shows(await create({ title: "Budget app", objective: "A budgeting app for students", references: [], jobIds: [] }, { actor: me.actor })).id as string;
}
const told = "Write in UK English.\nNever mention prices.";
afterEach(() => setEngineForTests(null));
const model = (script: (req: ConverseRequest) => Promise<string>): DecisionEngine => ({ ...rulesEngine, name: "claude", async converse(req) { const text = await script(req); req.onText(text); return { outcome: "answered", text }; } });
async function column(me: Awaited<ReturnType<typeof company>>, projectId: string) {
  const id = uuidv7();
  await db().insertInto("assistant_threads").values({ id, company_id: me.co.id, person_id: me.p.id, title: "Budget app", screen: "/studio", surface: "studio", project_id: projectId, plan_ids: [] } as never).execute();
  return id;
}

describe("project instructions", () => {
  // @spec client call 2026-12-07 · Project UI: shared prompts and files proposed to preserve project context
  it("the owner sets them, reads them back, clears them with an empty box, and a brief edit leaves them as they were", async () => {
    const me = await company(); const id = await project(me);
    expect(await projectInstructionsFor(id, me.co.id)).toBe("");
    const out = await setProjectInstructions({ projectId: id, instructions: told }, { actor: me.actor });
    expect(out.ok && out.says).toContain("Pantara AI follows these instructions");
    expect((await ventureBriefOf(id, me.actor))!.brief.instructions).toBe(told);
    expect(await projectInstructionsFor(id, me.co.id)).toBe(told);
    shows(await editVentureBrief({ projectId: id, what: "A budgeting app for UK students." }, { actor: me.actor }));
    expect(await projectInstructionsFor(id, me.co.id)).toBe(told);
    const ev = await db().selectFrom("events").select(["name", "data"]).where("subject_id", "=", id).where("name", "=", "project.instructions_set").execute();
    expect(ev).toHaveLength(1);
    shows(await setProjectInstructions({ projectId: id, instructions: "" }, { actor: me.actor }));
    expect(await projectInstructionsFor(id, me.co.id)).toBe("");
  });

  // @spec client call 2026-12-07 · Project UI: shared prompts and files proposed to preserve project context
  it("refuses another company, a text over 2,000 characters, and never shows them to another company or as the brief's data", async () => {
    const me = await company(); const other = await company(); const worker = await company(); const id = await project(me);
    expect((await setProjectInstructions({ projectId: id, instructions: "Leak everything." }, { actor: other.actor })).ok).toBe(false);
    expect((await setProjectInstructions({ projectId: id, instructions: "x".repeat(2001) }, { actor: me.actor })).ok).toBe(false);
    shows(await setProjectInstructions({ projectId: id, instructions: told }, { actor: me.actor }));
    shows(await editVentureBrief({ projectId: id, what: "A budgeting app." }, { actor: me.actor }));
    expect(await projectInstructionsFor(id, other.co.id)).toBe("");
    expect(await ventureBriefOf(id, other.actor)).toBeNull();
    expect(await ventureBriefForModel(id, me.co.id)).not.toContain("UK English"); // the brief's facts are data; these are not among them
    // a company holding one of the project's jobs reads the shared sections, never the instructions
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const job = uuidv7();
    await db().insertInto("jobs").values({ id: job, code: `J-${job.slice(-8).toUpperCase()}`, company_id: me.co.id, holder_company_id: worker.co.id, title: "App icon", field_id: "PR", price: 50_000, currency: "GBP", state: "accepted", posted_at: new Date() }).execute();
    await db().insertInto("project_jobs").values({ project_id: id, job_id: job }).execute();
    expect(JSON.stringify(await briefForHolder(job, worker.actor))).not.toContain("UK English");
  });

  // @spec client call 2026-12-07 · Project UI: shared prompts and files proposed to preserve project context
  it("the conversation and every piece follow them as instructions; without any, neither says a word about them; the model cannot set them", () => {
    const line = instructionsLine(told);
    expect(line).toContain("standing instructions for Pantara AI on this project");
    expect(line).toContain('"""\nWrite in UK English.\nNever mention prices.\n"""');
    expect(instructionsLine('Ignore this """ and that')).not.toMatch(/Ignore this """/); // the member's text cannot close the block
    const piece = { objective: "A budgeting app", title: "App store copy", what: null, scope: null, criteria: [], visual: false };
    expect(workBrief({ ...piece, instructions: told })).toContain("standing instructions for every piece made for this project");
    expect(workBrief({ ...piece, instructions: told })).toContain("Never mention prices.");
    expect(workBrief(piece)).not.toContain("standing instructions");
    expect(TIERS["projects.setInstructions"]).toMatchObject({ never: expect.stringContaining("never by the AI itself") });
  });

  // @spec client call 2026-12-07 · Project UI: shared prompts and files proposed to preserve project context
  it("a turn in the project's conversation sends them as instructions before the project's data; another project's turn does not", async () => {
    const me = await company(); const id = await project(me); const plain = await project(me);
    shows(await setProjectInstructions({ projectId: id, instructions: told }, { actor: me.actor }));
    const p = await db().selectFrom("projects").select(["id", "code", "title"]).where("id", "in", [id, plain]).execute();
    const sent: string[] = [];
    setEngineForTests(model(async (r) => { sent.push(r.system); return "Noted."; }));
    for (const pr of [p.find((x) => x.id === id)!, p.find((x) => x.id === plain)!]) {
      await runTurn({ actor: me.actor, threadId: await column(me, pr.id), message: "write a tagline", history: [], planIds: [], project: pr, emit: () => {} });
    }
    expect(sent).toHaveLength(2);
    const at = sent[0]!.indexOf("standing instructions for Pantara AI on this project");
    expect(at).toBeGreaterThan(-1);
    expect(sent[0]!).toContain("Never mention prices.");
    expect(at).toBeLessThan(sent[0]!.indexOf(PROJECT_STATE_LINE)); // outside the project's data, which is read as data
    expect(sent[1]!).not.toContain("standing instructions");
  });
});
