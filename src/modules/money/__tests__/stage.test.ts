import { describe, expect, it } from "vitest";
import { stagesOf } from "../ui/money/stage";

type H = Parameters<typeof stagesOf>[0];
const base: H = { state: "pending", rail: "manual", rail_ref: null, rail_release_ref: null, job_state: "accepted", payee_company_id: "p", iAmPayer: true, releasePending: false, refundPending: false };
const at = (h: Partial<H>) => { const s = stagesOf({ ...base, ...h }); return { on: s.find((x) => x.mark === "now" || x.mark === "stop"), marks: s.map((x) => `${x.key}:${x.mark}`) }; };

describe("where a hold stands on its road", () => {
  it("an accepted job nobody paid for yet is on the payer's step", () => {
    expect(at({}).marks).toEqual(["agreed:done", "paid:now", "seen:next", "delivered:next", "ticked:next", "released:next"]);
  });
  it("a transfer sent with its reference waits on the operator, not on the payer", () => {
    expect(at({ rail_ref: "PT-J-X" }).on?.key).toBe("seen");
  });
  it("a card reference is not a payment made", () => {
    expect(at({ rail: "stripe", rail_ref: "cs_1" }).on?.key).toBe("paid");
  });
  it("held money moves through delivery and both ticks", () => {
    expect(at({ state: "held" }).on?.key).toBe("delivered");
    expect(at({ state: "held", job_state: "delivered" }).on?.key).toBe("ticked");
    expect(at({ state: "released", job_state: "paid", releasePending: true }).on?.key).toBe("released");
    expect(at({ state: "released", job_state: "paid", rail_release_ref: "r" }).on).toBeUndefined();
  });
  it("a dispute marks the step it stopped on", () => {
    expect(at({ state: "frozen", job_state: "disputed" }).on).toMatchObject({ key: "delivered", mark: "stop" });
  });
  it("money that went back keeps only the steps it reached, then the return", () => {
    expect(at({ state: "refunded", job_state: "withdrawn", refundPending: true }).marks).toEqual(["agreed:done", "paid:done", "seen:done", "returned:now"]);
  });
  it("money paid in before anybody took the job waits on the job being taken", () => {
    expect(at({ state: "held", job_state: "open", payee_company_id: null }).on?.key).toBe("agreed");
  });
});
