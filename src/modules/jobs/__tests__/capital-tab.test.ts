// The Capital tab reads raises only for a company that passed the investor check (Pantara-Capital-Tab.pdf; client call 2026-11-07, 25:26).
import { describe, it, expect } from "vitest";
import { readsCapital } from "../market-queries";
import { PRIVATE_SEGMENTS } from "@/core/public-routes";
import { makeCompany, makePerson, passInvestorCheck } from "../../../../tests/setup/helpers";

describe("the Capital tab", () => {
  it("is locked until the company passes the investor check, and is a members' page", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id);
    expect(await readsCapital(p.id, co.id)).toBe(false);
    await passInvestorCheck(co.id);
    expect(await readsCapital(p.id, co.id)).toBe(true);
    expect(PRIVATE_SEGMENTS).toContain("capital");
  });
});
