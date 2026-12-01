// The Studio opens a project when asked (Kirill, 2026-12-01: "if i ask the studio to open a new project … sometimes it cannot do it"):
// projects_create and projects_fromPlan are tools outside a project's conversation, drawn as a card, and the press opens the project.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import type { Actor } from "@/core/session";
import { confirmProposal } from "@/core/agent/proposals";
import { callTool, actOf, specs } from "../catalogue";
import { systemFor, OPEN_LINE, NEXT_STEPS_LINE } from "../loop";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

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
});
