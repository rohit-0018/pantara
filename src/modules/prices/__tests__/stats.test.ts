import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { enqueue, runOnce } from "@/core/jobs";
import { ALERT_BATCH } from "../jobs";
import { stats, jobsBehind, movement, alertsOf, viewsOf } from "../queries";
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

  it("a direct job counts in the figure but is named only to its parties: the jobs behind say how many more, with no title (P4-3)", async () => {
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const p = await makePerson(); const a = await makeCompany(p.id); const b = await makeCompany(p.id);
    const q = await makePerson(); const t = await makeCompany(q.id);
    const poster = await actorFor(p.id, a.id, "owner"); const third = await actorFor(q.id, t.id, "owner");
    const before = (await stats({ field: "PR", days: 30 }, third))[0]?.n ?? 0;
    const code = `J-DX${uuidv7().slice(-4).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`;
    await db().insertInto("jobs").values({ id: uuidv7(), code, company_id: a.id, holder_company_id: b.id, title: "Private work", field_id: "PR", price: 7000, currency: "GBP", state: "confirmed", direct: true, visibility: "members", posted_at: new Date(Date.now() - 86400_000), accepted_at: new Date(Date.now() - 3600_000), confirmed_at: new Date() }).execute();
    const toThird = (await stats({ field: "PR", days: 30 }, third))[0]!;
    expect(toThird.n).toBe(before + 1); // counted
    expect(toThird.sample).not.toContain(code); // never named
    expect((await stats({ field: "PR", days: 30 }, poster))[0]!.sample).toContain(code);
    const behind = await jobsBehind("PR", { days: 30 }, third);
    expect(behind.jobs.map((j) => j.code)).not.toContain(code); expect(behind.hidden).toBe(1);
    expect(behind.jobs.map((j) => j.title)).not.toContain("Private work");
    const own = await jobsBehind("PR", { days: 30 }, poster);
    expect(own.jobs.map((j) => j.code)).toContain(code); expect(own.hidden).toBe(0);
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
});
