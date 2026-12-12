// Where one hold stands on its road, step by step: which steps are behind it, the one it is on, and what comes after. Read from the hold
// and its job only, the same facts waitingOn reads, so the steps and the "Waiting on" line can never disagree.
import type { HoldRow } from "../../queries";

export type StepMark = "done" | "now" | "stop" | "next";
export type Step = { key: string; label: string; mark: StepMark };
type StageHold = Pick<HoldRow, "state" | "rail" | "rail_ref" | "payer_sent_at" | "job_state" | "payee_company_id" | "iAmPayer" | "releasePending" | "refundPending"> & { decided_by?: string | null };

/** A transfer or USDC the payer said is on its way. Only a claim: an operator still has to see it arrive. A card is seen as it is paid. */
export const saidSent = (h: Pick<HoldRow, "state" | "rail" | "payer_sent_at">) => h.state === "pending" && h.rail !== "stripe" && !!h.payer_sent_at;

/** The steps a hold walks: agreed, paid in, the payment seen, delivered, both ticks, released (or returned, once it went back). A step that
 *  is behind it reads as done ("You paid in"), the one it is on and those to come as what has to happen ("You pay in"). Money paid in before
 *  anybody took the job (funded at posting) walks paid in → arrived → taken. A dispute stops at the decision, after delivery (a dispute is
 *  only raised on delivered work), and money an operator decided says so, never "both ticked". */
export function stagesOf(h: StageHold): Step[] {
  const moved = h.state === "released" || h.state === "split";
  const cancelled = h.state === "split" && h.job_state === "withdrawn"; // cancelled by the poster: nothing delivered, no ticks (QA 2026-12-12 #44)
  const back = h.state === "refunded";
  const blocked = h.state === "frozen" || h.job_state === "disputed";
  const decided = !!h.decided_by && (moved || back);
  const payer = h.iAmPayer ? "You" : "They";
  const agreed = !!h.payee_company_id && h.job_state !== "open";
  type Raw = [string, [string, string], boolean];
  const take: Raw = ["agreed", agreed ? ["Job agreed", "Job agreed"] : ["Somebody takes the job", "Job taken"], agreed];
  const pay: Raw[] = [
    ["paid", [`${payer} pay in`, `${payer} paid in`], h.state !== "pending" || saidSent(h)],
    ["seen", ["Payment arrives", "Payment arrived"], h.state !== "pending"],
  ];
  const rest: Raw[] = cancelled ? [
    ["cancelled", ["Cancelled by the poster", "Cancelled by the poster"], true],
    ["released", h.iAmPayer ? ["Price back to you", "Price back to you"] : ["Half the fee to you", "Half the fee to you"], !h.releasePending],
  ] : [
    ["delivered", ["Work delivered", "Work delivered"], moved || blocked || ["delivered", "confirmed", "paid"].includes(h.job_state)],
    ["ticked", decided ? ["An operator decides", "An operator decided"] : ["Both tick done", "Both ticked done"], moved || (!blocked && ["confirmed", "paid"].includes(h.job_state))],
    back ? ["returned", [h.iAmPayer ? "Returned to you" : "Returned to the payer", h.iAmPayer ? "Returned to you" : "Returned to the payer"], !h.refundPending]
      : ["released", [h.state === "split" ? "Split and released" : "Released", h.state === "split" ? "Split and released" : "Released"], moved && !h.releasePending],
  ];
  // nobody has taken it yet but the money comes first (funded at posting): pay, arrive, then taken
  const done: Raw[] = agreed ? [take, ...pay, ...rest] : [...pay, take, ...rest];
  // money that went back stops the work steps where they were; only the steps it reached stay ticked
  const steps = back ? done.filter(([k, , d]) => d || k === "returned") : done;
  const at = steps.findIndex(([, , d]) => !d);
  return steps.map(([key, [todo, past], d], i) => {
    const stop = !d && i === at && blocked && !back;
    return { key, label: d ? past : stop && key === "ticked" ? "Disputed · an operator decides" : todo, mark: d ? "done" : i === at ? (stop ? "stop" : "now") : "next" };
  });
}
