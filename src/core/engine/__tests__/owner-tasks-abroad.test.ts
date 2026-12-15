// @spec Checklist 23 · a "You" job is done with the offices where the business is (live check 2026-12-15, a restaurant in Málaga)
import { describe, it, expect } from "vitest";
import { ownerTask, ownerTaskIn, abroadIn } from "../cut";
import { boardOf } from "@/modules/studio/board";

describe("owner tasks outside the UK", () => {
  it("reads the place from the plan's own words, and a plan that names none is a UK one", () => {
    expect(abroadIn("Open a restaurant in Málaga, Spain, in the Centro Histórico (old town)")).toBe(true);
    expect(abroadIn("A bakery in Lisbon")).toBe(true);
    for (const t of ["Open a restaurant in Leeds", "A Spanish restaurant in London", "Turkey farm in Norfolk", "Fine china shop in Bath", "American diner in Belfast, Northern Ireland", "Craft brewery for India pale ale", "Bookkeeping practice"])
      expect(abroadIn(t), t).toBe(false);
  });
  it("leaves off GOV.UK and the ICO and uses plain words, and changes nothing in the UK", () => {
    const uk = ownerTask("Register as an employer")!;
    expect(ownerTaskIn("Register as an employer", undefined, false)).toEqual(uk);
    const es = ownerTaskIn("Register as an employer", undefined, true)!;
    expect(es.links).toEqual([]);
    expect(es.ready.join(" ")).not.toMatch(/Government Gateway|National Insurance/);
    expect(es.ready).toContain("Your login for the tax office's online service");
    expect(ownerTaskIn("Pay the ICO data protection fee", undefined, true)!.links).toEqual([]);
    expect(ownerTaskIn("Register for AML supervision with the ICB", undefined, true)!.ready.join(" ")).toMatch(/else the country's supervisor/);
    expect(ownerTaskIn("Write a blog post", undefined, true)).toBeNull();
  });
  it("the board gives a Málaga plan's owner job no UK page", () => {
    const row = { seq: 1, title: "Register for tax and social security", workTitle: "Register the business as an employer for tax and social security", fieldId: "GN", typeCode: null, price: null, currency: "GBP", scope: null, criteria: [], phase: "ground", dependsOn: [], by: "you" };
    const plan = (objective: string) => ({ id: "p", objective, state: "draft", updated_at: new Date(), rows: [row], estimate: { priced: {} }, why: null, assumed: null }) as unknown as Parameters<typeof boardOf>[0];
    const yours = (o: string) => boardOf(plan(o), {}, {}).bricks[0]!.yours!;
    expect(yours("Open a restaurant in Málaga, Spain").links).toEqual([]);
    expect(yours("Open a restaurant in Leeds").links.map((l) => l.href)).toContain("https://www.gov.uk/register-employer");
  });
});
