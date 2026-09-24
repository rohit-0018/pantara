"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { Btn } from "./prim";
import { openARoom } from "@/server/acts/openARoom";

/* ─── ROUND 28 · L2 · THE TWO FIELDS THAT WERE NOT WIRED TO ANYTHING ────────

   ⛔ **`societies/page.tsx` HELD TWO UNCONTROLLED `<input>`s AND AN `ActBtn`
   WITH `records=` AND NO `act`.** *Two boxes a member could type into and a
   control that declared what it would record.* **Nothing read the boxes and
   nothing wrote a row.**

   ⚑ **IT IS A CLIENT COMPONENT BECAUSE IT HOLDS TWO FIELDS**, and the act is
   called with both — `ActBtn`'s ask box carries one string, and a room has a
   name and a purpose, which are two different sentences.

   ⛔ **AND IT NAVIGATES TO THE ROOM IT MADE.** *Step ⑤: the act returns an
   `href` and a maker who cannot see the thing they made has not made it.*   */
export function OpenARoom() {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [what, setWhat] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [no, setNo] = React.useState<string | null>(null);
  const ready = name.trim().length >= 3 && what.trim().length >= 8;

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <div style={{ display: "grid", gap: 10 }}>
        <input value={name} onChange={(e) => setName(e.target.value)} aria-label="Name the room"
          placeholder="Name the room"
          style={{ height: 46, padding: "0 18px", borderRadius: "var(--r-pill)", background: "var(--color-sunk)", fontSize: 15 }} />
        <input value={what} onChange={(e) => setWhat(e.target.value)} aria-label="What is it for?"
          placeholder="What is it for?"
          style={{ height: 46, padding: "0 18px", borderRadius: "var(--r-pill)", background: "var(--color-sunk)", fontSize: 13 }} />
      </div>
      {no && <span className="cmp-refused">{no}</span>}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        <Btn tone="brand" size="md" id="sc-make" disabled={!ready || busy}
          onClick={async () => {
            setBusy(true); setNo(null);
            const out = await openARoom(name, what).catch(() => null);
            setBusy(false);
            if (!out || !out.ok) { setNo(out?.says ?? "The record could not be reached — nothing was opened."); return; }
            router.push(out.href ?? "/societies");
          }}>
          {busy ? "Opening…" : "Open the room"}
        </Btn>
        {/* ⛔ WHAT IT ACTUALLY DOES, RATHER THAN WHAT A ROOM MIGHT DO LATER.
            *The line here read "Invitation-only until it holds ten members and
            one filled job" — a rule nothing enforced, beside a control that
            wrote nothing.* */}
        <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>
          It opens on a stated bar of zero — anybody may walk in — and you are its first member.
        </span>
      </div>
    </div>
  );
}
