// The SQL side of core/claims.ts, kept apart so a client card can read the words without the query builder.
import { sql } from "kysely";

/** The person passed the identity check: a voucher with no checks counts for nothing (item 87). `person` is an id or an SQL reference. */
export const personCheckedSql = (person: unknown) => sql<boolean>`exists (select 1 from identity_checks pc where pc.person_id = ${person} and pc.kind = 'person' and pc.state = 'passed')`;
