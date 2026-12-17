// A first message to a contact, drafted by the cheap model (design/42 C7, the client's "draft customised DM to slip in"): from what the member
// knows of them, the reason they are worth writing to now, and the channel's manners. A draft only: the member reads, changes and sends it.
import { modelFor } from "./routing";
import { anthropic, billedInput } from "./anthropic";
import { modelKey } from "./keys";
import type { Usage } from "../ports/engine";

export type OutreachRequest = { from: { name: string; company: string; does: string | null }; to: { name: string; headline: string | null; org: string | null }; channel: string; reasons: string[]; fits: string[]; recent: string[]; aim: string | null; signal?: AbortSignal };
export type OutreachResult = { ok: true; text: string; usage: Usage } | { ok: false; reason: string };

const MANNERS: Record<string, string> = {
  x: "An X DM: two or three short sentences, casual, no greeting line.", linkedin: "A LinkedIn message: four sentences at most, warm and professional.",
  email: "An email: a one-line subject on the first line as 'Subject: ...', then a short body of up to six sentences, signed with the sender's first name.",
  whatsapp: "A WhatsApp message: friendly, two or three sentences.", telegram: "A Telegram message: friendly, two or three sentences.",
  instagram: "An Instagram DM: light and short.", pantara: "A message in Pantara's inbox between two companies: clear, four sentences at most.",
};

export async function draftOutreachWithClaude(req: OutreachRequest): Promise<OutreachResult> {
  if (!modelKey()) return { ok: false, reason: "no-model" };
  const model = modelFor("draft");
  const res = await anthropic({ model, max_tokens: 600, output_config: { effort: "low" },
    system: [
      "Write one message from the sender to the recipient. Plain text only, no placeholders in brackets, no emoji unless the channel is casual.",
      MANNERS[req.channel] ?? MANNERS.pantara!,
      "Open with something specific to them (their news, their work, a fit between the companies), make one clear and small ask, never invent facts.",
      "Write in the sender's voice, first person. Return only the message.",
    ].join("\n"),
    messages: [{ role: "user", content: [
      `Sender: ${req.from.name} at ${req.from.company}${req.from.does ? ` (${req.from.does})` : ""}`,
      `Recipient: ${req.to.name}${req.to.headline ? `, ${req.to.headline}` : ""}${req.to.org ? ` at ${req.to.org}` : ""}`,
      `Why now: ${req.reasons.join(" ") || "none given"}`, `Where the companies fit: ${req.fits.join(" ") || "nothing known"}`,
      `Recent between them or about them:\n${req.recent.map((r) => `- ${r.slice(0, 300)}`).join("\n") || "nothing yet"}`, `What the sender wants: ${req.aim ?? "to open a conversation"}`,
    ].join("\n") }] }, req.signal, { background: true });
  if (!res.ok) return { ok: false, reason: `http_${res.status}` };
  const body = (await res.json()) as { content?: { type: string; text?: string }[]; usage?: Parameters<typeof billedInput>[0] & { output_tokens?: number } };
  const text = (body.content ?? []).filter((b) => b.type === "text").map((b) => b.text ?? "").join("").trim().slice(0, 3000);
  if (!text) return { ok: false, reason: "empty" };
  return { ok: true, text, usage: { inputTokens: billedInput(body.usage), outputTokens: body.usage?.output_tokens ?? 0, model } };
}
