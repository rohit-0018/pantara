// studio.decompose / savePlan / postPlan / deletePlan — SPEC §The Studio · 1–11, U1–U5
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { engine, metered, type CutTemplate, type CutRow, type Registry, type DecomposeResult } from "@/core/ports/engine";
import { cutFromNamedTemplate } from "@/core/engine/rules";
import { tailor, answersFor, questionsOf } from "@/core/engine/tailor";
import { keepAsTemplate } from "./templates";
import type { Actor } from "@/core/session";
import type { Tx } from "@/core/db/client";
import { writeJob } from "@/modules/jobs/acts/post";
import { createProject } from "@/modules/projects/acts/project";
import { typicalPrice, stats } from "@/modules/prices/queries";
import type { Viewer } from "@/modules/jobs/queries";
import { z } from "zod";
import { fmt, toMinor, toDecimalString, CURRENCIES } from "@/core/money";
import { underCap, openJobsOf, openJobsNeeded, planFor, biggerPlan, intoProject } from "@/core/plans";
import { capWord } from "@/core/plan-shape";
import { acyclic, dropRow } from "../reshape";
import { JobBody } from "@/modules/jobs/schema";
import { DecomposeInput, SavePlanInput, EditRowsInput, PostPlanInput, PlanIdInput, TailorPlanInput, PlanRow } from "../schema";

/** How a row was priced: `basis` "type" is settled work of the row's own job type, "field" is its whole field (the same figures /prices
 *  shows) when the type alone has too few; `typeN` is how many of the exact type there were. Older plans carry no basis: read as "type". */
export type Priced = { p50: string | null; n: number; thin: boolean; sample: string[]; basis?: "type" | "field"; typeN?: number; /** the median weeks from taken to confirmed of the same jobs; absent on older plans, null when too few to say */ weeks?: number | null };
export type Estimate = { cost: Record<string, string>; weeks: number | null; thinRows: number[]; priced: Record<number, Priced> };

/** Price every row from settled work and estimate the whole: cost by currency, weeks along the longest dependency chain (SPEC §Studio · 3, 7, U3). */
export async function estimate(rows: PlanRow[], viewer: Viewer = null, fill = true): Promise<{ rows: PlanRow[]; estimate: Estimate }> {
  const priced: Estimate["priced"] = {};
  const weeksOf: Record<number, number | null> = {};
  const out: PlanRow[] = [];
  const byField = new Map<string, Promise<{ p50: bigint | null; n: number; thin: boolean; sample: string[]; weeks: number | null }>>();
  // the field's own figure, once per field and currency: the median /prices prints, and the field's measured duration
  const fieldFigure = (fieldId: string, currency: string) => {
    const key = `${fieldId}|${currency}`;
    if (!byField.has(key)) byField.set(key, Promise.all([stats({ field: fieldId, currency }, viewer), typicalPrice(fieldId, null, currency, viewer)]).then(([[s], t]) => ({ p50: s?.p50 ?? null, n: s?.n ?? 0, thin: !s || s.thin, sample: s?.sample ?? [], weeks: t.weeks })));
    return byField.get(key)!;
  };
  for (const r of rows) {
    const t = r.typeCode ? await typicalPrice(r.fieldId, r.typeCode, r.currency, viewer) : null; // the sample names only jobs the planner may open (P4-3)
    if (t && !t.thin) {
      priced[r.seq] = { p50: t.p50?.toString() ?? null, n: t.n, thin: false, sample: t.sample, basis: "type", typeN: t.n, weeks: t.weeks };
      weeksOf[r.seq] = t.weeks;
      out.push({ ...r, price: r.price ?? (fill ? t.p50 : null) ?? null });
      continue;
    }
    // too few of the exact type (or no type): the field's settled median, and the row says that is what it is
    const f = await fieldFigure(r.fieldId, r.currency);
    if (!f.thin) {
      priced[r.seq] = { p50: f.p50?.toString() ?? null, n: f.n, thin: false, sample: f.sample, basis: "field", typeN: t?.n ?? 0, weeks: f.weeks };
      weeksOf[r.seq] = f.weeks;
      out.push({ ...r, price: r.price ?? (fill ? f.p50 : null) ?? null });
      continue;
    }
    // thin both ways: no figure, but the sample is still named, however small
    const sample = t && t.n >= f.n ? t.sample : f.sample;
    priced[r.seq] = { p50: null, n: Math.max(t?.n ?? 0, f.n), thin: true, sample, basis: t && t.n >= f.n ? "type" : "field", typeN: t?.n ?? 0, weeks: null };
    weeksOf[r.seq] = null;
    out.push({ ...r, price: r.price ?? null });
  }
  for (const r of out) if (r.weeks) weeksOf[r.seq] = r.weeks;
  const cost: Record<string, bigint> = {};
  for (const r of out) if (r.price) cost[r.currency] = (cost[r.currency] ?? 0n) + r.price;
  // longest chain of medians; a row without a measured duration contributes nothing and the estimate says so through thinRows
  const memo = new Map<number, number>();
  const chain = (seq: number, seen: Set<number>): number => {
    if (memo.has(seq)) return memo.get(seq)!;
    if (seen.has(seq)) return 0;
    const row = out.find((x) => x.seq === seq);
    const own = weeksOf[seq] ?? 0;
    const prev = row ? Math.max(0, ...row.dependsOn.map((d) => chain(d, new Set([...seen, seq])))) : 0;
    const v = own + prev; memo.set(seq, v); return v;
  };
  const weeks = out.length && Object.values(weeksOf).some((w) => w !== null) ? Math.max(...out.map((r) => chain(r.seq, new Set()))) : null;
  return { rows: out, estimate: { cost: Object.fromEntries(Object.entries(cost).map(([k, v]) => [k, v.toString()])), weeks: weeks === null ? null : Math.round(weeks * 10) / 10, thinRows: out.filter((r) => priced[r.seq]?.thin).map((r) => r.seq), priced } };
}

async function registryAndTemplates(tx: Tx, companyId: string): Promise<{ registry: Registry; templates: CutTemplate[]; fields: { id: string; name: string }[] }> {
  // only types in open fields: a cut must never land a row where nothing can be posted (QA row 36)
  const types = await tx.selectFrom("job_types").innerJoin("fields as f", "f.id", "job_types.field_id").select(["job_types.code", "job_types.field_id", "job_types.name", "job_types.active"]).where("f.open", "=", true).execute();
  // a trade written up in a field that is not open yet is not offered either: its rows would all be dropped, and its words would still
  // pull sentences away from the trades that can be cut
  const temps = await tx.selectFrom("cut_templates").innerJoin("fields as f", "f.id", "cut_templates.field_id").selectAll("cut_templates").where("f.open", "=", true)
    // the platform's trades and this company's own: another company's kept trade is its own, never offered here (item 34)
    .where((eb) => eb.or([eb("cut_templates.source", "=", "platform"), eb("cut_templates.company_id", "=", companyId)])).orderBy("confidence", "desc").execute();
  const fields = await tx.selectFrom("fields").select(["id", "name"]).where("open", "=", true).orderBy("position").execute();
  return {
    fields,
    registry: types.map((t) => ({ code: t.code, field: t.field_id, name: t.name, active: t.active })),
    templates: temps.map((t) => ({ label: t.label, title: t.title, field: t.field_id, matches: t.matches, rows: t.rows as CutTemplate["rows"], source: t.source, confidence: Number(t.confidence), questions: questionsOf(t.questions) })),
  };
}

export const decompose = defineAct({
  name: "studio.decompose",
  input: DecomposeInput,
  requires: "company",
  rate: { gate: "studio.decompose", subject: (_, a) => a.companyId ?? a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "job.post", null);
    const { registry, templates, fields } = await registryAndTemplates(tx, actor.companyId!);
    const eng = await engine();
    // metering runs outside this transaction: a refusal below rolls the act back, the engine_calls row and the refund stay
    const m = await metered({ companyId: actor.companyId!, personId: actor.personId }, "decompose", { objective: input.objective, adapter: eng.name }, async (signal): Promise<DecomposeResult> => (input.template ? cutFromNamedTemplate({ objective: input.objective, registry, templates }, input.template) : null) ?? eng.decompose({ objective: input.objective, registry, templates, fields, signal }), 90_000); // a model cut with scope and criteria per row takes longer than an answer
    const id = uuidv7();
    if (m.result.outcome !== "answered") {
      const reason = m.result.outcome === "refused" ? `${m.result.reason} ${m.result.wouldPass}` : "Breaking this down did not finish, and nothing was made up in its place; no credits were used. Try again in a minute, or post it yourself as a single job.";
      throw new Refused(reason, "cannot-cut");
    }
    // the cut's own scope, phase and criteria come through (design/19); a row that has none gets the plan's defaults
    const capped = await toCap(tx, actor, planRows(m.result.rows, actor));
    const rows = capped.rows;
    const est = await estimate(rows, actor);
    const from = (m.result as Extract<DecomposeResult, { outcome: "answered" }>).label; // narrowed by the throw above
    const label = from && templates.some((t) => t.label === from) ? from : null;
    const { why, assumed } = m.result as Extract<DecomposeResult, { outcome: "answered" }>;
    await tx.insertInto("studio_plans").values({ id, company_id: actor.companyId!, person_id: actor.personId, objective: input.objective, state: "draft", path: m.result.path, from_label: m.result.from, template_label: label, rows: JSON.stringify(est.rows.map(serialise)), dependencies: JSON.stringify(est.rows.flatMap((r) => r.dependsOn.map((d) => ({ from: d, to: r.seq })))), estimate: JSON.stringify(est.estimate), engine_call_id: m.callId, why: capped.said ? null : why?.slice(0, 400) ?? null, assumed: capped.said ? null : assumed?.slice(0, 400) ?? null }).execute();
    await emit({ name: "studio.decomposed", subjectType: "studio_plan", subjectId: id, data: { adapter: eng.name, path: m.result.path, rows: rows.length, credits: m.credits } });
    return did([`Cut into ${rows.length} job${rows.length === 1 ? "" : "s"} from ${m.result.from}.${capped.said}`, capped.said ? "" : why?.slice(0, 400), capped.said ? "" : assumed?.slice(0, 400), m.credits ? `${m.credits} credits used; ${m.balance} left.` : ""].filter(Boolean).join(" "), { href: `/studio/${id}`, shows: { planId: id, rows: rows.length, path: m.result.path } });
  },
});

/** A cut kept to the plan's jobs per brief (Plans p2 "Studio: jobs one brief can be broken into"): the first rows, with links to rows left out dropped. */
async function toCap(tx: Tx, actor: Actor, rows: PlanRow[]): Promise<{ rows: PlanRow[]; said: string }> {
  const plan = await planFor(tx, actor.companyId!);
  const max = plan.caps.studio_jobs;
  if (rows.length <= max) return { rows, said: "" };
  const kept = rows.slice(0, max); const seqs = new Set(kept.map((r) => r.seq));
  const bigger = await biggerPlan(tx, "studio_jobs", max);
  return { rows: kept.map((r) => ({ ...r, dependsOn: r.dependsOn.filter((d) => seqs.has(d)) })), said: ` ${plan.name} breaks a brief into at most ${capWord(max)} jobs, so the last ${rows.length - max} ${rows.length - max === 1 ? "was" : "were"} left out; ${bigger} on Plans takes more.` };
}

/** A cut's rows as plan rows: the cut's own scope, phase and criteria (design/19), or the plan's defaults where a row has none. */
function planRows(cut: CutRow[], actor: Actor): PlanRow[] {
  return cut.map((r) => ({ seq: r.seq, title: r.title, fieldId: r.field, typeCode: r.gap ? null : r.typeCode, price: null, currency: ownCurrency(actor), scope: r.scope ?? null, phase: r.phase ?? null, criteria: r.criteria?.length ? r.criteria : doneChecks(r.title), dependsOn: r.dependsOn, gap: r.gap }));
}
const ownCurrency = (actor: Actor) => CURRENCIES.find((c) => c === actor.settings?.currency) ?? "GBP";
const doneChecks = (title: string) => [`Done: ${title}`, "Reviewed by the poster with nothing left open", "Handed over with what the next job needs"];

/** studio.tailorPlan — a plan cut from a template, fitted by the member's answers to its questions (client call 2026-10-19, item 34).
 *  The rows are made again from the template with the answers applied, so hand edits are replaced (the page says so before). Free: no
 *  model is asked. Once any row is posted the plan is the record of what was posted, and is not remade. */
export const tailorPlan = defineAct({
  name: "studio.tailorPlan",
  input: TailorPlanInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await ownPlan(tx, actor, input.planId);
    if (p.state === "posted" || (p.rows as { postedJobId?: string | null }[]).some((r) => r.postedJobId)) throw new Refused("Rows of this plan are posted already, so it is not remade; edit the rows by hand instead.", "posted");
    const { registry, templates } = await registryAndTemplates(tx, actor.companyId!);
    const t = templates.find((x) => x.label === p.template_label);
    if (!t || !t.questions?.length) throw new Refused("This plan was not cut from a template that asks questions.", "no-questions");
    const answers = answersFor(t.questions, input.answers);
    const cut = tailor(t.rows, t.questions, answers, registry);
    if (!cut.length) throw new Refused("Those answers leave nothing to post. Change one of them, or post the work yourself as a single job.", "empty");
    const capped = await toCap(tx, actor, planRows(cut, actor));
    const est = await estimate(capped.rows, actor);
    await tx.updateTable("studio_plans").set({ rows: JSON.stringify(est.rows.map(serialise)), dependencies: JSON.stringify(est.rows.flatMap((r) => r.dependsOn.map((d) => ({ from: d, to: r.seq })))), estimate: JSON.stringify(est.estimate), answers: JSON.stringify(answers), why: null, assumed: null }).where("id", "=", p.id).execute();
    await emit({ name: "studio.plan_tailored", subjectType: "studio_plan", subjectId: p.id, data: { template: t.label, answers, rows: capped.rows.length } });
    return did(`Fitted to your answers: ${capped.rows.length} job${capped.rows.length === 1 ? "" : "s"}.${capped.said}`, { href: `/studio/${p.id}`, shows: { rows: capped.rows.length } });
  },
});

/** The rows' "waits on" links inside a project, written in one insert (25 F-17). */
async function dependOn(tx: Tx, projectId: string, rows: { seq: number; dependsOn: number[] }[], bySeq: Map<number, string>) {
  const links = rows.flatMap((r) => r.dependsOn.filter((d) => bySeq.has(d)).map((d) => ({ project_id: projectId, job_id: bySeq.get(r.seq)!, depends_on_job_id: bySeq.get(d)! })));
  if (links.length) await tx.insertInto("project_dependencies").values(links).onConflict((oc) => oc.doNothing()).execute();
}

const serialise = (r: PlanRow) => ({ ...r, price: r.price?.toString() ?? null });

async function ownPlan(tx: Tx, actor: Parameters<typeof may>[0], planId: string) {
  const p = await tx.selectFrom("studio_plans").selectAll().where("id", "=", planId).forUpdate().executeTakeFirst();
  if (!p || p.company_id !== actor.companyId) throw new Refused("No such plan.", "not-found");
  may(actor, "job.post", null);
  return p;
}

export const savePlan = defineAct({
  name: "studio.savePlan",
  input: SavePlanInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await ownPlan(tx, actor, input.planId);
    if (p.state === "posted") throw new Refused("This plan is posted; edit the jobs themselves.", "posted");
    // checked under the row lock: a turn or another tab saving between the form's read and this write would otherwise be lost
    if (input.at && new Date(p.updated_at).toISOString() !== input.at) throw new Refused("This plan changed since it was drawn; here it is now. Make your change again.", "stale", { href: `/studio/${p.id}` });
    const { est } = await writeRows(tx, actor, p, input.rows, { title: input.title, cap: true });
    await emit({ name: "studio.plan_saved", subjectType: "studio_plan", subjectId: p.id, data: { rows: input.rows.length } });
    return did(`Saved: ${input.rows.length} job${input.rows.length === 1 ? "" : "s"}, ${costWords(est.estimate)}.`, { href: `/studio/${p.id}`, shows: est.estimate });
  },
});

const costWords = (e: Estimate) => Object.entries(e.cost).map(([c, v]) => fmt(v, c)).join(" · ") || "no cost yet";

/** A plan's rows checked and written under its lock (numbers, waits, loops, the cap, posted rows, open fields), then priced; savePlan and editRows both end here. */
async function writeRows(tx: Tx, actor: Actor, p: Awaited<ReturnType<typeof ownPlan>>, input: PlanRow[], o: { title?: string; cap: boolean; exact?: boolean }) {
  const seqs = new Set(input.map((r) => r.seq));
  if (seqs.size !== input.length) throw new Refused("Two rows share a number.", "dup-seq");
  for (const r of input) for (const d of r.dependsOn) {
    if (d === r.seq) throw new Refused(`Row ${r.seq} waits on itself; take its own number out of "Waits on".`, "bad-dependency");
    if (!seqs.has(d)) throw new Refused(`Row ${r.seq} waits on row ${d}, which is not in the plan.`, "bad-dependency");
  }
  if (!acyclic(input)) throw new Refused("Those dependencies make a loop.", "cycle");
  const plan = await planFor(tx, actor.companyId!);
  if (o.cap && input.length > plan.caps.studio_jobs) throw new Refused(`${plan.name} breaks a brief into at most ${capWord(plan.caps.studio_jobs)} jobs and this plan has ${input.length}. Take out ${input.length - plan.caps.studio_jobs}, or move to ${await biggerPlan(tx, "studio_jobs", plan.caps.studio_jobs)} on Plans.`, "cap");
  // a row already posted keeps its marker whatever the editor sent, so it cannot be posted twice
  const postedBySeq = new Map((p.rows as { seq: number; title: string; postedJobId?: string | null }[]).map((r) => [r.seq, r]));
  for (const [seq, stored] of postedBySeq) if (stored.postedJobId && !input.some((r) => r.seq === seq && r.title === stored.title)) throw new Refused(`Row ${seq} is posted already; it cannot be removed, renamed or renumbered here. Edit the job itself.`, "posted-row");
  const rows = input.map((r) => ({ ...r, postedJobId: postedBySeq.get(r.seq)?.postedJobId ?? null }));
  const known = new Set((await tx.selectFrom("fields").select("id").where("open", "=", true).execute()).map((f) => f.id));
  for (const r of input) if (!known.has(r.fieldId)) throw new Refused(`Row ${r.seq}: "${r.fieldId}" is not an open field.`, "bad-field");
  const est = await estimate(rows, actor, !o.exact);
  const saved = await tx.updateTable("studio_plans").set({ rows: JSON.stringify(est.rows.map((r) => ({ ...serialise(r), postedJobId: postedBySeq.get(r.seq)?.postedJobId ?? null }))), dependencies: JSON.stringify(est.rows.flatMap((r) => r.dependsOn.map((d) => ({ from: d, to: r.seq })))), estimate: JSON.stringify(est.estimate), ...(sameJobs(input, p.rows) ? {} : { why: null, assumed: null }), ...(o.title && o.title.length >= 3 ? { objective: o.title } : {}) }).where("id", "=", p.id).returning("updated_at").executeTakeFirstOrThrow(); // a plan is named by its objective: a new title renames it (it wrote the old one back)
  return { est, at: new Date(saved.updated_at).toISOString() };
}

// the cut's reasons describe its jobs: any job added or dropped makes them untrue (client call 2026-11-04)
const sameJobs = (a: { seq: number }[], b: unknown) => { const x = a.map((r) => r.seq).sort().join(), y = (b as { seq: number }[]).map((r) => r.seq).sort().join(); return x === y; };

const rowWord = (seqs: number[]) => `row${seqs.length === 1 ? "" : "s"} ${seqs.join(", ")}`;
const RowWord = (seqs: number[]) => rowWord(seqs).replace(/^r/, "R");
const they = (seqs: number[], one: string, many: string) => (seqs.length === 1 ? one : many);

const MARKS: [RegExp, string][] = [[/£|\bGBP\b/i, "GBP"], [/€|\bEUR\b/i, "EUR"], [/\bUSDC\b/i, "USDC"], [/\$|\bUSD\b/i, "USD"]];

/** A price as the member says it ("100", "£1,200.50"), into minor units; null clears it, so the estimate's suggestion comes back. */
function typedMinor(v: number | string | null | undefined, seq: number | null, currency: string, zeroOk = false): bigint | null | undefined {
  if (v === undefined || v === null) return v;
  const who = seq === null ? "A new row" : `Row ${seq}`;
  const text = String(v);
  const said = MARKS.filter(([m]) => m.test(text)).map(([, c]) => c).find((c) => c !== currency); // every mark said must be the row's own
  if (said) throw new Refused(`${who} is priced in ${currency}, not ${said}; give the figure in ${currency}, or change its currency with the price.`, "bad-price");
  const bare = text.replace(/[£$€]|\b(?:GBP|EUR|USDC|USD)\b/gi, "").trim();
  // a comma only between thousands: "1,5" is not 15
  const minor = /,/.test(bare) && !/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(bare) ? null : toMinor(bare);
  if (minor === null || minor < 0n || (minor === 0n && !zeroOk)) throw new Refused(`${who}: write the price as a number, like 1200 or 1,200.50.`, "bad-price");
  return minor;
}

/** studio.editRows — the Studio's change to a plan: only what changes is sent, merged onto the rows as stored under the plan's lock (design/29 §Canvas). */
export const editRows = defineAct({
  name: "studio.editRows",
  input: EditRowsInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await ownPlan(tx, actor, input.planId);
    if (p.state === "posted") throw new Refused("This plan is posted; edit the jobs themselves.", "posted");
    if (new Date(p.updated_at).toISOString() !== input.at) throw new Refused("This plan changed since it was read, so nothing was changed. Read it again and make the change on what is there now.", "stale", { href: `/studio/${p.id}` });
    if (!input.set.length && !input.add.length && !input.drop.length && !input.order) throw new Refused("Say what to change: a price, a title, the order, a row to add or one to take out.", "empty");
    const stored = (p.rows as (Omit<PlanRow, "price"> & { price: string | null })[]).map((r) => ({ ...r, price: r.price ? BigInt(r.price) : null }));
    const bySeq = new Map(stored.map((r) => [r.seq, r]));
    const named = [...input.set.map((s) => s.seq), ...input.drop];
    const twice = named.find((s, i) => named.indexOf(s) !== i);
    if (twice !== undefined) throw new Refused(`Row ${twice} is named twice; say each row's change once.`, "dup-seq");
    const missing = named.find((s) => !bySeq.has(s));
    if (missing !== undefined) throw new Refused(`There is no row ${missing} in this plan.`, "not-found");
    // a posted row is the job on the market now: its price and words change on the job, so the plan leaves it as it is
    const skipped = input.set.filter((s) => bySeq.get(s.seq)!.postedJobId).map((s) => s.seq);
    const changes = input.set.filter((s) => !bySeq.get(s.seq)!.postedJobId);
    if (!changes.length && !input.add.length && !input.drop.length && !input.order) throw new Refused(`${RowWord(skipped)} ${they(skipped, "is", "are")} posted already, so nothing was changed; change ${they(skipped, "it", "them")} on the job itself.`, "posted-row");
    const setBy = new Map(changes.map((s) => [s.seq, s]));
    let rows: PlanRow[] = stored.map((r) => {
      const s = setBy.get(r.seq);
      if (!s) return r;
      const price = typedMinor(s.price, r.seq, s.currency ?? r.currency, !!input.__exact); // Undo may put back a 0 a saved plan held
      if (s.currency && s.currency !== r.currency && price === undefined && r.price) throw new Refused(`Row ${r.seq}: give the price with the new currency; ${fmt(r.price, r.currency)} is in ${r.currency}.`, "bad-price");
      const { seq: _seq, price: _price, gap, ...rest } = s;
      const moved = s.fieldId !== undefined && s.fieldId !== r.fieldId; // a row moved to another field is a general job there: its old type would price and post it wrongly
      return { ...r, ...(Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined)) as Partial<PlanRow>), ...(price !== undefined ? { price } : {}), ...(moved ? { typeCode: s.typeCode ?? null, gap: undefined } : {}), ...(gap !== undefined && input.__exact ? { gap: gap ?? undefined } : {}) }; // gap is Undo's alone: anyone else sending it changes nothing
    });
    for (const seq of input.drop) {
      const out = dropRow(rows, seq);
      if (!out.ok) throw new Refused(out.says, bySeq.get(seq)?.postedJobId ? "posted-row" : "reshape");
      rows = out.rows;
    }
    const was = rows.map((r) => r.seq);
    if (input.order) rows = inOrder(rows, input.order);
    const ordered = input.order && input.order.some((seq, i) => seq !== was[i]) ? input.order : null;
    if (input.order && !ordered && !changes.length && !input.add.length && !input.drop.length) throw new Refused("The rows are in that order already, so nothing was changed.", "empty");
    // new rows number on from the highest the plan had, in the order given, so `dependsOn` can name them and a number taken out is not reused
    let next = Math.max(0, ...stored.map((r) => r.seq)) + 1;
    const added: number[] = [];
    for (const a of input.add) {
      if (next > 60) throw new Refused("A plan holds rows numbered up to 60; take one out before adding another.", "seq-limit");
      rows.push({ seq: next, title: a.title, fieldId: a.fieldId, typeCode: a.typeCode ?? null, price: typedMinor(a.price, null, a.currency ?? ownCurrency(actor)) ?? null, currency: a.currency ?? ownCurrency(actor), scope: a.scope ?? null, phase: a.phase ?? null, criteria: a.criteria ?? doneChecks(a.title), dependsOn: a.dependsOn ?? [] });
      added.push(next++);
    }
    const checked = z.array(PlanRow).min(1).max(60).safeParse(rows.map(serialise));
    if (!checked.success) { const i = checked.error.issues[0]!; throw new Refused(`Row ${rows[Number(i.path[0])]?.seq ?? "?"}: ${i.message}`, "input"); }
    const { est, at } = await writeRows(tx, actor, p, checked.data, { cap: checked.data.length > stored.length, exact: input.__exact });
    const changed = changes.map((s) => s.seq);
    // the changed rows' values before, from the same locked read, for the chat's Undo
    const before = changes.map((s) => {
      const was = bySeq.get(s.seq)! as Record<string, unknown>;
      const keys = Object.keys(s).filter((k) => k !== "seq" && (s as Record<string, unknown>)[k] !== undefined);
      return { seq: s.seq, ...Object.fromEntries((s.fieldId !== undefined ? [...keys, "typeCode", "gap"] : keys).map((k) => [k, k === "price" ? (was.price == null ? null : toDecimalString(was.price as bigint)) : was[k] ?? null])) };
    });
    await emit({ name: "studio.rows_edited", subjectType: "studio_plan", subjectId: p.id, data: { changed, added, dropped: input.drop, skipped, ...(ordered ? { order: ordered } : {}) } });
    const done = [ordered ? `the order is now ${ordered.map((s) => `#${s}`).join(", ")}` : "", changed.length ? `${rowWord(changed)} changed` : "", added.length ? `${rowWord(added)} added` : "", input.drop.length ? `${rowWord(input.drop)} taken out` : ""].filter(Boolean).join("; ");
    const left = skipped.length ? ` ${RowWord(skipped)} ${they(skipped, "is", "are")} posted already, so ${they(skipped, "it was", "they were")} left as ${they(skipped, "it is", "they are")}; change ${they(skipped, "it", "them")} on the job itself.` : "";
    // a row left without a figure takes settled work's suggestion on any save; the reply names it, so no price appears unsaid
    const suggested = est.rows.filter((r) => r.price !== null && r.price !== undefined && checked.data.find((x) => x.seq === r.seq)?.price == null).map((r) => r.seq);
    const took = suggested.length ? ` ${RowWord(suggested)} took the suggested price from settled work.` : "";
    return did(`Saved: ${done}.${left}${took} The plan is ${checked.data.length} job${checked.data.length === 1 ? "" : "s"}, ${costWords(est.estimate)}.`, { href: `/studio/${p.id}`, shows: { at, changed, before, added, dropped: input.drop, skipped, suggested, cost: costWords(est.estimate), ...(ordered ? { order: ordered, orderBefore: was } : {}) } });
  },
});

/** The rows put in the order the member set (SPEC §The Studio · 4, client call 2026-11-03): each row named once, and none before a row it waits on, so the order stays the order things happen. */
function inOrder(rows: PlanRow[], order: number[]): PlanRow[] {
  const bySeq = new Map(rows.map((r) => [r.seq, r]));
  const twice = order.find((s, i) => order.indexOf(s) !== i);
  if (twice !== undefined) throw new Refused(`Row ${twice} is in the order twice; name each row once.`, "dup-seq");
  const unknown = order.find((s) => !bySeq.has(s));
  if (unknown !== undefined) throw new Refused(`There is no row ${unknown} in this plan.`, "not-found");
  const left = rows.filter((r) => !order.includes(r.seq)).map((r) => r.seq);
  if (left.length) throw new Refused(`The order leaves out ${rowWord(left)}; name every row, first to last.`, "input");
  const at = new Map(order.map((s, i) => [s, i]));
  for (const seq of order) {
    const first = bySeq.get(seq)!.dependsOn.find((d) => at.has(d) && at.get(d)! > at.get(seq)!);
    if (first !== undefined) throw new Refused(`Row ${seq} waits on row ${first}, so it can't come before it. Move row ${first} up first, or take it out of row ${seq}'s "Waits on".`, "order");
  }
  return order.map((s) => bySeq.get(s)!);
}

export const postPlan = defineAct({
  name: "studio.postPlan",
  input: PostPlanInput,
  requires: "company",
  rate: { gate: "jobs.post", subject: (_, a) => a.companyId ?? a.personId },
  async run({ input, actor, tx, emit }) {
    const p = await ownPlan(tx, actor, input.planId);
    if (p.state === "posted") throw new Refused("Already posted.", "posted");
    const all = (p.rows as (Omit<PlanRow, "price"> & { price: string | null })[]).map((r) => ({ ...r, price: r.price ? BigInt(r.price) : null }));
    const chosen = (input.seqs?.length ? all.filter((r) => input.seqs!.includes(r.seq)) : all).filter((r) => !r.postedJobId);
    if (!chosen.length) throw new Refused(all.some((r) => r.postedJobId) ? "Those rows are posted already." : "Pick at least one row.", "none");
    const unpriced = chosen.filter((r) => !r.price || r.price <= 0n);
    if (unpriced.length) throw new Refused(`Row${unpriced.length === 1 ? "" : "s"} ${unpriced.map((r) => r.seq).join(", ")} ha${unpriced.length === 1 ? "s" : "ve"} no price: the record is too thin to suggest one, so set it yourself before posting.`, "unpriced");
    // the open-jobs cap is checked once for the whole plan before any job is written: the per-job check inside writeJob counted the
    // plan's own first rows and said "you have 10" when 8 were open (verify-CD COULD-5)
    await underCap(tx, actor.companyId!, "open_jobs", () => openJobsOf(tx, actor.companyId!), "open jobs at once", openJobsNeeded(chosen.length === all.length ? "This plan posts" : "These rows post", chosen.length, "Post fewer rows"));
    const posted: { seq: number; jobId: string; code: string }[] = [];
    for (const r of chosen) {
      const parsed = JobBody.safeParse({ title: r.title, description: r.scope ? `${r.scope}\n\nFrom the objective: ${p.objective}` : p.objective, fieldId: r.fieldId, jobTypeCode: r.typeCode ?? undefined, price: r.price!.toString(), currency: r.currency, deadline: input.deadline ?? null, criteria: r.criteria.map((text) => ({ text })), paymentTerms: input.hold ? { hold: input.hold } : {}, visibility: input.visibility ?? "public" });
      if (!parsed.success) throw new Refused(`Row ${r.seq}: ${parsed.error.issues[0]?.message ?? "the job would not post"}`, "bad-job"); // a refusal, not a fault (QA row 35)
      const body = parsed.data;
      const out = await writeJob(tx, actor, body);
      await emit({ name: "job.posted", subjectType: "job", subjectId: out.jobId, data: { code: out.code, fieldId: body.fieldId, price: body.price.toString(), currency: body.currency, visibility: body.visibility, hold: body.paymentTerms.hold, studioPlanId: p.id } });
      posted.push({ seq: r.seq, ...out });
    }
    // rows posted earlier, on their own, join the project when several rows are later posted together as one: nothing stranded
    const rowsAfter = all.map((r) => { const hit = posted.find((x) => x.seq === r.seq); return { ...r, price: r.price?.toString() ?? null, postedJobId: hit?.jobId ?? r.postedJobId ?? null }; });
    const allPosted = rowsAfter.filter((r) => r.postedJobId);
    let project: { id: string; code: string } | null = null;
    if (p.project_id && posted.length > 0) {
      project = await tx.selectFrom("projects").select(["id", "code"]).where("id", "=", p.project_id).executeTakeFirstOrThrow();
      await intoProject(tx, actor.companyId!, p.project_id); // rows going out into a project whose jobs had all closed re-open it (review W3-close)
      // the project already exists: the rows posted now join it after the ones already there
      const last = await tx.selectFrom("project_jobs").select((eb) => eb.fn.max("position").as("m")).where("project_id", "=", p.project_id).executeTakeFirst();
      const position = Number(last?.m ?? 0);
      await tx.insertInto("project_jobs").values(posted.map((x, i) => ({ project_id: p.project_id!, job_id: x.jobId, position: position + i + 1 }))).onConflict((oc) => oc.doNothing()).execute(); // one insert, not one per row (25 F-17)
      await tx.updateTable("jobs").set({ project_id: p.project_id }).where("id", "in", posted.map((x) => x.jobId)).execute();
      const bySeq = new Map(allPosted.map((r) => [r.seq, r.postedJobId!]));
      await dependOn(tx, p.project_id, allPosted, bySeq);
    }
    // a project is made only when more than one row is posted together: a single row posted on its own stays a job on its own, even
    // when another row went out alone before it, and a one-row plan never becomes a project (SPEC §Studio 177-178; gap P2-1)
    if (!p.project_id && posted.length > 1) {
      project = await createProject(tx, actor, { title: input.title ?? p.objective.slice(0, 160), objective: p.objective, jobIds: allPosted.map((r) => r.postedJobId!) });
      const bySeq = new Map(allPosted.map((r) => [r.seq, r.postedJobId!]));
      await dependOn(tx, project.id, allPosted, bySeq);
      await emit({ name: "project.created", subjectType: "project", subjectId: project.id, data: { code: project.code, jobs: allPosted.length, studioPlanId: p.id } });
    }
    const everyRowPosted = rowsAfter.every((r) => r.postedJobId);
    // "I'm happy with this, let's send off": what was sent is kept as this company's own trade, unless the poster said not to (item 34)
    const kept = input.keep ? await keepAsTemplate(tx, actor, { objective: p.objective, rows: rowsAfter.filter((r) => r.postedJobId) }, (input.title ?? p.objective).slice(0, 160)).catch((e) => { if (e instanceof Refused) return null; throw e; }) : null;
    await tx.updateTable("studio_plans").set({ rows: JSON.stringify(rowsAfter), state: everyRowPosted ? "posted" : p.state, project_id: project?.id ?? p.project_id ?? null }).where("id", "=", p.id).execute();
    await emit({ name: "studio.posted", subjectType: "studio_plan", subjectId: p.id, data: { jobs: posted.map((x) => x.code), project: project?.code ?? null } });
    const keptWords = kept ? " Kept as your trade for next time." : "";
    return did(project ? `Posted ${posted.length} jobs as project ${project.code}.${keptWords}` : `Posted ${posted[0]!.code}.${keptWords}`, { href: project ? `/projects/${project.code}` : `/jobs/${posted[0]!.code}`, shows: { jobs: posted, project } });
  },
});

export const deletePlan = defineAct({
  name: "studio.deletePlan",
  input: PlanIdInput,
  requires: "company",
  async run({ input, actor, tx }) {
    const p = await ownPlan(tx, actor, input.planId);
    if (p.state === "posted") throw new Refused("A posted plan stays as the record of what was posted.", "posted");
    await tx.deleteFrom("studio_plans").where("id", "=", p.id).execute();
    return did("Plan discarded.", { href: "/studio" });
  },
});
