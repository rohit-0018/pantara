import Link from "next/link";
import { ActBtn } from "./ActBtn";
import { Label, Panel, Refusal, Money } from "./prim";
import { namePayoutDestination } from "@/server/acts/namePayoutDestination";
import { askToBePaid } from "@/server/acts/askToBePaid";
import { NO_PARTNER, PAYOUT_STATE, canBePaid, payoutConfigured } from "@/lib/money/payout";
import type { Destination, Payout } from "@/lib/db/paid";
import { SURFACE_HUE } from "@/lib/palette";
import { date, money } from "@/lib/fmt";

/* ─── ROUND 27 · K3 · WHERE YOUR MONEY GOES WHEN IT LEAVES ──────────────────

   > # ⛔ **DRIVEN BEFORE THE ROW: `0 matches` for payout, withdraw or destination across every act and the whole database layer.**
   > *Every money row on this platform described money ARRIVING and being HELD.*
   > **"Released to the other side" had no side to be released to.**

   ⛔ **THE WHOLE MECHANISM IS HERE AND THE PARTNER IS NOT**, and the panel says
   so in the first sentence rather than at the end. *`lib/money/payout.ts`
   carries the two environment variables and the refusal; he places the values.*

   ⚑ **AND EVERY REFUSED ASK HAS A ROW.** *The row's own requirement — "a failed
   payout is its own state with its own row, never a silent retry" — and a
   refusal with no row is a member who asked and has nothing to read.*

   ⛔ **NO MOTION.** *A member reading why their money has not arrived is not an
   audience.* `STILL.md`.                                                    */
export function WhereYouArePaid({ owed, destinations, payouts }: {
  /** what the record says is owed to this member and not yet released */
  owed: number;
  destinations: Destination[];
  payouts: Payout[];
}) {
  const live = destinations[0] ?? null;
  const stop = canBePaid(live);
  const gbp = (n: number) => `£${money(n).figure}${money(n).unit}`;

  return (
    <Panel hue={SURFACE_HUE.money}>
      <div style={{ display: "grid", gap: 13 }}>
        <Label tone={SURFACE_HUE.money.deep}>Where you are paid</Label>

        {/* ⛔ THE STATE OF THE WORLD FIRST, IN ONE SENTENCE. */}
        <span style={{ fontSize: 13, lineHeight: 1.55, color: "var(--room-ink-2)" }}>
          {live
            ? <>Your {live.kind === "wallet" ? "wallet" : "account"} <b>{live.label}</b>, ending{" "}
                <span className="fig">{live.tail}</span>.{" "}
                {live.provedAt
                  ? <>Proved {date(live.provedAt)} by {live.proof}.</>
                  : <b>It has not been proved, so it cannot receive anything.</b>}</>
            : <>There is nowhere for finished work to be paid to. Name a destination and it can be proved
                when there is a partner to prove it.</>}
        </span>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <ActBtn label={live ? "Name another" : "Name where you are paid"} kind="asks" size="sm"
            act={namePayoutDestination.bind(null, "bank", "Bank account")}
            ask="The account reference. Only the last four characters are kept on this platform — the rest belongs to the partner that proves it, which is a regulatory position as much as a design one."
            placeholder="Account reference"
            done="Named — it still has to be proved" />
          {/* ⛔ THE CONSEQUENCE IS THE LABEL, AND HERE IT IS A SUM.
              ⚑ ROUND 27 · K3 · *And with nothing owed there is no act: the first
              draft offered "Ask to be paid" to a member owed £0 and the act
              refused with "Name what you are asking for" — a true sentence
              about the wrong thing, which reads as the payout being broken.*
              **A control that will be refused for a reason unrelated to its own
              subject is worse than no control.** */}
          {owed > 0
            ? <ActBtn label={`Ask to be paid ${gbp(owed)}`} kind="decides" size="sm"
                act={askToBePaid}
                ask={stop
                  ? `This will be refused — ${stop.why} — and the refusal is written as a row you can read.`
                  : "It leaves for the destination above. The row says when."}
                done="Asked" />
            : <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", alignSelf: "center" }}>
                Nothing is owed to you yet, so there is nothing to ask for.
              </span>}
        </div>

        {/* ⛔ AND THE PARTNER THIS PRODUCT DOES NOT HAVE, ON THE SCREEN. */}
        {!payoutConfigured() && (
          <Refusal label={NO_PARTNER.says}>
            {NO_PARTNER.needs} Waiting on {NO_PARTNER.waitingOn}.
          </Refusal>
        )}

        {/* ⛔ ROUND 27 · K4 · THE DOOR OUT, AND THE ROW NAMES THIS SCREEN BY
            NAME: *"a member who is stuck on money has a door out of the money
            surface — today the one screen where money can be visibly wrong
            offers no way to reach anybody."* ⚑ It sits under the acts rather
            than at the foot of the page, because the moment a member needs it
            is the moment an act did not do what they expected. */}
        <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.5 }}>
          If a figure here is wrong, or money has not arrived,{" "}
          <Link href="/help" style={{ textDecoration: "underline", textUnderlineOffset: 3 }}>this is how you reach a person</Link>.
        </span>

        {/* ⛔ EVERY ASK, INCLUDING THE REFUSED ONES — the row is the point. */}
        {payouts.length > 0 && (
          <div style={{ display: "grid", gap: 7 }}>
            <Label>What you have asked for</Label>
            {payouts.slice(0, 5).map((p) => (
              /* ⛔ ROUND 30 · M5 · THE ROW IS MARKED, SO THE RECORD CAN BE ASKED
                 RATHER THAN THE PROSE READ. *A gate counting payout rows by
                 looking for "Asked for" in the page text counted ZERO, because
                 every row today is a REFUSAL and reads "Not attempted" — the
                 instrument describing itself again.* ⚑ `Avatar`'s `data-who`,
                 round 29, for the same reason. */
              <div key={p.id} data-payout={p.state} style={{
                display: "grid", gridTemplateColumns: "auto auto minmax(0,1fr)", gap: 10, alignItems: "baseline",
                paddingBottom: 7, borderBottom: "1px solid var(--color-line-2)",
              }}>
                <Money gbp={p.gbp} size={13} />
                <span style={{ fontSize: 11.5, fontWeight: 700, color: p.state === "failed" || p.state === "refused" ? "var(--color-disputed-deep)" : "var(--color-ink-2)" }}>
                  {PAYOUT_STATE[p.state as keyof typeof PAYOUT_STATE]?.name ?? p.state}
                </span>
                <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                  {p.why}{p.tail ? <> · ending <span className="fig">{p.tail}</span></> : null}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </Panel>
  );
}
