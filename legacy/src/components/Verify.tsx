"use client";
/* ─── ROUND 25 · J3 · THE CODE ─────────────────────────────────────────────

   ⛔ **HIS WORDS: "the email gets a one time code for verification of the
   email."** *Ten minutes, once, and a wrong one says so without saying whether
   the address exists.*

   ── THE COMPOSITION · `notes/door-credential-sources.md` ② ──────────────────

   > Refero `32f57b75` (Bezi, *Verification code*, the WRONG-code state), image
   > opened: a heading · **one line with the ADDRESS ECHOED IN BOLD inside it** ·
   > a single full-width field · **the error directly under the field** · one
   > filled primary · one quiet way out.

   ⛔ **TAKEN: the echoed address.** *A member who mistyped their own email has
   no other way to find out, and this is the screen where they are stuck.*
   ⛔ **REFUSED: its copy — "Verification code is incorrect. Please try again."**
   *A sentence about the software, and `VOICE.md` forbids it.* **And refused
   for a second reason: `J3` says the refusal must not leak whether the address
   exists, so one sentence covers wrong, used and expired.**

   MOTION SOURCE · motion://examples/react/animate-presence-modes (MotionScore
   S), source read: `mode="wait"` with the example's own pair of eases — in
   `[0.02, 0.35, 0.25, 0.99]`, out `[0.46, 0.04, 0.97, 0.44]`, 0.3s — for the
   one thing that swaps here, which is the line under the field.
   ⛔ **AT REST IT IS COMPLETE:** `initial={false}`, so the served markup carries
   the field and its caption whole. ⚑ **And a wrong code does NOT shake** —
   `STILL.md`: a refusal that performs is a refusal asking to be admired, and
   this one has to be read.                                                  */
import * as React from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Btn } from "./prim";
import { verifyEmail } from "@/server/acts/verifyEmail";
import { sendNewCode } from "@/server/acts/sendNewCode";
import { changeYourAddress } from "@/server/acts/changeYourAddress";

export function Verify({ email, note }: { email: string; note: string | null }) {
  const router = useRouter();
  const reduced = useReducedMotion();
  const [code, setCode] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [moving, setMoving] = React.useState(false);
  const [next, setNext] = React.useState("");
  const [said, setSaid] = React.useState<{ ok: boolean; says: string } | null>(
    note ? { ok: true, says: note } : null);

  const send = async () => {
    setBusy(true);
    const out = await verifyEmail(code).catch(() => null);
    setBusy(false);
    if (!out) { setSaid({ ok: false, says: "The record could not be reached, so nothing was checked." }); return; }
    setSaid({ ok: out.ok, says: out.says });
    if (out.ok) router.push("/");
  };

  return (
    <div className="vf">
            {/* ⛔ ROUND 25 · J3 · ONE HEADING FOR BOTH STATES. *`npm run job` reads
          the biggest type in the first viewport against `SCREENS.md`, and a
          route whose headline changes with a member's state cannot have a row
          — the contract would be true for half its readers.* **What is true of
          both is the subject: the address on this account.** */}
      <h1>The address on this account</h1>
      {/* ⛔ THE ADDRESS, ECHOED. Refero `32f57b75`, and it is the one thing on
          this screen a member cannot find out any other way. */}
      <p>
        Six digits went to <b>{email}</b>. They are good for ten minutes and for
        one use. <span>Until the code comes back you can look around — nothing on the account can act.</span>
      </p>

      <form onSubmit={(e) => { e.preventDefault(); if (/^\d{6}$/.test(code)) void send(); }}>
        <label htmlFor="vf-code">The code</label>
        <input id="vf-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
          value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          className="fig" placeholder="000000" />

        <AnimatePresence mode="wait" initial={false}>
          {said && (
            <motion.i key={said.says}
              initial={reduced ? false : { opacity: 0, y: -3 }}
              animate={{ opacity: 1, y: 0, transition: { ease: [0.02, 0.35, 0.25, 0.99], duration: 0.3 } }}
              exit={reduced ? {} : { opacity: 0, y: 3, transition: { ease: [0.46, 0.04, 0.97, 0.44], duration: 0.3 } }}
              data-ok={said.ok ? "" : undefined}>
              {said.says}
            </motion.i>
          )}
        </AnimatePresence>

        <span className="vf-go">
          <Btn tone="brand" type="submit" disabled={busy || !/^\d{6}$/.test(code)}>
            {busy ? "Checking…" : "That is the code"}
          </Btn>
          <Btn size="sm" type="button" disabled={busy}
            onClick={async () => {
              setBusy(true);
              const out = await sendNewCode().catch(() => null);
              setBusy(false);
              setSaid({ ok: !!out?.ok, says: out?.says ?? "The record could not be reached, so nothing was sent." });
            }}>Send another</Btn>
        </span>
      </form>

      {/* ─── ⛔ ROUND 30 · M3 · "I TYPED IT WRONG" ───────────────────────────
          > # ⛔ **THE ADDRESS WAS WRITTEN ONCE AT JOIN AND UPDATED NOWHERE, AND 23 OF THE 26 ACTS REFUSE UNTIL IT IS PROVEN.**
          > *So one typo made a member permanently inert: they could not act,
          > could not prove the address, and could not correct it. The only way
          > out was a second account — which is the founder's own complaint from
          > the other direction.*
          ⚑ **IT IS SHUT UNTIL ASKED FOR**, because the common case is a code in
          transit and a form that competes with the one above it is a form that
          gets filled in by mistake. */}
      {!moving ? (
        <button type="button" className="vf-wrong" onClick={() => setMoving(true)}>
          That is not my address
        </button>
      ) : (
        <form className="vf-move" onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const out = await changeYourAddress(next).catch(() => null);
          setBusy(false);
          setSaid({ ok: !!out?.ok, says: out?.says ?? "The record could not be reached, so nothing was changed." });
          if (out?.ok) { setMoving(false); setNext(""); }
        }}>
          <label htmlFor="vf-next">The address to use instead</label>
          <input id="vf-next" type="email" value={next} autoComplete="email" inputMode="email"
            onChange={(e) => setNext(e.target.value)} placeholder="you@example.com" required />
          <span className="vf-go">
            <Btn tone="brand" type="submit" disabled={busy || !next.includes("@")}>
              {busy ? "Moving it…" : "Use this one"}
            </Btn>
            <Btn size="sm" type="button" disabled={busy} onClick={() => { setMoving(false); setNext(""); }}>
              Keep {email}
            </Btn>
          </span>
          {/* ⛔ WHAT IT COSTS, BEFORE THE PRESS. *`BRIEF-15`'s rule: the
              consequence is the label.* */}
          <span className="vf-cost">
            Moving it sends a new code to the new address and ends the old one. Nothing else about your
            account changes.
          </span>
        </form>
      )}
    </div>
  );
}
