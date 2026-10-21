// The member's currency beside every figure in another one (Settings, "Currency"): the day's rates are fetched and kept, a figure is said
// about in the member's currency, and one already in it, or with no rate, says nothing more.
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { db } from "@/core/db/client";
import { enqueue, runOnce } from "@/core/jobs";
import { convertMinor, fxRates, aboutIn, type Rates } from "@/core/fx";
import { FxProvider, Amount, Sums } from "@/ui/Approx";
import { Money } from "@/ui/proto";
import { setFxFetchForTests } from "../jobs";

const RATES: Rates = { EUR: 1, GBP: 0.84, USD: 1.12, USDC: 1.12 };
const html = (to: string, node: React.ReactNode, rates = RATES) => renderToStaticMarkup(<FxProvider to={to} rates={rates}>{node}</FxProvider>);

describe("currency of the member", () => {
  it("converts by the euro rates, in whole units, and not without a rate", () => {
    expect(convertMinor(850000n, "GBP", "USD", RATES)).toBe(1133300n); // £8,500 → $11,333
    expect(convertMinor(850000n, "GBP", "GBP", RATES)).toBe(850000n);
    expect(convertMinor(100n, "GBP", "JPY", RATES)).toBeNull();
  });

  it("a figure in another currency says about what it is in the member's; in theirs, or with no rate, nothing more", () => {
    expect(html("USD", <Amount minor={850000n} currency="GBP" />)).toContain("£8,500<span");
    expect(html("USD", <Amount minor={850000n} currency="GBP" />)).toContain("≈ $11.3k");
    expect(html("USD", <Amount minor={95000n} currency="GBP" />)).toContain("≈ $1,267");
    expect(html("GBP", <Amount minor={850000n} currency="GBP" />)).toBe("£8,500");
    expect(html("USD", <Amount minor={850000n} currency="GBP" />, {})).toBe("£8,500");
    expect(html("EUR", <Money minor={850000n} currency="GBP" />)).toContain("≈ €10.1k");
    expect(html("USD", <Sums by={{ GBP: 400000n, EUR: 0n }} />)).toContain("£4,000");
    expect(html("USD", <Sums by={{ GBP: 400000n, EUR: 0n }} />)).not.toContain("€");
  });

  it("fx.refresh keeps the day's rates, and a sentence says the member's currency", async () => {
    setFxFetchForTests((async (u: string) => {
      expect(String(u)).toContain("base=EUR");
      return new Response(JSON.stringify({ date: "2026-10-20", rates: { GBP: 0.84, USD: 1.12 } }), { status: 200 });
    }) as unknown as typeof fetch);
    try {
      await enqueue("fx.refresh"); await runOnce(10_000, "t");
      const rows = await db().selectFrom("fx_rates").select(["currency", "per_eur"]).orderBy("currency").execute();
      expect(rows.map((r) => [r.currency, Number(r.per_eur)])).toEqual([["GBP", 0.84], ["USD", 1.12]]);
      const r = await fxRates();
      expect(r.USDC).toBe(1.12);
      expect(await aboutIn(850000n, "GBP", "USD")).toBe(" (about $11,333)");
      expect(await aboutIn(850000n, "GBP", "GBP")).toBe("");
    } finally { setFxFetchForTests(null); }
  });
});
