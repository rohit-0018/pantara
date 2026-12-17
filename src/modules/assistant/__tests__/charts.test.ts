// The assistant's charts (design/09 §Charts): built from the rows a read tool read, kept with the answer, and never drawn from the model's words.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { setEngineForTests } from "@/core/ports/engine";
import { ask, chartsOf } from "../acts/ask";
import { TOOLS } from "../tools";
import { CHART_NOTE, forModel } from "@/core/ports/engine";
import { thread } from "../queries";
import { moneyChart, scoreChart, moneyBy, countBars, pricesFrom, mainCurrency } from "../charts";
import { answerSystem } from "@/core/engine/claude";
import { post } from "@/modules/jobs/acts/post";

import { deliver, confirm } from "@/modules/jobs/acts/move";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";

async function company(name: string) {
  const p = await makePerson(); const co = await makeCompany(p.id, { name });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() {
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("credit_prices").values({ kind: "answer", credits: 1 }).onConflict((oc) => oc.doNothing()).execute();
}
async function settle(poster: Awaited<ReturnType<typeof company>>, holder: Awaited<ReturnType<typeof company>>, price: string, currency = "GBP") {
  const j = shows(await post({ title: "Index the bridge", description: "", fieldId: "PR", price, currency, deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
  await acceptNow({ jobId: j.jobId }, { actor: holder.actor }); await deliver({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: poster.actor });
}

describe("the assistant's charts, pure", () => {
  it("money: one currency on the axis, the one most buckets hold; empty buckets left off; one bar is no chart", () => {
    expect(mainCurrency([{ GBP: 5n, USD: 9n }, { GBP: 1n }])).toEqual({ currency: "GBP", others: ["USD"] });
    const c = moneyChart([{ label: "To fund", sums: { GBP: 1000n } }, { label: "Paid to you", sums: { GBP: 2500n, USD: 100n } }, { label: "Paid by you", sums: {} }])!;
    expect(c).toMatchObject({ kind: "bars", unit: "money", currency: "GBP", rows: [{ label: "To fund", value: "1000" }, { label: "Paid to you", value: "2500" }] });
    expect(c.foot).toContain("USD");
    expect(moneyChart([{ label: "Paid to you", sums: { GBP: 2500n } }])).toBeNull();
    expect(moneyChart([{ label: "a", sums: {} }, { label: "b", sums: { GBP: 0n } }])).toBeNull();
  });
  it("score parts each out of their reach; sums by label, largest first, capped; counts; settled ranges only in one currency and never when all are thin", () => {
    expect(scoreChart(40, [{ label: "Identity", points: 20, max: 20 }, { label: "Paying", points: -5, max: 25 }]).rows).toEqual([{ label: "Identity", value: "20", max: "20" }, { label: "Paying", value: "0", max: "25" }]);
    const by = moneyBy((c) => `By field, ${c}`, [{ label: "A", minor: 100n, currency: "GBP" }, { label: "B", minor: 300n, currency: "GBP" }, { label: "A", minor: 250n, currency: "GBP" }, { label: "C", minor: 50n, currency: "GBP" }], 2)!;
    expect(by.rows).toEqual([{ label: "A", value: "350" }, { label: "B", value: "300" }]);
    expect(by.foot).toBe("1 more not drawn.");
    expect(countBars("n", [{ label: "x", n: 3 }, { label: "y", n: 0 }])).toBeNull();
    expect(countBars("n", [{ label: "x", n: 3 }, { label: "y", n: 1, note: "score 50" }])!.rows[1]).toEqual({ label: "y", value: "1", note: "score 50" });
    const t = { n: 4, p25: 100n, p50: 200n, p75: 300n, currency: "GBP", thin: false };
    expect(pricesFrom([{ fieldId: "PR", fieldName: "P", ...t }])!.rows[0]).toMatchObject({ p25: "100", p50: "200", p75: "300" });
    expect(pricesFrom([{ fieldId: "PR", fieldName: "P", ...t }, { fieldId: "FE", fieldName: "F", ...t, currency: "USD" }])).toBeNull();
    expect(pricesFrom([{ fieldId: "PR", fieldName: "P", ...t, thin: true }])).toBeNull();
  });
});

describe("the assistant's charts, through ask", () => {
  it("a read that drew a chart tells the model so; the chart is kept on the answer and shown again in the conversation; a thin read draws none", async () => {
    await fields();
    const me = await company("Charted"); const other = await company("Payer");
    await settle(other, me, "1000"); await settle(other, me, "2000");
    const score = await TOOLS.find((t) => t.name === "my_score")!.run({}, me.actor);
    expect(score.chart).toMatchObject({ kind: "bars", unit: "points", rows: [{ label: "Checked officially", max: "25" }, { label: "Confirmed by clients", max: "60" }, { label: "Confirmed by people", max: "15" }, { label: "Paying on time", max: "20" }] }); // Checklist 69: a company that has posted under three jobs only takes work, so clients count to 60
    expect(score.text).not.toContain(CHART_NOTE); // the rules engine says the text as it is: the note is only for a model
    expect(forModel(score).endsWith(CHART_NOTE)).toBe(true);
    expect(forModel({ ...score, thin: true })).toBe(score.text);
    expect(chartsOf([{ ...score, thin: true }, null])).toEqual([]);
    expect(chartsOf([score, score])).toHaveLength(1);
    expect(answerSystem(null)).toContain("never draw a chart yourself in text");

    setEngineForTests({ name: "jev", async decompose() { return { outcome: "refused", reason: "no", wouldPass: "" }; }, async answer(req) { const t = await req.call("my_score", {}); return { outcome: "answered", text: "Here is your score.", sources: t!.sources }; } });
    try {
      const a = await ask({ question: "Show me my score as a chart" }, { actor: me.actor });
      const s = shows(a) as { threadId: string; charts: { kind: string; unit: string; rows: { label: string; value: string }[] }[] };
      expect(s.charts).toHaveLength(1);
      expect(s.charts[0]).toMatchObject({ kind: "bars", unit: "points" });
      expect(s.charts[0]!.rows.map((r) => r.label)).toEqual(["Checked officially", "Confirmed by clients", "Confirmed by people", "Paying on time"]);
      const kept = (await thread(s.threadId, me.co.id, me.p.id))!.turns;
      expect(kept[0]!.charts).toEqual([]);
      expect(kept[1]!.charts).toEqual(s.charts);
    } finally { setEngineForTests(null); }
  });
});
