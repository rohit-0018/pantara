import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import { SettledTape } from "../ui/market/SettledTape";
import type { Typical } from "@/modules/prices/queries";

const row = (over: Partial<Parameters<typeof SettledTape>[0]["rows"][number]> = {}) => ({ code: "J-1", title: "Audit", price: 50000n, currency: "GBP", field_id: "PR", hue_solid: "#2f6fed", hue_deep: "#1a3f8f", field_name: "Protocol Engineering", card_bg: null, demo: false, ...over });
const typical = (p50: bigint | null, thin = false): Typical => ({ currency: "GBP", p25: p50, p50, p75: p50, n: thin ? 2 : 12, thin, sample: [], weeks: null });
const draw = (rows: ReturnType<typeof row>[], t: Map<string, Typical>) => renderToStaticMarkup(<SettledTape rows={rows} typical={t} />);

describe("the tape's price against the typical one (Week 3 close QA, /wire)", () => {
  it("reads in whole percent against the median of its own field and currency", () => {
    expect(draw([row()], new Map([["PR:GBP", typical(30000n)]]))).toContain("▲67%<span class=\"sr-only\"> against the typical price");
    expect(draw([row({ price: 20000n })], new Map([["PR:GBP", typical(30000n)]]))).toContain("▼33%");
  });
  it("says nothing where the median is thin, in another currency, or the row is a demonstration", () => {
    for (const [r, t] of [[row(), new Map([["PR:GBP", typical(null, true)]])], [row({ currency: "USDC" }), new Map([["PR:GBP", typical(30000n)]])], [row({ demo: true }), new Map([["PR:GBP", typical(30000n)]])]] as const)
      expect(draw([r], t)).not.toContain("against the typical price");
  });
});
