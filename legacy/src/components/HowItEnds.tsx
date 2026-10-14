import { ActBtn } from "./ActBtn";
import { Label, Refusal } from "./prim";
import { sayHowItEnds } from "@/server/acts/sayHowItEnds";
import { OUTCOME, UNDECIDED, AUTHORITIES } from "@/lib/money/resolve";
import { money } from "@/lib/fmt";
import { STATE_HUE } from "@/lib/palette";

/* ─── ROUND 27 · K2 · THE THREE ENDINGS, AND THE ONE THIS PRODUCT CANNOT HAVE ─

   > # ⛔ **THE ROW'S RULING, AND IT IS HIS: "PANTARA IS NEVER THE RELEASE AUTHORITY, FOR ANY KIND, EVER."**
   > **"Build the mechanism with the authority as a parameter; leave the
   > parameter empty and say so on screen."** *`lib/money/resolve.ts` is the
   > parameter. This is the "say so on screen".*

   ⛔ **THE HOLE IS RENDERED, NOT COMMENTED.** *A missing authority that lives
   only in prose is a missing authority nobody sees — `ROUND-15`'s eleventh in
   the other direction: a surface that refuses must say what would make it
   pass, and `G11` is that rule as law.* **So the panel states what cannot
   happen, what would make it happen, and who it is waiting on.**

   ⚑ **AND THE ONE AUTHORITY THAT EXISTS APPOINTS NOBODY.** *Both parties
   agreeing is not Pantara deciding: the money moves because the two people
   whose money it is have said the same thing about it.*

   ── ⛔ WHY THE SPLIT IS OFFERED AT HALF AND THE ACT TAKES ANY FIGURE ────────

   **`sayHowItEnds` takes an arbitrary `backGbp`; this surface offers half.**
   *The row requires that a partial resolution writes TWO ROWS rather than one
   adjusted figure, and that is a property of the mechanism, which is general.
   The FIGURE is a question about a negotiation, and a free field for it is a
   second conversation on a panel whose job is to end one.* **Half is the case
   that closes most disagreements, it is stated on the control, and the act is
   ready for the day a figure is worth arguing over.**

   ⛔ **NO MOTION.** *`STILL.md`'s rule for the door applies twice over here:
   the panel where two people split money that is already held is not a panel
   that should perform.*

   ── ⛔ `asks`, NOT `decides`, AND THE DRIVE IS WHAT SETTLED IT ──────────────

   **`ActBtn` renders its text box only for `kind="asks"`** — *a `decides` act
   asks "Yes, do it" and takes no words.* **The first draft used `decides`, so
   every press arrived with an empty cause and the act refused, correctly, with
   "Say why in a line".**
   ⚑ **AND THE COMPONENT IS RIGHT AND THE FIRST DRAFT WAS WRONG ABOUT MORE THAN
   THE PROP.** *A resolution is not a decision — it is a SENTENCE. The decision
   happens when the other side says the same thing, which is why the act is
   called `sayHowItEnds` and why the confirm should read "Send it".*

   ⛑ **AND ONE MORE THE DRIVE FOUND AS A 500 RATHER THAN AS A WRONG ANSWER:**
   *the three controls passed an inline arrow — `(why) => sayHowItEnds(code,
   "issuer", 0, why)` — to a client component.* **An inline closure is not a
   server action; only `.bind()` on a `"use server"` export crosses that
   boundary**, which is the shape every other `ActBtn` in this product already
   uses. *React said so in the clearest possible terms and the page returned 500
   until it was fixed.*                                                      */
export function HowItEnds({ code, price, mine, said }: {
  code: string;
  /** what is held on this job, so the split names its own figures */
  price: number;
  /** is the viewer a party — the act's `where` refuses anybody else anyway */
  mine: boolean;
  /** what this member already said, if anything */
  said?: { outcome: string; back: number; why: string } | null;
}) {
  const half = Math.round(price / 2);
  const gbp = (n: number) => `£${money(n).figure}${money(n).unit}`;
  if (!mine) return null;

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <Label tone={STATE_HUE.disputed.deep}>How it should end</Label>

      {said ? (
        /* ⛔ WHAT YOU ALREADY SAID, BEFORE WHAT YOU MAY SAY. *A member who has
           answered and come back is not being asked again; they are being shown
           their own sentence and told what it is waiting on.* */
        <span style={{ fontSize: 13, lineHeight: 1.55, color: "var(--room-ink-2)" }}>
          You said <b>{OUTCOME[said.outcome as keyof typeof OUTCOME]?.name.toLowerCase() ?? said.outcome}</b>
          {said.outcome === "split" ? <> — {gbp(said.back)} back</> : null}: “{said.why}”.{" "}
          <b>Nothing moves until the other side says the same.</b> Saying something else replaces it.
        </span>
      ) : (
        /* ⛔ IT DOES NOT SAY THE MONEY IS HELD, BECAUSE ON A JOB POSTED THROUGH
           THIS PRODUCT IT IS NOT. *Driven, at 1440: the first draft said "£705k
           is held on this job" eight inches under the page's own panel reading
           **Held £0** and "Nothing is held — escrow is round 26"
           (`lib/db/jobs.ts:94`).* **Two sentences on one screen disagreeing
           about money is the worst kind of thing this product can print.**
           ⚑ *What IS true is the sum at stake and what the rows are: the record
           of what the escrow condition would do.* */
        <span style={{ fontSize: 13, lineHeight: 1.55, color: "var(--room-ink-2)" }}>
          {gbp(price)} is at stake. It is decided when both of you say the same thing about it, and the
          decision is written as rows that each name their cause — which is what an escrow release
          will read when there is one.
        </span>
      )}

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {/* ⛔ THE CONSEQUENCE IS THE LABEL — `ROUND-15`, and it is figures here
            because the consequence of this control is a sum of money. */}
        <ActBtn label={`${gbp(price)} back to the issuer`} kind="asks" size="sm"
          act={sayHowItEnds.bind(null, code, "issuer", 0)}
          ask="Say why in a line. It goes on the row, and the money only moves if the other side says the same."
          placeholder="Why it should go back"
          done="Said — waiting on the other side" />
        <ActBtn label={`${gbp(price)} on to the holder`} kind="asks" size="sm"
          act={sayHowItEnds.bind(null, code, "holder", 0)}
          ask="Say why in a line. It goes on the row, and the money only moves if the other side says the same."
          placeholder="Why it should stand"
          done="Said — waiting on the other side" />
        <ActBtn label={`Split it — ${gbp(half)} each way`} kind="asks" size="sm"
          act={sayHowItEnds.bind(null, code, "split", half)}
          ask="Half back and half on, in two rows rather than one adjusted figure. Say why in a line."
          placeholder="Why it should split"
          done="Said — waiting on the other side" />
      </div>

      {/* ⛔ AND THE AUTHORITY THIS PRODUCT DOES NOT HAVE, ON THE SCREEN. */}
      <Refusal label={UNDECIDED.says}>
        {UNDECIDED.needs} Waiting on {UNDECIDED.waitingOn}.
        {/* ⛔ THE SENTENCE IS NOT LOWERCASED. *The first draft called
            `.toLowerCase()` on it to make it read as a clause, and printed
            **"pantara decides nothing"** — the product's own name in lower
            case, on the panel about who decides its money.* */}
        {" "}The one authority that exists is <b>both parties</b>, and it appoints nobody: {AUTHORITIES[0].why}
      </Refusal>
    </div>
  );
}
