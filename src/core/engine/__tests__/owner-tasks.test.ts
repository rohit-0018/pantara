// @spec Checklist 22-23 · "You" jobs come with the right body's details, and only the owner's own acts are theirs (QA 2026-12-14 B)
import { describe, it, expect } from "vitest";
import { ownerTask, aiMode } from "../cut";

const hrefs = (t: string, workTitle?: string) => ownerTask(t, { workTitle })?.links.map((l) => l.href) ?? null;

describe("the owner's own acts", () => {
  it("gives HMRC's checklist and link only when HMRC is the supervisor, and a neutral page for a professional body", () => {
    expect(hrefs("Register for AML supervision with HMRC")).toEqual(["https://www.gov.uk/guidance/money-laundering-regulations-register-with-hmrc"]);
    for (const t of ["Register for AML supervision with the ICB", "AML supervision with ICAEW", "Register with ACCA for money laundering supervision", "Get anti-money-laundering supervision with HMRC, AAT or ICB", "AML supervision registration", "Register for AML supervision"]) {
      expect(hrefs(t), t).toEqual(["https://www.gov.uk/guidance/money-laundering-regulations-who-needs-to-register"]);
      expect(ownerTask(t)!.ready.join(" "), t).not.toMatch(/HMRC asks/);
    }
  });
  it("leaves bookkeeping set-up that only names the bank account to whoever does it, and still opens the account", () => {
    expect(ownerTask("Bookkeeping set-up", { workTitle: "Set up bookkeeping software with bank feeds from the business bank account" })).toBeNull();
    expect(aiMode("GN", "Bookkeeping set-up", { workTitle: "Set up bookkeeping software with bank feeds from the business bank account" })).toBeNull(); // still a person's
    for (const t of ["Set up the bank account feed in Xero", "Set up the bank account reconciliation in Xero", "Set up a bank account in the accounting software"]) expect([t, ownerTask(t)]).toEqual([t, null]);
    for (const t of ["Open a business bank account", "Open a business bank account for the practice", "Open a new multi-currency business bank account", "Open a new joint business bank account", "Set up the cafe's business bank account", "Apply for a business bank account with Starling", "Open a business bank account and link it to Xero", "Business bank account"]) expect(ownerTask(t), t).not.toBeNull();
  });
  it("reads a company's tax registration as Corporation Tax, not forming the company", () => {
    expect(hrefs("Register the company for tax with HMRC")).toEqual(["https://www.gov.uk/corporation-tax"]);
    for (const t of ["Register the practice with HMRC for tax", "Register the business for tax with HMRC"]) {
      expect(hrefs(t), t).toEqual(["https://www.gov.uk/corporation-tax", "https://www.gov.uk/register-for-self-assessment"]);
      expect(aiMode("GN", t), t).toBeNull();
    }
    for (const t of ["Register the business", "Register your company", "Registration of the limited company"]) expect(hrefs(t), t).toContain("https://www.gov.uk/limited-company-formation");
  });
  it("keeps a standalone food registration the owner's and a company set-up with its filing the market's, as #113 wrote", () => {
    expect(hrefs("Register the cafe as a food business")).toEqual(["https://www.gov.uk/food-business-registration"]);
    expect(ownerTask("Limited company formed and filed")).toBeNull();
  });
});
