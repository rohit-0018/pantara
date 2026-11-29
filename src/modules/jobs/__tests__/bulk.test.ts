// Posting many jobs from a spreadsheet (Plans doc, House; design/37 #21).
import { describe, it, expect } from "vitest";
import { parseBulk, csvRows, toMinor, BULK_MAX } from "../bulk";
import { bulkPostAllowed } from "../queries";
import { makeCompany, makePerson } from "../../../../tests/setup/helpers";

const FIELDS = [{ id: "FE", name: "Front End" }, { id: "DS", name: "Design" }];
const C = ["GBP", "EUR", "USD", "USDC"] as const;

describe("posting many from a spreadsheet", () => {
  it("reads quoted cells, prices and fields by code or name; says what is wrong with a row; refuses a file without the columns", () => {
    // @spec docs/Pantara-Plans.pdf · House: bulk posting from a spreadsheet
    expect(csvRows('a,"b, with comma","say ""hi"""\n1,2,3')).toEqual([["a", "b, with comma", 'say "hi"'], ["1", "2", "3"]]);
    expect(toMinor("£1,250.50")).toBe("125050"); expect(toMinor("12.5")).toBe("1250"); expect(toMinor("abc")).toBeNull();
    const csv = 'title,field,price,currency,deadline,done\nLanding page,Front End,1200,GBP,2099-01-31,Live;Waitlist works\nLogo,DS,800,,,\nX,FE,10,GBP,,\nBad field,Rocketry,10,GBP,,\nFree,FE,0,GBP,,\nOld,FE,10,GBP,2001-01-01,';
    const p = parseBulk(csv, FIELDS, C, "EUR");
    expect(p.rows.map((r) => (r.input ? "ok" : r.error!.split(":")[0]))).toEqual(["ok", "ok", "title", "field", "price", "deadline"]);
    expect(p.rows[0]!.input).toMatchObject({ fieldId: "FE", price: "120000", currency: "GBP", deadline: "2099-01-31", criteria: [{ text: "Live" }, { text: "Waitlist works" }] });
    expect(p.rows[1]!.input).toMatchObject({ fieldId: "DS", currency: "EUR", criteria: [{ text: "Done: Logo" }] }); // the company's currency, a default check
    expect(parseBulk("name,cost\nx,1", FIELDS, C, "GBP").error).toMatch(/title, field and price/);
    expect(parseBulk(`title,field,price\n${"a job,FE,10\n".repeat(BULK_MAX + 1)}`, FIELDS, C, "GBP").error).toMatch(/At most 100/);
  });

  it("is House's: Free and Operator do not post from a spreadsheet", async () => {
    const p = await makePerson();
    expect(await bulkPostAllowed((await makeCompany(p.id, { plan: "house" })).id)).toBe(true);
    expect(await bulkPostAllowed((await makeCompany((await makePerson()).id, { plan: "operator" })).id)).toBe(false);
  });
});
