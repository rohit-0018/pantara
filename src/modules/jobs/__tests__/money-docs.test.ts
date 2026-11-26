// Money documents (2026-11-27): paid in at posting up to 50,000 (Money-Services, Take-Rate §6), card designs are House's (Plans),
// investor-only society doors (Capital Tab), and records of views kept a year (Plans, Browsing privately).
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { enqueue, runOnce } from "@/core/jobs";
import "@/core/jobs-core";
import "@/modules/money/events";
import { post, edit } from "../acts/post";
import { create, apply } from "@/modules/societies/acts/society";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

const fields = () => db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
async function company(plan: "standard" | "operator" | "house" = "house") {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
const job = (price: string, hold: string, over: Record<string, unknown> = {}) => ({ title: "Index the bridge", description: "x", fieldId: "PR", price, currency: "GBP", deadline: new Date(Date.now() + 7 * 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold, kinds: ["fiat"], upfrontPct: 0 }, visibility: "public", ...over });

describe("money paid in at posting", () => {
  it("is held up to 50,000: a funded job or a prize above it is refused, at it or unfunded it posts", async () => {
    await fields(); const me = await company();
    expect(await post(job("5000001", "on_post"), { actor: me.actor })).toMatchObject({ ok: false, code: "over-held-cap", field: "price" });
    expect(await post(job("5000001", "none", { competition: true }), { actor: me.actor })).toMatchObject({ ok: false, code: "over-held-cap" });
    shows(await post(job("5000000", "on_post"), { actor: me.actor }));
    const big = shows(await post(job("9000000", "on_accept"), { actor: me.actor })) as { jobId: string };
    expect(await edit({ jobId: big.jobId, paymentTerms: { hold: "on_post", kinds: ["fiat"], upfrontPct: 0 } }, { actor: me.actor })).toMatchObject({ ok: false, code: "over-held-cap" });
  });
});

describe("card designs", () => {
  it("are House's: another plan posts with the default card and is told so", async () => {
    await fields(); const op = await company("operator");
    expect(await post(job("90000", "on_accept", { cardBg: 3 }), { actor: op.actor })).toMatchObject({ ok: false, code: "plan", href: "/premium#plan-house" });
    const plain = shows(await post(job("90000", "on_accept"), { actor: op.actor })) as { jobId: string };
    expect(await edit({ jobId: plain.jobId, cardBg: 4 }, { actor: op.actor })).toMatchObject({ ok: false, code: "plan" });
  });
});

describe("investor societies", () => {
  it("admit by investor plan: Investor and Pro through one door, Pro only through the other", async () => {
    const owner = await company(); const pro = await company(); const silver = await company(); const none = await company();
    await db().updateTable("companies").set({ investor_plan: "investor_pro" }).where("id", "=", pro.co.id).execute();
    await db().updateTable("companies").set({ investor_plan: "investor" }).where("id", "=", silver.co.id).execute();
    const all = shows(await create({ slug: `inv-${Date.now().toString(36)}`, name: "Angels", purpose: "Investors who back climate start-ups.", door: { kind: "investors" } }, { actor: owner.actor })) as { societyId: string };
    const gold = shows(await create({ slug: `pro-${Date.now().toString(36)}`, name: "Gold room", purpose: "Investor Pro members only, nobody else.", door: { kind: "investors_pro" } }, { actor: owner.actor })) as { societyId: string };
    expect((await apply({ societyId: all.societyId }, { actor: silver.actor })).ok).toBe(true);
    expect(await apply({ societyId: all.societyId }, { actor: none.actor })).toMatchObject({ ok: false });
    expect(await apply({ societyId: gold.societyId }, { actor: silver.actor })).toMatchObject({ ok: false });
    expect((await apply({ societyId: gold.societyId }, { actor: pro.actor })).ok).toBe(true);
  });
});

describe("records of views", () => {
  it("are deleted after 365 days by the daily sweep", async () => {
    const me = await company();
    await db().insertInto("record_views").values([{ company_id: me.co.id, viewer_kind: "member", at: new Date(Date.now() - 366 * 86400_000) }, { company_id: me.co.id, viewer_kind: "member", at: new Date(Date.now() - 300 * 86400_000) }]).execute();
    await enqueue("core.sweep");
    await runOnce(30_000, "t");
    expect((await db().selectFrom("record_views").select("at").where("company_id", "=", me.co.id).execute()).length).toBe(1);
  });
});
