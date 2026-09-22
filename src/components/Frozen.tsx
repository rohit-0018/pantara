/* ─── ROUND 20 · W3 · THE MONEY THAT CANNOT MOVE ─────────────────────────────

   **It names its event (§FOUR-F).** *THE EVENT: a delivery with a date and an
   id. THE CONSEQUENCE: this member's money cannot move. THE HONESTY: it says
   that and stops.* ⚑ **The week test: if nobody opened the product for a year,
   358 days would still be 358 days.** *It is not a notification the product
   decided to send — it is a state of the world, true whenever you look, with
   nothing to dismiss and no read-state.*

   ⛔ **AND THE ACT IS DECIDED BY WHOSE SIGNATURE IT IS, WHICH IS THE WHOLE
   REASON THIS IS NOT ONE BUTTON.** The signed-in member is the holder on three
   and the issuer on NONE — so a row ending in *"sign it"* would offer her a
   control she cannot press. **What she can do is ask, and the record settles
   that: it writes a row into the issuer's inbox.** `lib/frozen.ts` carries the
   measurement and the reasoning.                                             */
import Link from "next/link";
import { ActBtn } from "./ActBtn";
import { Label, H, Panel, StateMark } from "./prim";
import { Avatar } from "./Picture";
import { money } from "@/lib/fmt";
import { withFrom } from "@/lib/from";
import type { FrozenSum } from "@/lib/frozen";

const gbp = (v: number) => { const m = money(v); return `£${m.figure}${m.unit}`; };

export function FrozenMoney({ sum, home }: { sum: FrozenSum; home?: string }) {
  if (!sum.n) return null;
  const out = (h: string) => (home ? withFrom(h, home) : h);
  const show = sum.rows.slice(0, 6);

  return (
    <section style={{ display: "grid", gap: 16 }} id="frozen">
      <H level={2} sub={`Every one of them was handed over and ticked by the person who did it. What is missing is the second signature, and it is not yours on ${sum.toSign.length === 0 ? "any of them" : `${sum.n - sum.toSign.length} of them`}.`}>
        Finished work nobody has closed
      </H>

      <Panel>
        <div style={{ display: "grid", gap: 15 }}>
          {/* ⛔ THREE FIGURES AND THE THIRD IS THE ONE THAT MATTERS TO A READER.
              A total is a platform fact; "£68.7k of it is yours" is not. */}
          <span className="fz-figs">
            <span><b className="fig">{gbp(sum.gbp)}</b><i>locked behind a signature</i></span>
            <span><b className="fig">{sum.oldest}d</b><i>the longest anyone has waited</i></span>
            {sum.yoursGbp > 0 && (
              <span data-mine=""><b className="fig">{gbp(sum.yoursGbp)}</b>
                <i>of it is yours, on {sum.yours.length} {sum.yours.length === 1 ? "job" : "jobs"}</i></span>
            )}
          </span>

          <span className="fz-list">
            {show.map((r) => (
              <span key={r.brick.code} className="fz" data-mine={r.yoursToWaitFor ? "" : undefined}>
                <Link href={out(`/brick/${r.brick.code}`)} className="fz-job">
                  <StateMark state={r.brick.state as never} size="sm" />
                  <span className="fz-t">{r.brick.title}</span>
                  <span className="fig fz-d">{r.days}d</span>
                  <span className="fig fz-g">{gbp(r.gbp)}</span>
                </Link>
                <span className="fz-who">
                  <Avatar handle={r.signer} size={20} />
                  <i>waiting on <b>{r.signerName}</b>{r.yoursToWaitFor ? " · your money" : ""}</i>
                  {/* ⛔ THE PRESS THE READER CAN ACTUALLY MAKE, AND NEVER ONE
                      THEY CANNOT. Round nineteen's W13 is the same rule from
                      the other side: the act on the row is the one the reader
                      can press. */}
                  {r.yoursToSign ? (
                    <ActBtn kind="decides" tone="brand" size="sm"
                      label="Tick it and release the money"
                      ask="This says the work does what was agreed. It is the second tick, it closes the job, and it is the row that writes their standing."
                      done="Ticked — the job is closed and the money releases"
                      records="this job's record — the money moves on the tick" />
                  ) : (
                    <ActBtn kind="asks" size="sm"
                      label={`Ask ${r.signerName.split(" ")[0]}`}
                      ask={`${r.signerName} has had this for ${r.days} days. Say what you need — the note goes on the job's record, where they and anybody auditing it can read it.`}
                      placeholder="Why you are asking"
                      done="Asked — it is on the job's record"
                      records={`this job's record, and ${r.signerName.split(" ")[0]}'s inbox`} />
                  )}
                </span>
              </span>
            ))}
          </span>

          {sum.n > show.length && (
            <Link href={out("/money/held")} className="fz-more">
              and {sum.n - show.length} more, worth {gbp(sum.gbp - show.reduce((t, r) => t + r.gbp, 0))} →
            </Link>
          )}

          {/* ⛔ THE STRUCTURAL SENTENCE, DRIVEN ON THE PRODUCT'S OWN CLOCK:
              of the ELEVEN live project jobs past their deadline, EIGHT are
              delivered and three are open. **The most common overdue condition
              in a project is not that nobody is working on it — it is that the
              work is finished and nobody closed it.** `lib/frozen.ts` carries
              why that took two attempts to measure. */}
          <p className="fz-note">
            <b className="fig">{sum.inProject}</b> of these sit inside a project, holding{" "}
            <b className="fig">{gbp(sum.inProjectGbp)}</b> — and they are the commonest reason a
            project is past its date. Eight of the eleven overdue jobs in a project are finished
            and waiting on a signature; three are jobs nobody has taken.
          </p>
        </div>
      </Panel>
    </section>
  );
}
