// Claude adapter over the Messages API (design/09 §claude). Templates are consulted first (the prototype's ruling); the model is the fallback.
// Structured output through one tool; rows whose job type is not in the registry are dropped; nothing invented survives.
import { z } from "zod";
import { env } from "../env";
import type { DecisionEngine, DecomposeRequest, CutRow, AnswerRequest, AnswerResult, Source } from "../ports/engine";
import { answerByRules } from "./answer-rules";
import { cutFromTemplates, refusal, fits } from "./rules";

const Row = z.object({ seq: z.number().int().min(1).max(40), typeCode: z.string().max(40), title: z.string().trim().min(3).max(160), dependsOn: z.array(z.number().int()).default([]) });
const Out = z.object({ rows: z.array(z.unknown()).max(40), refusal: z.string().max(500).optional() });

// The cut comes back as structured output (output_config.format): the current models reject a forced tool call
// (tool_choice "tool"/"any" is a 400 on Fable 5.1, Opus 5.5 and Sonnet 5.5), and the call only ever existed to get JSON back.
const SCHEMA = {
  type: "object",
  properties: {
    rows: { type: "array", items: { type: "object", properties: { seq: { type: "integer" }, typeCode: { type: "string" }, title: { type: "string" }, dependsOn: { type: "array", items: { type: "integer" } } }, required: ["seq", "typeCode", "title", "dependsOn"], additionalProperties: false } },
    refusal: { type: "string" },
  },
  required: ["rows", "refusal"],
  additionalProperties: false,
};

/** Pure: the model's tool input → rows the registry knows, or null when nothing survives. Tested without the network. */
export function parseDecomposition(input: unknown, registry: DecomposeRequest["registry"]): { rows: CutRow[]; refusal?: string } | null {
  const parsed = Out.safeParse(input);
  if (!parsed.success) return null;
  const byCode = new Map(registry.filter((r) => r.active).map((r) => [r.code, r]));
  // a malformed row is dropped on its own; one bad row must not void an otherwise usable answer
  const rows = parsed.data.rows.map((r) => Row.safeParse(r)).filter((r) => r.success).map((r) => r.data)
    .filter((r) => byCode.has(r.typeCode)).map((r) => ({ seq: r.seq, typeCode: r.typeCode, field: byCode.get(r.typeCode)!.field, title: r.title, dependsOn: r.dependsOn }));
  const seqs = new Set(rows.map((r) => r.seq));
  for (const r of rows) r.dependsOn = r.dependsOn.filter((d) => seqs.has(d) && d !== r.seq);
  return { rows, refusal: parsed.data.refusal };
}

/** Tool-use loop: the model may only call the read-only tools it was given; every tool result's rows become sources; zero sources → refused. */
async function answerWithClaude(req: AnswerRequest): Promise<AnswerResult> {
  const key = env().ANTHROPIC_API_KEY;
  if (!key) return { ...answerByRules(req), usage: { inputTokens: 0, outputTokens: 0, model: "rules" } }; // no key: the rules answered, and the call record says so
  const model = env().ENGINE_MODEL_CHEAP;
  const messages: unknown[] = [...req.history.map((h) => ({ role: h.role === "member" ? "user" : "assistant", content: h.body })), { role: "user", content: req.question.slice(0, 2000) }];
  const sources: Source[] = [];
  let usage = { inputTokens: 0, outputTokens: 0, model };
  for (let turn = 0; turn < 6; turn++) {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", signal: req.signal, headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model, max_tokens: 1200, tools: req.tools, messages, system: [{ type: "text", text: "You answer a member of a work marketplace from their own record, using ONLY the tools. Every figure must come from a tool result; cite nothing else. If the tools return fewer than three rows for a figure, say the record is too thin and do not estimate. Be brief and concrete." + (req.screen ? ` The member asked from the screen ${req.screen}; for a question about the page itself call screen_help with that path.` : ""), cache_control: { type: "ephemeral" } }] }),
    });
    if (!res.ok) throw new Error(`anthropic ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const body = (await res.json()) as { content: { type: string; text?: string; id?: string; name?: string; input?: Record<string, unknown> }[]; stop_reason?: string; usage?: { input_tokens?: number; output_tokens?: number } };
    usage = { inputTokens: usage.inputTokens + (body.usage?.input_tokens ?? 0), outputTokens: usage.outputTokens + (body.usage?.output_tokens ?? 0), model };
    const uses = body.content.filter((c) => c.type === "tool_use");
    if (!uses.length || body.stop_reason !== "tool_use") {
      const text = body.content.filter((c) => c.type === "text").map((c) => c.text ?? "").join("\n").trim();
      if (!sources.length) return { outcome: "refused", reason: text || "The record is too thin to answer that.", usage };
      return { outcome: "answered", text, sources, usage };
    }
    messages.push({ role: "assistant", content: body.content });
    const results = [];
    for (const u of uses) {
      const r = await req.call(u.name!, u.input ?? {});
      if (r) sources.push(...r.sources);
      results.push({ type: "tool_result", tool_use_id: u.id, content: r ? r.text : "unknown tool" });
    }
    messages.push({ role: "user", content: results });
  }
  return { outcome: "refused", reason: "I could not reach an answer from the record in time.", usage };
}

export const claudeEngine: DecisionEngine = {
  name: "claude",
  answer: answerWithClaude,
  async decompose(req) {
    const fromTemplates = cutFromTemplates(req);
    if (fromTemplates) return { ...fromTemplates, usage: { inputTokens: 0, outputTokens: 0, model: "templates" } };
    const key = env().ANTHROPIC_API_KEY;
    if (!key) return { ...refusal(req.objective, req.templates, fits(req.objective, req.templates)), usage: { inputTokens: 0, outputTokens: 0, model: "rules" } };
    const model = env().ENGINE_MODEL;
    const registry = req.registry.filter((r) => r.active).map((r) => `${r.code} (${r.field}): ${r.name}`).join("\n");
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", signal: req.signal,
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model, max_tokens: 4000, output_config: { format: { type: "json_schema", schema: SCHEMA } },
        system: [{ type: "text", text: `You cut a plain-sentence objective into discrete jobs for a work marketplace. Use ONLY these job types; never invent one. Each row: seq, typeCode, a concrete title, dependsOn (seqs it waits for). If the objective is not work these types can describe, return rows: [] and a one-sentence refusal; otherwise refusal is an empty string. Never price anything.\n\nRegistry:\n${registry}`, cache_control: { type: "ephemeral" } }],
        messages: [{ role: "user", content: req.objective.slice(0, 4000) }],
      }),
    });
    if (!res.ok) throw new Error(`anthropic ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const body = (await res.json()) as { content?: { type: string; text?: string }[]; stop_reason?: string; usage?: { input_tokens?: number; output_tokens?: number } };
    const usage = { inputTokens: body.usage?.input_tokens ?? 0, outputTokens: body.usage?.output_tokens ?? 0, model };
    const text = body.stop_reason === "refusal" ? "" : (body.content ?? []).filter((c) => c.type === "text").map((c) => c.text ?? "").join("");
    let json: unknown = null;
    try { json = text ? JSON.parse(text) : null; } catch { json = null; }
    const parsed = json ? parseDecomposition(json, req.registry) : null;
    if (!parsed || parsed.rows.length === 0) {
      const base = refusal(req.objective, req.templates, fits(req.objective, req.templates), "the model could not name work the registry prices");
      return { ...base, reason: parsed?.refusal ? `${parsed.refusal} ${base.reason}` : base.reason, usage };
    }
    return { outcome: "answered", path: "model", from: `${model}`, confidence: 0.5, rows: parsed.rows, usage };
  },
};
