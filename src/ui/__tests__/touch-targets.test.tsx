// @spec WCAG 2.2 · QA 15 Dec Q15-19: every button is 44 px to touch on a phone (under 768 px, as the tour reads a phone), small ones too
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import path from "node:path";

vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));

import { Button, ButtonLink } from "../prim";
import { PHONE } from "@/modules/accounts/ui/tour/steps";

describe("touch targets on a phone", () => {
  it("gives Button and ButtonLink 44 px below the tour's phone width, at every size but the 48 px one", () => {
    expect(PHONE).toBe(768); // Tailwind's md: max-md is below it
    for (const size of ["sm", "md"] as const) {
      expect(renderToStaticMarkup(<Button size={size}>Go</Button>)).toContain("max-md:min-h-11");
      expect(renderToStaticMarkup(<ButtonLink href="/work" size={size}>Open My Work</ButtonLink>)).toContain("max-md:min-h-11");
    }
    expect(renderToStaticMarkup(<Button size="lg">Go</Button>)).toContain("h-12");
  });
  // @spec QA 16 Dec 3 · Change it, the Change the figures summary and the template's Close are 44 px to touch
  it("gives the plan's small controls 44 px on touch", () => {
    const src = (f: string) => readFileSync(path.resolve(__dirname, "../../modules", f), "utf8");
    expect(src("agent/ui/board/WhyJobs.tsx")).toMatch(/const CHANGE = "[^"]*\btap-44\b/);
    expect(src("studio/ui/StartMoney.tsx")).toMatch(/<summary className="[^"]*\btap-44\b[^"]*">Change the figures/);
    expect(src("studio/ui/templates/TemplateFlow.tsx")).toMatch(/aria-label="Close" className="[^"]*\btap-44 pointer-coarse:w-11\b/);
  });
  // @spec QA 17 Dec · the bar's Ask Pantara AI (icon only on a phone) is 44 px wide; Switch it on links are 44 px tall
  it("gives the bar's Ask Pantara AI a 44 px circle on a phone (#152: size-11) and the switch ideas' links a 44 px height", () => {
    expect(readFileSync(path.resolve(__dirname, "../AskPantara.tsx"), "utf8")).toMatch(/className="tap-44 [^"]*\bmax-sm:size-11\b/);
    expect(readFileSync(path.resolve(__dirname, "../../modules/projects/ui/SwitchIdeas.tsx"), "utf8")).toMatch(/<Link href=\{s\.where\} className="tap-44 /);
  });
  // @spec QA 17 Dec · the tour's Skip and the links in a job's status sentence are 44 px to touch on a phone
  it("gives the tour's Skip a 44 px width and the job sentence's links a 44 px height", () => {
    const tour = readFileSync(path.resolve(__dirname, "../../modules/accounts/ui/tour/tour.css"), "utf8");
    expect(tour.slice(tour.lastIndexOf("@media (max-width: 767px)"))).toMatch(/\.tour-skip \{ min-width: 44px;/);
    expect(readFileSync(path.resolve(__dirname, "../../modules/jobs/ui/JobSituation.tsx"), "utf8")).toContain("max-md:[&_a]:py-[14px]"); // 17 px of text + 2 × 14 (measured in Chromium and WebKit)
  });
  // @spec QA 18 Dec H5-H7 · Money & profit's summaries, the routing and sector field chips and Sign in with LinkedIn are 44 px to touch
  it("gives Money & profit's summaries, the field chips and the LinkedIn button 44 px on touch", () => {
    const src = (f: string) => readFileSync(path.resolve(__dirname, "..", f), "utf8");
    expect(src("../modules/projects/ui/MoneyProfit.tsx")).toMatch(/<summary className="[^"]*\btap-44\b[^"]*">\{x\.result/);
    expect(src("../modules/projects/ui/MoneyProfit.tsx")).toMatch(/<summary className="[^"]*\btap-44\b[^"]*">Your estimates/);
    expect(src("../modules/jobs/ui/RoutingRoom.tsx")).toMatch(/<label key=\{f\.id\} className="tap-44 inline-flex/);
    expect(src("TaxonomyPickers.tsx")).toMatch(/<label key=\{f\.id\} className=\{`tap-44 inline-flex/);
    expect(src("../modules/accounts/ui/onboarding/LinksStep.tsx")).toMatch(/className="tap-44 [^"]*h-10[^"]*">Sign in with LinkedIn/);
    // a checkbox label's own 32px rule (0,1,2) beats a bare .tap-44 (0,1,0), so the coarse rule names the label too (QA 18 Dec F1)
    const css = readFileSync(path.resolve(__dirname, "../../app/globals.css"), "utf8");
    expect(css).toContain('label:has(> input[type="checkbox"]) { min-height: 32px;');
    expect(css).toMatch(/@media \(pointer: coarse\) \{[^}]*label\.tap-44:has\(> input\[type="checkbox"\]\)[^{]*\{ min-height: 44px; \}/);
  });
});
