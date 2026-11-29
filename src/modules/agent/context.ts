// How much of the model's context a Studio conversation fills, and what older turns leave behind (client call 2026-11-24, 01:01:31–01:04:02:
// "say I stay in the same chat forever: how does it maintain context, when does it reset, can the user see it?"). Nothing resets at random:
// the newest HISTORY turns are read back whole; everything older is kept as a digest of what the member said and what was done, read with
// every turn; plans and projects are always read fresh by their tools. The meter is an estimate (about four characters a token).

/** The newest turns a turn reads back whole (acts/say.ts re-exports it); older ones go into the digest. */
export const HISTORY = 40;
/** Characters of digest kept from turns older than the read-back window, newest first. */
export const EARLIER_CHARS = 8000;
const SAID_CHARS = 240, DONE_CHARS = 200;

const clip = (s: string, n: number) => { const t = s.replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };
/** An assistant turn worth keeping in the digest: an outcome (a press, a decline, a refusal), not the model's prose, which the plan holds. */
const OUTCOME = /^(Done|Not done|Not now)\b/;

/** Pure: the turns older than the window, oldest first, as lines the model reads ("you said", "done"), newest kept when over the cap. */
export function earlierDigest(older: { role: string; body: string }[], cap = EARLIER_CHARS): { text: string; turns: number } {
  const lines = older.flatMap((t) => (t.role === "member" ? [`- The member said: ${clip(t.body, SAID_CHARS)}`] : OUTCOME.test(t.body.trim()) ? [`- ${clip(t.body, DONE_CHARS)}`] : []));
  const kept: string[] = []; let n = 0;
  for (let i = lines.length - 1; i >= 0; i--) { if (n + lines[i]!.length + 1 > cap) break; kept.unshift(lines[i]!); n += lines[i]!.length + 1; }
  return { text: kept.join("\n"), turns: older.length };
}

/** The window of a model by its id, in tokens; an id not known reads as the smallest common window. */
export function windowOf(model: string | undefined): number {
  const m = (model ?? "").toLowerCase();
  if (/gemini/.test(m)) return 1_000_000;
  if (/claude|anthropic|opus|sonnet|haiku|fable/.test(m)) return 200_000;
  if (/kimi|moonshot/.test(m)) return 256_000;
  if (/gpt-4\.1|gpt-5/.test(m)) return 400_000;
  return 128_000;
}

export type ContextMeter = { used: number; window: number; share: number; /** turns older than the read-back, kept as the digest */ earlier: number };
/** Pure: the context a turn sends, estimated from its characters, against the model's window. */
export function meterOf(chars: number, model: string | undefined, earlier: number): ContextMeter {
  const used = Math.ceil(chars / 4); const window = windowOf(model);
  return { used, window, share: Math.min(1, Math.round((used / window) * 1000) / 1000), earlier };
}

/** The system prompt and the tools' schemas a turn sends besides the conversation, in characters (measured in context.test.ts). */
export const SYSTEM_CHARS = 60_000;

/** About how many characters an attached file adds to a turn: a text file its text, a picture about 1,600 tokens, a PDF about one token in
 *  every three of its bytes, capped at a 100-page document (estimates, as the meter is; user 2026-11-29: files fill the context too). */
export function fileChars(f: { kind: "pdf" | "text" | "image"; bytes: number; chars?: number }): number {
  if (f.kind === "text") return f.chars ?? f.bytes;
  if (f.kind === "image") return 6_400;
  return Math.min(Math.round((f.bytes / 3) * 4), 600_000);
}

/** Pure: the meter for the next turn of a conversation as the server will send it: the newest HISTORY turns whole, the digest of the rest,
 *  the system prompt and tools, what is typed and the files attached, against the picked model's window. Drawn in every Studio chat. */
export function nextTurnMeter(turns: { role: string; body: string }[], model: string | undefined, extraChars = 0): ContextMeter {
  const older = turns.slice(0, Math.max(0, turns.length - HISTORY)), recent = turns.slice(-HISTORY);
  const digest = earlierDigest(older);
  return meterOf(recent.reduce((n, t) => n + t.body.length, 0) + digest.text.length + SYSTEM_CHARS + extraChars, model, digest.turns);
}

