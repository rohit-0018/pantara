// What a company and person have proven, for gates that several modules apply (SCOPE p4 "Identity checks before work").
import type { Kysely } from "kysely";
import type { DB } from "./db/types";

export type Trust = { identityPassed: boolean; entityPassed: boolean; investorPassed: boolean; licences: string[] };

export async function trustOf(q: Kysely<DB>, personId: string | null, companyId: string | null): Promise<Trust> {
  const licences = companyId ? await q.selectFrom("licences").select("kind").where("company_id", "=", companyId).where("confirmed_at", "is not", null).execute() : [];
  const rows = await q.selectFrom("identity_checks").select(["kind", "person_id", "company_id"]).where("state", "=", "passed")
    .where((eb) => eb.or([...(personId ? [eb("person_id", "=", personId)] : []), ...(companyId ? [eb("company_id", "=", companyId)] : [])])).execute();
  return {
    identityPassed: !!personId && rows.some((r) => r.kind === "person" && r.person_id === personId),
    entityPassed: !!companyId && rows.some((r) => r.kind === "entity" && r.company_id === companyId),
    investorPassed: !!companyId && rows.some((r) => r.kind === "investor" && r.company_id === companyId),
    licences: [...new Set(licences.map((l) => l.kind))], // only confirmed ones count; a declared licence proves nothing yet
  };
}
