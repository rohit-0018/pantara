import Link from "next/link";
import { Shell } from "./Shell";
import { Avatar } from "./Picture";
import { Label, Panel, Btn } from "./prim";
import { SURFACE_HUE } from "@/lib/palette";

/* ─── ROUND 22 · E1 · WHERE A BRAND-NEW MEMBER LANDS ────────────────────────

   ⛔ **`E2` STATES THE FAULT THIS EXISTS TO STOP: "a member created by `E1`
   404s on their own profile."** *`record/[handle]/page.tsx` reads
   `MEMBER_BY_HANDLE`, which is built at module load from the GENERATED record,
   and a member who joined at the door is in neither.*

   ⚑ **THE RESOLVER IS `E2`'s AND IT IS THE LARGEST PIECE OF WORK IN THE ROUND
   — 65 call sites.** This is not it. **This is the one branch that stops the
   funnel ending on a 404 in the meantime**, and it says exactly what is true:
   you exist, your handle is yours, and nothing else about you is on the record
   yet.

   ⛔ **AND IT IS NOT AN EMPTY STATE PRETENDING TO BE A PROFILE.** *§FOUR-P: no
   surface arrives empty. A page that drew the standing dials at zero and the
   wall with nothing on it would be `ROUND-3 §6`'s fault — a calculation with no
   inputs is not an explanation of the method, it is the method embarrassing
   itself.* **It names what it has, what is missing, and where to go.**

   *Source: refero flow `799` step 17 — the funnel ends on the member's own
   profile, in a limited state, saying what is not finished. The account banner
   is the pattern; the sentence is ours.*                                    */
export function Arrived({ handle, isYou }: { handle: string; isYou: boolean }) {
  return (
    <Shell title={`@${handle}`} hue={SURFACE_HUE.record}>
      <div style={{ display: "grid", gap: 18, paddingTop: 6, maxWidth: 720 }}>
        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          <Avatar handle={handle} size={56} />
          <div style={{ display: "grid", gap: 4 }}>
            <span className="display" style={{ fontSize: 32 }}>@{handle}</span>
            <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>
              {isYou ? "This is you. The row exists and it is yours." : "A member who joined at the door."}
            </span>
          </div>
        </div>

        <Panel>
          <div style={{ display: "grid", gap: 9 }}>
            <Label>What the record holds about {isYou ? "you" : "them"}</Label>
            <span style={{ fontSize: 13, lineHeight: 1.55, color: "var(--color-ink-2)" }}>
              A handle and an id, and nothing else.{" "}
              <b style={{ fontWeight: 700 }}>Nobody has ticked anything{isYou ? " of yours" : ""} yet</b> — on this
              platform a record is written by the people you finish work with, so it starts empty and stays
              honest.{isYou ? " The answers you gave at the door are still in this browser and land here next." : ""}
            </span>
          </div>
        </Panel>

        {isYou && (
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Btn href="/market" tone="brand">Find work</Btn>
            <Btn href="/wire">See what just happened</Btn>
          </div>
        )}
        <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
          The sixty-five members already here were written by the platform, and they stay while it is being
          built. <Link href="/welcome" className="hoverable">What Pantara is</Link>.
        </span>
      </div>
    </Shell>
  );
}
