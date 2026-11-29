// Business Analytics (Kirill, 2026-11-22): every figure is worked out from stored rows, and a project is read only by the company that runs it.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import "@/modules/projects/events";
import { post } from "@/modules/jobs/acts/post";
import { accept } from "@/modules/jobs/acts/accept";
import { create } from "@/modules/projects/acts/project";
import { spendByField, timelineOf, priceVsTypical, splitOf, fieldsToCover, unpricedOf, raiseOf, workIn, LEGAL_FIELDS, type AJob, type ABrick } from "../analytics";
import { analyticsHome, projectAnalytics } from "../analytics-queries";
import { analyticsCards, SOON } from "../ui/analytics/specs";
import type { CardSpec, Move } from "../ui/analytics/types";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

const DAY = 86_400_000;
/** every word a card puts on screen (colours are CSS variables, so "--" is only looked for in words) */
const words = (cards: CardSpec[]) => cards.flatMap((c) => [c.title, c.figure, c.unit ?? "", c.line, c.detail.lead, ...(c.chart ? [c.chart.label] : []),
  ...(c.chart && "segs" in c.chart ? c.chart.segs.flatMap((x) => [x.label, x.note]) : []), ...[c.action, ...c.detail.moves].filter((m): m is Move => !!m).map((m) => m.label),
  ...c.detail.groups.flatMap((g) => [g.title, g.empty ?? "", ...g.rows.flatMap((r) => [r.label, r.sub ?? "", r.value ?? "", r.tag ?? ""])]), ...c.detail.proposals.flatMap((p) => [p.say, p.ask])]);
const NOW = new Date("2026-11-23T12:00:00Z");
const job = (o: Partial<AJob>): AJob => ({ id: o.code ?? "J-X", code: "J-X", title: "Work", state: "open", link: "open", step: 0, price: 1000n, currency: "GBP", deadline: null, fieldId: "PR", fieldName: "Protocol Engineering", solid: "#2f6fed", deep: "#1a3f8f", ...o });
const brick = (o: Partial<ABrick>): ABrick => ({ planId: "p", seq: 1, title: "Brick", fieldId: "PR", fieldName: "Protocol Engineering", solid: "#2f6fed", deep: "#1a3f8f", price: null, currency: "GBP", postedJobId: null, jobState: null, byAi: false, inHouse: false, capital: null, raise: null, ...o });

describe("analytics figures", () => {
  it("spend is by field, one currency at a time, the currency with the most jobs first; an ended job costs nothing", () => {
    const s = spendByField([
      job({ code: "A", price: 1000n }), job({ code: "B", price: 3000n, state: "accepted" }), job({ code: "C", fieldId: "FE", fieldName: "Front End", price: 500n }),
      job({ code: "D", currency: "USDC", price: 2000n }), job({ code: "E", fieldId: "FE", fieldName: "Front End", price: 9999n, state: "withdrawn" }),
    ]);
    expect(s.map((x) => [x.currency, x.total, x.n])).toEqual([["GBP", 4500n, 3], ["USDC", 2000n, 1]]);
    expect(s[0]!.fields.map((f) => [f.fieldId, f.minor, f.n])).toEqual([["PR", 4000n, 2], ["FE", 500n, 1]]);
    expect(spendByField([])).toEqual([]);
  });

  it("the timeline reads the steps, the step the project is on, the next deadline ahead and what is late with nobody delivered", () => {
    const t = timelineOf([
      job({ code: "A", step: 0, state: "confirmed" }),
      job({ code: "B", step: 1, state: "accepted", deadline: new Date(+NOW - 2 * DAY) }),
      job({ code: "C", step: 1, state: "open", deadline: new Date(+NOW + 3 * DAY) }),
      job({ code: "E", step: 1, state: "delivered", deadline: new Date(+NOW - 5 * DAY) }), // delivered on time or not, it waits on a tick, not on work
      job({ code: "D", step: 2, state: "open" }),
      job({ code: "F", step: 3, state: "withdrawn", deadline: new Date(+NOW - 9 * DAY) }),
    ], NOW);
    expect(t).toMatchObject({ deep: 3, at: 2, next: { code: "C", days: 3 }, late: [{ code: "B", days: 2 }] });
    expect(t.steps).toEqual([{ step: 1, total: 1, closed: 1, held: 0 }, { step: 2, total: 3, closed: 0, held: 2 }, { step: 3, total: 1, closed: 0, held: 0 }]);
    expect(t.last).toEqual(new Date(+NOW + 3 * DAY));
    expect(timelineOf([job({ state: "paid" })], NOW)).toMatchObject({ deep: 1, at: 1, next: null, late: [] });
    expect(timelineOf([], NOW)).toMatchObject({ deep: 0, at: 0, steps: [] });
  });

  it("a price is above, below or inside the middle half of its field's settled prices, or too few to say", () => {
    const typical = new Map([["PR:GBP", { p25: 800n, p50: 1000n, p75: 1200n, n: 5, thin: false }], ["FE:GBP", { p25: null, p50: null, p75: null, n: 2, thin: true }]]);
    const p = priceVsTypical([
      job({ code: "A", price: 1500n }), job({ code: "B", price: 1000n }), job({ code: "C", price: 700n }),
      job({ code: "D", fieldId: "FE", price: 500n }), job({ code: "E", price: 99n, state: "expired" }), job({ code: "F", price: 1000n, currency: "USDC" }),
    ], (f, c) => typical.get(`${f}:${c}`));
    expect(p.rows.map((r) => [r.code, r.band, r.diffPct])).toEqual([["A", "above", 50], ["B", "within", 0], ["C", "below", -30], ["D", "thin", null], ["F", "thin", null]]);
    expect(p).toMatchObject({ above: 1, within: 1, below: 1, thin: 2 });
  });

  it("the plan splits as the Studio's Insights do: capital apart, Pantara AI, legal for a firm, the team's own fields, the rest for a supplier", () => {
    const s = splitOf([
      brick({ seq: 1, fieldId: "CP", capital: { locked: true, why: "check" } }), brick({ seq: 2, fieldId: "FE", byAi: true }), brick({ seq: 3, fieldId: "LE" }),
      brick({ seq: 4, fieldId: "DS", inHouse: true }), brick({ seq: 5, fieldId: "PR" }), brick({ seq: 6, fieldId: "CM", inHouse: true }),
    ]);
    expect(Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v.map((b) => b.seq)]))).toEqual({ capital: [1], ai: [2], legal: [3, 6], team: [4], market: [5] });
  });

  it("the fields to cover, the bricks still to price and the raise come from work not done and bricks not posted", () => {
    const split = splitOf([brick({ seq: 1, fieldId: "PR" }), brick({ seq: 2, fieldId: "LE", fieldName: "Legal" }), brick({ seq: 3, fieldId: "SC", postedJobId: "j" }), brick({ seq: 4, fieldId: "DS", inHouse: true, price: "100" })]);
    const jobs = [job({ fieldId: "PR" }), job({ fieldId: "FE", state: "paid" }), job({ fieldId: "LE", state: "accepted" }), job({ fieldId: "LE", state: "withdrawn" })];
    expect(fieldsToCover(jobs, split).map((f) => f.fieldId)).toEqual(["PR", "LE"]);
    expect(unpricedOf(split).map((b) => b.seq)).toEqual([1, 2]);
    expect(workIn(jobs, split.legal, LEGAL_FIELDS)).toMatchObject({ jobs: [{ fieldId: "LE", state: "accepted" }], bricks: [{ seq: 2 }] });
    expect(raiseOf([brick({ raise: { minor: "10000", currency: "GBP" } }), brick({ raise: { minor: "20000", currency: "GBP" } }), brick({})])).toEqual([{ currency: "GBP", minor: 30000n }]);
  });
});

async function company(plan?: "house") {
  const p = await makePerson(); const co = await makeCompany(p.id, plan ? { plan } : {});
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() {
  await db().insertInto("fields").values([
    { id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }, { id: "FE", name: "Front End", hue_solid: "#8b47e0", hue_room: "#f0e6fc", hue_deep: "#5a2a99", position: 2 },
    { id: "LE", name: "Legal", hue_solid: "#27408b", hue_room: "#e3e8f5", hue_deep: "#1b2d63", position: 3 }, { id: "CP", name: "Capital", hue_solid: "#c79a18", hue_room: "#f8efd4", hue_deep: "#6f560d", position: 4 },
    { id: "DS", name: "Design", hue_solid: "#ff9159", hue_room: "#ffeadf", hue_deep: "#9a4a1f", position: 5 },
  ]).onConflict((oc) => oc.doNothing()).execute();
}
const tomorrow = () => new Date(Date.now() + DAY);
const postJob = async (actor: Awaited<ReturnType<typeof company>>["actor"], title: string, fieldId: string, price: string) => {
  const j = shows(await post({ title, description: "", fieldId, price, currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor }));
  await db().updateTable("jobs").set({ approval: false }).where("id", "=", j.jobId).execute(); // first-come, as posted before 0082 (request to take)
  return j;
};
/** a confirmed job in a field, held by `holder`: the delivery the directory credits */
const delivered = async (posterId: string, holderId: string, fieldId: string) =>
  db().insertInto("jobs").values({ id: uuidv7(), code: `J-T${uuidv7().slice(-6).toUpperCase()}`, company_id: posterId, holder_company_id: holderId, field_id: fieldId, title: "Delivered work", price: 1000n, currency: "GBP", state: "confirmed", confirmed_at: new Date() }).execute();

describe("analytics reads", () => {
  it("the company that runs a project reads its analytics; another company, a company holding one of its steps and a bad id read none", async () => {
    // @spec Kirill 2026-11-22 · Business Analytics needs a project; GUIDELINES §5 (outsider, member, counterparty)
    await fields();
    const me = await company("house"), other = await company("house"), holder = await company(), supplier = await company();
    const a = await postJob(me.actor, "Indexer for the bridge", "PR", "1000"), b = await postJob(me.actor, "Explorer pages", "FE", "2000");
    const proj = shows(await create({ title: "Explorer v2", jobIds: [a.jobId, b.jobId] }, { actor: me.actor }));
    const id = (await db().selectFrom("projects").select("id").where("code", "=", proj.code).executeTakeFirstOrThrow()).id;
    expect((await accept({ jobId: a.jobId }, { actor: holder.actor })).ok).toBe(true);
    await delivered(other.co.id, supplier.co.id, "PR");
    await delivered(other.co.id, me.co.id, "PR"); // the company's own delivery is not a supplier for its own project

    const mine = await projectAnalytics(id, me.actor, new Date());
    expect(mine).not.toBeNull();
    expect(mine!.project).toMatchObject({ id, code: proj.code, title: "Explorer v2" });
    expect(mine!.spend.map((s) => [s.currency, s.total])).toEqual([["GBP", 3000n]]);
    expect(mine!.figures).toMatchObject({ total: 2, held: 1, ready: 1 });
    expect(mine!.who.map((f) => [f.fieldId, f.companies.map((c) => c.handle)])).toEqual([["PR", [supplier.co.handle]], ["FE", []]]);
    expect(mine!.plans).toEqual([]);
    const cards = analyticsCards(mine!, me.actor.settings);
    expect(cards.map((c) => c.key)).toEqual(["spend", "progress", "timeline", "who", "price", "split", "legal", "capital"]);
    expect(cards.filter((c) => c.sample).map((c) => c.key)).toEqual(["split", "legal", "capital"]); // no plan and no legal or capital jobs: drawn from the sample, tagged so
    expect(cards.find((c) => c.key === "who")!.detail.proposals.map((p) => p.say)).toEqual(["Nobody listed has delivered Front End yet"]);
    expect(cards.find((c) => c.key === "spend")).toMatchObject({ figure: "£30", line: "67% Front End" });
    for (const w of [...words(cards), ...SOON.flatMap((x) => [x.title, x.line])]) expect(w, w).not.toMatch(/[–—]|--/);

    expect(await projectAnalytics(id, other.actor)).toBeNull();
    expect(await projectAnalytics(id, holder.actor)).toBeNull(); // it may open the project's page for its step, not the owner's figures
    expect(await projectAnalytics("not-a-uuid", me.actor)).toBeNull();
    expect(await projectAnalytics(uuidv7(), me.actor)).toBeNull();
  });

  it("the frame says whether the company is on House and lists only the projects it runs", async () => {
    await fields();
    const me = await company("house"), other = await company();
    const a = await postJob(me.actor, "Indexer for the bridge", "PR", "1000");
    const proj = shows(await create({ title: "Explorer v2", jobIds: [a.jobId] }, { actor: me.actor }));
    const home = await analyticsHome(me.actor);
    expect(home.house).toBe(true);
    expect(home.projects.map((p) => [p.code, p.total, p.cost])).toEqual([[proj.code, 1, [{ currency: "GBP", minor: 1000n }]]]);
    expect(await analyticsHome(other.actor)).toEqual({ house: false, projects: [] });
  });

  it("a plan linked to the project splits its bricks: legal for a firm, capital locked without the investor check, the team's own field, a supplier for the rest", async () => {
    await fields();
    const me = await company("house");
    const proj = shows(await create({ title: "Open the studio", jobIds: [] }, { actor: me.actor }));
    const id = (await db().selectFrom("projects").select("id").where("code", "=", proj.code).executeTakeFirstOrThrow()).id;
    await db().insertInto("company_fields").values({ company_id: me.co.id, field_id: "DS", kind: "worked" }).execute();
    const rows = [
      { seq: 1, title: "Company formation", fieldId: "LE", price: null, currency: "GBP", criteria: ["Registered"], dependsOn: [] },
      { seq: 2, title: "Seed round", fieldId: "CP", price: null, currency: "GBP", criteria: ["Raised"], dependsOn: [] },
      { seq: 3, title: "Brand identity", fieldId: "DS", price: "50000", currency: "GBP", criteria: ["Delivered"], dependsOn: [] },
      { seq: 4, title: "Booking backend", fieldId: "PR", price: null, currency: "GBP", criteria: ["Live"], dependsOn: [3] },
    ];
    await db().insertInto("studio_plans").values({ id: uuidv7(), company_id: me.co.id, person_id: me.p.id, objective: "Open the studio", state: "draft", project_id: id, rows: JSON.stringify(rows) }).execute();
    const a = (await projectAnalytics(id, me.actor))!;
    expect(a.plans).toHaveLength(1);
    const seqs = (bs: { seq: number }[]) => bs.map((b) => b.seq);
    expect({ legal: seqs(a.split.legal), capital: seqs(a.split.capital), team: seqs(a.split.team), market: seqs(a.split.market), ai: seqs(a.split.ai) }).toEqual({ legal: [1], capital: [2], team: [3], market: [4], ai: [] });
    expect(a.capital.locked).toMatch(/raiser check/);
    expect(seqs(a.legal.bricks)).toEqual([1]);
    expect(seqs(a.unpriced)).toEqual([4, 1]);
    expect(a.who.map((f) => f.fieldId)).toEqual(["PR", "LE"]);
    const cards = analyticsCards(a, me.actor.settings);
    expect(cards.some((c) => c.sample)).toBe(false);
    expect(cards.find((c) => c.key === "split")).toMatchObject({ figure: "3", line: "2 need a supplier", action: { href: `/studio/${a.plans[0]!.id}` } });
    expect(cards.find((c) => c.key === "capital")!.action).toEqual({ label: "Get checked", href: "/settings#verification" });
    for (const w of words(cards)) expect(w, w).not.toMatch(/[–—]|--/);
  });
});
