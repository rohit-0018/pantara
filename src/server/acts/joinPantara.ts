"use server";
/* ─── ROUND 23 · G1 · “I am joining.” ───────────────────────────────────────

   ⛔ **THE ONE ACT WITH NO VIEWER, AND IT IS THE REASON RULE 2 HAS AN EDGE.**
   *Every other act reads the actor from the session; this is the act that
   creates the member a session can later name.* **It still takes no identity —
   its arguments are the eight answers, and the handle it mints is checked
   against `lib/handles.ts`, the same rule the field reads.**

   ⚑ **NO VIEWER: there is no session to read, because this is the act that
   creates the member one will later name.** *The handle it takes is the name
   being CLAIMED, not the identity of an actor — and `npm run acts` checks that
   this file reads no viewer at all rather than taking the comment's word.*

   ⚑ **THE SESSION IS NOT ITS JOB.** `src/lib/db/session.ts` mints the token and
   the route sets the cookie — *the act writes the member, and the thing that
   makes a viewer stays the one file that knows how.*

   ── ⛔ ROUND 25 · J3 · AND IT TAKES A CREDENTIAL NOW ────────────────────────

   **His words, and they are the specification:** *"Email and password and the
   email gets a one time code for verification of the email."*
   ⛔ **NEITHER IS OPTIONAL**, and the member, the credential and the first code
   are ONE transaction with a name of its own: *a member row with no credential
   is an invented member by this round's own definition, and joining must never
   make one of those.*
   ⚑ **THE PASSWORD IS HASHED BEFORE IT REACHES A STATEMENT** and the code is
   hashed too — `lib/db/secret.ts` carries why.                              */
import { tx } from "@/lib/db/pg";
import { hashSecret, mintCode, CODE_TTL_MS } from "@/lib/db/secret";
import { readEmail, readPassword } from "@/lib/credential";
import { deliverCode } from "@/lib/db/mail";
import { uuidv7 } from "@/lib/db/uuid";
import { readHandle } from "@/lib/handles";
import { toCapital, toConsent } from "@/lib/answers";
import { refreshMembers } from "@/lib/db/members";
import { MEMBER_BY_HANDLE } from "@/lib/seed";
import { DOMAINS } from "@/lib/taxonomy";
import { did, refused, type Did } from "./_shape";
import { inviteOnly, inviteState, INVITE_SAYS } from "@/lib/db/invites";

export async function joinPantara(answers: {
  handle: string; email?: unknown; password?: unknown;
  kind?: unknown; picked?: unknown; capital?: unknown;
  consent?: { record?: string; card?: string; contact?: string };
  /* ⛔ ROUND 27 · K5 · THE TOKEN IN THE LINK HE FORWARDED. *Optional in the
     signature and required by `inviteOnly()`, which is his switch.* */
  invite?: unknown;
}): Promise<Did> {
  const handle = String(answers.handle ?? "").trim().toLowerCase();
  const shape = readHandle(handle);
  if (!shape.ok) return refused(shape.why);
  if (MEMBER_BY_HANDLE[handle]) return refused("Taken by a member who is already here — try another.", "not-yours");

  /* ⛔ ROUND 25 · J3 · AND NEITHER OF THESE IS OPTIONAL. *`lib/credential.ts`
     holds both rules so the FIELD and the ACT read the same one — `E1` paid for
     a handle checked in two places that disagreed about a hyphen.* */
  const email = String(answers.email ?? "").trim().toLowerCase();
  const password = String(answers.password ?? "");
  const mail = readEmail(email);
  if (!mail.ok) return refused(mail.why);
  const pass = readPassword(password);
  if (!pass.ok) return refused(pass.why);

  const kind = answers.kind === "organisation" ? "organisation" : answers.kind === "person" ? "person" : null;
  const picked = Array.isArray(answers.picked)
    ? (answers.picked as unknown[]).map(String).filter((d) => DOMAINS.some((x) => x.id === d))
    : [];
  const capital = toCapital(typeof answers.capital === "string" ? answers.capital : null);
  const consent = toConsent(answers.consent ?? {});

  /* ─── ⛔ ROUND 27 · K5 · THE DOOR ────────────────────────────────────────
     **"The join and sign-in endpoints are public with no cap, no token and no
     invite check. The only thing limiting account creation is that mail is not
     configured — which stops being true the moment he sets the two mail
     variables."**
     ⚑ **THE TOKEN IS SPENT WHETHER OR NOT THE LOCK IS ON**, because the row
     asks for "the 1000" to be a number the product KNOWS, and a counter that
     only starts when a flag flips knows nothing about the accounts made before
     it. *`inviteOnly()` decides whether a join may proceed WITHOUT one.* */
  const token = String(answers.invite ?? "").trim().toLowerCase();
  const inv = token ? await inviteState(token) : { state: "unknown" as const, invite: null };
  if (inviteOnly() && inv.state !== "ok") {
    return refused(
      token
        ? INVITE_SAYS[inv.state]
        : "Pantara is open by invitation at the moment. The link you were sent carries a code; this one does not.",
      "not-yours");
  }

  const at = Date.now();
  const id = uuidv7(at);
  const code = mintCode();
  try {
    /* ⛔ ONE TRANSACTION WITH A NAME OF ITS OWN: the member, the credential and
       the first code, or none of them. *A member row with no credential is an
       INVENTED member by this round's own definition — the absence of a
       credential row IS the boundary — so joining must never make one.* */
    await tx(async (q) => {
      await q(
        `insert into members (id, label, kind, domains, capital, consent, joined_at)
         values ($1,$2,$3,$4,$5,$6,$7)`,
        [id, handle, kind, JSON.stringify(picked), capital, JSON.stringify(consent), at]);
      await q(
        `insert into credentials (member_id, email, password_hash, created_at)
         values ($1::uuid, $2::text, $3::text, $4::bigint)`,
        [id, email, hashSecret(password), at]);
      await q(
              /* ⛔ ROUND 27 · K1 · THE PURPOSE IS NAMED RATHER THAN DEFAULTED. *`email_codes`
         now holds two kinds of secret, and a code without a discriminator is an
         authentication bypass — a reset code would verify an address nobody
         proved, and a verify code would set a password.* **The column defaults
         to `verify`; naming it here is what stops the default being
         load-bearing.** */
      `insert into email_codes (id, member_id, code_hash, expires_at, created_at, purpose)
         values ($1::uuid, $2::uuid, $3::text, $4::bigint, $5::bigint, 'verify')`,
        [uuidv7(at + 1), id, hashSecret(code), at + CODE_TTL_MS, at]);
      /* ⛔ AND THE TOKEN IS SPENT IN THE SAME TRANSACTION AS THE MEMBER. *A
         counter incremented afterwards is a counter that drifts every time a
         join half-fails — and the `where used < cap` is the guard, not the
         read above it, because two joins on one token can race.* */
      if (inv.state === "ok" && inv.invite) {
        const spent = await q<{ code: string }>(
          `update invites set used = used + 1
            where code = $1::text and revoked_at is null and used < cap
            returning code`, [inv.invite.code]);
        if (!spent.length) throw new Error("the invitation was spent while this join was in flight");
        await q(`insert into invite_used (member_id, code, at) values ($1::uuid, $2::text, $3::bigint)`,
          [id, inv.invite.code, at]);
      }
    });
  } catch (e) {
    console.error("[pantara] joinPantara refused:", e);
    /* ⛔ ONE SENTENCE FOR BOTH COLLISIONS. *A handle that is taken and an address
       that is already here are two different facts, and saying which is an
       account-enumeration hole on the one screen a stranger can reach.* */
    return refused("That handle or that address is already here — try another.", "not-yours");
  }
  /* the next read sees them — `hydrate()` caches per process */
  refreshMembers();
  /* ─── ⛔ ROUND 30 · M3 · WHAT THE MAIL LAYER SAID, NOT WHAT THIS ACT HOPED ──
     > # ⛔ **THIS AWAITED `deliverCode` WITHOUT BINDING THE RESULT AND THEN ASSERTED "A six-digit code is on its way".**
     > *Both branches of `lib/db/mail.ts` are honest and neither reached the
     > member: outside production an absent provider returns `ok:true` saying the
     > code **"was written to the server log rather than sent"**, and in
     > production it returns `ok:false` saying it **could not be sent at all**.*
     > **The member was told delivery either way — including the one case where
     > nothing left the building.**
     ⚑ **THE SENTENCE IS THE MAIL LAYER'S NOW.** *It already reads well in both
     states and it is the layer that knows; an act that paraphrases a layer it
     called is an act that will disagree with it.* */
  const sent = await deliverCode(email, code);
  /* ⛔ ROUND 30 · M3 · AND THE HREF CARRIES WHETHER THE CODE WENT — AS A FLAG,
     NEVER AS THE SENTENCE. *`/verify` computed its own note from
     `mailConfigured()` alone, so a send that FAILED with a provider present
     landed the member on a screen that said nothing at all: the act knew and
     nothing carried it across the navigation.*
     ⚑ **A flag and not prose, because prose in a query string is prose the
     product did not write** — `/verify/page.tsx` owns the words, which is where
     `VOICE.md` can see them. */
  return did(`@${handle} exists. ${sent.says}`,
    `members[${handle}]`, { handle, id, sent: sent.ok }, sent.ok ? `/verify` : `/verify?sent=0`);
}
