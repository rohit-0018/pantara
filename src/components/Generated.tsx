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
/* ─── ROUND 26 · K1 · AND THE SENTENCE HAS TO MOVE WHEN THE PAGE DOES ───────

   > # ⛔ **A REFUSAL GOES STALE EXACTLY THE WAY A CLAIM DOES, AND NOTHING FINDS IT, BECAUSE EVERYTHING ABOUT IT READS AS RIGOUR.** *`ROUND-15`'s eleventh and sharpest.*
   > **`K1` moved the Studio's plan limit, its refusals, its acceptance defaults
   > and its frozen sum onto the viewer — and the panel above them went on
   > saying "The figures below belong to the member this record was written
   > around".** *Driven: it says that over "Running 0 of 1 blocks", which is the
   > reader's own allowance and reads zero because they have done nothing.*

   ⚑ **`yours` NAMES THE HALF THAT IS THE READER'S, and the two callers this row
   does not own — `/` and `/inbox`, which are `K4` and `K3` — pass nothing and
   keep today's sentence word for word.** *A prop with a default is how a
   correction reaches one surface without silently rewording two others.*     */
export async function Generated({ what, does, yours }: { what: string; does: string; yours?: string }) {
  const who = await viewer();
  /* the protagonist sees their own life and needs no sentence about it */
  if (!who || who.handle === ME) return null;
  const mine = JOINED.has(who.handle);
  const name = MEMBER_BY_HANDLE[ME]?.name ?? ME;

  return (
    <Panel hue={STATE_HUE.delivered}>
      <div style={{ display: "grid", gap: 9 }}>
        {/* ⛔ ROUND 26 · K1 · THE HEADING MOVES WITH THE SENTENCE. *"This is
            Ines's studio, not yours" over controls that are the reader's own is
            the same stale refusal one line up, in the size a reader actually
            reads.* */}
        <Label tone="var(--color-delivered-deep)">
          {yours ? <>Part of this {what} is {name}&rsquo;s record, not yours</> : <>This is {name}&rsquo;s {what}, not yours</>}
        </Label>
        <span style={{ fontSize: 13, lineHeight: 1.55, color: "var(--room-ink-2)" }}>
          {yours
            ? <>{yours} are already yours, and read as they do because you have done nothing yet.{" "}
               What is {name}&rsquo;s is the record underneath — the work on it, the people on it and the
               prices it was priced from.</>
            : mine
            ? <>You joined minutes ago and have no rows yet, so there is nothing of yours to draw here.{" "}
               The figures below belong to the member this record was written around.</>
            : <>The record was written around one member, and this page reads it. The figures below are theirs.</>}
          {/* ⛔ ROUND 26 · K3 · `does` COMPLETES A SENTENCE AND ONE CALLER'S DID
              NOT. *The Inbox passed "somebody writes to you" into "the moment
              you {does}", which served "Yours appear here the moment you
              somebody writes to you." to every member who opened the tab.*
              **The subject moves into the prop, so a caller whose event has
              its own subject can say so.** */}
          {" "}<b style={{ fontWeight: 700 }}>Yours appear here the moment {does}.</b>
        </span>
        <span style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Btn href="/market" size="sm" tone="solid">Find work</Btn>
          <Btn href={`/record/${who.handle}`} size="sm">Your record</Btn>
        </span>
      </div>
    </Panel>
  );
}
