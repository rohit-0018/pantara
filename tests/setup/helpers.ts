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

/** `plan` "house" for a fixture that posts more than Free's 3 open jobs and is not about plans (Pantara-Plans.pdf p1). */
/** knownFirst: a test company posts straight to the Market unless the test is about routing (Checklist 50: on by default in the app, so
 *  a test of something else is not held 48 hours for a company the poster once worked with). */
export async function makeCompany(ownerPersonId: string, opts: { handle?: string; name?: string; plan?: "standard" | "operator" | "house"; knownFirst?: boolean } = {}) {
  const id = uuidv7();
  const handle = opts.handle ?? `co-${id.slice(-8).replace(/[^a-z0-9]/g, "a")}`;
  await tx(async (t) => {
    await t.insertInto("companies").values({ id, handle, name: opts.name ?? `Company ${handle}`, ...(opts.plan ? { plan: opts.plan } : {}), ...(opts.knownFirst ? {} : { route_known_first: false }) }).execute();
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
    role, settings: { timezone: p.timezone, currency: p.currency, dateFormat: p.date_format, bestQuality: p.best_quality }, termsAcceptedVersionId: null,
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

/** A company on the Race with 75 confirmed jobs it held, so it wears Iron (core/faces); `off` makes one that is not on the Race. */
export async function makeFaced(name: string, off = false) {
  const p = await makePerson(); const co = await makeCompany(p.id, { name });
  const poster = await makeCompany((await makePerson()).id);
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
  const tag = co.id.slice(-5).toUpperCase();
  await db().insertInto("jobs").values(Array.from({ length: 75 }, (_, i) => ({ id: uuidv7(), code: `J-F${tag}${i}`, company_id: poster.id, holder_company_id: co.id, field_id: "PR", title: "Work", price: 1000n, currency: "GBP", state: "confirmed", confirmed_at: new Date() }))).execute();
  if (!off) await db().updateTable("companies").set({ race_opt_in: true }).where("id", "=", co.id).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}

/** A checked investor: the company passed the investor check and holds an investor plan (Investor Pro unless said), so it reads raises in
 *  the Capital tab and may take one (Capital Tab; 0090, 0091). Pass `plan: null` for a checked company with no plan. */
export async function passInvestorCheck(companyId: string, plan: "investor" | "investor_pro" | null = "investor_pro") {
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), company_id: companyId, kind: "investor", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  if (plan) await db().updateTable("companies").set({ investor_plan: plan }).where("id", "=", companyId).execute();
}
/** An accepted raiser: the company passed the raiser check, so it may post a capital job (Capital Tab; jobs/acts/post.ts writeJob; 0090). */
export async function passRaiserCheck(companyId: string) {
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), company_id: companyId, kind: "raiser", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
}

/** Take a job the way a first-come Accept did, for tests written before request-to-take (Take-Rate §5.2; 0082): the ask is made, then the
 *  poster's owner approves it on the offer board at once. An Accept that refuses, or a job that is still first-come, returns as it was. */
export async function acceptNow(input: { jobId: string; note?: string }, ctx: { actor: Actor }) {
  const { accept, decideCounterOffer } = await import("@/modules/jobs/acts/accept");
  const out = await accept(input, ctx);
  if (!out.ok || !(out as { shows?: { requested?: boolean } }).shows?.requested) return out;
  const job = await db().selectFrom("jobs").select(["company_id", "code"]).where("id", "=", input.jobId).executeTakeFirstOrThrow();
  const offer = await db().selectFrom("counter_offers").select("id").where("job_id", "=", input.jobId).where("by_company_id", "=", ctx.actor.companyId!).where("state", "=", "proposed").orderBy("created_at", "desc").executeTakeFirstOrThrow();
  const owners = await db().selectFrom("memberships").select(["person_id", "role"]).where("company_id", "=", job.company_id).where("removed_at", "is", null).execute();
  const owner = owners.find((m) => m.role === "owner") ?? owners[0]!;
  const d = await decideCounterOffer({ offerId: offer.id, decision: "accept" }, { actor: await actorFor(owner.person_id, job.company_id, owner.role as Role) });
  return d.ok ? { ...d, shows: { code: job.code } } : d;
}

/** A vouch offered before 0165 (a field and a year, waiting on the receiving company), as the old flow left it: answered with
 *  vouches.confirm / ignore. New vouches are confirmations and recommendations (design/56). */
export async function legacyVouch(from: Actor, toCompanyId: string, fieldId = "PR", year = 2026) {
  const id = uuidv7();
  await db().insertInto("vouches").values({ id, from_company_id: from.companyId!, to_company_id: toCompanyId, field_id: fieldId, year, offered_by_person_id: from.personId }).execute();
  return { vouchId: id };
}
