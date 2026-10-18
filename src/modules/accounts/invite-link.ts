// Why an operator's invite link cannot be used, in one place: the join act refuses with it, and /join says it on load, before the
// form is filled (27 P-10). Read-only; the act locks and spends the link itself.
import { db } from "@/core/db/client";

type Link = { revoked_at: Date | string | null; used: number; cap: number };

/** null when the link can be used; `code` is what was typed (empty: an invite-only host asked for one and none was given). */
export function inviteLinkProblem(link: Link | undefined | null, code: string | undefined): { says: string; code: "invite" | "invite-full" } | null {
  // say which of the three it is: a withdrawn link was told "invite-only right now" on a host that is not (G.md D8)
  if (link?.revoked_at) return { says: "That invite link was withdrawn, so it no longer works. Ask whoever invited you for a fresh one.", code: "invite" };
  if (!link) return { says: code ? "That invite code does not match any link. Check it against the link you were sent, or ask whoever invited you for a fresh one." : "Pantara is invite-only right now. Ask a member for an invite link.", code: "invite" };
  if (link.used >= link.cap) return { says: "That invite link has been used as many times as it allows.", code: "invite-full" };
  return null;
}

/** What /join?invite=<code> says before the form: null for a link that still works. */
export async function inviteLinkWhy(code: string): Promise<string | null> {
  const link = await db().selectFrom("invite_links").select(["revoked_at", "used", "cap"]).where("code", "=", code.slice(0, 200)).executeTakeFirst();
  return inviteLinkProblem(link, code)?.says ?? null;
}
