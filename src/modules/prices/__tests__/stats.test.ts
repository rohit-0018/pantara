import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { enqueue, runOnce } from "@/core/jobs";
import { ALERT_BATCH } from "../jobs";
import { stats, jobsBehind, movement, alertsOf, viewsOf, settledByWeek } from "../queries";
import { consensusDoor, priceBoard, settledPrices } from "../consensus-queries";
import { saveView, setAlert, removeAlert } from "../acts/views";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

describe("prices", () => {
  it("figures come from settled jobs and name their sample; a view is stored; an alert fires once per crossing; snapshots record movement", async () => {
    // @spec §Prices · 1, 2, 3, 5, 6, 7, U1, U2, U3, U4, U5
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const p = await makePerson(); const a = await makeCompany(p.id); const b = await makeCompany(p.id);
    const me = await actorFor(p.id, a.id, "owner");
    const settled = async (price: number, hoursToAccept: number) => {
      const id = uuidv7(); const now = Date.now();
      await db().insertInto("jobs").values({ id, code: `J-PR${id.slice(-5).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: a.id, holder_company_id: b.id, title: "x", field_id: "PR", price, currency: "GBP", state: "confirmed", posted_at: new Date(now - (hoursToAccept + 48) * 3600_000), accepted_at: new Date(now - 48 * 3600_000), confirmed_at: new Date(now - 3600_000) }).execute();
    };
    expect(await stats({ field: "PR" })).toEqual([]);
    await settled(10000, 2); await settled(30000, 6);
    expect((await stats({ field: "PR" }))[0]).toMatchObject({ n: 2, thin: true, p50: null });
    await settled(20000, 4);
    const s = (await stats({ field: "PR" }))[0]!;
    expect(s).toMatchObject({ n: 3, thin: false, p50: 20000n, p25: 15000n, p75: 25000n, hoursToAccept: 4 });
    expect(s.sample.length).toBe(3);
    expect((await stats({ field: "PR", sizeMin: 15000n })).at(0)?.n).toBe(2);
    expect((await jobsBehind("PR")).jobs.length).toBe(3);
    const v = shows(await saveView({ name: "PR big", params: { field: "PR", sizeMin: "15000" } }, { actor: me }));
    expect((await viewsOf(a.id)).map((x) => [x.id, x.name])).toEqual([[v.viewId, "PR big"]]);
    const set = await setAlert({ fieldId: "PR", direction: "above", threshold: "15000" }, { actor: me });
    if (set.ok) expect(set.says).toMatch(/'s median price goes above £150\.$/); // in words with the amount, never "p50 … the threshold"
    const al = shows(set);
    await enqueue("alerts.evaluate"); await runOnce(10_000, "t");
    const fired = () => db().selectFrom("notifications").select("kind").where("person_id", "=", p.id).where("kind", "=", "price.alert").execute();
    expect((await fired()).length).toBe(1);
    // the page's words, not "p50", under its own category, and the link keeps the alert's currency (26 N-8, N-9)
    expect(await db().selectFrom("notifications").select(["title", "href", "category"]).where("person_id", "=", p.id).where("kind", "=", "price.alert").executeTakeFirstOrThrow())
      .toEqual({ title: "The median price for Protocol Engineering is now £200, above the £150 you set", href: "/prices?field=PR&currency=GBP", category: "prices" });
    expect((await alertsOf(a.id))[0]).toMatchObject({ id: al.alertId, last_value: 20000n });
    await enqueue("alerts.evaluate"); await runOnce(10_000, "t");
    expect((await fired()).length).toBe(1); // still crossed: no second notification
    await settled(1000, 1); await settled(1000, 1); await settled(1000, 1);
    await enqueue("alerts.evaluate"); await runOnce(10_000, "t");
    expect((await alertsOf(a.id))[0]!.last_value).toBe(5500n); // median of six fell below 15,000: re-armed
    await settled(90000, 1); await settled(90000, 1); await settled(90000, 1); await settled(90000, 1);
    await enqueue("alerts.evaluate"); await runOnce(10_000, "t");
    expect((await fired()).length).toBe(2); // crossed again: fires again
    await enqueue("prices.snapshot"); await runOnce(10_000, "t");
    expect((await movement("PR"))[0]).toMatchObject({ n: 10 });
    expect((await removeAlert({ alertId: al.alertId }, { actor: me })).ok).toBe(true);
    expect(await alertsOf(a.id)).toEqual([]);
  });

  it("a direct or room job is neither counted nor named to a non-party: narrowing the view can never pin down its price; its parties see it (24 E-6, was P4-3)", async () => {
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const p = await makePerson(); const a = await makeCompany(p.id); const b = await makeCompany(p.id);
    const q = await makePerson(); const t = await makeCompany(q.id);
    const poster = await actorFor(p.id, a.id, "owner"); const third = await actorFor(q.id, t.id, "owner");
    const narrow = { field: "PR", days: 30, sizeMin: 7001n, sizeMax: 7001n };
    const before = { third: (await stats(narrow, third))[0]?.n ?? 0, poster: (await stats(narrow, poster))[0]?.n ?? 0, behind: (await jobsBehind("PR", narrow, third)).jobs.length };
    const code = `J-DX${uuidv7().slice(-4).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`;
    await db().insertInto("jobs").values({ id: uuidv7(), code, company_id: a.id, holder_company_id: b.id, title: "Private work", field_id: "PR", price: 7001, currency: "GBP", state: "confirmed", direct: true, visibility: "members", posted_at: new Date(Date.now() - 86400_000), accepted_at: new Date(Date.now() - 3600_000), confirmed_at: new Date() }).execute();
    expect((await stats(narrow, third))[0]?.n ?? 0).toBe(before.third); // not counted: n never moves from 0 to 1
    expect((await stats(narrow, null))[0]?.n ?? 0).toBe(0);
    expect((await stats(narrow, poster))[0]!.n).toBe(before.poster + 1);
    expect((await stats(narrow, poster))[0]!.sample).toContain(code);
    const behind = await jobsBehind("PR", narrow, third);
    expect(behind.jobs.length).toBe(before.behind);
    expect(behind.jobs.map((j) => j.code)).not.toContain(code);
    expect((await jobsBehind("PR", narrow, poster)).jobs.map((j) => j.code)).toContain(code);
    const board = await priceBoard(narrow, third); const plot = await settledPrices(narrow, third);
    expect(board.grand.n).toBe(before.behind);
    expect((plot.byField.get("PR") ?? []).map((x) => x.code)).not.toContain(code);
    expect((await settledPrices(narrow, poster)).byField.get("PR")!.map((x) => x.code)).toContain(code);
    expect((await consensusDoor(narrow, third)).settled).toBe((await consensusDoor(narrow, null)).settled);
  });

  it("the weekly settled chart sums only jobs the viewer may see and no demo company's (24 E-5, E-16)", async () => {
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const p = await makePerson(); const a = await makeCompany(p.id); const b = await makeCompany(p.id); const d = await makeCompany(p.id);
    await db().updateTable("companies").set({ demo: true }).where("id", "=", d.id).execute();
    const q = await makePerson(); const t = await makeCompany(q.id);
    const third = await actorFor(q.id, t.id, "owner"); const poster = await actorFor(p.id, a.id, "owner");
    const cur = "EUR";
    const total = async (v: Parameters<typeof settledByWeek>[2]) => (await settledByWeek(2, cur, v)).weeks.reduce((s, w) => s + w.total, 0n);
    const before = { third: await total(third), poster: await total(poster) };
    const ins = (over: Record<string, unknown>) => db().insertInto("jobs").values({ id: uuidv7(), code: `J-WK${uuidv7().slice(-5).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: a.id, holder_company_id: b.id, title: "x", field_id: "PR", price: 4321, currency: cur, state: "confirmed", posted_at: new Date(), accepted_at: new Date(), confirmed_at: new Date(), ...over }).execute();
    await ins({ direct: true, visibility: "members" }); // a direct job
    await ins({ holder_company_id: d.id }); // held by a demo company
    expect(await total(third)).toBe(before.third);
    expect(await total(poster)).toBe(before.poster + 4321n); // the party sees its own direct job
  });

  it("evaluates alerts in batches through the queue cursor, each firing once (review 24 L-14)", async () => {
    await db().insertInto("fields").values({ id: "PB", name: "Batch Field", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 9 }).onConflict((oc) => oc.doNothing()).execute();
    const p = await makePerson(); const a = await makeCompany(p.id); const b = await makeCompany(p.id);
    for (const price of [10000, 20000, 30000]) {
      const id = uuidv7(); const now = Date.now();
      await db().insertInto("jobs").values({ id, code: `J-PB${id.slice(-5).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: a.id, holder_company_id: b.id, title: "x", field_id: "PB", price, currency: "EUR", state: "confirmed", posted_at: new Date(now - 72 * 3600_000), accepted_at: new Date(now - 48 * 3600_000), confirmed_at: new Date(now - 3600_000) }).execute();
    }
    const n = ALERT_BATCH + 3;
    await db().insertInto("price_alerts").values(Array.from({ length: n }, () => ({ id: uuidv7(), company_id: a.id, person_id: p.id, field_id: "PB", currency: "EUR", direction: "above", threshold: 100 }))).execute();
    const job = await enqueue("alerts.evaluate"); await runOnce(20_000, "t");
    const row = await db().selectFrom("jobs_queue").select(["done_at", "payload"]).where("id", "=", job).executeTakeFirstOrThrow();
    expect(row.done_at).not.toBeNull();
    expect((row.payload as { _cursor?: unknown })._cursor).toBeTruthy();
    const fired = () => db().selectFrom("notifications").select("id").where("person_id", "=", p.id).where("kind", "=", "price.alert").execute();
    expect((await fired()).length).toBe(n);
    await enqueue("alerts.evaluate"); await runOnce(20_000, "t");
    expect((await fired()).length).toBe(n);
  });

  it("a removed member's price alert stops firing; it fires again when they are taken back on (27 S-10)", async () => {
    // @spec §Prices · 7, U4 × §People inside a company (the P2-6 rule)
    await db().insertInto("fields").values({ id: "PX", name: "Removal Field", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 10 }).onConflict((oc) => oc.doNothing()).execute();
    const owner = await makePerson(); const a = await makeCompany(owner.id); const b = await makeCompany(owner.id);
    const gone = await makePerson(); const mid = uuidv7();
    await db().insertInto("memberships").values({ id: mid, person_id: gone.id, company_id: a.id, role: "manager" }).execute();
    for (const price of [10000, 20000, 30000]) {
      const id = uuidv7(); const now = Date.now();
      await db().insertInto("jobs").values({ id, code: `J-PX${id.slice(-5).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: a.id, holder_company_id: b.id, title: "x", field_id: "PX", price, currency: "CHF", state: "confirmed", direct: true, visibility: "members", posted_at: new Date(now - 72 * 3600_000), accepted_at: new Date(now - 48 * 3600_000), confirmed_at: new Date(now - 3600_000) }).execute();
    }
    await db().insertInto("price_alerts").values({ id: uuidv7(), company_id: a.id, person_id: gone.id, field_id: "PX", currency: "CHF", direction: "above", threshold: 100 }).execute();
    await db().updateTable("memberships").set({ removed_at: new Date() }).where("id", "=", mid).execute();
    const fired = () => db().selectFrom("notifications").select("id").where("person_id", "=", gone.id).where("kind", "=", "price.alert").execute();
    await enqueue("alerts.evaluate"); await runOnce(10_000, "t");
    expect(await fired()).toEqual([]); // built from the company's direct work, which they may no longer read
    await db().updateTable("memberships").set({ removed_at: null }).where("id", "=", mid).execute();
    await enqueue("alerts.evaluate"); await runOnce(10_000, "t");
    expect((await fired()).length).toBe(1);
  });
});
