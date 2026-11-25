// Pictures made through OpenRouter's image endpoint, with the same key as every model call (Studio as Claude, 2026-11-26; design/09 §Pictures).
import { env } from "../env";
import { log } from "../log";
import { Refused } from "../errors";
import { MAX_FILE_BYTES, sniffMime } from "../files";
import { modelKey } from "./keys";
import { modelError, isUnavailable } from "./unavailable";

export type Aspect = "1:1" | "4:5" | "16:9" | "9:16" | "3:2";
export type PictureMime = "image/png" | "image/jpeg" | "image/webp";
export type ImageRef = { mediaType: string; data: string };
export type ImageRequest = { prompt: string; aspect?: Aspect; refs?: ImageRef[]; signal?: AbortSignal; model?: string };
export type ImageResult =
  | { outcome: "made"; images: { mediaType: PictureMime; bytes: Buffer }[]; costUsd: number | null; model: string }
  | { outcome: "error"; reason: "no-model" | "refused" | "engine error" | "empty" };

export const MAX_IMAGE_PROMPT = 4000;
export const MAX_IMAGE_REFS = 4;
export const MAX_REF_BYTES = 5 * 1024 * 1024;
const PICTURE_MIMES: string[] = ["image/png", "image/jpeg", "image/webp"];
const REFUSAL = /safety|content.?policy|moderation|prohibited|blocked|refus|not allowed|violat/i;

/** OpenRouter's images URL from the key's base; null when the base is another provider (it has no image endpoint we call). */
export const imagesUrl = (base?: string): string | null => /openrouter\.ai/i.test(base ?? "") ? `${base!.replace(/\/$/, "").replace(/\/v1$/, "")}/v1/images` : null;

/** A reference picture as a data URL, checked by its bytes; a member's file that is not one is refused, never sent. */
function refUrl(r: ImageRef): string {
  if (r.data.length > Math.ceil(MAX_REF_BYTES / 3) * 4 + 4) throw new Refused(`A picture to work from is capped at ${MAX_REF_BYTES / 1024 / 1024} MB.`, "file-too-big");
  const bytes = Buffer.from(r.data, "base64");
  const mime = sniffMime(bytes);
  if (bytes.length > MAX_REF_BYTES) throw new Refused(`A picture to work from is capped at ${MAX_REF_BYTES / 1024 / 1024} MB.`, "file-too-big");
  if (!mime || !PICTURE_MIMES.includes(mime)) throw new Refused("A picture to work from must be a PNG, JPEG or WebP, judged by its bytes.", "file-type");
  return `data:${mime};base64,${bytes.toString("base64")}`;
}

export async function makeImage(req: ImageRequest): Promise<ImageResult> {
  const k = modelKey(); const url = imagesUrl(k?.base);
  if (!k || !url) return { outcome: "error", reason: "no-model" };
  const prompt = req.prompt.trim().slice(0, MAX_IMAGE_PROMPT);
  if (!prompt) throw new Refused("Say what the picture should show.", "empty");
  const refs = req.refs ?? [];
  if (refs.length > MAX_IMAGE_REFS) throw new Refused(`At most ${MAX_IMAGE_REFS} pictures can be worked from at once.`, "too-many");
  const model = req.model ?? env().ENGINE_MODEL_IMAGE; // never an own key's chat model: that one makes no pictures
  const body = { model, prompt, n: 1, resolution: "1K", response_format: "b64_json", ...(req.aspect ? { aspect_ratio: req.aspect } : {}), ...(refs.length ? { input_references: refs.map((r) => ({ type: "image_url", image_url: { url: refUrl(r) } })) } : {}) };
  let res: Response;
  try {
    res = await fetch(url, { method: "POST", signal: req.signal, redirect: "error", headers: { authorization: `Bearer ${k.key}`, "content-type": "application/json" }, body: JSON.stringify(body) });
  } catch (e) { log.warn({ err: String(e), model }, "image request did not complete"); return { outcome: "error", reason: "engine error" }; }
  if (!res.ok) {
    const text = await res.clone().text().catch(() => "");
    if ((res.status === 400 || res.status === 422) && REFUSAL.test(text)) return { outcome: "error", reason: "refused" };
    const e = await modelError(res);
    if (isUnavailable(e)) return { outcome: "error", reason: "no-model" };
    log.error({ err: e.message, model }, "image request refused by the API");
    return { outcome: "error", reason: "engine error" };
  }
  const out = (await res.json().catch(() => null)) as { data?: { b64_json?: unknown; url?: unknown }[]; usage?: { cost?: unknown } } | null;
  const images = (Array.isArray(out?.data) ? out.data : []).flatMap((d) => {
    const b64 = typeof d.b64_json === "string" ? d.b64_json : typeof d.url === "string" && d.url.startsWith("data:") ? d.url.slice(d.url.indexOf(",") + 1) : null;
    if (!b64 || b64.length > Math.ceil(MAX_FILE_BYTES / 3) * 4 + 4) return [];
    const bytes = Buffer.from(b64, "base64"); const mime = sniffMime(bytes);
    return bytes.length <= MAX_FILE_BYTES && mime && PICTURE_MIMES.includes(mime) ? [{ mediaType: mime as PictureMime, bytes }] : [];
  }).slice(0, 1);
  if (!images.length) { log.warn({ model, items: out?.data?.length ?? 0 }, "image response held no picture we take"); return { outcome: "error", reason: "empty" }; }
  return { outcome: "made", images, costUsd: typeof out?.usage?.cost === "number" ? out.usage.cost : null, model };
}
