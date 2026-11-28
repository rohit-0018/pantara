// Suggested customer questions on the live cheap model (GEO G9). Live only.
import { it, expect } from "vitest";
import { suggestPromptsWithClaude } from "@/core/engine/suggest-prompts";
import { env } from "@/core/env";

const live = !!env().ANTHROPIC_API_KEY && env().CLAUDE_LIVE_TEST && env().ENGINE_ADAPTER === "claude";
it.skipIf(!live)("suggests natural customer questions, mostly unbranded, none already tracked", async () => {
  const r = await suggestPromptsWithClaude({ business: "Monmouth Coffee", site: "Monmouth Coffee Company. Roasters of speciality coffee since 1978. Shops in Covent Garden, Borough Market and Bermondsey.", facts: "Shops in Covent Garden and Borough Market.", market: "GB", competitors: ["Origin Coffee", "Square Mile Coffee"], existing: ["Best independent coffee roasters in London"] });
  console.log("ideas", JSON.stringify(r.ok ? r.ideas : r));
  expect(r.ok).toBe(true);
  if (!r.ok) return;
  expect(r.ideas.length).toBeGreaterThanOrEqual(6);
  expect(r.ideas.filter((i) => !i.branded).length).toBeGreaterThan(r.ideas.length / 2);
  expect(r.ideas.some((i) => i.text.toLowerCase() === "best independent coffee roasters in london")).toBe(false);
}, 120_000);
