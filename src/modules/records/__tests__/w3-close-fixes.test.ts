// The Week 3 close review's fixes (2026-10-27) that live outside one module's own tests: a score filter reads only scores the viewer may
// see, joining the Race is an owner's call, a fully private view keeps no name past the hour, and browsing privately on a plan without it
// is said on the record page.
import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/core/db/client";
import { market } from "@/modules/jobs/queries";
import { post } from "@/modules/jobs/acts/post";
import { optIn } from "@/modules/race/acts/opt";
import { sweepViews, browseNote } from "@/core/views";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company(role: "owner" | "manager" = "owner") {
  const p = await makePerson(); const co = await makeCompany(p.id);
  return { p, co, actor: await actorFor(p.id, co.id, "owner"), role };
}
const body = (title: string) => ({ title, description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" });

beforeAll(async () => {
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
});

describe("Week 3 close fixes", () => {
  it("the poster-score filter reads a members-only score for members only: a stranger cannot read it off by trying thresholds", async () => {
    const a = await company(); const b = await company();
    const { jobId } = shows(await post(body("Scored poster's job"), { actor: a.actor })) as { jobId: string };
    await db().updateTable("companies").set({ score: 80, score_audience: "members" }).where("id", "=", a.co.id).execute();
    const has = async (viewer: Parameters<typeof market>[1]) => (await market({ posterScore: 70, limit: 100 }, viewer)).rows.some((r) => r.id === jobId);
    expect(await has(null)).toBe(false); // signed out: a members-only score is no score
    expect(await has(b.actor)).toBe(true);
    await db().updateTable("companies").set({ score_audience: "counterparties" }).where("id", "=", a.co.id).execute();
    expect(await has(b.actor)).toBe(false);
    expect(await has(a.actor)).toBe(true); // its own
  });

  it("a manager cannot put the company on the Race; the owner can", async () => {
    const o = await company();
    const m = await makePerson();
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: m.id, company_id: o.co.id, role: "manager" }).execute();
    expect(await optIn({}, { actor: await actorFor(m.id, o.co.id, "manager") })).toMatchObject({ ok: false });
    expect((await optIn({}, { actor: o.actor })).ok).toBe(true);
  });

  it("a fully private view keeps who opened it only for the hour the limit needs; a visible one keeps it", async () => {
    const owner = await company(); const viewer = await company();
    const at = new Date(Date.now() - 2 * 3600_000);
    await db().insertInto("record_views").values([
      { company_id: owner.co.id, viewer_kind: "member", viewer_person_id: viewer.p.id, viewer_company_id: viewer.co.id, viewer_mode: "private", at },
      { company_id: owner.co.id, viewer_kind: "member", viewer_person_id: viewer.p.id, viewer_company_id: viewer.co.id, viewer_mode: "visible", at },
    ]).execute();
    await sweepViews();
    const rows = await db().selectFrom("record_views").select(["viewer_mode", "viewer_person_id"]).where("company_id", "=", owner.co.id).execute();
    expect(rows.find((r) => r.viewer_mode === "private")!.viewer_person_id).toBeNull();
    expect(rows.find((r) => r.viewer_mode === "visible")!.viewer_person_id).toBe(viewer.p.id);
  });

  it("browsing privately on a plan without it is said, not silent; on a plan with it nothing is said", async () => {
    const me = await company();
    await db().updateTable("persons").set({ browse_mode: "private" }).where("id", "=", me.p.id).execute();
    expect(await browseNote(me.p.id, me.co.id)).toMatch(/by name/); // a new company is on Free
    await db().updateTable("companies").set({ plan: "house" }).where("id", "=", me.co.id).execute();
    expect(await browseNote(me.p.id, me.co.id)).toBeNull();
    await db().updateTable("persons").set({ browse_mode: "visible" }).where("id", "=", me.p.id).execute();
    expect(await browseNote(me.p.id, me.co.id)).toBeNull();
  });
});
