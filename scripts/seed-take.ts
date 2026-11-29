// Taking a job in a seed, as members do now: a market job is posted for approval (0082, request to take), so Accept files an ask and the
// poster approves it on the offer board (jobs.decideCounterOffer). Same signature as jobs.accept, so a seed swaps one for the other.
// Local seeds only; every step is the real act.
type Actor = import("../src/core/session").Actor;
type Outcome = import("../src/core/act").Outcome;

export async function take(input: { jobId: string; note?: string }, ctx: { actor: Actor }): Promise<Outcome> {
  const { accept, decideCounterOffer } = await import("../src/modules/jobs/acts/accept");
  const { db } = await import("../src/core/db/client");
  const asked = await accept(input, ctx);
  if (!asked.ok) return asked;
  const offer = await db().selectFrom("counter_offers").select("id").where("job_id", "=", input.jobId).where("by_company_id", "=", ctx.actor.companyId!)
    .where("state", "=", "proposed").where("price", "is", null).where("deadline", "is", null).orderBy("id", "desc").executeTakeFirst();
  if (!offer) return asked; // taken at once (an invitation, a direct offer)
  const { uuidv7 } = await import("../src/core/ids");
  const c = await db().selectFrom("jobs").innerJoin("companies", "companies.id", "jobs.company_id").selectAll("companies").where("jobs.id", "=", input.jobId).executeTakeFirstOrThrow();
  const m = await db().selectFrom("memberships").innerJoin("persons", "persons.id", "memberships.person_id").selectAll("persons").where("memberships.company_id", "=", c.id).where("memberships.role", "=", "owner").where("memberships.removed_at", "is", null).orderBy("memberships.created_at").executeTakeFirstOrThrow();
  const poster: Actor = {
    personId: m.id, email: m.email, personName: m.name, verified: true, operator: m.is_operator, sessionId: uuidv7(),
    companyId: c.id, companyHandle: c.handle, companyName: c.name, companyState: c.state, companyStateReason: c.state_reason, role: "owner",
    settings: { timezone: m.timezone, currency: m.currency, dateFormat: m.date_format }, termsAcceptedVersionId: null,
  };
  return decideCounterOffer({ offerId: offer.id, decision: "accept" }, { actor: poster });
}
