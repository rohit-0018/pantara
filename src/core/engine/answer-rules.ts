// The deterministic assistant: a fixed set of question shapes mapped to tools; anything else is refused by name (design/09 §rules).
import type { AnswerRequest, AnswerResult } from "../ports/engine";

const SHAPES: { test: RegExp; tool: string; args: (m: RegExpMatchArray) => Record<string, unknown> }[] = [
  { test: /\bdraft\b.*?\bjob\b(?:\s*(?:for|to|about|:))?\s*(.+)/i, tool: "draft_job", args: (m) => ({ brief: m[1] }) },
  { test: /\bcompare\b\s+(.+?)\s+over\s+(\d+)\s+and\s+(\d+)\s+days/i, tool: "compare_periods", args: (m) => ({ field: m[1], daysA: Number(m[2]), daysB: Number(m[3]) }) },
  { test: /\bcompare\b.*?@?([a-z0-9 &-]{3,}?)\s+(?:and|vs\.?|with|to)\s+@?([a-z0-9 &-]{3,}?)\s*\??$/i, tool: "compare", args: (m) => ({ a: m[1]!.trim(), b: m[2]!.trim() }) },
  { test: /\bopen jobs?\b.*?\b(?:in|for)\s+([a-z &]+?)\s+(?:pay|paying|are worth)\b.*?\b(?:most|highest|best)/i, tool: "top_open_jobs", args: (m) => ({ field: m[1] }) },
  { test: /\b(?:highest|best|top)[- ]?(?:paid|paying)\b.*?\bopen jobs?\b.*?\b(?:in|for)\s+([a-z &]+?)\s*\??$/i, tool: "top_open_jobs", args: (m) => ({ field: m[1] }) },
  { test: /\bwhat does\s+([a-z &]+?)\s+(?:pay|cost|settle|go for)/i, tool: "market_prices", args: (m) => ({ field: m[1] }) },
  { test: /\b(deliver|delivered|done|completed|finished)\b/i, tool: "my_deliveries", args: () => ({}) },
  { test: /\b(owed|owe|money|paid|settled|held|balance|invoice)/i, tool: "my_money", args: () => ({}) },
  { test: /\b(score|stand|standing|reputation|why is my)/i, tool: "my_score", args: () => ({}) },
  { test: /\b(supplier|who can|who could|who has delivered|find somebody)\b.*?\b(in|for)\s+([a-z &]+?)\s*\??$/i, tool: "suppliers_for_field", args: (m) => ({ field: m[3] }) },
  { test: /\b(price|cost|typical|worth|rate|pays?)\b.*?\b(?:in|for|of)\s+([a-z &]+?)\s*\??$/i, tool: "market_prices", args: (m) => ({ field: m[2] }) },
  { test: /\b(search|find|look up)\b\s+(.+)/i, tool: "search", args: (m) => ({ q: m[2] }) },
];

export const SHAPE_HELP = "I can answer about what you have delivered, what you are owed, where your score stands, what a field pays, which open jobs in a field pay the most, who could supply a field, a search, compare two companies by handle or two fields by what they pay, one field over two periods, or draft a job from a brief.";

export async function answerByRules(req: AnswerRequest): Promise<AnswerResult> {
  for (const s of SHAPES) {
    const m = req.question.match(s.test);
    if (!m) continue;
    const r = await req.call(s.tool, s.args(m));
    if (!r) continue;
    if (r.thin) return { outcome: "refused", reason: `${r.text} The record is too thin to answer from.` };
    return { outcome: "answered", text: r.text, sources: r.sources };
  }
  return { outcome: "refused", reason: `I cannot answer that from the record. ${SHAPE_HELP}` };
}
