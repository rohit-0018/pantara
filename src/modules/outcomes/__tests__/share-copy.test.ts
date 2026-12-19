// Shareable results (Checklist Part 5 item 74) and copying a real plan (item 73), on a real database.
import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { post } from "@/modules/jobs/acts/post";
import { create } from "@/modules/projects/acts/project";
import { allowCopy, copyPlan } from "@/modules/projects/acts/copy";
import { copyablePlans, copyablePlan } from "@/modules/projects/copy-queries";
import { share, stopSharing } from "../acts/share";
import { sharedResult, sharesOf, shareKey } from "../share-queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

const tomorrow = () => new Date(Date.now() + 86400_000);
async function company(name?: string) {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house", ...(name ? { name } : {}) });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
type Me = Awaited<ReturnType<typeof company>>;
async function scan(me: Me, site: string, score: number, at: Date) {
  await db().insertInto("visibility_scans").values({ id: uuidv7(), company_id: me.co.id, requested_by: me.p.id, state: "done", site, findings: JSON.stringify({ score, checks: [] }), created_at: at, done_at: at }).execute();
}

beforeAll(async () => {
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
});

describe("outcomes.share and outcomes.stopSharing", () => {
  it("a website's check is private until shared; the link opens for anyone, and stopping closes it for good", async () => {
    // @spec Checklist 74 · share switch; public page; private unless shared
    const me = await company("Corner Cafe"), other = await company();
    const site = "https://cafe.example.test";
    await scan(me, site, 52, new Date(Date.now() - 3 * 86400_000)); await scan(me, site, 78, new Date(Date.now() - 86400_000));
    expect((await sharesOf(me.co.id)).size).toBe(0);

    const s = shows(await share({ kind: "website", subject: site }, { actor: me.actor })) as { id: string; href: string };
    expect(s.href).toBe(`/shared/${s.id}`);
    expect((await sharesOf(me.co.id)).get(shareKey("website", site))).toBe(s.id);
    expect(await sharedResult(s.id)).toMatchObject({ kind: "website", company: "Corner Cafe", host: "cafe.example.test", score: 78, before: 52 });
    expect((shows(await share({ kind: "website", subject: site }, { actor: me.actor })) as { id: string }).id).toBe(s.id); // shared twice is one link

    expect(await share({ kind: "website", subject: site }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-shareable" }); // not theirs
    expect((await stopSharing({ kind: "website", subject: site }, { actor: me.actor })).ok).toBe(true);
    expect(await sharedResult(s.id)).toBeNull();
    const again = shows(await share({ kind: "website", subject: site }, { actor: me.actor })) as { id: string };
    expect(again.id).not.toBe(s.id); // a new link; the old one never opens again
    expect(await sharedResult(s.id)).toBeNull();
    expect(await sharedResult("not-a-link")).toBeNull();
  });

  it("only a finished milestone can be shared, and only by the owner", async () => {
    // @spec Checklist 74 · finished milestones
    const me = await company();
    const j = shows(await post({ title: "Logo", description: "", fieldId: "PR", price: "100", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { kinds: ["fiat"], hold: "on_accept" } } as never, { actor: me.actor })) as { jobId: string };
    const planId = uuidv7();
    await db().insertInto("studio_plans").values({ id: planId, company_id: me.co.id, person_id: me.p.id, objective: "Brand", rows: JSON.stringify([{ seq: 1, title: "Logo", by: "market", postedJobId: j.jobId }]) }).execute();
    expect(await share({ kind: "milestone", subject: planId }, { actor: me.actor })).toMatchObject({ ok: false, code: "not-shareable" });
    await db().updateTable("jobs").set({ state: "confirmed", confirmed_at: new Date() }).where("id", "=", j.jobId).execute();
    const m = await makePerson();
    await db().insertInto("memberships").values({ id: uuidv7(), person_id: m.id, company_id: me.co.id, role: "manager" }).execute();
    expect((await share({ kind: "milestone", subject: planId }, { actor: await actorFor(m.id, me.co.id, "manager") })).ok).toBe(false);
    const s = shows(await share({ kind: "milestone", subject: planId }, { actor: me.actor })) as { id: string };
    expect(await sharedResult(s.id)).toMatchObject({ kind: "milestone", m: { finished: true, done: 1, all: 1 } });
  });
});

describe("projects.allowCopy and projects.copyPlan", () => {
  it("a finished project its owner opened is listed with its real cost; starting from it makes a new project and invites the same company", async () => {
    // @spec Checklist 73 · copy a real plan: the switch, the listing, Start from this plan, the same people
    const owner = await company("Bakery Owner"), doer = await company("Oven Builders"), founder = await company("New Founder");
    const j = shows(await post({ title: "Fit the oven", description: "", fieldId: "PR", price: "45000", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Works" }], paymentTerms: { kinds: ["fiat"], hold: "on_accept" } } as never, { actor: owner.actor })) as { jobId: string };
    const p = shows(await create({ title: "Open a bakery", jobIds: [j.jobId] }, { actor: owner.actor })) as { id: string; code: string };
    await db().insertInto("studio_plans").values({ id: uuidv7(), company_id: owner.co.id, person_id: owner.p.id, objective: "Open the shop", project_id: p.id, success_measure: "40 loaves a day", rows: JSON.stringify([{ seq: 1, title: "Fit the oven", fieldId: "PR", by: "market", postedJobId: j.jobId }, { seq: 2, title: "Write the menu", fieldId: "PR", by: "you" }]) }).execute();
    await db().updateTable("jobs").set({ state: "confirmed", holder_company_id: doer.co.id, accepted_at: new Date(Date.now() - 14 * 86400_000), confirmed_at: new Date() }).where("id", "=", j.jobId).execute();

    expect(await copyPlan({ code: p.code }, { actor: founder.actor })).toMatchObject({ ok: false, code: "not-found" }); // private until the owner says so
    expect(await copyablePlan(p.code, founder.actor)).toBeNull();
    expect((await allowCopy({ projectId: p.id, allowed: true }, { actor: founder.actor })).ok).toBe(false); // not theirs
    expect((await allowCopy({ projectId: p.id, allowed: true }, { actor: owner.actor })).ok).toBe(true);

    const listed = await copyablePlan(p.code, founder.actor);
    expect(listed).toMatchObject({ title: "Open a bakery", finished: 1, all: 2 });
    expect(listed!.plans[0]!.bricks[0]).toMatchObject({ finished: true, cost: { minor: 45000n, currency: "GBP" }, who: { kind: "company", name: "Oven Builders" } });
    expect((await copyablePlans(founder.actor)).map((x) => x.code)).toContain(p.code);
    expect(await copyablePlans(null)).toEqual([]);
    expect(await copyPlan({ code: p.code }, { actor: owner.actor })).toMatchObject({ ok: false, code: "own" });

    const made = shows(await copyPlan({ code: p.code }, { actor: founder.actor })) as { id: string; code: string; invited: number };
    expect(made.invited).toBe(1);
    const np = await db().selectFrom("projects").select(["company_id", "copied_from", "title"]).where("id", "=", made.id).executeTakeFirstOrThrow();
    expect(np).toMatchObject({ company_id: founder.co.id, copied_from: p.id, title: "Open a bakery" });
    const plan = await db().selectFrom("studio_plans").select(["rows", "state", "path", "from_label", "success_measure"]).where("project_id", "=", made.id).executeTakeFirstOrThrow();
    expect(plan).toMatchObject({ state: "draft", path: "copy", from_label: p.code, success_measure: "40 loaves a day" });
    const rows = plan.rows as { title: string; price?: string; postedJobId?: string; doneAt?: string; weeks?: number }[];
    expect(rows[0]).toMatchObject({ title: "Fit the oven", price: "45000", weeks: 2 });
    expect(rows.some((r) => r.postedJobId || r.doneAt)).toBe(false); // nothing posted, nothing done
    expect(await db().selectFrom("project_members").select("company_id").where("project_id", "=", made.id).execute()).toEqual([{ company_id: doer.co.id }]);

    expect((await allowCopy({ projectId: p.id, allowed: false }, { actor: owner.actor })).ok).toBe(true);
    expect(await copyablePlan(p.code, founder.actor)).toBeNull();
  });

  it("copies the work only: the owner's objective, own words, routes, Pantara AI settings and raise stay theirs; the finished job's cost and doer stay (QA 18 Dec E-PP5)", async () => {
    // @spec Checklist 73 · your money, messages and documents stay private; design/55 · who did it, what it really cost
    const owner = await company("Private Owner"), doer = await company("Fit Builders"), founder = await company("Copy Founder");
    const j = shows(await post({ title: "Fit the shop", description: "", fieldId: "PR", price: "30000", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Works" }], paymentTerms: { kinds: ["fiat"], hold: "on_accept" } } as never, { actor: owner.actor })) as { jobId: string };
    const p = shows(await create({ title: "Open a shop", objective: "Our margin is only 6% so the shop must pay for itself.", jobIds: [j.jobId] }, { actor: owner.actor })) as { id: string; code: string };
    const why = [{ source: "answer", answer: 1, text: "You said: our margin is only 6%" }];
    await db().insertInto("studio_plans").values({ id: uuidv7(), company_id: owner.co.id, person_id: owner.p.id, objective: "Our margin is only 6%, so the shop must pay for itself.", project_id: p.id, rows: JSON.stringify([
      { seq: 1, title: "Fit the shop", fieldId: "PR", by: "market", postedJobId: j.jobId, scope: "Fit the counter and the oven", from: why, route: { pick: "chosen", companyId: doer.co.id }, criteria: ["Works"] },
      { seq: 2, title: "Write the menu", fieldId: "PR", by: "ai", ai: { kind: "doc", what: "menu", aiHours: 1, marketWeeks: 1 }, scope: "Cheap ingredients only", from: why, price: "5000", dependsOn: [1, 3] },
      { seq: 3, title: "Raise the seed round", fieldId: "PR", capital: "raise", raise: "20000000" }]) }).execute();
    await db().updateTable("jobs").set({ state: "confirmed", holder_company_id: doer.co.id, accepted_at: new Date(Date.now() - 14 * 86400_000), confirmed_at: new Date() }).where("id", "=", j.jobId).execute();
    shows(await allowCopy({ projectId: p.id, allowed: true }, { actor: owner.actor }));

    const listed = (await copyablePlan(p.code, founder.actor))!;
    expect(JSON.stringify(listed, (_, v) => (typeof v === "bigint" ? String(v) : v))).not.toContain("margin");
    expect(listed.plans[0]!.bricks.map((b) => b.title)).toEqual(["Fit the shop", "Write the menu"]);
    expect(listed.plans[0]!.bricks[0]).toMatchObject({ cost: { minor: 30000n, currency: "GBP" }, who: { kind: "company", name: "Fit Builders" } });

    const made = shows(await copyPlan({ code: p.code }, { actor: founder.actor })) as { id: string };
    expect((await db().selectFrom("projects").select("objective").where("id", "=", made.id).executeTakeFirstOrThrow()).objective ?? "").not.toContain("margin");
    const plan = await db().selectFrom("studio_plans").select(["objective", "rows"]).where("project_id", "=", made.id).executeTakeFirstOrThrow();
    expect(JSON.stringify(plan)).not.toMatch(/margin|Cheap|"from"|route|"ai"|capital|raise/);
    expect(plan.rows).toEqual([expect.objectContaining({ seq: 1, title: "Fit the shop", criteria: ["Works"], scope: "Fit the counter and the oven", price: "30000", weeks: 2 }), expect.objectContaining({ seq: 2, title: "Write the menu", dependsOn: [1] })]);
    expect((plan.rows as { price?: string }[])[1]!.price).toBeUndefined();
  });
});
