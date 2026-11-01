// Speech-to-text port: any OpenAI-compatible POST {STT_BASE_URL}/audio/transcriptions. The audio is sent on and dropped, never kept or logged.
import { env } from "../env";

export const sttConfigured = () => { const e = env(); return !!e.STT_BASE_URL && !!e.STT_API_KEY; };

export type Heard = { ok: true; text: string } | { ok: false; why: string; busy?: true };

const STT_TIMEOUT_MS = 30_000;
const EXT: [RegExp, string][] = [[/mp4|aac|m4a/, "m4a"], [/ogg/, "ogg"], [/wav/, "wav"], [/mpeg|mp3/, "mp3"], [/flac/, "flac"]];

export async function transcribe(audio: Blob, lang?: string | null): Promise<Heard> {
  const e = env();
  if (!e.STT_BASE_URL || !e.STT_API_KEY) return { ok: false, why: "Dictation by voice is not switched on here." };
  const form = new FormData();
  form.append("file", audio, `dictation.${EXT.find(([re]) => re.test(audio.type))?.[1] ?? "webm"}`);
  form.append("model", e.STT_MODEL);
  form.append("response_format", "json");
  if (lang) form.append("language", lang);
  try {
    const res = await fetch(`${e.STT_BASE_URL.replace(/\/+$/, "")}/audio/transcriptions`, { method: "POST", headers: { authorization: `Bearer ${e.STT_API_KEY}` }, body: form, signal: AbortSignal.timeout(STT_TIMEOUT_MS) });
    if (res.status === 429) return { ok: false, why: "The speech service is busy. Try again in a minute.", busy: true };
    if (!res.ok) return { ok: false, why: "The speech service could not read that. Try again." };
    const j = (await res.json().catch(() => null)) as { text?: unknown } | null;
    return typeof j?.text === "string" ? { ok: true, text: j.text.trim() } : { ok: false, why: "The speech service could not read that. Try again." };
  } catch (err) {
    return { ok: false, why: (err as Error)?.name === "TimeoutError" ? "The speech service took too long. Try again." : "The speech service could not be reached. Try again." };
  }
}
