// A whole website made live by Pantara AI (Xeeno 2026-11-28: "an Apple-style showcase, completely working, each product" failed twice).
// Real credit: run only by name with a key. `CLAUDE_LIVE_TEST=true npx vitest run src/core/engine/__tests__/site-live.test.ts`
import { describe, it, expect } from "vitest";
import { env } from "@/core/env";
import { workWithClaude } from "../work";

describe.skipIf(!env().ANTHROPIC_API_KEY || !env().CLAUDE_LIVE_TEST)("a website, live", () => {
  it("makes a full product showcase page, whole, in time", async () => {
    const t = Date.now();
    const r = await workWithClaude({ objective: "A clone of an Apple-style website showcasing each product: mobile, laptop, iMac, iPad and accessories, completely working", title: "Apple-style product showcase website", what: "Sticky nav, a big section each for the phone, laptop, iMac, iPad and accessories, product pages", scope: null, criteria: ["Every product has its own section", "Navigation works"], visual: false, site: "website" });
    const html = r.outcome === "answered" ? r.html ?? "" : "";
    console.info(`site outcome=${r.outcome} secs=${Math.round((Date.now() - t) / 1000)} html=${html.length} closes=${/<\/html>\s*$/i.test(html.trim())} reason=${r.outcome !== "answered" ? (r as { reason?: string }).reason : ""} out=${r.usage?.outputTokens}`);
    expect(r.outcome).toBe("answered");
    expect(html.length).toBeGreaterThan(3000);
  }, 600_000);
});
