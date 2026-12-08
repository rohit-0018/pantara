// Business Analytics (Kirill, 2026-11-22): a project's figures worked out from the rows its page already reads. Pure, so the page,
// the queries and the tests agree on every count; an amount is never added across currencies and an ended step costs nothing.
const DONE = new Set(["confirmed", "paid"]);
/** A posted job that no longer buys the work: also how the Studio's plan money drops one (studio/queries.ts postedJobs). */
export const ENDED_JOB: ReadonlySet<string> = new Set(["withdrawn", "expired", "handed_back"]);
const ENDED = ENDED_JOB;
/** The fields a licensed firm does (PlanInsights reads them the same way). */
export const LEGAL_FIELDS = new Set(["LE", "CM"]);
export const CAPITAL_FIELD = "CP";
const DAY = 86_400_000;

export type AJob = {
  id: string; code: string; title: string; state: string; /** the chain's word: done, running, open, blocked, ended */ link: string; step: number;
  price: bigint; currency: string; deadline: Date | null; fieldId: string; fieldName: string; solid: string; deep: string;
};
export type ABrick = {
  planId: string; seq: number; title: string; fieldId: string; fieldName: string; solid: string; deep: string; price: string | null; currency: string;
  postedJobId: string | null; jobState: string | null; byAi: boolean; inHouse: boolean; capital: { locked: boolean; why: string | null } | null; raise: { minor: string; currency: string } | null;
};
export type AField = { fieldId: string; name: string; solid: string; deep: string };

const live = (j: AJob) => !ENDED.has(j.state);
const open = (j: AJob) => !ENDED.has(j.state) && !DONE.has(j.state);

export type FieldSpend = AField & { minor: bigint; n: number };
export type Spend = { currency: string; total: bigint; n: number; fields: FieldSpend[] };

/** What the project costs by field, one currency at a time, the currency with the most jobs first and its fields by amount. */
export function spendByField(jobs: AJob[]): Spend[] {
  const by = new Map<string, Map<string, FieldSpend>>();
  for (const j of jobs.filter(live)) {
    const f = by.get(j.currency) ?? new Map<string, FieldSpend>();
    const row = f.get(j.fieldId) ?? { fieldId: j.fieldId, name: j.fieldName, solid: j.solid, deep: j.deep, minor: 0n, n: 0 };
    row.minor += j.price; row.n += 1; f.set(j.fieldId, row); by.set(j.currency, f);
  }
  return [...by].map(([currency, f]) => {
    const fields = [...f.values()].sort((a, b) => (b.minor > a.minor ? 1 : b.minor < a.minor ? -1 : a.name.localeCompare(b.name)));
    return { currency, fields, total: fields.reduce((t, x) => t + x.minor, 0n), n: fields.reduce((t, x) => t + x.n, 0) };
  }).sort((a, b) => b.n - a.n || a.currency.localeCompare(b.currency));
}

export type StepCount = { step: number; total: number; closed: number; held: number };
export type Timeline = {
  /** how many steps deep the chain runs */ deep: number; /** the first step (1-based) with work not closed; deep when all are; 0 with no jobs */ at: number;
  steps: StepCount[]; next: { code: string; title: string; deadline: Date; days: number } | null; late: { code: string; title: string; days: number }[]; last: Date | null;
};

/** The chain in steps, the next deadline still ahead and what is past its deadline with nobody delivered (an open or taken job). */
export function timelineOf(jobs: AJob[], now: Date): Timeline {
  const rows = jobs.filter(live);
  const deep = rows.length ? Math.max(...rows.map((j) => j.step)) + 1 : 0;
  const steps = Array.from({ length: deep }, (_, step) => {
    const at = rows.filter((j) => j.step === step);
    return { step: step + 1, total: at.length, closed: at.filter((j) => DONE.has(j.state)).length, held: at.filter((j) => !DONE.has(j.state) && j.state !== "open").length };
  }).filter((s) => s.total > 0);
  const firstOpen = steps.find((s) => s.closed < s.total);
  const due = rows.filter((j) => open(j) && j.state !== "delivered" && j.deadline);
  const ahead = due.filter((j) => +j.deadline! >= +now).sort((a, b) => +a.deadline! - +b.deadline!)[0];
  const late = due.filter((j) => +j.deadline! < +now).sort((a, b) => +a.deadline! - +b.deadline!).map((j) => ({ code: j.code, title: j.title, days: Math.max(1, Math.ceil((+now - +j.deadline!) / DAY)) }));
  const dates = rows.filter(open).flatMap((j) => (j.deadline ? [+j.deadline] : []));
  return {
    deep, at: firstOpen ? firstOpen.step : steps.at(-1)?.step ?? 0, steps, late, last: dates.length ? new Date(Math.max(...dates)) : null,
    next: ahead ? { code: ahead.code, title: ahead.title, deadline: ahead.deadline!, days: Math.ceil((+ahead.deadline! - +now) / DAY) } : null,
  };
}

export type Typical = { p25: bigint | null; p50: bigint | null; p75: bigint | null; n: number; thin: boolean };
export type Band = "above" | "below" | "within" | "thin";
export type PriceRow = AField & { code: string; title: string; price: bigint; currency: string; typical: { p25: bigint; p50: bigint; p75: bigint; n: number } | null; band: Band; /** against the middle price, rounded */ diffPct: number | null };

/** Each job's price against what work in its field and currency settled at: inside the middle half, above it, below it, or too few to say. */
export function priceVsTypical(jobs: AJob[], typicalOf: (fieldId: string, currency: string) => Typical | undefined) {
  const rows: PriceRow[] = jobs.filter(live).map((j) => {
    const t = typicalOf(j.fieldId, j.currency);
    const known = t && !t.thin && t.p25 !== null && t.p50 !== null && t.p75 !== null ? { p25: t.p25, p50: t.p50, p75: t.p75, n: t.n } : null;
    const band: Band = !known ? "thin" : j.price > known.p75 ? "above" : j.price < known.p25 ? "below" : "within";
    const diffPct = known && known.p50 > 0n ? Math.round((Number(j.price - known.p50) / Number(known.p50)) * 100) : null;
    return { code: j.code, title: j.title, fieldId: j.fieldId, name: j.fieldName, solid: j.solid, deep: j.deep, price: j.price, currency: j.currency, typical: known, band, diffPct };
  });
  const n = (b: Band) => rows.filter((r) => r.band === b).length;
  return { rows, above: n("above"), below: n("below"), within: n("within"), thin: n("thin") };
}

export type Split = { ai: ABrick[]; team: ABrick[]; market: ABrick[]; legal: ABrick[]; capital: ABrick[] };

/** The plan's bricks by who does them, as the Studio's Insights groups them: capital apart, then what Pantara AI makes, legal work for a
 *  licensed firm, what the company's own fields cover, and the rest for a supplier. */
export function splitOf(bricks: ABrick[]): Split {
  const capital = bricks.filter((b) => b.capital);
  const ai = bricks.filter((b) => !b.capital && b.byAi);
  const rest = bricks.filter((b) => !b.capital && !b.byAi);
  const legal = rest.filter((b) => LEGAL_FIELDS.has(b.fieldId));
  return { ai, capital, legal, team: rest.filter((b) => !LEGAL_FIELDS.has(b.fieldId) && b.inHouse), market: rest.filter((b) => !LEGAL_FIELDS.has(b.fieldId) && !b.inHouse) };
}

/** Work of one kind, the project's posted jobs and the plan's bricks not posted yet, so a posted brick is counted once (as its job). */
export function workIn(jobs: AJob[], bricks: ABrick[], fields: Set<string>) {
  return { jobs: jobs.filter((j) => live(j) && fields.has(j.fieldId)), bricks: bricks.filter((b) => !b.postedJobId) };
}

/** A raise target per currency, from the capital bricks that carry one. */
export function raiseOf(bricks: ABrick[]): { currency: string; minor: bigint }[] {
  const by = new Map<string, bigint>();
  for (const b of bricks) if (b.raise) by.set(b.raise.currency, (by.get(b.raise.currency) ?? 0n) + BigInt(b.raise.minor));
  return [...by].map(([currency, minor]) => ({ currency, minor }));
}

/** The fields somebody else has to do: the project's live jobs and the plan's supplier and legal bricks, in first-seen order. */
export function fieldsToCover(jobs: AJob[], split: Pick<Split, "market" | "legal">): AField[] {
  const out = new Map<string, AField>();
  for (const j of jobs.filter(open)) if (!out.has(j.fieldId)) out.set(j.fieldId, { fieldId: j.fieldId, name: j.fieldName, solid: j.solid, deep: j.deep });
  for (const b of [...split.market, ...split.legal]) if (!b.postedJobId && !out.has(b.fieldId)) out.set(b.fieldId, { fieldId: b.fieldId, name: b.fieldName, solid: b.solid, deep: b.deep });
  return [...out.values()];
}

/** Plan bricks still to be priced: work rows (not capital, not Pantara AI's) not posted and without a price. */
export const unpricedOf = (split: Split) => [...split.team, ...split.market, ...split.legal].filter((b) => !b.postedJobId && !b.price);
