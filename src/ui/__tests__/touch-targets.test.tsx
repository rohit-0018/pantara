// @spec WCAG 2.2 · QA 15 Dec Q15-19: every button is 44 px to touch on a phone (under 768 px, as the tour reads a phone), small ones too
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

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
});
