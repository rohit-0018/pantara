import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { post } from "../acts/post";
import { market, pulse, workList, jobByCode, type MarketParams } from "../queries";
import { marketDoor } from "../market-queries";
import { typicalPrices, typicalPrice, noTypical } from "@/modules/prices/queries";
import { consensusDoor } from "@/modules/prices/consensus-queries";
import { ttlCacheForTests } from "@/core/ttl-cache";
import { actorFor, makeCompany, makePerson, shows, makeRoom } from "../../../../tests/setup/helpers";

const tomorrow = () => new Date(Date.now() + 86400_000);
const body = (over: Record<string, unknown> = {}) => ({ title: "Index the bridge events", description: "Subgraph plus a dashboard.", fieldId: "PR", price: "80000", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public", ...over });

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}

describe("reads that page and count", () => {
  it("the pulse a stranger reads counts no demonstration job or company", async () => {
    // @spec §Signed out · U4 (P5-1)
    const before = await pulse(null);
    const real = await company(); const demo = await company();
    shows(await post(body(), { actor: real.actor }));
    const flagged = shows(await post(body(), { actor: real.actor }));
    shows(await post(body(), { actor: demo.actor }));
    await db().updateTable("jobs").set({ demo: true }).where("id", "=", flagged.jobId).execute();
    await db().updateTable("companies").set({ demo: true }).where("id", "=", demo.co.id).execute();
    const after = await pulse(null);
    expect(after.open - before.open).toBe(1); // only the real job of the real company
    expect((after.byField.PR ?? 0) - (before.byField.PR ?? 0)).toBe(1);
  });

  it("the settled total a stranger reads counts only public jobs, and shows no currency settled by fewer than three (24 E-12)", async () => {
    const a = await company(); const b = await company();
    const cur = "XTS"; // a currency no other test settles in
    const paid = (over: Record<string, unknown> = {}) => db().insertInto("jobs").values({ id: crypto.randomUUID(), code: `J-XT${crypto.randomUUID().slice(-5).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: a.co.id, holder_company_id: b.co.id, title: "x", field_id: "PR", price: 1000, currency: cur, state: "paid", posted_at: new Date(), accepted_at: new Date(), confirmed_at: new Date(), paid_at: new Date(), ...over }).execute();
    const of = async (v: Parameters<typeof pulse>[0]) => (await pulse(v)).settled.find((s) => s.currency === cur);
    await paid(); await paid();
    expect(await of(null)).toBeUndefined(); // two jobs: their total is their prices
    await paid({ direct: true, visibility: "members", price: 5000 });
    expect(await of(null)).toBeUndefined(); // the direct job is not counted for a stranger
    expect(await of(a.actor)).toMatchObject({ n: 3, total: 7000n }); // its party counts it
    await paid({ visibility: "society", society_id: await makeRoom(a.co.id) });
    expect(await of(null)).toBeUndefined();
    await paid();
    expect(await of(null)).toMatchObject({ n: 3, total: 3000n });
  });

  it("a room-only job names its room to whoever may read it, and to nobody else (pantara1 brick society chip)", async () => {
    // GUIDELINES §5: an outsider, a member and a counterparty
    const a = await company(); const outsider = await company();
    const room = await makeRoom(a.co.id);
    const code = `J-RM${crypto.randomUUID().replace(/[^A-Z0-9]/gi, "").slice(0, 5).toUpperCase()}`;
    await db().insertInto("jobs").values({ id: crypto.randomUUID(), code, company_id: a.co.id, title: "Room job", field_id: "PR", price: 1000, currency: "GBP", state: "open", posted_at: new Date(), visibility: "society", society_id: room }).execute();
    const seen = await jobByCode(code, a.actor);
    expect(seen).toMatchObject({ society_name: "Room", society_slug: `room-${room.slice(-8)}` });
    expect(await jobByCode(code, outsider.actor)).toBeNull(); // not in the room: no job, so no room name either
    expect(await jobByCode(code, null)).toBeNull();
    const open = shows(await post(body(), { actor: a.actor }));
    expect(await jobByCode(open.code, null)).toMatchObject({ society_name: null, society_slug: null }); // a public job names no room
  });

  it("Older jobs pages by keyset under every sort: no row repeats, none is skipped, and a cursor that is not a job reads nothing", async () => {
    // @spec §The market · U5 (P2-7)
    const { actor } = await company();
    const tag = `keyset${Date.now()}`;
    const prices = ["30000", "10000", "20000", "10000", "50000", "20000", "40000"];
    for (const [i, price] of prices.entries()) shows(await post(body({ price, title: `${tag} ${i}`, deadline: i % 3 === 0 ? null : new Date(Date.now() + (i + 1) * 3600_000), currency: i === 6 ? "USD" : "GBP" }), { actor }));
    for (const sort of ["newest", "oldest", "price_asc", "price_desc", "deadline"] as const) {
      const p: MarketParams = { q: tag, sort, preferCurrency: "USD" };
      const whole = (await market({ ...p, limit: 100 }, null)).rows.map((r) => r.id);
      expect(whole.length).toBe(prices.length);
      const paged: string[] = []; let cursor: string | undefined;
      for (let i = 0; i < 10; i++) {
        const pg = await market({ ...p, limit: 2, cursor }, null);
        paged.push(...pg.rows.map((r) => r.id));
        if (!pg.nextCursor) break;
        cursor = pg.nextCursor;
      }
      expect(paged, sort).toEqual(whole);
    }
    expect((await market({ q: tag, cursor: crypto.randomUUID() }, null)).rows).toEqual([]);
    expect((await market({ q: tag, cursor: "not-a-uuid" }, null)).rows.length).toBe(prices.length); // a malformed cursor is no cursor, not a fault
  });

  it("the work list pages instead of dropping rows past the cap, and says when more follow", async () => {
    // @spec §The work list · 1, U4 (P2-15)
    const { co, actor } = await company();
    for (let i = 0; i < 5; i++) shows(await post(body({ title: `Work ${i}` }), { actor }));
    const all = (await workList(co.id)).rows.map((r) => r.id);
    expect(all.length).toBe(5);
    const p1 = await workList(co.id, {}, { limit: 2 });
    const p2 = await workList(co.id, {}, { limit: 2, offset: 2 });
    const p3 = await workList(co.id, {}, { limit: 2, offset: 4 });
    expect([p1.more, p2.more, p3.more]).toEqual([true, true, false]);
    expect([...p1.rows, ...p2.rows, ...p3.rows].map((r) => r.id)).toEqual(all);
  });
});

describe("shared figures kept for a minute (25 F-6, F-7)", () => {
  it("the common part is read once a minute; a room's job is off the open market, so no open figure counts it, the poster's included (26 C-4)", async () => {
    const a = await company(); const b = await company();
    ttlCacheForTests(true);
    try {
      const cur = "XTR"; const room = await makeRoom(a.co.id);
      const job = (over: Record<string, unknown> = {}) => db().insertInto("jobs").values({ id: crypto.randomUUID(), code: `J-XR${crypto.randomUUID().slice(-5).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: a.co.id, title: "x", field_id: "PR", price: 1000, currency: cur, state: "open", posted_at: new Date(), ...over }).execute();
      const [anon0, a0, b0] = [await pulse(null), await pulse(a.actor), await pulse(b.actor)];
      const door0 = await marketDoor(b.actor);
      await job(); // public: the shared part shows it within the minute, not at once
      expect((await pulse(null)).open).toBe(anon0.open);
      expect((await marketDoor(b.actor)).open).toBe(door0.open);
      await job({ visibility: "society", society_id: room }); // the poster's own room job: the market lists it only under the room, so it is not "open" here
      expect((await pulse(a.actor)).open).toBe(a0.open);
      expect((await marketDoor(a.actor)).committed.find((c) => c.currency === cur)).toBeUndefined();
      // once the minute is forgotten, everyone reads the public job, and nobody the room job
      ttlCacheForTests(true);
      expect((await pulse(null)).open).toBe(anon0.open + 1);
      expect((await pulse(b.actor)).open).toBe(b0.open + 1);
      expect((await pulse(a.actor)).open).toBe(a0.open + 1);
      expect((await marketDoor(a.actor)).committed.find((c) => c.currency === cur)).toEqual({ currency: cur, total: 1000n, n: 1 });
      // the landing page, home and the market's door read one number for one viewer (26 C-4)
      for (const v of [null, a.actor, b.actor]) expect((await pulse(v)).open).toBe((await marketDoor(v)).open);
    } finally { ttlCacheForTests(null); }
  });

  it("open and settled mean one thing on every screen: past-deadline, direct, demo and a demo company's jobs are not open; confirmed counts as settled (26 C-4)", async () => {
    const a = await company(); const b = await company(); const demoCo = await company();
    await db().updateTable("companies").set({ demo: true }).where("id", "=", demoCo.co.id).execute();
    const before = { pulse: await pulse(null), door: await marketDoor(null), prices: await consensusDoor({ currency: "GBP" }) };
    const cur = "XTO";
    const ins = (over: Record<string, unknown>) => db().insertInto("jobs").values({ id: crypto.randomUUID(), code: `J-XO${crypto.randomUUID().slice(-5).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: a.co.id, title: "x", field_id: "PR", price: 1000, currency: "GBP", state: "open", posted_at: new Date(), ...over }).execute();
    await ins({}); // counted
    await ins({ deadline: new Date(Date.now() - 86400_000) }); // past its deadline
    await ins({ direct: true }); await ins({ demo: true }); await ins({ company_id: demoCo.co.id });
    const after = { pulse: await pulse(null), door: await marketDoor(null), prices: await consensusDoor({ currency: "GBP" }) };
    expect(after.pulse.open - before.pulse.open).toBe(1);
    expect(after.door.open - before.door.open).toBe(1);
    expect(after.prices.open - before.prices.open).toBe(1);
    for (let i = 0; i < 3; i++) await ins({ holder_company_id: b.co.id, currency: cur, state: i === 0 ? "paid" : "confirmed", accepted_at: new Date(), confirmed_at: new Date(), paid_at: i === 0 ? new Date() : null });
    expect((await pulse(null)).settled.find((s) => s.currency === cur)).toEqual({ currency: cur, total: 3000n, n: 3 }); // as Prices counts: both sides confirmed
    expect((await consensusDoor({ currency: cur })).settled).toBe(3);
  });

  it("a demo company's job is marked demo on the market, as a demo job is (26 C-2)", async () => {
    const real = await company(); const demoCo = await company();
    const title = `Demo mark ${crypto.randomUUID().slice(0, 6)}`;
    shows(await post(body({ title }), { actor: demoCo.actor })); shows(await post(body({ title }), { actor: real.actor }));
    await db().updateTable("companies").set({ demo: true }).where("id", "=", demoCo.co.id).execute();
    const rows = (await market({ q: title, limit: 100 }, null)).rows.filter((r) => r.title === title);
    expect(rows.map((r) => [r.company_id === demoCo.co.id, r.demo]).sort()).toEqual([[false, false], [true, true]]);
  });

  it("the market's typical prices are one grouped read and say what typicalPrice says with no viewer", async () => {
    const a = await company(); const b = await company();
    const cur = "XTQ";
    for (const price of [1000, 2000, 3000, 4000]) await db().insertInto("jobs").values({ id: crypto.randomUUID(), code: `J-XQ${crypto.randomUUID().slice(-5).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: a.co.id, holder_company_id: b.co.id, title: "x", field_id: "PR", price, currency: cur, state: "paid", posted_at: new Date(), accepted_at: new Date(), confirmed_at: new Date(Date.now() - price), paid_at: new Date() }).execute();
    const all = await typicalPrices();
    expect(all.get(`PR:${cur}`)).toEqual(await typicalPrice("PR", null, cur));
    expect(all.get(`PR:${cur}`)).toMatchObject({ n: 4, thin: false, p50: 2500n }); // interpolated, as /prices reads it (QA row 38)
    expect(all.get("PR:XTZ") ?? noTypical("XTZ")).toEqual(await typicalPrice("PR", null, "XTZ"));
  });
});
