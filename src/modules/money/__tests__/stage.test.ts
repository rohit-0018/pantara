import { describe, expect, it } from "vitest";
import { stagesOf } from "../ui/money/stage";

type H = Parameters<typeof stagesOf>[0];
const base: H = { state: "pending", rail: "manual", rail_ref: null, payer_sent_at: null, job_state: "accepted", payee_company_id: "p", iAmPayer: true, releasePending: false, refundPending: false };
const at = (h: Partial<H>) => { const s = stagesOf({ ...base, ...h }); return { on: s.find((x) => x.mark === "now" || x.mark === "stop"), marks: s.map((x) => `${x.key}:${x.mark}`) }; };

describe("where a hold stands on its road", () => {
  it("an accepted job nobody paid for yet is on the payer's step", () => {
    expect(at({}).marks).toEqual(["agreed:done", "paid:now", "seen:next", "delivered:next", "ticked:next", "released:next"]);
  });
  it("a reference alone is not a payment: it waits on the payer until they say it is sent, then on the operator", () => {
    expect(at({ rail_ref: "PT-J-X" }).on?.key).toBe("paid");
    expect(at({ rail_ref: "PT-J-X", payer_sent_at: new Date() }).on?.key).toBe("seen");
  });
  it("a card reference is not a payment made, whatever was said", () => {
    expect(at({ rail: "stripe", rail_ref: "cs_1", payer_sent_at: new Date() }).on?.key).toBe("paid");
  });
  it("steps behind it read as done, the rest as what has to happen", () => {
    const s = stagesOf({ ...base, rail_ref: "PT-J-X", payer_sent_at: new Date() });
    expect(s.map((x) => x.label)).toEqual(["Job agreed", "You paid in", "Payment arrives", "Work delivered", "Both tick done", "Released"]);
    expect(stagesOf({ ...base, iAmPayer: false }).find((x) => x.key === "paid")?.label).toBe("They pay in");
  });
  it("held money moves through delivery and both ticks", () => {
    expect(at({ state: "held" }).on?.key).toBe("delivered");
    expect(at({ state: "held", job_state: "delivered" }).on?.key).toBe("ticked");
    expect(at({ state: "released", job_state: "paid", releasePending: true }).on?.key).toBe("released");
    expect(at({ state: "released", job_state: "paid" }).on).toBeUndefined();
  });
  it("a dispute stops at the decision, after delivery: it is only raised on delivered work (review #6)", () => {
    const s = stagesOf({ ...base, state: "frozen", job_state: "disputed" });
    expect(s.find((x) => x.key === "delivered")?.mark).toBe("done");
    expect(s.find((x) => x.mark === "stop")).toMatchObject({ key: "ticked", label: "Disputed · an operator decides" });
  });
  it("money an operator decided never reads as both ticked (review #5)", () => {
    const s = stagesOf({ ...base, state: "split", job_state: "confirmed", releasePending: true, decided_by: "op" });
    expect(s.find((x) => x.key === "ticked")).toMatchObject({ label: "An operator decided", mark: "done" });
    expect(stagesOf({ ...base, state: "released", job_state: "paid" }).find((x) => x.key === "ticked")?.label).toBe("Both ticked done");
  });
  it("funded at posting: pay, arrive, then somebody takes it, in that order (review #4)", () => {
    const open = { ...base, job_state: "open", payee_company_id: null };
    expect(stagesOf(open).map((x) => `${x.key}:${x.mark}`)).toEqual(["paid:now", "seen:next", "agreed:next", "delivered:next", "ticked:next", "released:next"]);
    expect(stagesOf({ ...open, rail_ref: "PT-1", payer_sent_at: new Date() }).map((x) => x.mark).slice(0, 3)).toEqual(["done", "now", "next"]);
    expect(stagesOf({ ...open, state: "held" }).find((x) => x.mark === "now")).toMatchObject({ key: "agreed", label: "Somebody takes the job" });
  });
  it("money that went back keeps only the steps it reached, then the return", () => {
    expect(at({ state: "refunded", job_state: "withdrawn", refundPending: true }).marks).toEqual(["agreed:done", "paid:done", "seen:done", "returned:now"]);
    expect(stagesOf({ ...base, state: "refunded", job_state: "withdrawn" }).at(-1)?.label).toBe("Returned to you");
  });
  it("money paid in before anybody took the job waits on the job being taken", () => {
    expect(at({ state: "held", job_state: "open", payee_company_id: null }).on?.key).toBe("agreed");
  });
  it("a poster's cancel alone reads as a cancellation, never both ticked or a split; an operator's split keeps its words (QA 2026-12-12 #44)", () => {
    const c = stagesOf({ ...base, state: "split", job_state: "withdrawn" });
    expect(c.map((x) => x.label)).toEqual(["Job agreed", "You paid in", "Payment arrived", "Cancelled by the poster", "Price back to you"]);
    expect(stagesOf({ ...base, state: "split", job_state: "withdrawn", iAmPayer: false }).at(-1)?.label).toBe("Half the fee to you");
    const d = stagesOf({ ...base, state: "split", job_state: "confirmed", decided_by: "op" }).map((x) => x.label);
    expect(d).toContain("An operator decided"); expect(d).toContain("Split and released");
  });
});
