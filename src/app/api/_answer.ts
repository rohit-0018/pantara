/* ─── ROUND 30 · M3 · THE ONE PLACE A ROUTE ANSWERS A REFUSAL ───────────────

   ⛔ **SEVEN ROUTES SPELLED THIS OUT THEMSELVES AND ALL SEVEN DROPPED THE SAME
   FIELD.** *`refused()` grew an `href` so a refusal could carry the screen that
   fixes it — and `{ error: out.says }` threw it away in every route, so the act
   named the fix and the member never saw it.*

   ⚑ **`error` IS KEPT AND IS STILL THE FIRST KEY.** *Five client call sites read
   `.error`; renaming it would be a second edit doing nothing.* **`says` is the
   same string under the act's own name, `href` is the way on, and `why` is the
   kind — so a caller can answer without reading English (`G2`).**

   ⛔ *This is not an act. It constructs no statement and writes nothing — it is
   the response shape, and `src/server/acts/_shape.ts` is its type.*         */
import { NextResponse } from "next/server";
import { statusOf, type Did } from "@/server/acts/_shape";

export const no = (out: Did) =>
  NextResponse.json(
    { error: out.says, says: out.says, why: out.why, href: out.href },
    { status: statusOf(out.why) },
  );
