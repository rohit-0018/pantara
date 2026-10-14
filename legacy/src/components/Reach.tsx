"use client";
/* ─── ROUND 33 · R-TALK · THE CONTROL THAT STARTS A CONVERSATION ────────────

   ⛔ **`/pair/[handle]` IS THE ONE SURFACE WHOSE WHOLE SUBJECT IS TWO MEMBERS**,
   *and it carried two controls — ask them for work, or read their record — and
   no way to say anything.* **`reachAMember` had no caller at all.**

   ⚑ **IT SAYS WHAT IT WILL DO BEFORE THE PRESS, IN FIGURES** — *round 15's
   rule: the consequence is the label. "This opens a room the two of you can
   see, and nobody else."*

   ⛔ **AND IT IS NOT THE PRIMARY.** *Round 16: the brand fill means "this is
   the control to press", and on this page that is the act that moves work —
   `Ask them for something`, or the job waiting on you. A message is quiet.*

   ⚑ **AT REST IT IS ONE CONTROL, NOT AN OPEN FORM.** *Rule 1: the page is
   complete before anything is pressed, and a textarea nobody asked for is a
   surface deciding what a member came to do.*                             */
import * as React from "react";
import { reachAMember } from "@/server/acts/reachAMember";
import { Btn } from "./prim";
import { refusalOf, type Refusal } from "@/lib/refusal";
import { Refused } from "./Refused";

export function Reach({ to, name }: { to: string; name: string }) {
  const [open, setOpen] = React.useState(false);
  const [said, setSaid] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [refused, setRefused] = React.useState<Refusal | null>(null);
  const [done, setDone] = React.useState<string | null>(null);

  if (done) return <span className="rc-done">{done}</span>;

  if (!open) {
    return (
      <button type="button" className="rc-open" onClick={() => setOpen(true)}>
        Say something to {name}
      </button>
    );
  }

  return (
    <div className="rc">
      <textarea className="rc-box" value={said} autoFocus rows={3}
        placeholder={`What do you want to say to ${name}?`}
        onChange={(e) => setSaid(e.target.value)} />
      <span className="rc-cost">
        This opens a room the two of you can see, and nobody else. It stays on your Inbox.
      </span>
      <span className="rc-acts">
        <Btn tone="solid" size="sm" disabled={busy || said.trim().length < 2}
          onClick={async () => {
            setBusy(true); setRefused(null);
            const out = await reachAMember(to, said.trim()).catch(() => null);
            setBusy(false);
            if (!out) { setRefused({ says: "The record could not be reached — nothing was said." }); return; }
            if (!out.ok) { setRefused({ says: out.says, href: out.href }); return; }
            /* ⛔ THE ACT'S OWN SENTENCE, NOT A WORD THIS FILE INVENTED. *Rule 4:
               an act returns what the surface should now show.* */
            setDone(out.says);
          }}>
          {busy ? "Saying…" : "Send it"}
        </Btn>
        <button type="button" className="rc-cancel" onClick={() => { setOpen(false); setRefused(null); }}>
          Not now
        </button>
      </span>
      <Refused of={refused} />
    </div>
  );
}
