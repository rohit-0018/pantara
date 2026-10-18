import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }));
import { TermsMd, CustodyToday } from "../ui/TermsMd";
import { TERMS_V1 } from "../../../../db/seed/system/terms";

describe("the draft terms and how money sits today (27 R-8)", () => {
  it("the note stands under the Money heading, before the draft's sentence, and says which arrangement each describes", () => {
    const html = renderToStaticMarkup(<TermsMd body={TERMS_V1.body_md} today={<CustodyToday card={false} />} />);
    const heading = html.indexOf(">Money</h3>"), note = html.indexOf("Today, before the draft below applies."), draft = html.indexOf("Pantara does not hold your money.");
    expect(heading).toBeGreaterThan(-1);
    expect(note).toBeGreaterThan(heading);
    expect(draft).toBeGreaterThan(note);
    expect(html).toContain("Held money sits with Pantara, paid in by bank transfer");
    expect(html).toContain("that provider is not live yet");
    expect(html.indexOf(">Your record</h3>")).toBeGreaterThan(draft);
  });

  it("the legal text is unchanged, and a draft with no Money heading still carries the note, at its end", () => {
    const html = renderToStaticMarkup(<TermsMd body={TERMS_V1.body_md} />);
    expect(html).toContain("Pantara does not hold your money. Funds held against a job are held by a regulated payment provider");
    expect(html).not.toContain("Today, before");
    const other = renderToStaticMarkup(<TermsMd body={"# Terms\n\n## Conduct\nBe fair."} today={<CustodyToday card />} />);
    expect(other.indexOf("Today, before")).toBeGreaterThan(other.indexOf("Be fair."));
  });
});
