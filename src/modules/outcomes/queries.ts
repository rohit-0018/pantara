// Reads of the outcomes library (Checklist Part 5 item 72): the Studio prices from it, Pantara AI shortlists from it and Ideas suggests from
// it. Every figure is { value, n, thin, source }, thin under three outcomes. The library is anonymised when it is kept: these reads never
// return a business, a title or a description; only the doers who did the work best are named, as their own records already show it.
import { db } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { figureOf, FEW, type Best, type Figure } from "./library";

const SOURCE = "Finished work on Pantara";
const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));

export type LibraryKind = {
  fieldId: string; typeCode: string; basis: "type" | "field"; n: number;
  cost: Figure<bigint> & { currency: string; p25: bigint | null; p75: bigint | null };
  days: Figure<number>; checks: Figure<number>;
  result: Figure<number> & { unit: string | null; up: number; measured: number };
  accounts: Figure<number>;
  ai: { credits: Figure<number>; days: Figure<number> };
  inHouse: number;
  best: (Best & { name: string; handle: string })[];
};

type StatRow = Awaited<ReturnType<typeof statRows>>[number];
function statRows(fieldId: string) {
  return db().selectFrom("outcome_stats").selectAll().where("field_id", "=", fieldId).execute();
}

/** What a kind of brick really cost, how long it took, which checks passed, what result it got and who did it best: the job type's own
 *  figures when there are three of them, else the field's. */
export async function libraryFor(fieldId: string, typeCode: string | null | undefined, currency: string): Promise<LibraryKind> {
  const rows = await statRows(fieldId);
  const of = (type: string, doer: string, cur: string) => rows.find((r) => r.type_code === type && r.doer === doer && r.currency === cur);
  const typed = typeCode ? of(typeCode, "people", currency) : undefined;
  const basis: "type" | "field" = typed && typed.n >= FEW ? "type" : "field";
  const people = basis === "type" ? typed : of("", "people", currency);
  const ai = (basis === "type" ? of(typeCode!, "ai", "") : undefined) ?? of("", "ai", "");
  const own = of(basis === "type" ? typeCode! : "", "in_house", "") ?? of("", "in_house", "");
  return { fieldId, typeCode: basis === "type" ? typeCode! : "", basis, n: people?.n ?? 0, ...peopleFigures(people, currency), ai: aiFigures(ai), inHouse: own?.n ?? 0, best: await named(people) };
}

function peopleFigures(r: StatRow | undefined, currency: string) {
  const n = r?.n ?? 0;
  const src = (what: string) => `${SOURCE}: ${what} of ${n} finished job${n === 1 ? "" : "s"}`;
  const big = (v: unknown) => (v === null || v === undefined ? null : BigInt(v as string));
  return {
    cost: { ...figureOf(big(r?.cost_p50), n, src("the middle price")), currency, p25: n >= FEW ? big(r?.cost_p25) : null, p75: n >= FEW ? big(r?.cost_p75) : null },
    days: figureOf(num(r?.days_p50), n, src("the middle time from taken to confirmed")),
    checks: figureOf(r?.checks_pct ?? null, n, src("the share of checks passed")),
    result: { ...figureOf(num(r?.result_delta_p50), r?.results_n ?? 0, `${SOURCE}: the middle change measured before and after, in ${r?.results_n ?? 0} job${r?.results_n === 1 ? "" : "s"}`), unit: r?.result_unit ?? null, up: r?.results_up ?? 0, measured: r?.results_n ?? 0 },
    accounts: figureOf(num(r?.sales_p50), r?.accounts_n ?? 0, `${SOURCE}: monthly sales of the businesses that chose to share them (estimates)`),
  };
}
function aiFigures(r: StatRow | undefined) {
  const n = r?.n ?? 0;
  return { credits: figureOf(num(r?.cost_p50), n, `${SOURCE}: the middle credits of ${n} piece${n === 1 ? "" : "s"} Pantara AI made`), days: figureOf(num(r?.days_p50), n, `${SOURCE}: the middle time Pantara AI took`) };
}

/** The best doers with their names: active companies only, never a demo one. */
async function named(r: StatRow | undefined): Promise<LibraryKind["best"]> {
  const best = ((r?.best ?? []) as Best[]).filter((b) => b && typeof b.companyId === "string");
  if (!best.length) return [];
  const cos = await db().selectFrom("companies").select(["id", "name", "handle"]).where("id", "in", best.map((b) => b.companyId)).where("state", "=", "active").where("demo", "=", false).execute();
  return best.flatMap((b) => { const c = cos.find((x) => x.id === b.companyId); return c ? [{ ...b, name: c.name, handle: c.handle }] : []; });
}

/** Pantara AI's shortlist for a kind of work (Checklist Part 5 item 72): the companies that did it best here, with what the library says
 *  about each, never the company asking. A member-only read; the companies named have their own public records. */
export async function shortlistFor(fieldId: string, typeCode: string | null | undefined, currency: string, viewer: Pick<Actor, "companyId"> | null) {
  const lib = await libraryFor(fieldId, typeCode, currency);
  return lib.best.filter((b) => b.companyId !== viewer?.companyId).map((b) => ({
    companyId: b.companyId, name: b.name, handle: b.handle, n: b.n, onTimePct: b.onTimePct, checksPct: b.checksPct, deltaP50: b.deltaP50,
    why: [`${b.n} of these finished here`, b.checksPct !== null ? `${b.checksPct}% of checks passed` : null, b.onTimePct !== null ? `${b.onTimePct}% on time` : null, b.deltaP50 !== null && lib.result.unit ? `results moved ${b.deltaP50 > 0 ? "up" : "by"} ${b.deltaP50} ${lib.result.unit}` : null].filter(Boolean).join(", "),
  }));
}

/** What each field's work typically cost on finished jobs, by currency: the price an Idea carries (projects/ideas.ts `typical`). */
export async function libraryTypicals(): Promise<Map<string, { minor: bigint; currency: string; n: number }>> {
  const rows = await db().selectFrom("outcome_stats").select(["field_id", "currency", "cost_p50", "n"]).where("type_code", "=", "").where("doer", "=", "people").where("n", ">=", FEW).where("cost_p50", "is not", null).execute();
  return new Map(rows.map((r) => [`${r.field_id}:${r.currency}`, { minor: BigInt(r.cost_p50!), currency: r.currency, n: r.n }]));
}

/** What a field's work did for the businesses that measured it: for an Idea's expected result. */
export async function libraryResults(): Promise<Map<string, { deltaP50: number; unit: string; n: number; up: number }>> {
  const rows = await db().selectFrom("outcome_stats").select(["field_id", "result_delta_p50", "result_unit", "results_n", "results_up"]).where("type_code", "=", "").where("results_n", ">=", FEW).where("result_delta_p50", "is not", null).execute();
  const out = new Map<string, { deltaP50: number; unit: string; n: number; up: number }>();
  for (const r of rows) { const was = out.get(r.field_id); if (!was || r.results_n > was.n) out.set(r.field_id, { deltaP50: Number(r.result_delta_p50), unit: r.result_unit ?? "", n: r.results_n, up: r.results_up }); }
  return out;
}

export type LibraryLine = { fieldId: string; field: string; typeCode: string; type: string | null; doer: "people" | "ai" | "in_house"; currency: string; n: number; thin: boolean; costP50: bigint | null; daysP50: number | null; checksPct: number | null; resultDeltaP50: number | null; resultUnit: string | null; resultsN: number; best: string[] };

/** The whole library as its page lists it: every kind of brick with what it cost, took and achieved. Thin lines say only how many. */
export async function libraryLines(): Promise<LibraryLine[]> {
  const rows = await db().selectFrom("outcome_stats as s").innerJoin("fields as f", "f.id", "s.field_id").leftJoin("job_types as t", "t.code", "s.type_code")
    .select(["s.field_id", "f.name as field", "s.type_code", "t.name as type", "s.doer", "s.currency", "s.n", "s.cost_p50", "s.days_p50", "s.checks_pct", "s.result_delta_p50", "s.result_unit", "s.results_n", "s.best", "f.position"])
    .orderBy("f.position").orderBy("s.type_code").orderBy("s.doer").orderBy("s.currency").execute();
  const ids = [...new Set(rows.flatMap((r) => ((r.best ?? []) as Best[]).map((b) => b.companyId)))];
  const cos = ids.length ? await db().selectFrom("companies").select(["id", "name"]).where("id", "in", ids).where("state", "=", "active").where("demo", "=", false).execute() : [];
  return rows.map((r) => ({
    fieldId: r.field_id, field: r.field, typeCode: r.type_code, type: r.type ?? null, doer: r.doer as LibraryLine["doer"], currency: r.currency, n: r.n, thin: r.n < FEW,
    costP50: r.n >= FEW && r.cost_p50 !== null ? BigInt(r.cost_p50) : null, daysP50: r.n >= FEW ? num(r.days_p50) : null, checksPct: r.n >= FEW ? r.checks_pct : null,
    resultDeltaP50: r.n >= FEW ? num(r.result_delta_p50) : null, resultUnit: r.result_unit, resultsN: r.results_n,
    best: ((r.best ?? []) as Best[]).flatMap((b) => cos.find((c) => c.id === b.companyId)?.name ?? []),
  }));
}

/** What worked for this business: its own finished bricks with a result measured before and after, newest first. Its own company only. */
export async function whatWorked(actor: Pick<Actor, "companyId">) {
  if (!actor.companyId) return [];
  const rows = await db().selectFrom("outcomes as o").innerJoin("fields as f", "f.id", "o.field_id").leftJoin("jobs as j", "j.id", "o.job_id")
    .select(["o.id", "f.name as field", "o.doer", "o.measure_kind", "o.measure_unit", "o.before_value", "o.after_value", "o.after_at", "o.measure_href", "j.code"])
    .where("o.company_id", "=", actor.companyId).where("o.after_value", "is not", null).where("o.before_value", "is not", null).orderBy("o.after_at", "desc").limit(20).execute();
  return rows.map((r) => ({ id: r.id, field: r.field, doer: r.doer, kind: r.measure_kind as "website" | "plan", unit: r.measure_unit, before: Number(r.before_value), after: Number(r.after_value), at: r.after_at, href: r.code ? `/jobs/${r.code}/receipt` : r.measure_href }));
}

/** Whether the owner said yes to sharing the business's accounts with the library. */
export async function accountsConsent(companyId: string | null): Promise<{ accounts: boolean; at: Date | null }> {
  if (!companyId) return { accounts: false, at: null };
  const c = await db().selectFrom("outcome_consents").select(["accounts", "decided_at"]).where("company_id", "=", companyId).executeTakeFirst();
  return { accounts: !!c?.accounts, at: c?.decided_at ?? null };
}
