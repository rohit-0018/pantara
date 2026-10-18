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

/** A real job: not a demonstration row, and neither side a demo company (SPEC §Signed out · U4, 24 E-5/E-8/E-16). */
export const realSql = (j = "jobs"): RawBuilder<SqlBool> =>
  sql<SqlBool>`(not ${col(j, "demo")} and not exists (select 1 from companies dc where dc.demo and (dc.id = ${col(j, "company_id")} or dc.id = ${col(j, "holder_company_id")})))`;

/** A delivery credited to its holder: settled, and real unless the holder is itself a demo company, whose record counts its own demo
 *  work (the record's rule, 24 E-8). Use it for every "N delivered" figure keyed by the holder. */
export const deliverySql = (j = "jobs"): RawBuilder<SqlBool> =>
  sql<SqlBool>`(${settledSql(j)} and (${realSql(j)} or exists (select 1 from companies hc where hc.demo and hc.id = ${col(j, "holder_company_id")})))`;

/** realSql for the unaliased `jobs` table as a Kysely filter: `.where(realJob)`. Every figure counts only these; one filter so pulse(),
 *  prices, records and search agree. */
export function realJob(eb: ExpressionBuilder<DB, "jobs">) {
  const demoCos = eb.selectFrom("companies").select("companies.id").where("companies.demo", "=", true);
  return eb.and([eb("jobs.demo", "=", false), eb("jobs.company_id", "not in", demoCos),
    eb.or([eb("jobs.holder_company_id", "is", null), eb("jobs.holder_company_id", "not in", demoCos)])]);
}
