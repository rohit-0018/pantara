// The seat a colleague's invitation held becomes the person's at email confirmation (design/22 A9). A write, so it lives with the acts.
import type { Tx } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { notify, notifyCompany } from "@/core/notify";

export type Joined = { companyId: string; role: string; companyName: string; invitedBy: string };

/** The owners, and the person who sent the invitation if not an owner, hear who is on the account now: from the signed-in accept and from
 *  a seat taken at sign-up alike (26 N-6, 27 P-8). */
export async function tellJoined(t: Tx, j: Joined, who: { personId: string; name: string }, eventId: string): Promise<void> {
  const joined = { category: "security" as const, kind: "member.joined", title: `${who.name} joined ${j.companyName} as ${j.role}`, body: "They accepted the invitation. Change their role or remove them from Settings.", href: "/settings#people", names: [who.name, j.companyName], eventId };
  await notifyCompany(t, j.companyId, joined, { roles: ["owner"], except: who.personId });
  const inviter = await t.selectFrom("memberships").select("role").where("company_id", "=", j.companyId).where("person_id", "=", j.invitedBy).where("removed_at", "is", null).executeTakeFirst();
  if (inviter && inviter.role !== "owner" && j.invitedBy !== who.personId) await notify(t, { ...joined, personId: j.invitedBy, companyId: j.companyId });
}

/** At confirmation: the seat an invitation held for this person becomes theirs, if the invitation is still open and still names the
 *  address they confirmed (they may have corrected it since). Returns what to tell them (empty when nothing was waiting) and the seats taken. */
export async function takeClaimedInvites(t: Tx, personId: string, email: string, sessionId: string): Promise<{ says: string; joined: Joined[] }> {
  const rows = await t.selectFrom("member_invites as i").innerJoin("companies as c", "c.id", "i.company_id")
    .select(["i.id", "i.email", "i.role", "i.company_id", "i.invited_by", "i.withdrawn_at", "i.expires_at", "c.name", "c.state"])
    .where("i.claimed_by", "=", personId).where("i.accepted_at", "is", null).forUpdate("i").execute();
  const said: string[] = [];
  const joined: Joined[] = [];
  for (const r of rows) {
    const open = !r.withdrawn_at && new Date(r.expires_at) > new Date() && (r.state === "active" || r.state === "restricted");
    if (!open) { said.push(`The invitation to ${r.name} no longer works; ask for a new one.`); continue; }
    if (r.email.toLowerCase() !== email.toLowerCase()) { said.push(`The invitation to ${r.name} was for ${r.email}, not this address; ask for one to this address.`); continue; }
    const seat = await t.selectFrom("memberships").select(["id", "removed_at"]).where("person_id", "=", personId).where("company_id", "=", r.company_id).executeTakeFirst();
    if (seat) await t.updateTable("memberships").set({ role: r.role as "owner" | "manager" | "viewer", removed_at: null, created_by: r.invited_by }).where("id", "=", seat.id).execute();
    else await t.insertInto("memberships").values({ id: uuidv7(), person_id: personId, company_id: r.company_id, role: r.role as "owner" | "manager" | "viewer", created_by: r.invited_by }).execute();
    await t.updateTable("member_invites").set({ accepted_at: new Date() }).where("id", "=", r.id).execute();
    joined.push({ companyId: r.company_id, role: r.role, companyName: r.name, invitedBy: r.invited_by });
    said.push(`You are on ${r.name} as ${r.role}.`);
  }
  // the device that confirmed acts as the company it was invited to, at once
  if (joined[0]) await t.updateTable("sessions").set({ company_id: joined[0].companyId }).where("id", "=", sessionId).where("company_id", "is", null).execute();
  return { says: said.join(" "), joined };
}
