// What counts as delivered work, in one place (26 Q-12). Every figure that credits a company with deliveries reads these, so directory,
// feed, search, the record, the home card and the assistant agree on a real company's count.
import { sql, type ExpressionBuilder, type RawBuilder, type SqlBool } from "kysely";
import type { DB } from "./db/types";

const col = (j: string, c: string) => sql.ref(`${j}.${c}`);

/** THE definition of a settled job for the headline figures (26 C-4): both sides confirmed it (confirmed, or paid when held money was
 *  released), not an operator's decision (0024), real. Prices has always read it so; the landing page and home read "paid" only. */
export const SETTLED_STATES = ["confirmed", "paid"] as const;

/** Both sides ticked (SETTLED_STATES), and not an operator's decision on a dispute (0024). `j` is the jobs table's alias. */
export const settledSql = (j = "jobs"): RawBuilder<SqlBool> =>
  sql<SqlBool>`(${col(j, "state")} in (${sql.join(SETTLED_STATES.map((s) => sql.lit(s)))}) and not ${col(j, "decided_by_operator")})`;

/** A real job: not a demonstration row, not the company's own team work, and neither side a demo company (SPEC §Signed out · U4, 24 E-5/E-8/E-16). */
export const realSql = (j = "jobs"): RawBuilder<SqlBool> =>
  sql<SqlBool>`(not ${col(j, "demo")} and coalesce(${col(j, "route")}, '') <> 'team' and not exists (select 1 from companies dc where dc.demo and (dc.id = ${col(j, "company_id")} or dc.id = ${col(j, "holder_company_id")})))`;

/** A delivery credited to its holder: settled, and real unless the holder is itself a demo company, whose record counts its own demo
 *  work (the record's rule, 24 E-8). Use it for every "N delivered" figure keyed by the holder. */
export const deliverySql = (j = "jobs"): RawBuilder<SqlBool> =>
  sql<SqlBool>`(${settledSql(j)} and (${realSql(j)} or exists (select 1 from companies hc where hc.demo and hc.id = ${col(j, "holder_company_id")})))`;

/** Work a company's own team did (routing step 4, Checklist 49.4): no fee, nobody on the other side, so it counts in no figure and no score. */
export function notTeamWork(eb: ExpressionBuilder<DB, "jobs">) {
  return eb.or([eb("jobs.route", "is", null), eb("jobs.route", "<>", "team")]);
}

/** realSql for the unaliased `jobs` table as a Kysely filter: `.where(realJob)`. Every figure counts only these; one filter so pulse(),
 *  prices, records and search agree. */
export function realJob(eb: ExpressionBuilder<DB, "jobs">) {
  const demoCos = eb.selectFrom("companies").select("companies.id").where("companies.demo", "=", true);
  return eb.and([eb("jobs.demo", "=", false), notTeamWork(eb), eb("jobs.company_id", "not in", demoCos),
    eb.or([eb("jobs.holder_company_id", "is", null), eb("jobs.holder_company_id", "not in", demoCos)])]);
}

/** THE rule for demonstration rows in a figure, one for every page (Home, Market, Money, Prices, Welcome): a real job counts for everybody;
 *  a demo job counts only on a demo company's own figures, for the jobs it posted or holds, so a demo account's Money, My Work and Home
 *  strip are its own world. Every other demo row a page draws is marked and said as "shown, not counted" (demoShownLine). */
export function countsFor(job: { demo: boolean; posterDemo: boolean; holderDemo: boolean; companyId: string; holderId: string | null }, viewer: { companyId: string | null; demo: boolean } | null): boolean {
  if (!job.demo && !job.posterDemo && !job.holderDemo) return true;
  return !!viewer?.companyId && viewer.demo && (job.companyId === viewer.companyId || job.holderId === viewer.companyId);
}
/** countsFor in SQL over a jobs alias `j`, for the viewer's company (null: a stranger, or a figure about the whole market, which counts real only). */
export const countsForSql = (companyId: string | null, j = "jobs"): RawBuilder<SqlBool> =>
  companyId
    ? sql<SqlBool>`(${realSql(j)} or ((${col(j, "company_id")} = ${companyId} or ${col(j, "holder_company_id")} = ${companyId}) and exists (select 1 from companies me where me.id = ${companyId} and me.demo)))`
    : realSql(j);
/** The line every place that draws demo rows prints, so a figure of 0 over a wall of cards reads true. */
export const demoShownLine = (n: number): string | null =>
  n > 0 ? `${n} demonstration ${n === 1 ? "row is" : "rows are"} shown here and not counted in the figures.` : null;
