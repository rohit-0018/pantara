// POST /api/studio/dictate — the Studio mic's recording (multipart: audio, lang) turned into text by agent.transcribe (design/29 §Dictation).
import { NextResponse } from "next/server";
import { viewer } from "@/core/session";
import { sameOrigin } from "@/core/same-origin";
import { MAX_AUDIO_BYTES, transcribeAct } from "@/modules/agent/acts/transcribe";

export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ ok: false, says: "This request did not come from Pantara." }, 403);
  const actor = await viewer();
  if (!actor) return json({ ok: false, says: "Sign in to use the microphone." }, 401);
  if (Number(req.headers.get("content-length") ?? 0) > MAX_AUDIO_BYTES + 4096) return json({ ok: false, says: "That recording is too long. Keep it under two minutes." }, 413);
  const form = await req.formData().catch(() => null);
  const audio = form?.get("audio");
  if (!(audio instanceof Blob)) return json({ ok: false, says: "No sound was recorded." }, 400);
  const lang = String(form?.get("lang") ?? "").toLowerCase().split("-")[0];
  const out = await transcribeAct({ audio, lang: lang || null }, { actor });
  if (out.ok) return json({ ok: true, text: (out.shows as { text: string }).text });
  return json({ ok: false, says: out.says, ...(out.code === "busy" ? { busy: true } : {}) }, out.code === "rate-limited" ? 429 : out.code === "busy" || out.code === "unavailable" ? 503 : 400);
}
