import { sql } from "kysely";
import { db } from "@/core/db/client";
import type { CheckKind } from "@/core/ports/identity";

/** Every check that concerns this person or their current company (never a colleague's person check), newest first. A check made by Pantara staff says so, never the staff
 *  member's name or address (24 E-14: an operator with no name was shown by email). */
export async function checksFor(personId: string, companyId: string | null) {
  return db().selectFrom("identity_checks as c").leftJoin("persons as p", (j) => j.on(sql`p.id::text`, "=", sql.ref("c.checked_by")))
    .select(["c.id", "c.kind", "c.state", "c.provider", "c.needs_review", "c.checked_at", "c.notes", "c.created_at", "c.person_id", "c.company_id", sql<boolean>`p.id is not null`.as("checked_by_staff")])
    .where((eb) => companyId ? eb.or([eb("c.person_id", "=", personId), eb.and([eb("c.company_id", "=", companyId), eb("c.kind", "<>", "person")])]) : eb("c.person_id", "=", personId)) // a colleague's person check is theirs (QA row 22)
    .orderBy("c.created_at", "desc").execute();
}

/** The documents attached to these checks, oldest first: the label, the file to open, who added it and its type and size (0048). */
export async function documentsOf(checkIds: string[]) {
  if (checkIds.length === 0) return [];
  return db().selectFrom("check_documents as d").innerJoin("files as f", "f.id", "d.file_id")
    .select(["d.id", "d.check_id", "d.label", "d.added_by", "d.created_at", "d.file_id", "f.mime", "f.bytes"])
    .where("d.check_id", "in", checkIds).orderBy("d.created_at").execute();
}

/** What has passed, for gates: the person's own check, and the company's entity/investor checks. */
export async function passed(personId: string, companyId: string | null): Promise<Record<CheckKind, boolean>> {
  const rows = await db().selectFrom("identity_checks").select(["kind", "person_id", "company_id"]).where("state", "=", "passed")
    .where((eb) => companyId ? eb.or([eb("person_id", "=", personId), eb("company_id", "=", companyId)]) : eb("person_id", "=", personId)).execute();
  return {
    person: rows.some((r) => r.kind === "person" && r.person_id === personId),
    entity: rows.some((r) => r.kind === "entity" && r.company_id === companyId),
    investor: rows.some((r) => r.kind === "investor" && r.company_id === companyId),
    raiser: rows.some((r) => r.kind === "raiser" && r.company_id === companyId),
    raise_closed: rows.some((r) => r.kind === "raise_closed" && r.company_id === companyId),
  };
}

/** Operator view: checks waiting for a person's decision, oldest first. A check with Stripe is Stripe's until it cannot decide (Checklist 17). */
export async function pendingChecks(limit = 100) {
  return db().selectFrom("identity_checks as c")
    .leftJoin("persons as p", "p.id", "c.person_id").leftJoin("companies as co", "co.id", "c.company_id")
    .select(["c.id", "c.kind", "c.provider", "c.provider_ref", "c.needs_review", "c.notes", "c.created_at", "c.region", "c.country", "c.basis", sql<string | null>`c.statement_at::text`.as("statement_at"), "c.min_investment_minor", "co.kind as company_kind", "p.email as person_email", "p.name as person_name", "co.name as company_name", "co.handle as company_handle"])
    .where("c.state", "=", "started").where((eb) => eb.or([eb("c.provider", "<>", "stripe"), eb("c.needs_review", "=", true)])).orderBy("c.created_at", "asc").limit(limit).execute();
}

/** Operator view: decided checks, newest first, naming who decided. */
export async function decidedChecks(limit = 100) {
  return db().selectFrom("identity_checks as c")
    .leftJoin("persons as p", "p.id", "c.person_id").leftJoin("companies as co", "co.id", "c.company_id").leftJoin("persons as by", (j) => j.on(sql`by.id::text`, "=", sql.ref("c.checked_by")))
    .select(["c.id", "c.kind", "c.state", "c.checked_at", "c.notes", "c.basis", "c.expires_at", "p.email as person_email", "co.name as company_name", "by.email as checked_by_email"])
    .where("c.state", "<>", "started").orderBy("c.checked_at", "desc").limit(limit).execute();
}
