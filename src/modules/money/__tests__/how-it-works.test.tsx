// How it works on Money, drawn as the road money travels with the last payment as its paper beside it (the owner 2026-12-07: "do how it
// works the same way" as the invoice book). Drawn from plain values; no database.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ usePathname: () => "/money", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import { Journey } from "../ui/money/Journey";
import { Cascade } from "../ui/money/Cascade";
import type { MoneyBoard } from "../money-queries";

const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ");

describe("how money moves", () => {
  it("is four stops in order, with a switch for how the buyer pays; card is the one open", () => {
    const html = renderToStaticMarkup(<Journey />);
    const said = text(html);
    expect(said).toMatch(/1 Paid in .* 2 Held .* 3 Released .* 4 Paid out/);
    expect(said).toContain("The buyer pays by card.");
    expect(said).toContain("Pantara is not a party to the work.");
    for (const rail of ["Card", "Bank transfer", "USDC"]) expect(html).toContain(`>${rail}</button>`);
    expect(html).toMatch(/aria-pressed="true"[^>]*>Card<\/button>/);
    expect((html.match(/class="j-road/g) ?? []).length).toBe(3); // a road between each pair of stops, none after the last
    expect(said).not.toMatch(/[—–]|--/);
  });

  it("the last payment is a paper: who took what, each with its share, and the total; nothing settled says so", () => {
    const c = {
      code: "J-PRAAAAB", title: "Sequencer status page", currency: "GBP", amount: 250000n, iAmPayer: false, pending: false, payee: "Dev Co", payer: "Northwind Labs",
      parts: [
        { key: "holder", label: "The holder", who: "Dev Co", face: null, value: 243750n, why: "" },
        { key: "fee", label: "Platform fee", who: "Pantara", value: 6250n, why: "" },
      ],
    } as unknown as MoneyBoard["cascade"];
    const html = renderToStaticMarkup(<Cascade c={c} />);
    const said = text(html);
    expect(html).toContain('class="inv-stamp" data-state="paid"');
    expect(said).toContain("Released");
    expect(said).toContain("Sequencer status page");
    expect(said).toMatch(/The holder Dev Co 97\.5% £2,437\.50/);
    expect(said).toMatch(/Platform fee Pantara 2\.5% £62\.50/);
    expect(said).toMatch(/Total £2,500/);
    expect(said).not.toContain("J-PRAAAAB"); // the code is the link's address, never its words
    expect(text(renderToStaticMarkup(<Cascade c={null} />))).toContain("Nothing has settled yet");
  });
});
