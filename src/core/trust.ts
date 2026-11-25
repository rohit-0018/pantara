// What a company and person have proven, for gates that several modules apply (SCOPE p4 "Identity checks before work").
import { sql, type Kysely } from "kysely";
import type { DB } from "./db/types";
import { settledSql, countsForSql } from "./settled";

export type Trust = { identityPassed: boolean; entityPassed: boolean; investorPassed: boolean; /** an accepted raiser: posts raises (0090) */ raiserPassed: boolean; licences: string[] };

/** A licence confirmation that counts for a real company: not given by a demonstration company (the confirmer's company, or for a row from
 *  before that was kept, any company the confirming person belongs to). A demo company's word moved a real company's score (26 C-3). */
export const demoConfirmer = sql<boolean>`exists (select 1 from companies dx where dx.demo and (dx.id = licences.confirmed_by_company_id
  or (licences.confirmed_by_company_id is null and dx.id in (select dm.company_id from memberships dm where dm.person_id = licences.confirmed_by_person_id))))`;
/** Whether the company is a demonstration one: its own demo confirmations count for it, as its demo work does (24 E-8). */
const isDemo = (companyId: string) => sql<boolean>`coalesce((select c.demo from companies c where c.id = ${companyId}), false)`;
/** The confirmer settled work with the holder, either side (Milestones p1 §5): applied to every confirmation that counts, not only to new
 *  ones at confirmLicence, so one given before the rule by a company that never worked with the holder stops counting (review W3-close).
 *  A row from before the confirming company was kept counts through any company the confirming person belongs to. */
const confirmerWorked = (companyId: string) => sql<boolean>`exists (select 1 from jobs wj where ${settledSql("wj")} and ${countsForSql(companyId, "wj")}
  and ((wj.company_id = licences.company_id and wj.holder_company_id in (select cc from confirmers))
    or (wj.holder_company_id = licences.company_id and wj.company_id in (select cc from confirmers))))`;
const confirmers = sql`(select licences.confirmed_by_company_id as cc where licences.confirmed_by_company_id is not null
  union select cm.company_id from memberships cm where licences.confirmed_by_company_id is null and cm.person_id = licences.confirmed_by_person_id)`;
/** The confirmed licences that count for this company. */
export const countedLicences = (q: Kysely<DB>, companyId: string) => q.selectFrom("licences").where("company_id", "=", companyId).where("confirmed_at", "is not", null)
  .where(sql<boolean>`(${isDemo(companyId)} or (not ${demoConfirmer} and ${sql`exists (with confirmers as ${confirmers} select 1 where ${confirmerWorked(companyId)})`}))`);

/** A verified company (Milestones p1 §5, rules 3): a person on its account passed the person check, as the score reads it, and unless it is
 *  an individual the company passed the entity check. `id` is the company's id or an SQL reference to it. */
export const verifiedCompany = (id: unknown) => sql<boolean>`(exists (select 1 from identity_checks vp where vp.kind = 'person' and vp.state = 'passed'
  and (vp.company_id = ${id} or vp.person_id in (select vm.person_id from memberships vm where vm.company_id = ${id} and vm.removed_at is null)))
  and (coalesce((select vc.kind from companies vc where vc.id = ${id}), '') = 'individual' or exists (select 1 from identity_checks ve where ve.kind = 'entity' and ve.state = 'passed' and ve.company_id = ${id})))`;

/** The accredited raiser badge (Pantara-Capital-Tab.pdf "Badges"): the company proved a closed raise, by a passed `raise_closed` check
 *  (0090). `id` is the company's id or an SQL reference to it. */
export const accreditedRaiserSql = (id: unknown) => sql<boolean>`exists (select 1 from identity_checks ar where ar.kind = 'raise_closed' and ar.state = 'passed' and ar.company_id = ${id})`;

/** Work settled between two companies, either side, counted as `a` counts it: who may confirm `b`'s licence (Milestones p1 §5 anti-gaming). */
export const workedWith = (a: string, b: unknown) => sql<boolean>`exists (select 1 from jobs wj where ${settledSql("wj")} and ${countsForSql(a, "wj")}
  and ((wj.company_id = ${a} and wj.holder_company_id = ${b}) or (wj.company_id = ${b} and wj.holder_company_id = ${a})))`;

export async function trustOf(q: Kysely<DB>, personId: string | null, companyId: string | null): Promise<Trust> {
  const licences = companyId ? await countedLicences(q, companyId).select("kind").execute() : [];
  // a check that has lapsed (a UK investor statement past its 12 months, 0090) counts for nothing, even before the daily job marks it
  const rows = await q.selectFrom("identity_checks").select(["kind", "person_id", "company_id"]).where("state", "=", "passed")
    .where((eb) => eb.or([eb("expires_at", "is", null), eb("expires_at", ">", sql<Date>`now()`)]))
    .where((eb) => eb.or([...(personId ? [eb("person_id", "=", personId)] : []), ...(companyId ? [eb("company_id", "=", companyId)] : [])])).execute();
  return {
    identityPassed: !!personId && rows.some((r) => r.kind === "person" && r.person_id === personId),
    entityPassed: !!companyId && rows.some((r) => r.kind === "entity" && r.company_id === companyId),
    investorPassed: !!companyId && rows.some((r) => r.kind === "investor" && r.company_id === companyId),
    raiserPassed: !!companyId && rows.some((r) => r.kind === "raiser" && r.company_id === companyId),
    licences: [...new Set(licences.map((l) => l.kind))], // only confirmed ones count; a declared licence proves nothing yet
  };
}
