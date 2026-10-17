// The seat a colleague's invitation held becomes the person's at email confirmation (design/22 A9). A write, so it lives with the acts.
import type { Tx } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";

/** At confirmation: the seat an invitation held for this person becomes theirs, if the invitation is still open and still names the
 *  address they confirmed (they may have corrected it since). Returns what to tell them (empty when nothing was waiting) and the seats taken. */
export async function takeClaimedInvites(t: Tx, personId: string, email: string, sessionId: string): Promise<{ says: string; joined: { companyId: string; role: string }[] }> {
  const rows = await t.selectFrom("member_invites as i").innerJoin("companies as c", "c.id", "i.company_id")
    .select(["i.id", "i.email", "i.role", "i.company_id", "i.invited_by", "i.withdrawn_at", "i.expires_at", "c.name", "c.state"])
    .where("i.claimed_by", "=", personId).where("i.accepted_at", "is", null).forUpdate("i").execute();
  const said: string[] = [];
  const joined: { companyId: string; role: string }[] = [];
  for (const r of rows) {
    const open = !r.withdrawn_at && new Date(r.expires_at) > new Date() && (r.state === "active" || r.state === "restricted");
    if (!open) { said.push(`The invitation to ${r.name} no longer works; ask for a new one.`); continue; }
    if (r.email.toLowerCase() !== email.toLowerCase()) { said.push(`The invitation to ${r.name} was for ${r.email}, not this address; ask for one to this address.`); continue; }
    const seat = await t.selectFrom("memberships").select(["id", "removed_at"]).where("person_id", "=", personId).where("company_id", "=", r.company_id).executeTakeFirst();
    if (seat) await t.updateTable("memberships").set({ role: r.role as "owner" | "manager" | "viewer", removed_at: null, created_by: r.invited_by }).where("id", "=", seat.id).execute();
    else await t.insertInto("memberships").values({ id: uuidv7(), person_id: personId, company_id: r.company_id, role: r.role as "owner" | "manager" | "viewer", created_by: r.invited_by }).execute();
    await t.updateTable("member_invites").set({ accepted_at: new Date() }).where("id", "=", r.id).execute();
    joined.push({ companyId: r.company_id, role: r.role });
    said.push(`You are on ${r.name} as ${r.role}.`);
  }
  // the device that confirmed acts as the company it was invited to, at once
  if (joined[0]) await t.updateTable("sessions").set({ company_id: joined[0].companyId }).where("id", "=", sessionId).where("company_id", "is", null).execute();
  return { says: said.join(" "), joined };
}
