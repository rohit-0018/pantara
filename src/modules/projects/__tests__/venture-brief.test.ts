// The venture brief (design/39): the owner writes it, Pantara AI proposes and the owner decides, the project's own company reads all of
// it, a company holding one of its jobs reads only the shared sections and only while it holds the job, and Pantara AI's pieces read it.
import { describe, it, expect } from "vitest";
import { db, tx } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import "../events";
import { create } from "../acts/project";
import { editVentureBrief, proposeVentureBrief, decideVentureBrief } from "../acts/venture-brief";
import { ventureBriefOf, briefForHolder, ventureBriefForModel } from "../venture-queries";
import { projectContext } from "../queries";
import { proposeBrandName } from "../jobs";
import { brief as workBrief } from "@/core/engine/work";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function project(me: Awaited<ReturnType<typeof company>>) {
  const out = shows(await create({ title: "Budget app", objective: "A budgeting app for students", references: ["https://example.com/deck"], jobIds: [] }, { actor: me.actor }));
  return out.id as string;
}
async function jobIn(projectId: string, poster: string, holder: string | null, state: string) {
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
  const id = uuidv7();
  await db().insertInto("jobs").values({ id, code: `J-${id.slice(-8).toUpperCase()}`, company_id: poster, holder_company_id: holder, title: "App icon", field_id: "PR", price: 50_000, currency: "GBP", state, posted_at: new Date(), ...(holder && { accepted_at: new Date() }) } as never).execute();
  await db().insertInto("project_jobs").values({ project_id: projectId, job_id: id }).execute();
  return id;
}
const written = { what: "A budgeting app for UK students.", audience: "Students on a loan", positioning: "The only one that reads loan dates", brandName: "Penny", voice: "Plain and warm", decisions: ["iOS first", "No ads"] };

describe("venture brief", () => {
  // @spec client 2026-11-29 · Venture brief: a living document per venture, written by the owner
  it("keeps what the owner writes, and a decision kept keeps the day it was made", async () => {
    const me = await company(); const id = await project(me);
    shows(await editVentureBrief({ projectId: id, ...written }, { actor: me.actor }));
    const first = (await ventureBriefOf(id, me.actor))!.brief;
    expect(first).toMatchObject({ what: written.what, audience: written.audience, brandName: "Penny", voice: "Plain and warm", links: ["https://example.com/deck"] });
    expect(first.decisions.map((d) => d.text)).toEqual(["iOS first", "No ads"]);
    expect(first.shared).toEqual(["what", "audience", "positioning", "brand_name", "voice", "links"]);
    shows(await editVentureBrief({ projectId: id, decisions: ["No ads", "Launch in Leeds"], voice: "" }, { actor: me.actor }));
    const next = (await ventureBriefOf(id, me.actor))!.brief;
    expect(next.decisions.find((d) => d.text === "No ads")!.at).toBe(first.decisions.find((d) => d.text === "No ads")!.at);
    expect(next.decisions.map((d) => d.text)).toEqual(["No ads", "Launch in Leeds"]);
    expect(next).toMatchObject({ voice: null, brandName: "Penny" }); // an empty field clears it; a field not sent stays
  });

  it("refuses an outsider's edit and shows an outsider nothing", async () => {
    const me = await company(); const other = await company(); const id = await project(me);
    const out = await editVentureBrief({ projectId: id, what: "Taken over" }, { actor: other.actor });
    expect(out.ok).toBe(false);
    expect(await ventureBriefOf(id, other.actor)).toBeNull();
    expect(await db().selectFrom("venture_briefs").select("project_id").where("project_id", "=", id).executeTakeFirst()).toBeUndefined();
  });

  // @spec client 2026-11-29 · Venture brief: kept up to date by Pantara AI, each change a proposal the owner can see
  it("a proposal changes nothing until accepted; accepting writes it, dismissing leaves the brief as it was", async () => {
    const me = await company(); const id = await project(me);
    shows(await editVentureBrief({ projectId: id, voice: "Plain" }, { actor: me.actor }));
    const p1 = shows(await proposeVentureBrief({ projectId: id, section: "voice", body: "Plain, warm, never salesy", why: "Settled in the chat" }, { actor: me.actor })) as { proposalId: string };
    const p2 = shows(await proposeVentureBrief({ projectId: id, section: "decision", body: "Android after launch" }, { actor: me.actor })) as { proposalId: string };
    const p3 = shows(await proposeVentureBrief({ projectId: id, section: "audience", body: "Parents" }, { actor: me.actor })) as { proposalId: string };
    const before = (await ventureBriefOf(id, me.actor))!;
    expect(before.brief.voice).toBe("Plain");
    expect(before.proposals.map((p) => p.section)).toEqual(["voice", "decision", "audience"]);
    shows(await decideVentureBrief({ proposalId: p1.proposalId, accept: true }, { actor: me.actor }));
    shows(await decideVentureBrief({ proposalId: p2.proposalId, accept: true }, { actor: me.actor }));
    shows(await decideVentureBrief({ proposalId: p3.proposalId, accept: false }, { actor: me.actor }));
    const after = (await ventureBriefOf(id, me.actor))!;
    expect(after.brief).toMatchObject({ voice: "Plain, warm, never salesy", audience: null });
    expect(after.brief.decisions.map((d) => d.text)).toEqual(["Android after launch"]);
    expect(after.proposals).toEqual([]);
    const again = await decideVentureBrief({ proposalId: p3.proposalId, accept: true }, { actor: me.actor });
    expect(again).toMatchObject({ ok: false, code: "decided" });
  });

  it("refuses a proposal the brief already says, the same one twice, and an outsider's", async () => {
    const me = await company(); const other = await company(); const id = await project(me);
    shows(await editVentureBrief({ projectId: id, brandName: "Penny" }, { actor: me.actor }));
    expect(await proposeVentureBrief({ projectId: id, section: "brand_name", body: "Penny" }, { actor: me.actor })).toMatchObject({ ok: false, code: "unchanged" });
    shows(await proposeVentureBrief({ projectId: id, section: "brand_name", body: "Pennywise" }, { actor: me.actor }));
    expect(await proposeVentureBrief({ projectId: id, section: "brand_name", body: "Pennywise" }, { actor: me.actor })).toMatchObject({ ok: false, code: "duplicate" });
    expect((await proposeVentureBrief({ projectId: id, section: "what", body: "Mine now" }, { actor: other.actor })).ok).toBe(false);
    const p = (await ventureBriefOf(id, me.actor))!.proposals;
    expect(p.map((x) => x.body)).toEqual(["Pennywise"]);
    expect(await decideVentureBrief({ proposalId: p[0]!.id, accept: true }, { actor: other.actor })).toMatchObject({ ok: false });
  });

  // @spec client 2026-11-29 · Venture brief: Market jobs as an attachment the worker sees once they hold the job
  it("a company holding one of the project's jobs reads the shared sections only, and only while it holds it", async () => {
    const me = await company(); const worker = await company(); const stranger = await company(); const id = await project(me);
    shows(await editVentureBrief({ projectId: id, ...written }, { actor: me.actor }));
    const open = await jobIn(id, me.co.id, null, "open");
    const held = await jobIn(id, me.co.id, worker.co.id, "accepted");
    const back = await jobIn(id, me.co.id, worker.co.id, "handed_back");
    expect(await briefForHolder(open, worker.actor)).toBeNull();
    expect(await briefForHolder(back, worker.actor)).toBeNull();
    expect(await briefForHolder(held, stranger.actor)).toBeNull();
    expect(await briefForHolder(held, me.actor)).toBeNull(); // the owner reads it on the project page, not as a holder
    const seen = (await briefForHolder(held, worker.actor))!;
    expect(seen.project).toBe("Budget app");
    expect(seen.sections.map((s) => s.key)).toEqual(["what", "audience", "positioning", "brand_name", "voice", "links"]);
    expect(seen.sections.some((s) => s.key === "decisions")).toBe(false); // decisions are not shared unless the owner says so
    shows(await editVentureBrief({ projectId: id, shared: ["what", "decisions"] }, { actor: me.actor }));
    expect((await briefForHolder(held, worker.actor))!.sections).toEqual([{ key: "what", text: written.what }, { key: "decisions", text: ["iOS first", "No ads"] }]);
    shows(await editVentureBrief({ projectId: id, shared: [] }, { actor: me.actor }));
    expect(await briefForHolder(held, worker.actor)).toBeNull();
  });

  it("Pantara AI reads the whole brief in the project's conversation and in its pieces; another company's project gives nothing", async () => {
    const me = await company(); const other = await company(); const id = await project(me);
    expect(await ventureBriefForModel(id, me.co.id)).toBe("");
    shows(await editVentureBrief({ projectId: id, ...written }, { actor: me.actor }));
    const text = await ventureBriefForModel(id, me.co.id);
    expect(text).toContain("Brand name: Penny");
    expect(text).toContain("Decisions made:\n- iOS first\n- No ads");
    expect(await ventureBriefForModel(id, other.co.id)).toBe("");
    expect((await projectContext(me.co.id, id))!.brief).toMatchObject({ ventureBrief: text });
    const prompt = workBrief({ objective: "A budgeting app", title: "App store copy", what: null, scope: null, criteria: [], visual: false, venture: text });
    expect(prompt).toContain("<record>\nWhat it is: A budgeting app for UK students.");
    expect(workBrief({ objective: "A budgeting app", title: "App store copy", what: null, scope: null, criteria: [], visual: false })).not.toContain("venture brief");
  });

  it("a brand Pantara AI made for the project proposes its name once, and nothing when the brief already has it", async () => {
    const me = await company(); const id = await project(me);
    const planId = uuidv7();
    await db().insertInto("studio_plans").values({ id: planId, company_id: me.co.id, person_id: me.p.id, objective: "A budgeting app", rows: JSON.stringify([]), state: "draft", project_id: id } as never).execute();
    const w = { planId, companyId: me.co.id, workId: uuidv7(), personId: me.p.id, name: "Penny" };
    await tx((t) => proposeBrandName(t, w));
    await tx((t) => proposeBrandName(t, { ...w, workId: uuidv7() }));
    const p = (await ventureBriefOf(id, me.actor))!.proposals;
    expect(p).toMatchObject([{ section: "brand_name", body: "Penny", source: "ai_work" }]);
    shows(await decideVentureBrief({ proposalId: p[0]!.id, accept: true }, { actor: me.actor }));
    await tx((t) => proposeBrandName(t, { ...w, workId: uuidv7() }));
    expect((await ventureBriefOf(id, me.actor))!.proposals).toEqual([]);
  });
});
