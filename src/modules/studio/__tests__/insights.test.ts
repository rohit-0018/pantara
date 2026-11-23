// Insights: prices against settled work, the cost of posting with the fee, and who in the network delivered in a field (client call 2026-11-13).
import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { takeRate } from "@/core/money";
import { priceReadings, costReadings, networkReadings } from "../insights";
import { makeCompany, makePerson } from "../../../../tests/setup/helpers";
import { FIELDS } from "../../../../db/seed/system/fields";

type P = Parameters<typeof priceReadings>[0];
const plan = (rows: Record<string, unknown>[], priced: Record<number, unknown> = {}, company_id = "00000000-0000-4000-8000-000000000001") =>
  ({ company_id, rows: rows.map((r) => ({ title: "J", dependsOn: [], currency: "GBP", fieldId: "DS", price: null, ...r })), estimate: { priced } }) as unknown as P;

describe("price and cost readings", () => {
  it("sets each price beside settled work, and says too few when the sample is thin", () => {
    const p = plan([{ seq: 1, price: 90000n }, { seq: 2, price: 150000n }, { seq: 3, price: 50000n }, { seq: 4, fieldId: "CP" }],
      { 1: { p50: "100000", n: 6, thin: false }, 2: { p50: "100000", n: 6, thin: false }, 3: { p50: null, n: 2, thin: true } });
    const out = priceReadings(p);
    expect(out.map((x) => x.seq)).toEqual([1, 2, 3]);
    expect(out[0]).toMatchObject({ suggested: "100000", n: 6, pct: -10 });
    expect(out[1]!.pct).toBe(50);
    expect(out[2]).toMatchObject({ suggested: null, n: 2, pct: null });
  });

  it("totals what posting now costs with the fee on each job, leaving posted and capital rows out", () => {
    const p = plan([{ seq: 1, price: 100000n }, { seq: 2, price: 2000000n }, { seq: 3 }, { seq: 4, price: 5000n, postedJobId: "x" }, { seq: 5, fieldId: "CP", price: 9000n }]);
    const { cost, unpriced } = costReadings(p);
    const fee = takeRate(100000n) + takeRate(2000000n);
    expect(cost).toEqual([{ currency: "GBP", jobs: "2100000", fee: String(fee), pay: String(2100000n + fee), n: 2 }]);
    expect(unpriced).toBe(1);
  });
});

describe("network readings", () => {
  beforeAll(async () => {
    await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
  });
  const job = (poster: string, holder: string, field: string, state: string) => { const id = uuidv7(); return db().insertInto("jobs").values({ id, code: `J-IN${id.slice(-6).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: poster, holder_company_id: holder, title: "x", field_id: field, price: 10000, currency: "GBP", state: state as "confirmed", posted_at: new Date(Date.now() - 9e7), accepted_at: new Date(Date.now() - 8e7), confirmed_at: new Date() }).execute(); };

  it("names a company the member worked with that settled work in the field, and not a stranger", async () => {
    const [a, b, c] = await Promise.all([makePerson(), makePerson(), makePerson()]);
    const me = await makeCompany(a.id), friend = await makeCompany(b.id), stranger = await makeCompany(c.id);
    await job(me.id, friend.id, "PR", "confirmed"); await job(me.id, friend.id, "DS", "confirmed"); await job(stranger.id, friend.id, "DS", "confirmed");
    const p = plan([{ seq: 1, title: "Logo", fieldId: "DS", price: 50000n }, { seq: 2, fieldId: "CP" }], {}, me.id);
    const out = await networkReadings(p, { DS: "Design" });
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ seq: 1, companyId: friend.id, n: 2, worked: true, fieldName: "Design" });
    expect(out[0]!.invite).toBe(`/jobs/new?invite=${friend.id}&field=DS&price=500.00&currency=GBP`);
    expect(out.find((x) => x.companyId === stranger.id)).toBeUndefined();
  });
});
