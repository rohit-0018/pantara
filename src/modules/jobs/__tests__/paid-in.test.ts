// "Paid in" agrees with the price's currency while Pantara holds the money: the hold is funded in the job's currency (money/events).
import { describe, it, expect } from "vitest";
import { heldRailSays, paidInFor } from "../schema";

describe("paid in, against the price", () => {
  it("refuses a held fiat price paid in USDC only; a USDC price is paid in USDC; agreed outside Pantara is never refused", () => {
    expect(heldRailSays("GBP", { hold: "on_accept", kinds: ["usdc"] })).toContain("A GBP price is held and paid by bank or card");
    expect(paidInFor("USDC", { hold: "on_post", kinds: ["fiat"], upfrontPct: 0 }).kinds).toEqual(["usdc"]); // the form's default tick follows the price
    expect(paidInFor("GBP", { hold: "on_post", kinds: ["fiat"], upfrontPct: 0 }).kinds).toEqual(["fiat"]);
    expect(heldRailSays("GBP", { hold: "on_accept", kinds: ["other"] })).not.toBeNull();
    expect(heldRailSays("GBP", { hold: "on_accept", kinds: ["fiat", "usdc"] })).toBeNull();
    expect(heldRailSays("USDC", { hold: "on_accept", kinds: ["usdc"] })).toBeNull();
    expect(heldRailSays("GBP", { hold: "none", kinds: ["usdc"] })).toBeNull();
  });
});
