"use server";
/* ─── ROUND 25 · J5 · THE ROW IS DELETED, NOT THE COOKIE ───────────────────

   ⛔ **`BRIEF-25` J5: "pressing Log out ends the session."** *It was a plain
   link to the front page — the cookie stayed, the row stayed, and anything
   holding a copy of that token stayed signed in.*

   > ⛔ **AND THE ARGUMENT WAS ALREADY WRITTEN, IN THE FUNCTION NOBODY CALLED.**
   > *`lib/db/session.ts` `close(token)`: "a cookie-only sign-out leaves a live
   > credential on whatever copied it — which is the whole reason this is a
   > table and not a JWT."* **Round 22 wrote it and round 25 is the first caller.**

   ⚑ **IT IS NOT IN `src/server/acts/`, AND THAT IS THE RULE RATHER THAN AN
   EXEMPTION.** *An act READS the viewer — rule 2 — and this is the thing that
   UNMAKES one; `src/lib/db/session.ts` is the one file that owns making and
   unmaking a viewer, and `npm run acts` names it as the spine's other half.*
   **So this is the caller, four lines, the same shape as `/api/join`'s route.** */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { close, COOKIE } from "@/lib/db/session";

export async function logOut(): Promise<void> {
  const jar = await cookies();
  /* ⛔ THE ROW FIRST. *If clearing the cookie came first and the delete threw,
     the member would be signed out of this browser and signed in everywhere a
     copy of the token had reached.* */
  await close(jar.get(COOKIE)?.value);
  jar.delete(COOKIE);
  redirect("/welcome");
}
