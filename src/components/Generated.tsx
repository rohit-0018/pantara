import { Panel, Label, Btn } from "./prim";
import { ME } from "@/lib/seed";
import { MEMBER_BY_HANDLE } from "@/lib/seed";
import { viewer } from "@/lib/db/session";
import { JOINED } from "@/lib/joined";
import { STATE_HUE } from "@/lib/palette";

/* ─── ROUND 22 · E5 · WHOSE LIFE THIS PAGE IS SHOWING ───────────────────────

   ⛔ **`E5`'s CHECKER FOUND THE OPPOSITE OF WHAT IT EXPECTED.** *It walks every
   place in the rail as a member created minutes ago with no rows at all, and
   asserts that nothing "renders a blank, a zero pretending to be a measurement,
   or a figure computed from nothing".* **Nothing did. `/work` showed 46 non-zero
   figures to a member with no work** — *because the record is generated around
   ONE protagonist and every one of those figures is `ines`'s.*

   ⛔ **THAT IS WORSE THAN A ZERO, AND THE ROUND CANNOT FIX IT HERE.** `D4` named
   the boundary in round 21 and it has not moved: *"generating a second life for
   a second member is not a session change."* **What this round CAN do is what
   `D4` did on `/enter` — say it on the screen, before the reader draws the
   wrong conclusion.**

   ⚑ **AND IT IS THE "WHAT WOULD UNLOCK IT" HALF THAT MAKES IT `E5`'s AND NOT A
   DISCLAIMER:** the sentence names what puts a member's own rows here, and the
   control goes to the place that does it. *`HouseGate.tsx` is the same idea one
   tier over — "a paywall that will not say how much is behind it is asking to
   be trusted on exactly the point it is being paid for".*                   */
export async function Generated({ what, does }: { what: string; does: string }) {
  const who = await viewer();
  /* the protagonist sees their own life and needs no sentence about it */
  if (!who || who.handle === ME) return null;
  const mine = JOINED.has(who.handle);
  const name = MEMBER_BY_HANDLE[ME]?.name ?? ME;

  return (
    <Panel hue={STATE_HUE.delivered}>
      <div style={{ display: "grid", gap: 9 }}>
        <Label tone="var(--color-delivered-deep)">This is {name}&rsquo;s {what}, not yours</Label>
        <span style={{ fontSize: 13, lineHeight: 1.55, color: "var(--room-ink-2)" }}>
          {mine
            ? <>You joined minutes ago and have no rows yet, so there is nothing of yours to draw here.{" "}
               The figures below belong to the member this record was written around.</>
            : <>The record was written around one member, and this page reads it. The figures below are theirs.</>}
          {" "}<b style={{ fontWeight: 700 }}>Yours appear here the moment you {does}.</b>
        </span>
        <span style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Btn href="/market" size="sm" tone="solid">Find work</Btn>
          <Btn href={`/record/${who.handle}`} size="sm">Your record</Btn>
        </span>
      </div>
    </Panel>
  );
}
