// Charts in the Studio thread (design/29 §Charts, client call 2026-11-03): drawn from stored rows by show_chart, free and read-only; another
// company's plan draws nothing, and a price range only counts settled work the viewer may see.
import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { ttlCacheForTests } from "@/core/ttl-cache";
import type { ChartData } from "@/core/agent/turns";
import { post } from "@/modules/jobs/acts/post";

import { deliver, confirm } from "@/modules/jobs/acts/move";
import { callTool, specs } from "../catalogue";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";
import { FIELDS } from "../../../../db/seed/system/fields";

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id, {});
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
type Me = Awaited<ReturnType<typeof company>>;
const row = (seq: number, price: string | null, extra: object = {}) => ({ seq, title: `Step ${seq}`, fieldId: "FE", typeCode: null, price, currency: "GBP", criteria: ["Done"], scope: "Scope", dependsOn: [], phase: "build", ...extra });
async function plan(me: Me, rows: object[]) {
  const id = uuidv7();
  await db().insertInto("studio_plans").values({ id, company_id: me.co.id, person_id: me.p.id, objective: "Ship it", state: "draft", rows: JSON.stringify(rows) }).execute();
  return id;
}
const ctx = (me: Me) => ({ actor: me.actor, threadId: uuidv7(), memberSaid: [] });
const chartOf = (c: unknown) => (c as { result: { chart?: ChartData; thin: boolean } }).result;

beforeAll(async () => {
  await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
  ttlCacheForTests(false);
});

describe("show_chart", () => {
  // @spec §The Studio · 3 (client call 2026-11-03: interactive charts)
  it("draws what each job pays from the stored plan, unpriced rows as no price and another currency off the axis; another company's plan draws nothing", async () => {
    const me = await company(); const other = await company();
    const id = await plan(me, [row(1, "50000"), row(2, null), row(3, "150000", { fieldId: "SC" }), row(4, "9900", { currency: "EUR" })]);
    expect(chartOf(await callTool("show_chart", { chart: "plan_cost", planId: id }, ctx(other)))).toMatchObject({ thin: true });
    expect(chartOf(await callTool("show_chart", { chart: "plan_cost", planId: id }, ctx(other))).chart).toBeUndefined();
    expect(chartOf(await callTool("show_chart", { chart: "plan_cost" }, ctx(me))).chart).toBeUndefined();
    const c = chartOf(await callTool("show_chart", { chart: "plan_cost", planId: id }, ctx(me))).chart as Extract<ChartData, { kind: "plan_cost" }>;
    expect(c).toMatchObject({ kind: "plan_cost", currency: "GBP", total: "224000", otherCurrency: [4], title: "What each job pays: £2,240 in all with Pantara's fee" }); // the plan's one total, fee in it (Checklist 28)
    expect(c).toMatchObject({ kind: "plan_cost" });
    expect(c.bars.map((b) => [b.seq, b.value])).toEqual([[1, "50000"], [2, null], [3, "150000"]]);
  });

  it("draws settled prices per field with the job's own price marked, and says so when nothing has settled", async () => {
    const me = await company();
    const id = await plan(me, [row(1, "250000")]);
    const none = chartOf(await callTool("show_chart", { chart: "prices", planId: id, seq: 1 }, ctx(me)));
    expect(none.chart).toBeUndefined();
    const hp = await makePerson(); const hc = await makeCompany(hp.id, {});
    for (const person of [hp.id, me.p.id]) await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: person, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
    const holder = await actorFor(hp.id, hc.id, "owner");
    for (const price of ["100000", "200000", "300000"]) {
      const j = shows(await post({ title: "A dashboard", description: "", fieldId: "FE", price, currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: me.actor }));
      await acceptNow({ jobId: j.jobId }, { actor: holder }); await deliver({ jobId: j.jobId }, { actor: holder }); await confirm({ jobId: j.jobId }, { actor: holder }); await confirm({ jobId: j.jobId }, { actor: me.actor });
    }
    const c = chartOf(await callTool("show_chart", { chart: "prices", planId: id, seq: 1 }, ctx(me))).chart as Extract<ChartData, { kind: "prices" }>;
    expect(c.rows).toEqual([expect.objectContaining({ fieldId: "FE", n: 3, p25: "150000", p50: "200000", p75: "250000", mine: true })]);
    expect(c.marker).toEqual({ label: "Job 1", value: "250000", fieldId: "FE" });
    expect(chartOf(await callTool("show_chart", { chart: "prices", planId: id, seq: 9 }, ctx(me))).chart).toBeUndefined();
  });

  it("is offered in a plain conversation and not in a job's", () => {
    expect(specs().some((s) => s.name === "show_chart")).toBe(true);
    expect(specs("job").some((s) => s.name === "show_chart")).toBe(false);
  });
});
