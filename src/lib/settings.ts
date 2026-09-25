/* ─── ROUND 38 · N5 · WHAT THIS INSTALL IS MISSING, WHERE A MEMBER IS NOT ───

   > # ⛔ **THE ROW'S END IS TWO SENTENCES AND THE SECOND ONE IS THIS FILE.**
   > *"Nothing a member can see carries … the name of an environment variable.*
   > ***The person who can actually fix it still gets every one of those,
   > somewhere a member is not."*** **Three surfaces printed four variable
   > names at every member on the platform** — `/invites`, `/help` and the money
   > panel — *and every one of those sentences was written for him.*

   ⛔ **SO THE NAMES MOVE RATHER THAN DISAPPEAR, AND THIS IS THEIR READER.**
   *Deleting them would make the product quieter and leave the founder with no
   way to learn which of eight variables is the one that is not set — which is
   the `ROUND-23` fault in another coat: a swallowed error is not a quiet
   error.*

   ⛑ **EVERY NAME IS IMPORTED, NEVER RETYPED.** *`ROUND-30`'s rule — a fact with
   two homes disagrees with itself — and a settings page listing
   `PANTARA_PAYOUT_URL` as a string would go stale the day somebody renames the
   const. **A rename is a compiler error here, not a wrong page.***

   ⚑ **AND IT REPORTS SET-OR-NOT, NEVER THE VALUE.** *`CLAUDE.md`: the builder
   reads no key. This file cannot leak one because it never looks at one —
   `!!process.env[v]` and nothing else.*                                    */
import { INVITE_ONLY } from "./db/invites";
import { MAIL_URL, MAIL_KEY } from "./db/mail";
import { MODEL_URL, MODEL_KEY } from "./cut/provider";
import { PAYOUT_URL, PAYOUT_KEY } from "./money/payout";
import { SUPPORT_ADDRESS } from "./promises-contact";

export interface Setting {
  /** the variable's name, imported from the module that reads it */
  name: string;
  /** what a member gets when it is set — never what it is for internally */
  turnsOn: string;
  /** what members see today because it is not */
  without: string;
  set: boolean;
}

/** ⛔ THE STORE'S OWN TWO ARE NOT HERE, DELIBERATELY. *`PANTARA_DATABASE_URL`
 *  and `PANTARA_DB_DIR` are answered by `/api/health`, which says whether the
 *  store is reachable — a better answer than whether a string is present, and
 *  it already exists.* **Two answers to one question is how they disagree.** */
export function settings(): Setting[] {
  const rows: Omit<Setting, "set">[] = [
    { name: MAIL_URL, turnsOn: "The one-time code at the door actually leaves the building.", without: "The code is shown on screen instead, and the door says so." },
    { name: MAIL_KEY, turnsOn: "The credential the mail partner checks.", without: "Same as above — both halves are needed before anything is sent." },
    { name: SUPPORT_ADDRESS, turnsOn: "Help reaches a person who answers.", without: "Help says plainly that nothing on the page can reach anybody." },
    { name: PAYOUT_URL, turnsOn: "Money can leave — a destination can be proved and paid.", without: "Every money surface refuses before a member is misled, including before they take paid work." },
    { name: PAYOUT_KEY, turnsOn: "The credential the payments partner checks.", without: "Same as above — both halves are needed before anything is proved." },
    { name: MODEL_URL, turnsOn: "The Studio's cutter runs against a real model.", without: "A cut is refused by name rather than invented." },
    { name: MODEL_KEY, turnsOn: "The credential that model checks.", without: "Same as above." },
    { name: INVITE_ONLY, turnsOn: "Set to 1, a token is required to join at all.", without: "Anybody who reaches the funnel can make an account, invited or not." },
  ];
  return rows.map((r) => ({ ...r, set: !!process.env[r.name] }));
}

/** how many of them are waiting on him. */
export const unset = (s: Setting[]) => s.filter((r) => !r.set).length;
