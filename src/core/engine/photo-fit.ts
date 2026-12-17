// A stock photo is kept only when the model, looking at it, says it shows its slot (QA 2026-12-03: corn and a salami board passed a keyword match for a coffee roastery).
import { modelFor } from "./routing";
import { anthropic } from "./anthropic";
import { modelKey } from "./keys";
import { log } from "../log";

export type Fits = (p: { bytes: Buffer; mediaType: string }, ask: string, subject: string) => Promise<boolean>;

export const photoFits: Fits = async (p, ask, subject) => {
  if (!modelKey()?.key) return false;
  const text = `A website for this business: ${subject.slice(0, 200)}. This spot on the page needs a photograph of: ${ask.slice(0, 200)}. Does this photo plainly show that, so a visitor would find it natural there? Answer only yes or no.`;
  try {
    const res = await anthropic({ model: modelFor("photo"), max_tokens: 5, messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: p.mediaType, data: p.bytes.toString("base64") } }, { type: "text", text }] }] }, AbortSignal.timeout(20_000), { background: true });
    if (!res.ok) { await res.body?.cancel().catch(() => {}); return false; }
    const body = (await res.json()) as { content?: { type: string; text?: string }[] };
    return /^\s*yes\b/i.test(body.content?.find((c) => c.type === "text")?.text ?? "");
  } catch (e) {
    log.warn({ err: String(e) }, "stock photo check failed");
    return false;
  }
};
