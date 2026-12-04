// The Capital tab laid out as the Market (client call 2026-11-26, 8:17: "similar to the market but with capital bricks ... KYC, third-party
// services"): its readings and order in the left column, and Verify for Capital as the first step in, placed but not wired: pressing it
// says Coming soon in place and never claims a check started.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
vi.mock("next/form", () => ({ default: ({ children, action, ...p }: { children: React.ReactNode; action: string }) => <form action={action} {...p}>{children}</form> }));

import { CapitalNav, CapitalLocked, CapitalFacts, CapitalSearch, type CapitalReading } from "@/app/(member)/capital/capital-ui";

const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const readings: CapitalReading[] = [
  { id: "open", name: "Open now", n: 4, sub: "every open raise you may read", href: "/capital", tone: "#34d399", on: true },
  { id: "soon", name: "Closing soon", n: 1, sub: "closing within 7 days", href: "/capital?soon=1", tone: "#fbbf24", on: false },
];

describe("Capital reads like the Market", () => {
  it("the column: its name, a search that stays on Capital, the readings with their counts, the order, raising, the facts", () => {
    const html = renderToStaticMarkup(<CapitalNav readings={readings} sort="rated" sortHref={(s) => `/capital?sort=${s}`} search={<CapitalSearch q="solar" />} raise facts={<CapitalFacts open={4} fee="£500" free={2} />} />);
    expect(html).toMatch(/<h1[^>]*>Capital markets<\/h1>/); // "Capital markets" (the client via the owner, 2026-12-04)
    expect(html).toContain('action="/capital"');
    expect(html).toContain('value="solar"');
    expect(html).toContain('aria-current="true" class="block"'); // the reading that is on
    expect(text(html)).toContain("Closing soon 1");
    expect(html).toContain('href="/capital?sort=newest"');
    expect(html).toContain('href="/studio?new=1"');
    expect(text(html)).toContain("£500 flat per raise, paid at posting");
    expect(html).not.toContain("font-mono");
  });
  it("locked: Verify for Capital first, a button that only says Coming soon when pressed; the investor check that works today; the plans", () => {
    const html = renderToStaticMarkup(<CapitalLocked />);
    expect(html).toMatch(/<button type="button"[^>]*>Verify for Capital<\/button>/);
    expect(html).toMatch(/role="status" aria-live="polite"[^>]*><\/span>/); // nothing said until it is pressed, and then only "Coming soon"
    expect(html).toContain('href="/settings#verification"');
    expect(html).toContain('href="/premium"');
    expect(text(html)).not.toMatch(/[—–]|--/);
  });
});
