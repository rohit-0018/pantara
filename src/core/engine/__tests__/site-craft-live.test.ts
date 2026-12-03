// Old prompt against site craft v1, live, for the owner's gate and the eval (design/09-ai.md "Site craft v1"). Real credit: only by name.
// `CLAUDE_LIVE_TEST=true npx vitest run src/core/engine/__tests__/site-craft-live.test.ts`
import { describe, it, expect } from "vitest";
import { writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { env } from "@/core/env";
import { anthropic } from "../anthropic";
import { workSystem, workWithClaude, brief, splitWork } from "../work";
import { sanitiseHtml } from "../html";
import { withKit } from "../site-craft";

// today's website parts, frozen before site craft v1
const OLD_WEBSITE_PARTS = [
  "This piece is the business's own website, finished and ready to publish as it is. Answer in exactly this order:",
  "1. One '# ' title line.",
  "2. Two to five short lines in markdown: what the site holds, then each detail you had to assume, for the business to check before it goes live.",
  "3. Exactly one ```html fenced block: one self-contained, responsive HTML document, mobile first, for this business: a hero with the offer and one call to action, then the sections its brief needs (the product or services and their features, offers or promotions, about, FAQs, contact with every detail given), and a footer. Polished, modern design with a clear palette and generous spacing; real copy for this business; CSS in one <style>; sections linked from a sticky <nav> by href=\"#id\". When the brief asks for several pages (one per product, say), make each a full page of its own inside the one document, shown by CSS :target (section:target) from the <nav>, the home page showing when none is targeted, so every page works without a script. No script of any kind, no on* attributes, no iframes, no external links, fonts, images or URLs: draw with CSS only (gradients, shapes; no <svg>, which is removed), and use system font stacks. Where the brand's logo goes, write <img src=\"{{logo}}\" alt=\"logo\">; that is the only placeholder: every other detail is written out as plausible words, never in braces. Where the brief wants a shop, checkout, subscriptions, accounts or bookings, show the products or plans with their prices and an enquiry button (mailto) in place of paying or signing in; a developer adds that later. Under 150 KB.",
].join("\n");

const BRIEF = { objective: "Ferrow Coffee is our small-batch roastery in Ancoats, Manchester, with a café at the front. Make our website: the coffees we roast now, a beans subscription (every 2 or 4 weeks, from £12 a bag), the café with its opening hours, wholesale for other cafés, and how to find us.", title: "Ferrow Coffee website", what: null, scope: null, criteria: [], visual: false, site: "website" as const };

describe.skipIf(!env().ANTHROPIC_API_KEY || !env().CLAUDE_LIVE_TEST)("site craft, live", () => {
  it("makes the same brief with the old prompt and the new, and writes both pages out", async () => {
    const out = join(tmpdir(), "site-craft-live"); mkdirSync(out, { recursive: true });
    const model = env().ENGINE_MODEL_SITE ?? env().ENGINE_MODEL;
    const oldSystem = workSystem(false, false, false).replace("\nDo not include any SVG or images.", `\n${OLD_WEBSITE_PARTS}`);
    const res = await anthropic({ model, max_tokens: 32000, system: oldSystem, messages: [{ role: "user", content: brief(BRIEF) }] });
    const j = (await res.json()) as { content?: { type: string; text?: string }[] };
    const old = sanitiseHtml(splitWork((j.content ?? []).map((b) => b.text ?? "").join(""), "Ferrow", false).html);
    const now = await workWithClaude({ ...BRIEF, model });
    const fresh = now.outcome === "answered" ? withKit(sanitiseHtml(now.html ?? null)) : null;
    if (old) writeFileSync(`${out}/old.html`, old);
    if (fresh) writeFileSync(`${out}/new.html`, fresh);
    expect(fresh).toBeTruthy();
  }, 900_000);
});
