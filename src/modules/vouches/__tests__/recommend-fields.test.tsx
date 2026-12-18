// @spec Checklist 86 · a recommendation is in a field; the fields they work in come first (live check 2026-12-18: an audit firm was
// recommended for Business plans, the catalogue's first field)
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {}, push: () => {} }), usePathname: () => "/record/x", useSearchParams: () => new URLSearchParams() }));
vi.mock("@/app/_actions/vouches", () => Object.fromEntries(["confirmClaimAction", "reportClaimAction", "askVouchAction", "proveClaimAction", "removeClaimAction", "addClaimAction", "recommendAction", "answerAskAction", "correctAskAction", "declineAskAction", "takeCorrectionAction", "withdrawAskAction", "withdrawVouchAction"].map((k) => [k, async () => ({ ok: true })])));

import { Recommend, recommendFields } from "../ui/Claims";

const catalogue = [{ id: "BP", name: "Business plans" }, { id: "OP", name: "Operations" }, { id: "SC", name: "Smart contracts" }, { id: "AU", name: "Audits" }];

describe("the fields a recommendation offers", () => {
  it("puts the company's own fields first, in the record's order, and every other field after", () => {
    const { own, rest } = recommendFields(catalogue, ["SC", "AU"]);
    expect(own.map((f) => f.id)).toEqual(["SC", "AU"]);
    expect(rest.map((f) => f.id)).toEqual(["BP", "OP"]);
  });
  it("ignores a field not in the catalogue, or named twice, and keeps the catalogue whole when they show none", () => {
    expect(recommendFields(catalogue, ["XX", "AU", "AU"]).own.map((f) => f.id)).toEqual(["AU"]);
    expect(recommendFields(catalogue).own).toEqual([]);
    expect(recommendFields(catalogue).rest).toHaveLength(4);
  });
  it("draws their fields as the first group, so the field picked unless changed is one they work in", () => {
    const html = renderToStaticMarkup(<Recommend toCompanyId="c" name="Kestrel Audits" fields={catalogue} theirs={["SC"]} />);
    expect(html).toMatch(/<optgroup label="What they do"><option value="SC">Smart contracts<\/option><\/optgroup><optgroup label="Other fields"><option value="BP">/);
  });
  it("is the plain list when the record shows no fields of theirs", () => {
    const html = renderToStaticMarkup(<Recommend toCompanyId="c" name="Kestrel Audits" fields={catalogue} />);
    expect(html).not.toContain("optgroup");
    expect(html.indexOf('value="BP"')).toBeLessThan(html.indexOf('value="SC"'));
  });
});
