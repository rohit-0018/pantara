"use client";
import * as React from "react";
import { StateMark } from "./prim";
import type { BrickState } from "@/lib/types";

/* ⛔ ROUND THREE R3-14 · NOTHING AN ACT DID REACHED ANYTHING.
   Measured immediately after confirming "Declare done", on the same rendered
   page: the topbar's "27 open", the rail badge, the inbox badge, the band
   heading's count, the card count, £418k, £376k AND THE CARD'S OWN StateMark
   were every one of them unchanged. The card said "Both ticked" and "declared
   — waiting on their tick" forty pixels apart, and `did` was a `useState` in
   one component — that was the entire consequence.

   The card's own state is the first thing that has to move, because it is the
   thing the reader is looking at when they press the button. It moves now.

   ⛔ AND ONLY WHERE AN ACT ACTUALLY CHANGES IT, which is the more interesting
   half: five of the thirteen acts change the state — hand back, declare done,
   withdraw, tick, raise a dispute — and the other eight write a row and leave
   the job exactly where it was. Chasing somebody is not a state. Extending a
   deadline is not a state. A product that flashed a change after every press
   would be teaching the opposite of what it means.

   ⛔ AT REST this renders the served state, unchanged, with no JavaScript. */

export function JobState({ code, state, size }: { code: string; state: BrickState; size?: "sm" | "md" }) {
  const [now, setNow] = React.useState<BrickState>(state);

  React.useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ code: string; state: BrickState }>).detail;
      if (d?.code === code && d.state) setNow(d.state);
    };
    window.addEventListener("pantara:job", on);
    return () => window.removeEventListener("pantara:job", on);
  }, [code]);

  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
      <StateMark state={now} size={size} />
      {now !== state && (
        <span className="fig" style={{ fontSize: 10, color: "var(--color-ink-3)", whiteSpace: "nowrap" }}>
          was {state}
        </span>
      )}
    </span>
  );
}
