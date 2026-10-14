// Claude adapter over the Messages API (design/09 §claude). Templates are consulted first (the prototype's ruling); the model is the fallback.
// Structured output through one tool; rows whose job type is not in the registry are dropped; nothing invented survives.
import { z } from "zod";
import { env } from "../env";
import type { DecisionEngine, DecomposeRequest, CutRow } from "../ports/engine";
import { cutFromTemplates, refusal, fits } from "./rules";

const Row = z.object({ seq: z.number().int().min(1).max(40), typeCode: z.string().max(40), title: z.string().trim().min(3).max(160), dependsOn: z.array(z.number().int()).default([]) });
const Out = z.object({ rows: z.array(z.unknown()).max(40), refusal: z.string().max(500).optional() });

const TOOL = {
  name: "decompose",
  description: "Return the objective cut into discrete jobs from the registry, or a refusal when the objective is not work the registry can price.",
  input_schema: { type: "object", properties: { rows: { type: "array", items: { type: "object", properties: { seq: { type: "integer" }, typeCode: { type: "string" }, title: { type: "string" }, dependsOn: { type: "array", items: { type: "integer" } } }, required: ["seq", "typeCode", "title"] } }, refusal: { type: "string" } }, required: ["rows"] },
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

export const claudeEngine: DecisionEngine = {
  name: "claude",
  async decompose(req) {
    const fromTemplates = cutFromTemplates(req);
    if (fromTemplates) return fromTemplates;
    const key = env().ANTHROPIC_API_KEY;
    if (!key) return refusal(req.objective, req.templates, fits(req.objective, req.templates));
    const model = env().ENGINE_MODEL;
    const registry = req.registry.filter((r) => r.active).map((r) => `${r.code} (${r.field}): ${r.name}`).join("\n");
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", signal: req.signal,
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model, max_tokens: 2000, tools: [TOOL], tool_choice: { type: "tool", name: "decompose" },
        system: [{ type: "text", text: `You cut a plain-sentence objective into discrete jobs for a work marketplace. Use ONLY these job types; never invent one. Each row: seq, typeCode, a concrete title, dependsOn (seqs it waits for). If the objective is not work these types can describe, return rows: [] and a one-sentence refusal. Never price anything.\n\nRegistry:\n${registry}`, cache_control: { type: "ephemeral" } }],
        messages: [{ role: "user", content: req.objective.slice(0, 4000) }],
      }),
    });
    if (!res.ok) throw new Error(`anthropic ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const body = (await res.json()) as { content?: { type: string; input?: unknown }[]; usage?: { input_tokens?: number; output_tokens?: number } };
    const usage = { inputTokens: body.usage?.input_tokens ?? 0, outputTokens: body.usage?.output_tokens ?? 0, model };
    const tool = body.content?.find((c) => c.type === "tool_use");
    const parsed = tool ? parseDecomposition(tool.input, req.registry) : null;
    if (!parsed || parsed.rows.length === 0) {
      const base = refusal(req.objective, req.templates, fits(req.objective, req.templates), "the model could not name work the registry prices");
      return { ...base, reason: parsed?.refusal ? `${parsed.refusal} ${base.reason}` : base.reason, usage };
    }
    return { outcome: "answered", path: "model", from: `${model}`, confidence: 0.5, rows: parsed.rows, usage };
  },
};
