import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { typicalPrice } from "../queries";
import { makeCompany, makePerson } from "../../../../tests/setup/helpers";

describe("typical price", () => {
  it("is the median of settled work in the field and names its sample; under three it says it is thin", async () => {
    // @spec §The Studio · 3, U3; design/08
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const p = await makePerson(); const a = await makeCompany(p.id); const b = await makeCompany(p.id);
    const settled = async (price: number, state: "confirmed" | "paid" | "open", demo = false, decided = false) => {
      const id = uuidv7();
      const now = Date.now();
      const code = `J-PR${id.slice(-5).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`;
      await db().insertInto("jobs").values({ id, code, company_id: a.id, holder_company_id: state === "open" ? null : b.id, title: "x", field_id: "PR", price, currency: "GBP", state, posted_at: new Date(now - 30 * 86400_000), accepted_at: new Date(now - 21 * 86400_000), confirmed_at: state === "open" ? null : new Date(now - 7 * 86400_000), demo, decided_by_operator: decided }).execute();
      return code;
    };
    expect(await typicalPrice("PR")).toMatchObject({ n: 0, thin: true, p50: null });
    await settled(10000, "confirmed"); await settled(30000, "paid");
    expect(await typicalPrice("PR")).toMatchObject({ n: 2, thin: true, p50: null });
    await settled(20000, "confirmed"); await settled(99999, "open"); await settled(500, "paid", true);
    const t = await typicalPrice("PR");
    expect(t).toMatchObject({ n: 3, thin: false, p50: 20000n, p25: 10000n, p75: 30000n, currency: "GBP" });
    expect(t.sample.length).toBe(3);
    expect(t.weeks).toBe(2);
    expect((await typicalPrice("PR", null, "EUR")).n).toBe(0);
    // a split an operator decided is not a price both sides settled at (verify-CD MUST-2; 0024)
    const decided = await settled(600, "paid", false, true);
    const after = await typicalPrice("PR");
    expect(after).toMatchObject({ n: 3, p50: 20000n, p25: 10000n });
    expect(after.sample).not.toContain(decided);
  });
});
