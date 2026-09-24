/* ─── ROUND 30 · M3 · A REFUSAL, AS THE BROWSER READS IT ────────────────────

   ⛔ **FOUR CALL SITES READ `.error` INTO A STRING, AND A STRING CANNOT CARRY A
   WAY ON.** *That is the whole reason `href` was invisible even after the routes
   started sending it.*

   ⚑ **IT IMPORTS NOTHING.** *`"use client"` files import it, and a module a
   client file takes one symbol from is a module whose whole graph goes to the
   browser — which is how round 28 put PGlite in a page chunk.*          */

export interface Refusal {
  /** the act's own sentence, or the network's if the act never answered */
  says: string;
  /** ⛔ the screen that would make it pass (§G11) */
  href?: string;
}

/** ⛔ the label for a way on. *A path is not a control; a control says what it
 *  does.* **An href with no entry here still renders — as the path — so it is
 *  loud rather than silently dropped.** */
export const WAY_ON: Record<string, string> = {
  "/verify": "Prove your address",
};

export const wayOn = (href: string): string => WAY_ON[href] ?? href;

/** ⛔ reads a refused answer. *`fell` is what the surface says when the record
 *  could not be reached at all — every caller already had its own, and it stays
 *  theirs.* */
export async function refusalOf(r: Response | null, fell: string): Promise<Refusal> {
  if (!r) return { says: fell };
  const got = (await r.json().catch(() => ({}))) as Partial<Refusal> & { error?: string };
  const says = got.says ?? got.error;
  return { says: typeof says === "string" && says ? says : fell, href: typeof got.href === "string" ? got.href : undefined };
}
