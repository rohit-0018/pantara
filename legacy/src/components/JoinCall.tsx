"use client";
import * as React from "react";
import { Btn } from "./prim";
import { CallRoom } from "./CallRoom";

/* ─── ROUND ELEVEN · N2 · JOIN OPENS THE ROOM ─────────────────────────────────

   ⛔ THE PRODUCT'S OWN GUARD CAUGHT THIS, IN MY OWN NEW PAGE, WITHIN A MINUTE:
   *"Btn 'Join' has no href, no onClick and is not a submit — it renders as a
   control that does nothing."* Walk rule 13, in the console, on the first
   render of a surface built to fix a missing destination. **A page added to
   answer "this object cannot be opened" must not ship a button that opens
   nothing.**

   `CallRoom` is this product's call surface and it already exists — the
   Workroom renders it. Joining puts you in it. Nothing is simulated that the
   product does not already have.

   ⚑ IT IS A CLIENT ISLAND AND THE PAGE STAYS A SERVER COMPONENT. The room is
   the only part that needs state; making the whole page client to hold one
   boolean would put a call's private data through a different rendering path
   for no gain. */
export function JoinCall(props: React.ComponentProps<typeof CallRoom>) {
  const [inRoom, setInRoom] = React.useState(false);
  if (inRoom) return <CallRoom {...props} />;
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
      <Btn tone="brand" onClick={() => setInRoom(true)}>Join</Btn>
      {/* ⛔ ROUND 14 · S3 · the second sentence is the panel directly below
          this line, which is headed "The Clerk on this call" and reads "Decided
          before you join. It cannot be started once the call has." Two
          sentences about recording, forty pixels apart, on a page of 125
          words. */}
      <span style={{ fontSize: 13, color: "var(--room-ink-2)" }}>
        Opens the room on this page.
      </span>
    </div>
  );
}
