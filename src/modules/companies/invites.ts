// A colleague's invitation as the person holding the link meets it (SPEC §People · 2; design/22 A9): who invited them, to which
// company, as what, and in words why a link no longer works. Read by the invite and Join pages and by the acts that spend it.
import { db, type Tx } from "@/core/db/client";
import { Refused } from "@/core/errors";
import { sha256 } from "@/core/secret";
import { uuidv7 } from "@/core/ids";

export type InviteState = "open" | "withdrawn" | "expired" | "used" | "gone";
export type InviteView = { id: string; email: string; role: string; companyId: string; companyName: string; inviter: string; state: InviteState };

export const ROLE_SAYS: Record<string, string> = { owner: "anything the company can do", manager: "post, accept and message", viewer: "read, not act" };

type Row = { id: string; email: string; role: string; company_id: string; accepted_at: Date | string | null; withdrawn_at: Date | string | null; expires_at: Date | string; company_name: string; company_state: string; inviter_name: string | null; inviter_email: string; inviter_state: string };

/** The person who sent it, by name, else address; a closed account is spoken of as its company. */
const inviterOf = (r: Row) => r.inviter_state === "deleted" ? r.company_name : (r.inviter_name ?? r.inviter_email);
const viewOf = (r: Row): InviteView => ({ id: r.id, email: r.email, role: r.role, companyId: r.company_id, companyName: r.company_name, inviter: inviterOf(r), state: stateOf(r) });

function stateOf(r: Row): InviteState {
  if (r.accepted_at) return "used";
  if (r.withdrawn_at) return "withdrawn";
  if (r.company_state !== "active" && r.company_state !== "restricted") return "gone";
  if (new Date(r.expires_at) <= new Date()) return "expired";
  return "open";
}

async function rowFor(q: Tx | ReturnType<typeof db>, token: string, lock = false): Promise<Row | undefined> {
  if (!/^[A-Za-z0-9_-]{10,200}$/.test(token)) return undefined;
  let s = q.selectFrom("member_invites as i").innerJoin("companies as c", "c.id", "i.company_id").innerJoin("persons as p", "p.id", "i.invited_by")
    .select(["i.id", "i.email", "i.role", "i.company_id", "i.accepted_at", "i.withdrawn_at", "i.expires_at", "c.name as company_name", "c.state as company_state", "p.name as inviter_name", "p.email as inviter_email", "p.state as inviter_state"])
    .where("i.token_hash", "=", sha256(token));
  if (lock) s = s.forUpdate("i");
  return s.executeTakeFirst();
}

/** null when no invitation has this token (mistyped, cut short or made up). */
export async function inviteByToken(token: string): Promise<InviteView | null> {
  const r = await rowFor(db(), token);
  return r ? viewOf(r) : null;
}

/** Why the link cannot be used, said to the person holding it; null when it can. */
export function inviteProblem(v: InviteView | null, email?: string): string | null {
  if (!v) return "That invitation link does not work: it may be cut short or mistyped. Open it again from the email, or ask whoever invited you for a new one.";
  if (v.state === "withdrawn") return `${v.companyName} withdrew this invitation, so it no longer works. Ask ${v.inviter} for a new one if you still need it.`;
  if (v.state === "expired") return `This invitation to ${v.companyName} ran out after seven days. Ask ${v.inviter} to send a new one.`;
  if (v.state === "used") return `This invitation to ${v.companyName} has already been taken up. If that was you, sign in; otherwise ask ${v.inviter} for a new one.`;
  if (v.state === "gone") return `${v.companyName} is not taking people on now, so this invitation no longer works.`;
  if (email !== undefined && v.email.toLowerCase() !== email.toLowerCase()) return `This invitation to ${v.companyName} was sent to a different address. Use the address it went to, or ask ${v.inviter} to invite this one.`;
  return null;
}

/** The open invitation behind a token, locked for this transaction; refuses in words when the link cannot be used by this address. */
export async function claimableInvite(t: Tx, token: string, email: string): Promise<InviteView> {
  const r = await rowFor(t, token, true);
  const v = r ? viewOf(r) : null;
  const why = inviteProblem(v, email);
  if (why || !v) throw new Refused(why ?? "That invitation link does not work.", "member-invite");
  return v;
}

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
