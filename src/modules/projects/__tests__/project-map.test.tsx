import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import path from "node:path";
import { db } from "@/core/db/client";
import "../events";
import { post } from "@/modules/jobs/acts/post";
import { accept } from "@/modules/jobs/acts/accept";
import { create } from "../acts/project";
import { overviewOf } from "../workspace-queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("@/app/_actions/studio", () => ({ setByAction: async () => ({ ok: true }), postPlanAction: async () => ({ ok: true }) }));
vi.mock("@/app/_actions/project-map", () => ({ moveBrickAction: async () => ({ ok: true }), addBrickAction: async () => ({ ok: true }), quoteRunAction: async () => ({ ok: true, quotes: [], total: 0, skipped: [] }), runProjectAction: async () => ({ ok: true, says: "" }) }));

import { ProjectMap } from "../ui/ProjectMap";
import { AiResults } from "../ui/AiResults";
import { runPlan, runPick, moveCheck, dropLinks } from "../ui/map-model";
import type { Brick } from "../workspace-queries";
import { BrickList } from "../ui/BrickList";

const brick = (seq: number, title: string, over: Partial<Brick> = {}) => ({
  planId: "plan-1", seq, title, price: "250000", currency: "GBP", after: [], unlocks: [], criteria: [], weeks: 2, weeksFrom: "default", priceFrom: "estimate", priceSource: null,
  suggested: null, capital: undefined, postedJobId: null, hue: { solid: "#000", room: "#eee", deep: "#111" }, fieldId: "DS", fieldName: "Design", scope: null, jobState: null, jobCode: null, ...over,
}) as unknown as Brick;
const ai = (by: "ai" | "market", work: NonNullable<Brick["ai"]>["work"] = null) => ({ can: true, mode: "full", what: "a logo", by, aiHours: 2, marketWeeks: 4, work }) as Brick["ai"];

describe("run project: what starts and what goes out", () => {
  it("starts the Pantara AI bricks switched on, posts the ready human ones, and holds those that wait on AI work not yet done", () => {
    const bricks = [brick(1, "Logo", { ai: ai("ai") }), brick(2, "Site", { after: [{ seq: 1, title: "Logo" }] }), brick(3, "Lease"), brick(4, "Fit-out", { after: [{ seq: 2, title: "Site" }] }), brick(5, "Menu", { ai: ai("market") }), brick(6, "Unpriced", { price: null })];
    const r = runPlan(bricks);
    expect(r.start.map((b) => b.seq)).toEqual([1]);
    expect(r.post.map((b) => b.seq)).toEqual([3, 5]);
    expect(r.held.map((b) => b.seq)).toEqual([2, 4]); // 4 waits on 2, which waits on the logo
  });
  it("releases the held bricks once the AI work is done, and leaves running work alone", () => {
    const done = runPlan([brick(1, "Logo", { ai: ai("ai", { id: "w", state: "done", href: "/studio/p/ai/w" }) }), brick(2, "Site", { after: [{ seq: 1, title: "Logo" }] })]);
    expect(done.start).toEqual([]); expect(done.post.map((b) => b.seq)).toEqual([2]);
    const going = runPlan([brick(1, "Logo", { ai: ai("ai", { id: "w", state: "running", href: "/studio/p/ai/w" }) }), brick(2, "Site", { after: [{ seq: 1, title: "Logo" }] })]);
    expect(going.start).toEqual([]); expect(going.running).toHaveLength(1); expect(going.held.map((b) => b.seq)).toEqual([2]);
  });
});

describe("what one press runs (client call 2026-11-07)", () => {
  const r = runPlan([brick(1, "Logo", { ai: ai("ai") }), brick(2, "Copy", { ai: ai("ai") }), brick(3, "Lease"), brick(4, "Site", { after: [{ seq: 1, title: "Logo" }] })]);
  it("everything: both AI bricks start, the ready one posts and the one waiting on the logo is held", () => {
    expect(runPick(r, "all", [])).toEqual({ start: [1, 2], post: [3], hold: [4] });
  });
  it("Pantara AI first: its bricks start and nothing is posted", () => {
    expect(runPick(r, "ai", [3])).toEqual({ start: [1, 2], post: [], hold: [] });
  });
  it("only what is picked", () => {
    expect(runPick(r, "pick", [2, 3])).toEqual({ start: [2], post: [3], hold: [] });
    expect(runPick(r, "pick", [])).toEqual({ start: [], post: [], hold: [] });
  });
});

describe("Pantara AI's results (client call 2026-11-07)", () => {
  const ws = [{ planId: "plan-1", at: "t", done: [], market: [], bricks: [brick(1, "Logo", { ai: ai("ai", { id: "w1", state: "done", href: "/studio/plan-1/ai/w1" }) }), brick(2, "Report", { ai: ai("ai", { id: "w2", state: "running", href: "/studio/plan-1/ai/w2" }) }), brick(3, "Lease")] }];
  it("lists every piece once, opens the made ones, runs them again, and offers the ready market bricks to post", () => {
    const html = renderToStaticMarkup(<AiResults ws={ws} canEdit />);
    expect(html).toContain("Pantara AI results");
    expect(html.match(/<li/g)).toHaveLength(2); // two pieces; Run is the one place to post (design/35)
    expect(html).toContain('href="/studio/plan-1/ai/w1/download"'); expect(html).not.toContain("/studio/plan-1/ai/w2"); expect(html).toContain('aria-expanded="false"'); // opens in place, with its file to keep (01:44:18)
    expect(html.match(/Run again/g)).toHaveLength(1);
    expect(html).not.toContain("ready for the market"); expect(html).not.toContain("Post them"); // Run is the one place to post (design/35)
  });
  it("shows nothing to run or post to a member who cannot, and nothing at all before any piece", () => {
    const ro = renderToStaticMarkup(<AiResults ws={ws} canEdit={false} />);
    expect(ro).not.toContain("Run again"); expect(ro).not.toContain("Post them");
    expect(renderToStaticMarkup(<AiResults ws={[{ ...ws[0]!, bricks: [brick(3, "Lease")] }]} canEdit />)).toBe("");
  });
  it("offers Change it only where the Studio chat is on the page: never on a plan's own page (QA 18 Dec G1)", () => {
    // @spec QA 18 Dec G1 · "Change it" only where the Studio chat is on the page
    expect(readFileSync(path.resolve(__dirname, "../ui/AiResults.tsx"), "utf8")).toMatch(/<WorkResult [^>]*change=\{change\}/);
    const page = (f: string) => readFileSync(path.resolve(__dirname, "../../../app/(member)/projects/[code]", f), "utf8");
    expect(page("plans/[id]/page.tsx")).toMatch(/<AiResults [^>]*change=\{false\}/);
    expect(page("page.tsx")).not.toMatch(/<AiResults [^>]*change=\{false\}/);
  });
});

describe("a move's live check (client call 2026-11-13)", () => {
  // 1 Lease, 2 Design (after 1), 3 Fit-out (after 2), 4 Menu (free)
  const bs = [brick(1, "Lease signed"), brick(2, "Design", { after: [{ seq: 1, title: "Lease signed" }] }), brick(3, "Fit-out", { after: [{ seq: 2, title: "Design" }] }), brick(4, "Menu")];
  const order = [1, 2, 3, 4];
  it("allows a move that keeps every job after what it waits on", () => {
    expect(moveCheck(bs, order, 4, 0).ok).toBe(true); expect(moveCheck(bs, order, 4, 2).ok).toBe(true); expect(moveCheck(bs, order, 1, 0).ok).toBe(true); expect(moveCheck(bs, order, 3, 3).ok).toBe(true);
  });
  it("refuses a job placed before a job it waits on, and names both", () => {
    const c = moveCheck(bs, order, 2, 0);
    expect(c).toMatchObject({ ok: false, clashes: [{ dep: 1, job: 2 }], says: "Job 2 waits on job 1 (Lease signed), so it can't go before it." });
  });
  it("refuses a job placed before one it waits on through another job", () => {
    const c = moveCheck(bs, order, 3, 0);
    expect(c.ok).toBe(false); if (!c.ok) expect(c.clashes).toEqual(expect.arrayContaining([{ dep: 2, job: 3 }]));
  });
  it("refuses a job moved after one that waits on it", () => {
    const c = moveCheck(bs, order, 1, 1);
    expect(c).toMatchObject({ ok: false, clashes: [{ dep: 1, job: 2 }], says: "Job 2 (Design) waits on job 1, so job 1 can't go after it." });
    expect(moveCheck(bs, order, 1, 3).ok).toBe(false); // past a dependent and its dependent
  });
  it("counts every clash a move makes", () => {
    const c = moveCheck([...bs, brick(5, "Sign", { after: [{ seq: 1, title: "Lease signed" }] })], [1, 2, 3, 4, 5], 1, 4);
    expect(c.ok).toBe(false); if (!c.ok) { expect(c.clashes).toHaveLength(2); expect(c.says).toContain("(1 more)"); }
  });
});

describe("the project map", () => {
  const w = (over = {}) => ({ planId: "plan-1", at: "t", done: [], market: [], planState: "draft", fields: [{ id: "DS", name: "Design" }], bricks: [brick(1, "Cafe name and logo", { ai: ai("ai") }), brick(2, "Lease the unit", { after: [{ seq: 1, title: "Cafe name and logo" }] }), brick(3, "Fit-out")], ...over });
  it("draws every brick with its order controls, the Pantara AI switch on the brick that can, and the run panel", () => {
    const html = renderToStaticMarkup(<ProjectMap w={w()} canEdit />);
    expect(html).toContain("Cafe name and logo"); expect(html).toContain("Move brick 2 earlier"); expect(html).toContain("Move brick 2 later");
    expect(html).toMatch(/role="switch"[^>]*aria-checked="true"[^>]*aria-label="Pantara AI makes brick 1"/);
    expect(html.match(/role="switch"/g)).toHaveLength(1);
    expect(html).toContain("Run this project"); expect(html).toContain("Add a brick");
    // two lanes say what happens to their jobs; each job has its own tick and each lane a select-all, every one ticked to start (user 2026-11-27)
    expect(html).toContain("Pantara AI makes these"); expect(html).toContain("To post on the Market"); expect(html).not.toContain("Posted to the Market"); // the lane lists jobs not posted yet (QA 2026-12-14 56b)
    const boxes = html.match(/<input type="checkbox" class="sr-only"[^>]*>/g) ?? [];
    expect(boxes.filter((b) => b.includes('aria-label="Include '))).toHaveLength(3);
    expect(boxes.filter((b) => b.includes('aria-label="Select all jobs Pantara AI makes"') || b.includes('aria-label="Select all jobs to post on the Market"'))).toHaveLength(2);
    expect(boxes.filter((b) => !b.includes('checked=""'))).toEqual([]);
    // the lease waits on the logo and says so; the bar at the foot says what the press does (user 2026-11-27: "run this project needs to be intuitive")
    expect(html).toMatch(/title="Posted once the Pantara AI job it waits on is done"[^>]*>Waits for Pantara AI</);
    expect(html).toContain("1 of 1"); expect(html).toContain("2 of 2 · £5,600 with Pantara&#x27;s fee"); // £2,500 each and 12% on top (QA 18 Dec H8)
    expect(html).toContain("Pantara AI makes 1 job · 2 go to the Market (£5,600 with Pantara&#x27;s fee)");
    expect(html).toMatch(/<button[^>]*>Review and run<\/button>/); expect(html).not.toMatch(/<button[^>]*disabled=""[^>]*>Review and run/);
  });
  it("makes the whole card a drag handle on a dotted surface, with the keyboard way in", () => {
    const html = renderToStaticMarkup(<ProjectMap w={w()} canEdit />);
    expect((html.match(/aria-roledescription="draggable brick"/g) ?? []).length).toBe(3);
    expect(html).toMatch(/<div[^>]*data-seq="1"[^>]*aria-roledescription="draggable brick"|<div[^>]*aria-roledescription="draggable brick"[^>]*data-seq="1"/);
    expect(html).toContain("pm-dots"); expect(html).toContain("press Space");
  });
  it("offers no moving, adding or running to a member who cannot edit, nor on a posted plan", () => {
    const ro = renderToStaticMarkup(<ProjectMap w={w()} canEdit={false} />);
    expect(ro).not.toContain("Move brick"); expect(ro).not.toContain("Review and run"); expect(ro).not.toContain("Select all jobs"); expect(ro).not.toContain("Add a brick");
    expect(renderToStaticMarkup(<ProjectMap w={w({ planState: "posted" })} canEdit />)).not.toContain("Move brick");
  });
});

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
const body = (title: string) => ({ title, description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" });

describe("the overview's figures", () => {
  it("counts the companies that asked, tells the poster, and averages the Trust Score of the companies in the project", async () => {
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const poster = await company(), asker = await company(), holder = await company();
    const a = shows(await post(body("A index"), { actor: poster.actor })), b = shows(await post(body("B bridge"), { actor: poster.actor }));
    const proj = shows(await create({ title: "The raise", jobIds: [a.jobId, b.jobId] }, { actor: poster.actor }));
    expect((await overviewOf(proj.id, poster.co.id, [a.jobId, b.jobId], poster.actor, true))).toMatchObject({ askers: 0, score: null });
    shows(await accept({ jobId: a.jobId }, { actor: asker.actor })); shows(await accept({ jobId: b.jobId }, { actor: asker.actor }));
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", poster.p.id).where("kind", "=", "job.take_requested").execute())).toHaveLength(2);
    await db().updateTable("companies").set({ score: 70 }).where("id", "=", asker.co.id).execute();
    await db().updateTable("jobs").set({ holder_company_id: holder.co.id, state: "accepted" }).where("id", "=", b.jobId).execute();
    await db().updateTable("companies").set({ score: 90 }).where("id", "=", holder.co.id).execute();
    const o = await overviewOf(proj.id, poster.co.id, [a.jobId, b.jobId], poster.actor, true);
    expect(o.askers).toBe(1); expect(o.askedJobs).toBe(2);
    expect(o.score).toEqual({ value: 90, n: 1 }); // the asker is not in the project until it holds a job
    expect((await overviewOf(proj.id, poster.co.id, [a.jobId, b.jobId], holder.actor, false)).askers).toBe(0); // only the poster reads who asked
  });
});

describe("a dropped brick takes its place on the map (owner, 2026-11-14)", () => {
  const w = (seq: number, ...after: number[]) => ({ seq, title: `B${seq}`, after: after.map((s) => ({ seq: s })) });
  const cafe = [w(1), w(2, 1), w(3, 2), w(4, 2), w(6, 2), w(9)]; // 9 is new and waits on nothing
  it("sits beside the card it lands on: it waits on what that card waits on", () => {
    expect(dropLinks(cafe, 9, 3)).toEqual([{ seq: 9, dependsOn: [2] }]);
    expect(dropLinks(cafe, 9, 2)).toEqual([{ seq: 9, dependsOn: [1] }]);
  });
  it("goes back to the start when dropped on a first card, and changes nothing when it is there already", () => {
    expect(dropLinks([...cafe.slice(0, 5), w(9, 2)], 9, 1)).toEqual([{ seq: 9, dependsOn: [] }]);
    expect(dropLinks(cafe, 9, 1)).toEqual([]);
    expect(dropLinks(cafe, 3, 4)).toEqual([]);
  });
  it("never waits on itself or on a brick that waits on it", () => {
    expect(dropLinks([w(1), w(2, 1), w(3, 1, 2)], 2, 3)).toEqual([]);
    expect(dropLinks([w(1), w(5), w(2, 1), w(3, 2, 5)], 1, 3)).toEqual([{ seq: 1, dependsOn: [5] }]);
  });
});

describe("a market job after the owner's own job (QA 2026-12-14 A review)", () => {
  // @spec design/19 "You" jobs: a row after one waits for its Mark done
  const yours = (done: boolean) => brick(1, "Open a business bank account", { price: "15000", yours: { done, ready: [], links: [] } } as never);
  it("is neither posted nor held while that job is not done, after Pantara AI's piece or not, and is said apart", () => {
    const only = runPlan([yours(false), brick(2, "Bookkeeping set-up", { after: [{ seq: 1, title: "Bank" }] })]);
    expect([only.post, only.held, only.afterYours].map((l) => l.map((b) => b.seq))).toEqual([[], [], [2]]);
    const both = runPlan([yours(false), brick(3, "Logo", { ai: ai("ai") }), brick(2, "Shop sign", { after: [{ seq: 1, title: "Bank" }, { seq: 3, title: "Logo" }] })]);
    expect([both.post, both.held, both.afterYours].map((l) => l.map((b) => b.seq))).toEqual([[], [], [2]]);
    expect(runPlan([yours(true), brick(2, "Bookkeeping set-up", { after: [{ seq: 1, title: "Bank" }] })]).post.map((b) => b.seq)).toEqual([2]);
  });
  it("shows in the run card with no box to post it, and asks for the owner's job first", () => {
    const html = renderToStaticMarkup(<ProjectMap w={{ planId: "plan-1", at: "t", done: [], market: [], planState: "draft", fields: [], bricks: [yours(false), brick(2, "Bookkeeping set-up", { after: [{ seq: 1, title: "Bank" }] }), brick(3, "Lease")] } as never} canEdit />);
    expect(html).toContain("Waits on your own job"); expect(html).toContain("Mark it done first");
    expect(html.slice(html.indexOf("Waits on your own job"))).toContain("Bookkeeping set-up");
    expect(html).not.toContain('aria-label="Include Bookkeeping set-up"');
    expect(html).toContain('aria-label="Include Lease"');
  });
  it("prints no price on the owner's own job in the Bricks list", () => {
    const html = renderToStaticMarkup(<BrickList ws={[{ planId: "plan-1", at: "t", done: [], market: [], bricks: [yours(false), yours(true)] } as never]} />);
    expect(html).not.toContain("£150");
    expect(html).toContain(">Yours<"); expect(html).toContain(">Done<");
  });
});
