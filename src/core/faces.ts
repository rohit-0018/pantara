// Earned faces (legacy/src/lib/standing.ts earnedFace): Iron at 75, Verdigris at 125, Gold at 200 confirmed jobs, worn only by a company on the Race.
import { sql, type RawBuilder } from "kysely";

export type Face = "Iron" | "Verdigris" | "Gold";
export const FACES = [[200, "Gold"], [125, "Verdigris"], [75, "Iron"]] as const satisfies readonly (readonly [number, Face])[];
export const faceFor = (confirmed: number): Face | null => FACES.find(([n]) => confirmed >= n)?.[1] ?? null;

/** A job a board counts for its holder (`jobs` row, holder company `h`): a real one, or any of a demo company's own; a demo job never lifts a
 *  real company (24 E-16, pulse()'s rule). */
export const COUNTS = sql<boolean>`(h.demo or (not jobs.demo and not exists (select 1 from companies p where p.id = jobs.company_id and p.demo)))`;

/** The face the company at `companyRef` wears, null for none: one subquery inside the row's own select, so a list never asks per name. */
export function faceSql(companyRef: string): RawBuilder<Face | null> {
  const ladder = sql.join(FACES.map(([n, name]) => sql`when count(*) >= ${sql.lit(n)} then ${sql.lit(name)}`), sql` `);
  // boards count counter-signed work only; an operator-decided dispute is not (0024)
  return sql<Face | null>`(select case ${ladder} end from jobs join companies h on h.id = jobs.holder_company_id where jobs.holder_company_id = ${sql.ref(companyRef)} and h.race_opt_in and h.state = 'active' and jobs.state in ('confirmed', 'paid') and not jobs.decided_by_operator and ${COUNTS})`;
}
