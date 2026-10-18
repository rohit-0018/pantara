// What a company and person have proven, for gates that several modules apply (SCOPE p4 "Identity checks before work").
import { sql, type Kysely } from "kysely";
import type { DB } from "./db/types";

export type Trust = { identityPassed: boolean; entityPassed: boolean; investorPassed: boolean; licences: string[] };

/** A licence confirmation that counts for a real company: not given by a demonstration company (the confirmer's company, or for a row from
 *  before that was kept, any company the confirming person belongs to). A demo company's word moved a real company's score (26 C-3). */
export const demoConfirmer = sql<boolean>`exists (select 1 from companies dx where dx.demo and (dx.id = licences.confirmed_by_company_id
  or (licences.confirmed_by_company_id is null and dx.id in (select dm.company_id from memberships dm where dm.person_id = licences.confirmed_by_person_id))))`;
/** Whether the company is a demonstration one: its own demo confirmations count for it, as its demo work does (24 E-8). */
const isDemo = (companyId: string) => sql<boolean>`coalesce((select c.demo from companies c where c.id = ${companyId}), false)`;
/** The confirmed licences that count for this company. */
export const countedLicences = (q: Kysely<DB>, companyId: string) => q.selectFrom("licences").where("company_id", "=", companyId).where("confirmed_at", "is not", null)
  .where(sql<boolean>`(${isDemo(companyId)} or not ${demoConfirmer})`);

export async function trustOf(q: Kysely<DB>, personId: string | null, companyId: string | null): Promise<Trust> {
  const licences = companyId ? await countedLicences(q, companyId).select("kind").execute() : [];
  const rows = await q.selectFrom("identity_checks").select(["kind", "person_id", "company_id"]).where("state", "=", "passed")
    .where((eb) => eb.or([...(personId ? [eb("person_id", "=", personId)] : []), ...(companyId ? [eb("company_id", "=", companyId)] : [])])).execute();
  return {
    identityPassed: !!personId && rows.some((r) => r.kind === "person" && r.person_id === personId),
    entityPassed: !!companyId && rows.some((r) => r.kind === "entity" && r.company_id === companyId),
    investorPassed: !!companyId && rows.some((r) => r.kind === "investor" && r.company_id === companyId),
    licences: [...new Set(licences.map((l) => l.kind))], // only confirmed ones count; a declared licence proves nothing yet
  };
}
