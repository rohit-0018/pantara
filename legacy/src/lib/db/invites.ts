/* ─── ROUND 27 · K5 · THE TOKEN IN A LINK HE FORWARDS ───────────────────────

   > # ⛔ **WHETHER THE DOOR IS LOCKED AT ALL IS A SWITCH HE THROWS, AND IT IS OFF.**
   > *`PANTARA_INVITE_ONLY`. The fourth named environment variable this round
   > and the fourth for the same reason: locking the front door of a product
   > that has not launched, on a builder's own initiative, is a decision about
   > his launch.*

   ⛔ **BUT THE TOKENS ARE REAL AND COUNTED WHETHER OR NOT THE LOCK IS ON.**
   *The row's requirement is that "the 1000" is a number the product knows
   rather than a hope, and a counter that only starts when a flag flips knows
   nothing about the accounts made before it.* **Every join that carries a token
   spends it, lock or no lock.**

   ⚑ **AND `cap` IS PER TOKEN.** *One link for a cohort of fifty and another for
   a single person are the same mechanism at two numbers — and a cohort link
   that has been forwarded on stops at its own edge rather than eating somebody
   else's allocation.*                                                       */
import { sql } from "./pg";
import { noteRead } from "./reached";

export const INVITE_ONLY = "PANTARA_INVITE_ONLY";

/** is a token required to join at all. */
export function inviteOnly(): boolean {
  return process.env[INVITE_ONLY] === "1";
}

export type InviteState = "ok" | "unknown" | "revoked" | "spent";

export interface Invite {
  code: string; note: string; cap: number; used: number;
  madeAt: number; revokedAt: number | null;
}

/** ⛔ WHAT A CODE IS, AND THE THREE WAYS IT IS NOT USABLE — each named, because
 *  §G11 says a refusal states what would make it pass and "invalid" states
 *  nothing. */
export async function inviteState(code: string): Promise<{ state: InviteState; invite: Invite | null }> {
  const c = String(code ?? "").trim().toLowerCase();
  if (!c) return { state: "unknown", invite: null };
  try {
    const rows = await sql<{ code: string; note: string; cap: string; used: string; made_at: string; revoked_at: string | null }>(
      `select code, note, cap::text as cap, used::text as used, made_at::text as made_at, revoked_at::text as revoked_at
         from invites where code = $1::text`, [c]);
    noteRead("an invite", true);
    const r = rows[0];
    if (!r) return { state: "unknown", invite: null };
    const invite: Invite = {
      code: r.code, note: r.note, cap: Number(r.cap), used: Number(r.used),
      madeAt: Number(r.made_at), revokedAt: r.revoked_at === null ? null : Number(r.revoked_at),
    };
    if (invite.revokedAt !== null) return { state: "revoked", invite };
    if (invite.used >= invite.cap) return { state: "spent", invite };
    return { state: "ok", invite };
  } catch (e) {
    noteRead("an invite", false, e);
    return { state: "unknown", invite: null };
  }
}

/** ⛔ THE SENTENCE FOR EACH STATE, in one place, so the funnel and the act
 *  cannot disagree about why somebody is not getting in. */
export const INVITE_SAYS: Record<InviteState, string> = {
  ok: "",
  unknown: "That invitation code is not one this platform issued. Check the link you were sent — the code is the part after the question mark.",
  revoked: "That invitation has been withdrawn. Whoever sent it can tell you whether there is another.",
  spent: "That invitation has been used as many times as it was made for. Whoever sent it can make another.",
};

/** every token, for whoever may see them. */
export async function roster(): Promise<Invite[]> {
  try {
    const rows = await sql<{ code: string; note: string; cap: string; used: string; made_at: string; revoked_at: string | null }>(
      `select code, note, cap::text as cap, used::text as used, made_at::text as made_at, revoked_at::text as revoked_at
         from invites order by made_at desc`);
    noteRead("the invites", true);
    return rows.map((r) => ({
      code: r.code, note: r.note, cap: Number(r.cap), used: Number(r.used),
      madeAt: Number(r.made_at), revokedAt: r.revoked_at === null ? null : Number(r.revoked_at),
    }));
  } catch (e) { noteRead("the invites", false, e); return []; }
}
