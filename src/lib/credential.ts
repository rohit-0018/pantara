/* ─── ROUND 25 · J3 · WHAT AN EMAIL AND A PASSWORD HAVE TO BE ───────────────

   ⛔ **ONE HOME, BECAUSE `E1` PAID FOR TWO.** *Round 22's door checked a handle
   in the field and again in the act, and the two rules disagreed about a
   hyphen — so a name the field accepted the act refused, on the one screen a
   stranger meets.* **`lib/handles.ts` is that rule's one home and this is the
   credential's.**

   ⚑ **AND BOTH REFUSALS SAY WHAT WOULD MAKE THEM PASS** — `geo`'s `G11`, which
   left its module in round 24 and is now simply how this product refuses.   */

export type Read = { ok: true } | { ok: false; why: string };

/* ⛔ NOT A FULL RFC 5322 PARSE, AND SAYING SO IS THE POINT. *The only address
   that matters is one a code can reach, and the code arriving is the real
   check — which is the whole reason `J3` asks for one.* **So this catches a
   typo and nothing more.** */
export function readEmail(email: string): Read {
  const e = email.trim();
  if (!e) return { ok: false, why: "An email address, so the code has somewhere to go." };
  if (e.length > 254) return { ok: false, why: "That is longer than an address can be — 254 characters is the limit." };
  if (!/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(e)) {
    return { ok: false, why: "That does not look like an address. It needs a name, an @, and a domain with a dot in it." };
  }
  return { ok: true };
}

/* ⛔ LENGTH AND NOTHING ELSE, AND THAT IS A DECISION. *A rule demanding a
   capital, a digit and a symbol produces `Password1!` — the most common
   password in every breach corpus that has a rule like it.* **Twelve
   characters of anything beats eight of theatre**, and the refusal says so
   rather than listing classes. */
export const MIN_PASSWORD = 12;

export function readPassword(password: string): Read {
  const p = String(password ?? "");
  if (!p) return { ok: false, why: "A password. Nothing else gets you back in." };
  if (p.length < MIN_PASSWORD) {
    return { ok: false, why: `${MIN_PASSWORD} characters at least — length is what makes a password hard, not punctuation. A short sentence is a good one.` };
  }
  if (p.length > 200) return { ok: false, why: "Under 200 characters." };
  return { ok: true };
}
