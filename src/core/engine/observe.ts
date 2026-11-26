// One AI answer kept as evidence (GEO spec §9-12): the prompt asked as anyone would ask it, the raw reply, the pages it cites and the
// pages its search returned, kept apart. Over OpenRouter this is the model's API with OpenRouter's web plugin, never a consumer app.
import type { ObserveRequest, ObserveResult } from "../ports/engine";
import { modelKey } from "./keys";
import { anthropic, billedInput } from "./anthropic";
import { OPENROUTER_SEARCH, WEB_SEARCH, viaOpenRouter } from "./converse";

type Cite = { url?: string; title?: string };
type Block = { type: string; text?: string; citations?: Cite[]; content?: unknown };
const SYSTEM = "Answer the question as you would for anyone who asked it. Search the web when it helps, and cite the pages you used.";
const web = (c: Cite) => /^https?:\/\//i.test(c.url ?? "");

/** How the answer was collected, for every observation row (spec §4.4: an API answer is never a consumer app's). */
export const collectionMethod = (): string => (viaOpenRouter() ? "openrouter_messages_web_plugin" : "anthropic_messages_web_search");

export async function observeWithClaude(req: ObserveRequest): Promise<ObserveResult> {
  if (!modelKey()?.key) return { outcome: "error", reason: "no-model" };
  const res = await anthropic({ model: req.model, max_tokens: 1500, ...(viaOpenRouter() ? OPENROUTER_SEARCH : { tools: [WEB_SEARCH] }), system: SYSTEM, messages: [{ role: "user", content: req.prompt }] }, req.signal);
  if (!res.ok) return { outcome: "error", reason: `http_${res.status}` };
  const m = (await res.json()) as { content?: Block[]; usage?: { input_tokens?: number; output_tokens?: number } };
  const blocks = Array.isArray(m.content) ? m.content : [];
  const text = blocks.filter((b) => b.type === "text").map((b) => b.text ?? "").join("").trim();
  if (!text) return { outcome: "error", reason: "empty", usage: { inputTokens: billedInput(m.usage), outputTokens: m.usage?.output_tokens ?? 0, model: req.model } };
  const citations = blocks.flatMap((b) => (b.type === "text" ? (b.citations ?? []) : [])).filter(web).map((c) => ({ url: c.url!, title: c.title ?? null }));
  const retrieved = blocks.flatMap((b) => (b.type === "web_search_tool_result" && Array.isArray(b.content) ? (b.content as Cite[]) : [])).filter(web).map((c) => ({ url: c.url!, title: c.title ?? null }));
  return { outcome: "answered", text, citations, retrieved, raw: { content: blocks }, usage: { inputTokens: billedInput(m.usage), outputTokens: m.usage?.output_tokens ?? 0, model: req.model } };
}
