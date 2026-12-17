// Customer questions to track, suggested by the cheap model (GEO spec §6.1 "generates an initial prompt universe", §8.1 provenance): from
// the business's name, site, facts, market and competitors. Suggestions only: the member adds the ones it wants, and each stays marked
// "AI suggested", never presented as search demand (§8: "Do not treat LLM-generated prompts as actual demand").
import { modelFor } from "./routing";
import { anthropic, billedInput } from "./anthropic";
import { modelKey } from "./keys";
import type { Usage } from "../ports/engine";

export type PromptIdea = { text: string; topic: string; funnel: string; branded: boolean };
const FUNNEL = ["awareness", "discovery", "consideration", "comparison", "purchase", "post_purchase"];
const SCHEMA = { type: "object", additionalProperties: false, required: ["prompts"], properties: { prompts: { type: "array", maxItems: 12, items: { type: "object", additionalProperties: false, required: ["text", "topic", "funnel", "branded"],
  properties: { text: { type: "string" }, topic: { type: "string" }, funnel: { type: "string", enum: FUNNEL }, branded: { type: "boolean" } } } } } };

export async function suggestPromptsWithClaude(req: { business: string; site: string | null; facts: string | null; market: string | null; competitors: string[]; existing: string[]; signal?: AbortSignal }): Promise<{ ok: true; ideas: PromptIdea[]; usage: Usage } | { ok: false; reason: string }> {
  if (!modelKey()) return { ok: false, reason: "no-model" };
  const model = modelFor("suggest");
  const res = await anthropic({ model, max_tokens: 1500, output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
    system: [
      "Suggest the questions this business's customers would type into an AI assistant (ChatGPT, Gemini, Perplexity) when looking for what it offers.",
      "Mostly category questions that do not name the business (who to choose, where to buy, best options, comparisons), plus two or three that name it (reviews, prices, is it good).",
      "Natural, specific, the way a real customer writes; in the business's market and language; each under 120 characters. No duplicates of the existing ones.",
      "topic: two or three words grouping it; funnel: the buying stage; branded: true when it names the business.",
    ].join("\n"),
    messages: [{ role: "user", content: `Business: ${req.business}\nMarket: ${req.market ?? "not given"}\nWebsite text: ${(req.site ?? "not read").slice(0, 3000)}\nFacts: ${(req.facts ?? "none").slice(0, 2000)}\nCompetitors: ${req.competitors.join(", ") || "none named"}\nAlready tracked:\n${req.existing.map((e) => `- ${e}`).join("\n") || "none"}` }] }, req.signal, { background: true });
  if (!res.ok) return { ok: false, reason: `http_${res.status}` };
  const body = (await res.json()) as { content?: { type: string; text?: string }[]; usage?: Parameters<typeof billedInput>[0] & { output_tokens?: number } };
  try {
    const j = JSON.parse((body.content ?? []).filter((b) => b.type === "text").map((b) => b.text ?? "").join("")) as { prompts?: Record<string, unknown>[] };
    const seen = new Set(req.existing.map((e) => e.toLowerCase().trim()));
    const ideas = (j.prompts ?? []).map((p) => ({ text: String(p.text ?? "").trim().slice(0, 300), topic: String(p.topic ?? "").trim().slice(0, 60), funnel: FUNNEL.includes(String(p.funnel)) ? String(p.funnel) : "discovery", branded: p.branded === true }))
      .filter((p) => p.text.length >= 8 && !seen.has(p.text.toLowerCase()));
    return { ok: true, ideas, usage: { inputTokens: billedInput(body.usage), outputTokens: body.usage?.output_tokens ?? 0, model } };
  } catch { return { ok: false, reason: "bad-json" }; }
}
