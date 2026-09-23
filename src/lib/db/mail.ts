/* ─── ROUND 25 · J3 · SENDING THE CODE, AND WHAT HAPPENS WITH NO PROVIDER ───

   ⛔ **`BRIEF-25` J3: "Where sending mail needs a provider, the code reads an
   ENVIRONMENT VARIABLE and the brief says which — the founder puts the value in
   place."** **The variables are `PANTARA_MAIL_URL` and `PANTARA_MAIL_KEY`.**
   *No secret is committed and the builder reads no key: this file names them and
   posts to whatever is there.*

   > # ⛔ **AND WITH NO PROVIDER IT DOES NOT QUIETLY PRINT THE CODE WHERE ANYBODY CAN USE IT.**
   > *The obvious shortcut is to render the code on screen when mail is not
   > configured — and that is a backdoor that ships the first time somebody
   > deploys before setting the variable.*
   > ⛔ **SO THE BEHAVIOUR DEPENDS ON THE MODE, AND BOTH HALVES ARE HONEST:**
   > · **not production** — the code goes to the server log and the door SAYS it
   >   went to the log, so a local install works and nobody is fooled.
   > · **production** — nothing is sent and the act REFUSES, by name, saying the
   >   address cannot be reached. *A product that cannot verify an address must
   >   not pretend it did.*

   > ⛔ **AND IT DOES NOT REPORT INTO `lib/db/reached.ts`, WHICH IS WHERE IT WAS
   > FIRST WRITTEN AND WHERE IT WAS WRONG.** *That ledger answers one question —
   > "is what is on this page the database or the generated record" — and a
   > missing mail provider is not an answer to it.* **With it in there, every
   > one of the 37 routes carried a strip reading "reading the generated
   > record", which was false on all of them.** *`npm run at-rest` found it on
   > 66 routes in one run.*
   > ⚑ **THE SENTENCE BELONGS WHERE A MEMBER IS ASKING FOR A CODE**, which is
   > the door and `/verify`, and both already carry it from `says`. */

export const MAIL_URL = "PANTARA_MAIL_URL";
export const MAIL_KEY = "PANTARA_MAIL_KEY";

export function mailConfigured(): boolean {
  return !!process.env[MAIL_URL] && !!process.env[MAIL_KEY];
}

/** whether the product is in the mode that ships. */
export const shipping = () => process.env.NODE_ENV === "production";

export interface Delivered { ok: boolean; says: string }

export async function deliverCode(email: string, code: string): Promise<Delivered> {
  if (!mailConfigured()) {
    if (shipping()) {
      return { ok: false, says: "No mail provider is configured, so the code could not be sent. Nothing was delivered to that address." };
    }
    /* ⛔ THE LOG AND A FILE, AND THE DOOR SAYS SO. *Not the screen: a code on
       the screen is a code anybody at that screen can use, and this branch
       exists for a local install and not for a member.*
       ⚑ **THE FILE IS WHAT LETS A GATE DRIVE THE WHOLE JOURNEY** — join, read
       the code, verify, act — as a real member through the real door, which is
       the only way `J3` can be driven at all once invented members cannot sign
       in. *It is written under `.data/`, which is gitignored, and this branch
       cannot run in the mode that ships: the one above it returns first.* */
    console.log(`[pantara] no mail provider — the code for ${email} is ${code}`);
    try {
      const { writeFileSync, mkdirSync } = await import("node:fs");
      mkdirSync(".data", { recursive: true });
      writeFileSync(".data/last-code.json", JSON.stringify({ email, code, at: Date.now() }));
    } catch { /* a read-only install still gets the log line */ }
    return { ok: true, says: `No mail provider is configured, so the code was written to the server log rather than sent to ${email}.` };
  }
  try {
    const r = await fetch(String(process.env[MAIL_URL]), {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${process.env[MAIL_KEY]}` },
      body: JSON.stringify({ to: email, subject: "Your Pantara code", text: `${code} — it is good for ten minutes and once.` }),
    });
    return r.ok
      ? { ok: true, says: `A six-digit code is on its way to ${email}.` }
      : { ok: false, says: "The mail provider refused it, so nothing was sent to that address." };
  } catch {
    return { ok: false, says: "The mail provider could not be reached, so nothing was sent to that address." };
  }
}
