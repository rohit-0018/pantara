// The answer classifier on the live cheap model (GEO spec §32): strict JSON, a reading per brand, quotes taken from the answer. Live only.
import { it, expect } from "vitest";
import { assessWithClaude } from "@/core/engine/assess";
import { validateAssessment, validateClaims } from "@/modules/seo/ai-assess";
import { env } from "@/core/env";

const live = !!env().ANTHROPIC_API_KEY && env().CLAUDE_LIVE_TEST && env().ENGINE_ADAPTER === "claude";
const ANSWER = `Here are some great coffee spots in Shoreditch:

1. **Grind Shoreditch** – Popular for its espresso martinis and buzzy atmosphere, though it can get crowded.
2. **Ozone Coffee Roasters** – Roasts on site; excellent filter coffee and brunch.
3. **Bean & Co** – A smaller independent café with friendly staff and good single-origin beans, but limited seating.

If you want somewhere to work, Ozone is my top recommendation.`;

it.skipIf(!live)("reads each brand with a faithful quote that passes validation", async () => {
  const brands = [{ id: "t", name: "Bean & Co", aliases: [] }, { id: "g", name: "Grind", aliases: [] }, { id: "k", name: "Kiln Coffee", aliases: [] }];
  const r = await assessWithClaude({ prompt: "Best coffee in Shoreditch", answer: ANSWER, brands });
  console.log("assess", JSON.stringify(r));
  expect(r.outcome).toBe("answered");
  if (r.outcome !== "answered") return;
  const c = validateAssessment(ANSWER, r.items, brands.map((b) => b.id), new Set(["t", "g"]));
  console.log("checked", JSON.stringify(c.map((x) => [x.brandId, x.present, x.strength, x.brandTone, x.valid, x.flags])));
  expect(c.find((x) => x.brandId === "t")).toMatchObject({ present: true, valid: true });
  expect(c.find((x) => x.brandId === "k")).toMatchObject({ present: false, valid: true });
}, 120_000);

it.skipIf(!live)("reads claims about the business against its facts (G8)", async () => {
  const brands = [{ id: "t", name: "Bean & Co", aliases: [] }, { id: "g", name: "Grind", aliases: [] }];
  const r = await assessWithClaude({ prompt: "Best coffee in Shoreditch", answer: ANSWER + "\n\nBean & Co opens at 10am and a flat white there costs about £4.", brands, targetId: "t", facts: "Bean & Co opens at 7am every day. Flat white £3.40. Seating for 40." });
  console.log("claims", JSON.stringify(r.outcome === "answered" ? r.claims : r));
  expect(r.outcome).toBe("answered");
  if (r.outcome !== "answered") return;
  const c = validateClaims(ANSWER + "\n\nBean & Co opens at 10am and a flat white there costs about £4.", r.claims ?? [], true);
  expect(c.some((x) => x.valid && /10am|open/i.test(x.claim) && ["incorrect", "outdated"].includes(x.accuracy))).toBe(true);
}, 120_000);

