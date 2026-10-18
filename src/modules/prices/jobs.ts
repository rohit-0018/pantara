// prices.snapshot (on settlement + daily) writes price_stats_daily; alerts.evaluate (hourly) fires once per crossing (SPEC §Prices · 5, 7, U1, U4).
import { registerJob } from "@/core/jobs";
import { db, tx } from "@/core/db/client";
import { notify } from "@/core/notify";
import { fmt, CURRENCIES } from "@/core/money";
import { stats } from "./queries";
import { ANY_MEMBER } from "@/modules/jobs/queries";

registerJob("prices.snapshot", async () => {
  const day = new Date().toISOString().slice(0, 10);
  for (const currency of CURRENCIES) {
    const rows = await stats({ currency, days: 365 }, ANY_MEMBER); // the snapshot members read: never a direct or room job (24 E-6)
    for (const r of rows) {
      await db().insertInto("price_stats_daily").values({ day, field_id: r.fieldId, currency, n: r.n, p25: r.p25, p50: r.p50, p75: r.p75, median_hours_to_accept: r.hoursToAccept })
        .onConflict((oc) => oc.columns(["day", "field_id", "currency"]).doUpdateSet({ n: r.n, p25: r.p25, p50: r.p50, p75: r.p75, median_hours_to_accept: r.hoursToAccept })).execute();
    }
  }
});

/** Alerts per step; the queue's cursor carries the rest (24 L-14). */
export const ALERT_BATCH = 200;
/** An alert's metric in the Prices page's words (26 N-8). */
export const METRIC_WORDS: Record<string, string> = { p50: "The median price", p25: "The lower quartile price", p75: "The upper quartile price" };

registerJob("alerts.evaluate", async (_payload, { cursor }) => {
  const after = typeof cursor === "string" ? cursor : null;
  // only a person still in the company: a removed member stops hearing, and stats() below reads as them, so an alert is built from what they
  // may see now (27 S-10, the P2-6 rule searches.evaluate keeps). The alert is kept, so it comes back if they are taken on again
  const alerts = await db().selectFrom("price_alerts").selectAll("price_alerts")
    .where((eb) => eb.exists(eb.selectFrom("memberships as m").select("m.id").whereRef("m.person_id", "=", "price_alerts.person_id").whereRef("m.company_id", "=", "price_alerts.company_id").where("m.removed_at", "is", null)))
    .$if(after !== null, (q) => q.where("price_alerts.id", ">", after!)).orderBy("price_alerts.id").limit(ALERT_BATCH).execute();
  const cache = new Map<string, Awaited<ReturnType<typeof stats>>>();
  for (const a of alerts) {
    // the figure this member sees on /prices: stats() for its own company, so a room or direct job it may read counts here as there (26 C-4)
    const key = `${a.company_id}:${a.person_id}:${a.currency}`;
    if (!cache.has(key)) cache.set(key, await stats({ currency: a.currency, days: 365 }, { personId: a.person_id, companyId: a.company_id, operator: false }));
    const row = cache.get(key)!.find((r) => r.fieldId === a.field_id);
    const value = row && !row.thin ? (row[a.metric as "p50" | "p25" | "p75"] as bigint | null) : null;
    if (value === null || value === undefined) continue;
    const threshold = BigInt(a.threshold);
    const crossed = a.direction === "above" ? value > threshold : value < threshold;
    const was = a.last_value === null ? null : BigInt(a.last_value);
    const wasCrossed = was === null ? false : a.direction === "above" ? was > threshold : was < threshold;
    await tx(async (t) => {
      // claimed against the value it was read with: two runs at once fire one alert, not two (24 L-14, L-4)
      const won = await t.updateTable("price_alerts").set({ last_value: value, ...(crossed && !wasCrossed ? { last_fired_at: new Date() } : {}) }).where("id", "=", a.id)
        .where((eb) => (a.last_value === null ? eb("last_value", "is", null) : eb("last_value", "=", a.last_value))).executeTakeFirst();
      if (crossed && !wasCrossed && Number(won.numUpdatedRows)) {
        const f = await t.selectFrom("fields").select("name").where("id", "=", a.field_id).executeTakeFirstOrThrow();
        // the Prices page's own words, not p50/p25/p75, and its link keeps the alert's currency so the page shows the same figure (26 N-8)
        const what = METRIC_WORDS[a.metric] ?? "The price";
        await notify(t, { personId: a.person_id, companyId: a.company_id, category: "prices", kind: "price.alert", title: `${what} for ${f.name} is now ${fmt(value, a.currency)}, ${a.direction} the ${fmt(threshold, a.currency)} you set`, href: `/prices?field=${a.field_id}&currency=${a.currency}` });
      }
    });
  }
  return alerts.length < ALERT_BATCH ? { done: true } : { done: false, cursor: alerts[alerts.length - 1]!.id };
});
