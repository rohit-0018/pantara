// The standard pieces on a project (client call 2026-11-24, 01:22:35): those it lacks are greyed with Add; those it has are not shown.
import { describe, it, expect, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {}, push: () => {} }) }));
import { renderToStaticMarkup } from "react-dom/server";
import { StandardPieces } from "../ui/StandardPieces";
import { missingPieces, isSetUp, STANDARD_PIECES } from "../ui/standard-pieces";

describe("standard pieces", () => {
  it("finds what a project already has by its bricks, offers the rest with Add, and hides itself when nothing is missing", () => {
    // @spec design/calls/2026-11-24 01:22:35 · standard pieces greyed with Add
    const titles = ["Logo and brand guide", "Landing page for the launch", "Smart contract audit"];
    expect(missingPieces(titles).map((p) => p.key)).toEqual(["company", "legal", "money"]);
    const html = renderToStaticMarkup(<StandardPieces projectId="p-1" titles={titles} />);
    expect(html).toContain("Every business needs these");
    expect(html).toContain('aria-label="Add Company set-up"'); expect(html).not.toContain('aria-label="Add Branding"');
    expect(html).toContain('aria-label="We have Legal and compliance already"');
    expect(renderToStaticMarkup(<StandardPieces projectId="p-1" titles={STANDARD_PIECES.map((p) => p.title)} />)).toBe("");
  });

  it("leaves out what the business checks already show", () => {
    // @spec client chat 2026-12-04 · business checks on a project
    const html = renderToStaticMarkup(<StandardPieces projectId="p-1" titles={[]} omit={["website", "brand", "legal", "security"]} />);
    expect(html).toContain('aria-label="Add Company set-up"'); expect(html).toContain('aria-label="Add Accounts and payments"');
    expect(html).not.toContain('aria-label="Add Legal and compliance"'); expect(html).not.toContain('aria-label="Add Website"');
  });
  it("counts a company registration as the set-up, but not another registration (QA 2026-12-11)", () => {
    const company = STANDARD_PIECES.find((p) => p.key === "company")!.match;
    for (const t of ["Company registration and business bank account", "Registering a limited company", "Limited company formed", "Incorporation at Companies House"]) expect(company.test(t), t).toBe(true);
    for (const t of ["Food business registration with the council", "Anti-money-laundering registration with HMRC", "VAT registration"]) expect(company.test(t), t).toBe(false);
  });

  it("knows the set-up the cut planned in other words, by its type or its scope, and does not offer it again (tester 2026-12-12)", () => {
    // @spec tester 2026-12-12 · "Every business needs these" still said company set-up was missing after it was added
    const company = STANDARD_PIECES.find((p) => p.key === "company")!.match;
    for (const t of ["Form the limited company", "Set up a UK limited company", "Register as a sole trader", "Choose your legal structure", "Ltd set-up"]) expect(company.test(t), t).toBe(true);
    for (const t of ["Register company trademark", "Set up the company bank account", "Company logo"]) expect(company.test(t), t).toBe(false);
    expect(isSetUp({ title: "Get the business registered", typeCode: "LEG.EW.ENTITY" })).toBe(true);
    expect(isSetUp({ title: "Get the business registered", scope: "Register it at Companies House in your name." })).toBe(true);
    expect(isSetUp({ title: "Get the business registered", scope: null, typeCode: null })).toBe(false);
    expect(missingPieces([], ["company"]).map((p) => p.key)).not.toContain("company");
    expect(renderToStaticMarkup(<StandardPieces projectId="p-1" titles={["Get the business registered"]} has={["company"]} />)).not.toContain('aria-label="Add Company set-up"');
  });
});
