// Shared test helpers: make persons/companies/actors directly, read the outbox.
import { readFileSync } from "node:fs";
import { sql } from "kysely";
import { db, tx } from "../../src/core/db/client";
import { uuidv7 } from "../../src/core/ids";
import { hashPassword } from "../../src/core/secret";
import type { Actor, Role } from "../../src/core/session";
import type { Outcome } from "../../src/core/act";

/** The act's `shows`, or a thrown error carrying what the act said. */
export function shows<T>(o: Outcome<T>): T {
  if (!o.ok) throw new Error(`refused: ${o.says} (${o.code})`);
  return o.shows as T;
}

export async function makePerson(opts: { email?: string; verified?: boolean; operator?: boolean; password?: string } = {}) {
  const id = uuidv7();
  const email = opts.email ?? `${id.slice(-10)}@example.test`;
  await db().insertInto("persons").values({
    id, email, password_hash: await hashPassword(opts.password ?? "correct-horse-battery-staple"),
    verified_at: opts.verified === false ? null : new Date(), is_operator: opts.operator ?? false,
  }).execute();
  return { id, email };
}

export async function makeCompany(ownerPersonId: string, opts: { handle?: string; name?: string } = {}) {
  const id = uuidv7();
  const handle = opts.handle ?? `co-${id.slice(-8).replace(/[^a-z0-9]/g, "a")}`;
  await tx(async (t) => {
    await t.insertInto("companies").values({ id, handle, name: opts.name ?? `Company ${handle}` }).execute();
    await t.insertInto("memberships").values({ id: uuidv7(), person_id: ownerPersonId, company_id: id, role: "owner" }).execute();
  });
  return { id, handle };
}

export async function actorFor(personId: string, companyId: string | null = null, role: Role | null = companyId ? "owner" : null): Promise<Actor> {
  const p = await db().selectFrom("persons").selectAll().where("id", "=", personId).executeTakeFirstOrThrow();
  const c = companyId ? await db().selectFrom("companies").selectAll().where("id", "=", companyId).executeTakeFirstOrThrow() : null;
  return {
    personId, email: p.email, personName: p.name, verified: p.verified_at !== null, operator: p.is_operator,
    sessionId: uuidv7(), companyId, companyHandle: c?.handle ?? null, companyName: c?.name ?? null, companyKind: c?.kind ?? null, companyState: c?.state ?? null, companyStateReason: c?.state_reason ?? null,
    role, settings: { timezone: p.timezone, currency: p.currency, dateFormat: p.date_format }, termsAcceptedVersionId: null,
  };
}

export async function outbox(to?: string) {
  let q = db().selectFrom("mail_outbox").selectAll().orderBy("created_at");
  if (to) q = q.where("to_email", "=", to);
  return q.execute();
}

export async function lastCodeFor(personId: string, purpose: string): Promise<string | null> {
  // the outbox carries the code in data for test adapters
  const row = await db().selectFrom("mail_outbox").select(["data"]).orderBy("created_at", "desc").execute();
  for (const r of row) {
    const d = r.data as { code?: string; purpose?: string; personId?: string };
    if (d.personId === personId && d.purpose === purpose && d.code) return d.code;
  }
  return null;
}

/** A bare society room owned by a company, for tests that put a job in a room (jobs need a society_id when visibility is "society"). */
export async function makeRoom(ownerCompanyId: string) {
  await db().insertInto("door_kinds").values({ kind: "open", evaluator: "open", description: "Anyone may join." }).onConflict((oc) => oc.doNothing()).execute();
  const id = crypto.randomUUID();
  await db().insertInto("societies").values({ id, slug: `room-${id.slice(-8)}`, name: "Room", purpose: "A room for the test.", owner_company_id: ownerCompanyId, door_kind: "open" }).execute();
  return id;
}

/** Run a data-fix migration's up file again on the test database (it must be safe to repeat). */
export async function rerunMigration(version: string) {
  await sql.raw(readFileSync(`db/migrations/${version}.up.sql`, "utf8")).execute(db());
}
