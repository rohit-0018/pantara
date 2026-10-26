import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { pair, concentrationWords } from "../queries";
import { openTo } from "../acts/access";
import { post } from "@/modules/jobs/acts/post";
import { accept } from "@/modules/jobs/acts/accept";
import { isPublic } from "@/core/public-routes";
import { deliver, confirm } from "@/modules/jobs/acts/move";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";
import "@/modules/money/events"; // the hold a job creates on acceptance

async function company(name: string) {
  const p = await makePerson(); const co = await makeCompany(p.id, { name, plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() { await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }]).onConflict((oc) => oc.doNothing()).execute(); }
const body = (title: string, extra: Record<string, unknown> = {}) => ({ title, description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none" as const, kinds: ["fiat" as const], upfrontPct: 0 }, visibility: "public" as const, ...extra });

describe("the pair page opened to others", () => {
  it("lists to a third party only the jobs it could open anywhere else, and never their funding", async () => {
    // P3-3 (SPEC §Two companies together · U4; §Societies · U5; DEVIATIONS 2026-10-17 funding to the two sides only)
    await fields();
    const me = await company("Me"); const them = await company("Them"); const stranger = await company("Stranger");
    const societyId = crypto.randomUUID();
    await db().insertInto("door_kinds").values({ kind: "open", evaluator: "open", description: "Anyone may join." }).onConflict((oc) => oc.doNothing()).execute();
    await db().insertInto("societies").values({ id: societyId, slug: `room-${societyId.slice(-6)}`, name: "Room", purpose: "A room for the test.", owner_company_id: me.co.id, door_kind: "open" }).execute();
    await db().insertInto("society_members").values([{ society_id: societyId, company_id: me.co.id, role: "owner" }, { society_id: societyId, company_id: them.co.id, role: "member" }]).execute();
    const pub = shows(await post(body("Open work"), { actor: me.actor }));
    const room = shows(await post(body("Room work", { visibility: "society", societyId }), { actor: me.actor }));
    const direct = shows(await post(body("Direct work", { visibility: "members", inviteCompanyId: them.co.id }), { actor: me.actor }));
    const funded = shows(await post(body("Held work", { paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 } }), { actor: me.actor }));
    for (const j of [pub, room, direct, funded]) expect((await accept({ jobId: j.jobId }, { actor: them.actor })).ok).toBe(true);
    await openTo({ otherCompanyId: them.co.id, audience: "public" }, { actor: me.actor });
    await openTo({ otherCompanyId: me.co.id, audience: "public" }, { actor: them.actor });

    const inside = (await pair(me.co.id, them.co.handle, me.actor))!;
    expect(inside.jobs.map((j) => j.code).sort()).toEqual([pub.code, room.code, direct.code, funded.code].sort());
    expect(inside.waiting.find((w) => w.code === funded.code)!.what).toMatch(/^to fund £/);

    for (const v of [stranger.actor, null]) {
      const out = (await pair(me.co.id, them.co.handle, v))!;
      expect(out.jobs.map((j) => j.code).sort()).toEqual([pub.code, funded.code].sort());
      expect(out.counts.all).toBe(2);
      expect(out.jobs.every((j) => j.hold_amount === null)).toBe(true);
      expect(out.waiting.some((w) => w.what.includes("fund"))).toBe(false);
      expect(out.waiting.find((w) => w.code === funded.code)).toMatchObject({ what: "under way", waitsOnMe: false, waitsOnThem: false });
    }
  });

  it("a page both sides open to anyone reads signed out; one side short of that keeps a stranger out (25 T-15)", async () => {
    // @spec §Two companies together L425
    const a = await company("Side A"); const b = await company("Side B");
    expect(isPublic(`/with/${b.co.handle}`)).toBe(true); // the route lets a stranger reach the page; the page decides
    expect(await pair(a.co.id, b.co.handle, null)).toBeNull();
    await openTo({ otherCompanyId: b.co.id, audience: "public" }, { actor: a.actor });
    expect(await pair(a.co.id, b.co.handle, null)).toBeNull(); // the narrower choice wins
    await openTo({ otherCompanyId: a.co.id, audience: "members" }, { actor: b.actor });
    expect(await pair(a.co.id, b.co.handle, null)).toBeNull();
    await openTo({ otherCompanyId: a.co.id, audience: "public" }, { actor: b.actor });
    expect(await pair(a.co.id, b.co.handle, null)).toMatchObject({ access: "public", party: false });
  });
});

describe("the concentration warning (26 C-19)", () => {
  it("is said of the side it is true for: both sides, one side by name, or nothing", () => {
    expect(concentrationWords({ mine: 0.17, theirs: 1 }, "Kestrel Audits", "R26 Works", true)).toBe("Most of R26 Works' confirmed work is with you; you work with others too.");
    expect(concentrationWords({ mine: 0.17, theirs: 1 }, "Kestrel Audits", "R26 Works", true)).not.toContain("each other");
    expect(concentrationWords({ mine: 0.8, theirs: 0.1 }, "A", "B", false)).toBe("Most of A's confirmed work is with B; B works with others too.");
    expect(concentrationWords({ mine: 0.7, theirs: 0.9 }, "A", "B", false)).toBe("The two trade mostly with each other and little else.");
    expect(concentrationWords({ mine: 0.2, theirs: 0.3 }, "A", "B", false)).toBeNull();
  });
});

async function confirmedJob(poster: Awaited<ReturnType<typeof company>>, holder: Awaited<ReturnType<typeof company>>, price: string, currency: string) {
  const j = shows(await post(body("Work", { price, currency }), { actor: poster.actor }));
  for (const [act, who] of [[accept, holder], [deliver, holder], [confirm, holder], [confirm, poster]] as const) expect((await act({ jobId: j.jobId }, { actor: who.actor })).ok).toBe(true);
}

describe("the pair page concentration (SPEC §Two companies together · 5, U2)", () => {
  it("a small job in a second currency does not read as 100%: the share is in the currency of most of the company's business (QA 44)", async () => {
    await fields();
    const a = await company("Alpha"); const b = await company("Beta"); const c = await company("Gamma");
    await confirmedJob(a, b, "9000", "GBP");
    await confirmedJob(a, c, "9000", "GBP");
    await confirmedJob(a, b, "50", "EUR");
    const p = (await pair(a.co.id, b.co.handle, a.actor))!;
    expect(p.concentration.mine).toBeCloseTo(0.5, 3);
    expect(p.concentration.theirs).toBe(1);
  });

  it("the main currency is the one most of the company's confirmed jobs are in, across all its work, never the larger sum of minor units (QA 44)", async () => {
    await fields();
    const a = await company("Alpha"); const b = await company("Beta"); const c = await company("Gamma");
    await confirmedJob(a, c, "100", "GBP");
    await confirmedJob(a, c, "100", "GBP");
    await confirmedJob(a, b, "100000", "USD");
    const p = (await pair(a.co.id, b.co.handle, a.actor))!;
    expect(p.concentration.mine).toBe(0);
    expect(p.concentration.theirs).toBe(1);
  });

  it("a tie between currencies goes to the earlier code, so job order cannot flip the figure (QA 44)", async () => {
    await fields();
    const a = await company("Alpha"); const b = await company("Beta"); const c = await company("Gamma");
    await confirmedJob(a, b, "100", "GBP");
    await confirmedJob(a, c, "100", "EUR");
    expect((await pair(a.co.id, b.co.handle, a.actor))!.concentration.mine).toBe(0);
  });
});
