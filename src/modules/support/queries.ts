import { db } from "@/core/db/client";

/** What this person reported, with the state of each (SPEC §Help and support · 4). */
export async function ticketsOf(personId: string | null, email: string | null) {
  if (!personId && !email) return [];
  return db().selectFrom("support_tickets").select(["id", "reference", "subject", "state", "fault_code", "created_at", "updated_at"])
    .where((eb) => eb.or([...(personId ? [eb("person_id", "=", personId)] : []), ...(email ? [eb("email", "=", email)] : [])]))
    .orderBy("created_at", "desc").limit(50).execute();
}

export async function ticketsForOps(state?: "open" | "answered" | "closed") {
  let q = db().selectFrom("support_tickets as t").leftJoin("persons as p", "p.id", "t.person_id")
    .select(["t.id", "t.reference", "t.email", "t.subject", "t.body", "t.state", "t.fault_code", "t.created_at", "t.updated_at", "p.name as person_name"])
    .orderBy("t.created_at", "desc").limit(200);
  if (state) q = q.where("t.state", "=", state);
  return q.execute();
}

/** The answers given on a ticket are its events (SPEC §Administration · U5 keeps them immutable). */
export async function answersOn(ticketId: string) {
  return db().selectFrom("events").select(["at", "data"]).where("subject_type", "=", "ticket").where("subject_id", "=", ticketId).where("name", "=", "ticket.answered").orderBy("at").execute();
}
