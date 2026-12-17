// Two small sign-up jobs for the cheap model (client checklist, items 74.4 and 80.5): filing a business's own words under the nearest
// industry on the list, and drafting a person's work card from the public pages they linked. Both are drafts the person sees and can change;
// the rules do both when no model is on (core/industries nearestIndustry, modules/accounts/links draftByRules).
import { env } from "../env";
import { anthropic, billedInput } from "./anthropic";
import { modelKey } from "./keys";
import type { Usage } from "../ports/engine";

export type FileWordsRequest = { words: string; choices: { id: string; name: string; bracket: string }[]; signal?: AbortSignal };
export type FileWordsResult = { ok: true; id: string | null; usage: Usage } | { ok: false; reason: string };
export type CardPage = { kind: string; url: string; title: string; description: string; text: string };
export type DraftCardRequest = { name: string | null; pages: CardPage[]; signal?: AbortSignal };
export type DraftCardResult = { ok: true; headline: { body: string; from: string } | null; bio: { body: string; from: string } | null; usage: Usage } | { ok: false; reason: string };

type Body = { content?: { type: string; text?: string }[]; usage?: Parameters<typeof billedInput>[0] & { output_tokens?: number } };
const textOf = (b: Body) => (b.content ?? []).filter((x) => x.type === "text").map((x) => x.text ?? "").join("").trim();
const usageOf = (b: Body, model: string): Usage => ({ inputTokens: billedInput(b.usage), outputTokens: b.usage?.output_tokens ?? 0, model });

export async function fileWordsWithClaude(req: FileWordsRequest): Promise<FileWordsResult> {
  if (!modelKey()) return { ok: false, reason: "no-model" };
  const model = env().ENGINE_MODEL_CHEAP;
  const res = await anthropic({ model, max_tokens: 40, output_config: { effort: "low" },
    system: "A business described what it does in a few words. Answer with the one id from the list that is nearest to it, or NONE when nothing is near. Answer with the id alone.",
    messages: [{ role: "user", content: `What it does: ${req.words.slice(0, 80)}\n\nList (id — industry, its group):\n${req.choices.map((c) => `${c.id} — ${c.name}, ${c.bracket}`).join("\n")}` }] }, req.signal, { background: true });
  if (!res.ok) return { ok: false, reason: `http_${res.status}` };
  const body = (await res.json()) as Body;
  const said = textOf(body).split(/\s+/)[0] ?? "";
  return { ok: true, id: req.choices.some((c) => c.id === said) ? said : null, usage: usageOf(body, model) };
}

export async function draftCardWithClaude(req: DraftCardRequest): Promise<DraftCardResult> {
  if (!modelKey()) return { ok: false, reason: "no-model" };
  const model = env().ENGINE_MODEL_CHEAP;
  const res = await anthropic({ model, max_tokens: 500, output_config: { effort: "low" },
    system: [
      "Draft a person's work card from the public pages they linked: a headline (what they do, under 100 characters) and a short bio (two or three sentences, under 400 characters, in the first person, as they would write it).",
      "Use only what the pages say; invent nothing. Say which page each line came from by its kind (website, x, github, instagram).",
      'Answer as JSON only: {"headline":{"body":"","from":""},"bio":{"body":"","from":""}}; leave a part out when the pages do not say it.',
    ].join("\n"),
    messages: [{ role: "user", content: `${req.name ? `Their name: ${req.name}\n\n` : ""}${req.pages.map((p) => `[${p.kind}] ${p.url}\nTitle: ${p.title}\nDescription: ${p.description}\n${p.text.slice(0, 2500)}`).join("\n\n")}` }] }, req.signal, { background: true });
  if (!res.ok) return { ok: false, reason: `http_${res.status}` };
  const body = (await res.json()) as Body;
  const kinds = new Set(req.pages.map((p) => p.kind));
  try {
    const j = JSON.parse(textOf(body).replace(/^```(?:json)?\s*|\s*```$/g, "")) as { headline?: { body?: string; from?: string }; bio?: { body?: string; from?: string } };
    const line = (x: { body?: string; from?: string } | undefined, max: number) => (x?.body?.trim() && x.from && kinds.has(x.from) ? { body: x.body.trim().slice(0, max), from: x.from } : null);
    return { ok: true, headline: line(j.headline, 160), bio: line(j.bio, 600), usage: usageOf(body, model) };
  } catch { return { ok: false, reason: "unreadable" }; }
}
