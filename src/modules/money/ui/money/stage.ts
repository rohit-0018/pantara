// Where one hold stands on its road, step by step: which steps are behind it, the one it is on, and what comes after. Read from the hold
// and its job only, the same facts waitingOn reads, so the steps and the "Waiting on" line can never disagree.
import type { HoldRow } from "../../queries";

export type StepMark = "done" | "now" | "stop" | "next";
export type Step = { key: string; label: string; mark: StepMark };
type StageHold = Pick<HoldRow, "state" | "rail" | "rail_ref" | "payer_sent_at" | "job_state" | "payee_company_id" | "iAmPayer" | "releasePending" | "refundPending">;

/** A transfer or USDC the payer said is on its way. Only a claim: an operator still has to see it arrive. A card is seen as it is paid. */
export const saidSent = (h: Pick<HoldRow, "state" | "rail" | "payer_sent_at">) => h.state === "pending" && h.rail !== "stripe" && !!h.payer_sent_at;

/** The steps a hold walks: agreed, paid in, the payment seen, delivered, both ticks, released (or returned, once it went back). A step that
 *  is behind it reads as done ("You paid in"), the one it is on and those to come as what has to happen ("You pay in"). */
export function stagesOf(h: StageHold): Step[] {
  const moved = h.state === "released" || h.state === "split";
  const back = h.state === "refunded";
  const blocked = h.state === "frozen" || h.job_state === "disputed";
  const payer = h.iAmPayer ? "You" : "They";
  const done: [string, [string, string], boolean][] = [
    ["agreed", ["Job agreed", "Job agreed"], !!h.payee_company_id && h.job_state !== "open"],
    ["paid", [`${payer} pay in`, `${payer} paid in`], h.state !== "pending" || saidSent(h)],
    ["seen", ["Payment arrives", "Payment arrived"], h.state !== "pending"],
    ["delivered", ["Work delivered", "Work delivered"], moved || ["delivered", "confirmed", "paid"].includes(h.job_state)],
    ["ticked", ["Both tick done", "Both ticked done"], moved || ["confirmed", "paid"].includes(h.job_state)],
    back ? ["returned", [h.iAmPayer ? "Returned to you" : "Returned to the payer", h.iAmPayer ? "Returned to you" : "Returned to the payer"], !h.refundPending]
      : ["released", [h.state === "split" ? "Split and released" : "Released", h.state === "split" ? "Split and released" : "Released"], moved && !h.releasePending],
  ];
  // money that went back stops the work steps where they were; only the steps it reached stay ticked
  const steps = back ? done.filter(([k, , d]) => d || k === "returned") : done;
  const at = steps.findIndex(([, , d]) => !d);
  return steps.map(([key, [todo, past], d], i) => ({ key, label: d ? past : todo, mark: d ? "done" : i === at ? (blocked && !back ? "stop" : "now") : "next" }));
}
