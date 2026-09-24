/* ─── ROUND 28 · L1 · WHAT A MEMBER SAYS THEY TAKE, AS A ROW ────────────────

   > # ⛔ **THE DECLARATION THAT LOOKED LIKE A RECORD WAS `localStorage`.**
   > *`lib/accept.ts:25` — `ACCEPT_KEY = "pantara.accept.v1"`, **one
   > browser-global key, not keyed by member**, so two members on one device
   > share one.* **Its own comment said it: "a preference, not a record."**
   > ⛔ **And `grep -rn "readAcceptance|defaultAcceptance" src/server/acts/`
   > returns ZERO — no server act could read it, and `postBrick` is a server
   > act.**

   ⛔ **THE FALLBACK WAS WORST FOR EXACTLY THE MEMBER THIS ROUND IS ABOUT.**
   *`accept.ts:29` derives the accepted kinds from `BRICKS.filter(b => b.holder
   === handle)` — **fixture** bricks — falling back to `["cash"]`.* **A
   brand-new member holds zero fixture bricks, so their only accepted kind was
   cash, for ever, whatever they clicked.**

   ⚑ **AND IT IS A DEFAULT, NOT A GATE.** *`accept.ts` already says so, and it
   is the only way a brand-new member posts anything but cash: the form offers
   all eight and pre-selects what they have declared.*          */
import { sql } from "./pg";
import { noteRead } from "./reached";
import { ASSET_LABEL, type AssetKind } from "../types";

/** ⛔ WHAT THIS MEMBER HAS DECLARED. Empty is a real answer and means cash. */
export async function acceptsOf(handle: string): Promise<AssetKind[]> {
  try {
    const rows = await sql<{ kind: string }>(
      `select a.kind from accepts a join members m on m.id = a.member_id
        where m.label = $1::text order by a.at asc`, [handle]);
    noteRead("what a member accepts", true);
    const live = rows.map((r) => r.kind).filter((k): k is AssetKind => k in ASSET_LABEL);
    /* ⛔ THE FALLBACK IS CASH AND IT IS STATED HERE RATHER THAN AT THREE CALL
       SITES. *A member who has declared nothing takes money, which is the one
       thing every member takes.* */
    return live.length ? live : (["cash"] as AssetKind[]);
  } catch (e) {
    noteRead("what a member accepts", false, e);
    return ["cash"] as AssetKind[];
  }
}
