// How long a big website takes on prod's model (2026-11-28: the apple-style showcase failed four times). Live only: tests/live/evals.sh <this file>.
import { it, expect } from "vitest";
import { workWithClaude } from "@/core/engine/work";
import { env } from "@/core/env";

const live = !!env().ANTHROPIC_API_KEY && env().CLAUDE_LIVE_TEST && env().ENGINE_ADAPTER === "claude";

it.skipIf(!live)("times a multi-product showcase site", async () => {
  const t0 = Date.now(); let chars = 0;
  const r = await workWithClaude({ objective: "I want you to create a clone of apple.com website and show it in you e2b sandbox and it should be completely working showcasing each product mobile, laptop, iMac, iPad, and other accessories.",
    title: "Apple-style product showcase website", what: "A complete, working single-file website in an Apple-like style: sticky nav, a section for each product line", scope: null, criteria: ["Every product line has its own section", "Works on its own"],
    visual: false, site: "website", model: env().ENGINE_MODEL, onText: (s) => { chars = s.length; } });
  const s = Math.round((Date.now() - t0) / 1000);
  console.log("site timing", JSON.stringify({ outcome: r.outcome, seconds: s, chars, html: r.outcome === "answered" ? (r as { html?: string }).html?.length ?? 0 : 0, reason: r.outcome !== "answered" ? (r as { reason: string }).reason : null, usage: r.usage }));
  expect(r.outcome).toBe("answered");
}, 1_200_000);
