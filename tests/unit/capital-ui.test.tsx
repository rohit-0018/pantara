// The Capital tab laid out as the Market (client call 2026-11-26, 8:17: "similar to the market but with capital bricks ... KYC, third-party
// services"): its readings and order in the left column, and Verify for Capital as the first step in, placed but not wired: pressing it
// says Coming soon in place and never claims a check started.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
vi.mock("next/form", () => ({ default: ({ children, action, ...p }: { children: React.ReactNode; action: string }) => <form action={action} {...p}>{children}</form> }));

vi.mock("next/navigation", () => ({ usePathname: () => "/capital", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import { CapitalNav, CapitalLocked, CapitalFacts, CapitalSearch, CapitalMonthCard, type CapitalReading } from "@/app/(member)/capital/capital-ui";
import { RaiseCard } from "@/modules/jobs/ui/market/RaiseCard";
import type { PostRow } from "@/modules/jobs/ui/market/JobPost";
import type { Facts } from "@/modules/jobs/ui/market/MarketCard";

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
  it("a raise is its own card: the raiser and their score, the amount sought, the pitch, the badges, the three ratings, the documents, the way in (Capital Tab \"Viewing a raise\")", () => {
    // @spec docs/Pantara-Capital-Tab.pdf · Viewing a raise: "every raise's card in the tab, with the company ... the amount sought ... the raiser's badges and trust score, how complete the documents are, its ratings"
    const j = { id: "j1", code: "J-CPAAAAB", title: "Seed round: indexing", state: "open", field_id: "CP", field_name: "Capital", hue_room: "#fff7e0", hue_deep: "#7d5d0d", price: 75000000n, currency: "GBP",
      deadline: new Date(Date.now() + 20 * 86400_000), posted_at: new Date(Date.now() - 2 * 86400_000), poster_name: "Northwind Labs", poster_handle: "northwind", poster_score: 54, poster_face: null, poster_logo: null,
      demo: false, company_id: "c1", card_bg: null, description: "Raising to take the indexer from three chains to twelve.", poster_accredited: true } as unknown as PostRow & { poster_accredited: boolean };
    const facts = { funded: new Set(), saved: new Set(), looks: new Map([["j1", 5]]), waits: new Map(), steps: new Map(), recut: new Map(), docs: new Map([["j1", 2]]) } as unknown as Facts;
    const html = renderToStaticMarkup(<RaiseCard j={j} solids={new Map()} facts={facts} tally={{ recommend: 3, neutral: 1, reject: 0 }} stage="Diligence" tz="UTC" now={Date.now()} canSave />);
    const said = text(html);
    expect(said).toContain("Northwind Labs Score 54");
    expect(said).toContain("Diligence"); // where it stands in the reader's own pipeline
    expect(said).toContain("sought");
    expect(said).toContain("Raising to take the indexer from three chains to twelve.");
    expect(said).toContain("Checked by Pantara");
    expect(said).toContain("Accredited raiser");
    expect(html).toContain('aria-label="Ratings: 3 recommend, 1 neutral, 0 reject"');
    expect(said).toMatch(/Documents\s+2 of 3/);
    expect(said).toContain("5 views");
    expect(html).toContain('href="/jobs/J-CPAAAAB"');
    expect(said).not.toContain("J-CPAAAAB"); // the code is the address, never the words
    expect(html.replace(/rounded-\[7px\] font-mono/g, "")).not.toContain("font-mono"); // the field mark (ui/proto) is an icon; its code is read aloud only
    expect(said).not.toMatch(/[—–]|--/);
  });
  it("the last 30 days sit in the column as a small card", () => {
    const html = renderToStaticMarkup(<CapitalMonthCard m={{ opened: 4, closed: 1, ratings: 9, recommend: 6, top: { code: "J-CPAAAAB", title: "Seed round" } }} />);
    expect(text(html)).toMatch(/Last 30 days New raises 4 Closed 1 Ratings 9 Recommended 6/);
    expect(html).toContain('href="/jobs/J-CPAAAAB"');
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
