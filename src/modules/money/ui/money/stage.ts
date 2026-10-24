// Where one hold stands on its road, step by step: which steps are behind it, the one it is on, and what comes after. Read from the hold
// and its job only, the same facts waitingOn reads, so the steps and the "Waiting on" line can never disagree.
import type { HoldRow } from "../../queries";

export type StepMark = "done" | "now" | "stop" | "next";
export type Step = { key: string; label: string; mark: StepMark };

/** The steps a hold walks: agreed, paid in, the payment seen, delivered, both ticks, released (or returned, once it went back). */
export function stagesOf(h: Pick<HoldRow, "state" | "rail" | "rail_ref" | "rail_release_ref" | "job_state" | "payee_company_id" | "iAmPayer" | "releasePending" | "refundPending">): Step[] {
  const moved = h.state === "released" || h.state === "split";
  const back = h.state === "refunded";
  const blocked = h.state === "frozen" || h.job_state === "disputed";
  const done: [string, string, boolean][] = [
    ["agreed", "Job agreed", !!h.payee_company_id && h.job_state !== "open"],
    // a card payment is seen as it is made; a transfer or USDC is sent first and an operator then sees it arrive
    ["paid", h.iAmPayer ? "You pay in" : "They pay in", h.state !== "pending" || (!!h.rail_ref && h.rail !== "stripe")],
    ["seen", "Payment arrived", h.state !== "pending"],
    ["delivered", "Work delivered", moved || ["delivered", "confirmed", "paid"].includes(h.job_state)],
    ["ticked", "Both tick done", moved || ["confirmed", "paid"].includes(h.job_state)],
    back ? ["returned", "Returned to the payer", !h.refundPending] : ["released", h.state === "split" ? "Split and released" : "Released", moved && !h.releasePending],
  ];
  // money that went back stops the work steps where they were; only the steps it reached stay ticked
  const steps = back ? done.filter(([k, , d]) => d || k === "returned") : done;
  const at = steps.findIndex(([, , d]) => !d);
  return steps.map(([key, label, d], i) => ({ key, label, mark: d ? "done" : i === at ? (blocked && !back ? "stop" : "now") : "next" }));
}
