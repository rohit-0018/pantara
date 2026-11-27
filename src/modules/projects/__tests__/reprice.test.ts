// One price change across a project's jobs, from the Studio's card (design/29 §Projects).
import { describe, it, expect, beforeAll, vi } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { post } from "@/modules/jobs/acts/post";

import { create } from "../acts/project";
import { repriceJobs } from "../acts/reprice";
import { openProject, openJob } from "@/modules/agent/acts/open";
import { callTool, specs } from "@/modules/agent/catalogue";
import { confirmProposal } from "@/core/agent/proposals";
import { actOf } from "@/modules/agent/catalogue";
import { ongoingProjects, repricePlan, studioProjects } from "../queries";
import { bump } from "../reprice";
import { say } from "@/modules/agent/acts/say";
import { runTurn } from "@/modules/agent/loop";
import { setEngineForTests } from "@/core/ports/engine";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";

const who: { actor: unknown } = { actor: null };
vi.mock("@/core/session", () => ({ viewer: async () => who.actor }));
vi.mock("@/core/same-origin", () => ({ sameOrigin: () => true }));

const tomorrow = () => new Date(Date.now() + 86400_000);
async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
const job = async (actor: Awaited<ReturnType<typeof company>>["actor"], title: string, price: string) =>
  shows(await post({ title, description: "", fieldId: "PR", price, currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { kinds: ["fiat"], hold: "on_accept" } } as never, { actor })) as { jobId: string; code: string };
const priceOf = async (id: string) => String((await db().selectFrom("jobs").select("price").where("id", "=", id).executeTakeFirstOrThrow()).price);

beforeAll(async () => {
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
});

describe("repricing a project's jobs", () => {
  it("rounds half up to the minor unit and refuses a price that would be nothing", () => {
    // @spec §Studio · projects
    expect([100n, 200n, 300n].map((p) => bump(p, 10))).toEqual([110n, 220n, 330n]);
    expect(bump(105n, 10)).toBe(116n); // 115.5
    expect(bump(1n, 10)).toBe(1n); // 1.1
    expect(bump(5n, -10)).toBe(5n); // 4.5 rounds up
    expect(bump(1n, -90)).toBe(null); // 0.1 rounds to 0
  });

  it("raises each job by 10% (100, 200, 300 become 110, 220, 330), leaves a picked-up job and names it, and writes the same events as an edit", async () => {
    // @spec §Studio · projects · bulk price change
    const me = await company(), them = await company();
    const [a, b, c] = [await job(me.actor, "One", "100"), await job(me.actor, "Two", "200"), await job(me.actor, "Three", "300")];
    const held = await job(me.actor, "Held", "400");
    const p = shows(await create({ title: "Bridge", jobIds: [a.jobId, b.jobId, c.jobId, held.jobId] }, { actor: me.actor })) as { id: string };
    expect((await acceptNow({ jobId: held.jobId }, { actor: them.actor })).ok).toBe(true);
    const out = await repriceJobs({ projectId: p.id, percent: 10 }, { actor: me.actor });
    expect(out.ok).toBe(true);
    expect([await priceOf(a.jobId), await priceOf(b.jobId), await priceOf(c.jobId), await priceOf(held.jobId)]).toEqual(["110", "220", "330", "400"]);
    if (out.ok) { expect(out.says).toContain(`${held.code} (picked up)`); expect((out.shows as { changed: unknown[] }).changed).toHaveLength(3); }
    const events = await db().selectFrom("events").select("name").where("subject_id", "in", [a.jobId, held.jobId]).execute();
    expect(events.filter((e) => e.name === "job.edited")).toHaveLength(1);
    expect(await repriceJobs({ projectId: p.id, percent: 0 }, { actor: me.actor })).toMatchObject({ ok: false, code: "input" });
  });

  it("a project of another company can neither be repriced nor opened; with every job picked up nothing changes", async () => {
    // @spec §Studio · projects · visibility
    const me = await company(), other = await company(), taker = await company();
    const j = await job(me.actor, "Mine", "100");
    const p = shows(await create({ title: "Mine", jobIds: [j.jobId] }, { actor: me.actor })) as { id: string };
    expect(await repriceJobs({ projectId: p.id, percent: 10 }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-allowed" });
    expect(await openProject({ projectId: p.id }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect(await priceOf(j.jobId)).toBe("100");
    expect(await repricePlan(other.co.id, p.id, 10)).toEqual([]);
    await acceptNow({ jobId: j.jobId }, { actor: taker.actor });
    expect(await repriceJobs({ projectId: p.id, percent: 10 }, { actor: me.actor })).toMatchObject({ ok: false, code: "nothing-to-change" });
  });

  it("the Studio sidebar lists every project the company owns: one with no job yet as well, never another company's", async () => {
    const me = await company(), other = await company();
    const a = await job(me.actor, "Open one", "100");
    const live = shows(await create({ title: "Live", jobIds: [a.jobId] }, { actor: me.actor })) as { id: string };
    const empty = uuidv7();
    await db().insertInto("projects").values({ id: empty, code: `P-E${empty.slice(-5).toUpperCase()}`, company_id: me.co.id, title: "No jobs yet", objective: "" }).execute();
    expect(await ongoingProjects(me.co.id)).toMatchObject([{ id: live.id }]);
    const all = await studioProjects(me.co.id);
    expect(all.map((p) => p.id).sort()).toEqual([live.id, empty].sort());
    expect(all.find((p) => p.id === empty)).toMatchObject({ open: 0, working: 0, done: 0, jobs: [] });
    expect(all.find((p) => p.id === live.id)).toMatchObject({ open: 1, jobs: [{ id: a.jobId }] });
    expect(await studioProjects(other.co.id)).toEqual([]);
  });

  it("the sidebar lists the company's ongoing projects only, with open against in progress, and a thread scopes the agent to its project", async () => {
    // @spec §Studio · projects · scope
    const me = await company(), other = await company(), taker = await company();
    const [a, b] = [await job(me.actor, "Open one", "100"), await job(me.actor, "Taken one", "250")];
    const p = shows(await create({ title: "Scoped", jobIds: [a.jobId, b.jobId] }, { actor: me.actor })) as { id: string };
    await acceptNow({ jobId: b.jobId }, { actor: taker.actor });
    expect(await ongoingProjects(other.co.id)).toEqual([]);
    expect(await ongoingProjects(me.co.id)).toMatchObject([{ id: p.id, open: 1, working: 1, worth: [["GBP", 350n]] }]);
    const t = (await openProject({ projectId: p.id }, { actor: me.actor }) as { shows: { threadId: string } }).shows.threadId;
    expect((await openProject({ projectId: p.id }, { actor: me.actor }) as { shows: { threadId: string } }).shows.threadId).toBe(t);
    const ctx = { actor: me.actor, threadId: t, memberSaid: ["raise the price of each job in this project by 10%"], projectId: p.id };
    expect(specs(true).map((s) => s.name)).toEqual(expect.arrayContaining(["ai_results", "ask_member", "job_status", "jobs_edit", "my_jobs", "projects_repriceJobs", "studio_decompose", "studio_editRows", "studio_plan", "studio_postPlan", "studio_project", "studio_quoteAiWork", "studio_setBy", "studio_sizeAiChange", "suggest_replies", "market_prices", "show_chart", "show_board"])); // a project's Studio has every read /studio has (user 2026-11-26)
    expect(specs(true).map((s) => s.name)).not.toContain("find_template");
    expect(specs(false).some((s) => s.name === "projects_repriceJobs")).toBe(false);
    expect(await callTool("find_template", { objective: "raise", intent: "raise" }, ctx)).toMatchObject({ kind: "refused" });
    expect((await callTool("market_prices", { intent: "raise" }, ctx)).kind).toBe("read");
    expect(await callTool("projects_repriceJobs", { projectId: p.id, percent: 10, intent: "raise the price" }, { ...ctx, projectId: undefined })).toMatchObject({ kind: "refused" });
    const drawn = await callTool("projects_repriceJobs", { projectId: uuidv7(), percent: 10, intent: "raise the price of each job" }, ctx); // the model's id is ignored: the thread's project is used
    if (drawn.kind !== "proposed") throw new Error(JSON.stringify(drawn));
    expect(drawn.card.lines.join("|")).toContain("£1 to £1.10");
    expect(drawn.card.lines.join("|")).toContain("stays as it is, picked up");
    const elsewhere = await job(me.actor, "Elsewhere", "500");
    expect(await callTool("jobs_edit", { jobId: elsewhere.jobId, price: "600", intent: "raise the price" }, ctx)).toMatchObject({ kind: "refused" });
    expect(await callTool("job_status", { code: elsewhere.code, intent: "x" }, ctx)).toMatchObject({ kind: "refused" });
    const edit = await callTool("jobs_edit", { jobId: a.jobId, title: "Open one renamed", intent: "raise the price" }, ctx);
    expect(edit.kind).toBe("proposed");
    const done = await confirmProposal(drawn.proposal.id, me.actor, actOf);
    expect(done.ok).toBe(true);
    expect([await priceOf(a.jobId), await priceOf(b.jobId)]).toEqual(["110", "250"]);
  });

  it("without a model, a project conversation turns \"increase ... by 10%\" into one card and answers other questions from the project alone", async () => {
    // @spec §Studio · projects · scope
    setEngineForTests(null);
    const me = await company();
    const [a, b] = [await job(me.actor, "Alpha", "100"), await job(me.actor, "Beta", "200")];
    const p = shows(await create({ title: "Floor", jobIds: [a.jobId, b.jobId] }, { actor: me.actor })) as { id: string };
    const threadId = (await openProject({ projectId: p.id }, { actor: me.actor }) as { shows: { threadId: string } }).shows.threadId;
    const ask = async (message: string) => {
      const s = shows(await say({ threadId, message }, { actor: me.actor })) as { history: { role: "member" | "assistant"; body: string }[] };
      return runTurn({ actor: me.actor, threadId, message, history: s.history, planIds: [], project: { id: p.id, code: "P", title: "Floor" }, emit: () => {} });
    };
    const r = await ask("increase the price of each job in this project by 10%");
    expect(r.parts.filter((x) => x.type === "proposal")).toHaveLength(1);
    expect(await priceOf(a.jobId)).toBe("100");
    expect((await ask("how is it going?")).text).toContain("Floor: 2 open, 0 in progress");
  });
});

describe("fail closed", () => {
  it("refuses a bad percent before any card is drawn", async () => {
    // @spec §Studio · projects · scope
    const me = await company();
    const j = await job(me.actor, "Pct", "100");
    const p = shows(await create({ title: "Pct", jobIds: [j.jobId] }, { actor: me.actor })) as { id: string };
    const t = (await openProject({ projectId: p.id }, { actor: me.actor }) as { shows: { threadId: string } }).shows.threadId;
    const ctx = { actor: me.actor, threadId: t, memberSaid: ["change every price"], projectId: p.id };
    for (const percent of [0, 501, -91, 2.5, "10"]) expect(await callTool("projects_repriceJobs", { percent, intent: "change every price" }, ctx), String(percent)).toMatchObject({ kind: "refused" });
    expect((await db().selectFrom("agent_proposals").select("id").where("thread_id", "=", t).execute())).toHaveLength(0);
  });
});

describe("a held job's conversation", () => {
  it("opens only for the holder, answers about that job alone, and writes nothing", async () => {
    // @spec §Studio · jobs · scope
    const poster = await company(), holder = await company(), outsider = await company();
    const j = await job(poster.actor, "Wallet connect flow", "100");
    const k = await job(poster.actor, "Other", "100");
    await acceptNow({ jobId: j.jobId }, { actor: holder.actor });
    expect(await openJob({ jobId: j.jobId }, { actor: outsider.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect(await openJob({ jobId: j.jobId }, { actor: poster.actor })).toMatchObject({ ok: false, code: "not-found" });
    const t = (await openJob({ jobId: j.jobId }, { actor: holder.actor }) as { shows: { threadId: string } }).shows.threadId;
    expect((await openJob({ jobId: j.jobId }, { actor: holder.actor }) as { shows: { threadId: string } }).shows.threadId).toBe(t);
    expect(specs("job").map((s) => s.name).sort()).toEqual(["job_status", "my_jobs", "suggest_replies"]);
    const ctx = { actor: holder.actor, threadId: t, memberSaid: ["change the price"], jobId: j.jobId };
    expect(await callTool("jobs_edit", { jobId: j.jobId, price: "200", intent: "change the price" }, ctx)).toMatchObject({ kind: "refused", says: expect.stringContaining("Only the poster") });
    expect(await callTool("job_status", { code: k.code }, ctx)).toMatchObject({ kind: "refused" });
    expect(await callTool("job_status", { code: j.code }, ctx)).toMatchObject({ kind: "read" });
    expect(await priceOf(j.jobId)).toBe("100");
  });

  it("the turn route refuses a thread whose job is no longer held", async () => {
    // @spec §Studio · jobs · scope
    const poster = await company(), holder = await company();
    const j = await job(poster.actor, "Not held", "100");
    const threadId = uuidv7();
    await db().insertInto("assistant_threads").values({ id: threadId, company_id: holder.co.id, person_id: holder.p.id, title: "t", screen: "/studio", surface: "studio", job_id: j.jobId }).execute();
    who.actor = holder.actor;
    const { POST } = await import("@/app/api/studio/turn/route");
    const res = await POST(new Request("http://x/api/studio/turn", { method: "POST", body: JSON.stringify({ threadId, message: "how is it going" }) }));
    expect(res.status).toBe(403);
  });
});
