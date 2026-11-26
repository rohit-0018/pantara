// How much of the model's context a Studio conversation fills, and what older turns leave behind (client call 2026-11-24, 01:01:31–01:04:02:
// "say I stay in the same chat forever: how does it maintain context, when does it reset, can the user see it?"). Nothing resets at random:
// the newest HISTORY turns are read back whole; everything older is kept as a digest of what the member said and what was done, read with
// every turn; plans and projects are always read fresh by their tools. The meter is an estimate (about four characters a token).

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

/** The ring's words: the share filled (never 0% once anything is used) and the one line it says (client call 2026-11-24, 01:01:31–01:04:02). */
export function ringWords(m: ContextMeter): { percent: number; line: string } {
  const percent = m.used > 0 ? Math.max(1, Math.round(m.share * 100)) : 0;
  return { percent, line: `${percent}% of this conversation's memory is used. Past the limit older turns are summarised; project facts are kept.` };
}
