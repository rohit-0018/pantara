// Claude adapter over the Messages API (design/09 §claude). Templates are consulted first (the prototype's ruling); the model is the fallback.
// Structured output through one tool; rows whose job type is not in the registry are dropped; nothing invented survives.
import { z } from "zod";
import { env } from "../env";
import type { DecisionEngine, DecomposeRequest, CutRow, CutTemplate, AnswerRequest, AnswerResult, Source } from "../ports/engine";
import { answerByRules } from "./answer-rules";
import { cutFromTemplates, refusal, fits } from "./rules";
import { normaliseCut, FORMAT_RULES, PHASES, LIMITS } from "./cut";

const Out = z.object({ trade: z.string().max(60).optional(), title: z.string().max(160).optional(), rows: z.array(z.unknown()).max(LIMITS.rows), refusal: z.string().max(500).optional() });

// The cut comes back as structured output (output_config.format) in the one cut shape (design/19): the current models reject a
// forced tool call (tool_choice "tool"/"any" is a 400 on Fable 5.1, Opus 5.5 and Sonnet 5.5), and the call only ever existed to get JSON back.
const SCHEMA = {
  type: "object",
  properties: {
    trade: { type: "string", description: "A short kebab-case name for this kind of work, like a template label" },
    title: { type: "string", description: "The cut in one line, like a template title" },
    rows: {
      type: "array",
      items: {
        type: "object",
        properties: {
          seq: { type: "integer" },
          typeCode: { type: "string" },
          title: { type: "string" },
          phase: { type: "string", enum: [...PHASES] },
          scope: { type: "string" },
          criteria: { type: "array", items: { type: "string" } },
          dependsOn: { type: "array", items: { type: "integer" } },
        },
        required: ["seq", "typeCode", "title", "phase", "scope", "criteria", "dependsOn"],
        additionalProperties: false,
      },
    },
    refusal: { type: "string", description: "Empty when rows are returned; one sentence when the objective is not work the registry can describe" },
  },
  required: ["trade", "title", "rows", "refusal"],
  additionalProperties: false,
};

/** Pure: the model's answer → rows in the one cut shape, or null when the answer is not even that shape. Tested without the network. */
export function parseDecomposition(input: unknown, registry: DecomposeRequest["registry"]): { rows: CutRow[]; refusal?: string; title?: string; trade?: string } | null {
  const parsed = Out.safeParse(input);
  if (!parsed.success) return null;
  return { rows: normaliseCut(parsed.data.rows, registry), refusal: parsed.data.refusal || undefined, title: parsed.data.title?.trim() || undefined, trade: parsed.data.trade?.trim() || undefined };
}

/** The templates as worked examples: the model sees the shape it must answer in, with real registry codes, before it sees the objective. */
function examples(templates: CutTemplate[]): string {
  return templates.filter((t) => t.source === "platform").slice(0, 3)
    .map((t) => JSON.stringify({ trade: t.label, title: t.title, rows: t.rows.map((r) => ({ seq: r.seq, typeCode: r.typeCode, title: r.title, phase: r.phase ?? "build", scope: r.scope ?? "", criteria: r.criteria ?? [], dependsOn: r.dependsOn })) }))
    .join("\n");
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
    const fromTemplates = cutFromTemplates(req, "strong"); // a template that truly fits beats a model call: cheaper, and the same every time
    if (fromTemplates) return { ...fromTemplates, usage: { inputTokens: 0, outputTokens: 0, model: "templates" } };
    const key = env().ANTHROPIC_API_KEY;
    if (!key) {
      const floor = cutFromTemplates(req, "floor"); // no model: the prototype's bar, so a near fit still beats a refusal
      if (floor) return { ...floor, usage: { inputTokens: 0, outputTokens: 0, model: "templates" } };
      return { ...refusal(req.objective, req.templates, fits(req.objective, req.templates)), usage: { inputTokens: 0, outputTokens: 0, model: "rules" } };
    }
    const model = env().ENGINE_MODEL;
    const registry = req.registry.filter((r) => r.active).map((r) => `${r.code} — ${r.field} — ${r.name}`).join("\n");
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", signal: req.signal,
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model, max_tokens: 6000, output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } }, // a shaped extraction with worked examples: low effort keeps a cut inside the act's window
        system: [{ type: "text", text: `You cut a plain-sentence objective into discrete jobs for a work marketplace, in exactly the shape of the examples.\n\n${FORMAT_RULES}\n\nRegistry (code — field — name); typeCode must be one of these codes:\n${registry}\n\nWorked examples, one per line, in the shape you answer in:\n${examples(req.templates)}\n\nIf the objective is not work these types can describe, return rows: [] and a one-sentence refusal; otherwise refusal is an empty string.`, cache_control: { type: "ephemeral" } }],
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
    return { outcome: "answered", path: "model", from: parsed.title ? `${parsed.title} · ${model}` : model, confidence: 0.5, rows: parsed.rows, usage };
  },
};
