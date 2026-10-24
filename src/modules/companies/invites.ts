// A colleague's invitation as the person holding the link meets it (SPEC §People · 2; design/22 A9): who invited them, to which
// company, as what, and in words why a link no longer works. Read by the invite and Join pages and by the acts that spend it.
import { db, type Tx } from "@/core/db/client";
import { Refused } from "@/core/errors";
import { sha256 } from "@/core/secret";
import { env } from "@/core/env";
import { mailIsLogged } from "@/core/ports/mailer";

export type InviteState = "open" | "withdrawn" | "expired" | "used" | "gone";
export type InviteView = { id: string; email: string; role: string; companyId: string; companyName: string; inviter: string; state: InviteState };

export const ROLE_SAYS: Record<string, string> = { owner: "anything the company can do", manager: "post, accept and message", viewer: "read, not act" };

type Row = { id: string; email: string; role: string; company_id: string; accepted_at: Date | string | null; withdrawn_at: Date | string | null; expires_at: Date | string; company_name: string; company_state: string; inviter_name: string | null; inviter_state: string };

/** The person who sent it, by name; with no name, or a closed account, the company. Never their address: anyone holding the link reads
 *  this (24 E-13). */
const inviterOf = (r: Row) => r.inviter_state === "deleted" ? r.company_name : (r.inviter_name ?? r.company_name);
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
    .select(["i.id", "i.email", "i.role", "i.company_id", "i.accepted_at", "i.withdrawn_at", "i.expires_at", "c.name as company_name", "c.state as company_state", "p.name as inviter_name", "p.state as inviter_state"])
    .where("i.token_hash", "=", sha256(token));
  if (lock) s = s.forUpdate("i");
  return s.executeTakeFirst();
}

/** null when no invitation has this token (mistyped, cut short or made up). */
export async function inviteByToken(token: string): Promise<InviteView | null> {
  const r = await rowFor(db(), token);
  return r ? viewOf(r) : null;
}

/** A link that no longer works says one thing, whatever the reason: it names no company or person, and does not hint at a company's
 *  standing, to whoever holds an old link (24 E-13). */
export const DEAD_INVITE = "This invitation link no longer works. If you have already joined, sign in; otherwise ask whoever invited you for a new one.";

/** Why the link cannot be used, said to the person holding it; null when it can. */
export function inviteProblem(v: InviteView | null, email?: string): string | null {
  if (!v) return "That invitation link does not work: it may be cut short or mistyped. Open it again from the email, or ask whoever invited you for a new one.";
  if (v.state !== "open") return DEAD_INVITE;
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

/** For a host that sends no mail only: the invitation link exists nowhere else (QA 53). */
export const sendsNoMail = () => mailIsLogged("member-invite") && env().APP_ENV !== "production";
export async function invitesInOutbox(email: string): Promise<(InviteView & { token: string })[]> {
  if (!sendsNoMail()) return []; // a live token is never read back on a host that mails it (QA 53)
  const rows = await db().selectFrom("mail_outbox").select("data").where("to_email", "=", email.toLowerCase()).where("template", "=", "member-invite")
    .orderBy("created_at", "desc").limit(20).execute();
  const out: (InviteView & { token: string })[] = [];
  for (const r of rows) {
    const token = (r.data as { token?: unknown } | null)?.token;
    if (typeof token !== "string") continue;
    const v = await inviteByToken(token);
    if (v && !inviteProblem(v, email) && !out.some((o) => o.id === v.id)) out.push({ ...v, token });
  }
  return out;
}
