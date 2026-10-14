/* ─── ROUND 27 · K1 · THE LIMIT, AND IT IS ONE FUNCTION ─────────────────────

   > # ⛔ **THE BRIEF'S OWN SENTENCE: "a reset path is the cheapest account-takeover surface on a product holding money."**
   > *And `K5` says the same thing about the other three doors.* **So the
   > limiter lands here, in `K1`, shaped for all of them** — `K5` adds callers
   > and a token, not a mechanism.

   ⛔ **IT COUNTS ROWS IN A WINDOW AND THAT IS THE WHOLE OF IT.** *A token bucket
   in memory is faster and is wrong here for two reasons this repo has already
   paid for: it is per PROCESS — `lib/db/members.ts` names that cost in its own
   header — and it is lost on every deploy, which is exactly when a limit
   matters most.* **A row per attempt and a `where` clause is the same shape as
   `sessions` and `email_codes`, and it survives a restart.**

   ⛔ **TWO SUBJECTS, NOT ONE, AND THE STRICTER ANSWER WINS.** *Per ADDRESS stops
   somebody grinding one account; per SOURCE stops somebody opening a thousand.*
   **A limiter that only knows one of those is a limiter with a door beside it.**

   ⚑ **THE ADDRESS IS HASHED BEFORE IT IS STORED.** *An address typed at a reset
   door is a fact about a person who may not have an account here at all, and a
   table of them is a list of who tried.* **A plain SHA-256 of the lowered
   string: enough to count by, useless to read back, and it is not a password so
   it does not want `scrypt`'s cost.**

   ⛔ **AND IT FAILS OPEN, DELIBERATELY, WITH THE REASON WRITTEN DOWN.** *If the
   database cannot be reached, `reached.ts` has already ruled what the product
   does: it says so rather than serving a 500.* **A limiter that refuses every
   request when its own table is unreadable turns one outage into a total
   one** — and the thing it protects, the credential check, is itself a database
   read that will fail on the next line anyway. *`noteRead` records it, so the
   fallback is visible rather than silent.*                                  */
import { createHash } from "node:crypto";
import { sql } from "./pg";
import { uuidv7 } from "./uuid";
import { noteRead } from "./reached";
import { now } from "../clock";

/** ⛔ EVERY DOOR THAT IS PUBLIC. `K5` adds its callers to this union, not a
 *  second mechanism. */
export type Gate = "join" | "signin" | "forgot" | "reset" | "code";

/** ⛔ THE CAPS, IN ONE PLACE, EACH WITH THE ARGUMENT FOR ITS NUMBER.
 *  *A limit typed at its call site is a limit nobody can compare against the
 *  one beside it.* */
export const CAPS: Record<Gate, { address: number; source: number; windowMs: number; why: string }> = {
  /* a person who has forgotten a password tries two or three times and then goes
     and finds the email. Five in fifteen minutes is generous for that and
     useless for grinding. */
  forgot: { address: 5, source: 20, windowMs: 15 * 60_000, why: "asking for a reset code" },
  /* the code is six digits: a million values, and this makes a blind guess cost
     more than it is worth while leaving room for a mistyped one. */
  reset:  { address: 8, source: 30, windowMs: 15 * 60_000, why: "trying a reset code" },
  signin: { address: 10, source: 40, windowMs: 15 * 60_000, why: "signing in" },
  /* ⛔ THE ONE THAT MATTERS ON A FORWARDABLE LINK. *A thousand beta members is
     a thousand joins in total, not a thousand from one machine in an hour.* */
  join:   { address: 3, source: 10, windowMs: 60 * 60_000, why: "making an account" },
  code:   { address: 5, source: 20, windowMs: 15 * 60_000, why: "asking for another code" },
};

/** ⛔ NOT REVERSIBLE, AND NOT A PASSWORD. See the header. */
export function subjectOf(s: string): string {
  return createHash("sha256").update(String(s ?? "").trim().toLowerCase()).digest("hex");
}

export interface Verdict {
  ok: boolean;
  /** what a refusal says out loud — it names what happened and what to do. */
  says: string;
  /** seconds until the window clears, for a refusal that can be precise. */
  after: number;
}

/** ⛔ RECORD THE ATTEMPT AND SAY WHETHER IT IS ONE TOO MANY.
 *
 *  ⚑ **IT WRITES FIRST AND THEN COUNTS**, so the request being judged is inside
 *  its own window. *Counting first and writing after leaves a race in which two
 *  simultaneous requests each see the other's absence.*
 *
 *  @param gate    which door
 *  @param address what was typed — hashed here, never stored in the clear
 *  @param source  where it came from, already a string (an IP, a forwarded-for)
 */
export async function within(gate: Gate, address: string, source: string): Promise<Verdict> {
  const cap = CAPS[gate];
  /* ⛔ ROUND 30 · M1 · A WINDOW THAT SLIDES. *Every attempt was stamped with
     the fixture pin and counted against `NOW - windowMs`, so the test was always
     true and **every cap was a LIFETIME cap** — three joins per address ever,
     and an office, a VPN or a mobile network is one source.* */
  const at = now();
  const from = at - cap.windowMs;
  const who = subjectOf(address);
  const where = subjectOf(source);

  try {
    await sql(
      `insert into attempts (id, gate, subject, at) values ($1::uuid,$2::text,$3::text,$4::bigint), ($5::uuid,$2::text,$6::text,$4::bigint)`,
      [uuidv7(at), gate, `a:${who}`, at, uuidv7(at + 1), `s:${where}`]);

    const rows = await sql<{ subject: string; n: string }>(
      `select subject, count(*)::text as n from attempts
        where gate = $1::text and at > $2::bigint and subject = any($3::text[])
        group by subject`, [gate, from, [`a:${who}`, `s:${where}`]]);

    const n = (k: string) => Number(rows.find((r) => r.subject === k)?.n ?? 0);
    const byAddress = n(`a:${who}`), bySource = n(`s:${where}`);
    noteRead("the rate limit", true);

    if (byAddress <= cap.address && bySource <= cap.source) return { ok: true, says: "", after: 0 };

    const mins = Math.ceil(cap.windowMs / 60_000);
    /* ⛔ THE REFUSAL SAYS WHAT HAPPENED AND WHAT TO DO, and says NOTHING about
       whether the address exists — which is the whole rule on this door. */
    return {
      ok: false,
      after: Math.ceil(cap.windowMs / 1000),
      says: byAddress > cap.address
        ? `That is ${cap.address} attempts at ${cap.why} in ${mins} minutes. Wait ${mins} minutes and try again — nothing is wrong with the account, and nothing here says whether there is one.`
        : `Too many attempts at ${cap.why} from here in ${mins} minutes. Wait ${mins} minutes and try again.`,
    };
  } catch (e) {
    /* ⛔ FAILS OPEN, AND SAYS SO. The header carries the argument. */
    noteRead("the rate limit", false, e);
    return { ok: true, says: "", after: 0 };
  }
}

/** ⛔ WHERE A REQUEST CAME FROM, AND IT IS HONEST ABOUT NOT KNOWING.
 *  *Behind a proxy the socket address is the proxy's; `x-forwarded-for`'s first
 *  entry is the client's and is trivially forged by the client itself.*
 *  **So it is a best effort with a named fallback, and the per-ADDRESS cap is
 *  the one that does not depend on it.** */
export function sourceOf(req: Request): string {
  const h = req.headers;
  const fwd = (h.get("x-forwarded-for") ?? "").split(",")[0].trim();
  return fwd || h.get("x-real-ip") || h.get("cf-connecting-ip") || "unknown-source";
}
