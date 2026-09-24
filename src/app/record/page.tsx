import { pageMeta } from "@/lib/surfaces";
export const metadata = pageMeta("record");

/* ─── ROUND 21 · D4 · THE ROUTE THAT LEAKED ─────────────────────────────────

   ⛔ **THIS WAS SIX LINES AND IT WAS THE ONE ROUTE OF 36 THAT WAS NOT
   `force-dynamic`** — a statically-built `redirect(`/record/${ME}`)`, so every
   member who pressed *My Record* was sent to Ines's.

   ⚑ *Revision 1 of the brief called this file "the member's own record" and the
   mechanism was wrong; **the conclusion was right**, which is why it is worth
   writing down that the reasoning changed and the finding did not.*

   ✅ **DRIVEN BY `npm run viewer` BEFORE IT WAS FIXED:** *two contexts, signed
   in as two different members, both landed on `/record/ines`* —
   `⛔ both contexts landed on /record/ines — the viewer is not request-scoped`.
   **That is the cosmetic-versus-real distinction the row asks for: the rail
   already showed two different names.**                                     */
import { redirect } from "next/navigation";
import { youAre } from "@/lib/db/session";

export const dynamic = "force-dynamic";

export default async function MyRecord() {
  /* ⛔ THE VIEWER'S OWN RECORD. `ME` remains the fallback and not the answer —
     it is the record's protagonist, not this request's subject.
     ⚑ ROUND 26 · K4 · and the fallback is spelled in `db/session.ts`, which is
     the one file `npm run me` lets name it. */
  redirect(`/record/${await youAre()}`);
}
